# infra/bootstrap

A one-off OpenTofu root that prepares the subscription and the GitHub repository. The maintainer runs it locally, once, then again only to change what it manages. CI never runs it. Adapted from hu-transit-mcp-remote's (MIT-0), itself adapted from Weesite's (Apache-2.0); the identities and environments follow [ADR 0001](../../docs/adr/0001-static-web-app-and-deploys.md).

## What it creates

| Area | Resources |
| --- | --- |
| State | `rg-sixes-tfstate` with a storage account (`stsixesstate<suffix>`: LRS, blob versioning, 30-day soft delete, shared keys off, Entra ID only) and one container per state: `bootstrap`, `prod` |
| Encryption | Key Vault `kv-sixes-tf-<suffix>` (RBAC, purge protection, 90-day soft delete) with one RSA key per state, used by OpenTofu's `azure_vault` key provider |
| App resource group | `rg-sixes-prod`, with a monthly budget (alerts at 80% spent and 100% forecast). `infra/app` puts the Static Web App there |
| Identities | User-assigned managed identities with GitHub federated credentials (no client secrets), in the state resource group: `id-sixes-plan`, `id-sixes-apply-prod` and `id-sixes-deploy-prod` |
| Resource providers | Registers what the bootstrap and `infra/app` use (azurerm 5.x registers nothing by default), `Microsoft.Web` included |
| GitHub | Environments `plan`, `infra-prod`, `prod` and `preview` (below); their secrets, repository secrets and variables, and Dependabot secrets |

The storage account, containers, Key Vault and keys have `prevent_destroy`: losing them loses the states or the means to decrypt them.

## Identities and roles

| Identity | Trusted subject | Roles |
| --- | --- | --- |
| `id-sixes-plan` | `environment:plan` (pull request plans, after approval), `ref:refs/heads/<default branch>` (the plan before an apply, drift) | Reader on `rg-sixes-prod`; Storage Blob Data Reader on the `prod` container; Key Vault Crypto User on the `prod` key |
| `id-sixes-apply-prod` | `environment:infra-prod` | Contributor on `rg-sixes-prod`; a custom role on the subscription with only `Microsoft.Web/locations/*/read`, so the providers can wait for Static Web Apps operations (F-0010; Azure doesn't let a role name the operation-status read itself, so a read-only wildcard covers it); Storage Blob Data Contributor on the `prod` container; Key Vault Crypto User on the `prod` key |
| `id-sixes-deploy-prod` | `environment:prod`, `environment:preview` | A custom role on `rg-sixes-prod` with `Microsoft.Web/staticSites/read`, `listSecrets`, and `builds/read` and `builds/delete`: it reads the deployment token for the deploy step, and deletes a closed pull request's preview environment. No state access |
| the runner (you) | | Key Vault Crypto Officer on the state vault, Storage Blob Data Contributor on the `bootstrap` container |

- **No identity needs `listSecrets` to plan or apply.** `infra/app` holds the Static Web App through azapi, whose reads list no secrets (ADR 0001). So the plan identity is a plain Reader, and no state holds the deployment token.
- **The deploy identity can change almost nothing in Azure.** It fetches the token, which the third-party deploy action then uses, and deletes preview environments. The action never sees an Azure credential.
- Subjects use GitHub's immutable format, `repo:<owner>@<owner-id>/<repo>@<repo-id>:...`, so a renamed or re-created repository doesn't inherit the trust.
- The plan identity can't write the state, so plans run with `-lock=false`.
- No state holds a secret, so there's no audit log of state reads (Weesite has one).

## GitHub environments

| Environment | Branches | Reviewer | Used by |
| --- | --- | --- | --- |
| `plan` | any | yes | pull request plans of `infra/app` |
| `infra-prod` | default only | yes | `infra-apply` |
| `prod` | default only | no: the squash merge is the approval (ADR 0001, Q-0008) | the site's production deploy |
| `preview` | default only | no | pull request previews, deployed by the default branch's `workflow_run` workflow from the pull request's built files, and deleted once their pull request closes (ADR 0001). A branch's own workflows can't use it |

Admins can't bypass any of them: a bypass would also lift the branch policy, and let another branch's run sign in as that environment's identity.

## GitHub secrets and variables

| Name | Where | Value |
| --- | --- | --- |
| `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` | environment secrets: `infra-prod` | the apply identity |
| `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` | environment secrets: `prod`, `preview` | the deploy identity |
| `AZURE_PLAN_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` | repository and Dependabot secrets | the plan identity (plan jobs on the default branch have no environment) |
| `TF_STATE_STORAGE_ACCOUNT`, `TF_STATE_KEY_VAULT_URI` | repository and Dependabot secrets | where the `infra/app` state lives; its container and key are named `prod` |
| `TF_STATE_RESOURCE_GROUP` | repository variable | the state's resource group; the infra workflows skip their plans while it's unset |
| `APP_RESOURCE_GROUP` | repository variable | `rg-sixes-prod`, where the Static Web App lives |
| `SITE_HOSTNAME` | repository variable | the public hostname, for `infra/app`'s custom domain |

The Azure IDs and the state's names are secrets so that the public workflow logs mask them.

## Running it

1. Sign in: `az login` as an Owner of the subscription; `gh auth login` with admin rights on the repository (or a token in `GITHUB_TOKEN`).
2. Copy [bootstrap.auto.tfvars.example](bootstrap.auto.tfvars.example) to `bootstrap.auto.tfvars` (gitignored) and fill it in.
3. `just bootstrap-first-run`: writes a gitignored `first_run_override.tf` (local backend, no encryption), because the first run can't use the storage account and Key Vault it creates.
4. `just bootstrap-apply`: creates everything, with the state in `terraform.tfstate` on your disk. It waits two minutes for the new Key Vault roles to reach the data plane.
5. `just bootstrap-migrate`: moves the state into the `bootstrap` container, encrypted, and runs a plan, which should show no changes. Then delete `terraform.tfstate` and `terraform.tfstate.backup` here.

After that, `just bootstrap-plan` and `just bootstrap-apply` use the remote, encrypted state.

## Checks

`just lint-infra` (and the `infra-static` workflow) runs `tofu fmt`, `tofu validate`, TFLint and Checkov on every root. OpenTofu runs at 1.13.11 in CI, the version whose checksum `setup-infra-tools` pins; the provider versions are in `.terraform.lock.hcl`.
