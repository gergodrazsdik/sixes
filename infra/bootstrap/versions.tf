# Adapted from hu-transit-mcp-remote (MIT-0), itself adapted from Weesite (Apache-2.0).
terraform {
  required_version = ">= 1.13.0"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 5.15.0"
    }
    github = {
      source  = "integrations/github"
      version = "~> 6.13.0"
    }
    time = {
      source  = "hashicorp/time"
      version = "~> 0.14.2"
    }
  }
}
