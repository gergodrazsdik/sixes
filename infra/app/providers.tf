# The subscription and credentials come from the ARM_* environment (CI: ARM_USE_OIDC with the plan
# or apply identity) or the Azure CLI. The bootstrap registered the resource providers.
provider "azurerm" {
  resource_providers_to_register = []

  features {
    resource_group {
      prevent_deletion_if_contains_resources = true
    }
  }
}

provider "azapi" {}
