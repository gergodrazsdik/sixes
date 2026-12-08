# Adapted from hu-transit-mcp-remote (MIT-0).
terraform {
  required_version = ">= 1.13.0"

  required_providers {
    # The Static Web App (main.tf): azapi reads it with a plain GET, which returns no secrets, so
    # neither CI identity needs listSecrets and no state holds the deployment token (ADR 0001).
    azapi = {
      source  = "azure/azapi"
      version = "~> 2.14.0"
    }
    # The resource group and the custom domain, neither of which reads the token.
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 5.15.0"
    }
  }
}
