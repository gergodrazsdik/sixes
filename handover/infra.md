# Infrastructure notes for the first sessions

Temporary. What was known about the infrastructure on 2026-12-08, before any of it was written. As the roots, workflows and ADRs arrive, their own READMEs become the reference and this file is deleted (T-0028).

## The models

Three of the maintainer's repositories already do what Sixes needs. They are cloned under `~/projects/` on the maintainer's machine: read them there, adapt, and keep a credit line where a file is adapted, as dg-dns does ("Adapted from …"). Never copy deployment values (IDs, names of live resources) out of them.

| Repository | What to take from it |
| --- | --- |
| `hu-transit-mcp-remote` (public, MIT-0) | The closest model: one environment, squash merges. `infra/bootstrap` and `infra/app`, the `infra-static`, `infra-plan`, `infra-apply`, `lint` and `drift` workflows, the `setup-infra-tools` action, `.github/rulesets/main.json` with `scripts/github-settings.sh`, `scripts/infra-plan.sh`, `infra-apply.sh` and `plan-summary.sh`, the `justfile` groups, `lefthook.yml`, the lint configs |
| `weesite` (public, Apache-2.0) | The original of the pattern, with more than Sixes needs (environments, policy, audit). Its `AGENTS.md`, `infra/AGENTS.md` and `.github/AGENTS.md` explain the rules; its `.claude/settings.json` is the fullest sandbox config |
| `dg-dns` (private) | The only one with a Static Web App: `bootstrap/mta_sts.tf` and `mta-sts/staticwebapp.config.json`, and the deploy job in its `dns-apply` workflow. It also owns the DNS zone (below) |

Apache-2.0 and MIT-0 code can be adapted into this GPL-3.0-or-later repository; keep the credit.

## The shape

- **`infra/bootstrap`**, run locally by the maintainer, once and then only to change what it manages. In hu-transit-mcp-remote it creates: a state resource group with a storage account (Entra ID only, versioned, one container per state) and a Key Vault with one RSA key per state for OpenTofu's `azure_vault` state encryption; the app resource group with a budget; two user-assigned identities with GitHub federated credentials, `plan` (read-only) and `apply-prod`; the GitHub environments, secrets and variables. The first run uses a local backend (`bootstrap-first-run`), then `bootstrap-migrate` moves the state into the storage it created.
- **`infra/app`**, planned on pull requests by the plan identity and applied on `main` by the apply identity. For Sixes: one `azurerm_static_web_app` on the Free plan and one `azurerm_static_web_app_custom_domain`.
- **Names**, following the others: `rg-sixes-tfstate`, `rg-sixes-prod`, `id-sixes-plan`, `id-sixes-apply-prod`, `stapp-sixes`. Check the storage account and Key Vault naming against hu-transit-mcp-remote's `locals.tf`.
- **Versions** in the models on 2026-12-08: OpenTofu 1.13 or later, azurerm `~> 5.15`, github `~> 6.13`. Take the current pins from their lock files and `setup-infra-tools`, not from this line.

The Sixes state will hold very little, but it costs something: a storage account and a Key Vault key, a few cents a month by estimate. The Static Web App itself is free.

## What a Static Web App changes

The models deploy container apps. A Static Web App differs in ways that need a decision before any OpenTofu is written. That decision is ADR 0001 (tracker T-0003, Q-0001, Q-0002, Q-0008).

1. **The deployment token.** azurerm reads the app's deployment token (`api_key`) on every refresh. A root that holds the app therefore needs the `listSecrets` action for whoever plans it, and the token ends up in that root's state. dg-dns put its Static Web App in the bootstrap for exactly this reason, and stores the token as a GitHub secret from there. The options for Sixes:
   - the app in `infra/app`, with a custom role for the plan identity that allows only `Microsoft.Web/staticSites/listSecrets/action` (hu-transit-mcp-remote does the same for Container Apps secrets), and the state encrypted as usual;
   - the app in the bootstrap, as in dg-dns, with `infra/app` holding only the custom domain, which leaves the CI plan and apply with almost nothing to do;
   - the app in `infra/app` through `azapi`, whose reads don't list secrets, with the token fetched separately.
2. **How the deploy job authenticates.** Either the deployment token as a GitHub secret (simple; long-lived; written by OpenTofu's `github_actions_secret`), or the apply identity fetching the token at deploy time with `az staticwebapp secrets list` (no stored secret; needs the identity in that job). Check the current Static Web Apps documentation for what the deploy action supports before choosing.
3. **Pull request previews.** The brief wants a preview address per pull request (the Free plan allows three). Preview deploys run in pull request workflows: decide which credential they may use, and remember that Dependabot's runs get no secrets. dg-dns turned previews off (`preview_environments_enabled = false`) because it didn't need them.
4. **Region.** Static Web Apps exist in `centralus`, `eastus2`, `westus2`, `westeurope` and `eastasia` only. `westeurope` refused the maintainer's subscription on 2026-12-02 ("not accepting new customers"), so dg-dns uses `eastus2`. The region holds metadata only; content is served from the edge everywhere. If a location policy is adopted, it needs a waiver for this resource.
5. **Azure records who deployed.** dg-dns ignores changes to `repository_url` and `repository_branch` on the app, because each deploy sets them.
6. **Configuration** is `staticwebapp.config.json` in the built site, not OpenTofu: the navigation fallback to `index.html`, long immutable caching for `/assets/*`, no caching for `index.html` and the service worker, and the security headers (BRIEF.md, "Hosting").

## The custom domain

`sixes.gergodrazsdik.com`. The zone is managed by dg-dns, and nothing in this repository touches DNS.

**The record.** A CNAME named `sixes` pointing at the Static Web App's default host name (`<generated-name>.azurestaticapps.net`). In dg-dns it is a plain entry in `dns/records.auto.tfvars`, like the existing one for `mta-sts`:

```hcl
"sixes" = { cname = "<default host name of the Sixes Static Web App>" }
```

It is not a `container_apps` entry: that mechanism reads Container Apps. No `asuid` TXT record is needed with CNAME validation, and no CAA change: the zone allows DigiCert, which issues Static Web Apps' managed certificates.

**Who adds it.** The `@dns` peer session: the Claude Code session named `dns`, started with `just claude` in `~/projects/dg-dns`. Ask it, as the hu-transit project did for its records, with a message like this:

> Sixes (`~/projects/sixes`) needs one record in the `gergodrazsdik.com` zone: a CNAME `sixes` → `<default host name>`, the default host name of its Static Web App `stapp-sixes` in `rg-sixes-prod`. It's a static record for `dns/records.auto.tfvars`, like `mta-sts`. Azure validates the custom domain through that CNAME and issues a DigiCert certificate, so the CAA set needs no change. Please open the pull request and tell me when it's applied.

If no `dns` session is running, give the maintainer the same text.

**The order**, as in dg-dns's MTA-STS site and hu-transit's domain:

1. Apply `infra/app` with the custom domain variable off. The app exists and has its default host name; take it from the root's outputs.
2. The `@dns` session adds the CNAME; the maintainer merges and dg-dns applies it.
3. Turn the custom domain variable on and apply: `azurerm_static_web_app_custom_domain` with `validation_type = "cname-delegation"`. Azure issues the certificate and renews it for as long as the CNAME stays.

## Toolchain

- Node is pinned with `.nvmrc`, pnpm with `packageManager` in `package.json` (corepack reads it). CI uses the same pins. No global packages.
- Playwright's browser is a download of its own (`pnpm exec playwright install chromium`): ask before the first install on the maintainer's machine.
- The linters the models use are the ones to use here: markdownlint-cli2, yamllint, typos, editorconfig-checker, ShellCheck, actionlint, zizmor, pinact and gitleaks for the repository; `tofu fmt` and `validate`, TFLint and Checkov for the infrastructure. `just doctor` in the models shows how a missing tool is reported.
- `tofu` and `tflint` start plugins over Unix sockets, which the Claude sandbox refuses: run them as their own calls outside it.
