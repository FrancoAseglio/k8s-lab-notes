window.Quiz.questionData.push({
  "id": "workloads",
  "title": "Pods and Deployments",
  "short": "Workloads",
  "description": "Deployments, scaling, self-healing and rollout recovery.",
  "questions": [
    {
      "type": "mcq",
      "difficulty": "Easy",
      "category": "Deployments",
      "source": "02-deploy-scale-service/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Which object maintains a desired number of interchangeable application Pods?",
      "options": [
        "Deployment",
        "Namespace",
        "Ingress",
        "PersistentVolume"
      ],
      "correct": 0,
      "explanation": "A Deployment manages ReplicaSets, which maintain the requested number of Pods and replace failed Pods."
    },
    {
      "type": "command",
      "difficulty": "Intermediate",
      "category": "Scaling",
      "source": "02-deploy-scale-service/README.md",
      "assessmentArea": "repo-recall",
      "prompt": "Scale the lab's `web-deploy` Deployment to 3 replicas. Write the kubectl command.",
      "placeholder": "kubectl scale ...",
      "acceptedAnswers": [
        "kubectl scale deployment web-deploy --replicas=3",
        "kubectl scale deployment/web-deploy --replicas=3",
        "kubectl scale deploy web-deploy --replicas=3",
        "kubectl scale deploy/web-deploy --replicas=3"
      ],
      "canonicalAnswer": "kubectl scale deployment web-deploy --replicas=3",
      "explanation": "`kubectl scale` changes the desired replica count on the Deployment. Its controller creates or removes Pods to converge on that number."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Self-healing",
      "source": "02-deploy-scale-service/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Deleting a Pod managed by a Deployment normally causes the Deployment to create a replacement.",
      "correct": true,
      "explanation": "The Deployment's desired state is expressed through its replica count. If a managed Pod disappears, the controller creates another to restore that state."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Rolling updates",
      "source": "03-update-rollback-cleanup/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A new Deployment revision is unhealthy after an image update. Which command rolls it back to the previous revision?",
      "options": [
        "`kubectl rollout undo deployment/web-deploy`",
        "`kubectl delete deployment/web-deploy`",
        "`kubectl scale deployment/web-deploy --replicas=0`",
        "`kubectl drain web-deploy`"
      ],
      "correct": 0,
      "explanation": "`kubectl rollout undo` reverts a Deployment to its previous rollout revision. Inspect rollout status and history to understand what happened."
    },
    {
      "type": "match",
      "difficulty": "Intermediate",
      "category": "Probes",
      "source": "06-services-clusterip/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each probe with the behavior it controls:",
      "pairs": [
        { "left": "Readiness probe", "right": "Whether a Pod should receive Service traffic" },
        { "left": "Liveness probe", "right": "Whether a container should be restarted" },
        { "left": "Startup probe", "right": "Whether the application has finished starting" }
      ],
      "explanation": "Readiness removes an unready Pod from traffic; liveness can restart a stuck container; startup protects slow-starting apps from premature liveness failures."
    },
    {
      "type": "artifact",
      "difficulty": "Advanced",
      "category": "Manifest authoring",
      "source": "02-deploy-scale-service/deploy.yml",
      "assessmentArea": "artifact-application",
      "prompt": "Write a minimal Deployment manifest named `web` in namespace `lab`, with 2 replicas, matching `app: web` Pods that run the `nginx` image.",
      "placeholder": "apiVersion: apps/v1\nkind: Deployment\n...",
      "checks": [
        { "label": "Uses the apps/v1 API", "pattern": "^apiVersion:\\s*apps/v1\\s*$" },
        { "label": "Declares a Deployment", "pattern": "^kind:\\s*Deployment\\s*$" },
        { "label": "Sets the name and namespace", "pattern": "name:\\s*web[\\s\\S]*namespace:\\s*lab" },
        { "label": "Sets two replicas and matching labels", "pattern": "replicas:\\s*2[\\s\\S]*app:\\s*web" },
        { "label": "Runs the nginx image", "pattern": "image:\\s*nginx\\b" }
      ],
      "canonicalAnswer": "apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: web\n  namespace: lab\nspec:\n  replicas: 2\n  selector:\n    matchLabels:\n      app: web\n  template:\n    metadata:\n      labels:\n        app: web\n    spec:\n      containers:\n        - name: nginx\n          image: nginx",
      "explanation": "A Deployment selector must match the Pod template labels. The manifest declares a desired replica count and the container image."
    },
    {
      "type": "command",
      "difficulty": "Easy",
      "category": "Rollouts",
      "source": "03-update-rollback-cleanup/README.md",
      "assessmentArea": "repo-recall",
      "prompt": "Watch the rollout status of the Deployment named `web-deploy`.",
      "placeholder": "kubectl rollout status ...",
      "acceptedAnswers": [
        "kubectl rollout status deployment/web-deploy",
        "kubectl rollout status deployment web-deploy",
        "kubectl rollout status deploy/web-deploy",
        "kubectl rollout status deploy web-deploy"
      ],
      "canonicalAnswer": "kubectl rollout status deployment/web-deploy",
      "explanation": "`kubectl rollout status` waits for the Deployment's current rollout to complete and reports whether it succeeds."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Deployments",
      "source": "02-deploy-scale-service/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Which object does a Deployment create and manage to maintain its Pods?",
      "options": [
        "ReplicaSet",
        "Ingress",
        "StorageClass",
        "ServiceAccount token"
      ],
      "correct": 0,
      "explanation": "A Deployment manages ReplicaSets, and ReplicaSets maintain the desired number of matching Pods."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Rolling updates",
      "source": "03-update-rollback-cleanup/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Changing a Deployment's Pod template, such as updating a container image, creates a new rollout revision.",
      "correct": true,
      "explanation": "A change to the Pod template causes the Deployment to create a new ReplicaSet and rollout revision. Scaling replicas alone does not change the template."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Readiness",
      "source": "06-services-clusterip/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A Pod is running, but its readiness probe fails. What should happen to Service traffic for that Pod?",
      "options": [
        "The Pod is not considered a ready Service endpoint",
        "The Pod is immediately deleted by the API server",
        "The Service changes from ClusterIP to NodePort",
        "The Deployment's replica count is set to zero"
      ],
      "correct": 0,
      "explanation": "A failing readiness probe marks the Pod unready. Services normally stop sending it new traffic until it becomes ready again."
    },
    {
      "type": "command",
      "difficulty": "Intermediate",
      "category": "Rollouts",
      "source": "03-update-rollback-cleanup/README.md",
      "assessmentArea": "repo-recall",
      "prompt": "Show the rollout history of the Deployment named `web-deploy`.",
      "placeholder": "kubectl rollout history ...",
      "acceptedAnswers": [
        "kubectl rollout history deployment/web-deploy",
        "kubectl rollout history deployment web-deploy",
        "kubectl rollout history deploy/web-deploy",
        "kubectl rollout history deploy web-deploy"
      ],
      "canonicalAnswer": "kubectl rollout history deployment/web-deploy",
      "explanation": "Rollout history lists the Deployment revisions you can inspect before deciding whether to roll back."
    },
    {
      "type": "match",
      "difficulty": "Intermediate",
      "category": "Troubleshooting",
      "source": "02-deploy-scale-service/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each diagnostic command with the information it provides:",
      "pairs": [
        { "left": "`kubectl describe pod`", "right": "Pod details and recent events" },
        { "left": "`kubectl logs`", "right": "Output written by a container process" },
        { "left": "`kubectl get pods -o wide`", "right": "Extra columns such as Pod IP and node" }
      ],
      "explanation": "Use describe and events to investigate scheduling or image issues, logs for application output, and wide output to see placement and addresses."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Probes",
      "source": "06-services-clusterip/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A failed readiness probe normally restarts the container in the same way a failed liveness probe can.",
      "correct": false,
      "explanation": "Readiness controls whether a Pod receives Service traffic. Liveness is the probe used to detect a container that should be restarted."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Troubleshooting",
      "source": "03-update-rollback-cleanup/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A newly updated Pod shows `ImagePullBackOff`. Which is the best first investigation?",
      "options": [
        "Describe the Pod and read its Events for the image-pull error",
        "Delete every namespace in the cluster",
        "Increase the Service's replica count",
        "Change the current context's default namespace"
      ],
      "correct": 0,
      "explanation": "Pod Events usually show whether the image name is invalid, the registry is unavailable, or credentials are missing."
    }
  ]
});
