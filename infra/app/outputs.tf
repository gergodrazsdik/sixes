output "static_web_app_name" {
  description = "The Static Web App, for the deploy workflow (az staticwebapp secrets list)."
  value       = azapi_resource.site.name
}

output "default_host_name" {
  description = "The app's generated host name: the site until the custom domain is on, and the CNAME target."
  value       = azapi_resource.site.output.default_host_name
}

# What dg-dns needs for the custom domain's CNAME (T-0008). Public by nature.
output "dg_dns" {
  description = "The entry dg-dns needs for this app: the CNAME target, and where the app lives for a reader of live resources."
  value = {
    resource_group = data.azurerm_resource_group.prod.name
    static_web_app = azapi_resource.site.name
    hostname       = var.site_hostname
    cname_target   = azapi_resource.site.output.default_host_name
  }
}
