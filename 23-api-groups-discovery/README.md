# API groups, versions and discovery

**Work from this directory:** `cd 23-api-groups-discovery`  (all file names below are relative to it)

**Goal:** learn how the API is *organized* and how to find your way around it: the core group versus the
named groups, how a resource's **REST path** is built, how to discover resources and fields from the command line
and from the API itself, how versions (alpha, beta, stable) work, and what "resources, objects, operations and
sub-resources" really mean.

**Starting state:** kind cluster `lab-a` (3 nodes), kubectl context `kind-lab-a`
with default namespace `lab`, and nothing of your own in it. You do **not** need the other sessions.
**Ending state:** everything from this session deleted; no `kubectl proxy` left running.

**The shape of the API (chapter 14).** The API started as one flat list; it grew, so it was split into **groups**:

    core group (the original objects)   /api/v1/...                      pods, nodes, services, secrets, namespaces
    named groups (everything new)       /apis/<group>/<version>/...      apps, batch, networking.k8s.io, rbac.authorization.k8s.io ...

and a path always follows the pattern **G**roup / **V**ersion / **R**esource (GVR):

    /apis/apps/v1/namespaces/lab/deployments/web/scale
      |     |   |       |        |        |     |   '-- sub-resource
      |     |   |       |        |        |     '------ name of the object
      |     |   |       |        |        '------------ resource (plural)
      |     |   |       |        '---------------------- the namespace (namespaced resources only)
      |     |   |       '------------------------------- "namespaces/<name>/" segment
      |     |   '--------------------------------------- version
      |     '------------------------------------------- group
      '------------------------------------------------- "apis" = named groups; "api" = the core group

Nothing to read beforehand: the only additional file in this directory is `self-subject-access-review.json`.

---

## Golden rule

Before any command that changes something, know **which cluster and which
namespace** you are on:

    kubectl config current-context
    kubectl config get-contexts           # NAMESPACE column; empty = default

Applying to the wrong cluster, or looking in the wrong namespace, are the two
most common real-world mistakes. This lab creates namespaces and API extensions: use the
kind cluster (`kind-lab-a`), not `docker-desktop` or a real cluster.

## Prerequisites

    docker version
    kind version
    kubectl version --client
    curl --version

Docker must be running. No cloud and no extra tools are needed.

---

## Starting checks

    kubectl config current-context        # kind-lab-a
    kubectl get nodes                     # 3 nodes, all Ready
    kubectl config get-contexts           # NAMESPACE lab on kind-lab-a
    kubectl get pods                      # No resources found

All match: go straight to Step 83.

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

## Step 83: The two kinds of group, and building a REST path

**Do**

    kubectl proxy --port 9000 &
    curl -s http://localhost:9000/api
    curl -s http://localhost:9000/apis | grep -o '"name": *"[^"]*"' | head -40
    curl -s http://localhost:9000/apis/apps
    kubectl get --raw /api/v1/namespaces/lab/pods
    kubectl get --raw /api/v1/nodes | head -c 200; echo
    kubectl get --raw /apis/apps/v1/namespaces/lab/deployments
    kubectl get --raw /apis/storage.k8s.io/v1/storageclasses | head -c 200; echo
    kubectl get --raw /apis/v1/pods
    kubectl get --raw /api/v1/deployments
    kubectl get --raw /apis/apps/v1/namespaces/lab/deployments/nope

**Expect**

- `/api` returns an **`APIVersions`** object listing just `"v1"`: the **core group** (it has no name).
- `/apis` returns an **`APIGroupList`**: the **named groups** (`apps`, `batch`, `networking.k8s.io`, `storage.k8s.io`,
  `rbac.authorization.k8s.io`...). `/apis/apps` shows that group's versions and its **`preferredVersion`**
  (`apps/v1`).
- The path for **pods** (core, namespaced) is `/api/v1/namespaces/lab/pods`; for **nodes** (core, cluster-scoped)
  `/api/v1/nodes`; for **deployments** (group `apps`) `/apis/apps/v1/namespaces/lab/deployments`; for **storage classes**
  (group `storage.k8s.io`, cluster-scoped) `/apis/storage.k8s.io/v1/storageclasses`. Each answers with a **`...List`**.
- The mistakes fail with **NotFound**: pods are *not* under `/apis`, and deployments are *not* in the core group; a deployment
  that doesn't exist is a 404 too.

**Why**

Rules for building any path: **core** -> `/api/v1`; **named** -> `/apis/<group>/<version>`; **namespaced** resources add
`/namespaces/<namespace>`; then the **plural resource name**, then optionally `/<name>` and `/<sub-resource>`. You will never
write most of these by hand, but this is exactly what kubectl, every client library and every RBAC rule works with (the
`apiGroups` in a Role are these group names, with `""` for the core group).

**Try**

    kubectl get --raw /apis/apps/v1 | head -c 300; echo

---

## Step 84: Discover what exists

**Do**

    kubectl api-resources | head -20
    kubectl api-resources -o wide | grep -E '^(NAME|pods|deployments|storageclasses|ingresses) '
    kubectl api-resources --namespaced=false | head -15
    kubectl api-resources --api-group=apps
    kubectl api-resources --api-group=''
    kubectl api-versions | sort | head -30
    kubectl explain pod
    kubectl explain pod.spec.containers.image
    kubectl explain deployment.spec.strategy --api-version=apps/v1
    kubectl explain pod.spec --recursive | head -30
    curl -s http://localhost:9000/apis/apps/v1 | grep -E '"name"' | head -24

**Expect**

- `api-resources` lists every resource with its **short name**, **API version** (group/version), whether it is **namespaced**, and
  its **kind**. `-o wide` adds the **verbs** each supports (get, list, watch, create, update, patch, delete...).
- `--namespaced=false` lists the **cluster-scoped** resources (nodes, namespaces, storageclasses, persistentvolumes, clusterroles...).
- `--api-group=apps` shows deployments, replicasets, statefulsets, daemonsets...; `--api-group=''` shows the **core** group.
- `api-versions` lists every `group/version` your server supports (core appears as plain `v1`).
- `kubectl explain` documents the API itself: the resource, then any field by its path, with its type and description.
- The `/apis/apps/v1` document lists the group's resources **and their sub-resources** (names such as `deployments/scale`,
  `deployments/status`).

**Why**

The API is **self-describing**: kubectl needs no built-in knowledge of resources; it asks the server what exists (it caches the
answers under `~/.kube/cache/discovery`). That is why a new custom resource shows up in `kubectl` the moment it is defined (next
session), and why `explain` works for resources your cluster has and your kubectl has never heard of.

**Try** (the chapter's own one-liner; it makes one request per resource, so it takes a minute)

    for kind in $(kubectl api-resources | tail -n +2 | awk '{ print $1 }'); do kubectl explain $kind; done | grep -e "KIND:" -e "VERSION:" | head -40

---

## Step 85: Versions: alpha, beta, stable, and the preferred version

**Do**

    kubectl create deployment web --image=nginx:1.27 -n lab
    kubectl autoscale deployment web --min=1 --max=3 --cpu-percent=50 -n lab
    curl -s http://localhost:9000/apis/autoscaling
    kubectl get --raw /apis/autoscaling/v1/namespaces/lab/horizontalpodautoscalers/web | head -c 600; echo
    kubectl get --raw /apis/autoscaling/v2/namespaces/lab/horizontalpodautoscalers/web | head -c 600; echo
    kubectl get hpa.v1.autoscaling web -n lab -o jsonpath='{.apiVersion}{"\n"}'
    kubectl get hpa.v2.autoscaling web -n lab -o jsonpath='{.apiVersion}{"\n"}'
    kubectl api-versions | grep -E 'alpha|beta' || echo "no alpha or beta APIs are served"
    kubectl get --raw /metrics | grep apiserver_requested_deprecated_apis | head -5
    kubectl delete hpa web -n lab

**Expect**

- `/apis/autoscaling` lists **two stable versions**, `v2` and `v1`, with a **`preferredVersion`** (`autoscaling/v2`): the version
  clients should use by default.
- The **same** HorizontalPodAutoscaler is readable through both. The `v1` form has a single `targetCPUUtilizationPercentage`;
  the `v2` form has a richer `metrics` list. **The API server converts between versions for you**: there is one stored object, and
  versions are different *views* of it. You can create an object through one version and manage it through another.
- `api-versions | grep -E 'alpha|beta'` shows whichever pre-release APIs your server serves (possibly none, possibly several).
- The `apiserver_requested_deprecated_apis` metric lists deprecated APIs that something on the cluster has been *using* (it may
  be empty): the place to look before an upgrade removes an API.

**Why**

| Level | Path example | What to expect |
|---|---|---|
| **alpha** | `/apis/x/v1alpha1` | experimental, may change or vanish; **disabled by default** on many clusters |
| **beta** | `/apis/x/v1beta1` | pre-release, small changes possible; **often enabled**, many use it in production |
| **stable (GA)** | `/apis/x/v1`, `v2` | production-grade; long-term commitment |

The **deprecation policy** the chapter describes: a stable (GA) API is supported for **at least 12 months or 3 releases** after
deprecation, whichever is longer; a beta API gets **9 months** to graduate or release a new beta. When you use a deprecated API,
current versions print a **`Warning: ... is deprecated`** message (you will provoke one yourself in the next session).

---

## Step 86: Resources, objects, operations and sub-resources

**Do**

    curl -s http://localhost:9000/api/v1 | grep -E '"name": "pods/'
    kubectl api-resources -o wide | grep -E 'selfsubjectaccessreviews|tokenreviews|^bindings'
    kubectl auth can-i list pods -n lab -v=8 2>&1 | grep -E 'POST|selfsubjectaccessreviews'
    cat self-subject-access-review.json
    curl -s -X POST -H "Content-Type: application/json" --data-binary @self-subject-access-review.json http://localhost:9000/apis/authorization.k8s.io/v1/selfsubjectaccessreviews | grep -A4 '"status"'
    kubectl get selfsubjectaccessreviews
    curl -s http://localhost:9000/apis/apps/v1/namespaces/lab/deployments/web/scale
    curl -s -X PATCH -H "Content-Type: application/merge-patch+json" -d '{"spec":{"replicas":2}}' http://localhost:9000/apis/apps/v1/namespaces/lab/deployments/web/scale | grep -E '"replicas"'
    kubectl get deployment web -n lab

**Expect**

- The core group lists **sub-resources** such as `pods/log`, `pods/exec`, `pods/status`, `pods/portforward`.
- The review resources (`selfsubjectaccessreviews`, `tokenreviews`) support **only `create`**: they are **operations**, not
  stored objects. `kubectl auth can-i` is just a **POST** to `/apis/authorization.k8s.io/v1/selfsubjectaccessreviews`, and
  your curl does the same: the answer is in **`"allowed": true`**.
- `kubectl get selfsubjectaccessreviews` fails: there is no `list` verb, because nothing is stored.
- `GET .../deployments/web/scale` returns a small **`Scale`** object (`autoscaling/v1`): a *view* of the Deployment with only the
  replica count. Patching it to `2` makes `kubectl get deployment web` show **2** replicas: **scale is a sub-resource with its
  own endpoint.**

**Why**

Everything in the API is a **resource**. Most are **objects** (pods, services: stored state you can create and read back), some are
**lists** (`PodList`), and a few are **operations** (a question asked of the server). **Sub-resources** give an object extra
endpoints with their own permissions: `status`, `scale`, `log`, `exec`. You met them twice already: in lab 8, the Role rule
`resources: ["pods/exec"]` and the admission policy matching `deployments/scale` are exactly these paths.

**Try**

    kubectl api-resources --namespaced=true -o name | wc -l
    kubectl api-resources --namespaced=false -o name | wc -l       # compare how many are namespaced vs cluster-scoped

---

## Cleanup for this session

    kubectl delete deployment web -n lab
    kill %1 2>/dev/null || pkill -f 'kubectl proxy --port 9000'
    jobs
    kubectl get deploy,hpa -n lab

---

## End of Session 23: checkpoint

    kubectl get deploy,hpa,pods -n lab    # No resources found
    curl -s --max-time 2 http://localhost:9000/version || echo "proxy stopped"

---

## Troubleshooting

| Symptom | Check |
|---|---|
| `curl: (7) Failed to connect to localhost port 9000` | The proxy isn't running: `kubectl proxy --port 9000 &` |
| `Error from server (NotFound): the server could not find the requested resource` | A wrong path: core is `/api/v1`, named groups are `/apis/<group>/<version>`; namespaced paths need `/namespaces/<ns>/` |
| `kubectl get --raw` says Forbidden | You are not the admin (wrong context) |
| `hpa.v1.autoscaling` not found | The HPA was already deleted, or the version isn't served: `kubectl api-versions | grep autoscaling` |
| `kubectl get --raw /metrics` is empty or Forbidden | Metrics are available to admins only; "no deprecated API usage" gives no lines |
| `grep -o` shows nothing for `/apis` | Output formatting differs: just read `curl -s .../apis` or use `kubectl api-versions` |
| `no such file` when applying | Wrong directory: `cd` into this session's directory |

## Handy flags

    kubectl get <thing> -v=6              show the HTTP method, URL and status of each request
    kubectl get <thing> -v=8              ... plus headers; -v=9 prints a curl equivalent
    kubectl get --raw <path>              call a REST path directly (no proxy needed)
    kubectl api-resources -o wide         every resource: group, scope, verbs
    kubectl explain <resource>.<field>    the API documentation of a field

## Done when you can, without looking

- [ ] tell the core group from the named groups, and build the REST path for any resource (GVR)
- [ ] say when a path contains `namespaces/<ns>`, and what `api` versus `apis` means
- [ ] list resources, groups, versions and verbs with `api-resources` and `api-versions`
- [ ] explain a field with `kubectl explain`, including `--recursive`
- [ ] explain alpha, beta and stable, the preferred version, and the deprecation policy
- [ ] explain why one object can be read through several versions
- [ ] tell objects, lists, operations and sub-resources apart, and give an example of each

## Stretch ideas

- Read the OpenAPI document: `kubectl get --raw /openapi/v3` and fetch one group's schema.
- List which resources support `watch`: `kubectl api-resources --verbs=watch -o name | head`.
- Use `kubectl get --raw /apis/apps/v1/namespaces/lab/deployments?limit=1` and follow the `continue` token.
- Find the deprecated-API metric after applying a manifest that uses a deprecated version (the next session creates one).
