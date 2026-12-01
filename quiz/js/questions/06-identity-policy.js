window.Quiz.questionData.push({
  "id": "identity-policy",
  "title": "Identity, access and admission",
  "short": "Identity & Policy",
  "description": "Authentication, RBAC, ServiceAccounts and admission control.",
  "questions": [
    {
      "type": "match",
      "difficulty": "Intermediate",
      "category": "API request checks",
      "source": "19-authentication/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each API response code with the kind of check that failed:",
      "pairs": [
        { "left": "401 Unauthorized", "right": "Authentication: the presented credential is not valid" },
        { "left": "403 Forbidden", "right": "Authorization: identity is known but the action is not allowed" },
        { "left": "Admission rejection", "right": "A policy refused or changed a write request" }
      ],
      "explanation": "Authentication establishes who is making a request; authorization evaluates permissions; admission controllers can then validate or mutate writes."
    },
    {
      "type": "mcq",
      "difficulty": "Easy",
      "category": "RBAC",
      "source": "20-authorization-rbac/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Which RBAC object grants a subject the permissions defined by a Role in one namespace?",
      "options": [
        "RoleBinding",
        "StorageClass",
        "IngressClass",
        "PersistentVolumeClaim"
      ],
      "correct": 0,
      "explanation": "A Role defines namespaced permissions. A RoleBinding grants those permissions to a user, group or ServiceAccount within its namespace."
    },
    {
      "type": "command",
      "difficulty": "Intermediate",
      "category": "RBAC",
      "source": "20-authorization-rbac/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Check whether the current identity can list Pods in namespace `lab`. Write the kubectl authorization check.",
      "placeholder": "kubectl auth can-i ...",
      "acceptedAnswers": [
        "kubectl auth can-i list pods -n lab",
        "kubectl auth can-i list pods --namespace=lab"
      ],
      "canonicalAnswer": "kubectl auth can-i list pods -n lab",
      "explanation": "`kubectl auth can-i` asks the authorization layer whether the current identity may perform a verb on a resource in the selected scope."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "ServiceAccounts",
      "source": "19-authentication/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A ServiceAccount token makes a Pod authorized to read every resource in its namespace by default.",
      "correct": false,
      "explanation": "A ServiceAccount token provides an identity, not broad permissions. RBAC must grant the required access, and workloads that do not call the API can disable token automounting."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "Admission control",
      "source": "21-admission-control/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Which statement about admission control is correct?",
      "options": [
        "It applies to write requests and can reject them even when the caller has RBAC permission",
        "It runs only for unauthenticated requests",
        "It replaces API schema validation",
        "It applies only to requests made by Pods"
      ],
      "correct": 0,
      "explanation": "Admission applies to create, update and delete requests. It follows authentication and authorization, and policies can still reject a write from an authorized user."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "Policy",
      "source": "21-admission-control/README.md",
      "assessmentArea": "artifact-application",
      "prompt": "What minimum Kubernetes server version does the lab require for its MutatingAdmissionPolicy exercise?",
      "options": [
        "1.36",
        "1.24",
        "1.29",
        "1.33"
      ],
      "correct": 0,
      "explanation": "The session's README calls out that step 77 requires a Kubernetes server version 1.36 or later; the provided kind cluster uses 1.37."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Kubernetes identities",
      "source": "19-authentication/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Kubernetes maintains a built-in namespaced `User` resource for every certificate identity.",
      "correct": false,
      "explanation": "Kubernetes does not have a general user database or User resource. The API server derives the username and groups from the credential used to authenticate the request."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "RBAC",
      "source": "20-authorization-rbac/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "What is the effect of binding a ClusterRole with a RoleBinding in one namespace?",
      "options": [
        "The referenced ClusterRole's permissions are granted only within that namespace",
        "The RoleBinding grants those permissions in every cluster namespace",
        "The ClusterRole becomes a ServiceAccount",
        "The RoleBinding changes the cluster's authentication mechanism"
      ],
      "correct": 0,
      "explanation": "A RoleBinding can reference a ClusterRole, but the binding's scope remains its namespace. A ClusterRoleBinding grants cluster-wide scope."
    },
    {
      "type": "command",
      "difficulty": "Intermediate",
      "category": "Authentication",
      "source": "19-authentication/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Ask the API server which identity it sees for the current kubectl credentials.",
      "placeholder": "kubectl auth ...",
      "acceptedAnswers": [
        "kubectl auth whoami"
      ],
      "canonicalAnswer": "kubectl auth whoami",
      "explanation": "`kubectl auth whoami` reports the username and groups the API server associates with the current credentials."
    },
    {
      "type": "match",
      "difficulty": "Intermediate",
      "category": "Admission control",
      "source": "21-admission-control/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each admission stage with what it can do:",
      "pairs": [
        { "left": "Mutating admission", "right": "Change an incoming object before validation" },
        { "left": "Schema validation", "right": "Check the object's structure and field values" },
        { "left": "Validating admission", "right": "Accept or reject the final object" }
      ],
      "explanation": "Mutating admission runs before schema validation; validating admission sees the resulting object and may accept or reject the write."
    },
    {
      "type": "tf",
      "difficulty": "Advanced",
      "category": "Admission control",
      "source": "21-admission-control/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "An admission policy can reject a write request from a cluster administrator even if RBAC authorizes that user.",
      "correct": true,
      "explanation": "Admission policies apply to writes after authorization and can reject a request regardless of the caller's RBAC permissions."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "ServiceAccounts",
      "source": "19-authentication/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A Pod never calls the Kubernetes API. Which setting reduces the risk of exposing an unnecessary ServiceAccount token?",
      "options": [
        "Set `automountServiceAccountToken: false`",
        "Set `hostNetwork: true`",
        "Use a LoadBalancer Service",
        "Add a ClusterRoleBinding for `cluster-admin`"
      ],
      "correct": 0,
      "explanation": "Pods that do not need to call the API should not receive an automatically mounted ServiceAccount token."
    },
    {
      "type": "command",
      "difficulty": "Intermediate",
      "category": "RBAC",
      "source": "20-authorization-rbac/README.md",
      "assessmentArea": "repo-recall",
      "prompt": "Check whether user `alice` can get Pods in namespace `lab`.",
      "placeholder": "kubectl auth can-i ...",
      "acceptedAnswers": [
        "kubectl auth can-i get pods --as=alice -n lab",
        "kubectl auth can-i get pods --as alice -n lab",
        "kubectl auth can-i get pods --as=alice --namespace=lab"
      ],
      "canonicalAnswer": "kubectl auth can-i get pods --as=alice -n lab",
      "explanation": "`--as` asks the authorization check to evaluate a specified user. The current credential must be permitted to impersonate that user."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "RBAC",
      "source": "20-authorization-rbac/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Which pair of RBAC resources is typically used to grant a ServiceAccount permission to read Pods only in namespace `lab`?",
      "options": [
        "A Role and a RoleBinding in namespace `lab`",
        "A StorageClass and a PersistentVolume",
        "An Ingress and an IngressClass",
        "A ClusterRoleBinding and a Namespace"
      ],
      "correct": 0,
      "explanation": "A namespaced Role defines the allowed API actions, and a RoleBinding in that namespace grants them to the ServiceAccount."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Policy scope",
      "source": "21-admission-control/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Admission controllers evaluate ordinary read requests such as `kubectl get pods`.",
      "correct": false,
      "explanation": "Admission control applies to write operations such as create, update and delete, not reads."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Certificates",
      "source": "19-authentication/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "In the lab's client certificate, what do the certificate Common Name (CN) and Organization (O) represent?",
      "options": [
        "CN is the username; O values become group memberships",
        "CN is the namespace; O is the Pod name",
        "CN is the API resource; O is its verb",
        "CN is the cluster IP; O is the Service port"
      ],
      "correct": 0,
      "explanation": "For the certificate authentication demonstrated in the lab, the Common Name identifies the username and Organization fields identify groups."
    }
  ]
});
