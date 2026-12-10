# 0001: Where the Static Web App lives, and how deploys authenticate

- Status: accepted (maintainer, 2026-12-08)
- Date: 2026-12-08
- Tracker: T-0003; answers Q-0001, Q-0002 and Q-0008; settles F-0001
- Changes, if accepted: the brief's "Hosting" ("Provisioning") and "Repository and CI" (step 6, "Previews") sections, and milestone 1's "done when"

## Context and problem statement

The models (hu-transit-mcp-remote, weesite) deploy Container Apps. A Static Web App differs in ways that decide the OpenTofu layout (`handover/infra.md`, "What a Static Web App changes", removed in T-0028; the history has it):

1. **One deployment token does everything.** The deploy action (`Azure/static-web-apps-deploy`) authenticates with the app's deployment token. There is one token per app, and it can deploy to production and to every preview environment. It can't be scoped to an environment, and it lasts until someone resets it. The "GitHub" deployment authorization policy (an OIDC `github_id_token` instead of the token) works only for apps linked to the repository through Azure's own GitHub integration, which an app created by OpenTofu isn't.
2. **azurerm reads the token on every refresh.** `azurerm_static_web_app` calls `listSecrets` to fill `api_key`. So whoever plans the root needs `Microsoft.Web/staticSites/listSecrets/action`, and the token sits in that root's state (F-0001). In hu-transit-mcp-remote, the plan identity's `listSecrets` role on the Container App is harmless, because those secrets are Key Vault references. Here it would hand over the production deploy credential to the identity that plans every pull request.
3. **CI can't write GitHub secrets.** In the models, only the bootstrap (run by the maintainer, with the `github` provider) writes GitHub secrets. `infra/app` runs in CI with an Azure identity and has no GitHub admin credential. A deployment token stored as a GitHub secret therefore has to come from the bootstrap or from the maintainer.
4. **Previews run pull request code.** A preview deploy needs the token in a pull request run, and that run executes the branch's workflow files. Dependabot's runs get no secrets. The Free plan allows three preview environments.

The three decisions are coupled: where the app lives (Q-0001) decides who can hold the token, and that decides how the deploy job gets it (Q-0002) and whether previews are safe.

## Options

### Q-0001: which root owns the Static Web App

| | A. The bootstrap owns it (dg-dns's pattern) | B. `infra/app` owns it with azurerm | C. `infra/app` owns it with azapi (proposed) |
| --- | --- | --- | --- |
| How | `azurerm_static_web_app` in `infra/bootstrap`, which also writes the token to a GitHub secret. `infra/app` holds only the custom domain, or nothing | `azurerm_static_web_app` in `infra/app`. The plan identity gets a custom role with only `listSecrets` | `azapi_resource` (`Microsoft.Web/staticSites`) in `infra/app`. A plain `GET` returns no secrets, so nobody needs `listSecrets` to plan or apply it. The custom domain stays `azurerm_static_web_app_custom_domain`, which reads no secrets |
| Token in state | Bootstrap's only (maintainer) | `infra/app`'s, which the plan identity can read | None |
| Who can read the token | The maintainer; GitHub Actions through the secret | The plan identity (every approved PR plan), the apply identity | Only an identity given `listSecrets` on purpose (the deploy job, below) |
| Brief's shape (CI plans and applies the app) | Lost: CI would have almost nothing to plan. Changing the app (previews on or off, tags) needs a bootstrap run | Kept | Kept |
| Proven here | Yes: dg-dns's MTA-STS site, on this subscription, in `eastus2` | Close to hu-transit's Container App setup | azapi is already used by hu-transit and dg-dns. The Static Web App body (`sku`, `stagingEnvironmentPolicy`, `allowConfigFileUpdates`) is to be checked against the current API version in T-0005 |
| Drift from deploys | `ignore_changes` on `repository_url` and `repository_branch`, as dg-dns | The same | None: azapi compares only the properties the configuration sets |

### Q-0002: how the deploy job gets its credential

| | 1. The token as a GitHub secret | 2. Fetched at deploy time with OIDC (proposed) |
| --- | --- | --- |
| How | The bootstrap writes `github_actions_environment_secret` from the token (option A only, or a maintainer recipe after `infra/app` has run). The deploy step reads `secrets.…` | The deploy job signs in with OIDC as a **deploy identity** (`id-sixes-deploy`), runs `az staticwebapp secrets list`, masks the value, and hands it to the deploy step. The identity has one custom role, `Microsoft.Web/staticSites/listSecrets/action` on `rg-sixes-prod`, and a federated credential for the `prod` environment only |
| Stored secret | Yes, long-lived; a reset means a bootstrap run | None. The token still exists in Azure, but GitHub holds no copy |
| Blast radius | Any workflow that can read the secret can deploy | Only runs in the `prod` environment, from `main`. The third-party deploy action (a container) never sees Azure credentials, only the token, as in dg-dns's job |
| Moving parts | Fewest | One more identity and custom role in the bootstrap, and one `az` step |

The apply identity could fetch the token too, but it has Contributor and RBAC Administrator on the resource group. A job that also runs a third-party container shouldn't sign in with it.

### Q-0002 (continued): pull request previews

| | a. No previews | b. Previews from pull request runs | c. Previews from a trusted workflow (proposed) |
| --- | --- | --- | --- |
| How | `stagingEnvironmentPolicy: Disabled`. Pull requests get the build, the tests and the screenshots (the `app` workflow's `screens` artifact), but no address | The `app` workflow deploys each pull request with the token: a `preview` environment that any branch may use, or a repository secret | The `app` workflow builds `dist/` and uploads it. A `preview` workflow on `workflow_run`, which runs `main`'s workflow file and never checks out the branch, downloads that artifact and deploys it to the pull request's preview environment. A run on a closed pull request deletes the environment |
| Who holds a production-capable token | Nobody in pull request runs | Every pull request run, including a branch that edits the workflow | Only `main`'s workflow file; the branch provides files, not code |
| Dependabot | — | Gets no secrets: its previews are skipped | To check in T-0006: whether `workflow_run` from a Dependabot run gets secrets. If it doesn't, its previews are skipped, which is fine |
| Cost | None; milestone 1's "a pull request gets a preview URL" is dropped | Least work | One more workflow, about 60 lines. zizmor flags `workflow_run` as a dangerous trigger, so the workflow needs the usual care: no checkout, the artifact is data, minimal permissions |
| Verify first | — | — | That the deploy action, outside a `pull_request` event, deploys to a named preview environment (`deployment_environment`) and never to production. Test on the real app before relying on it |

### Q-0008: does a production deploy wait for an approval?

| | i. Deploy on merge (proposed) | ii. A reviewer approves each deploy, as hu-transit's `prod` |
| --- | --- | --- |
| How | The `prod` environment allows `main` only and has no required reviewer. The squash merge is the approval | The `prod` environment allows `main` only and waits for the maintainer |
| Why | A static deploy is atomic; a bad one is undone by reverting on `main`. The pull request already ran every check, and the maintainer merges by hand | One more click per merge. Makes sense where a deploy changes infrastructure or a running service's data |

The branch policy is what protects the deploy identity: with option 2, only `main`'s runs can sign in as it. `infra-apply`, which changes Azure resources, keeps a reviewer as in hu-transit-mcp-remote.

## Decision outcome

The maintainer accepted the proposal on 2026-12-08. On Q-0001, the question was which option is closest to Weesite. In layout, that is azurerm in `infra/app`. But Weesite grants its plan identity `listSecrets` only because the Container App holds Key Vault references ("policy: no-stored-secrets", in its `bootstrap/identities.tf`), and here `listSecrets` would return the real deploy token. azapi in `infra/app` keeps both Weesite's layout and that rule.

- **Q-0001: C.** `infra/app` owns the Static Web App through azapi, and its custom domain through azurerm. No root reads the token, and no state holds it. The plan identity needs Reader only. The `eastus2` region and its location-policy waiver are as in F-0002.
- **Q-0002: 2 and c.** Deploys fetch the token at deploy time as a dedicated deploy identity, federated to the `prod` environment only, and no token is stored in GitHub. Previews come from a trusted `workflow_run` workflow that deploys the pull request's built files. If c fails the check in T-0006, fall back to a (no previews) rather than b.
- **Q-0008: i.** Production deploys on merge, with `prod` limited to `main`, and `infra-apply` keeps its reviewer.

### Consequences

- The bootstrap (T-0004) creates three identities, `plan`, `apply-prod` and `deploy-prod`, plus the deploy identity's custom role, as hu-transit's custom role is made.
- `infra/app` (T-0005) uses the azapi provider for the app. azurerm is still needed for the custom domain and the resource group data source.
- T-0006 builds the `prod` deploy job and the `preview` workflow, and checks the two open points above first.
- Milestone 1's "done when a pull request gets a preview URL" stands with option c and is dropped with option a.
- A token reset (`az staticwebapp secrets reset-api-key`) needs no change anywhere: the next deploy fetches the new one.

### Follow-up in T-0006 (2026-12-08)

- **Named environments.** Microsoft's "named preview environments" page documents `deployment_environment`: the deploy goes to that environment, at `<default host name>-<name>.<location>.azurestaticapps.net`, whatever the event. The preview workflow uses `pr<number>`, and fails if the reported address doesn't carry that name. Confirmed on 2026-12-09: #11's preview, deployed from `workflow_run`, landed in `pr11`, and production kept serving its own build.
- **Closing.** The deploy action's `close` acts on the preview it made for a `pull_request` event, which a named environment isn't. The preview workflow deletes `pr<number>` environments whose pull request is no longer open, with a REST `DELETE` that doesn't wait for the operation (the CLI's wait needs a subscription-level read; F-0009): after every `app` run (a merge's run on `main` included), daily, and before each preview deploy. So the deploy identity's custom role also has `Microsoft.Web/staticSites/builds/read` and `builds/delete` (a bootstrap change). A first version closed on `pull_request_target`, which GitHub now refuses on public repositories unless an Actions policy allows it (F-0008); a cleanup that only reads pull request state doesn't need it.
- **Dependabot.** Its pull requests get no preview: the preview workflow skips runs Dependabot triggered, which get no secrets.
