# The custom domain (T-0008), when var.custom_domain is on: dg-dns publishes the CNAME
# <site_hostname> -> the app's default host name. This project never writes DNS records. Azure
# validates the domain through that CNAME and issues a DigiCert certificate, which the zone's CAA
# records allow (tracker F-0003), and renews it while the CNAME stays. Reading this resource
# lists no secrets.

resource "azurerm_static_web_app_custom_domain" "site" {
  count = var.custom_domain ? 1 : 0

  static_web_app_id = azapi_resource.site.id
  domain_name       = var.site_hostname
  validation_type   = "cname-delegation"

  # Azure doesn't report how a domain was validated, so an imported domain has no
  # validation_type; it only matters when the domain is created, and changing it would replace
  # the domain.
  lifecycle {
    ignore_changes = [validation_type]
  }
}
