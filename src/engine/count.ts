// SPDX-License-Identifier: GPL-3.0-or-later
// Brute-force solution counter. Not used to build puzzles: only to double-check them (tests).

import { ALL, CELLS, bit, digitsOf, peersOf, pop, type Grid } from "./grid";

/** How many solutions the grid has, counting up to `limit` (2 tells unique from not). */
export function countSolutions(grid: Grid, limit = 2): number {
  const g = grid.slice();
  let n = 0;
  const rec = (): void => {
    // The empty cell with the fewest candidates; the first one on a tie.
    let best = -1;
    let bestMask = 0;
    let bestPop = 9;
    for (let c = 0; c < CELLS; c++) {
      if (g[c]) continue;
      let mask = ALL;
      for (const p of peersOf(c)) {
        const d = g[p];
        if (d) mask &= ~bit(d);
      }
      if (pop(mask) < bestPop) {
        best = c;
        bestMask = mask;
        bestPop = pop(mask);
      }
    }
    if (best < 0) {
      n++;
      return;
    }
    for (const d of digitsOf(bestMask)) {
      g[best] = d;
      rec();
      if (n >= limit) break;
    }
    g[best] = 0;
  };
  rec();
  return n;
}
