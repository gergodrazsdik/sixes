// SPDX-License-Identifier: GPL-3.0-or-later
// Per level, a batch of seeded puzzles (BRIEF.md, "Quality"): each has exactly one solution by brute
// force, the solver finishes it, its grade lands in the level's band and really needs the band's
// floor, and it can be played to the end by following hints alone.
import { describe, expect, it } from "vitest";
import { LEVELS, countSolutions, generate, hint, solve, type Level } from "../../src/engine";

/** Seeds per level. Hard, the slowest, takes about 0.4 s a puzzle here; the batch stays well under a minute. */
const BATCH = 12;
const CASES = (Object.keys(LEVELS) as Level[]).flatMap((level) =>
  Array.from({ length: BATCH }, (_, i) => ({ level, seed: i + 1 })),
);

describe("seeded puzzles, level by level", () => {
  it.each(CASES)(
    "$level, seed $seed: one solution, graded in the band, playable by hints alone",
    ({ level, seed }) => {
      const p = generate(level, seed);
      const rule = LEVELS[level];

      expect(countSolutions(p.puzzle)).toBe(1);

      const full = solve(p.puzzle);
      expect(full.solved).toBe(true);
      expect(Array.from(full.grid)).toEqual(Array.from(p.solution));
      expect(full.tier).toBe(p.tier);
      expect(p.tier).toBeGreaterThanOrEqual(rule.floor);
      expect(p.tier).toBeLessThanOrEqual(rule.ceil);
      // The floor is really needed: one tier less doesn't finish it.
      if (rule.floor > 1) expect(solve(p.puzzle, rule.floor - 1).solved).toBe(false);

      // Play it with hints only: each hint ends in a placement, and that digit is the solution's.
      const grid = p.puzzle.slice();
      for (let move = 0; grid.includes(0); move++) {
        expect(move, "more moves than empty cells").toBeLessThan(36);
        const steps = hint(grid);
        const last = steps?.at(-1);
        if (!last || !("place" in last)) throw new Error(`no placing hint at move ${String(move)}`);
        const [cell, digit] = last.place;
        expect(grid[cell], `the hint placed into the filled cell ${String(cell)}`).toBe(0);
        expect(digit).toBe(p.solution[cell]);
        grid[cell] = digit;
      }
      expect(Array.from(grid)).toEqual(Array.from(p.solution));
    },
    60_000,
  );
});
