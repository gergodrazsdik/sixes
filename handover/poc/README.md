# The proof of concept

A complete, playable 6×6 no-guess sudoku in one HTML file. It is the reference for the engine and for how the game behaves; the look is replaced by [the Neon noir design](../../docs/design.md).

| File | What it is |
| --- | --- |
| `index.html` | The built page: open it in a browser. `template.html` with `engine.js` inlined |
| `engine.js` | The puzzle engine, about 400 lines, no DOM. Works in a browser (`Engine`) and in Node (`require`) |
| `template.html` | The page: markup, styles, input, rendering, effects. `/*__ENGINE__*/` marks where the engine goes |
| `engine-check.js` | The script the engine was verified with: `node engine-check.js` (it generates hundreds of puzzles per level and takes a few minutes) |

## The engine

`engine.js` exports `N`, `CELLS`, `PEERS`, `UNITS`, `TECH`, `TIER_NAMES`, `MAX_TIER`, `LEVELS`, `rowOf`, `colOf`, `boxOf`, `cellName`, `solve`, `hint`, `attempt`, `countSolutions` and `makeState`.

- **Generating.** `attempt(levelKey, rnd)` makes one try: it fills a random valid grid, removes clues while a logic-only solver can still finish, and returns `{ puzzle, solution, clues, tier, counts, level }`, or `null` when the result isn't in the level's band. The caller loops until it gets one (rejection sampling). `rnd` is the random function, so a seeded generator makes it deterministic.
- **Solving and grading.** `solve(grid, maxTier, keepSteps)` applies the cheapest technique that makes progress, again and again. A finished logical solve proves the solution is unique. The grade is the highest tier the solve needed.
- **Hints.** `hint(grid)` returns the steps up to the next placeable digit, each with a `text`. The new engine returns step data and leaves the sentences to `i18n/`.
- **Checking.** `countSolutions(grid)` counts by brute force; the tests use it to confirm exactly one.

Thirteen techniques in six tiers:

| Tier | Name | Techniques |
| --- | --- | --- |
| 1 | Hidden single | last empty cell (full house), hidden single |
| 2 | Naked single | naked single |
| 3 | Locked candidates | pointing, claiming |
| 4 | Pairs and triples | naked pair, hidden pair, naked triple |
| 5 | Wings | X-wing, XY-wing |
| 6 | Chains | turbot fish, W-wing, XY-chain |

Five levels, each a band of tiers the solve must reach and may not exceed:

| Level | Hardest tier needed | Extra rule |
| --- | --- | --- |
| Easy | 1 | at least 16 clues |
| Medium | 2 | |
| Hard | 3 or 4 | |
| Expert | 5 | |
| Master | 6 | |

How many tries a puzzle takes varies a lot by level and by luck: in one seeded run, Easy took 1 try, Expert 23, Master 40, Medium 52 and Hard 597 (about 0.7 s in Node on a server). That spread is why generation runs in a worker and why the next puzzle is generated ahead.

## What the page does

Everything here is to be matched by the new play screen unless the brief or the design says otherwise.

- **Digits and notes.** Select a cell, press a digit. Notes mode (N) toggles pencil marks instead. Placing a digit clears that digit from the notes of the cell's row, column and box. Pressing the cell's own digit again clears it. Erase clears digit and notes.
- **Several cells.** Mouse drag, Ctrl-click, or Shift with the arrow keys. A digit pressed with several cells selected adds that digit as a note to each (or removes it if all have it), without switching to notes mode. Touch has tap-to-select only: long-press and drag is new work.
- **Digit spotlight.** Selecting a cell highlights the other cells with its digit and the notes of that digit. With nothing selected, pressing a digit spotlights it; pressing it again turns that off.
- **Deselect.** A click on the page background, or Esc.
- **Cell colours.** Six colours and "remove", applied to the selected cells; undoable.
- **Undo.** A snapshot of digits, notes and colours before every change (Z, U, Ctrl-Z).
- **Hint.** Explains the next step with the cells it reads and the candidate it removes (H). If the grid holds a wrong digit, Hint points at that first and gives no step: a hint computed from a wrong grid would mislead.
- **Check** marks wrong digits. **Start over** and **Show solution** exist; a revealed puzzle doesn't count as solved.
- **Keyboard.** 1–6, Backspace, Delete or 0 to erase, arrows to move, Shift-arrows to extend the selection.
- **Effects** on a canvas over the board (`makeFx` in `template.html`): region outlines with sparks, in sequence; the digit key's outline when its sixth is placed; the corner-3 firework. [design.md](../../docs/design.md#effects) describes them.
- **Saving.** The whole game object goes to localStorage under `no-guess-6x6.v1` after every change. The new game uses the three versioned documents in the brief and doesn't read this key.

Not in the proof of concept, and required by the brief: seeds and share links, the worker, scores and best times, the hint penalty, the menus, Hungarian, offline.
