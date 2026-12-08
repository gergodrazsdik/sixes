# Neon noir mockups

Sixteen static HTML pages, one per screen or state. They are markup and inline styles only: nothing is interactive except the links between screens. Open a file in a browser at the viewport it was drawn for, or screenshot it with Playwright at that size.

The specification is [docs/design.md](../../docs/design.md); where a mockup and it differ, it wins. **These pages were generated and never rendered by their author**, so a label that doesn't fit or a group that overflows is a mistake in the mockup, not a decision (tracker F-0004).

They load Chakra Petch from Google Fonts, which is fine for a mockup opened by hand. The game itself hosts the font.

| File | Viewport | Shows |
| --- | --- | --- |
| `01-home.html` | 390×844 | Home |
| `02-home-hu.html` | 390×844 | Home in Hungarian, to check longer words |
| `03-new-game.html` | 390×844 | The five levels, Hard chosen |
| `04-play.html` | 390×844 | Play: a cell selected, digit 2 spotlit, notes, five coloured cells |
| `05-play-cells-selected-color-popup.html` | 390×844 | Three cells selected, the colour popup open, the selection bar |
| `06-play-hint.html` | 390×844 | A hint (turbot fish) on a Master puzzle: the cells it reads, the cell it changes, the panel |
| `07-play-row-and-digit-completed.html` | 390×844 | One frame of the effects: row 5 just finished, and the sixth 5 placed |
| `08-play-corner-3-firework.html` | 390×844 | One frame of the firework from the bottom right corner. A different puzzle from the others, so that the corner can hold a 3 |
| `09-paused.html` | 390×844 | Paused |
| `10-solved.html` | 390×844 | Solved, with one hint used and a new best |
| `11-best-times.html` | 390×844 | Best times and recent games |
| `12-settings.html` | 390×844 | Settings |
| `13-how-to-play.html` | 390×844 | How to play |
| `14-play-landscape.html` | 844×390 | Play on a phone held sideways |
| `15-play-landscape-color-popup.html` | 844×390 | The same with three cells selected and the colour popup |
| `16-play-desktop-hint.html` | 1280×800, fluid | Play on desktop with the hint shown |

The puzzle state is the same in every play screen but `08`, so the screens can be compared: clues in white, the player's digits in magenta.

The numbers and names in the screens are sample data (times, counts, "37 puzzles solved"); the texts are the proposed English wording and go into the message catalogue.
