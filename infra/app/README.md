# infra/app

The production Static Web App, applied by the `infra-apply` workflow: the read-only plan identity plans, then the apply identity applies that saved plan after the reviewer's approval in the `infra-prod` environment. The resource group, its budget, the identities and the GitHub environments come from [infra/bootstrap](../bootstrap/README.md). Adapted from hu-transit-mcp-remote's (MIT-0); the layout follows [ADR 0001](../../docs/adr/0001-static-web-app-and-deploys.md).

| File | Resources |
| --- | --- |
| `main.tf` | Static Web App `stapp-sixes` on the Free plan, in `eastus2` (tracker F-0002), through azapi: a plain read lists no secrets, so no identity needs `listSecrets` and no state holds the deployment token. Preview environments on (`previews`) |
| `domain.tf` | With `custom_domain`: `SITE_HOSTNAME` as the app's custom domain, validated through its CNAME, with a managed DigiCert certificate. |

The site's routes, caching and security headers aren't here: they're `public/staticwebapp.config.json`, deployed with the site.

## Inputs

From the bootstrap's GitHub secrets and variables, passed as `TF_VAR_*` by the workflows: `TF_STATE_*` and `SITE_HOSTNAME`. One repository variable is set by hand: `CUSTOM_DOMAIN` (`true` once dg-dns publishes the CNAME, T-0008), then run `infra-apply` by hand.

## Workflows

| Workflow | When | Identity |
| --- | --- | --- |
| `infra-plan` | every pull request (a required check); plans only when `infra/app`, the plan scripts or the tools changed, after approval in the `plan` environment | plan |
| `infra-apply` | pushes to `main` that change `infra/app`, and by hand | plan, then apply (`infra-prod`, reviewer) |
| `drift` | Mondays, and by hand: fails if Azure differs from the code, or if the custom domain's certificate expires within 30 days (Q-0009) | plan |

Each posts change counts and resource addresses only, never the plan: the repository is public.

## First apply

1. The bootstrap has run (`just bootstrap-first-run`, `bootstrap-apply`, `bootstrap-migrate`).
2. Merge this root, or run `infra-apply` by hand. The plan job finds no state yet, so the apply job plans with the state lock itself (`scripts/infra-apply.sh`) and applies, after your approval in `infra-prod`.
3. The job summary prints the dg-dns entry: the app's default host name, which is the CNAME target for T-0008.

Until the custom domain is on, the site is at its generated `*.azurestaticapps.net` address, with nothing deployed yet (T-0006).

## The custom domain

Moved here from the handover notes (`handover/infra.md`, removed in T-0028).

`sixes.gergodrazsdik.com`. The zone is managed by dg-dns, and nothing in this repository touches DNS.

**The record.** A CNAME named `sixes` pointing at the Static Web App's default host name (`<generated-name>.azurestaticapps.net`). dg-dns doesn't keep it as a static entry: since dg-dns #37 (2026-12-09, F-0006) its `static_web_apps` reader (`dns/static_web_apps.tf`) reads `stapp-sixes` in `rg-sixes-prod` and writes the CNAME from the app's live `defaultHostname`, so the record follows the app if it's replaced. dg-dns's identities have Reader on `rg-sixes-prod` for that (dg-dns #36). No `asuid` TXT record is needed with CNAME validation, and no CAA change: the zone allows DigiCert, which issues Static Web Apps' managed certificates.

**Who adds it.** The `@dns` peer session: the Claude Code session named `dns`, started with `just claude` in `~/projects/dg-dns`. Sixes asked it on 2026-12-09 (T-0008), and the domain has served since then. If the app's resource group, name or hostname ever change, tell it, so it updates its `static_web_apps` entry. If no `dns` session is running, tell the maintainer.

**The order** it was set up in (T-0008), as in dg-dns's MTA-STS site and hu-transit's domain, for a new app or hostname:

1. Apply `infra/app` with the custom domain variable off. The app exists and has its default host name; take it from the root's outputs.
2. dg-dns writes the CNAME from the live app: the maintainer merges dg-dns #36 and runs its bootstrap apply (Reader on `rg-sixes-prod`), then merges #37, which dg-dns's CI applies.
3. Turn the custom domain variable on and apply: `azurerm_static_web_app_custom_domain` with `validation_type = "cname-delegation"`. Azure issues the certificate and renews it for as long as the CNAME stays.
