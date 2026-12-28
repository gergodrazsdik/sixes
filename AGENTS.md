# Agent instructions: Sixes

These instructions are for coding agents (Claude Code and others) working in this repository.

## What Sixes is

A 6×6 no-guess sudoku game that runs entirely in the browser: Svelte 5 and TypeScript, built with Vite, served as static files by an Azure Static Web App on the Free plan at `sixes.gergodrazsdik.com`. No backend and no accounts; the game in progress, the scores and the settings live in localStorage. The repository is public, GPL-3.0-or-later, has one maintainer and takes no outside contributions.

Where the truth lives:

- [docs/BRIEF.md](docs/BRIEF.md): the system design brief: scope, architecture, modules, data, hosting, quality bars and milestones. Read the relevant sections before any non-trivial work. It's exported from the design doc, and agents don't edit it.
- [docs/adr/](docs/adr/README.md): decisions made after the brief. Where an ADR and the brief differ, the ADR is current. The README lists them with their status; a proposed ADR isn't a decision yet.
- [docs/design.md](docs/design.md): the Neon noir design: tokens, components, cell and key states, screens and effects.
- [docs/TRACKER.md](docs/TRACKER.md): what's open and next.
- [docs/proof-of-concept.md](docs/proof-of-concept.md): what Sixes started from, the proof of concept, and what is still worth knowing from it. The proof of concept, the screen mockups and the first infrastructure notes were in `handover/` until T-0028 removed it; the history has them.

**Version 1.3 is released** (T-0048): pinning a cell to keep its digit in the spotlight (T-0047), several colours in a cell (T-0046), a box in order lighting up its digits (T-0045), and fixes to the hint's lines and Resume (F-0018, F-0019). Version 1.2 (T-0044) added hints drawn on the board one step at a time (T-0042) that stay while the player works and can be seen again for free (T-0043), Fill notes (T-0041), a double tap to place a cell's only note (T-0040), and touch fixes (F-0016, F-0017); version 1.1 (T-0039) Share (T-0037) and the installed app updating itself between games (T-0038, ADR 0003), after version 1.0 (T-0031) completed all five milestones of the brief. Milestone 1 built the pipeline (tooling, scaffold, infrastructure, deploys, previews, the custom domain), milestone 2 the engine in `src/engine/` and its worker in `src/worker/`, milestone 3 the play screen in `src/ui/play/` and `src/game/`, milestone 4 the game shell (storage, routing and share links, every screen), and milestone 5 the polish: the layouts, accessibility, offline play and install, performance, Hungarian. New work comes from the tracker's Now list, one task per pull request, and a release raises `version` in `package.json`, which Settings shows. Until a section's task is done, the section says what to build, not what exists.

## Layout

```text
AGENTS.md CLAUDE.md README.md LICENSE
src/               the app: main.ts, sw/ (the service worker and its precache rules), engine/ (the pure puzzle engine), worker/ (the engine's Web Worker and its client), game/ (the position, the game being played, its clock, scoring and saving), storage/ (the versioned localStorage documents; imports nothing from outside itself), ui/ (Svelte screens and the router; ui/components/ the base components, ui/play/ the play screen with New game, Paused and Solved, ui/home/ Home, ui/scores/ Best times, ui/sheets/ Settings and How to play), styles/ (tokens, font, base), i18n/ (catalogues)
tests/             e2e/ (Playwright: smoke test, accessibility, screenshots), engine/, worker/, game/, storage/, ui/, i18n/ and site/ (Vitest)
public/            copied into the build as is: staticwebapp.config.json, manifest.webmanifest, icons/ and og-image.png (drawn by `just icons`), robots.txt, sitemap.xml, llms.txt
infra/bootstrap/   OpenTofu root the maintainer runs locally: state, identities, GitHub environments (README.md)
infra/app/         OpenTofu root CI plans and applies: the Static Web App and its custom domain (README.md)
index.html         Vite's entry page
package.json       pnpm (packageManager), scripts; pnpm-lock.yaml, pnpm-workspace.yaml (7-day release age)
justfile           the recipes (see Commands)
lefthook.yml       git hooks: the lint checks on staged files, the commit message
.claude/           settings.json: the Claude Code sandbox and deny rules
.github/           workflows/ (lint, app, preview, infra-static, infra-plan, infra-apply, drift), actions/setup-infra-tools, rulesets/main.json, dependabot.yml
scripts/           helpers the recipes, hooks and workflows call
docs/BRIEF.md      the design brief (exported; not edited by agents)
docs/design.md     the Neon noir design
docs/proof-of-concept.md  what the proof of concept was and did
docs/adr/          architecture decision records
docs/TRACKER.md    work tracker
```

The lint configs sit at the root: `.editorconfig`, `.editorconfig-checker.json`, `.markdownlint-cli2.yaml`, `.yamllint.yaml`, `_typos.toml`, `.gitleaksignore`. Each skips `docs/BRIEF.md`. The app's are there too: `eslint.config.js`, `.prettierrc.json`, `tsconfig.json`, `svelte.config.js`, `vite.config.ts` (with Vitest's settings), `playwright.config.ts`, `.nvmrc`. The infrastructure's: `.tflint.hcl`, `.checkov.yaml`, `.github/actionlint.yaml`.

Keep this tree current when you add top-level folders.

## Working agreement

- Work on branches (`feat/…`, `fix/…`, `docs/…`, `ci/…`, `infra/…`). **Never commit to `main`.**
- Push your branch and open a pull request with `gh`. Pull requests are squash-merged, so **the pull request's title becomes the commit**: write it as a Conventional Commit (`feat: …`, `fix: …`, `docs: …`, `ci: …`, `build: …`, `test: …`, `chore: …`). The description says what changed, the tracker IDs, how it was tested, and has screenshots for UI changes.
- **Never merge.** The maintainer squash-merges on GitHub once the checks pass.
- Commits on a branch are signed (the machine's default) and small. Never disable signing and never pass `--no-verify`. Write the message to a file outside the repository and run `git commit -F <file>` as its own call.
- One tracker task per pull request. Propose before starting anything larger.
- Ask before any GitHub write other than pushing your branch and creating or editing your own pull requests, and re-running failed jobs of their checks (comments, reviews, closing, labels, settings, force pushes outside your own branch).
- **Maintainer only, never agents:** `tofu apply`, the bootstrap's apply and migrate, `az login`, any Azure write, repository settings, rulesets and secrets. `tofu plan` only when the maintainer asks.

## The repository is public

- No secrets in it: no tokens, deployment tokens, client secrets, state files or plan files.
- Deployment values (subscription, tenant and object IDs, state storage names) are GitHub secrets and variables, never committed. The public address `sixes.gergodrazsdik.com` may appear in docs and config.
- Never post a full plan in a pull request, issue or comment: resource addresses and change counts only.
- No personal data beyond the maintainer's name in the licence notices.

## DNS

The `gergodrazsdik.com` zone belongs to another repository, dg-dns. Nothing here creates or changes DNS records, with OpenTofu, `az` or the portal. When the custom domain needs its record, ask the `@dns` peer session (the Claude Code session named `dns`, started with `just claude` in `~/projects/dg-dns`) to add it, and say exactly what it needs: [infra/app/README.md](infra/app/README.md#the-custom-domain) has the record and the order. If no `dns` session answers, give the maintainer the same request to pass on.

## Code principles

- **The engine is pure.** `src/engine/` imports nothing from outside itself: no Svelte, no DOM, no `Math.random`, no clock. Randomness comes from the seeded generator passed in, so the same level and seed always give the same puzzle. That's what makes it testable in Node and what share links depend on. ESLint enforces it for `src/engine/**` (imports, globals, `Math.random`).
- **The engine runs in a Web Worker.** The UI talks to it through `EngineClient` in `src/worker/client.ts` and the message protocol in `src/worker/protocol.ts`, with coarse calls: once per puzzle or hint, never per cell. The worker makes puzzles in short slices, so a hint never waits for a generation, and `prefetch` makes the next puzzle while the current one is played.
- **The generator has a version.** Any change that makes a level and seed produce a different puzzle raises it (`GENERATOR_VERSION` in `src/engine/generate.ts`), on purpose and in the same pull request, together with `just record-seeds`. The recorded seed list test (`tests/engine/seeds.test.ts`) fails otherwise.
- **TypeScript is strict.** No `any`, no non-null assertions to quiet the compiler.
- **Few dependencies.** Svelte is the only runtime dependency planned. A new one needs a line in the pull request saying why the platform doesn't do it.
- **Every piece of UI text is a message key**, in both catalogues (`en`, `hu`). No literals in components. Hint sentences are templates filled from step data, so the engine stays language-free.
- **Nothing leaves the device and nothing third-party loads.** No analytics, no remote fonts (Chakra Petch is self-hosted), no CDN scripts. The Content Security Policy allows the site's own origin only: no inline scripts, and decide in an ADR before anything needs inline styles. A static `style="…"` attribute in Svelte markup is refused under it; a dynamic one (`style="color: {c}"`) and the `style:` directive work, because Svelte sets those through the DOM (F-0005). The smoke test fails on any CSP violation.
- **Storage can fail.** Every localStorage read and write is wrapped and versioned (`schema`), old versions migrate on read, and a bad value falls back to defaults. The game stays playable without storage.
- **Accessibility is a requirement:** WCAG 2.2 AA. The whole game is playable from the keyboard with a visible focus ring; every cell has a spoken label; text contrast is at least 4.5:1; colour is never the only signal; touch targets are at least 44 px; animations respect reduced motion and the setting that turns them off.
- **The design is [docs/design.md](docs/design.md).** Use its tokens through CSS custom properties in `src/styles/`; don't invent colours, radii or fonts. A state the design doesn't draw is proposed in the pull request with a screenshot, and added to design.md once the maintainer agrees.

## Infrastructure

Two OpenTofu roots, as in the maintainer's other repositories (`~/projects/hu-transit-mcp-remote` and `~/projects/weesite` are the models; read them, don't copy deployment values from them). [ADR 0001](docs/adr/0001-static-web-app-and-deploys.md) has why the Static Web App is set up as it is.

- `infra/bootstrap`: run locally by the maintainer. Encrypted remote state, the resource group, the plan, apply and deploy identities (GitHub OIDC, no client secrets; ADR 0001), and the GitHub environments, secrets and variables. Its [README](infra/bootstrap/README.md) has the roles and the steps.
- `infra/app`: the Static Web App (through azapi, ADR 0001) and its custom domain. CI plans it on pull requests with a read-only identity and applies it on `main` after the maintainer's approval; `drift` plans it weekly. Its [README](infra/app/README.md) has the workflows.
- Static checks on every pull request: `tofu fmt` and `validate`, TFLint, Checkov. A Checkov exception is an inline `#checkov:skip=<check>:<reason>` in the resource.
- Tool versions are pinned, with a 7-day wait before taking a new release: actions to full SHAs (`pinact`), tools in a `setup-infra-tools` action, providers in `.terraform.lock.hcl`.

## Testing

- Vitest for everything that runs without a browser: the engine (`tests/engine/`: one fixed position per technique in `techniques.test.ts`; for each level a batch of seeded puzzles with exactly one solution by brute force, solvable by the solver, graded in the level's band and playable to the end by hints alone in `batches.test.ts`; the recorded seed list in `seeds.test.ts`), storage migrations, and the message catalogues (every key in both languages, a hint template per technique).
- Playwright for the browser smoke test on every pull request: start a game, place a digit, undo, finish a puzzle, see the score saved, reload and find it again, then load the app with the network off. The smoke tests run at the phone's viewport (390×844); a test of another layout sets its own. `tests/e2e/a11y.spec.ts` runs axe (`@axe-core/playwright`, every rule) on every screen and state and in each layout, and checks where focus goes; a new screen or state gets a scan there.
- Add or update tests with every behaviour change.
- After any UI change, take screenshots at the design's viewports (390×844, 844×390, 1280×800; tablets at 820×1180 and 960×600) and compare them with [docs/design.md](docs/design.md) and the screenshots of the last run on `main` before calling the change done.

## Commands

Use `just`; `just --list` describes every recipe.

| Recipe | What it does |
| --- | --- |
| `just doctor` | Checks that the tools are installed and prints install hints |
| `just hooks` | Installs the git hooks (`lefthook.yml`) |
| `just lint` | Every check CI runs: `lint-docs` (markdownlint, yamllint, typos, editorconfig-checker), `lint-workflows` (actionlint, zizmor, pinact), `lint-scripts` (ShellCheck), `secrets` (gitleaks on the history and the tree) |
| `just claude` | Starts Claude Code as the session `sixes` |
| `just dev` | Runs the Vite dev server |
| `just build` | Builds the site into `dist/` |
| `just test` | Runs the unit tests (Vitest) |
| `just e2e` | Runs the browser smoke tests (Playwright, Chromium) against the production build, served with the Static Web App's headers |
| `just screens` | Screenshots every screen and state the design describes (and the component sheet at `/components` with its hover, pressed and focus states), at 390×844, 844×390 and 1280×800 and two tablet sizes, in English and Hungarian where labels run long, into `artifacts/screens/`. The app workflow attaches them to every pull request |
| `just format` | Formats the app's code and config (Prettier) |
| `just icons` | Draws the app icons into `public/icons/` and the link preview into `public/og-image.png` (`scripts/icons.ts`, with Playwright's Chromium and the self-hosted font); commit them after changing the drawing |
| `just record-seeds` | Re-records `tests/engine/recorded-seeds.json`; only together with a raised `GENERATOR_VERSION` |

`just lint` is `lint-repo` (the lint workflow), `lint-app` (ESLint, Prettier, svelte-check; the app workflow) and `lint-infra` (`tofu fmt` and `validate`, TFLint, Checkov; the infra-static workflow). Install the dependencies first with `pnpm install`. `tofu` and `tflint` start plugins, so in the Claude sandbox `lint-infra` runs outside it.

The maintainer's recipes, never run by agents: `bootstrap-first-run`, `bootstrap-plan`, `bootstrap-apply` and `bootstrap-migrate` ([infra/bootstrap/README.md](infra/bootstrap/README.md)), and `github-settings`, which applies the merge settings and `.github/rulesets/main.json` (squash only, signed commits, linear history, the required checks `lint`, `build`, `infra-static` and `infra-plan`; issues on, pull requests from collaborators only). `just github-settings-check` only reads them back, and agents may run it.

A missing linter is skipped locally with a message (`scripts/with-tool.sh`); CI sets `SIXES_REQUIRE_TOOLS=1`, which makes it a failure. Linter versions in CI are in `.github/workflows/lint.yml`: bump them together with the local tools.

Run `just lint` before every commit. The hooks (lefthook) run the same checks on staged files, plus gitleaks and the Conventional Commits header.

## Work tracker

[docs/TRACKER.md](docs/TRACKER.md) is the single tracker. Rules:

- IDs are never reused: `T-NNNN` tasks, `F-NNNN` findings, `Q-NNNN` questions, `MT-NNNN` maintenance (tool and package updates, recurring checks, dated deadlines). Take the next one from "Next free IDs" at the top, and update it.
- Update the tracker **in the same pull request** as the work it tracks: tick the item with the date and, once `gh pr create` gives the number, the link, in one more commit on the same branch.
- Keep items short: a title, then the date and pull request link once done. The details belong in the pull request description.
- A task that takes more than one pull request gets indented subtasks, each with its own status; the task's status follows them (`[~]` while any is open, `[!]` when one waits on the maintainer).
- Finished items stay in place, ticked. Dropped items (`[-]`) keep a one-line reason.
- Plan from **Now**, in order. Ask the maintainer about `[!]` items and open questions before building on a guess.
- New findings and questions go into the tracker right away, not only into chat.

## Local overrides

`local.just`, `lefthook-local.yml`, `CLAUDE.local.md`, `.claude/settings.local.json`, `.env.local` and `*.auto.tfvars` are personal and gitignored. Never commit them, and never put machine-specific paths or secret-manager commands into committed files.

## Writing style

Precise, concise, plain English. No marketing language. Docs say what something does and when to use it.
