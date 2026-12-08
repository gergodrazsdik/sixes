#!/usr/bin/env bash
# Print a Static Web App's deployment token as the step output `token`, masked in the log.
# Usage: scripts/swa-token.sh <resource-group> <static-web-app>
#
# Runs after `azure/login` as the deploy identity, which can read the token and nothing else
# (ADR 0001). The token is never stored: each deploy fetches it, so a reset needs no change.
set -euo pipefail

if [ "$#" -ne 2 ]; then
  echo "usage: $0 <resource-group> <static-web-app>" >&2
  exit 2
fi

token=$(az staticwebapp secrets list --resource-group "$1" --name "$2" \
  --query properties.apiKey --output tsv --only-show-errors)
if [ -z "$token" ]; then
  echo "swa-token: no deployment token for $2 in $1 (does infra-apply's app exist?)" >&2
  exit 1
fi
echo "::add-mask::$token"
echo "token=$token" >>"${GITHUB_OUTPUT:?not running in GitHub Actions}"
