#!/bin/sh
# =============================================================================
# controller.sh  -  a miniature controller (used in lab step 90)
# =============================================================================
# Used with:   sh controller.sh lab        (leave it running in its own terminal)
#
# A CRD defines a resource; a CONTROLLER makes it do something. Every real controller is a
# loop of the same shape:
#     observe  the desired state (spec) and the actual state (status) through the API
#     compare  and decide what is missing
#     act      and write the observed result back to the API
#
# This one is deliberately tiny and polls every 3 seconds (real controllers WATCH the API
# instead, so they react at once): for every Book without a status.phase, it writes
# `Published` into the object's /status endpoint. That is the whole job of a controller:
# spec in, status out.
# =============================================================================
ns="${1:-lab}"
echo "controller started: reconciling Books in namespace '$ns' (Ctrl+C to stop)"
while true; do
  if ! books=$(kubectl get books -n "$ns" -o name); then
    echo "failed to list Books in namespace '$ns'; retrying" >&2
    sleep 3
    continue
  fi
  for name in $books; do
    phase=$(kubectl get "$name" -n "$ns" -o jsonpath='{.status.phase}')
    if [ -z "$phase" ]; then
      if kubectl patch "$name" -n "$ns" --subresource=status --type=merge \
        -p '{"status":{"phase":"Published"}}' >/dev/null; then
        echo "reconciled $name: phase=Published"
      else
        echo "failed to update status for $name" >&2
      fi
    fi
  done
  sleep 3
done
