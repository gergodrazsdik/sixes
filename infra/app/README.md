# infra/app

The production Static Web App, applied by the `infra-apply` workflow: the read-only plan identity plans, then the apply identity applies that saved plan after the reviewer's approval in the `infra-prod` environment. The resource group, its budget, the identities and the GitHub environments come from [infra/bootstrap](../bootstrap/README.md). Adapted from hu-transit-mcp-remote's (MIT-0); the layout follows [ADR 0001](../../docs/adr/0001-static-web-app-and-deploys.md).

| File | Resources |
| --- | --- |
| `main.tf` | Static Web App `stapp-sixes` on the Free plan, in `eastus2` (tracker F-0002), through azapi: a plain read lists no secrets, so no identity needs `listSecrets` and no state holds the deployment token. Preview environments on (`previews`) |
| `domain.tf` | With `custom_domain`: `SITE_HOSTNAME` as the app's custom domain, validated through its CNAME, with a managed DigiCert certificate. An `import` block adopts the domain the first, failed apply created (F-0010); remove it once an `infra-apply` has imported it |

The site's routes, caching and security headers aren't here: they're `public/staticwebapp.config.json`, deployed with the site.

## Inputs

From the bootstrap's GitHub variables, passed as `TF_VAR_*` by the workflows: `TF_STATE_*` and `SITE_HOSTNAME`. One repository variable is set by hand: `CUSTOM_DOMAIN` (`true` once dg-dns publishes the CNAME, T-0008), then run `infra-apply` by hand.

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
