output "state_resource_group_name" {
  description = "Resource group of the state storage, Key Vault and identities."
  value       = azurerm_resource_group.state.name
}

output "state_storage_account_name" {
  description = "Storage account with one state container per state (bootstrap, prod)."
  value       = azurerm_storage_account.state.name
}

output "state_key_vault_uri" {
  description = "Key Vault with one state encryption key per state."
  value       = local.state_key_vault_uri
}

output "app_resource_group_name" {
  description = "The resource group infra/app deploys into."
  value       = azurerm_resource_group.prod.name
}

output "github_oidc_subject" {
  description = "Subject prefix the federated credentials trust."
  value       = local.github_subject
}
