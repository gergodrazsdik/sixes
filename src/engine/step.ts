// SPDX-License-Identifier: GPL-3.0-or-later
// What one solving step found, as data. The UI turns a step into a sentence (i18n, T-0019), so the
// engine stays language-free; each technique carries the fields its sentence needs.

import type { Unit } from "./grid";

/** The thirteen techniques, cheapest first. */
export type TechId =
  | "fullHouse"
  | "hiddenSingle"
  | "nakedSingle"
  | "pointing"
  | "claiming"
  | "nakedPair"
  | "hiddenPair"
  | "nakedTriple"
  | "xWing"
  | "xyWing"
  | "turbot"
  | "wWing"
  | "xyChain";

/** Each technique's tier, 1 (hidden single) to 6 (chains). A puzzle's grade is the highest tier its solve needs. */
export const TECH_TIER: Readonly<Record<TechId, number>> = {
  fullHouse: 1,
  hiddenSingle: 1,
  nakedSingle: 2,
  pointing: 3,
  claiming: 3,
  nakedPair: 4,
  hiddenPair: 4,
  nakedTriple: 4,
  xWing: 5,
  xyWing: 5,
  turbot: 6,
  wWing: 6,
  xyChain: 6,
};

export const MAX_TIER = 6;

/** [cell, digit]: place the digit in the cell. */
export type Placement = readonly [cell: number, digit: number];
/** [cell, digit]: the digit is no longer a candidate in the cell. */
export type Elimination = readonly [cell: number, digit: number];

interface Base {
  /** The technique's tier (TECH_TIER). */
  readonly tier: number;
  /** The cells the step reads: the placed cell, or the pattern's cells. */
  readonly cells: readonly number[];
}

interface Placing extends Base {
  readonly place: Placement;
}

interface Eliminating extends Base {
  readonly elims: readonly Elimination[];
  /** The digits the step is about. */
  readonly digits: readonly number[];
}

export type Step =
  /** The unit's last empty cell. */
  | (Placing & { readonly tech: "fullHouse"; readonly unit: Unit })
  /** The digit fits only one cell of the unit. */
  | (Placing & { readonly tech: "hiddenSingle"; readonly unit: Unit })
  /** The cell sees every other digit. */
  | (Placing & { readonly tech: "nakedSingle" })
  /** In the box (`unit`), the digit fits only in one line, so it goes from the rest of that line. */
  | (Eliminating & { readonly tech: "pointing"; readonly unit: Unit; readonly line: Unit })
  /** In the line (`unit`), the digit fits only inside one box, so it goes from the rest of that box. */
  | (Eliminating & { readonly tech: "claiming"; readonly unit: Unit; readonly box: Unit })
  /** In the unit, these cells can only hold these digits. */
  | (Eliminating & { readonly tech: "nakedPair" | "nakedTriple"; readonly unit: Unit })
  /** In the unit, these two digits fit only in these two cells. */
  | (Eliminating & { readonly tech: "hiddenPair"; readonly unit: Unit })
  /** In two lines the digit fits only in the same two cross lines. */
  | (Eliminating & {
      readonly tech: "xWing";
      readonly lines: readonly [Unit, Unit];
      readonly cross: readonly [Unit, Unit];
    })
  /** cells = [pivot, wing, wing]; one wing is the digit, whichever the pivot takes. */
  | (Eliminating & { readonly tech: "xyWing"; readonly pivot: number })
  /** cells = [a1, a2, b1, b2]: two strong links in `units`, a2 sees b1, so a1 or b2 is the digit. */
  | (Eliminating & { readonly tech: "turbot"; readonly units: readonly [Unit, Unit] })
  /** cells = [a, p, q, b]: a and b hold {link, digit}; in `unit` link fits only in p and q. */
  | (Eliminating & { readonly tech: "wWing"; readonly link: number; readonly unit: Unit })
  /** cells = the chain, start to end; one end is the digit. */
  | (Eliminating & { readonly tech: "xyChain" });
