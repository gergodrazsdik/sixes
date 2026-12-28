# Sixes

Sixes is a 6×6 no-guess sudoku game that runs entirely in the browser. Every puzzle has exactly one solution and can be solved by logic alone, at five levels from Easy to Master. There is no backend and no account: puzzles are generated on the device, and scores stay on it.

It lives at <https://sixes.gergodrazsdik.com>. **Status: version 1.3.** Five levels, notes (fill them all for two minutes, or double-tap a cell's only note to place it), cell colours (several in a cell), a pinned cell that keeps its digit lit while you work elsewhere, Check, and hints that draw their reasoning on the board step by step and can be seen again for free, best times and a day streak, in English and Hungarian. It works on phones, tablets and desktops, plays offline after the first visit, and installs as an app that updates itself between games. Share links open the same puzzle on another device, and Share sends the game to a friend.

To run it: Node 26 (`.nvmrc`) and pnpm (`packageManager` in `package.json`), then `pnpm install` and `just dev`. `just --list` shows the other recipes.

- [docs/BRIEF.md](docs/BRIEF.md): the system design brief
- [docs/design.md](docs/design.md): the Neon noir design
- [docs/TRACKER.md](docs/TRACKER.md): what's open and next
- [AGENTS.md](AGENTS.md): instructions for coding agents

## Contributing

This is a personal project. Issues are welcome; pull requests from outside are not taken, and the repository limits them to collaborators.

## Licence

Copyright © 2026 Gergő Drazsdik.

Sixes is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version. It is distributed in the hope that it will be useful, but without any warranty. See [LICENSE](LICENSE).

The Chakra Petch typeface (Copyright 2018 The Chakra Petch Project Authors) is under the SIL Open Font License 1.1 and comes from [Fontsource](https://fontsource.org/fonts/chakra-petch); the copyright and licence travel in the font files.
