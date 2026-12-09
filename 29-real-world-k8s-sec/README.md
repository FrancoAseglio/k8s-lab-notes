# Real-World Kubernetes Security

*Companion to the hands-on labs.*

## Why this is a doc, not a lab

This chapter operates one level up from the previous chapters which gave you Kubernetes objects to create and break (RBAC rules, NetworkPolicies, Pod Security levels, audit policies, all of which you built hands-on), it is about the **organizational and infrastructure decisions** that surround a cluster: which registry to trust, whether to run one cluster or five, whether to integrate with Active Directory, whether physical firewalls fit your change process. None of that is a `kubectl apply`.

A kind cluster can't stand in for a corporate IAM provider, a procured firewall, or a registry access policy, so rather than build hollow props, this is a structured reference you can read chapter-style, with pointers back to the labs where the chapter's ideas *are* concrete objects you already touched, and three appendices of commands that genuinely are runnable locally where the tooling allows it.

---

## 1. CI/CD pipeline security

### Registries and base images

- A registry hosts **repositories**; images live in repositories, not directly in the registry.
- **Official images** (vendor-provided, vetted, regularly scanned) are a safer default than **community images**. Any process for obtaining images needs to be low-friction, or developers will route around it.
- Standardize on a **small number of approved base images**, ideally derived from official images. Benefits: developers stop worrying about OS patching; ops gets smaller test matrices, easier patching, easier troubleshooting.
- For anything that needs a non-standard base (GPU drivers, an unusual runtime), prefer **extending an approved base** over introducing a brand-new one. It also gives you fewer things to support.

### Controlling access to images

- Most secure practical option: **host your own private registry inside your firewall** (control over deployment, replication, patching, and often direct IAM integration).
- Second best: **private repositories on a public registry**. Weaker, but viable if a dedicated registry isn't feasible.
- Either way, use **RBAC on repositories** to decide who can push or pull per repository. A typical split:
  - developers: push/pull to dev and test repos, **not** production
  - operations: pull from non-production, push/pull to production
- Restrict **which nodes have internet access** (registries are often internet-hosted) to just the registry's addresses/ports.
- Consider limiting **push** access to a subset of nodes (build nodes) or to automated build systems only. Humans usually do not need to push directly.

### Vulnerability scanning

- Scan images at the binary level against CVE databases, ideally as a required CI/CD gate (fail the build / quarantine the image on critical findings).
- Two caveats worth remembering:
  1. A scanner is only as good as its vulnerability database.
  2. Scanners lack context. A flagged vulnerability may be irrelevant if your code never exercises the vulnerable path. Look for tooling that lets you mark a finding **not applicable** rather than ignoring it silently.

### Configuration as code

- Scanning *app code* is common; reviewing **Dockerfiles and Kubernetes YAML** for security issues is less common, but it is just as important. One bad config can be replicated across hundreds of running instances.
- The canonical cautionary example: an IBM data-science project baked **private TLS keys into a container image**, letting anyone who pulled it gain root on the hosting nodes. A Dockerfile review would have caught it.
- "Policy as code" tooling (OPA/Gatekeeper, Kyverno, or the in-cluster `ValidatingAdmissionPolicy`/`MutatingAdmissionPolicy` you built in `21-admission-control`) automates exactly this kind of check at admission time, in addition to pre-merge scanning.

### Signing images

- Developers **cryptographically sign** images; consumers **verify** the signature on pull/run, giving confidence the image is the one that was built and hasn't been tampered with.
- Signing and verification are implemented by the **container runtime** or a policy engine in front of it. Kubernetes itself does not participate directly.
- Higher-level tooling can **mandate** signing org-wide (e.g. "no image runs in `prod` unless signed by the security team").
- See Appendix A for a locally-runnable signing/verification example with `cosign`.

### A security-conscious image promotion workflow (adapt, don't copy verbatim)

1. Environment only pulls/runs **signed** images.
2. Network rules restrict which nodes can push/pull.
3. Repository-level RBAC in place.
4. Developers build from **approved base images**.
5. Developers **sign** and push to approved repos.
6. Automated **vulnerability scan**; policy decides promote vs. quarantine.
7. Security team reviews source + scan results, adjusts vulnerability ratings, reviews container/Pod configs.
8. Security team **signs** the image (a second, higher-trust signature).
9. Every pull/run **verifies** signatures.

---

## 2. Infrastructure and networking: workload isolation

### Cluster-level isolation: the one fact to memorize

> **Kubernetes does not support secure multi-tenant clusters. The only hard security boundary is the cluster itself.**

A Namespace is a *logical* grouping (limits, quotas, RBAC scope), it is **not** a Linux kernel namespace and gives **no guarantee** that a Pod in one Namespace can't affect a Pod in another. You already saw namespace-aware DNS in `09-discovery-namespaces-debug` and added explicit cross-namespace traffic isolation in `27-disclosure-dos`.

- **Soft multi-tenancy**: trusted workloads share a cluster (for example, a front-end and back-end of the same app, each in its own Namespace for team/quota separation). This works for workloads that do not need an absolute non-interference guarantee.
- **Hard multi-tenancy**: untrusted or hostile workloads. Kubernetes cannot currently guarantee this inside one cluster. Put these workloads on **separate clusters**, such as production versus non-production, different customers or sensitive projects. (Kubernetes' Multitenancy Working Group continues to push on this; it may improve in future releases, so check the current state.)

### Node isolation

For workloads needing non-standard privileges (root, unusual syscalls) that don't justify a whole separate cluster: ring-fence a **subset of worker nodes** for them, using `nodeSelector`/affinity/anti-affinity/taints-and-tolerations. The same primitives are used in `28-elevation-of-privilege`. A compromise is then contained to that node's other Pods, not the whole cluster. Pair this with the audit logging practice in `26-tampering-repudiation` and tighter runtime defenses on those nodes.

### Runtime isolation: the isolation spectrum

| Option | Isolation | Cost | Notes |
| --- | --- | --- | --- |
| Traditional namespaced containers | Weakest: shared kernel and kernel constructs not designed as *strong* security boundaries | Fast, lightweight | The default; augment with seccomp/capabilities/AppArmor/SELinux/user namespaces (covered in `28-elevation-of-privilege`) |
| Every container in its own VM | Strong | Loses container appeal; rarely chosen | Niche |
| Virtual machines | Strongest: dedicated kernel, hardware-enforced | Slow, heavyweight | The isolation "winner" if you need it |
| **RuntimeClass** + alternative runtime (gVisor, Kata Containers) | Strong, selectively | Only for workloads that need it | Preferred modern pattern: same containers, swap the runtime per workload via the Container Runtime Interface |

`RuntimeClass` is the mechanism: define a class pointing at a stronger-isolation runtime, then set `spec.runtimeClassName` on just the Pods that need it, everything else keeps the default (fast) runtime. See Appendix B for the YAML shape (reference only: actually enforcing it needs gVisor/Kata installed on the nodes, which kind doesn't ship).

### Network isolation

- Kubernetes does not implement the Pod network itself. That is the **CNI** plugin's job (kind uses kindnetd).
- Two broad CNI approaches, with different firewall implications:
  - **Overlay** (for example, VXLAN): simplest, hides node-topology complexity behind one flat Pod network. Packets are **encapsulated**, so a firewall that does not do deep packet inspection cannot filter on the real Pod source or destination IP.
  - **BGP**: peers share routes directly with **no encapsulation**, so ordinary firewalls can filter on Pod IPs directly. Prefer this if Pod-to-Pod traffic has to cross firewalls that do not unwrap encapsulation.
- Choose **physical firewalls** (centrally managed, often slower change process), **host-based firewalls** (managed by the OS team, often faster-moving), or both. Match the choice to how quickly your organization's change process must react to Kubernetes changes.
- **Packet capture caveat**: Pod IPs are frequently recycled and sometimes encapsulated. Tooling that maps IPs back to Pod IDs, Service names or container IDs is more useful for investigation than raw IP capture alone.
- The actual *policy* layer defines who may talk to whom. It is `NetworkPolicy`, which you built hands-on (default-deny, then targeted allow) in `27-disclosure-dos`. This is the Kubernetes-native complement to everything in this section.

---

## 3. Identity and access management (IAM)

- Kubernetes deliberately **doesn't implement its own identity store**, it integrates with whatever your organization already has (Active Directory, other LDAP/OIDC providers), so employee lifecycle (joiner/mover/leaver) is handled once, centrally, and simply *reflected* into cluster RBAC rather than duplicated.
- RBAC itself (roles, bindings, groups, the escalation-prevention rules) is covered in full, hands-on, this chapter's contribution is the reminder to **bind to groups backed by your real IAM provider**, not to individually-managed cluster accounts, so access actually revokes when someone leaves.
- **Remote SSH to cluster nodes** should be rare because almost everything legitimate goes through the API server. Reserve SSH for node-management tasks the API cannot do, break-glass situations when the API server is down, and deep troubleshooting. Apply tighter controls to control-plane node SSH specifically.
- **MFA** for anyone with API-server admin or node root access. These are the highest-value targets in the cluster. Also secure the workstations and profiles that have `kubectl` configured with privileged contexts. A stolen laptop with an admin kubeconfig is effectively a stolen cluster.

---

## 4. Security monitoring and auditing

- Assume breach. The two things auditing must let you do afterward: **recognize** that a breach happened, and **build a timeline that can't be repudiated** (what/how/when/who, occasionally relevant in court, not just internally). This is exactly the audit-policy work in `26-tampering-repudiation`; go back to that lab if any of this feels abstract.

### Secure configuration: CIS Benchmark / kube-bench

- The **CIS Kubernetes Benchmark** is the industry-standard checklist; **kube-bench** (Aqua Security) automates running it against a node and reports pass/fail per check.
- Common pattern: run kube-bench as part of **node provisioning**, gate provisioning on the results per your risk appetite.
- Also valuable **after an incident**: re-run kube-bench and diff against your pre-incident baseline to see what configuration actually changed.
- This one genuinely runs locally against your kind nodes. See Appendix C. Expect several **false failures** on kind specifically. kind is a development tool, not a CIS-hardened distribution, so checks such as whether the kubelet config file is owned by root with mode 600 may fail for reasons that have nothing to do with a real security gap. Read failures with that context rather than chasing every one.

### Logs you need, beyond the API server's own audit log

- **Container/Pod lifecycle events**: Pods are ephemeral, so you will see constant create and terminate events. Ship these somewhere that outlives the Pod, or you will lose the record when it disappears. The container runtime's own logs are a second source of the same events.
- **Application logs**: Kubernetes cannot stop an app from running vulnerable *code*. Application logs are responsible for surfacing that risk. Most containerized apps log to stdout/stderr, captured by `kubectl logs`. Check documentation for apps that write to proprietary log files instead, since those may not appear in Kubernetes logs.
- **User actions outside the API server**: SSH sessions on control-plane nodes can bypass the API server entirely, including local API access and direct etcd manipulation. Log and ship *all* SSH session activity. Consider requiring a second person present for such sessions.
- **Volume**: container density creates audit and log volume that can quickly exceed what traditional tooling can analyze. No easy universal answer exists yet. The book notes ML-assisted approaches are active areas, but the volume is also an asset for later forensic analysis, not only a burden.

### Migrating existing apps: crawl, walk, run

1. **Crawl**: threat-model your *existing* apps first to understand their current posture. For example, does this app already use TLS?
2. **Walk**: migrate to Kubernetes **without changing the security posture** either way. If it did not use TLS before, do not silently add or remove it as a side effect. Isolate variables.
3. **Run**: after a successful migration, improve security deliberately. Start with low-criticality apps and work upward. For example, move from one-way TLS to two-way TLS (mTLS), which you built by hand in `25-spoofing`, possibly through a service mesh.

### Real-world case study: CVE-2019-5736

A container process running as root could escape its container and get **root on the host** and every other container on it.
Three unglamorous controls from this chapter and the labs would each independently have prevented it:

- **Vulnerability scanning**: the issue has a CVE, so a scanner could have flagged it.
- **Not running as root**: you built and tested this directly (`runAsNonRoot`, UID enforcement) in `28-elevation-of-privilege`.
- **SELinux** (common default on RHEL/CentOS): it could have blocked the escape path even without the fix.

None of these is exotic.
This is the chapter's real thesis in miniature: ordinary, boring, already-covered defense-in-depth stops real CVEs.

---

## One-page checklist (ties back to every lab)

- [ ] Images come only from **approved base images**, via a registry with **push/pull RBAC** (`20-authorization-rbac` patterns apply directly to registry repos too)
- [ ] CI/CD **scans for vulnerabilities** and **reviews Dockerfiles/YAML**, not just app code
- [ ] Images are **signed**; runtime/policy **verifies** signatures before running
- [ ] Namespaces used for organization and quotas, but **never** treated as a security boundary (`01-clusters-namespaces-pod`). Put hostile or untrusted workloads on **separate clusters**.
- [ ] Non-standard-privilege workloads confined to **ring-fenced nodes** (taints/affinity, `28-elevation-of-privilege`)
- [ ] `RuntimeClass` considered for workloads needing stronger-than-default isolation
- [ ] `NetworkPolicy` default-deny plus explicit allows (`27-disclosure-dos`). Match CNI choice (overlay or BGP) to your firewall's packet-inspection capability.
- [ ] RBAC bound to **IAM-backed groups** (`20-authorization-rbac`), not individual ad-hoc accounts
- [ ] SSH to nodes is the **exception**, logged, MFA'd, and reserved for break-glass/deep troubleshooting
- [ ] **Audit logging** on (`26-tampering-repudiation`), shipped off-node to a secured central store
- [ ] **kube-bench**/CIS run as part of provisioning, with a saved baseline for post-incident diffing
- [ ] Pod/container lifecycle and application logs **shipped and retained** beyond Pod lifetime
- [ ] New migrations: **crawl (model), walk (match posture), run (improve deliberately)**

---

## Appendix A

## Image signing with cosign (optional, genuinely runnable)

This needs `cosign` installed locally and a registry you can push to (a throwaway Docker Hub repo, or a registry run in-cluster).

Untested by me, treat this as a starting point, not a verified transcript.

```
# generate a keypair (cosign.key stays private, cosign.pub is shareable)
cosign generate-key-pair

# sign an image you control after pushing it
cosign sign --key cosign.key <your-registry>/<your-image>:<tag>

# verify it later, from any machine with the public key
cosign verify --key cosign.pub <your-registry>/<your-image>:<tag>
```

A keyless mode (`cosign sign` with no `--key`, using OIDC identity instead of a long-lived key) exists and is increasingly the recommended path. Check `cosign`'s current docs before relying on it because this area changes quickly.

## Appendix B

## RuntimeClass (reference shape; not enforceable)

```yaml
# Requires gVisor or Kata actually installed on the node. kind does not ship this.
# Shown so the shape is familiar if you provision a cluster that does support it.
apiVersion: node.k8s.io/v1
kind: RuntimeClass
metadata:
  name: gvisor
handler: runsc   # must match a runtime the container runtime (e.g. containerd) is configured with
---
apiVersion: v1
kind: Pod
metadata:
  name: stronger-isolation-pod
spec:
  runtimeClassName: gvisor   # only this Pod uses the alternative runtime; everything else stays default
  containers:
  - name: app
    image: busybox:1.37
    command: ["sleep", "86400"]
```

## Appendix C

## kube-bench against your kind cluster (genuinely runnable)

From the `kube-bench` project (Aqua Security). Run from a terminal with `kubectl` pointed at `kind-lab-a` (or any lab cluster).

Untested by me against this exact kind version: read failures critically; several are expected and not real findings on kind.
Check the project's current README for the latest job manifest filenames and image tag before running.

```
kubectl config current-context        # confirm you're on a lab cluster, not a real one

# the project publishes ready-made Job manifests; check the repo for the current URL/tag
kubectl apply -f https://raw.githubusercontent.com/aquasecurity/kube-bench/main/job.yaml

kubectl get pods                      # wait for Completed
kubectl logs job/kube-bench           # or the specific pod name
```

For targeted runs against a control-plane node specifically, the project ships `job-master.yaml` (node-selected/tolerated onto a control-plane node) and `job-node.yaml` for workers; useful if you want master-only or worker-only results rather than whatever kube-bench auto-detects.
