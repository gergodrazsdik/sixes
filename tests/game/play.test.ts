// SPDX-License-Identifier: GPL-3.0-or-later
// The game being played: selecting one cell or several, and what keys do to the selection.
import { describe, expect, it } from "vitest";
import { generate } from "../../src/engine";
import { Play } from "../../src/game/play.svelte";
import { colorAt, hasNote, valueAt } from "../../src/game/position";

// Easy, seed 0: 600005 005040 306500 050003 001036 063250. Open cells used: 1, 2, 3, 9.
const PUZZLE = generate("easy", 0);

function start(): Play {
  return new Play(PUZZLE);
}

it("starts from the puzzle the comments describe", () => {
  expect(PUZZLE.puzzle.join("")).toBe("600005005040306500050003001036063250");
});

describe("selection", () => {
  it("selects one cell, and clears it", () => {
    const play = start();
    play.select(1);
    expect(play.selected).toBe(1);
    expect(play.chosen).toEqual([1]);
    expect(play.several).toBe(false);
    play.clear();
    expect(play.selected).toBeNull();
    expect(play.chosen).toEqual([]);
  });

  it("extends the selection and moves the cursor", () => {
    const play = start();
    play.select(1);
    play.extend(2);
    play.extend(1);
    expect(play.chosen).toEqual([1, 2]);
    expect(play.selected).toBe(1);
    expect(play.several).toBe(true);
  });

  it("toggles cells in and out, never leaving nothing", () => {
    const play = start();
    play.toggle(1);
    expect(play.chosen).toEqual([1]);
    play.toggle(2);
    play.toggle(3);
    expect(play.chosen).toEqual([1, 2, 3]);
    play.toggle(3);
    expect(play.chosen).toEqual([1, 2]);
    expect(play.selected).toBe(2);
    play.toggle(1);
    play.toggle(2);
    expect(play.chosen).toEqual([2]);
  });

  it("moves with wrapping, and Shift adds the cells passed", () => {
    const play = start();
    play.move(0, 1);
    expect(play.selected).toBe(0);
    play.move(0, -1);
    expect(play.selected).toBe(5);
    play.move(-1, 0);
    expect(play.selected).toBe(35);
    play.select(1);
    play.move(0, 1, true);
    play.move(1, 0, true);
    expect(play.chosen).toEqual([1, 2, 8]);
    play.move(0, 1);
    expect(play.chosen).toEqual([9]);
  });

  it("has no spotlight while several cells are selected", () => {
    const play = start();
    play.select(0);
    expect(play.spotlight).toBe(6);
    play.extend(1);
    expect(play.spotlight).toBeNull();
  });
});

describe("several cells", () => {
  it("note a digit in each open cell, then take it out of all", () => {
    const play = start();
    play.select(1);
    play.extend(2);
    play.extend(0); // a clue: left alone
    play.press(4);
    expect(hasNote(play.position, 1, 4)).toBe(true);
    expect(hasNote(play.position, 2, 4)).toBe(true);
    expect(valueAt(play.position, 0)).toBe(6);
    play.press(4);
    expect(hasNote(play.position, 1, 4)).toBe(false);
    expect(hasNote(play.position, 2, 4)).toBe(false);
  });

  it("are erased together, in one undo step", () => {
    const play = start();
    play.select(1);
    play.press(2);
    play.select(2);
    play.press(3);
    play.select(1);
    play.extend(2);
    play.erase();
    expect(valueAt(play.position, 1)).toBe(0);
    expect(valueAt(play.position, 2)).toBe(0);
    play.undo();
    expect(valueAt(play.position, 1)).toBe(2);
    expect(valueAt(play.position, 2)).toBe(3);
  });
});

describe("colours", () => {
  it("paint the selected cells, clues included, and undo with the rest", () => {
    const play = start();
    play.select(0);
    play.extend(1);
    play.paint(4);
    expect(colorAt(play.position, 0)).toBe(4);
    expect(colorAt(play.position, 1)).toBe(4);
    play.select(1);
    play.press(2);
    play.select(1);
    play.paint(0);
    expect(colorAt(play.position, 1)).toBe(0);
    play.undo();
    expect(colorAt(play.position, 1)).toBe(4);
    expect(valueAt(play.position, 1)).toBe(2);
    play.undo();
    play.undo();
    expect(colorAt(play.position, 0)).toBe(0);
    expect(play.canUndo).toBe(false);
  });

  it("need a selection, and Esc closes the popup before it drops the selection", () => {
    const play = start();
    play.toggleColor();
    play.paint(1);
    expect(play.canUndo).toBe(false);
    play.select(3);
    play.escape();
    expect(play.colorOpen).toBe(false);
    expect(play.selected).toBe(3);
    play.escape();
    expect(play.selected).toBeNull();
  });
});
