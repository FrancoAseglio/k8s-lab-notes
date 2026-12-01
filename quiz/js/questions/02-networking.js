window.Quiz.questionData.push({
  "id": "networking",
  "title": "Services, DNS and Ingress",
  "short": "Networking",
  "description": "Stable service addresses, DNS discovery and incoming traffic.",
  "questions": [
    {
      "type": "mcq",
      "difficulty": "Easy",
      "category": "Services",
      "source": "06-services-clusterip/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "What does a ClusterIP Service primarily provide?",
      "options": [
        "A stable virtual IP and DNS name for selected Pods inside the cluster",
        "A public IP address automatically routed from the internet",
        "A persistent disk for each selected Pod",
        "A Kubernetes user identity"
      ],
      "correct": 0,
      "explanation": "A ClusterIP Service provides a stable in-cluster endpoint and forwards traffic to ready endpoints selected by its labels."
    },
    {
      "type": "match",
      "difficulty": "Intermediate",
      "category": "Service types",
      "source": "07-services-nodeport-lb/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each Service type with its typical exposure:",
      "pairs": [
        { "left": "ClusterIP", "right": "Internal virtual IP reachable within the cluster" },
        { "left": "NodePort", "right": "A port opened on each node" },
        { "left": "LoadBalancer", "right": "Requests an external load balancer implementation" }
      ],
      "explanation": "ClusterIP is internal by default; NodePort exposes a node port; LoadBalancer depends on an environment or controller that can provision that type of endpoint."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "DNS",
      "source": "08-discovery-dns/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A headless Service can provide DNS records that resolve to individual Pod IP addresses instead of one ClusterIP.",
      "correct": true,
      "explanation": "A headless Service has `clusterIP: None`. DNS can return the addresses of its backing Pods, which is useful when clients need individual endpoints."
    },
    {
      "type": "command",
      "difficulty": "Intermediate",
      "category": "DNS",
      "source": "09-discovery-namespaces-debug/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "From another namespace, query a Service named `whoami-svc` in namespace `lab` using its fully qualified service DNS name.",
      "placeholder": "whoami-svc.lab.svc...",
      "acceptedAnswers": [
        "whoami-svc.lab.svc.cluster.local",
        "curl whoami-svc.lab.svc.cluster.local",
        "curl http://whoami-svc.lab.svc.cluster.local"
      ],
      "canonicalAnswer": "whoami-svc.lab.svc.cluster.local",
      "explanation": "A Service FQDN follows `<service>.<namespace>.svc.cluster.local`. From a different namespace, including the namespace avoids relying on the caller's search path."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Ingress",
      "source": "04-ingress-setup/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "What is the role of an Ingress controller such as Traefik?",
      "options": [
        "It watches Ingress resources and implements their traffic-routing rules",
        "It assigns a PVC to every Pod",
        "It authenticates kubectl users",
        "It replaces the Kubernetes API server"
      ],
      "correct": 0,
      "explanation": "An Ingress object describes HTTP routing rules; a controller watches those objects and configures the actual proxy that handles requests."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "Troubleshooting",
      "source": "09-discovery-namespaces-debug/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A Service name resolves to an IP, but requests fail. Which check best distinguishes a DNS problem from a Service endpoint problem?",
      "options": [
        "Try the ClusterIP directly and inspect the Service endpoints",
        "Delete the namespace immediately",
        "Change the current kubectl context",
        "Recreate the kubeconfig user"
      ],
      "correct": 0,
      "explanation": "If the name resolves, DNS is working for that lookup. Check the Service's selectors and endpoints, then test the ClusterIP to narrow down the failing layer."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Services",
      "source": "06-services-clusterip/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A ClusterIP Service is normally reachable directly from a process running on your laptop without port forwarding.",
      "correct": false,
      "explanation": "A ClusterIP is an in-cluster virtual address. Use a client Pod, port-forwarding, or another exposure method to reach the application from outside."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "Ingress",
      "source": "05-ingress-routing/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "For host-based Ingress routing, what information in the HTTP request is matched against the host rule?",
      "options": [
        "The request's Host header",
        "The Pod's ServiceAccount name",
        "The container image digest",
        "The node's kubelet version"
      ],
      "correct": 0,
      "explanation": "Host-based rules route requests according to the host name sent by the client, typically in the HTTP Host header."
    },
    {
      "type": "match",
      "difficulty": "Intermediate",
      "category": "DNS troubleshooting",
      "source": "09-discovery-namespaces-debug/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Match each curl symptom with the likely networking layer to investigate:",
      "pairs": [
        { "left": "Exit code 6", "right": "Name resolution failed" },
        { "left": "Connection refused", "right": "The address was reached but no listener accepted the connection" },
        { "left": "Request times out", "right": "The request did not receive a response before the deadline" }
      ],
      "explanation": "Different failure modes point to different layers. Check DNS first, then whether the Service has endpoints and whether the backend accepts traffic."
    },
    {
      "type": "mcq",
      "difficulty": "Advanced",
      "category": "NodePort",
      "source": "07-services-nodeport-lb/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "What can `externalTrafficPolicy: Local` change for a NodePort Service?",
      "options": [
        "It limits external traffic on a node to endpoints local to that node, which can preserve the client source IP",
        "It changes the Service to a headless Service",
        "It forces every Pod to use host networking",
        "It creates a DNS record in the public internet"
      ],
      "correct": 0,
      "explanation": "With `Local`, nodes route external traffic only to local endpoints, preserving the source IP in supported setups but potentially causing traffic to fail on nodes without a local endpoint."
    },
    {
      "type": "command",
      "difficulty": "Easy",
      "category": "Inspection",
      "source": "06-services-clusterip/README.md",
      "assessmentArea": "repo-recall",
      "prompt": "List the Service endpoints for `whoami-svc` in the current namespace.",
      "placeholder": "kubectl get endpoints ...",
      "acceptedAnswers": [
        "kubectl get endpoints whoami-svc",
        "kubectl get endpoint whoami-svc",
        "kubectl get ep whoami-svc"
      ],
      "canonicalAnswer": "kubectl get endpoints whoami-svc",
      "explanation": "Endpoints show the backend addresses selected for the Service. If none are ready, check the Service selector and Pod readiness."
    },
    {
      "type": "tf",
      "difficulty": "Intermediate",
      "category": "Ingress",
      "source": "04-ingress-setup/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "Creating an Ingress object alone guarantees traffic routing even when no Ingress controller is installed.",
      "correct": false,
      "explanation": "Ingress objects describe rules. A controller such as Traefik must watch and implement those rules for traffic to be routed."
    },
    {
      "type": "mcq",
      "difficulty": "Intermediate",
      "category": "LoadBalancer",
      "source": "07-services-nodeport-lb/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "A LoadBalancer Service stays pending in a local cluster without a load-balancer implementation. What is the likely reason?",
      "options": [
        "The cluster has no controller or infrastructure to provision an external load balancer",
        "LoadBalancer Services cannot select Pods",
        "The namespace is missing a kubeconfig context",
        "The Service needs a PVC before it can start"
      ],
      "correct": 0,
      "explanation": "Kubernetes requests a load balancer through the environment or an installed controller; a local kind cluster does not automatically provide cloud load-balancer infrastructure."
    },
    {
      "type": "command",
      "difficulty": "Intermediate",
      "category": "Inspection",
      "source": "06-services-clusterip/README.md",
      "assessmentArea": "fundamentals",
      "prompt": "List Services in namespace `lab`.",
      "placeholder": "kubectl get svc ...",
      "acceptedAnswers": [
        "kubectl get services -n lab",
        "kubectl get service -n lab",
        "kubectl get svc -n lab",
        "kubectl get svc --namespace=lab"
      ],
      "canonicalAnswer": "kubectl get services -n lab",
      "explanation": "`kubectl get svc -n lab` lists Services in the `lab` namespace. The `svc` resource name is the common short form."
    }
  ]
});
