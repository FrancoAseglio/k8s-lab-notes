window.Quiz.questionData.push({
  "id": "storage",
  "title": "Persistent storage",
  "short": "Storage",
  "description": "Claims, volumes, StorageClasses and data lifecycle.",
  "questions": [
    {
      "type": "match",
      "difficulty": "Easy",
      "category": "Storage objects",
      "source": "10-storage-dynamic/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each storage object with its role:",
      "pairs": [
        { "left": "PersistentVolume (PV)", "right": "A cluster resource representing storage capacity" },
        { "left": "PersistentVolumeClaim (PVC)", "right": "A namespaced request for storage" },
        { "left": "StorageClass", "right": "Describes a class and provisioning behavior for storage" }
      ],
      "explanation": "A workload typically mounts a PVC. Kubernetes binds it to a suitable PV, which may be created dynamically by a StorageClass provisioner."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Provisioning",
      "source": "10-storage-dynamic/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "With dynamic provisioning, a matching PersistentVolume can be created automatically when a PVC is requested.",
      "correct": true,
      "explanation": "A StorageClass provisioner can create a PV to satisfy a claim. With static provisioning, an administrator creates PVs ahead of time."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Binding",
      "source": "11-storage-static/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A PVC requests 500Mi and binds to a 1Gi PV. What capacity does the claim show?",
      "options": [
        "500Mi, because the PV is split into smaller pieces",
        "1Gi, because the claim binds to the whole PV",
        "1.5Gi, because unused capacity is added",
        "The claim cannot bind because sizes must be identical"
      ],
      "correct": 1,
      "explanation": "A claim can bind to a PV whose capacity is at least the requested size, but the PV is not partitioned; the claim receives that whole volume."
    },
    {
      "type": "command",
      "difficulty": "Easy",
      "category": "Inspection",
      "source": "10-storage-dynamic/README.md",
      "assessmentArea": "repo-recall",
      "prompt": "Write the kubectl command that lists PersistentVolumes and PersistentVolumeClaims across all namespaces.",
      "placeholder": "kubectl get ...",
      "acceptedAnswers": [
        "kubectl get pv,pvc -A",
        "kubectl get pv,pvc --all-namespaces",
        "kubectl get persistentvolumes,persistentvolumeclaims -A"
      ],
      "canonicalAnswer": "kubectl get pv,pvc -A",
      "explanation": "PVs are cluster-scoped while PVCs are namespaced. `-A` includes claims from every namespace in the combined listing."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "Lifecycle",
      "source": "11-storage-static/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A PV with reclaim policy `Retain` becomes `Released` after its claim is deleted. What does that indicate?",
      "options": [
        "The PV is free for any new claim immediately",
        "The old claim reference remains and an administrator must handle reuse",
        "The PV and its data have both been deleted",
        "Kubernetes automatically copied its data to a new PV"
      ],
      "correct": 1,
      "explanation": "Retain preserves the underlying data and leaves the PV in Released state. Reuse requires deliberate administrative cleanup and removal of the old claim reference."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "StorageClasses",
      "source": "12-storage-classes/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "`WaitForFirstConsumer` can delay PV binding or provisioning until a Pod using the claim is scheduled.",
      "correct": true,
      "explanation": "WaitForFirstConsumer lets scheduling constraints, such as a volume's topology, influence where storage is provisioned and bound."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Access modes",
      "source": "11-storage-static/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "ReadWriteOnce always means that only one Pod can mount the volume, even if several Pods are on the same node.",
      "correct": false,
      "explanation": "ReadWriteOnce means read-write access from one node; multiple Pods on that node may use the volume. ReadWriteOncePod is the single-Pod mode."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Access modes",
      "source": "11-storage-static/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Which access mode is specifically intended to constrain a volume to one Pod in the cluster?",
      "options": [
        "ReadWriteOncePod",
        "ReadWriteMany",
        "ReadOnlyMany",
        "ReadWriteOnce"
      ],
      "correct": 0,
      "explanation": "ReadWriteOncePod (RWOP) is the mode that restricts read-write use to a single Pod. ReadWriteOnce is a node-level constraint."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "Local volumes",
      "source": "11-storage-static/README.md",
      "assessmentArea": "artifact-application",
      "prompt": "Why must a PersistentVolume backed by a `local` path declare node affinity?",
      "options": [
        "The data exists on a particular node, so the scheduler must place the Pod there",
        "Node affinity encrypts the volume",
        "It converts a local volume into a cloud disk",
        "It allows the PVC to select a namespace"
      ],
      "correct": 0,
      "explanation": "A local volume is physically tied to a node. Node affinity communicates that placement constraint to the scheduler."
    },
    {
      "type": "command",
      "difficulty": "Easy",
      "category": "Inspection",
      "source": "12-storage-classes/README.md",
      "assessmentArea": "repo-recall",
      "prompt": "List StorageClasses in the cluster.",
      "placeholder": "kubectl get storageclass",
      "acceptedAnswers": [
        "kubectl get storageclass",
        "kubectl get storageclasses",
        "kubectl get sc"
      ],
      "canonicalAnswer": "kubectl get storageclass",
      "explanation": "StorageClasses are cluster-scoped. This command lists available classes and indicates which one is the default."
    },
    {
      "type": "tf",
      "difficulty": "Advanced",
      "category": "Expansion",
      "source": "12-storage-classes/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Increasing a PVC's requested capacity always succeeds, regardless of the StorageClass or storage backend.",
      "correct": false,
      "explanation": "Expansion requires support from the StorageClass provisioner and storage backend. The lab demonstrates that expansion is a capability that must be enabled."
    },
    {
      "type": "match",
      "difficulty": "Intermediate",
      "category": "Reclaim policy",
      "source": "12-storage-classes/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each PV reclaim policy with its general behavior:",
      "pairs": [
        { "left": "Retain", "right": "Keep the PV and underlying storage for manual handling" },
        { "left": "Delete", "right": "Ask the provisioner to delete the backing storage" }
      ],
      "explanation": "Reclaim policy controls what happens to a PV's backing storage after its claim is released. The exact effect depends on the provisioner."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Binding",
      "source": "12-storage-classes/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "What is a key scheduling benefit of the `WaitForFirstConsumer` binding mode?",
      "options": [
        "It can choose or bind storage with the Pod's scheduling constraints in mind",
        "It makes every PVC immediately Bound without a PV",
        "It allows a Pod to mount storage across all clusters",
        "It deletes the claim when the Pod starts"
      ],
      "correct": 0,
      "explanation": "WaitForFirstConsumer delays binding until there is a consumer Pod, so topology and scheduling requirements can be considered together."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Persistence",
      "source": "10-storage-dynamic/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A container is replaced by its controller. Where should data that must outlive that container normally be stored?",
      "options": [
        "On a mounted persistent volume",
        "Only in the container's writable layer",
        "In the Pod's Events list",
        "In the Service selector"
      ],
      "correct": 0,
      "explanation": "A container's writable layer is not a durable storage contract. Persistent volumes are designed to retain data independently of an individual container."
    }
  ]
});
