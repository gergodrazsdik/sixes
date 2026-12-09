// SPDX-License-Identifier: GPL-3.0-or-later
// One generation attempt: fill a random valid grid, then dig clues out while the solver, capped at
// the level's hardest tier, still finishes. Keep the result if the hardest step it needs lands in
// the level's band. Callers loop until an attempt succeeds (rejection sampling); seeding and that
// loop are generate() (T-0010). Every random choice comes from `rnd`, in the proof of concept's
// order, so the same stream always gives the same puzzle.

import { ALL, CELLS, at, bit, digitsOf, peersOf, type Grid } from "./grid";
import { solve, type TechCounts } from "./solver";

export type Level = "easy" | "medium" | "hard" | "expert" | "master";

export interface LevelRule {
  /** The lowest tier the solve must need. */
  readonly floor: number;
  /** The highest tier the solve may use. */
  readonly ceil: number;
  /** Stop digging at this many clues (Easy keeps 16). */
  readonly minClues: number;
}

export const LEVELS: Readonly<Record<Level, LevelRule>> = {
  easy: { floor: 1, ceil: 1, minClues: 16 },
  medium: { floor: 2, ceil: 2, minClues: 0 },
  hard: { floor: 3, ceil: 4, minClues: 0 },
  expert: { floor: 5, ceil: 5, minClues: 0 },
  master: { floor: 6, ceil: 6, minClues: 0 },
};

/** A random number in [0, 1). */
export type Random = () => number;

export interface Attempt {
  readonly level: Level;
  readonly puzzle: Grid;
  readonly solution: Grid;
  readonly clues: number;
  /** The grade: the highest tier the solve needs. */
  readonly tier: number;
  readonly counts: TechCounts;
}

/** Fisher–Yates, from the end, in place. */
function shuffle<T>(items: T[], rnd: Random): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = (rnd() * (i + 1)) | 0;
    const tmp = at(items, i);
    items[i] = at(items, j);
    items[j] = tmp;
  }
  return items;
}

/** A random full grid: each cell, in order, tries its possible digits in random order. */
function randomSolution(rnd: Random): Grid {
  const g = new Uint8Array(CELLS);
  const fill = (c: number): boolean => {
    if (c === CELLS) return true;
    let used = 0;
    for (const p of peersOf(c)) {
      const d = g[p];
      if (d) used |= bit(d);
    }
    for (const d of shuffle(digitsOf(ALL & ~used), rnd)) {
      g[c] = d;
      if (fill(c + 1)) return true;
    }
    g[c] = 0;
    return false;
  };
  fill(0);
  return g;
}

/** One attempt at a puzzle for the level: the puzzle, or null when its grade misses the band. */
export function attempt(level: Level, rnd: Random): Attempt | null {
  const rule = LEVELS[level];
  const solution = randomSolution(rnd);
  const puzzle = solution.slice();
  let clues = CELLS;
  for (const c of shuffle(
    Array.from({ length: CELLS }, (_, i) => i),
    rnd,
  )) {
    if (clues <= rule.minClues) break;
    const keep = at(puzzle, c);
    puzzle[c] = 0;
    if (solve(puzzle, rule.ceil).solved) clues--;
    else puzzle[c] = keep;
  }
  const result = solve(puzzle, rule.ceil);
  if (!result.solved || result.tier < rule.floor) return null;
  return { level, puzzle, solution, clues, tier: result.tier, counts: result.counts };
}
