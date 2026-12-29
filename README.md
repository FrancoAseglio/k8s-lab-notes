# ☸️ Kubernetes Lab Notes

Hands-on Kubernetes labs using local [kind](https://kind.sigs.k8s.io/) clusters.
Work through Pods, Deployments, Services, networking, storage, configuration,
security, admission control and the Kubernetes API using `kubectl` and the
manifests in each lab.

Notes from my own learning path. Not perfect, but hopefully useful. Issues and PRs welcome!

## The labs

| # | Lab | What you learn |
|---|-----|----------------|
| 1 | [`01-clusters-namespaces-pod`](01-clusters-namespaces-pod/) | kind clusters, contexts, namespaces and Pods |
| 2 | [`02-deploy-scale-service`](02-deploy-scale-service/) | Deployments, scaling, self-healing and Services |
| 3 | [`03-update-rollback-cleanup`](03-update-rollback-cleanup/) | Rolling updates, rollout history, rollback and cleanup |
| 4 | [`04-ingress-setup`](04-ingress-setup/) | Install Traefik and route traffic with an Ingress |
| 5 | [`05-ingress-routing`](05-ingress-routing/) | Host-based and path-based Ingress routing |
| 6 | [`06-services-clusterip`](06-services-clusterip/) | ClusterIP Services, selectors, endpoints and readiness |
| 7 | [`07-services-nodeport-lb`](07-services-nodeport-lb/) | NodePort, LoadBalancer and external traffic policies |
| 8 | [`08-discovery-dns`](08-discovery-dns/) | Service registration, DNS, headless Services and kube-proxy |
| 9 | [`09-discovery-namespaces-debug`](09-discovery-namespaces-debug/) | Namespace-aware DNS and troubleshooting broken requests |
| 10 | [`10-storage-dynamic`](10-storage-dynamic/) | Dynamic PersistentVolume provisioning and claims |
| 11 | [`11-storage-static`](11-storage-static/) | Static volumes, binding, reclaim policies and access modes |
| 12 | [`12-storage-classes`](12-storage-classes/) | StorageClasses, binding modes, expansion and reclaim |
| 13 | [`13-configmaps`](13-configmaps/) | Create, inject and update ConfigMaps |
| 14 | [`14-secrets`](14-secrets/) | Secret types, consumption, access and updates |
| 15 | [`15-secrets-at-rest`](15-secrets-at-rest/) | Kubernetes Secret encryption at rest in etcd |
| 16 | [`16-statefulset-basics`](16-statefulset-basics/) | StatefulSet identities, DNS and persistent volumes |
| 17 | [`17-statefulset-ordering-updates`](17-statefulset-ordering-updates/) | StatefulSet ordering, scaling and update strategies |
| 18 | [`18-statefulset-redis`](18-statefulset-redis/) | A Redis primary/replica application on a StatefulSet |
| 19 | [`19-authentication`](19-authentication/) | Kubernetes identities, certificates and ServiceAccount tokens |
| 20 | [`20-authorization-rbac`](20-authorization-rbac/) | Roles, bindings, permissions and RBAC |
| 21 | [`21-admission-control`](21-admission-control/) | Admission, Pod Security and CEL-based policies |
| 22 | [`22-api-server-rest`](22-api-server-rest/) | API server requests, REST, serialization and object updates |
| 23 | [`23-api-groups-discovery`](23-api-groups-discovery/) | API groups, versions, discovery and sub-resources |
| 24 | [`24-api-extension-crd`](24-api-extension-crd/) | CustomResourceDefinitions, custom resources and controllers |
| 25 | [`25-spoofing`](25-spoofing/) | mTLS trust, certificate authorities and ServiceAccount tokens |
| 26 | [`26-tampering-repudiation`](26-tampering-repudiation/) | Read-only containers and API audit logging |
| 27 | [`27-disclosure-dos`](27-disclosure-dos/) | Secret exposure, resource quotas, PID limits and NetworkPolicy |
| 28 | [`28-elevation-of-privilege`](28-elevation-of-privilege/) | Pod hardening, capabilities, seccomp and Pod Security Admission |
| 29 | [`29-real-world-k8s-sec`](29-real-world-k8s-sec/) | Real-world registry, isolation, IAM, auditing and incident practices |

Suggested order: follow the numbered labs. Some topics build on earlier work,
while each lab README describes its own starting state and bootstrap steps.
The ingress labs use a separate cluster; always follow the context and cleanup
instructions in the lab you are running.

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) (running)
- [kind](https://kind.sigs.k8s.io/)
- `kubectl`
- A shell that supports the commands in the lab (macOS/Linux, or WSL/Git Bash on Windows)

Quick check:

```bash
docker version
kind version
kubectl version --client
```

Requirements vary by lab. The Ingress labs also use [Helm](https://helm.sh/);
the authentication and Secrets labs use OpenSSL; and the later admission-control
lab requires a Kubernetes server version 1.36 or later. The API labs use `curl`.
Each lab README lists its specific prerequisites.

## Before you start

- **Use a local kind cluster, not a production cluster.** The labs create and
  delete clusters, namespaces, workloads, credentials and cluster-wide policies.
- **Check your context before changing anything.** Use
  `kubectl config current-context` and follow each lab's context instructions.
- **Read the lab README first.** It documents the starting state, commands,
  expected results, troubleshooting and cleanup.
- **Clean up when instructed.** Some exercises leave clusters or persistent
  data behind; deleting a namespace does not remove cluster-wide resources.
- **Keep generated credentials local.** A few labs create keys, certificates
  and kubeconfig files. Do not commit them or reuse lab credentials.

## Repository structure

```text
.
├── 01-clusters-namespaces-pod/
├── 02-deploy-scale-service/
├── 03-update-rollback-cleanup/
├── 04-ingress-setup/
├── 05-ingress-routing/
├── 06-services-clusterip/
├── 07-services-nodeport-lb/
├── 08-discovery-dns/
├── 09-discovery-namespaces-debug/
├── 10-storage-dynamic/
├── 11-storage-static/
├── 12-storage-classes/
├── 13-configmaps/
├── 14-secrets/
├── 15-secrets-at-rest/
├── 16-statefulset-basics/
├── 17-statefulset-ordering-updates/
├── 18-statefulset-redis/
├── 19-authentication/
├── 20-authorization-rbac/
├── 21-admission-control/
├── 22-api-server-rest/
├── 23-api-groups-discovery/
├── 24-api-extension-crd/
├── 25-spoofing/
├── 26-tampering-repudiation/
├── 27-disclosure-dos/
├── 28-elevation-of-privilege/
├── 29-real-world-k8s-sec/
├── quiz/                       # Interactive, browser-based quiz
├── Makefile                    # shortcuts: `make` lists them
├── LICENSE
└── README.md
```

Each numbered directory contains its own README, Kubernetes manifests and any
supporting files used by the lab.

## Interactive quiz

Test your understanding with the [141-question Kubernetes lab quiz](quiz/). It
runs directly in a browser with no build step or package installation.
Run `make quiz`, or open `quiz/index.html`.

## License

[MIT](LICENSE)
