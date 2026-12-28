# GitHub environments, secrets and variables. Created here, never by hand.
# Adapted from hu-transit-mcp-remote (MIT-0).

data "github_repository" "this" {
  full_name = "${var.github_owner}/${var.github_repository}"
}

data "github_user" "owner" {
  username = var.github_owner
}

data "github_user" "reviewer" {
  for_each = toset(var.reviewers)

  username = each.key
}

# Three environments only the default branch may use. Admins can't bypass any of them: a bypass
# would also lift the branch policy, and let another branch's run sign in as their identity.
#
# - infra-prod: infra-apply, after a reviewer's approval (self-review allowed while there is one
#   maintainer).
# - prod: site deploys, on merge without a reviewer (ADR 0001, Q-0008): a static deploy is atomic,
#   and the squash merge is the approval.
# - preview: pull request previews, deployed by the default branch's workflow_run workflow from
#   the pull request's built files (ADR 0001). The branch's own workflows can't use it.
resource "github_repository_environment" "infra_prod" {
  repository          = data.github_repository.this.name
  environment         = local.apply_environment
  can_admins_bypass   = false
  prevent_self_review = false

  reviewers {
    users = [for u in data.github_user.reviewer : tonumber(u.id)]
  }

  deployment_branch_policy {
    protected_branches     = false
    custom_branch_policies = true
  }
}

resource "github_repository_environment" "prod" {
  repository        = data.github_repository.this.name
  environment       = local.deploy_environment
  can_admins_bypass = false

  deployment_branch_policy {
    protected_branches     = false
    custom_branch_policies = true
  }
}

resource "github_repository_environment" "preview" {
  repository        = data.github_repository.this.name
  environment       = local.preview_environment
  can_admins_bypass = false

  deployment_branch_policy {
    protected_branches     = false
    custom_branch_policies = true
  }
}

resource "github_repository_environment_deployment_policy" "default_branch" {
  for_each = {
    (local.apply_environment)   = github_repository_environment.infra_prod.environment
    (local.deploy_environment)  = github_repository_environment.prod.environment
    (local.preview_environment) = github_repository_environment.preview.environment
  }

  repository     = data.github_repository.this.name
  environment    = each.value
  branch_pattern = data.github_repository.this.default_branch
}

# Pull request plans run in this environment, from any branch: each waits for a reviewer's
# approval, given after reading the pull request, its workflow changes included. Only its jobs can
# sign in as the plan identity from a pull request (identities.tf).
resource "github_repository_environment" "plan" {
  repository          = data.github_repository.this.name
  environment         = local.plan_environment
  can_admins_bypass   = false
  prevent_self_review = false

  reviewers {
    users = [for u in data.github_user.reviewer : tonumber(u.id)]
  }
}

# Azure IDs are secrets, so public workflow logs mask them.
locals {
  tenant_id = data.azurerm_client_config.current.tenant_id

  azure_ids = {
    AZURE_TENANT_ID       = local.tenant_id
    AZURE_SUBSCRIPTION_ID = var.subscription_id
  }

  # Each environment's AZURE_CLIENT_ID is the identity its jobs sign in as.
  environment_secrets = merge(
    { for k, v in local.azure_ids : "${local.apply_environment}/${k}" => { environment = local.apply_environment, name = k, value = v } },
    { for k, v in local.azure_ids : "${local.deploy_environment}/${k}" => { environment = local.deploy_environment, name = k, value = v } },
    { for k, v in local.azure_ids : "${local.preview_environment}/${k}" => { environment = local.preview_environment, name = k, value = v } },
    {
      "${local.apply_environment}/AZURE_CLIENT_ID"   = { environment = local.apply_environment, name = "AZURE_CLIENT_ID", value = azurerm_user_assigned_identity.apply.client_id }
      "${local.deploy_environment}/AZURE_CLIENT_ID"  = { environment = local.deploy_environment, name = "AZURE_CLIENT_ID", value = azurerm_user_assigned_identity.deploy.client_id }
      "${local.preview_environment}/AZURE_CLIENT_ID" = { environment = local.preview_environment, name = "AZURE_CLIENT_ID", value = azurerm_user_assigned_identity.deploy.client_id }
    },
  )

  # The plan identity, for plan jobs (the default branch's have no environment). A client ID
  # alone signs nobody in: the federated credential's subject decides. Fork pull requests get no
  # secrets, and so no plan. The state's storage account and Key Vault are secrets only so that the
  # public logs mask their names (F-0015): access to them needs Entra ID.
  repository_secrets = merge(local.azure_ids, {
    AZURE_PLAN_CLIENT_ID     = azurerm_user_assigned_identity.plan.client_id
    TF_STATE_STORAGE_ACCOUNT = azurerm_storage_account.state.name
    TF_STATE_KEY_VAULT_URI   = local.state_key_vault_uri
  })

  # Dependabot's runs get Dependabot secrets, not Actions secrets: these let its pull requests'
  # plans sign in too, once approved in the plan environment.
  dependabot_secrets = local.repository_secrets

  # The resource groups of the infra/app state and of what it deploys, and the public hostname.
  # The workflows' `if:` conditions read TF_STATE_RESOURCE_GROUP to tell whether the bootstrap ran:
  # they can't read secrets.
  repository_variables = {
    TF_STATE_RESOURCE_GROUP = azurerm_resource_group.state.name
    APP_RESOURCE_GROUP      = azurerm_resource_group.prod.name
    SITE_HOSTNAME           = var.site_hostname
  }

  environments = {
    (local.apply_environment)   = github_repository_environment.infra_prod.environment
    (local.deploy_environment)  = github_repository_environment.prod.environment
    (local.preview_environment) = github_repository_environment.preview.environment
  }
}

resource "github_actions_environment_secret" "this" {
  for_each = local.environment_secrets

  repository  = data.github_repository.this.name
  environment = local.environments[each.value.environment]
  secret_name = each.value.name
  value       = each.value.value
}

resource "github_actions_secret" "repository" {
  for_each = local.repository_secrets

  repository  = data.github_repository.this.name
  secret_name = each.key
  value       = each.value
}

resource "github_dependabot_secret" "repository" {
  for_each = local.dependabot_secrets

  repository  = data.github_repository.this.name
  secret_name = each.key
  value       = each.value
}

resource "github_actions_variable" "repository" {
  for_each = local.repository_variables

  repository    = data.github_repository.this.name
  variable_name = each.key
  value         = each.value
}
