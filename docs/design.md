# The Neon noir design

How Sixes looks and why. Sixteen static mockups showed every screen until version 1.0 (they were in `handover/design/`, removed in T-0028; the history has them). This file is the specification they were drawn from, and the built screens follow it; `just screens` shows them.

Treat sizes as intent: if a screen overflows or a label doesn't fit, fix it within these rules and say so in the pull request.

## The idea

A wet night city: a near-black ground with fine diagonal rain, thin luminous lines, and three neon colours that each mean one thing. There is one theme, and it is dark.

| Colour | Means | Used for |
| --- | --- | --- |
| Cyan | structure, and anything you can press | grid lines, borders, buttons, links, progress |
| Magenta | yours | the digits you entered, the selected cell, the level sign, the big titles |
| Amber | time and help | the clock, the hint button and panel, the digit spotlight |

Don't add a fourth accent. The six cell colours are the player's own marks, not part of the palette.

## Tokens

Define these as CSS custom properties in `src/styles/` and use nothing else.

| Token | Value | Use |
| --- | --- | --- |
| `--ground` | `#0A0F14` | page background |
| `--rain` | `repeating-linear-gradient(102deg, rgba(120, 200, 255, 0.055) 0, rgba(120, 200, 255, 0.055) 1px, transparent 1px, transparent 13px)` | laid over the ground on every screen |
| `--panel` | `#101A22` | board, cards, panels, idle keys |
| `--cyan` | `#38E1FF` | structure and controls |
| `--magenta` | `#FF3D9A` | the player's digits, selection, signs |
| `--amber` | `#FFB23E` | time, hints, spotlight |
| `--text` | `#E6F4FF` | body text, clue digits |
| `--muted` | `#8FB8C9` | secondary text, notes |
| `--dim` | `#6C8898` | a digit key whose six are placed |
| `--line` | `rgba(56, 225, 255, 0.5)` | control borders |
| `--line-soft` | `rgba(56, 225, 255, 0.2)` | panel borders, thin grid lines |

Measured contrast: `--text` on `--panel` 15:1 or better, `--muted` on `--ground` 9.0:1 and on `--panel` 8.3:1, `--cyan` on `--panel` 11.2:1, `--magenta` on `--ground` 5.9:1, `--dim` on `--ground` 5.1:1, `--ground` text on a cyan fill 12.3:1 and on an amber fill 10.7:1.

**Type.** Chakra Petch (SIL Open Font License), self-hosted, weights 500, 600 and 700, falling back to `'Trebuchet MS', sans-serif`. Numbers that change use `font-variant-numeric: tabular-nums`. Labels and buttons are uppercase with `letter-spacing: 0.08em`; signs and big titles use `0.12em` to `0.18em`. Body text is sentence case, 14 to 16 px, line height 1.45.

**Shape.** Corners are square everywhere: no border radius. Borders are 1 px, 1.5 px for emphasis, 2 px for signs. Depth comes from glow, never from drop shadows: `0 0 20px rgba(56, 225, 255, 0.3)` around the board, `0 0 18px rgba(56, 225, 255, 0.45)` around the primary button, and a matching `text-shadow` on neon text.

**Spacing.** Phone screens have 20 to 24 px side padding and a 16 px gap between groups. Touch targets are at least 44 px.

## Components

- **Icon button:** 44×44, transparent, 1 px `--line` border, a cyan stroke icon (inline SVG, 2 to 2.6 px stroke, round caps).
- **Level sign:** the level name in magenta, 700 weight, `0.18em` spacing, inside a 2 px magenta border, with a magenta glow outside and inside the box. It is a sign, not a button.
- **Clock:** amber, 600 weight, 30 px, with a soft amber glow.
- **Progress:** a 4 px track of `rgba(56, 225, 255, 0.16)` with a glowing cyan fill, and the count beside it (`12 / 26`).
- **Primary button:** 60 px high, solid cyan, `--ground` text, 700 weight, uppercase, cyan glow. One per screen.
- **Secondary button:** at least 52 px high, `--panel` fill, 1 px `--line` border, `--text` label, optional cyan icon.
- **Panel:** `--panel` fill, 1 px `--line-soft` border.
- **Tag "no hints":** cyan text and a cyan check in a 1 px cyan border, 11 px uppercase.
- **Number tile** (level numbers): a square with a 1.5 px cyan border and a cyan digit; the chosen one is magenta with a glow.
- **Segmented control:** 44 px high, 1 px `--line` border; the chosen segment is solid cyan with `--ground` text.
- **Switch:** a 60×30 track with a 1.5 px cyan border and a square cyan knob. It needs a visible off state: design it with the pull request.

**Control states** (agreed 2026-12-09, from the proposals in #21; tracker Q-0004):

| State | How it looks |
| --- | --- |
| Keyboard focus | A 2 px `--text` outline, 3 px outside the control, on every control. It shows for keyboard focus only (`:focus-visible`), and differs from the cyan lines and the magenta selection |
| Hover | Secondary and icon buttons: the line goes from `--line` to full `--cyan`. Only where the pointer can hover (`@media (hover: hover)`): a touch screen keeps hover on the last control tapped, so Notes looked still on after it was turned off (F-0016) |
| Pressed | Secondary and icon buttons: the `rgba(56, 225, 255, 0.16)` fill of a control that's on (`--cyan-fill`). The primary button drops its glow |
| Disabled | A `--line-soft` line, `--dim` text and icon, no fill and no glow, like a digit key whose six are placed. Disabled Undo is this |
| A view's heading, focused | No ring (T-0025). A new view, or Paused and Solved taking the play screen's place, moves focus to its level-one heading, so a screen reader says where the player is and Tab starts from the top. The heading isn't a control, so it shows nothing |

## The board

A 6×6 grid on `--panel` with a 1.5 px cyan border and the cyan glow. Thin lines between cells are 1 px `rgba(56, 225, 255, 0.2)`; the lines between the six 2×3 boxes are 1.5 px cyan (2 px on desktop). Cells are 57 px high on a phone.

| What | How it looks |
| --- | --- |
| Clue | `--text`, 600 weight, 29 px |
| Your digit | magenta, 500 weight, 29 px, magenta glow. On a coloured cell `#FF9CCB`, so it stays readable |
| Notes | a 3×2 grid of small digits, 11.5 px, `--muted` (15 px on desktop). On a coloured cell `#D2E4EC` |
| Selected cell | fill `rgba(255, 61, 154, 0.2)`, inset 2 px magenta outline |
| Row, column and box of the selected cell | fill `rgba(56, 225, 255, 0.07)` |
| Digit spotlight | cells holding the spotlit digit get `rgba(255, 178, 62, 0.16)`; notes of that digit become amber blocks with `--ground` text, bold |
| Several cells selected | each gets an inset 2 px cyan outline and `rgba(56, 225, 255, 0.16)` |
| Pinned cell | magenta corner brackets, inside the outline a selection adds; spoken "pinned" (T-0047) |
| Long press, before a touch drag selects or a cell is pinned | while a finger rests on a cell, it grows over the 250 ms from no fill to the look of a cell among several selected. Agreed 2026-12-09 (Q-0004); 250 ms in place of the brief's 400 since 2026-12-14 (maintainer, F-0017) |
| Hint | drawn on the board, one step at a time: see "A hint on the board" below |
| Coloured cell | its tint, or its tints as equal regions round its centre (see "Cell colours"), replaces the fill; outlines still apply on top, and a hint's lines are drawn over it (F-0018) |
| Wrong digit, after Check | fill `#582D33` (the red tint), inset 2 px `#FF5A5A` outline (magenta if selected), the digit in `#FF5A5A` with a red glow. The cell flashes `#FF5A5A` at 60% three times in a second, on every Check (not with reduced motion or the Animations setting off). The panel says how many are wrong and the spoken label says "wrong", so colour is not the only signal. Agreed 2026-12-09 (Q-0003) |
| Repeated digit | a digit that repeats one in its row, column or box is `#FF5A5A` with a red glow, at once, without Check |

The spotlight follows the digit pressed while nothing is selected, else the pinned cell's digit, else the selected cell's.

**Pinning a cell** (T-0047). A right click, a long press let go on the cell, or P on the selected cell pins it; the same again takes the pin off, and pinning another cell moves it. The selection doesn't move, so the player can select, note and colour other cells with the pinned digit still in the spotlight. A long press then a drag selects several cells, as before. Esc drops the selection first, then the pin. The pin isn't saved with the game.

**Cell colours.** Six, plus "no colour". The tint is 30% of the hue over `--panel`; the swatch in the picker is 62%, with a 1.5 px border in the hue.

| Name | Hue | Cell tint | Swatch |
| --- | --- | --- | --- |
| Red | `#FF5A5A` | `#582D33` | `#A44245` |
| Orange | `#FF9A3D` | `#58402A` | `#A46933` |
| Yellow | `#FFE14D` | `#58562F` | `#A4953D` |
| Green | `#4DFFA6` | `#225F4A` | `#36A874` |
| Blue | `#4D7DFF` | `#223864` | `#3657AB` |
| Purple | `#B07CFF` | `#403764` | `#7357AB` |

A cell can have several (T-0046). They share it as equal regions round its centre, in the table's order clockwise, the first starting at the bottom-left corner: two meet on the diagonal from the bottom left to the top right.

On every tint, clue digits are at 6.7:1 or better, `#FF9CCB` at 3.9:1 or better (large text) and notes in `#D2E4EC` at 5.7:1 or better. The spoken label of a coloured cell names its colours.

### A hint on the board

Agreed 2026-12-14 (T-0042), after screenshots of every technique; it replaced amber cell fills and amber blocks on candidates, which showed every step at once. The board draws the step the hint panel shows, in two layers measured from the cells and their notes:

- **Under the cells**, so digits and notes stay readable on top: a 2 px dashed amber outline round the unit the step reasons in (1.5 px at half strength for a unit it only mentions); a 2.5 px solid amber line for a strong link (one of the two is the digit) and a 2 px dashed one for a weak link (they see each other, so not both), with arrowheads along an XY-chain; dotted `--paint-red` lines from a candidate it removes to the candidates that remove it; and for a hidden single, a dotted amber beam from each digit that keeps the digit out of the unit's other cells. A line between cells that aren't neighbours bends, links to one side and the red lines to the other, so lines along one row or column don't lie on each other.
- **Over the cells:** a 2 px amber ring (round, filled `rgba(255, 178, 62, 0.12)`) round each candidate the step uses, or round a digit on the board it reads; a `--paint-red` cross on each candidate it removes; a smaller `--muted` cross on one an earlier step of the same hint removed; the cells a beam blocks veiled; and the cell to fill covered, outlined in amber, with the digit in amber.

The cell to fill is selected when the hint's last step is shown, not before.

**A hint alongside the player** (T-0043, agreed 2026-12-14). A hint stays while the player works: selecting cells, the spotlight, notes, other digits and undo leave it up. It ends when its digit is placed, or with the panel's close button (an amber cross at the heading's right); Check's marks still go with the next move. A step is ticked (a check in place of its number on its step button, spoken "done") once the board shows it: its digit placed, or each candidate it removes gone from notes the player keeps in that cell. A hint opens at its first step not done, and when the player's move finishes the step shown, it moves to the next, without moving the selection. Hint while a hint is shown goes to its next step, free.

## Keys and tools

**Digit keys**, a row of six on a phone (58 px high), 3×2 in landscape and on desktop (74 px high). Each shows the digit and how many are still to place.

| State | How it looks |
| --- | --- |
| Idle | `--panel`, 1 px `rgba(56, 225, 255, 0.55)` border, cyan digit, caption `×2` in `--muted` |
| Spotlit | fill `rgba(255, 178, 62, 0.12)`, 1.5 px amber border, amber digit and caption |
| All six placed | no fill, 1 px `--line-soft` border, `--dim` digit, a check in place of the caption |

Notes mode and a selection of several cells leave the keys as they are: the lit Notes tool shows the mode. The mockups' `NOTE` caption was dropped on 2026-12-09.

**Tools**, six in a row on a phone (56 px high), 3×2 in landscape (74 px), two columns of wide buttons on desktop (52 px, icon, label, and the shortcut in a small box at the right): Undo (Z), Erase (Del), Notes (N), Color, Check (C), Hint (H). Tools are outlined (1 px `rgba(56, 225, 255, 0.35)`, cyan icon, `--text` label, 10.5 px uppercase on a phone). **Hint is the one solid amber button.** A tool that is on (Notes, or Color while its popup is open) has a 1.5 px cyan border and `rgba(56, 225, 255, 0.16)` fill.

**Colour popup.** Color opens a panel over the digit keys (`--panel`, 1.5 px cyan border, cyan glow): six swatches and "no colour", seven across on a phone; four across with a closing check button in landscape. Picking a colour adds it to the selected cells; its swatch is ticked (`--text` on a chip of `--ground`) while they all have it, and picking it then takes it off. "No colour" takes them all off (T-0046).

**Fill notes** (T-0041; agreed 2026-12-14 from three placements shown as screenshots). A help, not a tool, so it sits apart from the tools: a full-width outlined button at the top of the footer's place (48 px, the tools' 1 px `rgba(56, 225, 255, 0.35)` line, cyan icon of a cell's 3×2 notes, `--text` label, 12 px uppercase), "FILL NOTES" with its cost "+2 MIN" in amber. On desktop it's 52 px and 14 px, label at the left and the shortcut (F) at the right, as the tools' list. The hint, Check and Solved panels and the selection bar take its place while they show. It notes in every empty cell the digits its row, column and box don't hold yet, replacing the player's notes, adds two minutes to the clock, and counts as a hint in the scores. Solved shows it on a line of its own ("Fill notes ×1", `+02:00`) and drops "No hints" when it was used.

**A cell's only note** (T-0040). A double tap or double click on an empty cell whose notes hold one digit puts that digit in.

**Past hints** (T-0043). Once the game has had a hint, an outlined Past hints button with their count sits beside Fill notes (the same look, a cyan hint icon, the count in `--muted`). It shows the newest past hint again, free: the panel's heading says "Past hint · technique" with no penalty tag, and a row under it reads "Hint 2 of 3" between amber ‹ and › buttons that step through the others. The engine makes a past hint again from the board it was given for, which the saved game keeps (`sixes.game` schema 3), so past hints come back after a reload. A past hint stays until it's closed.

**Selection bar.** With several cells selected, a bar appears under the tools: `rgba(56, 225, 255, 0.08)` fill, 1 px cyan border, "3 cells selected", one line of help, and a Clear button.

**Hint panel.** `--panel`, 1 px amber border, soft amber glow. Heading "Hint · technique name" in amber, a `+01:00` tag at the right, then the explanation in `--text`. A hint of several steps (T-0042) shows one at a time: a row of 44 px numbered step buttons (the shown one amber with an amber fill, earlier ones `--dim`) and Next step at the right, then that step's sentence led by its technique's name in bold. Under the sentence, a key in 12 px `--muted` names only the symbols that step draws ("used", "one of the two", "not both", "ruled out", "keeps it out", "ruled out before"); How to play lists them all with a sentence each. With the key, a hint of several steps can be a little taller than a phone's screen; the page scrolls and the board stays in view. On a phone it sits under the tools; on desktop in the right column. The minute is added to the clock as soon as the hint is taken, so the clock always shows the score so far.

**Check and Solved panels.** Agreed 2026-12-09 (Q-0004): the hint panel's shape in cyan (1 px `--cyan` border, soft cyan glow, cyan heading). Check says how many cells are left, or turns red (`#FF5A5A` border, glow and heading) and says how many digits are wrong. Solved says the time; the Solved screen replaces it in T-0023.

**Generating a puzzle.** Agreed on 2026-12-09 (tracker Q-0004). While the worker makes the puzzle, the board's place shows the empty board, unlit: a 1.5 px `--line-soft` border with no glow, `--line-soft` lines between the boxes and `rgba(56, 225, 255, 0.08)` between cells. A 2 px cyan line with a cyan glow and a fading trail above it sweeps down the board every 2.2 s. In the middle, a plate (`--panel`, 1 px `--line-soft` border) holds "MAKING A PUZZLE" in cyan, 13 px uppercase, which flickers on once like a neon tube and then breathes its glow, and under it the tries so far in `--muted`. With reduced motion, or the Animations setting off (T-0023), the lines and a steady title stay and nothing moves. When the puzzle is ready (the maintainer's idea, T-0030), the board takes the plate's place and the sweep goes on over it from where it was, to the bottom, once. A board that appears without a wait (a resumed game, or a puzzle made at once) sweeps once from the top. Not after a pause (F-0019), nor with motion reduced or off.

## Screens

Phone first (390×844), then landscape (844×390) and desktop (1280×800 and up). The mockup numbers below (`01` to `16`) name the screens; the screenshots of `just screens` show them now.

| Screen | Mockup | Notes |
| --- | --- | --- |
| Home | `01-home`, `02-home-hu` | offline tag, language button, share (T-0037), settings; a 3×2 box of neon digit tiles; "SIXES" as a magenta sign; Continue card with progress; New game (primary); Best times and How to play. A faint skyline sits behind the top half, masked to fade out. The Hungarian one checks that longer words fit |
| New game | `03-new-game` | five level cards with a number tile, one line on the trick the level needs, and the best time; the chosen card is magenta. Primary button starts the puzzle |
| Play | `04-play` | home, level sign, clock, pause; progress; board; digit keys; tools; one footer line |
| Play, cells selected | `05-…` | selection bar and the colour popup |
| Play, hint | `06-play-hint` | hint panel in place of the footer |
| Play, completion | `07-…` | one frame of a finished row's outline and of the digit key's |
| Play, corner 3 | `08-…` | one frame of the firework |
| Paused | `09-paused` | "PAUSED" and the clock in amber; the grid is hidden while the clock is stopped; Resume (primary), Start over, Copy link to this puzzle, Show solution, and a line saying that Show solution ends the game without a score |
| Solved | `10-solved` | lit digit tiles; "SOLVED" sign; "New best on Hard"; time, hint penalty, final time; the techniques the solve needed; Next puzzle (primary), Change level, Best times, Copy link |
| Best times | `11-best-times` | two totals; one row per level with best time and a "no hints" tag or the hint count; recent games |
| Settings | `12-settings` | language (English, Magyar), animations switch, offline status and version, How to play, Share, Source code, Author |
| How to play | `13-how-to-play` | the rule with a sample box, "no guessing", and one line per tool |
| Play, landscape | `14-…`, `15-…` | board at the left at full height; the top bar, the keys (3×2), the tools (3×2) and the footer or selection bar at the right |
| Play, desktop | `16-play-desktop-hint` | wordmark, level sign, clock and pause at the left of the top bar; Copy link, Best times and New game at the right; board at the left (up to 620 px); progress, keys, tools, hint panel and a shortcuts line at the right |

The mockups' "Wrong digits found" line on Paused and "Wrong digits" line on Solved were dropped on 2026-12-09 (tracker Q-0006): nothing counts them.

On a phone, Copy link lives on Paused and Solved, so that six-letter level names fit the top bar; on desktop it is in the top bar.

The play screen has three layouts (T-0024; `src/ui/play/layout.svelte.ts`):

- **Column**, held upright below 1024 px: 04's single column. On a tablet the column is up to 600 px wide, so the board is up to 560 px and centred.
- **Side**, held sideways below 1024 px (phones, and tablets, which have no mockup): 14 and 15. The board is at the left, as tall as the screen and at most 560 px, and leaves the panel at least 314 px. The panel holds the bar, the progress, the keys and the tools side by side (3×2 each, 74 px keys), and the footer or the selection bar at the bottom. A hint is taller than the footer's place: the page scrolls a little and the board stays in view.
- **Wide**, 1024 px and up: 16. The board is at the left, up to 620 px and short enough to sit below the bar. The panel at the right is 320 to 440 px wide. The bar's Copy link is labelled "Copy link". The tools show their keys (Z, Del, N, C, H; Color has none). The footer line gives way to the line on the shortcuts.

The other screens stay one centred column in every layout, scrolling when held sideways. On phones shorter than the mockups' 844 px (T-0032), New game's cards and gaps tighten below 860 px of height, and the play screen's gaps below 820 px, so Start and a hint stay on screen. How to play and Best times may scroll. The installed app opens full screen (the manifest's `display`), falling back to standalone.

## Effects

All effects draw on a canvas laid over the board (and one over the digit keys), never in the DOM. They are off when the system asks for reduced motion or the Animations setting is off; then a finished outline may still glow once without sparks.

The proof of concept had the working code (`makeFx`, [proof-of-concept.md](proof-of-concept.md)). The outlines below are its behaviour; the firework is a newer version of its own.

- **Finished row, column, box or grid:** the region's outline glows once (about 0.8 s, 3 px line) and sheds small sparks outwards from its edge, about one per 28 px of perimeter and at least 12. When one digit finishes several regions they play in sequence, 0.62 s apart: rows and columns first, then the box, then the whole grid if the puzzle is solved. The whole-grid version is bigger: a 5 px line, 90 sparks, 1.35 times as long.
- **A digit's sixth placement:** the same outline and sparks around that digit's key.
- **A finished row that reads 1 to 6 left to right, a column top to bottom, or a box left to right and then top to bottom** (the maintainer's idea, T-0029; agreed on 2026-12-10, ascending only; the box added on 2026-12-16, T-0045): as its outline starts, its digits light up one after another from 1 to 6, 0.1 s apart. Each is drawn over its own digit in amber with an amber glow, on an amber wash over its cell at 16%, rising in 0.1 s and fading in 0.4 s, so the run lasts about as long as the outline. Not with reduced motion or the Animations setting off.
- **A 3 placed in an empty corner cell: a firework.** Agreed on 2026-12-09 after a motion preview; it extends the proof of concept's cone of eleven shells, which had plain line rockets and sixteen sparks each.
  - **Rockets:** nineteen in three depth layers, each with a depth z: eleven near (z 0 to 0.3) and eight far (z 0.45 to 1). They fly from the cell in a narrow cone aimed at the centre of the grid (±0.2 rad, up to 60% wider with depth), in three waves 0.13 s apart (far ones up to 0.22 s later), easing out. Each flight lasts 0.47 to 0.64 s, 10% slower than the proof of concept, and up to 30% longer with depth. A rocket bursts when it has gone 84% to 102% of the way to the centre, up to 22% less with depth.
  - **Trail:** the rocket's last 0.12 s of path, from transparent at the tail to full at the head, its width growing from 45% to 100%.
  - **Smoke:** soft puffs of the rocket's colour every 28 ms along its path, at 20% opacity, growing 34 px a second, gone in 0.3 to 0.5 s. A third of the sparks leave smaller puffs (14%, gone in 0.22 to 0.36 s) during the first 60% of their life.
  - **Burst:** twenty-six sparks per rocket, 20% more than the proof of concept with depth, flung out and falling as in the proof of concept, as short streaks.
  - **Depth:** size times (1 − 0.45z), opacity times (1 − 0.55z), the burst's reach times (1 − 0.45z). The far layers draw first and are softer: drawn at half and about a quarter of the resolution and scaled up, never with a canvas blur filter, which is far too slow on phones. Each colour's smoke puff is drawn once and stamped.
  - Tried and dropped: a sideways jitter along the path, and asterisk-shaped sparks.

Colours here: outlines and their sparks in cyan with amber and `--text` glints; the whole-grid outline may use amber; firework rockets cycle amber, magenta and cyan, and a third of each burst's sparks are `--text` glints.

## Not drawn yet

These states have no mockup. Each was proposed in its pull request with a screenshot and agreed by the maintainer: on 2026-12-10 (tracker Q-0004) unless an item gives another date. A new one is proposed the same way.

- "Link copied" feedback (T-0023): the button's label becomes "Link copied" and its icon a check, for two seconds; a screen reader hears it.
- The switch's off state (T-0023): the knob at the left in `--dim`, a `--line` border, no fill and no glow.
- A share link from an older generator version (T-0021: a panel in the board's place, with a button for a new puzzle of the same level), and the first-run state of Home (no game to continue; T-0022: the Continue card is left out) and Best times (nothing solved; T-0023: zeros, every level "Not solved yet" with Try it, and a line in place of the recent games).
- After Show solution (T-0023): the board shows the solution, the tools that change it are off, and a cyan panel in the footer's place says the game ended without a score, with New game.
- When Solved appears (T-0023): 2.4 s after the last digit, so its outlines and firework play first; 0.6 s with reduced motion or the Animations setting off. Without a previous best, Solved shows neither "New best" nor "Previous best". Only the hardest technique's chips are amber, and none when the solve needed one tier only.
- The day streak on Home (Q-0005; T-0022): under the tagline, a tag like the offline one (`--ground`, 1 px `--line-soft` border, `--muted` 12 px uppercase) saying "3 days in a row", from two days on and while the last solve was today or yesterday.
- Offline (T-0027). Home's "Ready offline" tag (01) shows once the service worker has cached the app, and nothing shows before. Settings' card (12) has three states:
  - **Ready:** as drawn, "Version 1.0 · up to date". When a newer version has downloaded, it says "new version ready" instead, and an Update now button (secondary, 48 px, the restart icon) spans the card under the text. It takes over at once; otherwise the new version takes over between games (T-0038, ADR 0003; agreed 2026-12-11).
  - **Getting ready for offline play:** while the app is cached.
  - **Offline play isn't available here:** in a browser without service workers, or where registration is refused.

  The last two have the panel's fill and `--line-soft` border, and the check's square is an empty `--line` outline. Their second line is the version alone.
- Resetting the best times (the maintainer's request, T-0033):
  - Once anything is recorded, Best times has a quiet text button under the recent games, "Reset best times", in `--muted` with an underline.
  - It opens a dialog: a panel with a 1 px `--paint-red` border and a soft red glow, over an 80% `--ground` backdrop. The title is in `--paint-red`, and the text says what goes and what stays.
  - The buttons are Cancel (secondary) and Reset, which has the secondary button's shape in `--paint-red`. Esc cancels.
  - Reset clears the levels, the recent games and the day streak, but not the game in progress. The page then shows the empty state, and focus goes to its heading.
- The link preview (T-0034): `public/og-image.png`, 1200×630. Home's six tiles, the SIXES sign and the tagline sit on the ground with its rain, and `just icons` draws it. Home's tab reads "Sixes · 6×6 no-guess sudoku", so the game's name and what it is show in search results. Other views keep "Best times · Sixes".
- Settings' links (T-0035, T-0037): two by two. How to play and Share, then Source code and Author ("Készítő"), which both open in a new tab. Author opens gergodrazsdik.com.
- Share (T-0037; agreed 2026-12-11): on Home, an icon button with the share icon (three linked nodes) between the language button and Settings, spoken "Share Sixes"; in Settings, a secondary button "Share" with the same icon. Both open the system's share sheet with the game's address. Where the browser has none, the address is copied and the button says so for two seconds, as Copy link does: the icon becomes a check, and a screen reader hears "Link copied". Settings' button label becomes "Link copied"; under Home's icon button a tag like the offline one (`--ground`, 1 px `--line-soft` border, `--muted` 12 px uppercase) says it, right-aligned to the button.
- The app icon (Q-0011; agreed 2026-12-10): a magenta neon 6 in Chakra Petch 700, in a cyan-lined tile (3% of the size) on `--ground`, both glowing like Home's tiles. The tile sits 10% in from the edges (12% for the Apple touch icon, 3% for the 32 px favicon). The maskable icon sits 22% in, inside the safe circle. `just icons` draws them.
