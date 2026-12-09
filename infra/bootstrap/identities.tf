# GitHub Actions identities: user-assigned managed identities trusted through federated
# credentials, so no client secret exists anywhere. They live in the state resource group, out of
# reach of the apply identity's own Contributor scope. None has a Microsoft Graph permission.
# Adapted from hu-transit-mcp-remote (MIT-0).
#
# - plan: read-only, from the default branch (jobs without an environment: the plan before an
#   apply, the drift check) and from pull requests only in jobs of the `plan` environment, which
#   wait for a reviewer's approval. A branch's workflow without that approval can't sign in.
# - apply: applies infra/app (jobs with `environment: infra-prod`, default branch only, after a
#   reviewer's approval).
# - deploy: reads the Static Web App's deployment token for the deploy step (ADR 0001), and nothing
#   else. Jobs in `prod` (site deploys) and `preview` (pull request previews from the default
#   branch's workflow_run), both limited to the default branch.

locals {
  oidc_issuer   = "https://token.actions.githubusercontent.com"
  oidc_audience = ["api://AzureADTokenExchange"]

  plan_subjects = {
    environment-plan = "${local.github_subject}:environment:${local.plan_environment}"
    main             = "${local.github_subject}:ref:refs/heads/${data.github_repository.this.default_branch}"
  }

  deploy_subjects = {
    environment-prod    = "${local.github_subject}:environment:${local.deploy_environment}"
    environment-preview = "${local.github_subject}:environment:${local.preview_environment}"
  }
}

# Plan identity

resource "azurerm_user_assigned_identity" "plan" {
  name                = "id-${local.workload}-plan"
  resource_group_name = azurerm_resource_group.state.name
  location            = azurerm_resource_group.state.location
  tags                = local.shared_tags
}

resource "azurerm_federated_identity_credential" "plan" {
  for_each = local.plan_subjects

  name                      = "github-${each.key}"
  user_assigned_identity_id = azurerm_user_assigned_identity.plan.id
  issuer                    = local.oidc_issuer
  audience                  = local.oidc_audience
  subject                   = each.value
}

# Reader is enough: infra/app holds the Static Web App through azapi, whose reads list no secrets,
# and its custom domain, which has none (ADR 0001).
resource "azurerm_role_assignment" "plan_reader" {
  scope                = azurerm_resource_group.prod.id
  role_definition_name = "Reader"
  principal_id         = azurerm_user_assigned_identity.plan.principal_id
  principal_type       = "ServicePrincipal"
  description          = "Plan: read the prod resources."
}

# Plans run with -lock=false: reading the state needs no lease.
resource "azurerm_role_assignment" "plan_state" {
  scope                = azurerm_storage_container.state[local.environment].id
  role_definition_name = "Storage Blob Data Reader"
  principal_id         = azurerm_user_assigned_identity.plan.principal_id
  principal_type       = "ServicePrincipal"
  description          = "Plan: read the prod state."
}

resource "azurerm_role_assignment" "plan_state_key" {
  scope                = "${azurerm_key_vault.state.id}/keys/${azurerm_key_vault_key.state[local.environment].name}"
  role_definition_name = "Key Vault Crypto User"
  principal_id         = azurerm_user_assigned_identity.plan.principal_id
  principal_type       = "ServicePrincipal"
  description          = "Plan: decrypt the prod state, encrypt the plan file."
}

# Apply identity

resource "azurerm_user_assigned_identity" "apply" {
  name                = "id-${local.workload}-apply-${local.environment}"
  resource_group_name = azurerm_resource_group.state.name
  location            = azurerm_resource_group.state.location
  tags                = local.prod_tags
}

resource "azurerm_federated_identity_credential" "apply" {
  name                      = "github-environment-${local.apply_environment}"
  user_assigned_identity_id = azurerm_user_assigned_identity.apply.id
  issuer                    = local.oidc_issuer
  audience                  = local.oidc_audience
  subject                   = "${local.github_subject}:environment:${local.apply_environment}"
}

resource "azurerm_role_assignment" "apply_contributor" {
  scope                = azurerm_resource_group.prod.id
  role_definition_name = "Contributor"
  principal_id         = azurerm_user_assigned_identity.apply.principal_id
  principal_type       = "ServicePrincipal"
  description          = "Apply: manage the prod resources."
}

resource "azurerm_role_assignment" "apply_state" {
  scope                = azurerm_storage_container.state[local.environment].id
  role_definition_name = "Storage Blob Data Contributor"
  principal_id         = azurerm_user_assigned_identity.apply.principal_id
  principal_type       = "ServicePrincipal"
  description          = "Apply: read, lock and write the prod state."
}

resource "azurerm_role_assignment" "apply_state_key" {
  scope                = "${azurerm_key_vault.state.id}/keys/${azurerm_key_vault_key.state[local.environment].name}"
  role_definition_name = "Key Vault Crypto User"
  principal_id         = azurerm_user_assigned_identity.apply.principal_id
  principal_type       = "ServicePrincipal"
  description          = "Apply: encrypt and decrypt the prod state and plan files."
}

# azurerm and azapi wait for a long-running Static Web Apps operation (creating the custom domain,
# for one) by reading its status at /subscriptions/<id>/providers/Microsoft.Web/locations/<region>/
# staticSitesOperationStatuses/<operation>: subscription scope, outside the resource group. Without
# this the first custom domain apply created the domain and then failed (tracker F-0010).
#
# Azure checks that action but doesn't list it, so a role can't name it ("does not match any of
# the actions supported by the providers"). A wildcard can: Microsoft.Web/locations/*/read is
# accepted because it matches a listed action (deletedSites/Read, the metadata of deleted web
# apps), and it matches the operation-status read when Azure checks a request. Read-only.
resource "azurerm_role_definition" "apply_operation_status" {
  name        = "${local.workload}-apply-static-web-app-operations-${var.name_suffix}"
  scope       = "/subscriptions/${var.subscription_id}"
  description = "Sixes apply identity: read the status of Static Web Apps operations (and other Microsoft.Web location reads), which azurerm and azapi poll at subscription scope."

  permissions {
    actions = ["Microsoft.Web/locations/*/read"]
  }

  assignable_scopes = ["/subscriptions/${var.subscription_id}"]
}

resource "azurerm_role_assignment" "apply_operation_status" {
  scope              = "/subscriptions/${var.subscription_id}"
  role_definition_id = azurerm_role_definition.apply_operation_status.role_definition_resource_id
  principal_id       = azurerm_user_assigned_identity.apply.principal_id
  principal_type     = "ServicePrincipal"
  description        = "Apply: wait for Static Web Apps operations to finish."
}

# Deploy identity (ADR 0001): reads the deployment token at deploy time, so no copy of it is
# stored in GitHub or in any state. It has no state access; in Azure it can only delete preview
# environments (below).

resource "azurerm_user_assigned_identity" "deploy" {
  name                = "id-${local.workload}-deploy-${local.environment}"
  resource_group_name = azurerm_resource_group.state.name
  location            = azurerm_resource_group.state.location
  tags                = local.prod_tags
}

resource "azurerm_federated_identity_credential" "deploy" {
  for_each = local.deploy_subjects

  name                      = "github-${each.key}"
  user_assigned_identity_id = azurerm_user_assigned_identity.deploy.id
  issuer                    = local.oidc_issuer
  audience                  = local.oidc_audience
  subject                   = each.value
}

# Besides the token, it deletes a closed pull request's preview environment (the preview
# workflow): the deploy action closes only previews it made for a pull_request event, and these
# are named environments made from the default branch's workflow_run (ADR 0001).
resource "azurerm_role_definition" "deploy_static_web_app_secrets" {
  name        = "${local.workload}-deploy-static-web-app-secrets-${var.name_suffix}"
  scope       = "/subscriptions/${var.subscription_id}"
  description = "Sixes deploy identity: read the Static Web App's deployment token (az staticwebapp secrets list) and delete closed pull requests' preview environments."

  permissions {
    actions = [
      "Microsoft.Web/staticSites/read",
      "Microsoft.Web/staticSites/listSecrets/action",
      "Microsoft.Web/staticSites/builds/read",
      "Microsoft.Web/staticSites/builds/delete",
    ]
  }

  assignable_scopes = [azurerm_resource_group.prod.id]
}

resource "azurerm_role_assignment" "deploy_static_web_app_secrets" {
  scope              = azurerm_resource_group.prod.id
  role_definition_id = azurerm_role_definition.deploy_static_web_app_secrets.role_definition_resource_id
  principal_id       = azurerm_user_assigned_identity.deploy.principal_id
  principal_type     = "ServicePrincipal"
  description        = "Deploy: read the Static Web App's deployment token."
}
