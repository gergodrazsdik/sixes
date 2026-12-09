// SPDX-License-Identifier: GPL-3.0-or-later
// The messages between the page and the engine worker. Coarse calls only: one request per puzzle or
// hint, never per cell. Every request carries an id, and every response names the request it answers.

import type { Grid, Level, Puzzle, Step } from "../engine";

export type Request =
  /** Make the puzzle for a level and seed. Answered by progress messages, then a puzzle or an error. */
  | { readonly id: number; readonly kind: "generate"; readonly level: Level; readonly seed: number }
  /** The steps up to the next placeable digit. Answered at once, before queued generation continues. */
  | { readonly id: number; readonly kind: "hint"; readonly grid: Grid }
  /** Drop a queued or running generation; it's answered with nothing. */
  | { readonly id: number; readonly kind: "cancel"; readonly target: number };

export type Response =
  /** A generation is under way: how many attempts it has made so far. */
  | { readonly id: number; readonly kind: "progress"; readonly attempts: number }
  | { readonly id: number; readonly kind: "puzzle"; readonly puzzle: Puzzle }
  | { readonly id: number; readonly kind: "hint"; readonly steps: Step[] | null }
  | { readonly id: number; readonly kind: "error"; readonly message: string };
