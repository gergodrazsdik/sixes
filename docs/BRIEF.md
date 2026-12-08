# Sixes: system design brief

Gergő Drazsdik · the design brief as it stood on 2026-12-08, exported from the design doc.
Agents don't edit this file: a decision that changes it is an ADR in `docs/adr/`, and where an
ADR and the brief differ, the ADR is current.

## Summary

Sixes is a 6×6 no-guess sudoku game that runs entirely in the browser: static files on the Azure Static Web Apps Free plan, puzzle generation in a Web Worker, and scores in localStorage. It also plays offline after the first visit. There is no backend and no account, and hosting the game is free.

Decisions already made:

- **Platform:** browser only, one responsive page for phone, tablet and desktop. No native app.
- **Architecture:** frontend only. Highscores live in localStorage.
- **Scope:** personal hobby project, open source, no outside contributions.
- **Tooling:** GitHub repository with CI, hosted on Azure, which is already in use.
- **Cost:** zero or minimal.

The starting point is the working proof of concept (one HTML file with a tested JavaScript engine and five difficulty levels) and the Neon noir design (page v3 of the design concept) for the screens.

## Goals and non-goals

The game should feel finished on any screen while staying a set of static files that costs nothing to run.

| Goal | What it means in practice |
| --- | --- |
| Works on phone, tablet and desktop | One responsive page; touch, mouse and keyboard are all first-class inputs |
| Runs fully on the device | Puzzles are generated, graded and hinted in the browser; nothing is fetched after the first load, and a service worker caches the app so it opens with no connection |
| Every puzzle is fair | Exactly one solution, solvable by logic alone, graded by the hardest technique it needs |
| Costs nothing to run | Static hosting on a free plan, CI on a public repository |
| Easy to change alone | Small codebase, one command to run, tests that catch engine regressions |

Out of scope:

- Native or store-distributed apps.
- Accounts, sign-in, cloud sync or a shared leaderboard. Each would need a backend.
- Multiplayer, daily shared puzzles with server-side validation, or anti-cheat for scores.
- Analytics, ads or third-party scripts.
- A contribution process. The repository is public to read and fork, not to co-develop.

## Architecture

```mermaid
flowchart LR
  subgraph delivery["Delivery"]
    repo["GitHub repository<br>source, tests, workflows"]
    actions["GitHub Actions<br>test, build, deploy"]
    swa["Azure Static Web Apps<br>Free plan, global CDN, TLS<br>serves static files only"]
    repo -->|on push and pull request| actions
    actions -->|deploys the build| swa
  end
  subgraph browser["In the browser: phone, tablet, desktop"]
    ui["UI on the main thread<br>screens, board, keypad, effects canvas<br>owns game state, timer and undo history"]
    worker["Engine worker<br>generator, solver, hints<br>TypeScript modules"]
    storage["localStorage<br>game in progress<br>best times and streak<br>settings"]
    sw["Service worker<br>caches the app files so the game opens offline"]
    ui <-->|postMessage| worker
    ui <-->|read and write| storage
  end
  swa -->|static files| ui
```

No backend: no API, no database, no accounts.

The browser does all the work: the UI thread owns the game, a worker generates and solves puzzles, and localStorage keeps progress and scores. Azure only hands out files, and GitHub Actions is the only thing that writes to it.

- **After the first load the game needs no network.** Generating, grading, hinting and saving all happen on the device, and a service worker serves the cached app files. Its update check is the only later request.
- **The worker boundary isolates the engine.** The UI talks to the engine through messages only, so generation never blocks the page and the engine is tested without a browser.
- **Deploys are atomic.** A push to `main` replaces the published files; a pull request gets its own preview address.

## Frontend

TypeScript built with Vite, with Svelte 5 as the UI framework. Svelte compiles components to plain JavaScript, so the bundle stays small while the screens and the board get a clear component structure. SvelteKit is left out: there is no server side and only three routes.

**Modules**

| Module | Responsibility | Depends on |
| --- | --- | --- |
| `engine/` | Grid model, technique ladder, solver, grader, generator. Pure functions, no DOM | nothing |
| `worker/` | Runs the engine off the main thread; message protocol and seeded random numbers | `engine/` |
| `game/` | Current game: digits, notes, cell colors, selection, undo history, timer, scoring, held as reactive state (runes) in plain modules outside the components | `worker/`, `storage/` |
| `storage/` | Versioned read and write of localStorage | nothing |
| `ui/` | Svelte components: screens (home, new game, play, paused, solved, best times, settings, how to play), board, keypad, effects canvas | `game/` |
| `styles/` | Design tokens as CSS custom properties, one dark theme | nothing |
| `i18n/` | Message catalogues for English and Hungarian, including the hint sentence templates | nothing |

The one rule that matters: `engine/` never imports from anything else, Svelte included. That is what makes it testable in Node.

**Routing.** Three addressable views (`/`, `/play`, `/scores`) through the History API. Static Web Apps rewrites unknown paths to `index.html` with a navigation fallback rule. New game and Solved are states of the play view, not URLs. A shared puzzle is the play view with level, seed and generator version in the address, for example /play?level=hard&seed=48213&g=1. Opening it regenerates the same puzzle on the device, and Copy link sits on the paused and solved screens on a phone and in the top bar on desktop.

**Offline and install.** A service worker precaches the built files (HTML, CSS, JavaScript and self-hosted fonts) and answers from that cache first, so after one visit the game starts with no connection. A web app manifest makes it installable to the home screen; it stays a web page, not a store app. A new deploy downloads in the background and takes over on the next launch, never in the middle of a game. The worker is generated at build time (for example with vite-plugin-pwa), not written by hand.

**Languages.** English and Hungarian from version 1.0. Every piece of UI text is a key in one catalogue per language (`en`, `hu`), and hint sentences are templates filled from step data, so the engine stays language-free. The first visit follows the browser language; a setting switches it. Level names, technique names and the solved screen are translated too, and dates and times go through `Intl`.

**Responsive layout**

| Width | Layout | Primary input |
| --- | --- | --- |
| Under 600 px (phone) | One column: status bar, board at full width, keypad, tools | Tap a cell, tap a digit; long-press and drag to select several |
| 600 to 1023 px (tablet) | Board capped at about 560 px and centred; keypad below in portrait, beside the board in landscape | Tap and long-press drag, optional keyboard |
| 1024 px and up (desktop) | Board on the left, panel on the right with keypad, tools, shortcuts and the hint text | Mouse drag, Ctrl-click, keyboard |

- Layout uses CSS grid and container queries, so the board component adapts to the space it gets, not to the device.
- Touch targets are at least 44 px. Hover is never the only way to discover something.
- Sizing uses `dvh` and safe-area insets so the keypad stays clear of browser chrome on phones.
- Multi-cell selection: drag, Ctrl-click or Shift with the arrow keys on desktop; long-press a cell, then drag, on touch. The long press (about 400 ms, with a visible cue) switches the board into selecting, so a plain swipe still scrolls the page.

**Carried over from the proof of concept:** pencil notes, undo, multi-select, cell colors, digit spotlight, step-by-step hints, and the completion animations on a canvas over the board.

## Puzzle engine

The engine is a TypeScript port of the proof-of-concept engine, and it is the only implementation.

**What the engine does.** It fills a random valid grid, removes clues one at a time, and keeps a removal only while a logic-only solver can still finish the puzzle. A finished logical solve proves the solution is unique. The level is the hardest technique the solve needs.

| Level | Hardest technique required |
| --- | --- |
| Easy | Hidden singles, 16 clues |
| Medium | Naked single |
| Hard | Locked candidates, pairs or triples |
| Expert | X-wing or XY-wing |
| Master | Turbot fish, W-wing or XY-chain |

**Interface.** Coarse calls only, so the boundary is crossed once per puzzle or hint, never per cell.

```ts
type Level = 'easy' | 'medium' | 'hard' | 'expert' | 'master';
type Grid = Uint8Array;            // 36 cells, 0 = empty

interface Engine {
  generate(level: Level, seed: number): Puzzle;   // deterministic for a given seed
  hint(grid: Grid): Step[];                       // steps up to the next placeable digit
  rate(grid: Grid): { tier: number; counts: Record<string, number> };
}

interface Puzzle { puzzle: Grid; solution: Grid; clues: number; tier: number; attempts: number; }
interface Step   { tech: string; cells: number[]; place?: [cell: number, digit: number];
                   elims?: [cell: number, digit: number][]; }
```

- **Worker.** The engine always runs in a Web Worker. Generation is rejection sampling (most candidate grids are too easy and are thrown away), so harder levels take a noticeable moment on a phone and must not block input or animation.
- **Seeded randomness.** One small specified generator (for example mulberry32) feeds every random choice. The same level and seed give the same puzzle, which makes puzzles shareable by link and keeps engine tests repeatable. Shared links depend on the generator staying stable, so it carries a version number that goes into every link and is raised only on purpose.
- **Hint text** is built in the UI from `Step` data, so wording and translation stay out of the engine.

## Data and persistence

All state lives in three localStorage keys on the player's device, each a small versioned JSON document.

| Key | Holds | Written |
| --- | --- | --- |
| `sixes.game` | The game in progress: level, seed, clues, entered digits, notes, cell colors, elapsed time, hints used, undo history (capped) | After every move, and every few seconds for the timer |
| `sixes.scores` | Per level: best time and whether it was hint-free, puzzles solved, total time for the average. Plus the last 20 results, each with its hint count, and the day streak | When a puzzle is solved |
| `sixes.settings` | Language, animations on or off | When a setting changes |

- **Versioning.** Every document carries a `schema` number. `storage/` migrates old versions on read and falls back to defaults when parsing fails, so a bad value can never brick the app.
- **Failure handling.** Every read and write is wrapped, because storage can be unavailable (private browsing) or full. The game stays playable without it; it just does not remember.
- **Size.** A few kilobytes in total. The undo history is the only part that grows, hence the cap.
- **Score rule.** The score is the solving time plus 1 minute per hint. Every result stores how many hints it used, and best times and recent games mark the runs solved without hints. Only solves without Show solution count. Results are per level and never compared across levels.

Scores are not tamper-proof: anyone can edit their own localStorage. For a personal game that is acceptable and is the price of having no backend.

## Hosting

One Azure Static Web Apps resource on the Free plan serves the whole game, and it costs nothing.

**What the Free plan gives** (Microsoft's [plans](https://learn.microsoft.com/azure/static-web-apps/plans) and [quotas](https://learn.microsoft.com/azure/static-web-apps/quotas) pages, read on 28 Nov 2026)

| Item | Free plan | This game needs |
| --- | --- | --- |
| Bandwidth per month | 100 GB, no paid overage | Under 1 MB per first visit |
| App size | 250 MB per environment, 500 MB across all | A few hundred KB |
| Preview environments | 3 | 1 or 2 open pull requests |
| Custom domains | 2, with free auto-renewing certificates | 1 |
| Static content | Globally distributed | Yes |
| SLA | None | Acceptable for a hobby project |

Microsoft describes the Free plan as the one for personal projects. The managed Functions API that comes with it stays unused.

**Configuration** in `staticwebapp.config.json`:

- Navigation fallback to `index.html` for the three routes.
- Long-lived immutable caching for hashed assets (`/assets/*`), no caching for the service worker script or for `index.html`.
- Security headers: a Content Security Policy limited to the site's own origin, `X-Content-Type-Options`, and a referrer policy.

**Provisioning.** OpenTofu in two roots, as in the maintainer's other repositories. `infra/bootstrap` is run locally by the maintainer and creates the encrypted remote state, the resource group, the plan and apply identities (GitHub OIDC, no client secrets) and the GitHub environments, secrets and variables. `infra/app` holds the Static Web App and its custom domain; CI plans it on pull requests and applies it on `main`.

**Domain.** Production runs at sixes.gergodrazsdik.com, a subdomain of a domain already owned, so it adds no cost. Until its DNS record exists, the generated `*.azurestaticapps.net` address works. The record is a CNAME named sixes in the dg-dns repository, which owns the zone, and the certificate comes from DigiCert, which the zone's CAA records allow.

**Cost**

| Item | Monthly cost |
| --- | --- |
| Static Web Apps, Free plan | 0 |
| GitHub Actions on a public repository | 0 |
| Subdomain on an existing domain | 0 |
| OpenTofu state: a small storage account and a Key Vault key | A few cents (estimate) |
| Total | A few cents |

The only way the hosting itself starts costing money is a move to the Standard plan, which nothing in this design needs.

## Repository and CI

One public GitHub repository (gergodrazsdik/sixes) holds the app, the infrastructure and the workflows, and every push to `main` deploys.

```text
.
├── src/
│   ├── engine/        solver, grader, generator (pure TypeScript)
│   ├── worker/        worker entry and message protocol
│   ├── game/          game state, undo, timer, scoring
│   ├── storage/       versioned localStorage
│   ├── i18n/          English and Hungarian messages, hint templates
│   ├── ui/            Svelte components: screens, board, keypad, effects
│   └── styles/        tokens and the dark theme
├── tests/
│   ├── engine/        technique fixtures, generator property tests
│   └── e2e/           browser smoke tests
├── infra/             bootstrap/ (run locally), app/ (applied by CI)
├── public/            icons, web app manifest, staticwebapp.config.json
├── .github/workflows/ lint, app, infra-static, infra-plan, infra-apply
├── justfile           dev, test, build
└── LICENSE
```

**Pipeline** (the app workflow, on pull requests and on `main`)

1. Install dependencies from the lockfile.
2. Lint and type-check, including svelte-check for the components.
3. Run engine tests in Node.
4. Build the site with Vite.
5. Run the browser smoke tests against the built site.
6. Deploy with the Static Web Apps deploy action: pull requests get a preview URL, `main` goes to production.

- **Previews.** The Free plan allows three preview environments, enough for one person. Closing a pull request removes its preview.
- **Branching.** `main` is always deployable. Work happens on short branches; no release branches. Pull requests are squash-merged, so the title becomes the commit, and a ruleset on the default branch requires the checks.
- **Local commands.** `just dev`, `just test` and `just build` wrap the same scripts CI runs, so a green local run means a green pipeline.
- **Pinned tools.** Node and pnpm versions are pinned in the repository.
- **Licence.** GPL-3.0-or-later. Issues are welcome; pull requests are limited to collaborators in the repository settings, because the project takes no outside contributions.

## Quality

The engine is where a bug would break the game's promise, so most of the testing effort goes there.

| Area | Check | Runs |
| --- | --- | --- |
| Techniques | One fixed position per technique with the expected step | Every commit |
| Generator | For each level, a batch of seeded puzzles: brute-force solution count is exactly 1, the solver finishes, and the grade lands in the level's band | Every commit |
| Hints | Each generated puzzle can be played to the end by following hints only | Every commit |
| Storage | Old schema versions migrate; corrupt JSON falls back to defaults | Every commit |
| Browser | Start a game, place a digit, undo, finish a puzzle, see the score saved, reload and find it again, then load the app with the network off | Every pull request |
| Share links | A recorded list of level and seed pairs still produces exactly the puzzles it produced when recorded | Every commit |
| Languages | Every message key exists in both catalogues, and every technique has a hint template in both | Every commit |

**Accessibility**

- The whole game is playable from the keyboard, with a visible focus ring.
- Every cell has a spoken label (row, column, clue or entry, notes).
- Text contrast is at least 4.5:1. Color is never the only signal: errors are also struck through, levels also carry a name.
- Animations respect the reduced-motion setting, and can be turned off in settings.

**Performance targets** (proposed, to be confirmed by measurement)

| Measure | Target |
| --- | --- |
| App shell, compressed (HTML, CSS, JS) | 100 KB or less |
| First puzzle on screen, mid-range phone, warm cache | Under 1 second |
| Master puzzle generation on a mid-range phone | Under 2 seconds, with a visible progress state |
| Input to paint while generating | No dropped frames, because generation is off the main thread |

## Risks and open questions

The biggest risk to the player is losing scores, and the biggest risk to the project is slow puzzle generation on phones.

| Risk | Why it matters | Mitigation |
| --- | --- | --- |
| Browser clears localStorage | Safari deletes a site's script-written storage after seven days of browser use without a visit to the site ([WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)). Private windows and manual clearing do the same, and the offline cache falls under the same cap | A web app manifest so the game can be added to the home screen, which WebKit exempts from that cap. Otherwise accepted: scores stay on one device |
| Slow generation on phones | Hard and Master discard many grids before one qualifies | Worker plus progress state; pre-generate the next puzzle while the current one is played |
| Free plan has no SLA | An outage or a quota change takes the site down | Acceptable; the build output is plain files and can move to any static host |
| Scores can be edited | localStorage is user-writable | Accepted, personal use |
| Stale app after a deploy | A cached service worker can keep serving the previous build | Versioned precache generated at build time; the new version takes over on the next launch; the host never caches the service worker script |
| Shared links stop matching | Any change to the generator or the technique ladder makes an old seed produce a different puzzle | Generator version in the link, with a clear message for links from an older version. If that proves too limiting, the link can carry the 36 clue digits instead of a seed |

**Open questions**

- [x] Final name and address? Sixes, at sixes.gergodrazsdik.com.
- [x] Should the game work offline after the first visit? Yes, in version 1.0.
- [x] How should several cells be selected on touch: long-press then drag, or a selection toggle? Long-press, then drag.
- [x] Is the hint penalty 30 seconds per hint, as drawn in the design concept? No: 1 minute per hint, and best times mark runs with no hints.
- [x] Should a puzzle be shareable as a link (level plus seed)? Yes.
- [x] English only, or Hungarian as well? Both, from version 1.0. Hint text built from step data makes a second language cheap.

## Milestones

Five steps, each ending in something deployed.

1. **Pipeline first.** Scaffold the Vite, Svelte and TypeScript project, add the workflow, create the Static Web App. Done when a pull request gets a preview URL and `main` deploys a placeholder page.
2. **Engine port.** Move the proof-of-concept engine to TypeScript modules in a worker, with seeded randomness and the engine tests. Done when the generator tests pass for all five levels.
3. **Play screen.** Rebuild the board, keypad, notes, undo, multi-select, colors, hints and animations on the new structure, in the Neon noir design, with all text behind message keys. Done when nothing the proof of concept does is missing.
4. **Game shell.** Home, new game, paused, solved, best times, settings and how to play screens; routing with share links; storage. Done when a solved puzzle shows up in best times after a reload.
5. **Polish and release.** Responsive passes on a phone, a tablet and a desktop; keyboard and screen-reader pass; performance targets measured; service worker and manifest for offline play; Hungarian translation; custom domain sixes.gergodrazsdik.com. This is version 1.0.
