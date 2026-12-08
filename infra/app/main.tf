locals {
  workload = "sixes"

  tags = {
    workload    = local.workload
    environment = "prod"
    managed-by  = "opentofu"
  }
}

# Made by the bootstrap, with the budget and the identities' roles.
data "azurerm_resource_group" "prod" {
  name = "rg-${local.workload}-prod"
}

# The Static Web App, Free plan (ADR 0001). Through azapi, not azurerm_static_web_app: azurerm
# lists the deployment token on every refresh, so the plan identity would need listSecrets and the
# state would hold the token. azapi compares only the properties set here, so the repository URL
# and branch that each deploy records cause no drift. The deploy identity reads the token at
# deploy time (T-0006). Its configuration (routes, headers) is public/staticwebapp.config.json,
# deployed with the site.
resource "azapi_resource" "site" {
  type      = "Microsoft.Web/staticSites@2025-03-01"
  name      = "stapp-${local.workload}"
  parent_id = data.azurerm_resource_group.prod.id
  location  = var.location
  tags      = local.tags

  body = {
    sku = {
      name = "Free"
      tier = "Free"
    }
    properties = {
      stagingEnvironmentPolicy = var.previews ? "Enabled" : "Disabled"
      allowConfigFileUpdates   = true
    }
  }

  response_export_values = {
    default_host_name = "properties.defaultHostname"
  }
}
