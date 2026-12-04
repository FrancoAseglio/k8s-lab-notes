window.Quiz.questionData.push({
  "id": "api-and-extensions",
  "title": "The Kubernetes API and Extensions",
  "short": "API & Extensions",
  "description": "REST paths, discovery, versions, CustomResourceDefinitions and controllers.",
  "questions": [
    {
      "type": "match",
      "difficulty": "Intermediate",
      "category": "REST paths",
      "source": "23-api-groups-discovery/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each Kubernetes API concept with its path or behavior:",
      "pairs": [
        { "left": "Core API group", "right": "Uses the `/api/v1` path prefix" },
        { "left": "Named API group", "right": "Uses the `/apis/<group>/<version>` path prefix" },
        { "left": "Namespaced resource", "right": "Path includes `/namespaces/<namespace>`" },
        { "left": "Cluster-scoped resource", "right": "Path has no namespace segment" }
      ],
      "explanation": "Core resources use `/api/v1`; named groups use `/apis/<group>/<version>`. Namespaced resources include a namespace in the path, while cluster-scoped resources do not."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "HTTP methods",
      "source": "22-api-server-rest/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Which HTTP method does the API server receive when `kubectl create namespace` creates a namespace?",
      "options": [
        "POST",
        "GET",
        "PATCH",
        "DELETE"
      ],
      "correct": 0,
      "explanation": "Creating a new resource uses HTTP POST. GET reads, PATCH partially updates, and DELETE removes resources."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Resource versions",
      "source": "22-api-server-rest/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Updating an object with a stale `resourceVersion` can fail with HTTP 409 Conflict instead of silently overwriting a newer change.",
      "correct": true,
      "explanation": "The API server uses `resourceVersion` for optimistic concurrency. A stale update must be retried against the latest object."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "API access",
      "source": "22-api-server-rest/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Why should you stop `kubectl proxy` when you finish using it?",
      "options": [
        "Requests through it use your Kubernetes credentials, so a reachable proxy can act with your permissions",
        "It permanently changes the API server's authentication settings",
        "It encrypts Secrets only while the proxy is running",
        "It prevents the API server from accepting requests from other clients"
      ],
      "correct": 0,
      "explanation": "`kubectl proxy` forwards requests using your credentials. Anyone who can reach the proxy can make requests with the access those credentials have."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "API discovery",
      "source": "23-api-groups-discovery/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "What does a group's `preferredVersion` indicate?",
      "options": [
        "The version clients should use by default when more than one version is served",
        "The only version stored by every Kubernetes resource",
        "The oldest version the API server can still read",
        "The version required for cluster-scoped resources"
      ],
      "correct": 0,
      "explanation": "`preferredVersion` identifies the version clients should select by default. The API server may serve multiple versions and convert between them."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Custom resources",
      "source": "24-api-extension-crd/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Applying a CustomResourceDefinition (CRD) automatically starts a controller that acts on objects of that type.",
      "correct": false,
      "explanation": "A CRD defines and serves a resource type in the API. A separate controller is needed to watch custom resources and implement behavior."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "CRD schemas",
      "source": "24-api-extension-crd/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "What is the primary purpose of a CRD's OpenAPI schema?",
      "options": [
        "Describe and validate the custom resource's fields, including required fields and allowed values",
        "Create a controller process for each custom resource",
        "Grant every user permission to read and update the custom resource",
        "Choose which Kubernetes node stores the resource"
      ],
      "correct": 0,
      "explanation": "The schema documents and validates custom resource fields. Unknown fields not declared in the schema are pruned by default."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "Sub-resources",
      "source": "24-api-extension-crd/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A CRD defines a `status` sub-resource. What happens when a client tries to change `status` through the main resource endpoint?",
      "options": [
        "The status change is ignored; status is updated through the `/status` endpoint",
        "The status change is accepted only if the client uses HTTP GET",
        "The whole custom resource is automatically deleted",
        "The API server creates a second resource to hold status"
      ],
      "correct": 0,
      "explanation": "When the status sub-resource is enabled, ordinary updates cannot write status. Controllers update observed state through the separate `/status` endpoint."
    },
    {
      "type": "match",
      "difficulty": "Advanced",
      "category": "CRD versions",
      "source": "24-api-extension-crd/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each CRD version setting with what it controls:",
      "pairs": [
        { "left": "`served: true`", "right": "Whether clients can use this version through the API" },
        { "left": "`storage: true`", "right": "Which version is used to persist the object" },
        { "left": "`deprecationWarning`", "right": "Warning text shown to clients using a deprecated version" }
      ],
      "explanation": "A CRD can serve multiple API versions, but exactly one version is the storage version. A deprecation warning helps clients migrate from an older served version."
    },
    {
      "type": "command",
      "difficulty": "Easy",
      "category": "API discovery",
      "source": "23-api-groups-discovery/README.md",
      "assessmentArea": "repo-recall",
      "prompt": "List Kubernetes API resources with their groups, scopes and supported verbs.",
      "placeholder": "kubectl api-resources ...",
      "acceptedAnswers": [
        "kubectl api-resources -o wide",
        "kubectl api-resources --output=wide"
      ],
      "canonicalAnswer": "kubectl api-resources -o wide",
      "explanation": "`kubectl api-resources -o wide` shows resource names, API versions, scope, kind and supported verbs."
    }
  ]
});
