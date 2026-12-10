# 0003: A new version takes over between games

- Status: proposed (the maintainer asked for it on 2026-12-11; accepted when they merge it)
- Date: 2026-12-11
- Tracker: T-0038
- Changes: the brief's "Offline and install" section and its "Stale app after a deploy" risk, which say a new deploy takes over on the next launch

## Context

The service worker downloads a new version in the background, and the brief has it take over on the next launch, so it never lands in the middle of a game. On a phone, the next launch can be far away. An installed app that is swiped away often keeps running in the background, so the maintainer had to force-close it to get an update. An app brought back from the background loads no page, so the browser may not even look for a new version.

## Decision

- **Look when the app comes back.** Each time the page becomes visible, it asks the browser to check for a new version (`registration.update()`). Offline, nothing happens.
- **Take over between games.** A waiting version takes over and the page reloads into it when the app moves to Home, its sheets (Settings, How to play) or Best times. The move lands on the screen it was going to, since the reload keeps the address and the history entry. It also takes over when the app goes to the background or comes back while one of those is showing. It never takes over on the play screen, including New game, Paused and Solved.
- **Update now.** While a version waits, Settings' offline card says "new version ready" and offers Update now, which takes over at once.
- **How it takes over:** the page posts `take-over` to the waiting worker, which calls `skipWaiting()`. The page reloads when the new worker controls it (`controllerchange`). The old page's files may no longer be in the new cache, so it doesn't keep running. A page that didn't ask for the switch, such as a game open in another tab, stays as it is, and it reloads at its next move to one of those screens.

## Consequences

- Updates arrive within one visit on a phone, with no force-close.
- A game is never reloaded under the player. If it were, nothing would be lost: the game is saved on every move.
- A move to Home or Best times reloads the page once when an update waits. From the cache, this takes a fraction of a second.
- The browser test plays a release by serving `sw.js` with one more line, which the browser takes as a new version.
