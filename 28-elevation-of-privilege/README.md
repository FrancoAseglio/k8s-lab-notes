# Session 28: Elevation of privilege - the Pod hardening toolkit 

**Work from this directory:** `cd 28-elevation-of-privilege` 

**Goal:** work through every layer the book covers for stopping a compromised container from gaining more
than it started with: the Node authorizer's own scoping, running as a non-root user, dropping Linux
capabilities, filtering syscalls with seccomp, blocking privilege escalation outright, and finally
combining all of it with the modern replacement for PodSecurityPolicy (deprecated and removed, as the
chapter's own note says): Pod Security Admission.

**Starting state:** kind cluster `lab-a` (3 nodes), kubectl context `kind-lab-a`
with default namespace `lab`, and nothing of your own in it.
**Ending state:** everything from this session deleted, including the `hardened` namespace.

**Elevation of privilege** is the last STRIDE category: gaining more access than you were granted. Spoofing
(Session 25) gets an attacker *in*; tampering (Session 26) lets them *change* things; elevation of privilege
is what turns a small foothold — one compromised container — into control over much more. Every control in
this session answers the same question: *if an attacker's code is already running inside this container,
what can it still not do?*

Read the top of `pods-user.yml`, `pods-caps.yml` and `hardened.yml` before you start.

---

## Golden rule

Before any command that changes something, know **which cluster and which
namespace** you are on:

    kubectl config current-context
    kubectl config get-contexts           # NAMESPACE column; empty = default

Applying to the wrong cluster, or looking in the wrong namespace, are the two
most common real-world mistakes.

> **Run this lab on the kind cluster named in the session, never on `docker-desktop` or a real
> cluster.** Several steps *play the attacker* (forging certificates, reading secrets from a node).
> Only ever do that on a throwaway lab cluster that you own.

## Prerequisites

    docker version
    kind version
    kubectl version --client
    openssl version
    curl --version

Docker must be running. No cloud and no extra tools are needed.

---

## Starting checks

    kubectl config current-context        # kind-lab-a
    kubectl get nodes                     # 3 nodes, all Ready
    kubectl config get-contexts           # NAMESPACE lab on kind-lab-a
    kubectl get pods,ns hardened 2>&1 | grep -v NotFound   # nothing of yours in lab; hardened absent is fine

All match: go straight to Step 104.

### Bootstrap (if anything above is missing)

No `lab-a` cluster yet (check with `kind get clusters`):

    kind create cluster --name lab-a --config cluster.yml
    kubectl apply -f namespace.yml
    kubectl config set-context --current --namespace=lab

Cluster exists but the namespace default is wrong or missing:

    kubectl config use-context kind-lab-a
    kubectl apply -f namespace.yml
    kubectl config set-context --current --namespace=lab

Leftovers in `lab` from other sessions or experiments:

    kubectl delete ns lab
    kubectl apply -f namespace.yml

Completely broken cluster: `kind delete cluster --name lab-a`, then the first block above.

---

## Step 104: The Node authorizer - a kubelet can't read everything

**Do**

    kubectl get nodes
    kubectl create secret generic node-secret -n lab --from-literal=k=only-for-the-worker-pod
    kubectl apply -f node-secret-pod.yml
    kubectl wait --for=condition=Ready pod/node-secret-user --timeout=90s
    kubectl exec node-secret-user -- cat /etc/s/k; echo
    kubectl get --raw /api/v1/nodes | grep -o '"name":"[^"]*"' | head -3
    kubectl auth can-i get secrets --as system:node:lab-a-worker --as-group system:nodes -n lab
    kubectl auth can-i get secret/node-secret --as system:node:lab-a-worker2 --as-group system:nodes -n lab

**Expect**

- `node-secret-user` runs fine on `lab-a-worker` (it's `nodeName`-pinned there) and reads the Secret through
  its mounted volume as normal.
- `can-i ... --as system:node:lab-a-worker` for the Secret it legitimately needs: **yes**. The **same
  question asked as `lab-a-worker2`** (a different, equally legitimate node, just not the one running this
  pod): **no** — Forbidden, even though `lab-a-worker2` is a real, trusted cluster node.

**Why**

This is the book's **Node authorization mode**, the third authorizer alongside RBAC and webhook (lab 8 only
covered RBAC in depth): every kubelet authenticates as `system:node:<its own name>`, and the Node authorizer
restricts what it may read to **only the objects (Secrets, ConfigMaps, PVs...) referenced by pods actually
scheduled on it.** So compromising one node's kubelet doesn't hand an attacker every Secret in the cluster,
only the ones that node legitimately needs — a built-in elevation-of-privilege boundary between nodes that
costs you nothing to configure, because it's always on.

---

## Step 105: Running as non-root, and what the kubelet enforces for you

**Do**

    kubectl apply -f pods-user.yml
    kubectl wait --for=condition=Ready pod/root-demo pod/nonroot-demo pod/two-uids --timeout=90s
    kubectl exec root-demo -- id
    kubectl exec nonroot-demo -- id
    kubectl exec -c first two-uids -- id
    kubectl exec -c second two-uids -- id
    kubectl get pod must-be-nonroot -o jsonpath='{.status.phase}{"\n"}'
    kubectl describe pod must-be-nonroot | tail -6

**Expect**

- `root-demo`: **`uid=0(root)`**, the plain busybox default, exactly as powerful inside the container as root
  normally is.
- `nonroot-demo`: **`uid=1000`**, set purely by the pod-level `securityContext.runAsUser`.
- `two-uids`: the `first` container is **`uid=1000`** (inherits the pod-level setting); `second` is
  **`uid=2000`** (its own container-level setting overrides the pod's).
- `must-be-nonroot` never reaches `Running`: it stays `Pending`, and `describe` shows
  **`CreateContainerConfigError`** with a message that the container's image wants to run as root but
  `runAsNonRoot` was set.

**Why**

Root inside a container is still the single most dangerous default the book names: an escape from a
root-owned container often lands you as root on the **host**, not just the container. `runAsUser` lets you
force a specific UID; `runAsNonRoot: true` is the safety net that *refuses to start* a container whose image
would otherwise silently run as root — a mistake caught at admission time rather than discovered later.

---

## Step 106: Capabilities and privilege escalation

**Do**

    kubectl apply -f pods-caps.yml
    kubectl wait --for=condition=Ready pod/caps-default pod/caps-dropped pod/caps-netadmin pod/noprivesc --timeout=90s
    kubectl exec caps-default -- sh -c 'touch /tmp/f && chown 1:1 /tmp/f && echo "chown: ok"'
    kubectl exec caps-dropped -- sh -c 'touch /tmp/f && chown 1:1 /tmp/f && echo "chown: ok"' 2>&1
    kubectl exec caps-netadmin -- ip addr add 10.99.99.99/32 dev lo && echo "ip addr add: ok"
    kubectl exec caps-default -- ip addr add 10.99.99.99/32 dev lo 2>&1
    kubectl exec caps-default -- grep NoNewPrivs /proc/1/status
    kubectl exec noprivesc -- grep NoNewPrivs /proc/1/status

**Expect**

- `caps-default` can `chown` the file (the runtime's default set includes **CHOWN**); `caps-dropped`
  (`drop: ["ALL"]`) **cannot**: *Operation not permitted*.
- `caps-netadmin` (default set **plus NET_ADMIN**) can add an address to the loopback interface;
  `caps-default` **cannot** (*Operation not permitted*: that specific privilege isn't in the default set).
- `grep NoNewPrivs` shows **`0`** for `caps-default` (a child process *could* gain more privileges, say via a
  setuid binary) and **`1`** for `noprivesc`: the kernel flag that makes that impossible.

**Why**

The book frames root's power as a bundle of ~30 small, separately grantable **capabilities** rather than an
all-or-nothing switch. `drop: ["ALL"]` then `add:` back only what's proven necessary is the least-privilege
pattern the book recommends — a far smaller attack surface than "runs as root" or even "runs as a non-root
user with the default capability set" (notice `caps-default` still runs as root here; the two controls are
independent and usually combined). `allowPrivilegeEscalation: false` closes a separate door: even with
capabilities, a process shouldn't be able to claim *more* than it started with, which matters most for
setuid binaries and certain syscalls.

---

## Step 107: Filtering syscalls with seccomp

**Do**

    kubectl apply -f pods-seccomp.yml
    kubectl wait --for=condition=Ready pod/seccomp-unconfined pod/seccomp-default --timeout=90s
    kubectl exec seccomp-unconfined -- grep Seccomp /proc/1/status
    kubectl exec seccomp-default -- grep Seccomp /proc/1/status
    kubectl get pod seccomp-unconfined -o jsonpath='{.spec.securityContext.seccompProfile}{"\n"}'
    kubectl get pod seccomp-default -o jsonpath='{.spec.securityContext.seccompProfile}{"\n"}'

**Expect**

- `seccomp-unconfined`: `Seccomp: 0` — **no filtering at all**. (This is what most pods get by default on
  many clusters unless you opt in.)
- `seccomp-default`: `Seccomp: 2` — a filter is active (mode 2 is the kernel's "filter" mode, as opposed to
  0 = disabled or 1 = strict).

**Why**

Capabilities control *categories* of privilege; seccomp controls the much finer-grained **individual syscalls**
a process may ask the kernel to perform. `RuntimeDefault` applies the container runtime's own
well-tested allow-list (the book's recommended starting point if you haven't built a custom profile), and
`Localhost` profiles (one step further, not exercised here) let you ship a bespoke, minimal allow-list per
application — the book's "non-blocking" mode for *building* such a profile by logging every syscall a
working app actually makes, then allow-listing only those.

---

## Step 108: Combine everything, the modern way (Pod Security Admission)

**Do**

    kubectl apply -f hardened.yml
    kubectl wait --for=condition=Ready pod/hardened-app -n hardened --timeout=90s
    kubectl exec -n hardened hardened-app -- id
    kubectl exec -n hardened hardened-app -- grep NoNewPrivs /proc/1/status
    kubectl exec -n hardened hardened-app -- grep CapEff /proc/1/status
    kubectl exec -n hardened hardened-app -- grep Seccomp /proc/1/status
    kubectl exec -n hardened hardened-app -- sh -c 'echo x > /etc/test' 2>&1
    kubectl exec -n hardened hardened-app -- sh -c 'echo x > /tmp/test && cat /tmp/test'
    kubectl apply -f pods-caps.yml -n hardened 2>&1 | tail -6

**Expect**

- `id`: **`uid=1000 gid=3000`**, no supplementary root group.
- `NoNewPrivs`: **1**. `CapEff` (effective capabilities): **`0000000000000000`** — zero, every single one
  dropped. `Seccomp`: **2**.
- `/etc` is read-only (fails); `/tmp` (the mounted `emptyDir`) works.
- Re-applying `pods-caps.yml`'s **`caps-default`** (plain busybox, no hardening) into the `hardened`
  namespace is **refused** by Pod Security Admission: a violation of the `restricted` standard (root user,
  no dropped capabilities, no seccomp profile — the exact gaps this session just walked through one at a
  time).

**Why**

This closes the chapter's own arc: it introduces a detailed, line-by-line PodSecurityPolicy example, then
notes in its own deprecation warning that PSP was removed and replaced by the **PodSecurity admission
controller**. You've now built, piece by piece, almost every setting that example PSP enforced
(`allowPrivilegeEscalation: false`, dropped capabilities, non-root, a restricted seccomp profile,
`readOnlyRootFilesystem`) — and seen that the modern way to *mandate* them across a namespace, with zero
per-pod YAML required from anyone deploying into it, is the `restricted` Pod Security standard (which you
already met hands-on in the API Security and RBAC lab's admission-control session). `hardened.yml` adds a
few extra habits — dropped capabilities entirely, a read-only root, explicit resource limits, no
ServiceAccount token — that PSA's labels alone don't force, but that round out real defence in depth.

---

## Cleanup for this session

    kubectl delete pod node-secret-user root-demo nonroot-demo two-uids must-be-nonroot -n lab --ignore-not-found
    kubectl delete pod caps-default caps-dropped caps-netadmin noprivesc -n lab --ignore-not-found
    kubectl delete pod seccomp-unconfined seccomp-default -n lab --ignore-not-found
    kubectl delete secret node-secret -n lab --ignore-not-found
    kubectl delete ns hardened --ignore-not-found
    kubectl get pods,secrets -n lab

---

## End of Session 28: checkpoint

    kubectl get pods,secrets -n lab       # No resources found
    kubectl get ns hardened               # NotFound

---

## Troubleshooting

| Symptom | Check |
|---|---|
| `node-secret-user` stuck `Pending` | `nodeName: lab-a-worker` requires that exact node to exist and have capacity: `kubectl get nodes` |
| Both `can-i --as system:node:...` answers say `no` | `--as-group system:nodes` must be included too: the Node authorizer checks the group, not just the username |
| `must-be-nonroot` never fails as expected | Confirm the busybox image really defaults to root (`docker run --rm busybox:1.37 id` locally, if you have docker); some images already set a non-root user |
| `chown`/`ip addr add` succeed where the lab says they shouldn't | Confirm you `exec`'d into the right pod name; retest with `kubectl get pod <name> -o yaml \| grep -A3 capabilities` |
| `grep Seccomp`/`grep CapEff` shows nothing | Not every container image ships a `/proc`-reading `grep`; busybox's does — confirm the image tag is `busybox:1.37` |
| `hardened.yml` pod refused at admission | That's the point for the *second* apply in Step 108; if the FIRST apply (the hardened pod itself) is refused, compare it line by line against the `restricted` requirements from lab 8's admission session |
| `no such file` when applying | Wrong directory: `cd` into this session's directory |

## Handy flags

    kubectl auth can-i <verb> <resource> --as <user> -n <ns>     what a subject may do
    kubectl exec <pod> -- <command>      run a command in a pod
    kubectl describe pod <name>          events: why a pod can't start
    docker exec <node> <command>         run a command ON a kind node (a Docker container)

## Done when you can, without looking

- [ ] explain what the Node authorizer restricts, and why it limits blast radius between compromised nodes
- [ ] force a container to run as non-root, at the pod and at the container level, and explain `runAsNonRoot`'s safety-net behaviour
- [ ] drop all capabilities and add back only a named few, and explain why that's preferred over "just don't run as root"
- [ ] explain `allowPrivilegeEscalation` and the kernel's `no_new_privs` flag
- [ ] explain seccomp's four profile types and which one is the sensible default starting point
- [ ] build a single pod that satisfies every control in this session, and explain why PodSecurityPolicy was replaced by Pod Security Admission

## Stretch ideas

- Build a **non-blocking seccomp** experiment: find a tool or sidecar that can record a workload's actual syscalls, and turn the result into a custom `Localhost` profile.
- Read `kubectl explain pod.spec.securityContext.sysctls`, and the book's `forbiddenSysctls: ['*']` PSP setting: what replaces it today?
- Compare this session's `hardened.yml` against the full example PSP in the book (page 257): map every PSP field to its modern equivalent (PSA label, `securityContext` field, or NetworkPolicy from the previous session).
- Read about **user namespaces** for pods (the book's other suggestion for the same problem) and check whether your Kubernetes version supports them as a stable feature yet.
