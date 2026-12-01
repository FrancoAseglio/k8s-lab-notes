window.Quiz.questionData.push({
  "id": "core-concepts",
  "title": "Kubernetes foundations",
  "short": "Foundations",
  "description": "Clusters, contexts, namespaces and the Kubernetes API.",
  "questions": [
    {
      "type": "tf",
      "difficulty": "Easy",
      "category": "Clusters",
      "source": "01-clusters-namespaces-pod/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A kind cluster node is a Docker container running a Kubernetes node image.",
      "correct": true,
      "explanation": "kind runs Kubernetes clusters using containers as nodes. The first lab checks `docker ps` to show the cluster's node containers."
    },
    {
      "type": "mcq",
      "difficulty": "Easy",
      "category": "Contexts",
      "source": "01-clusters-namespaces-pod/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "What does a kubeconfig context combine?",
      "options": [
        "A cluster, a user and an optional default namespace",
        "A Pod, a Service and a Deployment",
        "A container image, a registry and a tag",
        "A node, a volume and a StorageClass"
      ],
      "correct": 0,
      "explanation": "A context selects the cluster and user credentials to use, and can also set a default namespace for kubectl commands."
    },
    {
      "type": "match",
      "difficulty": "Intermediate",
      "category": "Contexts and namespaces",
      "source": "01-clusters-namespaces-pod/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each kubectl scope option with what it changes:",
      "pairs": [
        { "left": "Current context", "right": "Which cluster and credentials kubectl uses" },
        { "left": "Namespace", "right": "A scope for namespaced resources inside a cluster" },
        { "left": "`-A`", "right": "List namespaced resources across all namespaces" }
      ],
      "explanation": "A namespace is not a separate cluster. Context selection and namespace selection affect different parts of where a request is sent and what it queries."
    },
    {
      "type": "command",
      "difficulty": "Easy",
      "category": "Contexts and namespaces",
      "source": "01-clusters-namespaces-pod/README.md",
      "assessmentArea": "repo-recall",
      "prompt": "Write the kubectl command used to check which context is currently selected.",
      "placeholder": "kubectl config ...",
      "acceptedAnswers": [
        "kubectl config current-context"
      ],
      "canonicalAnswer": "kubectl config current-context",
      "explanation": "Check the current context before making changes so you can confirm commands will target the intended cluster."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Kubernetes objects",
      "source": "01-clusters-namespaces-pod/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "You create a bare Pod and then delete it. What should you expect?",
      "options": [
        "It is recreated automatically by the API server",
        "It stays deleted because no controller owns it",
        "A Deployment adopts it and starts a replacement",
        "The namespace is deleted"
      ],
      "correct": 1,
      "explanation": "A standalone Pod has no controller to maintain a desired replica count. A Deployment manages Pods and replaces them when needed."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Namespaces",
      "source": "01-clusters-namespaces-pod/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Deleting a namespace removes namespaced resources in it, but does not delete cluster-scoped resources such as PersistentVolumes.",
      "correct": true,
      "explanation": "Namespaces scope resources such as Pods and Services. PersistentVolumes and StorageClasses are cluster-wide, so they need separate cleanup."
    },
    {
      "type": "mcq",
      "difficulty": "Easy",
      "category": "Namespaces",
      "source": "01-clusters-namespaces-pod/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "You create a Pod in namespace `lab`, but plain `kubectl get pods` reports no resources. What is the most likely explanation?",
      "options": [
        "The command is looking in the current context's default namespace, not `lab`",
        "Pods cannot be listed until they are exposed by a Service",
        "The Pod has been automatically moved to `kube-system`",
        "The namespace name is part of the Pod's container image"
      ],
      "correct": 0,
      "explanation": "kubectl uses the current context's namespace unless you specify `-n` or `-A`. Check the namespace before concluding an object was not created."
    },
    {
      "type": "command",
      "difficulty": "Intermediate",
      "category": "Namespaces",
      "source": "01-clusters-namespaces-pod/README.md",
      "assessmentArea": "repo-recall",
      "prompt": "Set the current context's default namespace to `lab` without switching contexts.",
      "placeholder": "kubectl config set-context ...",
      "acceptedAnswers": [
        "kubectl config set-context --current --namespace=lab",
        "kubectl config set-context --current -n lab"
      ],
      "canonicalAnswer": "kubectl config set-context --current --namespace=lab",
      "explanation": "This changes the namespace stored in the selected context. It does not create the namespace or move resources."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Declarative management",
      "source": "02-deploy-scale-service/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "`kubectl apply -f deployment.yml` asks Kubernetes to make the live object match the configuration in the file.",
      "correct": true,
      "explanation": "Applying a manifest is declarative: you describe the desired object state and Kubernetes controllers reconcile the live cluster toward it."
    },
    {
      "type": "match",
      "difficulty": "Intermediate",
      "category": "Resource scope",
      "source": "11-storage-static/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each resource with its scope:",
      "pairs": [
        { "left": "PersistentVolume", "right": "Cluster-scoped storage resource" },
        { "left": "PersistentVolumeClaim", "right": "Namespaced storage request" },
        { "left": "Pod", "right": "Namespaced workload resource" }
      ],
      "explanation": "Knowing whether a resource is namespaced or cluster-scoped matters during inspection and cleanup. Deleting a namespace will not remove cluster-scoped PVs."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Namespaces",
      "source": "09-discovery-namespaces-debug/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Do Kubernetes namespaces, by themselves, guarantee that workloads cannot communicate with one another?",
      "options": [
        "No. Namespaces scope names and resources, but network isolation needs policies and a supporting network plugin",
        "Yes. Every namespace automatically gets a separate physical network",
        "Yes. Pods in different namespaces cannot resolve DNS",
        "No. Namespaces only apply to cluster-scoped resources"
      ],
      "correct": 0,
      "explanation": "Namespaces provide organizational and API scope, not complete security isolation. NetworkPolicy and a supporting CNI are needed to restrict Pod traffic."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Contexts",
      "source": "01-clusters-namespaces-pod/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Changing a context's default namespace also changes the namespace setting on every other context in kubeconfig.",
      "correct": false,
      "explanation": "The namespace is a field on an individual kubeconfig context. Changing the current context's namespace does not change other contexts."
    },
    {
      "type": "command",
      "difficulty": "Easy",
      "category": "Namespaces",
      "source": "01-clusters-namespaces-pod/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "List Pods from every namespace in the current cluster.",
      "placeholder": "kubectl get pods ...",
      "acceptedAnswers": [
        "kubectl get pods -A",
        "kubectl get pods --all-namespaces"
      ],
      "canonicalAnswer": "kubectl get pods -A",
      "explanation": "The `-A` shorthand lists namespaced resources across all namespaces."
    },
    {
      "type": "mcq",
      "difficulty": "Easy",
      "category": "Contexts",
      "source": "01-clusters-namespaces-pod/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "What does `kubectl config use-context kind-lab-b` do?",
      "options": [
        "Selects the `kind-lab-b` context for subsequent kubectl commands",
        "Creates a new cluster named `kind-lab-b`",
        "Changes the namespace of every context to `lab-b`",
        "Deletes the currently selected cluster"
      ],
      "correct": 0,
      "explanation": "Switching contexts changes which configured cluster and credentials kubectl uses. It does not create, modify or delete a cluster."
    }
  ]
});
