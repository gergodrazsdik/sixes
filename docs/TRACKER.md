# Sixes work tracker

What's open and next. Agents keep it current; humans skim it. Rules are in [AGENTS.md](../AGENTS.md#work-tracker), the plan's reasons in [BRIEF.md](BRIEF.md) ("Milestones").

Legend: [ ] todo · [~] in progress · [x] done · [-] dropped · [!] blocked/needs a decision

Next free IDs: T-0049, F-0021, Q-0013, MT-0005.

## Now

<!-- the next 3–5 items, in order; agents pick work from here -->

<!-- empty: version 1.3 is out; add the next items here -->

## Maintainer steps

Things only the maintainer does. Agents prepare them and say when one is due.

- [x] Merge the handover pull request. Pull requests "collaborators only" is now part of `just github-settings` (Q-0007)
- [x] Apply the settings and the ruleset once T-0007 is merged: `just github-settings`, then `just github-settings-check`. Done 2026-12-09 ("All settings match")
- [x] Run the bootstrap once T-0004 is merged: `bootstrap-first-run`, `bootstrap-apply`, `bootstrap-migrate`. Done 2026-12-09; the local state files are deleted
- [x] Approve the first `infra-apply` (T-0005), then ask the `@dns` session for the `sixes` record, or let the agent ask (T-0008). Done 2026-12-09: the app exists, and the agent asked
- [x] T-0008 in dg-dns: merge #36 and run its bootstrap apply (Reader on `rg-sixes-prod`), then merge #37; the `dns` session reports when the CNAME is applied. Done 2026-12-09
- [x] T-0008 here, after that: set the repository variable `CUSTOM_DOMAIN` to `true` and run `infra-apply` by hand (approve it in `infra-prod`). Done 2026-12-09; the apply failed after creating the domain (F-0010)
- [x] F-0010: run `just bootstrap-apply` (the apply identity's operation-status role), then merge the fix and approve its `infra-apply`, which imports the domain. Done 2026-12-09
- [x] After T-0006 merges, run `just bootstrap-apply` once more: the deploy identity's role gains `builds/read` and `builds/delete`, to delete closed pull requests' previews. Done 2026-12-09 (no changes: #9's role change was already applied)

## Tasks

### Milestone 1: pipeline first

Done 2026-12-09: pull requests get preview addresses, and `main` deploys to `https://sixes.gergodrazsdik.com`.

Done when a pull request gets a preview URL and `main` deploys a placeholder page.

- [x] T-0001 Repository tooling, modelled on `~/projects/hu-transit-mcp-remote`: `.editorconfig`, `.gitignore`, lint configs (markdownlint-cli2, yamllint, typos, editorconfig-checker), `justfile` (`lint`, `hooks`, `doctor`, `claude` as the session `sixes`), `lefthook.yml` with the commit-message check, `.claude/settings.json` (sandbox, deny rules), the `lint` workflow with pinned actions and tool versions, `dependabot.yml`. Exclude `handover/` and `docs/BRIEF.md` from the linters. Fill the Commands table in AGENTS.md. Done 2026-12-08, [#2](https://github.com/gergodrazsdik/sixes/pull/2)
- [x] T-0002 App scaffold: pnpm (pinned through `packageManager`), Node pinned (`.nvmrc`), Vite, Svelte 5, strict TypeScript, ESLint and Prettier with their Svelte plugins, `svelte-check`, Vitest with one test, `src/styles/` with the design tokens and self-hosted Chakra Petch, a placeholder page in the Neon noir look, `public/staticwebapp.config.json` (navigation fallback, cache and security headers), the `app` workflow (install, lint, type-check, test, build; no deploy yet), SPDX headers and `"license": "GPL-3.0-or-later"`. Recipes `dev`, `build`, `test`, `format`; also Playwright with the smoke test, `e2e` and `screens`. Done 2026-12-08; landed on `main` with [#4](https://github.com/gergodrazsdik/sixes/pull/4), which was stacked on it ([#5](https://github.com/gergodrazsdik/sixes/pull/5) records that)
- [x] T-0003 ADR 0001, before any OpenTofu: which root owns the Static Web App (F-0001), how the deploy job gets its credential, and whether pull request previews stay (Q-0001, Q-0002, Q-0008). Start `docs/adr/README.md`. Done 2026-12-08, [#4](https://github.com/gergodrazsdik/sixes/pull/4)
- [x] T-0004 `infra/bootstrap`, adapted from hu-transit-mcp-remote's: state storage and Key Vault key, `rg-sixes-prod`, plan, apply and deploy identities with GitHub OIDC (ADR 0001: the deploy identity has only `listSecrets` and the `prod` environment), GitHub environments, secrets and variables, the budget; `bootstrap-*` recipes; `infra-static` workflow with the `setup-infra-tools` action. Done 2026-12-08, [#7](https://github.com/gergodrazsdik/sixes/pull/7)
- [x] T-0005 `infra/app`: the Static Web App through azapi (Free, `eastus2`: F-0002; ADR 0001) and the custom domain behind a variable; `infra-plan` and `infra-apply` workflows; plan summaries with addresses and counts only; and the `drift` workflow (Q-0009). Done 2026-12-08, [#8](https://github.com/gergodrazsdik/sixes/pull/8)
- [x] T-0006 Deploy: `main` to production on merge, with the token fetched by the deploy identity; pull request previews from a trusted `workflow_run` workflow, closed with the pull request. First check the two open points in ADR 0001 (the deploy action outside a `pull_request` event; Dependabot and `workflow_run`). Done 2026-12-08, [#9](https://github.com/gergodrazsdik/sixes/pull/9); the first pull request after the merge confirms the preview lands in its named environment
- [x] T-0007 `.github/rulesets/main.json` (pull requests only, squash, signed commits, linear history, required checks) and `scripts/github-settings.sh`, as in hu-transit-mcp-remote. Done 2026-12-09, [#13](https://github.com/gergodrazsdik/sixes/pull/13); it also sets issues on and pull requests to collaborators only (Q-0007)
- [x] T-0008 The custom domain `sixes.gergodrazsdik.com`: ask the `@dns` session for the record ([handover/infra.md](../handover/infra.md#the-custom-domain)), then turn the domain variable on. Done 2026-12-09: `https://sixes.gergodrazsdik.com` serves with a DigiCert certificate, the CNAME comes from dg-dns's live reader (#36, #37), dg-dns checks the certificate daily (#39), and the state holds the domain (#15)

### Milestone 2: engine port

Done 2026-12-09 (#17 to #20): the generator tests pass for all five levels, and the engine runs in its worker.

Done when the generator tests pass for all five levels.

- [x] T-0009 Port `handover/poc/engine.js` to TypeScript modules in `src/engine/`: grid model, the thirteen techniques in their six tiers, solver, grader, `hint`, brute-force solution counter. Same results as the proof of concept for the same random stream. Done 2026-12-09, [#17](https://github.com/gergodrazsdik/sixes/pull/17); `tests/engine/poc-parity.test.ts` checks it
- [x] T-0010 Seeded randomness (one specified generator, mulberry32 unless there's a reason) and `generate(level, seed)`; the generator version constant. Done 2026-12-09, [#18](https://github.com/gergodrazsdik/sixes/pull/18)
- [x] T-0011 Engine tests (BRIEF.md, "Quality"): a fixed position per technique, per-level batches, hint playthroughs, and the recorded seed list. `handover/poc/engine-check.js` is the script the proof of concept was verified with. Done 2026-12-09, [#19](https://github.com/gergodrazsdik/sixes/pull/19)
- [x] T-0012 `src/worker/`: the worker entry, the typed message protocol, and generating the next puzzle while the current one is played. Done 2026-12-09, [#20](https://github.com/gergodrazsdik/sixes/pull/20)

### Milestone 3: play screen

Done when nothing the proof of concept does is missing.

- [x] T-0013 Base components from docs/design.md: buttons, level sign, clock, progress, panel, tags. Done 2026-12-09, [#21](https://github.com/gergodrazsdik/sixes/pull/21); the component sheet is at `/components`
- [x] T-0014 Board and keys: select, digits, notes, erase, undo, digit spotlight, keyboard play (arrows, 1–6, N, Z, H, C, Del, Esc), spoken cell labels. Done 2026-12-09, [#24](https://github.com/gergodrazsdik/sixes/pull/24); H and C come with T-0017 and T-0016
- [x] T-0015 Several cells: mouse drag, Ctrl-click and Shift-arrows on desktop; long-press then drag on touch (new: the proof of concept has no touch multi-select); the selection bar; a digit notes itself in each cell. Done 2026-12-09, [#26](https://github.com/gergodrazsdik/sixes/pull/26)
- [x] T-0016 Cell colours and the colour popup. Done 2026-12-09, [#27](https://github.com/gergodrazsdik/sixes/pull/27)
- [x] T-0017 Hints and Check: hint steps from the engine, the hint panel, the 1-minute penalty, wrong-digit marking (Q-0003). Done 2026-12-09, [#30](https://github.com/gergodrazsdik/sixes/pull/30)
- [x] T-0018 The effects canvas, ported from `makeFx`: region outlines in sequence, the digit key outline, the corner firework as docs/design.md specifies it (agreed 2026-12-09: trail, smoke, depth); reduced motion and the setting. Done 2026-12-09, [#31](https://github.com/gergodrazsdik/sixes/pull/31)
- [x] T-0019 `src/i18n/`: the English catalogue, hint sentence templates, and the test that every key exists in every catalogue. Done 2026-12-09, [#29](https://github.com/gergodrazsdik/sixes/pull/29)

### Milestone 4: game shell

Done when a solved puzzle shows up in best times after a reload.

- [x] T-0020 `src/game/` and `src/storage/`: game state as runes in plain modules, the clock, scoring, the three versioned localStorage documents with migrations and failure handling. Done 2026-12-09, [#36](https://github.com/gergodrazsdik/sixes/pull/36)
- [x] T-0021 Routing (`/`, `/play`, `/scores`) through the History API, and share links with level, seed and generator version. Done 2026-12-09, [#37](https://github.com/gergodrazsdik/sixes/pull/37)
- [x] T-0022 Home and New game; Home shows the day streak (Q-0005). Done 2026-12-09, [#38](https://github.com/gergodrazsdik/sixes/pull/38)
- [x] T-0023 Paused, Solved, Best times, Settings and How to play. Done 2026-12-09, [#38](https://github.com/gergodrazsdik/sixes/pull/38)

### Milestone 5: polish and release

This is version 1.0.

- [x] T-0024 Responsive passes: phone landscape, tablet, desktop, with screenshots against the mockups. Done 2026-12-10, [#43](https://github.com/gergodrazsdik/sixes/pull/43)
- [x] T-0025 Keyboard and screen-reader pass; axe in the browser tests. Done 2026-12-10, [#44](https://github.com/gergodrazsdik/sixes/pull/44)
- [x] T-0026 Measure the performance targets on a mid-range phone and record the numbers. Done 2026-12-10 on the maintainer's OnePlus Nord 2T, installed, with a warm cache: an Easy game starts at once (target under 1 s), a Master puzzle takes about 1 s (target under 2 s), and the sweep stays smooth while it's made. The shell is 60 KB gzipped (target 100 KB): JavaScript 52.3, CSS 7.2, HTML 0.5, with 3.6 for the engine worker and 0.7 for the service worker, [#50](https://github.com/gergodrazsdik/sixes/pull/50)
- [x] T-0027 Offline: service worker generated at build time, web app manifest and icons (Q-0011); Home's offline tag and Settings' offline and version card (01, 12); the browser test loads the app with the network off. Done 2026-12-10, [#45](https://github.com/gergodrazsdik/sixes/pull/45)
- [x] T-0028 Hungarian catalogue; then remove `handover/`, the lint exclusions for it and `tests/engine/poc-parity.test.ts` (it reads the proof of concept), and move what's still useful into `docs/`
  - [x] The Hungarian review: the maintainer read all 204 strings and corrected four. Done 2026-12-10, [#52](https://github.com/gergodrazsdik/sixes/pull/52)
  - [x] Remove `handover/`: the custom domain's notes moved to `infra/app/README.md`, the proof of concept's engine and behaviour notes to `docs/proof-of-concept.md`. Done 2026-12-10, [#61](https://github.com/gergodrazsdik/sixes/pull/61)
- [x] T-0031 Release 1.0: `package.json`'s version to 1.0.0 (Q-0012), which Settings shows; README.md and AGENTS.md say so. Done 2026-12-10, [#64](https://github.com/gergodrazsdik/sixes/pull/64)
- [x] T-0032 Phones shorter than 844 px (maintainer's OnePlus Nord 2T): New game and the play screen with a hint fit without scrolling, and the installed app opens full screen. Done 2026-12-10, [#47](https://github.com/gergodrazsdik/sixes/pull/47)
- [x] T-0033 Reset the best times (maintainer, 2026-12-10): a button on Best times, which asks first. Done 2026-12-10
- [x] T-0034 Search and link previews: description, canonical address, Open Graph and structured data, robots.txt, sitemap.xml, llms.txt and a preview image (maintainer, 2026-12-10). Done 2026-12-10, [#51](https://github.com/gergodrazsdik/sixes/pull/51)
- [x] T-0035 An Author button in Settings, beside Source code, that opens gergodrazsdik.com in a new tab (maintainer, 2026-12-10). Done 2026-12-10, [#53](https://github.com/gergodrazsdik/sixes/pull/53)
- [x] T-0036 A puzzle's address holds one short code, `/play?p=17bdb`, in place of three parameters; the old links still open (maintainer, 2026-12-10; ADR 0002). Done 2026-12-10, [#54](https://github.com/gergodrazsdik/sixes/pull/54)
- [x] T-0029 A finished row that reads 1 to 6 left to right, or a column top to bottom: its digits light up in sequence with the outline (maintainer's idea, 2026-12-10; proposed in docs/design.md, "Effects"). Done 2026-12-10, [#41](https://github.com/gergodrazsdik/sixes/pull/41)
- [x] T-0030 When the puzzle is ready, the generating board's sweep goes on over the board to its end; a board that appears without a wait sweeps once (maintainer's idea, 2026-12-10; proposed in docs/design.md, "Generating a puzzle"). Done 2026-12-10, [#42](https://github.com/gergodrazsdik/sixes/pull/42)

### After 1.0

- [x] T-0037 Share the game: a Share button on Home (in the top bar) and in Settings opens the system's share sheet with the game's address, or copies it where the browser has none (maintainer, 2026-12-11). Done 2026-12-11, [#65](https://github.com/gergodrazsdik/sixes/pull/65)
- [x] T-0038 The installed app updates itself: it looks for a new version when it comes back to the foreground, and a waiting version takes over between games, or at once with Settings' Update now (maintainer, 2026-12-11; ADR 0003). Done 2026-12-11, [#66](https://github.com/gergodrazsdik/sixes/pull/66)
- [x] T-0039 Release 1.1: `package.json`'s version to 1.1.0, with Share and the self-update; README.md and AGENTS.md say so (maintainer, 2026-12-11). Done 2026-12-11, [#67](https://github.com/gergodrazsdik/sixes/pull/67)
- [x] T-0040 A double tap or double click on an empty cell whose notes hold one digit puts that digit in; How to play says so (maintainer, 2026-12-14). Done 2026-12-14, [#73](https://github.com/gergodrazsdik/sixes/pull/73)
- [x] T-0041 Fill notes: one button fills every empty cell's notes with the digits its row, column and box don't have, replacing the player's, for 2 minutes; the game counts as one with hints (maintainer, 2026-12-14; placement A, a footer button, chosen from screenshots). Done 2026-12-14, [#74](https://github.com/gergodrazsdik/sixes/pull/74)
- [x] T-0042 Hints draw their reasoning: one step at a time with step buttons, the units, candidates, strong and weak links and removals drawn on the board, a key under the hint and in How to play; the cell to fill is selected at the last step (maintainer, 2026-12-14; round rings, chosen from screenshots). Done 2026-12-14, [#76](https://github.com/gergodrazsdik/sixes/pull/76)
- [x] T-0043 Hints and the player's own looking: a hint stays through selecting, notes, other digits and undo until its digit is placed or it's closed; steps the board already shows are ticked and the hint moves on; H shows its next step free; past hints of the game to see again for free, kept in the saved game (maintainer, 2026-12-14). Done 2026-12-14, [#77](https://github.com/gergodrazsdik/sixes/pull/77)
- [x] T-0044 Release 1.2: `package.json`'s version to 1.2.0, with the hint drawing and past hints, Fill notes, the double tap and the touch fixes; README.md, AGENTS.md and llms.txt say so (maintainer, 2026-12-14). Done 2026-12-14, [#78](https://github.com/gergodrazsdik/sixes/pull/78)
- [x] T-0045 A finished box that reads 1 to 6 left to right, then top to bottom, lights up its digits like a row or column in order (T-0029) (maintainer, 2026-12-16). Done 2026-12-16, [#82](https://github.com/gergodrazsdik/sixes/pull/82)
- [x] T-0046 Several colours in a cell, as equal regions round its centre; picking a colour again takes it off, and no colour takes them all off (maintainer, 2026-12-28). Done 2026-12-28, [#91](https://github.com/gergodrazsdik/sixes/pull/91)
- [x] T-0047 Pin a cell with a right click, a long press or P, and again to unpin: its digit stays in the spotlight while other cells are selected, noted and coloured (maintainer, 2026-12-28). Done 2026-12-28, [#90](https://github.com/gergodrazsdik/sixes/pull/90)
- [x] T-0048 Release 1.3: `package.json`'s version to 1.3.0, with the pin, several colours in a cell, the box in order and the fixes to the hint's lines and Resume; README.md, AGENTS.md and llms.txt say so (maintainer, 2026-12-28). Done 2026-12-28, [#92](https://github.com/gergodrazsdik/sixes/pull/92)

## Findings

- [x] F-0001 azurerm reads a Static Web App's deployment token on every refresh, so a root that holds the app needs `listSecrets` for whoever plans it, and its state holds the token. dg-dns kept its Static Web App in the bootstrap for that reason (its `bootstrap/mta_sts.tf`). Decide in T-0003. Settled by ADR 0001 (azapi)
- [x] F-0002 Static Web Apps exist in five regions only (centralus, eastus2, westus2, westeurope, eastasia), and westeurope refused this subscription on 2026-12-02 ("not accepting new customers"); dg-dns uses `eastus2`. The region holds metadata only: content is served from the edge everywhere. Settled by T-0005: `infra/app` defaults to `eastus2` and accepts only those five regions ([#37](https://github.com/gergodrazsdik/sixes/pull/37))
- [x] F-0003 The zone's CAA records allow DigiCert only. Static Web Apps' managed certificates come from DigiCert, so no CAA change is needed; any other certificate authority would be refused. Closed 2026-12-10: the custom domain has served a DigiCert certificate since 2026-12-09 (F-0010), so no CAA change was needed, [#56](https://github.com/gergodrazsdik/sixes/pull/56)
- [x] F-0004 The mockups in `handover/design/` were never rendered by their author. The first task that builds a screen checks its mockup in a browser and notes what was off. All sixteen render (`just screens`); seen so far: in `02-home-hu` "LEGJOBB IDŐK" wraps to two lines in its button; the label is now "Toplista", which fits (maintainer, 2026-12-09); `04-play` renders as drawn. Closed 2026-12-10: every screen is built and was compared with its mockup (T-0022 to T-0027, T-0024 for landscape and desktop); what was off is recorded in design.md, and T-0028 removes the mockups, [#56](https://github.com/gergodrazsdik/sixes/pull/56)
- [x] F-0005 Under the Content Security Policy (`style-src 'self'`), a static `style="…"` attribute in Svelte markup is refused; dynamic style attributes and the `style:` directive work, because Svelte sets them through the DOM. Checked in Chromium in T-0002; the smoke test fails on any violation. Closed 2026-12-10: a lasting rule, kept in AGENTS.md ("Code principles") and checked by the smoke test, [#56](https://github.com/gergodrazsdik/sixes/pull/56)
- [x] F-0006 How dg-dns gets the `sixes` CNAME: answered by the `dns` session on 2026-12-09, from the live app. dg-dns #36 gives its identities Reader on `rg-sixes-prod`; #37 adds a `static_web_apps` reader that writes `sixes` from `stapp-sixes`'s `defaultHostname`. [handover/infra.md](../handover/infra.md#the-custom-domain) updated
- [x] F-0007 The first `infra-apply` failed before applying anything: `scripts/infra-plan.sh` (from hu-transit-mcp-remote) collects Checkov waivers with `grep` under `set -o pipefail`, and `infra/app` has none, so `grep` exited 1 and ended the script without a message. It now accepts "no match" and still fails on a real error. Fixed 2026-12-09, [#10](https://github.com/gergodrazsdik/sixes/pull/10)
- [x] F-0008 The preview workflow's cleanup ran on `pull_request_target`, and its first run (when #9 closed) failed at startup: GitHub restricts that trigger on public repositories unless an Actions policy allows it. The cleanup now deletes the previews of pull requests that are no longer open, after every `app` run, daily and before each deploy, with no `pull_request_target`. Fixed 2026-12-09, [#11](https://github.com/gergodrazsdik/sixes/pull/11)
- [x] F-0009 The preview cleanup's first run deleted `pr11` but failed: `az staticwebapp environment delete` waits on the operation through `Microsoft.Web/locations/staticSitesOperationStatuses/read`, a subscription-level read outside the deploy role's resource group. The script now sends the delete to the REST API without waiting. The Azure CLI error printed the deploy identity's object ID in that run's public log (an identifier, not a credential). Fixed 2026-12-09, [#12](https://github.com/gergodrazsdik/sixes/pull/12)
- [x] F-0010 The `infra-apply` that turned the custom domain on created it in Azure (it serves, with a DigiCert certificate) and then failed waiting for the operation: azurerm polls `Microsoft.Web/locations/staticSitesOperationStatuses/read` at subscription scope, outside the apply identity's resource group, so the state doesn't hold the domain. Fix: a subscription-scoped role for the apply identity (bootstrap) with `Microsoft.Web/locations/*/read`, since Azure refuses a role that names the operation-status read itself (not a listed action), an `import` block that adopts the domain, and plan scripts that count an import as a change. As with F-0009, the Azure CLI error put an identity's object ID in the public log. Fix: [#15](https://github.com/gergodrazsdik/sixes/pull/15). Fixed 2026-12-09: the `infra-apply` after #15 imported the domain (1 imported, 0 changed)
- [x] F-0011 Settings' Source code button opened GitHub in the app's own tab (maintainer, 2026-12-10). It now opens a new tab, and a screen reader hears "(opens in a new tab)" after the label. Fixed 2026-12-10, [#40](https://github.com/gergodrazsdik/sixes/pull/40)
- [x] F-0012 At 320 px wide (the smallest phones) the digit keys and tools are 40 to 42 px wide, under the 44 px target in AGENTS.md (WCAG 2.5.8 asks for 24 px, so AA holds). From 360 px they're 44 px or more. Found in T-0025, [#44](https://github.com/gergodrazsdik/sixes/pull/44). Fixed 2026-12-10: below 360 px the play screen's side margins and the keys' and tools' gaps narrow, so they're 44 px wide at 320 px, [#55](https://github.com/gergodrazsdik/sixes/pull/55)
- [x] F-0013 Opened in the browser, robots.txt and sitemap.xml showed the game (maintainer, 2026-12-10): the service worker answered every page load with the app's page. It now does that only for the app's views, and leaves files to the server. Fixed 2026-12-10, [#58](https://github.com/gergodrazsdik/sixes/pull/58)
- [x] F-0014 The live llms.txt showed "6Ã—6" for "6×6" (maintainer, 2026-12-10): the host sent `.txt` as `text/plain` with no charset, so browsers didn't read it as UTF-8. `staticwebapp.config.json` now names UTF-8 for `.txt` and `.xml`, and `vite preview` sends the host's content types, so the smoke test checks them. Fixed 2026-12-10, [#62](https://github.com/gergodrazsdik/sixes/pull/62)
- [x] F-0015 The infra workflows' logs, which anyone can read in a public repository, show the state storage account's and Key Vault's names: `infra-plan`, `infra-apply` and `drift` pass the repository variables `TF_STATE_STORAGE_ACCOUNT` and `TF_STATE_KEY_VAULT_URI` to OpenTofu as `TF_VAR_*`, and GitHub prints a step's environment, unmasked for variables, at the top of every step (found 2026-12-14 in a `drift` run). The repository has only `<suffix>`, as AGENTS.md asks. Access still needs Entra ID (shared keys off, Key Vault RBAC), so the names only make the endpoints known. The fix, [#87](https://github.com/gergodrazsdik/sixes/pull/87): the bootstrap turns those two values into repository and Dependabot secrets, which GitHub masks; the workflows read them as `secrets.*` and gate their jobs on `vars.TF_STATE_RESOURCE_GROUP` instead (an `if:` can't read secrets); the resource groups and the hostname, already in the repository, stay variables. Fixed 2026-12-28, with the bootstrap applied. Older runs' logs keep the names until they expire or are deleted. hu-transit-mcp-remote and weesite pass their state names the same way
- [x] F-0016 On a phone, Notes looked still on after it was turned off (maintainer, 2026-12-14): a touch screen keeps `:hover` on the last control tapped, and the tools' hover draws the same cyan line as a tool that's on. Every hover style now applies only where the pointer can hover (`@media (hover: hover)`). Fixed 2026-12-14, [#72](https://github.com/gergodrazsdik/sixes/pull/72)
- [x] F-0017 On a phone, the long press that starts selecting several cells felt slow (maintainer, 2026-12-14). It's 250 ms now, from the brief's 400, and the cue fills over the same time. Fixed 2026-12-14, [#72](https://github.com/gergodrazsdik/sixes/pull/72)
- [x] F-0018 A cell's colour hid the lines a hint draws under the cells (maintainer, 2026-12-28). The colour is a layer of its own now, under them. Fixed 2026-12-28, [#88](https://github.com/gergodrazsdik/sixes/pull/88)
- [x] F-0019 Resume after a pause played the scan, the last digit's effects and Check's flash again (maintainer, 2026-12-28). Fixed 2026-12-28, [#89](https://github.com/gergodrazsdik/sixes/pull/89)
- [x] F-0020 `infra-plan` could skip a plan that was needed: `grep -q` left at the first match, `git diff` could then die of SIGPIPE, and `pipefail` made that read as no changes, more likely the longer the list of changed files (found 2026-12-28 in wyrmkeep, which has the same workflow). A failing `git diff`, and a file moved out of `infra/app`, could skip it too. Fixed 2026-12-28, [#93](https://github.com/gergodrazsdik/sixes/pull/93)

## Questions

For the maintainer. An agent that reaches one asks before building on a guess.

- [x] Q-0001 Does `infra/app` own the Static Web App, with a narrow `listSecrets` role for the plan identity, or does the bootstrap own it and `infra/app` hold only what's left (F-0001)? Answered 2026-12-08 in ADR 0001: `infra/app`, through azapi, so no identity needs `listSecrets`
- [x] Q-0002 How does the deploy job authenticate: the deployment token as a GitHub secret written by OpenTofu, or fetched at deploy time by the apply identity? Pull request previews need it in pull request runs, where Dependabot gets no secrets. Answered 2026-12-08 in ADR 0001: fetched at deploy time by a deploy identity (`prod` only); previews from a trusted `workflow_run` workflow
- [x] Q-0003 How is a wrong digit marked after Check? The brief asks for more than colour (struck through). Proposed in [#30](https://github.com/gergodrazsdik/sixes/pull/30): struck through in red after Check; a repeated digit red at once. Answered 2026-12-09: the strike is hard to see in Chakra Petch at that size; a red cell and digit that flashes instead, and the repeated digit stays ([#33](https://github.com/gergodrazsdik/sixes/pull/33))
- [x] Q-0004 The states the design doesn't draw (docs/design.md, "Not drawn yet"): propose each with a screenshot. Agreed 2026-12-09 and in design.md: the focus ring, and hover, pressed and disabled for buttons ([#21](https://github.com/gergodrazsdik/sixes/pull/21)), generating a puzzle, with a neon animation ([#25](https://github.com/gergodrazsdik/sixes/pull/25)), and the long-press cue ([#26](https://github.com/gergodrazsdik/sixes/pull/26)) and the Check and Solved panels ([#30](https://github.com/gergodrazsdik/sixes/pull/30)). Proposed with milestone 4: the older share link (T-0021), Home's first run and the streak (T-0022), "Link copied", the switch's off state, Best times' first run, the board after Show solution and when Solved appears (T-0023). Every state on the list now has a proposal. Answered 2026-12-10: all agreed, as in design.md, [#59](https://github.com/gergodrazsdik/sixes/pull/59)
- [x] Q-0005 The brief stores a day streak in `sixes.scores`, and no screen shows it. Show it on Home or Best times, or drop it? Answered 2026-12-09: on Home (T-0022); stored since [#36](https://github.com/gergodrazsdik/sixes/pull/36)
- [x] Q-0006 Paused and Solved show "wrong digits", which the brief's `sixes.game` document doesn't list. Count them (found by Check), or drop the line? Answered 2026-12-09: drop the lines; design.md says so
- [x] Q-0007 Repository settings: pull requests "collaborators only" (agents still open them), issues on? Answered 2026-12-09: issues on (wiki and projects off), pull requests from collaborators only, both set by `just github-settings`
- [x] Q-0008 Should production deploys wait for an approval in a `prod` environment, as in hu-transit-mcp-remote, or deploy on merge? Answered 2026-12-08 in ADR 0001: deploy on merge; `infra-apply` keeps its reviewer
- [x] Q-0009 Should Sixes have hu-transit-mcp-remote's weekly `drift` workflow? [handover/infra.md](../handover/infra.md) lists it among what to take; the brief's workflow list (lint, app, infra-static, infra-plan, infra-apply) doesn't have it. Decide with T-0005. Answered 2026-12-08: yes, added with T-0005
- [x] Q-0010 The Hungarian tool labels: "Visszavonás" and "Ellenőriz" don't fit a tool button on a phone. Proposed in [#24](https://github.com/gergodrazsdik/sixes/pull/24): "Vissza" for Undo and "Hibák" for Check. Answered 2026-12-09: yes, and "Jelöl" for Notes, since "Jegyzet" sits too close to the border, and the digit keys drop their notes-mode caption in both languages ([#25](https://github.com/gergodrazsdik/sixes/pull/25))
- [x] Q-0011 The app icon (favicon, the manifest's icons, the Apple touch icon) isn't drawn. Propose it with a screenshot in T-0027: a magenta neon 6 on `--ground` in a cyan-lined tile, as Home's digit tiles, with a maskable version. Proposed in T-0027, [#45](https://github.com/gergodrazsdik/sixes/pull/45) (docs/design.md, "Not drawn yet"). Answered 2026-12-10: agreed, as drawn
- [x] Q-0012 Settings shows the version from `package.json`, now 0.0.0. Set it to 1.0.0 in the release's pull request, and raise it with each release after? Raised in [#45](https://github.com/gergodrazsdik/sixes/pull/45). Answered 2026-12-10: yes, 1.0.0 in the release's pull request (T-0031)

## Maintenance

Upkeep rather than new work: tool and package updates, recurring checks, dated deadlines.

- [ ] MT-0001 TypeScript is held at 6.0: typescript-eslint supports only `<6.1.0`. svelte-check supports 7.1 from 4.8.0; typescript-eslint 8.77 has an experimental backend for it (`projectService.EXPERIMENTAL_backend`) and still needs TypeScript 6 beside it (checked 2026-12-28). Move to 7 when typescript-eslint supports it; Dependabot ignores TypeScript majors until then
- [x] MT-0002 CI runs OpenTofu 1.13.10 (`setup-infra-tools` pins its checksum, verified as in hu-transit-mcp-remote); this machine has 1.13.11. Move CI to 1.13.11 or later with a newly verified checksum, together with hu-transit-mcp-remote. Done 2026-12-14, [#69](https://github.com/gergodrazsdik/sixes/pull/69): CI runs 1.13.11; hu-transit-mcp-remote still pins 1.13.10
- [x] MT-0003 Svelte 5.62 warns about `class:` directives and `{@const}`, which fails the type-check in [#84](https://github.com/gergodrazsdik/sixes/pull/84): the components use `class={[…]}` and `{const … = $derived(…)}` instead. Done 2026-12-28, [#85](https://github.com/gergodrazsdik/sixes/pull/85)
- [x] MT-0004 Two warnings: `static-web-apps-deploy` didn't declare inputs the workflows pass (pinned to the v1 branch's commit now, instead of the older v1 tag), and `vite.config.ts` imported a file without its extension, which a future Vite's config loader refuses. Done 2026-12-28, [#86](https://github.com/gergodrazsdik/sixes/pull/86)
