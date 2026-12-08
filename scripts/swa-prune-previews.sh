#!/usr/bin/env bash
# Delete the preview environments of pull requests that are no longer open.
# Usage: scripts/swa-prune-previews.sh <resource-group> <static-web-app> <owner/repo>
#
# Runs in the preview workflow after `azure/login` as the deploy identity (ADR 0001), with
# GH_TOKEN set to a token that can read pull requests. Previews are named environments `pr<n>`
# (preview.yml); any other environment, production included, is left alone. A pull request
# that can't be looked up is left alone too, with a warning.
#
# The delete goes straight to the REST API and doesn't wait: `az staticwebapp environment delete`
# polls the operation through Microsoft.Web/locations/staticSitesOperationStatuses/read, a
# subscription-level read the deploy identity doesn't have (its role covers rg-sixes-prod only).
# An environment still being deleted may be listed again on the next run; a refused delete is a
# warning, not a failure.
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

# The API version infra/app manages the app with.
api_version=2025-03-01
site_id=$(az staticwebapp show --resource-group "$group" --name "$app" --query id --output tsv --only-show-errors)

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
  if az rest --method delete --only-show-errors --output none \
    --url "https://management.azure.com$site_id/builds/$environment?api-version=$api_version"; then
    echo "$environment: pull request #$number is $state; deleting."
  else
    echo "::warning::Azure refused to delete $environment (pull request #$number is $state); the next run tries again."
  fi
done
