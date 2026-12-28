// SPDX-License-Identifier: GPL-3.0-or-later
// The game in its stored form, and back.
import { describe, expect, it } from "vitest";
import { generate } from "../../src/engine";
import { enterDigit, paint, startPosition } from "../../src/game/position";
import { SAVED_HISTORY, decodePosition, encodePosition, restore, toSaved } from "../../src/game/saved";

// Easy, seed 0: 600005 005040 306500 050003 001036 063250.
const PUZZLE = generate("easy", 0);
const START = startPosition(PUZZLE.puzzle);
// A digit in cell 1, notes 1, 2 and 6 in cell 2, cell 3 painted twice, the clue in cell 0 painted.
const NOTED = enterDigit(enterDigit(enterDigit(START, [2], 1, true), [2], 2, true), [2], 6, true);
const PLAYED = paint(paint(paint(enterDigit(NOTED, [1], 4, false), [3], 5), [3], 6), [0], 2);

describe("positions", () => {
  it("encode in 108 characters and decode to the same position", () => {
    const code = encodePosition(PLAYED);
    expect(code).toHaveLength(108);
    expect(decodePosition(code, PUZZLE.puzzle)).toEqual(PLAYED);
  });

  it("refuse a code that doesn't fit the clues", () => {
    const code = encodePosition(PLAYED);
    const at = (i: number, ch: string): string => code.slice(0, i) + ch + code.slice(i + 1);
    expect(decodePosition(code.slice(1), PUZZLE.puzzle)).toBeNull();
    // A clue changed, a 7, notes in a filled cell, a colour mask that isn't one.
    expect(decodePosition(at(0, "5"), PUZZLE.puzzle)).toBeNull();
    expect(decodePosition(at(1, "7"), PUZZLE.puzzle)).toBeNull();
    expect(decodePosition(at(36 + 1, "1"), PUZZLE.puzzle)).toBeNull();
    expect(decodePosition(at(72 + 3, "!"), PUZZLE.puzzle)).toBeNull();
  });
});

describe("a saved game", () => {
  it("restores the puzzle, the position, the history, the hints, Fill notes and the time", () => {
    const saved = toSaved(PUZZLE, PLAYED, [START, NOTED], 2, 1, [PLAYED.values], 75);
    const restored = restore(JSON.parse(JSON.stringify(saved)) as typeof saved);
    expect(restored).toEqual({
      puzzle: PUZZLE,
      position: PLAYED,
      history: [START, NOTED],
      hints: 2,
      fills: 1,
      hintsAt: [PLAYED.values],
      elapsed: 75,
    });
  });

  it(`keeps the last ${String(SAVED_HISTORY)} undo steps`, () => {
    const history = Array.from({ length: SAVED_HISTORY + 10 }, (_, i) => (i % 2 ? NOTED : START));
    const saved = toSaved(PUZZLE, PLAYED, history, 0, 0, [], 0);
    expect(saved.history).toHaveLength(SAVED_HISTORY);
    expect(restore(saved)?.history).toEqual(history.slice(-SAVED_HISTORY));
  });

  it.each([
    ["an unknown level", { level: "legendary" }],
    ["an unknown technique", { counts: { guessing: 1 } }],
    ["a solution that differs from a clue", { solution: "5" + "42315135642316524254163521436463251" }],
    ["a solution with an empty cell", { solution: "0" + "42315135642316524254163521436463251" }],
    ["a position that doesn't fit", { position: "0".repeat(108) }],
    ["a history entry that doesn't fit", { history: ["0".repeat(108)] }],
  ])("is dropped for %s", (_, change) => {
    expect(restore({ ...toSaved(PUZZLE, PLAYED, [START], 0, 0, [], 0), ...change })).toBeNull();
  });
});
