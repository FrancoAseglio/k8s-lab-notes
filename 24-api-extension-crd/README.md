# Extending the API with CustomResourceDefinitions

**Work from this directory:** `cd 24-api-extension-crd`  (all file names below are relative to it)

**Goal:** add your own resource type to the API, and see that it behaves like a built-in one: REST paths, validation,
`kubectl get`, versions with a deprecation warning, RBAC. Then find out what a custom resource does *not* do by itself, and
write a miniature controller that gives it behaviour.

**Starting state:** kind cluster `lab-a` (3 nodes), kubectl context `kind-lab-a`
with default namespace `lab`, and nothing of your own in it. You do **not** need the other sessions.
**Ending state:** both custom resource definitions (and all their objects) deleted; no controller or proxy left running.

**The idea (chapter 14).** Kubernetes can be extended by adding **resources** and **controllers**:

    CustomResourceDefinition (CRD)  ->  a new resource type in the API   ("Book")
    custom controller               ->  a program that watches those objects and makes things happen

Third parties use this everywhere: storage vendors expose snapshot schedules, certificate managers expose `Certificate`
objects, databases expose `PostgresCluster`. The book's example is a `Book` resource; here it lives in the group
`library.example.com` (a made-up domain: use one you control for real CRDs).

Read the top of `crd-book.yml` and `crd-genre.yml` before you start.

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
    kubectl get crd | grep library         # nothing: the definitions don't exist yet

All match: go straight to Step 87.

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

Leftovers from an earlier attempt at this session (deleting a CRD also deletes all its objects):

    kubectl delete crd books.library.example.com genres.library.example.com --ignore-not-found

---

## Step 87: Teach the API a new resource

**Do**

    kubectl apply -f crd-book.yml -f crd-genre.yml
    kubectl wait --for=condition=Established crd/books.library.example.com crd/genres.library.example.com --timeout=60s
    kubectl get crd
    kubectl api-resources | grep library
    kubectl api-versions | grep library
    kubectl explain book
    kubectl explain book.spec
    kubectl explain book.spec.edition
    kubectl proxy --port 9000 & PROXY_PID=$!
    curl -s http://localhost:9000/apis/library.example.com
    curl -s http://localhost:9000/apis/library.example.com/v1

**Expect**

- Two CRDs, named `<plural>.<group>`: `books.library.example.com` and `genres.library.example.com`. After a moment their
  condition `Established` is true.
- `api-resources` lists **`books`** (short name `bk`, **namespaced**, kind `Book`) and **`genres`** (short name `gn`,
  **cluster-scoped**, kind `Genre`). `api-versions` shows **both** `library.example.com/v1` and `library.example.com/v1alpha1`.
- `kubectl explain book.spec` prints the **descriptions you wrote in the schema**: the API documents your resource the same way
  as a built-in one.
- `/apis/library.example.com` returns the group with **two versions** and `preferredVersion` **`v1`**. `/apis/library.example.com/v1`
  lists the resources **`books`**, **`books/status`** (a sub-resource, from `subresources: status`) and **`genres`**.

**Why**

Applying a CRD creates new REST paths *inside the API server itself*; no restart and no kubectl update is needed, because kubectl
discovers resources at run time (last session). The object looks like any other, with one important difference: **a CRD only defines
the resource.** Nothing acts on a `Book` yet.

**Try**

    kubectl get crd books.library.example.com -o yaml | head -40
    kubectl get crd books.library.example.com -o jsonpath='{.status.acceptedNames}{"\n"}'

---

## Step 88: Create objects, validation, and namespaced versus cluster-scoped

**Do**

    kubectl apply -f book-tkb.yml -f genre.yml
    kubectl get bk
    kubectl get books -o wide
    kubectl get genres
    kubectl get book tkb -o yaml
    kubectl apply -f book-bad.yml
    curl -s http://localhost:9000/apis/library.example.com/v1/namespaces/lab/books
    curl -s http://localhost:9000/apis/library.example.com/v1/genres
    kubectl get bk tkb -o jsonpath='{.spec.bookTitle}{"\n"}'
    kubectl get library

**Expect**

- `kubectl get bk` prints a table with the **columns you defined**: TITLE, EDITION, PHASE (empty for now) and AGE.
- `book-bad.yml` is **refused**: *The Book "bad" is invalid:* followed by every violation: `spec.bookTitle: Required value`, a value
  of `spec.topic` that isn't in the allowed list, and `spec.edition` of the wrong type (a string where an integer is required).
  This is **server-side validation** from your schema, not kubectl being clever; curl would be refused the same way.
- The REST paths differ by scope: the Book is under `.../v1/namespaces/lab/books`; the cluster-scoped Genre under `.../v1/genres`.
- `kubectl get library` uses the **category** you declared: it lists custom resources that belong to it.

**Why**

The schema (OpenAPI v3) gives custom resources what built-ins have: **types, required fields, allowed values and minimums**.
Fields not in the schema are **pruned** (dropped), so a typo can't silently store junk. A resource is either **namespaced** (needs a
namespace, and namespaced Roles can cover it) or **cluster-scoped** (no namespace, and permissions need a ClusterRole): the same split as
Pods versus Nodes.

**Try**

    kubectl get book tkb -o yaml | grep -A4 spec
    kubectl apply -f book-tkb.yml                      # idempotent: "unchanged"
    kubectl label book tkb reviewed=true               # labels work like on any object

---

## Step 89: Versions and deprecation on a custom resource

**Do**

    kubectl apply -f book-v1alpha1.yml
    kubectl get books.v1alpha1.library.example.com
    kubectl get book old-edition -o jsonpath='{.apiVersion}{"\n"}'
    kubectl get crd books.library.example.com -o jsonpath='{.status.storedVersions}{"\n"}'
    curl -s http://localhost:9000/apis/library.example.com/v1alpha1/namespaces/lab/books/old-edition | grep apiVersion
    curl -s http://localhost:9000/apis/library.example.com/v1/namespaces/lab/books/old-edition | grep apiVersion

**Expect**

- Applying the object written with `apiVersion: library.example.com/v1alpha1` **works**, but kubectl prints
  **`Warning: library.example.com/v1alpha1 Book is deprecated; use library.example.com/v1`**: the `deprecationWarning` from the CRD.
  Reading through the old version (`books.v1alpha1.library.example.com`) gives the same warning.
- A plain `kubectl get book old-edition` uses the **preferred version**, so it reports `library.example.com/v1`.
- `storedVersions` is **`["v1"]`**: the object is stored once, as the storage version.
- The old and new REST paths both serve it, **each reporting its own version**.

**Why**

This is the life cycle from the chapter on a small scale: an API graduates from alpha to stable, and the old version stays **served but
deprecated** for a while so clients can migrate, with a warning to nudge them. **One stored object, several served versions.** Here
both versions have the same schema, so the server only rewrites the `apiVersion`. When versions differ for real, a CRD needs a **conversion
webhook** (a service that translates between them).

---

## Step 90: RBAC, status, a controller, and deleting the definition

**Do: RBAC works the same**

    kubectl apply -f rbac.yml
    kubectl get books -n lab --as reader
    kubectl get genres --as reader
    kubectl auth can-i delete books -n lab --as reader

**Do: the status sub-resource**

    kubectl patch book tkb -n lab --type=merge -p '{"status":{"phase":"HACKED"}}'
    kubectl get bk tkb -n lab -o jsonpath='{.status}{"\n"}'

**Do: a controller (two terminals)**

Terminal 1:

    sh controller.sh lab

Terminal 2:

    kubectl get books -n lab -w                   # watch the PHASE column (Ctrl+C when done)
    kubectl apply -f book-new.yml
    kubectl get book networking-basics -n lab -o jsonpath='{.status}{"\n"}'

**Do: delete the definition**

Stop the controller in terminal 1 (Ctrl+C), then:

    kubectl delete crd books.library.example.com
    kubectl get books -n lab
    curl -s -o /dev/null -w "HTTP %{http_code}\n" http://localhost:9000/apis/library.example.com/v1/namespaces/lab/books
    kubectl api-resources | grep library
    kubectl get genres

**Expect**

- As `reader`: `get books` works; `get genres` is **Forbidden** *at the cluster scope* (a namespaced Role can't cover cluster-scoped
  objects); `can-i delete books` says `no`. Custom resources are in RBAC rules by **group and plural**: `apiGroups: ["library.example.com"]`,
  `resources: ["books"]`.
- The status patch through the **main** endpoint reports no change and `status` stays **empty**: with the `status` sub-resource, ordinary
  updates **cannot write status**. Only the `/status` endpoint can, and that is what controllers use.
- With the controller running, the existing books get **PHASE `Published`** within seconds (the controller prints *reconciled ...*), and the
  new book gets it shortly after it is created. The controller **read the desired state through the API and wrote the observed state back**.
- Deleting the CRD **deletes every Book** with it. Afterwards `kubectl get books` says the server doesn't have a resource type `books`, the REST
  path answers **HTTP 404**, and `api-resources` no longer lists it. **`genres` is unaffected**: it is a separate CRD.

**Why**

A CRD adds an **API**; a **controller** adds **behaviour**. The controller pattern is always the same loop: *observe* (read objects through the API),
*compare* desired and actual, *act*, then *report* in `status`. Real controllers use a **watch** (last session) instead of polling, and run as pods.
The pattern is the one used by every built-in controller too: Deployments, ReplicaSets, Services... all are "a resource plus a controller".

**Be careful:** deleting a CRD **cascades to all of its objects**, which is why most RBAC setups reserve CRD deletion for administrators.

**Try**

    kubectl get --raw /apis/apiextensions.k8s.io/v1/customresourcedefinitions | head -c 300; echo     # a CRD is itself an API resource

---

## Cleanup for this session

Stop the controller with Ctrl+C in the terminal running it, then run:

    kubectl delete crd books.library.example.com genres.library.example.com --ignore-not-found
    kubectl delete -f rbac.yml --ignore-not-found
    kill "$PROXY_PID"
    kubectl get crd | grep library || echo "custom resource definitions removed"

Deleting a CRD removes all objects of that type, so deleting the definitions is enough.

---

## End of Session 24: checkpoint

    kubectl get crd | grep library        # nothing
    kubectl get books,genres              # the server doesn't have these resource types

---

## Troubleshooting

| Symptom | Check |
|---|---|
| `no matches for kind "Book"` after applying the CRD | Wait a second: `kubectl wait --for=condition=Established crd/books.library.example.com` |
| `strict decoding error` / field dropped | The field isn't in the schema: `kubectl explain book.spec` shows what is allowed |
| `Invalid value: ... must be of type integer` | Quote or type mismatch in the YAML (`edition: 2`, not `"2"`) |
| PHASE stays empty | The controller isn't running, or runs against another namespace: `sh controller.sh lab` |
| Status patch seems to work through the main endpoint | The CRD lacks `subresources: status`, or you patched with `--subresource=status` |
| `curl` to `localhost:9000` fails | Start the proxy: `kubectl proxy --port 9000 & PROXY_PID=$!` |
| Deprecation warning doesn't appear | Use `apiVersion: library.example.com/v1alpha1` (see `book-v1alpha1.yml`) |
| `forbidden` as `reader` for something I expected to work | Check the `apiGroups` and `resources` in `rbac.yml`: group `library.example.com`, resource `books` |
| `no such file` when applying | Wrong directory: `cd` into this session's directory |

## Handy flags

    kubectl get <thing> -v=6              show the HTTP method, URL and status of each request
    kubectl get <thing> -v=8              ... plus headers; -v=9 prints a curl equivalent
    kubectl get --raw <path>              call a REST path directly (no proxy needed)
    kubectl api-resources -o wide         every resource: group, scope, verbs
    kubectl explain <resource>.<field>    the API documentation of a field

## Done when you can, without looking

- [ ] say what a CRD is, and what the fields `group`, `scope`, `names`, `versions` and `schema` do
- [ ] explain why a CRD alone does nothing, and what a controller adds
- [ ] describe the controller loop: observe, compare, act, report in `status`
- [ ] explain schema validation and pruning, and read a validation error
- [ ] explain served, storage and deprecated versions, and when a conversion webhook is needed
- [ ] explain the `status` sub-resource and why users can't write `status`
- [ ] write the RBAC rule for a custom resource, and say what deleting a CRD does

## Stretch ideas

- Add a `scale` sub-resource to the CRD and use `kubectl scale book tkb --replicas=3`.
- Add a `finalizers` entry to a Book and watch the object wait in `Terminating` until a controller removes it.
- Add a `required` rule that depends on another field using `x-kubernetes-validations` (CEL, as in lab 8).
- Look at a real CRD on your cluster: `kubectl get crd` on a cluster with a CNI or ingress controller installed.
- Read about the **Operator pattern** and about **aggregated API servers**, the other way to extend the API.
