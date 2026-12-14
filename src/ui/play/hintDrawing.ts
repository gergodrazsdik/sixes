// SPDX-License-Identifier: GPL-3.0-or-later
// What a hint's step draws over the board (docs/design.md, "The board"): the units it reasons in,
// the candidates it reads, the links between them, the candidates it removes and the digit it
// places. Pure: shapes by cell and digit; HintOverlay.svelte measures where they are and draws them.

import { CELLS, boxOf, colOf, rowOf, type Step, type Unit } from "../../engine";
import { valueAt, type Position } from "../../game/position";

/** A candidate: a digit in a cell, drawn where the cell's note for it sits. */
export type Spot = readonly [cell: number, digit: number];

export type Shape =
  /** A unit the step reasons in (main), or one it mentions on the side (faint). */
  | { readonly kind: "unit"; readonly cells: readonly number[]; readonly faint: boolean }
  /** A candidate the step reads. */
  | { readonly kind: "ring"; readonly spot: Spot }
  /** A digit on the board the step reads (a whole cell). */
  | { readonly kind: "cellRing"; readonly cell: number }
  /**
   * A link between two candidates: strong (one of the two is true; solid) or weak (they see each
   * other, so not both; dashed). An arrow points the way a chain is read.
   */
  | { readonly kind: "link"; readonly from: Spot; readonly to: Spot; readonly strong: boolean; readonly arrow: boolean }
  /** A candidate the step removes, and the candidates that remove it (dotted lines to them). */
  | { readonly kind: "elim"; readonly spot: Spot; readonly by: readonly Spot[] }
  /** A candidate an earlier step of the same hint removed. */
  | { readonly kind: "done"; readonly spot: Spot }
  /** The digit the step places. */
  | { readonly kind: "place"; readonly spot: Spot }
  /** A digit on the board keeps the digit out of these cells (dotted beam, cells veiled). */
  | { readonly kind: "beam"; readonly from: number; readonly cells: readonly number[] };

const bit = (digit: number): number => 1 << (digit - 1);
const sees = (a: number, b: number): boolean =>
  a !== b && (rowOf(a) === rowOf(b) || colOf(a) === colOf(b) || boxOf(a) === boxOf(b));

const unitCells = (kind: Unit["kind"], index: number): number[] => {
  const of = kind === "box" ? boxOf : kind === "row" ? rowOf : colOf;
  return Array.from({ length: CELLS }, (_, c) => c).filter((c) => of(c) === index);
};

/** Each cell's candidates from the digits on the board, as masks: what the engine reasons from. */
export function candidates(p: Position): number[] {
  return Array.from({ length: CELLS }, (_, c) => {
    if (valueAt(p, c)) return 0;
    let mask = 0b111111;
    for (let o = 0; o < CELLS; o++) if (sees(c, o) && valueAt(p, o)) mask &= ~bit(valueAt(p, o));
    return mask;
  });
}

const digitsIn = (mask: number): number[] => [1, 2, 3, 4, 5, 6].filter((d) => mask & bit(d));

/**
 * The shapes for step `index` of a hint given for the position: the step itself, and what the
 * steps before it removed. Candidates are the engine's, from the digits, less those removals.
 */
export function drawStep(steps: readonly Step[], index: number, p: Position): Shape[] {
  const cand = candidates(p);
  const shapes: Shape[] = [];
  for (const before of steps.slice(0, index)) {
    if ("place" in before) continue;
    for (const [cell, digit] of before.elims) {
      cand[cell] = (cand[cell] ?? 0) & ~bit(digit);
      shapes.push({ kind: "done", spot: [cell, digit] });
    }
  }
  const step = steps[index];
  if (!step) return shapes;
  const has = (cell: number, digit: number): boolean => ((cand[cell] ?? 0) & bit(digit)) !== 0;
  const unit = (u: Unit, faint = false): void => {
    shapes.push({ kind: "unit", cells: unitCells(u.kind, u.index), faint });
  };
  const ring = (cell: number, digit: number): void => {
    if (has(cell, digit)) shapes.push({ kind: "ring", spot: [cell, digit] });
  };
  const ringAll = (cell: number): void => {
    for (const d of digitsIn(cand[cell] ?? 0)) ring(cell, d);
  };
  const link = (from: Spot, to: Spot, strong: boolean, arrow = false): void => {
    shapes.push({ kind: "link", from, to, strong, arrow });
  };
  /** The removals, each with dotted lines to the candidates in `ends` it sees. */
  const elims = (ends: readonly Spot[] = []): void => {
    if ("place" in step) return;
    for (const [cell, digit] of step.elims)
      shapes.push({
        kind: "elim",
        spot: [cell, digit],
        by: ends.filter(([c, d]) => d === digit && sees(c, cell)),
      });
  };

  switch (step.tech) {
    case "fullHouse":
      unit(step.unit);
      break;
    case "hiddenSingle": {
      unit(step.unit);
      // The digits that keep it out of the unit's other empty cells: each blocks the ones it sees.
      const [target, digit] = step.place;
      let open = unitCells(step.unit.kind, step.unit.index).filter((c) => c !== target && !valueAt(p, c));
      const blockers = Array.from({ length: CELLS }, (_, c) => c).filter((c) => valueAt(p, c) === digit);
      // Fewest beams: take the blocker that covers most of what's left, until none is left.
      while (open.length) {
        const best = blockers
          .map((b) => ({ b, cells: open.filter((o) => sees(b, o)) }))
          .reduce((x, y) => (y.cells.length > x.cells.length ? y : x), { b: -1, cells: [] as number[] });
        if (!best.cells.length) break;
        shapes.push({ kind: "cellRing", cell: best.b });
        shapes.push({ kind: "beam", from: best.b, cells: best.cells });
        open = open.filter((o) => !best.cells.includes(o));
      }
      break;
    }
    case "nakedSingle": {
      // One digit for each the cell sees: in its row, its column or its box.
      const cell = step.place[0];
      const ringed = new Set<number>();
      for (let c = 0; c < CELLS; c++) {
        const v = valueAt(p, c);
        if (v && sees(cell, c) && !ringed.has(v)) {
          ringed.add(v);
          shapes.push({ kind: "cellRing", cell: c });
        }
      }
      break;
    }
    case "pointing":
      unit(step.unit);
      unit(step.line, true);
      for (const c of step.cells) for (const d of step.digits) ring(c, d);
      elims();
      break;
    case "claiming":
      unit(step.unit);
      unit(step.box, true);
      for (const c of step.cells) for (const d of step.digits) ring(c, d);
      elims();
      break;
    case "nakedPair":
    case "nakedTriple":
      unit(step.unit);
      for (const c of step.cells) ringAll(c);
      elims();
      break;
    case "hiddenPair":
      unit(step.unit);
      for (const c of step.cells) for (const d of step.digits) ring(c, d);
      elims();
      break;
    case "xWing": {
      const d = step.digits[0] ?? 0;
      unit(step.lines[0]);
      unit(step.lines[1]);
      // The digit's two places in each line: one of them is it.
      for (const line of step.lines) {
        const [a, b] = step.cells.filter((c) => line.cells.includes(c));
        if (a !== undefined && b !== undefined) link([a, d], [b, d], true);
      }
      for (const c of step.cells) ring(c, d);
      elims(step.cells.map((c): Spot => [c, d]));
      break;
    }
    case "xyWing": {
      const [pivot, w1, w2] = step.cells;
      if (pivot === undefined || w1 === undefined || w2 === undefined) break;
      const z = step.digits[0] ?? 0;
      for (const c of [pivot, w1, w2]) ringAll(c);
      // The pivot shares one digit with each wing: whichever the pivot is, one wing is z.
      for (const w of [w1, w2]) {
        const shared = digitsIn((cand[pivot] ?? 0) & (cand[w] ?? 0))[0];
        if (shared !== undefined) link([pivot, shared], [w, shared], false);
      }
      elims([
        [w1, z],
        [w2, z],
      ]);
      break;
    }
    case "turbot": {
      const [a1, a2, b1, b2] = step.cells;
      if (a1 === undefined || a2 === undefined || b1 === undefined || b2 === undefined) break;
      const d = step.digits[0] ?? 0;
      unit(step.units[0], true);
      unit(step.units[1], true);
      for (const c of [a1, a2, b1, b2]) ring(c, d);
      link([a1, d], [a2, d], true);
      link([a2, d], [b1, d], false);
      link([b1, d], [b2, d], true);
      elims([
        [a1, d],
        [b2, d],
      ]);
      break;
    }
    case "wWing": {
      const [a, pp, q, b] = step.cells;
      if (a === undefined || pp === undefined || q === undefined || b === undefined) break;
      const d = step.digits[0] ?? 0;
      unit(step.unit, true);
      ringAll(a);
      ringAll(b);
      ring(pp, step.link);
      ring(q, step.link);
      link([a, step.link], [pp, step.link], false);
      link([pp, step.link], [q, step.link], true);
      link([q, step.link], [b, step.link], false);
      elims([
        [a, d],
        [b, d],
      ]);
      break;
    }
    case "xyChain": {
      const chain = step.cells;
      const z = step.digits[0] ?? 0;
      const first = chain[0];
      const last = chain.at(-1);
      if (first === undefined || last === undefined) break;
      for (const c of chain) ringAll(c);
      // Read from the first cell: if it isn't z it's its other digit, which the next cell then
      // isn't, so that cell is its other digit, and so on to the last cell, which is then z.
      let out = digitsIn((cand[first] ?? 0) & ~bit(z))[0] ?? 0;
      link([first, z], [first, out], true, true);
      for (let i = 1; i < chain.length; i++) {
        const prev = chain[i - 1] ?? 0;
        const cell = chain[i] ?? 0;
        link([prev, out], [cell, out], false, true);
        const next = digitsIn((cand[cell] ?? 0) & ~bit(out))[0] ?? 0;
        link([cell, out], [cell, next], true, true);
        out = next;
      }
      elims([
        [first, z],
        [last, z],
      ]);
      break;
    }
  }
  if ("place" in step) shapes.push({ kind: "place", spot: step.place });
  return shapes;
}

/** The symbols a key explains (HintKey.svelte), in the order it lists them. */
export const KEY_ITEMS = ["unit", "ring", "strong", "weak", "elim", "beam", "done", "place"] as const;
export type KeyItem = (typeof KEY_ITEMS)[number];

/** The symbols the shapes use, for the key under a hint. */
export function keyItems(shapes: readonly Shape[]): KeyItem[] {
  const used = new Set<KeyItem>();
  for (const shape of shapes) {
    if (shape.kind === "link") used.add(shape.strong ? "strong" : "weak");
    else if (shape.kind === "cellRing") used.add("ring");
    else used.add(shape.kind);
  }
  return KEY_ITEMS.filter((item) => used.has(item));
}
