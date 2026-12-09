# Session 27: Information disclosure and denial of service 

**Work from this directory:** `cd 27-disclosure-dos` 

**Goal:** chase a secret value through every place it can leak from a careless pod, and compare it with a
pod built to minimise exposure. Then attack your own cluster's resources three ways (objects, memory,
processes) and watch Kubernetes' built-in limits contain each one, and isolate traffic between pods with
NetworkPolicies so a compromised pod can't simply flood everything it can reach.

**Starting state:** the cluster **`stride-a`** (2 nodes: a control-plane with audit logging, and a worker
with a 150-process-per-pod limit), built in Session 26. If you haven't done that session, the bootstrap
below builds the same cluster from here.
**Ending state:** the `lab`, `dos` and `net` namespaces emptied. The `stride-a` cluster is deleted at the
very end (this is the last session that needs it).

**Information disclosure and DoS, together.** They sit back to back in STRIDE for a reason: *information
disclosure* is sensitive data leaking out; *denial of service* is a resource being exhausted so it can't be
used. Both are failures of **limits**: the first is a failure to limit *where data can go*; the second a
failure to limit *how much of something one actor can consume*. Kubernetes answers both with the same kind
of tool — restricting scope and capping consumption — which is why they share a session here.

Read the top of `pod-leaky.yml`, `pod-safe.yml`, `quota.yml` and `netpol-deny-all.yml` before you start.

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
    kubectl get ns dos net                # NotFound for both: fine, Step 101 creates them
    kubectl get pods,secrets              # No resources found in lab namespace.

All match: go straight to Step 99.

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

## Step 99: Find every place a careless secret leaks

**Do**

    kubectl create secret generic db-creds -n lab --from-literal=password='S3cr3t-leak-me'
    kubectl apply -f pod-leaky.yml
    kubectl wait --for=condition=Ready pod/leaky --timeout=90s
    kubectl exec leaky -- env | grep -i pass
    kubectl get pod leaky -n lab -o yaml | grep -i "literal_password\|secretkeyref" -A2
    kubectl logs leaky -n lab
    kubectl exec leaky -- cat /etc/creds/password; echo
    NODE=$(kubectl get pod leaky -n lab -o jsonpath='{.spec.nodeName}')
    CID=$(docker exec $NODE crictl ps --name leaky -q)
    docker exec $NODE crictl inspect $CID | grep -i -A1 'DB_PASSWORD\|LITERAL_PASSWORD'
    kubectl describe pod leaky -n lab | grep -i pass

**Expect**

- `env` shows **both** `LITERAL_PASSWORD` and `DB_PASSWORD` in the clear: environment variables are visible
  to the process, every child process, anything that reads `/proc/<pid>/environ`, and (as you'll see) the
  container runtime's own metadata.
- The YAML shows `LITERAL_PASSWORD` written straight into the manifest (readable by **anyone who can read
  the Pod object**, no Secret access needed at all) next to `DB_PASSWORD`'s `secretKeyRef` (readable only by
  someone who can also read the Secret, or `exec` into the pod).
- `kubectl logs` shows the password **printed by the app itself**: the single most common real-world leak,
  because logs are routinely shipped to far more places (and far more people) than the Secret ever is.
- `cat /etc/creds/password` shows the Secret as a plain file: obvious once you have a shell, but worth
  confirming directly.
- `crictl inspect` (run on the node itself) shows the environment variables **in the container runtime's own
  state**, a copy that exists entirely outside Kubernetes' Secret handling.
- `kubectl describe pod` does **not** show the literal value anywhere by default, but every other channel
  above already has.

**Why**

This is "hunt the leak" made concrete: a Secret only protects the ONE channel it governs (reads of the
Secret object itself through the API). It does nothing about a value once an app has it in hand — the app can
still print it, and the orchestration layer around it (runtime metadata, environment, manifests) exposes
copies you may not have thought about.

---

## Step 100: The lower-exposure alternative, and what still isn't fixed

**Do**

    kubectl apply -f pod-safe.yml
    kubectl wait --for=condition=Ready pod/safe --timeout=90s
    kubectl exec safe -- env | grep -i pass || echo "nothing found"
    kubectl logs safe -n lab
    kubectl exec safe -- ls -l /etc/creds
    NODE2=$(kubectl get pod safe -n lab -o jsonpath='{.spec.nodeName}')
    docker exec $NODE2 sh -c 'find /var/lib/kubelet/pods -name password 2>/dev/null | head -1'
    docker exec $NODE2 sh -c "cat \$(find /var/lib/kubelet/pods -name password 2>/dev/null | head -1)"; echo

**Expect**

- No `pass*` variable in the environment, and nothing printed in the logs: the two biggest, easiest leaks
  from Step 99 are gone.
- The file is mode **`-r--------`** (owner read-only).
- But: **root on the node can still read the raw file**, straight off the kubelet's own filesystem, with no
  Kubernetes API call at all. The kubelet *had* to put the plaintext somewhere so the container could read
  it, and the node's root user can read anything the node can.

**Why**

This matches the book's point about secrets at rest exactly: the data encryption key (and, here, the
decrypted Secret value itself) still has to live **somewhere the node can read it**, so *node compromise
remains the one leak no in-pod hardening fixes*. That's why the book calls out limiting and auditing access
to nodes (and especially nodes hosting the cluster store) as a **minimum**, not an optional extra, and why
real deployments reach for a KMS or HSM to keep the ultimate decryption keys off the node entirely (you
built encryption-at-rest with a local key file yourself in the ConfigMaps and Secrets lab — go back and note
that the key sat on the control-plane node exactly the way this step describes).

---

## Step 101: Denial of service I - limits that stop resource exhaustion

**Do**

    kubectl apply -f namespaces.yml
    kubectl apply -f quota.yml -f limitrange.yml
    for i in 1 2 3 4 5 6; do kubectl create secret generic s$i -n dos --from-literal=k=v 2>&1 | tail -1; done
    kubectl get resourcequota dos-quota -n dos
    for i in 1 2 3 4; do kubectl expose pod web-$i -n dos --port=80 --dry-run=client -o yaml 2>/dev/null; kubectl create service clusterip svc$i -n dos --tcp=80:80 2>&1 | tail -1; done
    kubectl run default-sized -n dos --image=busybox:1.37 --command -- sleep 86400
    kubectl get pod default-sized -n dos -o jsonpath='{.spec.containers[0].resources}{"\n"}'
    kubectl apply -f pod-memory-hog.yml
    kubectl wait --for=jsonpath='{.status.phase}'=Failed pod/hog -n dos --timeout=60s || true
    kubectl get pod hog -n dos -o jsonpath='{.status.containerStatuses[0].lastState.terminated.reason}{"\n"}'
    kubectl get pod default-sized -n dos    # still here, unaffected

**Expect**

- Secrets `s1` through `s5` are created; **`s6` is refused**: *exceeded quota: dos-quota, ... used: count/secrets=5, limited: count/secrets=5*.
- `svc1`-`svc3` succeed, **`svc4` is refused** the same way (the quota's `services: "3"`).
- `default-sized` (no resources declared) gets the LimitRange's defaults: **requests cpu 50m / memory 32Mi,
  limits cpu 100m / memory 128Mi**: every pod in this namespace is bounded, whether or not its author thought
  about it.
- `hog` (limit 64Mi, tries to hold ~150MB) ends with reason **`OOMKilled`**: the kernel kills the one
  container that broke its promise. `default-sized` (and anything else in the namespace) is untouched: the
  damage stayed inside its own cgroup.

**Why**

This is the book's DoS section almost verbatim: **object-count quotas** (Pods, Services, Secrets,
ConfigMaps) stop a tenant or a runaway script from filling the cluster's database (etcd) with objects;
**compute limits** stop one container from starving the node of memory or CPU that other pods need. Neither
needs an attacker: a bug that leaks Secrets in a loop, or a memory leak in a normal app, is contained exactly
the same way.

---

## Step 102: Denial of service II - the process (PID) limit, and a fork storm

**Do**

    kubectl apply -f pod-forkbomb.yml
    kubectl wait --for=jsonpath='{.status.phase}'=Succeeded pod/forkbomb -n dos --timeout=60s || kubectl get pod forkbomb -n dos
    kubectl logs forkbomb -n dos
    kubectl get --raw /api/v1/nodes/stride-a-worker/proxy/configz | grep -o '"podPidsLimit":[0-9]*'
    kubectl run other -n dos --image=busybox:1.37 --command -- sleep 20
    kubectl wait --for=condition=Ready pod/other -n dos --timeout=60s
    kubectl exec other -n dos -- echo "the node still schedules and runs new pods fine"

**Expect**

- The log shows **`pids.max = 150`** (the cgroup limit the kubelet set from `podPidsLimit`), a string of
  **`can't fork: Resource temporarily unavailable`** errors once the pod hits that ceiling, and a final
  process count close to, but not exceeding, 150.
- A brand-new pod (`other`) starts normally on the same worker **while `forkbomb` is still running**: the
  node's own process table, and every other workload, were protected.

**Why**

This is the book's fork-bomb scenario turned into something you can actually trigger: without
`podPidsLimit`, a single runaway (or malicious) pod could exhaust the entire node's PID space, taking down
every other pod on it **and the kubelet itself**. The limit confines the blast radius to the one offending
pod, which typically ends up restarted rather than taking the node with it. As the book notes, choosing the
right number needs an estimate of how many processes your real pods need; 150 here is deliberately tight for
the demo.

---

## Step 103: Denial of service III - NetworkPolicy, so a compromised pod can't reach everything

**Do**

    kubectl apply -f net-app.yml
    kubectl wait --for=condition=Ready pod/web pod/client-ok pod/client-other -n net --timeout=90s
    kubectl exec client-ok -n net -- curl -s -o /dev/null -w "client-ok: %{http_code}\n" --max-time 3 web
    kubectl exec client-other -n net -- curl -s -o /dev/null -w "client-other: %{http_code}\n" --max-time 3 web
    kubectl apply -f netpol-deny-all.yml
    kubectl exec client-ok -n net -- curl -s -o /dev/null -w "client-ok: %{http_code}\n" --max-time 3 web; echo "exit: $?"
    kubectl exec client-other -n net -- curl -s -o /dev/null -w "client-other: %{http_code}\n" --max-time 3 web; echo "exit: $?"
    kubectl apply -f netpol-allow-client.yml
    kubectl exec client-ok -n net -- curl -s -o /dev/null -w "client-ok: %{http_code}\n" --max-time 3 web
    kubectl exec client-other -n net -- curl -s -o /dev/null -w "client-other: %{http_code}\n" --max-time 3 web; echo "exit: $?"
    kubectl get networkpolicy -n net

**Expect**

- Before any policy: **both** clients get `200`. Every pod can reach every other pod by default, which is
  exactly the risk the book flags: one compromised pod can reach, probe or flood anything else in the
  cluster.
- After `netpol-deny-all.yml`: **both** clients now **time out** (exit code 28, no HTTP code at all). If
  instead both still succeeded, your kind cluster's network plugin doesn't enforce NetworkPolicy yet; see
  Troubleshooting.
- After `netpol-allow-client.yml` is added: `client-ok` is back to `200`; `client-other` **still times out**.
  The two policies combine: deny everything, then open exactly one door.

**Why**

This is a direct, hands-on instance of the book's **defence-in-depth diagram** (Figure 15.1): network-layer
policy is the first gate a request has to pass, before mutual TLS or application-level authorization are
even reached. It's also a direct defence against both halves of this session's title: it limits **where
data (and attacks) can flow** (information disclosure) and **who can even attempt to flood a given pod**
(denial of service), by shrinking the reachable surface from "everything" to "named, deliberate exceptions."

---

## Cleanup for this session

    kubectl delete pod leaky safe -n lab --ignore-not-found
    kubectl delete secret db-creds -n lab --ignore-not-found
    kubectl delete ns dos net
    kubectl get pods,secrets -n lab

This is the last session that needs `stride-a`. Tear the whole cluster down now:

    kind delete cluster --name stride-a
    rm -rf audit kind-stride.generated.yml
    kind get clusters
    kubectl config get-contexts

If no context is current afterwards, pick one: `kubectl config use-context kind-lab-a` (if it exists) or
`docker-desktop`.

---

## End of Session 27: checkpoint

    kind get clusters                     # no stride-a
    kubectl config get-contexts           # no kind-stride-a

---

## Troubleshooting

| Symptom | Check |
|---|---|
| `pods-user`/`crictl` commands fail: no such container | `crictl ps --name leaky` ran on the wrong node; re-derive `$NODE` from `kubectl get pod ... -o jsonpath='{.spec.nodeName}'` |
| Both clients still succeed after `netpol-deny-all.yml` | Your kind image's default CNI (kindnetd) may not enforce NetworkPolicy on this cluster: `kind version`, and check for a newer kind release; as a workaround, install Calico or another CNI that does |
| `forkbomb` never shows `can't fork` | Confirm the worker really has the limit: `kubectl get --raw /api/v1/nodes/stride-a-worker/proxy/configz \| grep podPidsLimit`; make sure the pod landed on `stride-a-worker`, not the control-plane |
| `hog` pod stays `Pending` | `kubectl describe pod hog -n dos`: check the LimitRange and quota were applied first |
| 6th Secret/4th Service is accepted, not refused | `kubectl get resourcequota dos-quota -n dos`: confirm it applied before you created the objects |
| `no such file` when applying | Wrong directory: `cd` into this session's directory |

## Handy flags

    kubectl auth can-i <verb> <resource> --as <user> -n <ns>     what a subject may do
    kubectl exec <pod> -- <command>      run a command in a pod
    kubectl describe pod <name>          events: why a pod can't start
    docker exec <node> <command>         run a command ON a kind node (a Docker container)

## Done when you can, without looking

- [ ] list at least four distinct places a Secret value can leak from a careless pod
- [ ] explain why node-level access defeats in-pod secret hardening, and why that's not a flaw you can code around
- [ ] use ResourceQuota (object counts) and LimitRange (per-container defaults and max) to contain both DoS and sprawl
- [ ] explain `podPidsLimit` and the fork-bomb scenario it defends against
- [ ] write a default-deny NetworkPolicy and then one allow rule on top of it
- [ ] connect information disclosure and denial of service as both being, fundamentally, failures of a limit

## Stretch ideas

- Add an **egress** NetworkPolicy to `net-app.yml`'s pods, restricting what `web` itself is allowed to call out to.
- Try `kubectl explain limitrange.spec.limits` and add a `type: Pod` limit alongside the `type: Container` one.
- Reproduce Step 99's leak hunt against a real application you use, and see how many channels it actually uses.
- Look up `cpu.cfs_quota_us` and `memory.max` under `/sys/fs/cgroup` on a node, and map them back to the `resources` you set in a Pod spec.
