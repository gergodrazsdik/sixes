// SPDX-License-Identifier: GPL-3.0-or-later
// A position on the board: the clues, every cell's digit, the player's notes and cell colours.
// Immutable: each
// move returns a new position (or the same one if nothing changed), so undo keeps old positions.
// The rules are the proof of concept's (template.html, enter(); docs/proof-of-concept.md).

import { CELLS, boxOf, colOf, rowOf, type Grid } from "../engine";

export interface Position {
  /** The puzzle's clues: 0 for a cell the player fills. */
  readonly clues: Grid;
  /** Every cell's digit, clues included; 0 for empty. */
  readonly values: Grid;
  /** Each cell's notes as a mask: bit d-1 for digit d. Only empty cells have notes. */
  readonly notes: Uint8Array;
  /**
   * Each cell's colours as a mask: bit n-1 for colour n, 1 to 6 for COLORS (src/ui/play/colors.ts).
   * Clues can be coloured.
   */
  readonly colors: Uint8Array;
}

/** How many colours there are; a cell can take any of them together. */
export const COLOR_COUNT = 6;

const bit = (digit: number): number => 1 << (digit - 1);

/** Whether two different cells share a row, a column or a box. */
export const sees = (a: number, b: number): boolean =>
  a !== b && (rowOf(a) === rowOf(b) || colOf(a) === colOf(b) || boxOf(a) === boxOf(b));

/** The position at the start of a puzzle: its clues and nothing else. */
export function startPosition(puzzle: Grid): Position {
  return { clues: puzzle.slice(), values: puzzle.slice(), notes: new Uint8Array(CELLS), colors: new Uint8Array(CELLS) };
}

export const isClue = (p: Position, cell: number): boolean => (p.clues[cell] ?? 0) !== 0;
export const valueAt = (p: Position, cell: number): number => p.values[cell] ?? 0;
export const notesAt = (p: Position, cell: number): number => p.notes[cell] ?? 0;
export const colorsAt = (p: Position, cell: number): number => p.colors[cell] ?? 0;
export const hasNote = (p: Position, cell: number, digit: number): boolean => (notesAt(p, cell) & bit(digit)) !== 0;

/** The digits a cell's notes hold, smallest first. */
export function noteDigits(p: Position, cell: number): number[] {
  const out: number[] = [];
  for (let d = 1; d <= 6; d++) if (hasNote(p, cell, d)) out.push(d);
  return out;
}

/** Whether the cell has the colour (1 to 6). */
export const hasColor = (p: Position, cell: number, color: number): boolean => (colorsAt(p, cell) & bit(color)) !== 0;

/** How many cells hold the digit. */
export function countOf(p: Position, digit: number): number {
  let n = 0;
  for (const v of p.values) if (v === digit) n++;
  return n;
}

/** How many of the puzzle's empty cells the player has filled, and how many there are. */
export function progress(p: Position): { readonly filled: number; readonly total: number } {
  let filled = 0;
  let total = 0;
  for (let c = 0; c < CELLS; c++) {
    if (isClue(p, c)) continue;
    total++;
    if (valueAt(p, c)) filled++;
  }
  return { filled, total };
}

/**
 * A digit pressed with these cells selected. One cell outside notes mode: put the digit there (or
 * clear the cell if it already holds it), clear the cell's notes, and remove the digit from the
 * notes of every cell it sees. Notes mode, or several cells: add the digit as a note to every
 * selected empty cell, or remove it if all of them have it. Clues never change.
 */
export function enterDigit(p: Position, cells: readonly number[], digit: number, notesMode: boolean): Position {
  const picked = cells.filter((c) => !isClue(p, c));
  const first = picked[0];
  if (first === undefined) return p;
  if (notesMode || cells.length > 1) {
    const open = picked.filter((c) => valueAt(p, c) === 0);
    if (!open.length) return p;
    const all = open.every((c) => hasNote(p, c, digit));
    const notes = p.notes.slice();
    for (const c of open) notes[c] = all ? notesAt(p, c) & ~bit(digit) : notesAt(p, c) | bit(digit);
    return { ...p, notes };
  }
  const values = p.values.slice();
  if (valueAt(p, first) === digit) {
    values[first] = 0;
    return { ...p, values };
  }
  const notes = p.notes.slice();
  values[first] = digit;
  notes[first] = 0;
  for (let c = 0; c < CELLS; c++) if (sees(first, c)) notes[c] = notesAt(p, c) & ~bit(digit);
  return { ...p, values, notes };
}

/**
 * Fill notes: every empty cell's notes become the digits its row, column and box don't hold yet,
 * replacing the player's. The same position if that changes nothing.
 */
export function fillNotes(p: Position): Position {
  const notes = p.notes.slice();
  for (let c = 0; c < CELLS; c++) {
    if (valueAt(p, c) !== 0) continue;
    let mask = 0b111111;
    for (let o = 0; o < CELLS; o++) if (sees(c, o) && valueAt(p, o)) mask &= ~bit(valueAt(p, o));
    notes[c] = mask;
  }
  return notes.every((n, c) => n === notesAt(p, c)) ? p : { ...p, notes };
}

/** Clear the digits and notes of the selected cells; clues stay. */
export function erase(p: Position, cells: readonly number[]): Position {
  const picked = cells.filter((c) => !isClue(p, c) && (valueAt(p, c) !== 0 || notesAt(p, c) !== 0));
  if (!picked.length) return p;
  const values = p.values.slice();
  const notes = p.notes.slice();
  for (const c of picked) {
    values[c] = 0;
    notes[c] = 0;
  }
  return { ...p, values, notes };
}

/**
 * Add a colour to every selected cell, or take it off if all of them have it, as notes do; 0 takes
 * every colour off. Clues too: colour is the player's marking.
 */
export function paint(p: Position, cells: readonly number[], color: number): Position {
  if (!Number.isInteger(color) || color < 0 || color > COLOR_COUNT)
    throw new RangeError(`not a colour: ${String(color)}`);
  if (color === 0 ? cells.every((c) => colorsAt(p, c) === 0) : !cells.length) return p;
  const all = color !== 0 && cells.every((c) => hasColor(p, c, color));
  const colors = p.colors.slice();
  for (const c of cells) colors[c] = color === 0 ? 0 : all ? colorsAt(p, c) & ~bit(color) : colorsAt(p, c) | bit(color);
  return { ...p, colors };
}
