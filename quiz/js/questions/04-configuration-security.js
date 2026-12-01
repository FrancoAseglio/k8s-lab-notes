window.Quiz.questionData.push({
  "id": "configuration-security",
  "title": "Configuration and Secrets",
  "short": "Configuration & Security",
  "description": "ConfigMaps, Secret handling and encryption at rest.",
  "questions": [
    {
      "type": "mcq",
      "difficulty": "Easy",
      "category": "ConfigMaps",
      "source": "13-configmaps/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "What is a ConfigMap intended to store?",
      "options": [
        "Non-confidential configuration data for workloads",
        "Encrypted private keys only",
        "Persistent application databases",
        "Kubernetes API audit logs"
      ],
      "correct": 0,
      "explanation": "ConfigMaps hold non-confidential key-value data or files that Pods can consume as environment variables or mounted files."
    },
    {
      "type": "tf",
      "difficulty": "Easy",
      "category": "Secrets",
      "source": "14-secrets/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Base64-encoding a Kubernetes Secret value is encryption and by itself makes the value confidential.",
      "correct": false,
      "explanation": "Base64 is an encoding, not encryption. A Secret's data can be decoded, so protect access with RBAC and configure encryption at rest where required."
    },
    {
      "type": "match",
      "difficulty": "Intermediate",
      "category": "Configuration delivery",
      "source": "13-configmaps/README.md",
      "assessmentArea": "artifact-application",
      "prompt": "Match each Pod configuration method with how the application receives the value:",
      "pairs": [
        { "left": "ConfigMap environment variable", "right": "Value is set in the container environment when it starts" },
        { "left": "ConfigMap volume", "right": "Keys appear as files mounted into the container" },
        { "left": "Secret volume", "right": "Secret data is projected as files in the container" }
      ],
      "explanation": "Environment variables are fixed for a running process. Mounted ConfigMap or Secret files can update eventually when the source changes, except for cases such as a subPath mount."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "Encryption at rest",
      "source": "15-secrets-at-rest/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "What does Kubernetes encryption at rest for Secrets protect against?",
      "options": [
        "Reading Secret values directly from the etcd data store without the encryption key",
        "A user with authorized API access reading a Secret",
        "A Pod writing its Secret value to application logs",
        "A compromised node accessing mounted Secret files"
      ],
      "correct": 0,
      "explanation": "Encryption at rest protects stored data in etcd. It does not replace API authorization, node security, or safe handling by workloads."
    },
    {
      "type": "command",
      "difficulty": "Intermediate",
      "category": "Secrets",
      "source": "14-secrets/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Write the kubectl command to list Secrets in the current namespace.",
      "placeholder": "kubectl get ...",
      "acceptedAnswers": [
        "kubectl get secrets",
        "kubectl get secret"
      ],
      "canonicalAnswer": "kubectl get secrets",
      "explanation": "This lists Secret objects in the current namespace. It does not display decoded Secret values."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Updates",
      "source": "13-configmaps/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A ConfigMap is consumed as an environment variable by a running container. What is generally needed for the process to receive a changed value?",
      "options": [
        "Restart the Pod so the container starts with the new environment",
        "Change the Service type to LoadBalancer",
        "Delete the StorageClass",
        "Run `kubectl config use-context`"
      ],
      "correct": 0,
      "explanation": "Environment variables are set when a container starts. Updating the ConfigMap does not change the environment of an already running process; restart or roll out the workload."
    },
    {
      "type": "command",
      "difficulty": "Easy",
      "category": "ConfigMaps",
      "source": "13-configmaps/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Create a ConfigMap named `app-config` with the literal key-value pair `MODE=lab`.",
      "placeholder": "kubectl create configmap ...",
      "acceptedAnswers": [
        "kubectl create configmap app-config --from-literal=MODE=lab",
        "kubectl create configmap app-config --from-literal MODE=lab"
      ],
      "canonicalAnswer": "kubectl create configmap app-config --from-literal=MODE=lab",
      "explanation": "`kubectl create configmap` supports literal values as well as files and environment files."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "ConfigMaps",
      "source": "13-configmaps/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A ConfigMap is mounted as a directory of files in a Pod. What is generally true when its data changes?",
      "options": [
        "Mounted files can be updated eventually, but the application may need to reload them",
        "The Pod is immediately deleted",
        "The data is copied into every image layer",
        "The Service automatically changes its selector"
      ],
      "correct": 0,
      "explanation": "Projected ConfigMap volume contents are updated eventually, but an application must reread the files to use new values. A subPath mount does not receive these updates."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Immutable configuration",
      "source": "13-configmaps/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "An immutable ConfigMap can be edited in place to change its data while keeping the same object.",
      "correct": false,
      "explanation": "Immutable ConfigMaps cannot have their data changed. A common pattern is to create a new versioned ConfigMap and update the workload reference."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "Secrets",
      "source": "14-secrets/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Which approach is generally safer for a workload that needs a Secret value?",
      "options": [
        "Grant its dedicated ServiceAccount only the access it needs and avoid printing the value",
        "Put the value in a public ConfigMap so it is easier to debug",
        "Commit the Secret manifest with a real password",
        "Give every namespace's default ServiceAccount cluster-admin"
      ],
      "correct": 0,
      "explanation": "Secrets still need access controls and careful handling. Use least privilege, protect credentials from source control and logs, and avoid giving workloads unnecessary API access."
    },
    {
      "type": "command",
      "difficulty": "Easy",
      "category": "Secrets",
      "source": "14-secrets/README.md",
      "assessmentArea": "repo-recall",
      "prompt": "List Secret objects in every namespace.",
      "placeholder": "kubectl get secrets ...",
      "acceptedAnswers": [
        "kubectl get secrets -A",
        "kubectl get secrets --all-namespaces",
        "kubectl get secret -A"
      ],
      "canonicalAnswer": "kubectl get secrets -A",
      "explanation": "Secrets are namespaced objects. `-A` lists them across all namespaces, while the normal listing shows only the current namespace."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Secrets",
      "source": "14-secrets/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A Secret mounted as a volume is guaranteed to update the environment variables of an already running process.",
      "correct": false,
      "explanation": "Mounted files and environment variables have different update behavior. A process's environment does not change after it starts, and applications must read updated projected files themselves."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "Encryption at rest",
      "source": "15-secrets-at-rest/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "After enabling an encryption provider, what should be done with existing Secret records for them to be stored in the new encrypted form?",
      "options": [
        "Rewrite or re-save the existing objects so they are persisted again",
        "Only restart every client Pod",
        "Rename the namespace",
        "Change every Secret from `Opaque` to `kubernetes.io/tls`"
      ],
      "correct": 0,
      "explanation": "Changing the encryption configuration affects future writes. Existing data in etcd must be rewritten to be stored using the configured encryption provider."
    },
    {
      "type": "match",
      "difficulty": "Intermediate",
      "category": "Secret handling",
      "source": "14-secrets/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each Secret handling statement with its meaning:",
      "pairs": [
        { "left": "Base64 data field", "right": "Encoding used to represent bytes, not encryption" },
        { "left": "RBAC permission", "right": "Controls which identities may read the Secret through the API" },
        { "left": "Encryption at rest", "right": "Protects stored Secret data in the cluster database" }
      ],
      "explanation": "These are separate layers: encoding is not confidentiality, RBAC controls API access, and encryption at rest protects storage in etcd."
    }
  ]
});
