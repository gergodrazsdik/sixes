// SPDX-License-Identifier: GPL-3.0-or-later
// The logic-only solver: it always takes the cheapest available step and never guesses. A solve
// that finishes proves the solution is unique; its grade is the highest tier it needed.

import type { Grid } from "./grid";
import { applyStep, makeState, type State } from "./state";
import { MAX_TIER, type Step, type TechId } from "./step";
import { LADDER } from "./techniques";

/** How many steps of each technique a solve took. */
export type TechCounts = Partial<Record<TechId, number>>;

export interface SolveResult {
  /** Every cell filled by logic alone. */
  readonly solved: boolean;
  /** The highest tier the solve needed; 0 if it took no step. */
  readonly tier: number;
  readonly counts: TechCounts;
  /** Every step, in order, when asked for (keepSteps); else empty. */
  readonly steps: readonly Step[];
  /** The grid as far as the solve got. */
  readonly grid: Grid;
}

/** The cheapest step available, using techniques up to maxTier, or null. */
export function nextStep(s: State, maxTier: number = MAX_TIER): Step | null {
  for (const [tier, technique] of LADDER) {
    if (tier > maxTier) break;
    const step = technique(s);
    if (step) return step;
  }
  return null;
}

/** Solve as far as logic with techniques up to maxTier goes. */
export function solve(grid: Grid, maxTier: number = MAX_TIER, keepSteps = false): SolveResult {
  const s = makeState(grid);
  const steps: Step[] = [];
  const counts: TechCounts = {};
  let left = s.v.filter((d) => d === 0).length;
  let tier = 0;
  while (left) {
    const step = nextStep(s, maxTier);
    if (!step) break;
    applyStep(s, step);
    if ("place" in step) left--;
    if (step.tier > tier) tier = step.tier;
    counts[step.tech] = (counts[step.tech] ?? 0) + 1;
    if (keepSteps) steps.push(step);
  }
  return { solved: left === 0, tier, counts, steps, grid: s.v };
}

/** The grade of a position: the highest tier and the techniques a full solve needs. */
export function rate(grid: Grid): { readonly solved: boolean; readonly tier: number; readonly counts: TechCounts } {
  const { solved, tier, counts } = solve(grid);
  return { solved, tier, counts };
}

/**
 * The steps from a position up to and including the next digit that can be placed: eliminations
 * first, then the placement. Null if no technique applies. The grid must hold no wrong digit; the
 * UI checks that first, because a hint computed from a wrong grid would mislead.
 */
export function hint(grid: Grid): Step[] | null {
  const s = makeState(grid);
  const steps: Step[] = [];
  for (let guard = 0; guard < 200; guard++) {
    const step = nextStep(s);
    if (!step) return steps.length ? steps : null;
    steps.push(step);
    if ("place" in step) return steps;
    applyStep(s, step);
  }
  return null;
}
