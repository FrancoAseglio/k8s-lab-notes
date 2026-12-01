window.Quiz.questionData.push({
  "id": "stateful-workloads",
  "title": "StatefulSets",
  "short": "StatefulSets",
  "description": "Stable identities, ordered updates and a Redis example.",
  "questions": [
    {
      "type": "tf",
      "difficulty": "Easy",
      "category": "StatefulSet identity",
      "source": "16-statefulset-basics/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "StatefulSet Pods have stable ordinal names such as `web-0` and `web-1` across rescheduling.",
      "correct": true,
      "explanation": "StatefulSets provide stable identities for their Pods, including predictable names and, with a headless Service, stable network identities."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "StatefulSet storage",
      "source": "16-statefulset-basics/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "What happens to a StatefulSet Pod's associated volume claim when the Pod is replaced?",
      "options": [
        "The replacement Pod can reuse its stable claim",
        "The claim is always deleted with the Pod",
        "The claim is converted into a ConfigMap",
        "The StatefulSet copies data to every other replica"
      ],
      "correct": 0,
      "explanation": "A StatefulSet can provide a separate persistent volume claim for each ordinal. Recreated Pods can reattach to their existing claim."
    },
    {
      "type": "command",
      "difficulty": "Easy",
      "category": "Inspection",
      "source": "16-statefulset-basics/README.md",
      "assessmentArea": "repo-recall",
      "prompt": "Write a kubectl command to list StatefulSets in the current namespace.",
      "placeholder": "kubectl get ...",
      "acceptedAnswers": [
        "kubectl get statefulsets",
        "kubectl get statefulset",
        "kubectl get sts"
      ],
      "canonicalAnswer": "kubectl get statefulsets",
      "explanation": "`kubectl get sts` is a short alias for listing StatefulSet resources."
    },
    {
      "type": "match",
      "difficulty": "Intermediate",
      "category": "StatefulSet behavior",
      "source": "17-statefulset-ordering-updates/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each StatefulSet feature with its behavior:",
      "pairs": [
        { "left": "OrderedReady", "right": "Wait for an earlier Pod to be Ready before creating the next" },
        { "left": "Parallel pod management", "right": "Create or delete Pods without waiting for ordinal readiness order" },
        { "left": "Rolling update", "right": "Update Pods according to the StatefulSet update strategy" }
      ],
      "explanation": "StatefulSets support ordered or parallel Pod management and controlled rolling updates. These settings affect sequencing, not application-level data replication."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "Redis",
      "source": "18-statefulset-redis/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Does running Redis primary and replica Pods in a StatefulSet automatically make the data highly available?",
      "options": [
        "No. StatefulSet manages Pod identity and lifecycle; Redis replication and failover behavior are separate concerns",
        "Yes. StatefulSet automatically promotes a replica when the primary fails",
        "Yes. Any two Pods with PVCs provide synchronous replication",
        "No. StatefulSets cannot run databases"
      ],
      "correct": 0,
      "explanation": "A StatefulSet helps run stateful Pods but does not provide application-level replication, leader election, or automatic database failover by itself."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "StatefulSet identity",
      "source": "16-statefulset-basics/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A headless Service used by a StatefulSet can provide predictable DNS names for individual Pods.",
      "correct": true,
      "explanation": "With a headless Service, a StatefulSet Pod can be addressed using its stable Pod name and the Service DNS domain."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Network identity",
      "source": "16-statefulset-basics/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Which DNS name pattern can address Pod `web-0` through a headless Service named `web` in namespace `lab`?",
      "options": [
        "`web-0.web.lab.svc.cluster.local`",
        "`web.lab-0.svc.cluster.local`",
        "`lab.web-0.cluster.local`",
        "`web-0.cluster.lab.svc`"
      ],
      "correct": 0,
      "explanation": "StatefulSet Pods have stable ordinal names. With a governing headless Service, the Pod DNS name follows `<pod>.<service>.<namespace>.svc.cluster.local`."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "StatefulSet storage",
      "source": "16-statefulset-basics/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A StatefulSet automatically copies the contents of one replica's PVC to the PVCs of its other replicas.",
      "correct": false,
      "explanation": "A StatefulSet can provision a separate claim per Pod, but replication and consistency are responsibilities of the application or storage system."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Pod management",
      "source": "17-statefulset-ordering-updates/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "With the ordered Pod management policy, what normally happens during StatefulSet scale-up?",
      "options": [
        "Pods are created in ordinal order, waiting for each earlier Pod to become Ready",
        "All Pods are created at once regardless of readiness",
        "Pods are created in reverse ordinal order",
        "The StatefulSet creates only the PVCs and never creates Pods"
      ],
      "correct": 0,
      "explanation": "The ordered policy creates Pods sequentially by ordinal and waits for readiness before proceeding to the next Pod."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "Update strategy",
      "source": "17-statefulset-ordering-updates/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A StatefulSet uses the `OnDelete` update strategy. When does an existing Pod receive the new template?",
      "options": [
        "After that Pod is manually deleted and recreated by the StatefulSet",
        "Immediately when the manifest is saved, without a Pod change",
        "Only after the namespace is recreated",
        "When its Service is changed to NodePort"
      ],
      "correct": 0,
      "explanation": "With OnDelete, updating the template does not automatically replace existing Pods. Deleting a Pod lets the StatefulSet recreate it from the updated template."
    },
    {
      "type": "match",
      "difficulty": "Intermediate",
      "category": "StatefulSet features",
      "source": "16-statefulset-basics/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each StatefulSet feature with the property it provides:",
      "pairs": [
        { "left": "Ordinal Pod name", "right": "Stable identity across replacement" },
        { "left": "Headless Service", "right": "DNS discovery for individual Pods" },
        { "left": "VolumeClaimTemplate", "right": "A separate persistent claim for each Pod ordinal" }
      ],
      "explanation": "StatefulSets combine stable identities, predictable network naming and per-Pod persistent claims; the application still handles its own data replication."
    },
    {
      "type": "command",
      "difficulty": "Easy",
      "category": "Inspection",
      "source": "18-statefulset-redis/README.md",
      "assessmentArea": "repo-recall",
      "prompt": "List Pods in the current namespace and include their node placement and IP information.",
      "placeholder": "kubectl get pods ...",
      "acceptedAnswers": [
        "kubectl get pods -o wide",
        "kubectl get pod -o wide"
      ],
      "canonicalAnswer": "kubectl get pods -o wide",
      "explanation": "Wide output includes additional details such as Pod IP and node, useful when checking stateful Pod placement."
    },
    {
      "type": "tf",
      "difficulty": "Advanced",
      "category": "StatefulSet behavior",
      "source": "18-statefulset-redis/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A StatefulSet can restart a failed Redis Pod, but this alone does not guarantee that the application has elected a new primary.",
      "correct": true,
      "explanation": "Kubernetes manages the Pod lifecycle. Application-level roles, replication state and failover behavior must be implemented by the database or an operator."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Scaling",
      "source": "17-statefulset-ordering-updates/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "When an ordered StatefulSet scales down, which Pod ordinal is normally removed first?",
      "options": [
        "The highest ordinal",
        "The lowest ordinal",
        "A random ordinal on each attempt",
        "Every Pod at once"
      ],
      "correct": 0,
      "explanation": "Ordered StatefulSet scale-down proceeds in reverse ordinal order, removing the highest ordinal first."
    }
  ]
});
