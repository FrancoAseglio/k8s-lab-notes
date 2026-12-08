# Session 26: Tampering and repudiation - integrity and proof 

**Work from this directory:** `cd 26-tampering-repudiation`

**Goal:** see *tampering* (maliciously changing something) and *repudiation* (denying you did it) as two
sides of one coin, and the two defences that answer them: making a live container's filesystem immutable,
and giving the API server an audit trail that proves who did what, when, and to what, so an action cannot
later be denied.

**Starting state:** no cluster named `stride-a`. This session builds its **own** two-node cluster: a
control-plane node with **API audit logging** enabled, and a worker with a **per-pod process limit**. It needs
nothing from the other sessions (the process limit is used in Session 27, built here so it only needs
building once).
**Ending state:** the `lab` namespace emptied; the `stride-a` cluster and the audit log files stay (Session
27 reuses them), unless you choose to tear it all down at the very end.

**Tampering vs repudiation.** *Tampering* is changing something maliciously, to cause denial of service or
elevation of privilege (the book's own framing). *Repudiation* is being able to deny you did something.
They connect directly: the best defence against tampering being effective is making it **impossible to
deny** — an attacker who knows every write is logged, attributed and alerted on gains much less by tampering
in the first place.

Read the top of `kind-stride.yml`, `audit-policy.yml` and `pod-readonly.yml` before you start.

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

    kubectl config current-context        # kind-stride-a
    kubectl get nodes                     # 2 nodes, all Ready
    kubectl config get-contexts           # NAMESPACE lab on kind-stride-a
    docker exec stride-a-control-plane ls /var/log/kubernetes/audit    # audit.log present
    kubectl get pods                      # No resources found

All match: go straight to Step 95.

### Bootstrap (if anything above is missing)

This session needs the cluster **`stride-a`**: one control-plane node with **API audit logging** switched on, and
one worker whose kubelet limits **processes per pod**. Build it from this directory (avoid spaces in the path):

    mkdir audit
    cp audit-policy.yml audit/
    sed "s|__AUDIT_DIR__|$PWD/audit|" kind-stride.yml > kind-stride.generated.yml
    kind create cluster --name stride-a --config kind-stride.generated.yml
    kubectl apply -f namespace.yml
    kubectl config set-context --current --namespace=lab

Check that both special settings are active:

    docker exec stride-a-control-plane ls /var/log/kubernetes/audit
    kubectl get --raw /api/v1/nodes/stride-a-worker/proxy/configz | grep -o '"podPidsLimit":[0-9]*'

You should see `audit.log` listed and `"podPidsLimit":150`.

Cluster exists but the context or namespace default is wrong:

    kubectl config use-context kind-stride-a
    kubectl apply -f namespace.yml
    kubectl config set-context --current --namespace=lab

Leftovers from other sessions or experiments:

    kubectl delete ns lab dos net --ignore-not-found
    kubectl apply -f namespace.yml

Completely broken cluster: `kind delete cluster --name stride-a`, `rm -rf audit kind-stride.generated.yml`, then the first block above.
(If you already created `stride-a` from the other session's directory, just use it.)

---

## Step 95: Build the audited cluster, and what the API server records

**Do** (if you just finished the bootstrap, skip straight to the `kubectl` lines)

    kubectl config current-context
    docker exec stride-a-control-plane tail -5 /var/log/kubernetes/audit/audit.log
    kubectl create namespace watched
    docker exec stride-a-control-plane tail -5 /var/log/kubernetes/audit/audit.log | python3 -m json.tool 2>/dev/null | tail -20 || docker exec stride-a-control-plane tail -1 /var/log/kubernetes/audit/audit.log
    kubectl create secret generic shh -n watched --from-literal=password=hunter2
    docker exec stride-a-control-plane sh -c "grep '\"name\":\"shh\"' /var/log/kubernetes/audit/audit.log | tail -1" | python3 -m json.tool 2>/dev/null | grep -A3 requestObject || echo "(requestObject absent: by design)"
    kubectl delete namespace watched

**Expect**

- `audit.log` already has entries: creating the cluster itself generated dozens.
- Creating the `watched` namespace adds an event with `"verb":"create"`, your **`user.username`** (the
  cluster admin), a **`sourceIPs`** address, a precise **timestamp**, and `"objectRef":{"resource":"namespaces","name":"watched"}`.
- The Secret's audit event is recorded, but **without its contents**: the policy sets `secrets` to
  `Metadata` level on purpose (see the comments in `audit-policy.yml`), so the password itself never lands
  in a log file. Audit logs are themselves sensitive and need protecting, as the book stresses, so they
  should record the *least* that still proves what happened.

**Why**

This is **non-repudiation**: a record of **who** (user and groups), **what** (verb and resource), **when**
(timestamp) and **where** (source IP) for every request, exactly the fields the book lists. Auditing isn't
on by default; you built a cluster that enables it in Step 1's bootstrap, the way a real cluster operator
would.

---

## Step 96: Make a live container tamper-resistant

**Do**

    kubectl apply -f pod-readonly.yml
    kubectl wait --for=condition=Ready pod/readonly --timeout=90s
    kubectl exec readonly -- sh -c "echo oops > /etc/hacked.txt" 2>&1
    kubectl exec readonly -- sh -c "echo oops > /ro/hacked.txt" 2>&1
    kubectl exec readonly -- sh -c "echo fine > /scratch/notes.txt && cat /scratch/notes.txt"
    kubectl get pod readonly -o jsonpath='{.spec.containers[0].securityContext.readOnlyRootFilesystem}{"\n"}'
    docker exec stride-a-control-plane tail -3 /var/log/kubernetes/audit/audit.log

**Expect**

- Writing to `/etc` (the root filesystem) and to the read-only mounted volume at `/ro` both fail with
  **`Read-only file system`**: even with a shell inside the container, nothing can be changed.
- Writing to `/scratch` (the writable `emptyDir`) succeeds, and the file reads back.
- The audit log doesn't show the *inside-the-container* write attempts (that's outside Kubernetes' view
  entirely; see the stretch ideas for host-level auditing), but it **does** show the `exec` calls
  themselves, including the command, if your policy requests that level of detail for `pods/exec`.

**Why**

This is the book's defence against tampering with running applications: `readOnlyRootFilesystem: true`
guarantees that **even a fully compromised process** (one that got arbitrary code execution) cannot
persist a change, drop a new binary, or rewrite the app, because the filesystem itself refuses the write at
the kernel level. It costs nothing for most apps (give them one `emptyDir` for genuine scratch space, as here).

**Try**

    kubectl exec readonly -- pkill sleep 2>&1          # a compromised process might also try to kill the main one
    kubectl get pod readonly                            # restarted? still read-only?

---

## Step 97: Watch a privileged change happen, live

Two terminals, both on `kind-stride-a`.

**Terminal 1**

    docker exec stride-a-control-plane tail -f /var/log/kubernetes/audit/audit.log | grep --line-buffered '"objectRef":{"resource":"secrets"'

**Terminal 2**

    kubectl create secret generic demo -n lab --from-literal=k=v1
    kubectl patch secret demo -n lab -p '{"stringData":{"k":"v2"}}'
    kubectl delete secret demo -n lab

**Expect**

In terminal 1, three lines appear as you run each command: **`"verb":"create"`**, **`"verb":"patch"`**, **`"verb":"delete"`**,
each naming the Secret, your username, and a timestamp — none showing the value `v1` or `v2` themselves.

**Why**

This is the practical shape of non-repudiation: a complete, time-ordered, attributed history of *every* change
to a sensitive object, without the log itself becoming a second copy of the secret. If someone later claims
"I never touched that Secret", this is the record that settles it, provided the log store itself is
protected (see Step 98's warning).

---

## Step 98: Why the log store's own integrity matters

**Do**

    docker exec stride-a-control-plane ls -la /var/log/kubernetes/audit/
    docker exec stride-a-control-plane sh -c 'echo "forged entry: nothing happened here" >> /var/log/kubernetes/audit/audit.log'
    docker exec stride-a-control-plane tail -1 /var/log/kubernetes/audit/audit.log
    docker exec stride-a-control-plane sh -c 'cat /var/log/kubernetes/audit/audit.log > /dev/null; rm /var/log/kubernetes/audit/audit.log; : > /var/log/kubernetes/audit/audit.log'
    docker exec stride-a-control-plane wc -l /var/log/kubernetes/audit/audit.log

**Expect**

- Anyone with access to the control-plane node (here: you, via `docker exec`, simulating root on that
  machine) can **append a fake line** straight into the log, or **wipe the whole file**, with no trace left
  inside the log itself.
- After the wipe, `wc -l` shows **0**: every record of every action taken up to now in this cluster is
  gone.

**Why**

This is the book's own warning carried to its logical end: *"If the security of the central log store is
compromised, you can no longer trust the logs, and their contents can be repudiated."* An audit log that
lives on the same machine an attacker (or a careless admin) can reach is not a durable record at all. The
fix the book recommends is a DaemonSet-deployed agent shipping these logs to a **separate, secured, central
store** the moment they're written, so that even a fully compromised node can't retroactively rewrite
history. Expect the next deployed pod's audit events to simply be missing a gap now — appropriate, since
your "attacker" just destroyed the evidence.

---

## Cleanup for this session

    kubectl delete secret demo -n lab --ignore-not-found
    kubectl delete pod readonly -n lab --ignore-not-found
    kubectl get pods,secrets -n lab

**Leave the `stride-a` cluster running**: Session 27 reuses it (and its PID-limited worker). Only tear it
down once you are done with both sessions:

    kind delete cluster --name stride-a
    rm -rf audit kind-stride.generated.yml

---

## End of Session 26: checkpoint

    kubectl get pods,secrets -n lab       # No resources found
    docker exec stride-a-control-plane wc -l /var/log/kubernetes/audit/audit.log   # 0 (you wiped it in Step 98)

---

## Troubleshooting

| Symptom | Check |
|---|---|
| `tail: cannot open '/var/log/kubernetes/audit/audit.log'` | The cluster wasn't built with the bootstrap in this session (or `27-disclosure-dos`): recreate it from the `kind-stride.yml` in either directory |
| No new lines appear when you expect them | Check you are on `kind-stride-a`, not `kind-lab-a`: `kubectl config current-context` |
| `grep` in terminal 1 shows nothing | Audit writes can buffer briefly; wait a second, or drop `--line-buffered` support issues by using `grep -a` |
| Read-only pod still lets you write | Check `readOnlyRootFilesystem` really is `true` on *that* container (`kubectl get pod readonly -o yaml`) |
| `docker exec stride-a-control-plane`: no such container | `docker ps`: confirm the node name; it should be `stride-a-control-plane` |
| `no such file` when applying | Wrong directory: `cd` into this session's directory |

## Handy flags

    kubectl auth can-i <verb> <resource> --as <user> -n <ns>     what a subject may do
    kubectl exec <pod> -- <command>      run a command in a pod
    kubectl describe pod <name>          events: why a pod can't start
    docker exec <node> <command>         run a command ON a kind node (a Docker container)

## Done when you can, without looking

- [ ] distinguish tampering from repudiation, and explain how non-repudiation counters tampering
- [ ] make a container's filesystem tamper-resistant with `readOnlyRootFilesystem` and an `emptyDir` for scratch space
- [ ] enable API server audit logging and write a policy that captures what matters without leaking secret values
- [ ] read an audit event and name its who/what/when/where fields
- [ ] explain why the audit log store's own security determines whether the logs can be trusted

## Stretch ideas

- Write an audit policy rule with `level: RequestResponse` for a resource of your choice, and compare the extra detail against `Metadata`.
- Simulate the book's own example: use `auditctl` inside a node (`docker exec -it stride-a-worker sh`, if `auditd` is installed) to watch writes to a binary.
- Ship the audit log off the node with a tiny script or a real log-shipping DaemonSet, and show that deleting the node's copy doesn't lose the shipped copy.
- Add `verbs: ["delete"]` only rules at `RequestResponse` across every resource, to build a "who deleted what" view.
