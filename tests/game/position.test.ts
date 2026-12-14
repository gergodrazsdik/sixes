// SPDX-License-Identifier: GPL-3.0-or-later
// The board's rules (src/game/position.ts), as the proof of concept plays them.
import { describe, expect, it } from "vitest";
import {
  colorAt,
  countOf,
  enterDigit,
  erase,
  fillNotes,
  hasNote,
  noteDigits,
  paint,
  progress,
  startPosition,
  valueAt,
  type Position,
} from "../../src/game/position";

// Easy, seed 0 (tests/engine/recorded-seeds.json). Cells run row by row; a 0 is an empty cell.
const PUZZLE = "600005005040306500050003001036063250";
const grid = (s: string) => Uint8Array.from(s, (c) => Number(c));
const start = () => startPosition(grid(PUZZLE));
const notes = (p: Position, cell: number, ...digits: number[]): Position => {
  // A note can only go into an empty cell: a clue here would make the test say nothing.
  if (PUZZLE[cell] !== "0") throw new Error(`cell ${String(cell)} is a clue`);
  let q = p;
  for (const d of digits) q = enterDigit(q, [cell], d, true);
  return q;
};

describe("a digit, one cell selected", () => {
  it("goes into an empty cell", () => {
    const p = enterDigit(start(), [1], 4, false);
    expect(valueAt(p, 1)).toBe(4);
  });

  it("clears the cell when pressed again", () => {
    const p = enterDigit(enterDigit(start(), [1], 4, false), [1], 4, false);
    expect(valueAt(p, 1)).toBe(0);
  });

  it("replaces another digit", () => {
    const p = enterDigit(enterDigit(start(), [1], 4, false), [1], 2, false);
    expect(valueAt(p, 1)).toBe(2);
  });

  it("never changes a clue, and returns the same position", () => {
    const p = start();
    expect(enterDigit(p, [0], 2, false)).toBe(p);
  });

  it("clears the cell's notes and removes the digit from the notes of the cells it sees", () => {
    let p = notes(start(), 1, 2, 4); // the cell itself
    p = notes(p, 2, 4, 1); // same row
    p = notes(p, 25, 4); // same column, another box
    p = notes(p, 6, 4); // same box, another row and column
    p = notes(p, 22, 4); // none of these
    p = enterDigit(p, [1], 4, false);
    expect(noteDigits(p, 1)).toEqual([]);
    expect(noteDigits(p, 2)).toEqual([1]);
    expect(hasNote(p, 25, 4)).toBe(false);
    expect(hasNote(p, 6, 4)).toBe(false);
    expect(hasNote(p, 22, 4)).toBe(true);
  });

  it("leaves the old position unchanged", () => {
    const p = start();
    enterDigit(p, [1], 4, false);
    expect(valueAt(p, 1)).toBe(0);
  });
});

describe("notes", () => {
  it("toggle a digit in notes mode", () => {
    let p = notes(start(), 1, 3, 1);
    expect(noteDigits(p, 1)).toEqual([1, 3]);
    p = notes(p, 1, 3);
    expect(noteDigits(p, 1)).toEqual([1]);
  });

  it("go only into empty cells", () => {
    const p = enterDigit(start(), [1], 4, false);
    expect(notes(p, 1, 2)).toBe(p);
  });

  it("are added to every selected empty cell, or removed if all have the digit", () => {
    let p = enterDigit(start(), [1, 2], 5, false); // several cells: a note even outside notes mode
    expect([hasNote(p, 1, 5), hasNote(p, 2, 5)]).toEqual([true, true]);
    p = notes(p, 3, 5);
    p = enterDigit(p, [1, 2, 3], 5, false);
    expect([hasNote(p, 1, 5), hasNote(p, 2, 5), hasNote(p, 3, 5)]).toEqual([false, false, false]);
    p = notes(p, 1, 5);
    p = enterDigit(p, [1, 2], 5, true); // one has it, one hasn't: both get it
    expect([hasNote(p, 1, 5), hasNote(p, 2, 5)]).toEqual([true, true]);
  });
});

describe("fill notes", () => {
  it("gives every empty cell the digits its row, column and box don't hold, replacing the player's", () => {
    // Cell 1: row 1 has 6 and 5, column 2 has 5 and 6, the box 6 and 5.
    const p = fillNotes(notes(start(), 1, 5));
    expect(noteDigits(p, 1)).toEqual([1, 2, 3, 4]);
    // Cell 3: row 1 has 6 and 5, column 4 has 5 and 2, the box 5 and 4.
    expect(noteDigits(p, 3)).toEqual([1, 3]);
    for (let c = 0; c < 36; c++) if (valueAt(p, c)) expect(noteDigits(p, c)).toEqual([]);
  });

  it("counts the player's digits, and changes nothing a second time", () => {
    const placed = enterDigit(start(), [1], 4, false);
    const p = fillNotes(placed);
    expect(hasNote(p, 2, 4)).toBe(false);
    expect(fillNotes(p)).toBe(p);
  });
});

describe("erase", () => {
  it("clears digits and notes, not clues", () => {
    let p = enterDigit(start(), [1], 4, false);
    p = notes(p, 2, 1, 2);
    p = erase(p, [0, 1, 2]);
    expect([valueAt(p, 0), valueAt(p, 1), noteDigits(p, 2)]).toEqual([6, 0, []]);
  });

  it("returns the same position when there's nothing to clear", () => {
    const p = start();
    expect(erase(p, [0, 1])).toBe(p);
  });
});

describe("counts", () => {
  it("count a digit's cells and the player's progress", () => {
    let p = start();
    const total = PUZZLE.split("0").length - 1;
    expect(progress(p)).toEqual({ filled: 0, total });
    expect(countOf(p, 5)).toBe(PUZZLE.split("5").length - 1);
    p = enterDigit(p, [1], 4, false);
    expect(progress(p)).toEqual({ filled: 1, total });
  });
});

describe("paint", () => {
  it("colours cells, keeps the position when nothing changes, and refuses a colour that doesn't exist", () => {
    const p = start();
    const q = paint(p, [0, 1], 3);
    expect(colorAt(q, 0)).toBe(3);
    expect(colorAt(q, 1)).toBe(3);
    expect(colorAt(p, 0)).toBe(0);
    expect(paint(q, [0, 1], 3)).toBe(q);
    expect(colorAt(enterDigit(q, [1], 4, false), 1)).toBe(3);
    expect(() => paint(p, [0], 7)).toThrow(RangeError);
  });
});
