# The API server and REST

**Work from this directory:** `cd 22-api-server-rest`  (all file names below are relative to it)

**Goal:** see that *everything* in Kubernetes is an HTTP request to the API server. Watch `kubectl`
make those requests, make them yourself with `curl`, understand the serialization formats
(JSON, YAML, Protobuf), and run the full create / read / update / delete cycle by hand, including the
way the API server protects you from overwriting someone else's change.

**Starting state:** kind cluster `lab-a` (3 nodes), kubectl context `kind-lab-a`
with default namespace `lab`, and nothing of your own in it.
**Ending state:** everything from this session deleted; no `kubectl proxy` left running.

**The big picture (chapter 14).** Kubernetes is *API-centric*: clients (kubectl, your code, the kubelets,
the controllers) never talk to each other or to the database; they talk **only to the API server**, which
authenticates and authorizes the request (lab 8), validates it, and persists it to etcd.

    client (kubectl, curl, code) -> API server (authN/authZ, admission) -> etcd
                                                  ^
            kubelets, scheduler and controllers also watch and update objects HERE

The API is **RESTful**: a *verb* (an HTTP method) applied to a *path* that names a resource.

Read `namespace.json` before you start: it is a Namespace written as JSON.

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

All match: go straight to Step 79.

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

## Step 79: Every kubectl command is an HTTP request

**Do**

    kubectl cluster-info
    kubectl get namespaces -v=6 2>&1 | grep -E 'GET|POST|PUT|PATCH|DELETE'
    kubectl get pods -n lab -v=9 2>&1 | grep 'curl -v'
    kubectl get pods -n lab -v=8 2>&1 | grep -iE 'Accept|Content-Type'
    kubectl apply -f namespace.json -v=6 2>&1 | grep -E 'GET|POST|PUT|PATCH'
    kubectl create namespace scratch -v=6 2>&1 | grep -E 'GET|POST'
    kubectl label namespace scratch owner=me -v=6 2>&1 | grep -E 'GET|PATCH|PUT'
    kubectl get namespace scratch -o json | kubectl replace -f - -v=6 2>&1 | grep -E 'GET|PUT'
    kubectl delete namespace scratch -v=6 2>&1 | grep -E 'GET|DELETE'

**Expect**

- `cluster-info` prints the address of the API server (on kind, `https://127.0.0.1:<port>`).
- At verbosity 6, each request is logged with its **method, URL and status**, for example
  `GET https://127.0.0.1:<port>/api/v1/namespaces?limit=500 200 OK` (the exact log format depends on your kubectl version).
- At verbosity 9, kubectl prints a ready-made **`curl -v -XGET ...`** command for the same request.
- At verbosity 8 you see the **`Accept`** header: kubectl asks for `application/json;as=Table;...`, meaning
  "give me the answer as a ready-formatted table": the *server* does the column formatting.
- `apply` of a new object: a **GET** (does it exist? no) then a **POST** to `/api/v1/namespaces` answered `201 Created`.
  `create`: **POST**. `label`: **PATCH**. `replace`: **PUT**. `delete`: **DELETE**.

**Why**

kubectl is nothing but an HTTP client with good manners. The names don't line up one-to-one:

| HTTP method | RBAC verb | kubectl examples |
|---|---|---|
| POST | create | `create`, first `apply` |
| GET | get, list, watch | `get`, `describe`, `get -w` (watch) |
| PUT / PATCH | update, patch | `replace` (PUT); `edit`, `label`, `annotate`, `patch`, later `apply` (PATCH) |
| DELETE | delete | `delete` |

That is why a user who may `edit` needs the **update** or **patch** verb (the lab 8 rules), not "edit".

**Try**

    kubectl get pods -n lab -v=9 2>&1 | grep 'curl -v'     # copy the URL path: it is /api/v1/namespaces/lab/pods
    kubectl get ns shield -o yaml                         # created by `apply` above

---

## Step 80: Make the requests yourself with `kubectl proxy` and curl

**Do**

    kubectl proxy --port 9000 & PROXY_PID=$!
    curl -s http://localhost:9000/api/v1/namespaces/shield/pods
    curl -s http://localhost:9000/api/v1/namespaces | head -25
    curl -v -s http://localhost:9000/api/v1/namespaces/shield/pods 2>&1 | grep -E '^[<>]'
    kubectl get --raw /api/v1/namespaces/shield/pods
    curl -s http://localhost:9000/api/v1/namespaces/does-not-exist -w "\nHTTP %{http_code}\n"

**Expect**

- `kubectl proxy` prints `Starting to serve on 127.0.0.1:9000` and keeps running in the background (a job like `[1] 14774`).
- The first request returns a JSON object of **`"kind": "PodList"`** with `"items": []`: the namespace has no pods.
  The second returns a **`NamespaceList`** with one entry per namespace (including `shield`).
- With `-v`, the lines starting with **`>`** are what curl sent (`GET /api/v1/namespaces/shield/pods HTTP/1.1`,
  `Accept: */*`) and **`<`** what the server answered: `HTTP/1.1 200 OK`, **`Content-Type: application/json`**, and two
  headers named `X-Kubernetes-Pf-Flowschema-Uid` and `X-Kubernetes-Pf-Prioritylevel-Uid`.
- `kubectl get --raw` returns the **same body**, with no proxy: kubectl adds your credentials itself.
- A namespace that doesn't exist gives **HTTP 404** and a *Status* object (`"reason": "NotFound"`, `"code": 404`).

**Why**

`kubectl proxy` listens on your machine and forwards every request to the API server **using your credentials**, which
is why plain `curl` works without a token or certificate. The two `X-Kubernetes-Pf-...` headers belong to *API Priority
and Fairness*: the API server sorts requests into flows and priority levels so that one noisy client can't starve the
others (the controllers keep working even when someone floods the API with list requests).

> **Security note.** While the proxy runs, **anyone who can reach port 9000 on your machine acts with your admin rights**.
> It only listens on localhost, but stop it when you are done (cleanup shows how).

**Try**

    curl -s "http://localhost:9000/api/v1/namespaces?limit=2"          # paging: look for "continue" in metadata
    curl -s http://localhost:9000/healthz; echo                         # the API server's own health endpoint
    curl -s http://localhost:9000/version

---

## Step 81: Serialization: JSON, YAML and Protobuf

**Do**

    curl -s -H "Accept: application/yaml" http://localhost:9000/api/v1/namespaces/shield
    curl -s -H "Accept: application/vnd.kubernetes.protobuf" http://localhost:9000/api/v1/namespaces/shield | head -c 80 | cat -v; echo
    curl -s -H "Accept: application/json;as=Table;g=meta.k8s.io;v=v1" http://localhost:9000/api/v1/namespaces/shield
    kubectl get namespace shield -v=8 2>&1 | grep -E 'Accept:'
    curl -s http://localhost:9000/api/v1/namespaces/shield | grep -E 'resourceVersion|managedFields|"manager"'

**Expect**

- With `Accept: application/yaml` the same Namespace comes back **as YAML**. The server honours what the client asks for.
- With `Accept: application/vnd.kubernetes.protobuf` the answer is **binary**: `cat -v` shows unreadable bytes, starting with
  the marker **`k8s`**. Protobuf is smaller and faster, and is used mainly for traffic *inside* the cluster, but it is hard for
  humans to read; JSON is the default for external clients.
- With `as=Table` you get **`"kind": "Table"`** with `columnDefinitions` and `rows`: the format kubectl asks for.
- The JSON of an object includes **`metadata.resourceVersion`** and **`managedFields`** (who set which field):
  bookkeeping that `kubectl get -o yaml` hides by default.

**Why**

*Serialization* is turning an object into bytes to send it over HTTP or store it in etcd (and *deserialization* is the reverse).
The client states what it understands with the **`Accept`** header (and what it is sending with **`Content-Type`**);
the API server answers in that format. The `resourceVersion` is the object's version number in etcd: the next step shows what
it is for.

**Try**

    kubectl get namespace shield -o yaml --show-managed-fields | head -30

---

## Step 82: The full cycle by hand: create, read, update, delete

**Do: set up a helper that shows only the HTTP status**

    code() { curl -s -o /dev/null -w "HTTP %{http_code}\n" "$@"; }

**Do: create, read, patch**

    kubectl delete namespace shield
    code -X POST -H "Content-Type: application/json" --data-binary @namespace.json http://localhost:9000/api/v1/namespaces
    curl -s http://localhost:9000/api/v1/namespaces/shield > shield-v1.json
    code -X POST -H "Content-Type: application/json" --data-binary @namespace.json http://localhost:9000/api/v1/namespaces
    curl -s -X PATCH -H "Content-Type: application/merge-patch+json" -d '{"metadata":{"labels":{"owner":"nick"}}}' http://localhost:9000/api/v1/namespaces/shield | grep -A4 '"labels"'
    curl -s -X PATCH -H "Content-Type: application/json-patch+json" -d '[{"op":"add","path":"/metadata/labels/tier","value":"gold"}]' http://localhost:9000/api/v1/namespaces/shield | grep -A5 '"labels"'
    kubectl get namespace shield --show-labels

**Do: update with a stale copy (PUT), and invalid input**

    curl -s -X PUT -H "Content-Type: application/json" --data-binary @shield-v1.json http://localhost:9000/api/v1/namespaces/shield | grep -E '"(reason|message|code)"'
    code -X POST -H "Content-Type: application/json" -d '{"kind":"Namespace","apiVersion":"v1","metadata":{"name":"Shield"}}' http://localhost:9000/api/v1/namespaces
    curl -s -X POST -H "Content-Type: application/json" -d '{"kind":"Namespace","apiVersion":"v1","metadata":{"name":"Shield"}}' http://localhost:9000/api/v1/namespaces | grep -E '"(reason|message)"'

**Do: watch (two terminals)**

Terminal 1:

    curl -sN "http://localhost:9000/api/v1/namespaces/shield/pods?watch=true"

Terminal 2:

    kubectl run w --image=busybox:1.37 -n shield -- sleep 3600
    kubectl delete pod w -n shield --now

**Do: delete**

    curl -s -X DELETE -H "Content-Type: application/json" http://localhost:9000/api/v1/namespaces/shield | grep -E '"phase"'
    code http://localhost:9000/api/v1/namespaces/shield

**Expect**

- The first POST returns **HTTP 201** (created). Posting the same object again returns **HTTP 409** (it already exists).
- The merge patch adds `owner`; the JSON patch adds `tier`. `kubectl` shows both labels, plus `chapter` and the automatic
  `kubernetes.io/metadata.name`. Two different PATCH formats (`merge-patch+json` and `json-patch+json`) edit the same object.
- The **PUT of the old copy fails with HTTP 409 Conflict**: *Operation cannot be fulfilled on namespaces "shield": the object has been
  modified; please apply your changes to the latest version and try again*. Your saved copy has the **old `resourceVersion`**.
- The uppercase name is refused with **HTTP 422** (*Invalid*), a message about `metadata.name`.
- In terminal 1, the watch prints a **stream of JSON events**, one per line: `{"type":"ADDED", ...}`, several `MODIFIED` (the
  pod being scheduled, started...) and finally `DELETED`. The connection stays open until you press Ctrl+C.
- The DELETE answers with the Namespace in **`"phase": "Terminating"`**, and a little later the namespace is gone (the last
  request returns `HTTP 404`).

**Why**

| Status | Meaning | Seen here |
|---|---|---|
| **200 OK** | read or update succeeded | GET, PATCH |
| **201 Created** | the object was created | POST |
| **401 / 403** | not authenticated / not authorized (lab 8) | |
| **404 Not Found** | no such resource | a deleted namespace |
| **409 Conflict** | already exists, or your copy is stale | POST twice, stale PUT |
| **422 Unprocessable** | the object fails validation | uppercase name |

The **409 on a stale PUT** is *optimistic concurrency*: every object carries a `resourceVersion`, and an update succeeds only if
it is based on the latest one. Without it, two people editing the same object would silently overwrite each other. (That is
also why controllers re-read and retry on a conflict.) **Watch** is how everything stays in sync: the kubelets, the scheduler and
every controller keep a long-lived connection open and receive events instead of polling.

**Try: server-side apply through the API**

    curl -s -X PATCH -H "Content-Type: application/apply-patch+yaml" "http://localhost:9000/api/v1/namespaces/shield?fieldManager=curl-demo&force=true" --data-binary @namespace.json | head -5
    kubectl get namespace shield -o yaml --show-managed-fields | grep -B2 -A6 curl-demo

(`apply-patch+yaml` is how `kubectl apply --server-side` works; the manager `curl-demo` now owns the fields it sent.)

---

## Cleanup for this session

    kubectl delete namespace shield --ignore-not-found
    kill "$PROXY_PID"
    rm -f shield-v1.json
    jobs                                  # no kubectl proxy listed
    kubectl get namespace shield          # NotFound

---

## End of Session 22: checkpoint

    kubectl get ns shield                 # NotFound
    curl -s --max-time 2 http://localhost:9000/version || echo "proxy stopped"

---

## Troubleshooting

| Symptom | Check |
|---|---|
| `curl: (7) Failed to connect to localhost port 9000` | The proxy isn't running: `kubectl proxy --port 9000 & PROXY_PID=$!`. Also check the context: `kubectl config current-context` |
| `Address already in use` when starting the proxy | A proxy is still running; stop it from the shell where it was started with `kill "$PROXY_PID"` |
| The proxy was started in another terminal | Switch to that terminal and stop its tracked process with `kill "$PROXY_PID"` |
| `-v=6` output doesn't show methods | Newer kubectl logs `"Response" verb="GET" url=...`: the grep pattern still matches the method names; use `-v=8` for more |
| The PUT succeeded instead of returning 409 | `shield-v1.json` was saved *after* the patch: redo the sequence in order |
| Namespace stuck `Terminating` | Wait a few seconds; `kubectl get ns shield -o yaml` shows what is finalizing |
| `no such file` when applying | Wrong directory: `cd` into this session's directory |

## Handy flags

    kubectl get <thing> -v=6              show the HTTP method, URL and status of each request
    kubectl get <thing> -v=8              ... plus headers; -v=9 prints a curl equivalent
    kubectl get --raw <path>              call a REST path directly (no proxy needed)
    kubectl api-resources -o wide         every resource: group, scope, verbs
    kubectl explain <resource>.<field>    the API documentation of a field

## Done when you can, without looking

- [ ] explain "API-centric" and what the API server does for every request
- [ ] map kubectl commands to HTTP methods and to RBAC verbs
- [ ] read `kubectl -v=6/8/9` output to see the real request behind a command
- [ ] call the API with `curl` through `kubectl proxy`, and say why the proxy is a security risk
- [ ] explain JSON, YAML and Protobuf serialization and the `Accept` / `Content-Type` headers
- [ ] explain `resourceVersion`, optimistic concurrency and the 409 Conflict
- [ ] recognise 200, 201, 404, 409 and 422, and explain what a watch is

## Stretch ideas

- Create a Pod by POSTing JSON to `/api/v1/namespaces/shield/pods` with curl.
- Use `?labelSelector=` and `?fieldSelector=` on a list request, and `?resourceVersion=` on a watch.
- Send a request with `kubectl get --raw` that is forbidden to another user: `kubectl get --raw /api/v1/nodes --as alice`.
- Read about API Priority and Fairness: `kubectl get flowschemas,prioritylevelconfigurations`.
