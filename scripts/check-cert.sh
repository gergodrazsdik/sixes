#!/usr/bin/env bash
# Adapted from hu-transit-mcp-remote (MIT-0).
# Fails when the certificate <host> serves expires within <days> days (the managed
# certificate renews only while the CNAME stays, and Azure doesn't report its expiry).
# Works from anywhere.
# Usage: scripts/check-cert.sh <host> [days, default 30]
set -euo pipefail

host=${1:?usage: $0 <host> [days]}
days=${2:-30}

cert=$(openssl s_client -connect "$host:443" -servername "$host" </dev/null 2>/dev/null |
  openssl x509 -noout -enddate -issuer -subject) || {
  echo "error: no certificate from $host" >&2
  exit 1
}
end=$(sed -n 's/^notAfter=//p' <<<"$cert")
left=$((($(date -u -d "$end" +%s) - $(date -u +%s)) / 86400))
echo "$host: certificate valid until $end ($left days)"
sed -n 's/^issuer=/  issuer: /p; s/^subject=/  subject: /p' <<<"$cert"
if ((left < days)); then
  echo "error: the certificate expires in $left days (under $days): check the custom domain and its CNAME in Azure and dg-dns" >&2
  exit 1
fi
