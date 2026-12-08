#!/usr/bin/env bash
# Delete the preview environments of pull requests that are no longer open.
# Usage: scripts/swa-prune-previews.sh <resource-group> <static-web-app> <owner/repo>
#
# Runs in the preview workflow after `azure/login` as the deploy identity (ADR 0001), with
# GH_TOKEN set to a token that can read pull requests. Previews are named environments `pr<n>`
# (preview.yml); any other environment, production included, is left alone. A pull request
# that can't be looked up is left alone too, with a warning.
set -euo pipefail

if [ "$#" -ne 3 ]; then
  echo "usage: $0 <resource-group> <static-web-app> <owner/repo>" >&2
  exit 2
fi
group=$1
app=$2
repo=$3

# Each environment's name and build ID, one per line; previews carry pr<n> in either.
environments=$(az staticwebapp environment list --resource-group "$group" --name "$app" \
  --query '[].[name, buildId]' --output tsv --only-show-errors | tr '\t' '\n' |
  { grep -E '^pr[0-9]+$' || [ $? -eq 1 ]; } | sort -u)

if [ -z "$environments" ]; then
  echo "No preview environments."
  exit 0
fi

for environment in $environments; do
  number=${environment#pr}
  if ! state=$(gh api "repos/$repo/pulls/$number" --jq .state 2>/dev/null); then
    echo "::warning::Couldn't look up pull request #$number; left $environment alone."
    continue
  fi
  if [ "$state" = open ]; then
    echo "$environment: pull request #$number is open; kept."
    continue
  fi
  az staticwebapp environment delete --resource-group "$group" --name "$app" \
    --environment-name "$environment" --yes --only-show-errors --output none
  echo "$environment: pull request #$number is $state; deleted."
done
