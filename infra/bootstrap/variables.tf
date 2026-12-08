variable "subscription_id" {
  description = "Azure subscription to deploy into."
  type        = string
  nullable    = false

  validation {
    condition     = can(regex("^[0-9a-fA-F-]{36}$", var.subscription_id))
    error_message = "subscription_id must be a subscription GUID."
  }
}

variable "location" {
  description = "Azure region for the state, the identities and the app's resource group (for example polandcentral). The Static Web App itself goes to one of the few regions that offer it (infra/app; F-0002)."
  type        = string
  nullable    = false
}

variable "name_suffix" {
  description = "Short suffix that makes the state storage account and Key Vault names globally unique: 3-6 lowercase letters or digits. Changing it replaces both."
  type        = string
  nullable    = false

  validation {
    condition     = can(regex("^[a-z0-9]{3,6}$", var.name_suffix))
    error_message = "name_suffix must be 3-6 lowercase letters or digits."
  }
}

variable "github_owner" {
  description = "GitHub user or organisation that owns the repository."
  type        = string
  nullable    = false
}

variable "github_repository" {
  description = "Repository name, without the owner."
  type        = string
  nullable    = false
}

variable "reviewers" {
  description = "GitHub logins that approve infrastructure applies and pull request plans (at least one)."
  type        = list(string)
  nullable    = false

  validation {
    condition     = length(var.reviewers) > 0
    error_message = "Give at least one reviewer."
  }
}

variable "site_hostname" {
  description = "The site's public hostname (for example sixes.example.com), for infra/app's custom domain."
  type        = string
  nullable    = false

  validation {
    condition     = can(regex("^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z]{2,63}$", var.site_hostname))
    error_message = "site_hostname must be a lowercase hostname such as sixes.example.com."
  }
}

variable "budget_amount" {
  description = "Monthly budget of the app's resource group, in the subscription's billing currency. The Free Static Web App costs nothing, so any spend there is a surprise worth an alert."
  type        = number
  default     = 2
  nullable    = false
}

variable "budget_contact_emails" {
  description = "Addresses that receive the budget alerts (80% of the budget spent, 100% forecast)."
  type        = list(string)
  nullable    = false

  validation {
    condition     = length(var.budget_contact_emails) > 0
    error_message = "Give at least one budget contact address."
  }
}
