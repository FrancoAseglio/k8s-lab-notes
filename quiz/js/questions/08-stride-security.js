window.Quiz.questionData.push({
  "id": "stride-security",
  "title": "STRIDE and real-world security",
  "short": "STRIDE & Real World",
  "description": "STRIDE labs plus real-world registry, isolation, IAM, auditing and incident practices.",
  "questions": [
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "STRIDE",
      "source": "25-spoofing/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "What makes a client certificate trustworthy in the lab's mTLS test?",
      "options": [
        "Its certificate chain validates against the CA the server trusts",
        "Its subject Common Name says `billing-service`",
        "It has a Kubernetes Secret name",
        "It was copied into the same namespace"
      ],
      "correct": 0,
      "explanation": "The claimed subject name is not proof of identity. The verifier trusts only certificates signed by its configured CA."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Spoofing",
      "source": "25-spoofing/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Anyone who creates a private certificate authority can make every existing mTLS server trust its certificates.",
      "correct": false,
      "explanation": "A certificate authority is trusted only if a verifier is configured to trust that CA. Creating a separate CA does not establish trust."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "ServiceAccount identity",
      "source": "25-spoofing/pods-tokens.yml",
      "assessmentArea": "artifact-application",
      "prompt": "Which pod setting prevents the default ServiceAccount token from being mounted?",
      "options": [
        "`automountServiceAccountToken: false`",
        "`runAsNonRoot: true`",
        "`readOnlyRootFilesystem: true`",
        "`hostNetwork: false`"
      ],
      "correct": 0,
      "explanation": "This pod-level setting disables automatic mounting of the default ServiceAccount token."
    },
    {
      "type": "match",
      "difficulty": "Advanced",
      "category": "ServiceAccount tokens",
      "source": "25-spoofing/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each token use with the intended result:",
      "pairs": [
        { "left": "No token", "right": "A pod that never calls the API has no API credential to leak" },
        { "left": "Default token", "right": "Provides a Kubernetes API identity subject to RBAC" },
        { "left": "Projected token with `audience: vault`", "right": "Targets an external service and is not valid for the API server" }
      ],
      "explanation": "Token mounting and audience scope should match actual workload needs. Least exposure reduces the damage from token theft."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Tampering",
      "source": "26-tampering-repudiation/pod-readonly.yml",
      "assessmentArea": "fundamentals",
      "prompt": "`readOnlyRootFilesystem: true` prevents all writes from a compromised container.",
      "correct": false,
      "explanation": "It makes the container root filesystem read-only, but a separately mounted writable volume such as `emptyDir` can still receive writes."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Audit logging",
      "source": "26-tampering-repudiation/audit-policy.yml",
      "assessmentArea": "fundamentals",
      "prompt": "Which audit level records who, what, when and where without request or response bodies?",
      "options": [
        "Metadata",
        "None",
        "Request",
        "RequestResponse"
      ],
      "correct": 0,
      "explanation": "`Metadata` records the identity, verb, resource, timestamp and source address but does not include object bodies."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "Audit security",
      "source": "26-tampering-repudiation/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Why must API audit logs be shipped to a separate secured store?",
      "options": [
        "A compromised node must not be able to rewrite or delete the evidence",
        "Kubernetes cannot create audit events locally",
        "Audit logs are automatically encrypted only by an external store",
        "Pod Security Admission requires it"
      ],
      "correct": 0,
      "explanation": "If the log store is on the same compromised node or system, the attacker can append fake entries or erase history."
    },
    {
      "type": "match",
      "difficulty": "Advanced",
      "category": "Audit policy levels",
      "source": "26-tampering-repudiation/audit-policy.yml",
      "assessmentArea": "fundamentals",
      "prompt": "Match each audit policy level with what it records:",
      "pairs": [
        { "left": "None", "right": "No audit event" },
        { "left": "Metadata", "right": "Request metadata only" },
        { "left": "Request", "right": "Metadata plus the request body" },
        { "left": "RequestResponse", "right": "Metadata plus request and response bodies" }
      ],
      "explanation": "Higher audit levels provide more detail but can expose sensitive data and increase storage and security requirements."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Information disclosure",
      "source": "27-disclosure-dos/pod-leaky.yml",
      "assessmentArea": "fundamentals",
      "prompt": "Which of these can expose a Secret value from a careless Pod?",
      "options": [
        "Environment variables, application logs, manifests and container runtime metadata",
        "Only the Secret object's API response",
        "Only a ServiceAccount token",
        "Only encryption-at-rest storage"
      ],
      "correct": 0,
      "explanation": "Once an application receives a Secret, copies can leak through environment state, logs, manifests, runtime metadata and mounted files."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Secret hardening",
      "source": "27-disclosure-dos/pod-safe.yml",
      "assessmentArea": "fundamentals",
      "prompt": "Mounting a Secret as a file in a Pod prevents root on the worker node from reading its plaintext value.",
      "correct": false,
      "explanation": "The kubelet must place plaintext Secret data somewhere the node can provide to the container, so a node root compromise remains a threat."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "DoS controls",
      "source": "27-disclosure-dos/quota.yml",
      "assessmentArea": "fundamentals",
      "prompt": "What is the primary purpose of a ResourceQuota?",
      "options": [
        "Cap total resource or object usage within a namespace",
        "Require every Pod to use a specific image",
        "Encrypt Secret values in etcd",
        "Choose which node schedules a Pod"
      ],
      "correct": 0,
      "explanation": "ResourceQuota sets namespace-wide ceilings for objects, compute resources or storage."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "DoS controls",
      "source": "27-disclosure-dos/limitrange.yml",
      "assessmentArea": "fundamentals",
      "prompt": "What does a LimitRange do for containers that omit resource settings?",
      "options": [
        "It supplies default requests and limits",
        "It mounts every Secret automatically",
        "It creates a NetworkPolicy",
        "It grants the pod cluster-admin"
      ],
      "correct": 0,
      "explanation": "LimitRange can set default and maximum or minimum resource values for containers or Pods in a namespace."
    },
    {
      "type": "command",
      "difficulty": "Intermediate",
      "category": "PID limits",
      "source": "27-disclosure-dos/README.md",
      "assessmentArea": "repo-recall",
      "prompt": "Display the kubelet configuration for a node to find its `podPidsLimit` setting.",
      "placeholder": "kubectl get --raw ...",
      "acceptedAnswers": [
        "kubectl get --raw /api/v1/nodes/stride-a-worker/proxy/configz"
      ],
      "canonicalAnswer": "kubectl get --raw /api/v1/nodes/stride-a-worker/proxy/configz",
      "explanation": "The node proxy configz endpoint exposes the kubelet configuration, including `podPidsLimit`."
    },
    {
      "type": "match",
      "difficulty": "Intermediate",
      "category": "NetworkPolicy",
      "source": "27-disclosure-dos/netpol-deny-all.yml",
      "assessmentArea": "artifact-application",
      "prompt": "Match each NetworkPolicy result with the isolation it provides:",
      "pairs": [
        { "left": "Default cluster behavior", "right": "Pods can reach other Pods unless policy intervenes" },
        { "left": "Default-deny ingress policy", "right": "Selected Pods accept no ingress connections" },
        { "left": "Allow policy on top", "right": "Only explicitly allowed sources can reach selected Pods" }
      ],
      "explanation": "NetworkPolicy is additive. A deny-all policy creates the baseline, and allow policies open only named paths."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Elevation of privilege",
      "source": "28-elevation-of-privilege/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "What objects can the Node authorizer allow a kubelet to read?",
      "options": [
        "Only objects legitimately referenced by Pods scheduled on that node",
        "Every Secret in every namespace",
        "Any object in the cluster regardless of Pod placement",
        "Only Services created by the kubelet"
      ],
      "correct": 0,
      "explanation": "The Node authorizer scopes node credentials to objects needed by Pods actually assigned to that node."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Pod hardening",
      "source": "28-elevation-of-privilege/pods-caps.yml",
      "assessmentArea": "artifact-application",
      "prompt": "Which capability setting implements the least-privilege pattern in the lab?",
      "options": [
        "`drop: [\"ALL\"]` and add back only the named capabilities required",
        "Run as root and grant every capability",
        "Set `hostPID: true`",
        "Disable all resource limits"
      ],
      "correct": 0,
      "explanation": "Dropping all capabilities removes the runtime default privileges, while narrowly adding required capabilities restores only proven needs."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Privilege escalation",
      "source": "28-elevation-of-privilege/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Setting `allowPrivilegeEscalation: false` has the same effect as dropping every Linux capability.",
      "correct": false,
      "explanation": "The settings are independent: capabilities control granted privileges, while the no-new-privileges flag prevents processes from gaining more."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Seccomp",
      "source": "28-elevation-of-privilege/pods-seccomp.yml",
      "assessmentArea": "fundamentals",
      "prompt": "Which seccomp profile is the sensible runtime default starting point?",
      "options": [
        "`RuntimeDefault`",
        "`Unconfined`",
        "`Localhost` with no profile file",
        "`HostPath`"
      ],
      "correct": 0,
      "explanation": "`RuntimeDefault` uses the container runtime's maintained syscall filter. `Unconfined` disables filtering."
    },
    {
      "type": "artifact",
      "difficulty": "Advanced",
      "category": "Pod hardening",
      "source": "28-elevation-of-privilege/hardened.yml",
      "assessmentArea": "artifact-application",
      "prompt": "Write a Pod manifest that enforces non-root execution, drops all capabilities, disables privilege escalation, uses RuntimeDefault seccomp and mounts an `emptyDir` at `/tmp`.",
      "placeholder": "apiVersion: v1\nkind: Pod\n...",
      "checks": [
        { "label": "Runs as non-root", "pattern": "runAsNonRoot:\\s*true" },
        { "label": "Drops all capabilities", "pattern": "drop:\\s*\\[\"ALL\"\\]" },
        { "label": "Disables privilege escalation", "pattern": "allowPrivilegeEscalation:\\s*false" },
        { "label": "Uses RuntimeDefault seccomp", "pattern": "type:\\s*RuntimeDefault" },
        { "label": "Mounts emptyDir at /tmp", "pattern": "emptyDir:\\s*\\{\\}[\\s\\S]*mountPath:\\s*/tmp" }
      ],
      "canonicalAnswer": "apiVersion: v1\nkind: Pod\nmetadata:\n  name: hardened-app\nspec:\n  securityContext:\n    runAsNonRoot: true\n    seccompProfile:\n      type: RuntimeDefault\n  containers:\n    - name: app\n      image: busybox:1.37\n      command: [\"sleep\", \"86400\"]\n      securityContext:\n        allowPrivilegeEscalation: false\n        capabilities:\n          drop: [\"ALL\"]\n      volumeMounts:\n        - name: tmp\n          mountPath: /tmp\n  volumes:\n    - name: tmp\n      emptyDir: {}",
      "explanation": "These controls reduce privilege and syscall exposure while providing a separate writable location for temporary files."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "Pod Security Admission",
      "source": "28-elevation-of-privilege/hardened.yml",
      "assessmentArea": "fundamentals",
      "prompt": "Which Pod Security Admission level is intended to enforce broad, current hardening expectations?",
      "options": [
        "`restricted`",
        "`privileged`",
        "`baseline`",
        "`audit-only`"
      ],
      "correct": 0,
      "explanation": "The `restricted` standard is the highly restricted policy designed to enforce pod hardening practices."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Pod Security",
      "source": "28-elevation-of-privilege/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "PodSecurityPolicy remains the current Kubernetes-native replacement for Pod Security Admission.",
      "correct": false,
      "explanation": "PodSecurityPolicy was deprecated and removed. Pod Security Admission now provides namespace-level baseline, restricted and privileged policies."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Registry security",
      "source": "29-real-world-k8s-sec/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Which registry practice gives the strongest practical control over image deployment and patching?",
      "options": [
        "Host a private registry inside the organization's firewall",
        "Make every developer repository public",
        "Allow developers to push from every workstation",
        "Stop scanning and rely only on approved base images"
      ],
      "correct": 0,
      "explanation": "An internal private registry provides tighter control over access, replication, patching and deployment than a public-registry repository."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Multi-tenancy",
      "source": "29-real-world-k8s-sec/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Kubernetes Namespaces provide a hard security boundary for hostile or untrusted workloads.",
      "correct": false,
      "explanation": "Namespaces provide logical separation for organization, quotas and RBAC scope, but Kubernetes does not provide strong tenant isolation inside a cluster."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "Cluster isolation",
      "source": "29-real-world-k8s-sec/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "What is the safest placement for mutually untrusted or hostile workloads?",
      "options": [
        "Separate clusters",
        "Separate Namespaces with no additional controls",
        "The same node with different labels",
        "A shared ServiceAccount"
      ],
      "correct": 0,
      "explanation": "The cluster itself is the strongest Kubernetes security boundary, so hard tenant separation requires separate clusters."
    },
    {
      "type": "match",
      "difficulty": "Advanced",
      "category": "CNI networking",
      "source": "29-real-world-k8s-sec/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each CNI networking approach with its packet characteristic:",
      "pairs": [
        { "left": "Overlay such as VXLAN", "right": "Pod traffic is encapsulated" },
        { "left": "BGP", "right": "Routes are shared directly without encapsulation" },
        { "left": "NetworkPolicy", "right": "Names the allowed Pod-to-Pod policy paths" }
      ],
      "explanation": "CNI transport and Kubernetes policy are different layers. Firewall and packet-inspection capabilities should guide the transport choice."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Runtime isolation",
      "source": "29-real-world-k8s-sec/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "What Kubernetes mechanism selects an alternative container runtime for an individual workload?",
      "options": [
        "`RuntimeClass` with `spec.runtimeClassName`",
        "`ResourceQuota`",
        "`LimitRange`",
        "`PodSecurityPolicy`"
      ],
      "correct": 0,
      "explanation": "RuntimeClass points to a configured runtime handler, and the Pod runtimeClassName field applies that isolation to the workload."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Identity",
      "source": "29-real-world-k8s-sec/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Why should Kubernetes RBAC usually bind to IAM-backed groups?",
      "options": [
        "It delegates joiner/mover/leaver lifecycle to the existing identity system",
        "It makes every cluster account a cluster-admin",
        "It removes the need for authentication",
        "It disables namespace-level permissions"
      ],
      "correct": 0,
      "explanation": "Binding RBAC to centrally managed groups ensures access changes follow the organization's normal employee lifecycle."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Audit evidence",
      "source": "29-real-world-k8s-sec/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "API audit logs need no off-node copy because Kubernetes replicas are enough to prevent tampering.",
      "correct": false,
      "explanation": "Audit evidence should be shipped to a separate secured store so compromise of the cluster does not also compromise the record."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Compliance scanning",
      "source": "29-real-world-k8s-sec/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Which result should you expect when running kube-bench against kind?",
      "options": [
        "Some apparent failures may be kind-specific rather than real cluster vulnerabilities",
        "Every check must pass with default kind settings",
        "kube-bench must replace runtime log collection",
        "kube-bench proves an application has no vulnerabilities"
      ],
      "correct": 0,
      "explanation": "kind is a development environment, not a CIS-hardened distribution, so some benchmark findings need a kind-specific interpretation."
    },
    {
      "type": "match",
      "difficulty": "Intermediate",
      "category": "Migration",
      "source": "29-real-world-k8s-sec/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each migration phase with its security objective:",
      "pairs": [
        { "left": "Crawl", "right": "Threat-model the existing application" },
        { "left": "Walk", "right": "Preserve the existing security posture during migration" },
        { "left": "Run", "right": "Improve security deliberately after successful migration" }
      ],
      "explanation": "Separate threat modeling, migration fidelity and later hardening to avoid silently changing posture while moving workloads."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "Defense in depth",
      "source": "29-real-world-k8s-sec/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Which combination could each independently reduce the risk illustrated by CVE-2019-5736?",
      "options": [
        "Vulnerability scanning, non-root execution and SELinux controls",
        "Public image repositories, root execution and no audit logs",
        "Shared clusters, privileged Pods and unrestricted SSH",
        "Unscanned images, Unconfined seccomp and writable root filesystems"
      ],
      "correct": 0,
      "explanation": "Scanning can identify vulnerable code, non-root execution limits host impact and SELinux can block escape paths."
    }
  ]
});
