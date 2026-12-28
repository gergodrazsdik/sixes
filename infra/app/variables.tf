# Backend and encryption (backend.tf): the bootstrap's repository variables.

variable "state_resource_group" {
  description = "Resource group of the state storage account (TF_STATE_RESOURCE_GROUP)."
  type        = string
  nullable    = false
}

variable "state_storage_account" {
  description = "State storage account (TF_STATE_STORAGE_ACCOUNT, a secret)."
  type        = string
  nullable    = false
}

variable "state_key_vault_uri" {
  description = "Key Vault with the state encryption keys (TF_STATE_KEY_VAULT_URI, a secret)."
  type        = string
  nullable    = false
}

variable "use_oidc" {
  description = "The state key provider signs in with GitHub's OIDC token (CI) instead of the Azure CLI."
  type        = bool
  default     = false
  nullable    = false
}

# The site

variable "location" {
  description = "Where the Static Web App's metadata lives; its content is served from the edge everywhere. Static Web Apps exist in five regions only, and westeurope refused this subscription on 2026-12-02 (tracker F-0002)."
  type        = string
  default     = "eastus2"
  nullable    = false

  validation {
    condition     = contains(["centralus", "eastus2", "westus2", "westeurope", "eastasia"], var.location)
    error_message = "location must be one of the regions with Static Web Apps: centralus, eastus2, westus2, westeurope, eastasia."
  }
}

variable "previews" {
  description = "Allow pull request preview environments (stagingEnvironmentPolicy). ADR 0001: on, deployed by the trusted workflow_run workflow; off if that fails its check in T-0006."
  type        = bool
  default     = true
  nullable    = false
}

variable "site_hostname" {
  description = "The public hostname (SITE_HOSTNAME, from the bootstrap)."
  type        = string
  nullable    = false
}

variable "custom_domain" {
  description = "Add site_hostname as the app's custom domain, validated through its CNAME (CUSTOM_DOMAIN). Only once dg-dns publishes the CNAME (T-0008); until then the site runs on its generated hostname."
  type        = bool
  default     = false
  nullable    = false
}
