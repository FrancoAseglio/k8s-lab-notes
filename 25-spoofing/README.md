# Session 25: Spoofing - proving identity with mTLS and ServiceAccount tokens 

**Work from this directory:** `cd 25-spoofing`

**Goal:** see *spoofing* for what it is (pretending to be someone else to gain extra privilege) and the
cryptographic defences against it. Build a two-way (mutual) TLS handshake by hand with your own
certificate authority, prove that a certificate's CONTENT, not its file name or label, is what a server
trusts, and work through the three settings that control a pod's own identity token.

**Starting state:** kind cluster `lab-a` (3 nodes), kubectl context `kind-lab-a`
with default namespace `lab`, and nothing of your own in it.
**Ending state:** everything from this session deleted, including the key material on your machine.

**STRIDE, briefly.** This lab's four sessions walk the six STRIDE threat categories: **S**poofing (this
session), **T**ampering and **R**epudiation (Session 26), **I**nformation disclosure and **D**enial of
service (Session 27), **E**levation of privilege (Session 28). Each is a *category of attacker goal*, not a
specific attack, which is why the model keeps working as new attacks appear. **Spoofing is specifically
about identity**: an attacker pretends to be a trusted user, pod or cluster component to gain privileges
they don't have.

Read the top of `mtls-server.yml` and `pods-tokens.yml` before you start.

---

## Golden rule

Before any command that changes something, know **which cluster and which
namespace** you are on:

    kubectl config current-context
    kubectl config get-contexts           # NAMESPACE column; empty = default

Applying to the wrong cluster, or looking in the wrong namespace, are the two
most common real-world mistakes.

> **Run this lab on the kind cluster named in the session, never on `docker-desktop` or a real
> cluster.** Several steps *play the attacker* (forging certificates, reading secrets from a node).
> Only ever do that on a throwaway lab cluster that you own.

## Prerequisites

    docker version
    kind version
    kubectl version --client
    openssl version
    curl --version

Docker must be running. No cloud and no extra tools are needed.

---

## Starting checks

    kubectl config current-context        # kind-lab-a
    kubectl get nodes                     # 3 nodes, all Ready
    kubectl config get-contexts           # NAMESPACE lab on kind-lab-a
    kubectl get pods,secrets              # No resources found

All match: go straight to Step 91.

### Bootstrap (if anything above is missing)

No `lab-a` cluster yet (check with `kind get clusters`):

    kind create cluster --name lab-a --config cluster.yml
    kubectl apply -f namespace.yml
    kubectl config set-context --current --namespace=lab

Cluster exists but the namespace default is wrong or missing:

    kubectl config use-context kind-lab-a
    kubectl apply -f namespace.yml
    kubectl config set-context --current --namespace=lab

Leftovers in `lab` from other sessions or experiments:

    kubectl delete ns lab
    kubectl apply -f namespace.yml

Completely broken cluster: `kind delete cluster --name lab-a`, then the first block above.

---

## Step 91: Two private certificate authorities, and what "trust" means

**Do**

    mkdir -p pki/app-ca pki/evil-ca
    openssl genrsa -out pki/app-ca/ca.key 2048
    openssl req -x509 -new -key pki/app-ca/ca.key -subj "/CN=app-internal-ca" -days 3650 -out pki/app-ca/ca.crt
    openssl genrsa -out pki/evil-ca/ca.key 2048
    openssl req -x509 -new -key pki/evil-ca/ca.key -subj "/CN=also-calls-itself-internal-ca" -days 3650 -out pki/evil-ca/ca.crt
    openssl x509 -in pki/app-ca/ca.crt -noout -subject -issuer
    openssl x509 -in pki/evil-ca/ca.crt -noout -subject -issuer
    diff pki/app-ca/ca.crt pki/evil-ca/ca.crt || echo "they are different files, with different keys"

**Expect**

- Two independent CAs: self-signed (**`subject` equals `issuer`**), each with its own private key. Nothing
  connects them.
- `diff` shows the files differ: this matters, because in the next steps you will **choose which one the
  server trusts**, and that single choice is the whole trust decision.

**Why**

A certificate authority is nothing but a key pair plus a promise: "I will only sign certificates for identities
I have verified." Anyone can create one in seconds, as you just did, including an attacker. **Trust is a
decision a verifier makes**, not a property of the certificate itself: a server trusts certificates signed by
*whichever* CA certificates it was configured with. Mixing this up, trusting a CA you didn't mean to, is how
spoofing defeats mTLS in practice.

---

## Step 92: Issue certificates from each CA, for the SAME claimed name

**Do**

    openssl genrsa -out pki/server.key 2048
    openssl req -new -key pki/server.key -subj "/CN=secure-web.lab.svc.cluster.local" -out pki/server.csr
    openssl x509 -req -in pki/server.csr -CA pki/app-ca/ca.crt -CAkey pki/app-ca/ca.key -CAcreateserial -days 365 -out pki/server.crt
    openssl genrsa -out pki/client-good.key 2048
    openssl req -new -key pki/client-good.key -subj "/CN=billing-service" -out pki/client-good.csr
    openssl x509 -req -in pki/client-good.csr -CA pki/app-ca/ca.crt -CAkey pki/app-ca/ca.key -CAcreateserial -days 365 -out pki/client-good.crt
    openssl genrsa -out pki/client-evil.key 2048
    openssl req -new -key pki/client-evil.key -subj "/CN=billing-service" -out pki/client-evil.csr
    openssl x509 -req -in pki/client-evil.csr -CA pki/evil-ca/ca.crt -CAkey pki/evil-ca/ca.key -CAcreateserial -days 365 -out pki/client-evil.crt
    openssl x509 -in pki/client-good.crt -noout -subject -issuer
    openssl x509 -in pki/client-evil.crt -noout -subject -issuer
    openssl verify -CAfile pki/app-ca/ca.crt pki/client-good.crt
    openssl verify -CAfile pki/app-ca/ca.crt pki/client-evil.crt

**Expect**

- Both client certificates have the **identical subject** `CN=billing-service`: the **claimed name is not
  the proof**. One is signed by the real application CA, one by the impostor CA.
- `openssl verify` against the application CA: **OK** for `client-good.crt`; **fails** for `client-evil.crt`
  (something like *unable to get local issuer certificate*). That one line is the entire spoofing defence:
  the name means nothing on its own; only the **signature chain** does.

**Why**

This is exactly the book's worry: a certificate's trustworthiness is only as good as the CA that issued it, and
whoever controls a CA can mint a certificate claiming to be anyone. An attacker who can make the server trust
*their* CA can impersonate anything, no matter what the certificate's subject says.

---

## Step 93: mTLS in the cluster: identity by cryptography, not by name

**Do**

    kubectl create secret tls server-tls -n lab --cert=pki/server.crt --key=pki/server.key
    kubectl create secret generic client-good -n lab --from-file=tls.crt=pki/client-good.crt --from-file=tls.key=pki/client-good.key --from-file=ca.crt=pki/app-ca/ca.crt
    kubectl create secret generic client-evil -n lab --from-file=tls.crt=pki/client-evil.crt --from-file=tls.key=pki/client-evil.key --from-file=ca.crt=pki/app-ca/ca.crt
    kubectl apply -f mtls-server.yml
    kubectl wait --for=condition=Ready pod/secure-web --timeout=90s
    kubectl apply -f mtls-clients.yml
    kubectl wait --for=condition=Ready pod/client --timeout=90s
    kubectl exec client -- curl -sk https://secure-web.lab:8443/
    kubectl exec client -- curl -sk --cacert /good/ca.crt --cert /good/tls.crt --key /good/tls.key https://secure-web.lab:8443/
    kubectl exec client -- curl -sk --cacert /evil/ca.crt --cert /evil/tls.crt --key /evil/tls.key https://secure-web.lab:8443/

**Expect**

- With no client certificate: **refused**, usually an empty reply or a TLS handshake error (nginx's
  `ssl_verify_client on` closes the connection before it reaches your `location` block).
- With **`client-good`**'s certificate and key: the server answers **`hello CN=billing-service`**: the
  genuine identity, accepted.
- With **`client-evil`**'s certificate and key, same claimed name `CN=billing-service`, signed by the wrong
  CA: **refused** again. nginx checked the certificate against `ssl_client_certificate` (the application CA)
  and the impostor's signature doesn't chain to it.

**Why**

This is mTLS end to end: both sides present a certificate, both are checked against a **CA the verifier
decided to trust**, and only a valid chain gets through. It is exactly how Kubernetes secures its own control
plane (the chapter's subject): the kubelet, the API server, the scheduler and the controller manager all
authenticate each other with certificates issued by the cluster's own CA, for the same reason you just proved
here, a name alone is worthless; the signature is what counts. It is also why the book stresses **keep the CA
secure**: whoever holds a CA's private key can mint a trusted identity for anything.

---

## Step 94: The identity every pod already has: the ServiceAccount token

**Do**

    kubectl apply -f pods-tokens.yml
    kubectl wait --for=condition=Ready pod/default-sa pod/no-token pod/vault-token --timeout=90s
    kubectl exec default-sa -- ls /var/run/secrets/kubernetes.io/serviceaccount
    kubectl exec default-sa -- cat /var/run/secrets/kubernetes.io/serviceaccount/token | cut -d. -f2 | base64 -d 2>/dev/null | head -c 300; echo
    kubectl exec no-token -- ls /var/run/secrets/kubernetes.io/serviceaccount
    kubectl exec vault-token -- ls /var/run/secrets/kubernetes.io/serviceaccount
    kubectl exec vault-token -- cat /tokens/vault-token | cut -d. -f2 | base64 -d 2>/dev/null | head -c 300; echo
    TOK=$(kubectl exec default-sa -- cat /var/run/secrets/kubernetes.io/serviceaccount/token)
    kubectl exec default-sa -- sh -c "curl -sk -o /dev/null -w '%{http_code}\n' -H \"Authorization: Bearer $TOK\" https://kubernetes.default.svc/api/v1/namespaces/lab/pods"
    VTOK=$(kubectl exec vault-token -- cat /tokens/vault-token)
    kubectl exec vault-token -- sh -c "curl -sk -o /dev/null -w '%{http_code}\n' -H \"Authorization: Bearer $VTOK\" https://kubernetes.default.svc/api/v1/namespaces/lab/pods"

**Expect**

- `default-sa` has the usual three files: `ca.crt`, `namespace`, `token`. The decoded token is a JWT with
  `"sub":"system:serviceaccount:lab:default-sa"` and an `"aud"` listing the API server: **this token is
  accepted by the cluster**, whether or not the pod ever calls it.
- `no-token`: that directory **doesn't exist**. An attacker with a shell in this pod has nothing to spoof.
- `vault-token`: no default directory either, but `/tokens/vault-token` exists. Its decoded payload shows
  **`"aud":["vault"]`**, not the API server.
- Calling the API server with the **default token** returns **403** (Forbidden: no RBAC rules; it *is*
  accepted as an identity, just with no permissions, as in lab 8) — the token *works as an identity*. Calling
  it with the **vault-scoped token** fails differently: the API server rejects it for the **wrong audience**
  before authorization is even considered.

**Why**

Every pod is handed a credential whether it asked for one or not, and that credential is exactly what an
attacker who compromises the pod inherits. Minimising what it can be used for is the practical spoofing defence
at this layer: `automountServiceAccountToken: false` for pods with no business calling the API (**most
pods**, says the book); for the pods that *do* need an identity for something external, a **projected token**
scoped with `audience` (so the API server itself won't accept it) and a short `expirationSeconds` shrinks the
blast radius if it leaks.

---

## Cleanup for this session

    kubectl delete pod secure-web client default-sa no-token vault-token --ignore-not-found
    kubectl delete secret server-tls client-good client-evil --ignore-not-found
    kubectl delete -f mtls-server.yml --ignore-not-found
    rm -rf pki
    kubectl get pods,secrets

The `pki/` folder holds **private keys**, including a CA key: delete it, and never commit such files.

---

## End of Session 25: checkpoint

    kubectl get pods,secrets              # No resources found
    ls pki 2>/dev/null || echo "key material removed"

---

## Troubleshooting

| Symptom | Check |
|---|---|
| `curl` to `secure-web.lab:8443` hangs | Is `secure-web` Running? `kubectl get pods -o wide`, `kubectl logs secure-web` |
| Good client is also refused | Check the Secret names match what `mtls-clients.yml` mounts, and that `client-good.crt` really was signed by `pki/app-ca` (Step 92's `openssl verify`) |
| `openssl verify` says `OK` for BOTH certificates | You created only one CA, or reused a CA file by mistake: redo Step 91 |
| Decoded JWT looks like garbage | JWTs are base64url; `base64 -d` can warn about padding, that's fine, the text after it is still readable JSON |
| `vault-token` curl returns 401 | Expected: wrong audience for the API server; that is the point of the test |
| `no such file` when applying | Wrong directory: `cd` into this session's directory |

## Handy flags

    kubectl auth can-i <verb> <resource> --as <user> -n <ns>     what a subject may do
    kubectl exec <pod> -- <command>      run a command in a pod
    kubectl describe pod <name>          events: why a pod can't start
    docker exec <node> <command>         run a command ON a kind node (a Docker container)

## Done when you can, without looking

- [ ] define spoofing, and explain why it's about identity specifically
- [ ] explain that a certificate's trustworthiness depends on the CA, not the subject name
- [ ] build a private CA and issue certificates from it with openssl
- [ ] explain mTLS: both sides present a certificate, both are checked against a trusted CA
- [ ] say why keeping a CA's private key secure is the single most important control
- [ ] explain when to disable the ServiceAccount token, and when to scope one with `audience` and `expirationSeconds`

## Stretch ideas

- Create a THIRD client certificate, still `CN=billing-service`, signed by the real `app-ca` but **expired** (`-days -1`), and see nginx refuse it too.
- Add `ssl_client_certificate` validation against a certificate **revocation** list (CRLs are what real mTLS deployments must also handle, since a leaked key can't just be "un-trusted" otherwise).
- Look at `kubectl get csr` and lab 8's certificate workflow again, now thinking about CA trust rather than RBAC.
- Read about **SPIFFE/SPIRE**, a toolkit purpose-built for issuing and rotating workload identities like these automatically.
