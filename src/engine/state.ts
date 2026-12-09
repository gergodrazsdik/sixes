// SPDX-License-Identifier: GPL-3.0-or-later
// The solving state: the digits placed so far and each empty cell's candidates (a mask).

import { ALL, CELLS, bit, digitsOf, peersOf, type Grid } from "./grid";
import type { Elimination, Step } from "./step";

export interface State {
  /** The digits, 0 for an empty cell. */
  readonly v: Uint8Array;
  /** Each empty cell's candidates; 0 for a filled cell. */
  readonly cand: Uint8Array;
}

/** The state of a grid: every empty cell may hold any digit none of its peers holds. */
export function makeState(grid: Grid): State {
  const v = grid.slice();
  const cand = new Uint8Array(CELLS);
  for (let c = 0; c < CELLS; c++) {
    if (v[c]) continue;
    let mask = ALL;
    for (const p of peersOf(c)) {
      const d = v[p];
      if (d) mask &= ~bit(d);
    }
    cand[c] = mask;
  }
  return { v, cand };
}

/** Apply a step: place its digit (and clear it from the peers' candidates), remove its eliminations. */
export function applyStep(s: State, step: Step): void {
  if ("place" in step) {
    const [cell, digit] = step.place;
    s.v[cell] = digit;
    s.cand[cell] = 0;
    for (const p of peersOf(cell)) s.cand[p] = (s.cand[p] ?? 0) & ~bit(digit);
  }
  if ("elims" in step) for (const [c, d] of step.elims) s.cand[c] = (s.cand[c] ?? 0) & ~bit(d);
}

/** Every candidate in `mask` that the cells still hold, cell by cell, smallest digit first. */
export function elimsFor(s: State, cells: readonly number[], mask: number): Elimination[] {
  const out: Elimination[] = [];
  for (const c of cells) for (const d of digitsOf((s.cand[c] ?? 0) & mask)) out.push([c, d]);
  return out;
}
