// SPDX-License-Identifier: GPL-3.0-or-later
// The 6×6 grid: cells 0–35 row by row, six rows, six columns and six 2×3 boxes, and digit sets as
// 6-bit masks (bit d-1 for digit d). Ported from the proof of concept's engine.js; the scan orders here are
// the proof of concept's, because they decide which step a technique finds first.

/** A grid of 36 cells, row by row; 0 is empty, 1–6 a digit. */
export type Grid = Uint8Array;

export const N = 6;
export const CELLS = 36;
/** Every digit: the mask 0b111111. */
export const ALL = 0b111111;

/**
 * The value at index i, which must exist. Strict TypeScript can't know it does. Not for hot loops:
 * called on arrays of every kind it can't be inlined; there, read typed arrays with `?? 0`.
 */
export function at<T>(list: ArrayLike<T>, i: number): T {
  const value = list[i];
  if (value === undefined) throw new RangeError(`index ${String(i)} out of range`);
  return value;
}

export const rowOf = (cell: number): number => (cell / 6) | 0;
export const colOf = (cell: number): number => cell % 6;
export const boxOf = (cell: number): number => ((rowOf(cell) / 2) | 0) * 2 + ((colOf(cell) / 3) | 0);

/** The mask of one digit. */
export const bit = (digit: number): number => 1 << (digit - 1);

const POP = Array.from({ length: 64 }, (_, mask) => {
  let n = 0;
  for (let m = mask; m; m >>= 1) n += m & 1;
  return n;
});
/** How many digits a mask holds. (Hot path: direct reads, here and below; masks are 0–63.) */
export const pop = (mask: number): number => POP[mask] ?? 0;

/** The digits in a mask, smallest first. */
export function digitsOf(mask: number): number[] {
  const out: number[] = [];
  for (let d = 1; d <= N; d++) if (mask & bit(d)) out.push(d);
  return out;
}

export type UnitKind = "box" | "row" | "col";

export interface Unit {
  readonly kind: UnitKind;
  /** 0–5: box 0 is the top left, boxes run left to right, then down. */
  readonly index: number;
  readonly cells: readonly number[];
}

function makeUnits(): Unit[] {
  const units: Unit[] = [];
  // In the order a person scans them: boxes, rows, columns.
  for (const kind of ["box", "row", "col"] as const) {
    const of = kind === "box" ? boxOf : kind === "row" ? rowOf : colOf;
    for (let index = 0; index < N; index++) {
      const cells: number[] = [];
      for (let c = 0; c < CELLS; c++) if (of(c) === index) cells.push(c);
      units.push({ kind, index, cells });
    }
  }
  return units;
}

export const UNITS: readonly Unit[] = makeUnits();
export const BOXES: readonly Unit[] = UNITS.slice(0, 6);
export const ROWS: readonly Unit[] = UNITS.slice(6, 12);
export const COLS: readonly Unit[] = UNITS.slice(12, 18);

/** Whether two different cells share a row, a column or a box. */
export const sees = (a: number, b: number): boolean =>
  a !== b && (rowOf(a) === rowOf(b) || colOf(a) === colOf(b) || boxOf(a) === boxOf(b));

const PEERS: readonly (readonly number[])[] = Array.from({ length: CELLS }, (_, a) => {
  const peers: number[] = [];
  for (let b = 0; b < CELLS; b++) if (sees(a, b)) peers.push(b);
  return peers;
});
const NO_PEERS: readonly number[] = [];
/** The cells a cell sees, in cell order. */
export const peersOf = (cell: number): readonly number[] => PEERS[cell] ?? NO_PEERS;
