# The resource group infra/app deploys into, with a budget.

resource "azurerm_resource_group" "prod" {
  name     = "rg-${local.workload}-${local.environment}"
  location = var.location
  tags     = local.prod_tags
}

resource "azurerm_consumption_budget_resource_group" "prod" {
  name              = "budget-${local.workload}-${local.environment}"
  resource_group_id = azurerm_resource_group.prod.id
  amount            = var.budget_amount
  time_grain        = "Monthly"

  # Budgets start on the first of a month; the start date is set once.
  time_period {
    start_date = formatdate("YYYY-MM-01'T'00:00:00Z", plantimestamp())
  }

  notification {
    enabled        = true
    operator       = "GreaterThan"
    threshold      = 80
    threshold_type = "Actual"
    contact_emails = var.budget_contact_emails
  }

  notification {
    enabled        = true
    operator       = "GreaterThan"
    threshold      = 100
    threshold_type = "Forecasted"
    contact_emails = var.budget_contact_emails
  }

  lifecycle {
    ignore_changes = [time_period]
  }
}
