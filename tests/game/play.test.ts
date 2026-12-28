// SPDX-License-Identifier: GPL-3.0-or-later
// The game being played: selecting one cell or several, and what keys do to the selection.
import { describe, expect, it } from "vitest";
import { generate, hint, type Step, type Unit } from "../../src/engine";
import { Play, stepDone } from "../../src/game/play.svelte";
import { colorsAt, enterDigit, hasNote, startPosition, valueAt } from "../../src/game/position";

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

describe("a double tap", () => {
  it("puts in a cell's only note, in notes mode too, in one undo step", () => {
    const play = start();
    play.select(1);
    play.toggleNotes();
    play.press(4);
    play.select(2);
    play.press(4); // the same digit noted in a cell cell 1 sees
    play.placeNote(1);
    expect(play.selected).toBe(1);
    expect(valueAt(play.position, 1)).toBe(4);
    expect(hasNote(play.position, 1, 4)).toBe(false);
    expect(hasNote(play.position, 2, 4)).toBe(false);
    expect(play.celebration?.cell).toBe(1);
    play.undo();
    expect(valueAt(play.position, 1)).toBe(0);
    expect(hasNote(play.position, 1, 4)).toBe(true);
  });

  it("only selects a cell with two notes, none, a digit or a clue", () => {
    const play = start();
    play.select(1);
    play.toggleNotes();
    play.press(2);
    play.press(4);
    play.select(3);
    play.toggleNotes();
    play.press(3);
    const before = play.position;
    for (const cell of [1, 2, 3, 0]) {
      play.placeNote(cell);
      expect(play.selected).toBe(cell);
    }
    expect(play.position).toBe(before);
  });
});

describe("Fill notes", () => {
  it("fills every empty cell's notes in one undo step, and counts once per change", () => {
    const play = start();
    play.fillNotes();
    expect(play.fills).toBe(1);
    expect(hasNote(play.position, 1, 4)).toBe(true);
    play.fillNotes(); // nothing left to change: free
    expect(play.fills).toBe(1);
    play.undo();
    expect(hasNote(play.position, 1, 4)).toBe(false);
    expect(play.fills).toBe(1);
  });

  it("does nothing on a solved board", () => {
    const play = start();
    play.reveal();
    play.fillNotes();
    expect(play.fills).toBe(0);
  });
});

describe("colours", () => {
  it("paint the selected cells, clues included, and undo with the rest", () => {
    const play = start();
    play.select(0);
    play.extend(1);
    play.paint(4);
    expect(colorsAt(play.position, 0)).toBe(0b1000);
    expect(colorsAt(play.position, 1)).toBe(0b1000);
    play.select(1);
    play.press(2);
    play.select(1);
    play.paint(0);
    expect(colorsAt(play.position, 1)).toBe(0);
    play.undo();
    expect(colorsAt(play.position, 1)).toBe(0b1000);
    expect(valueAt(play.position, 1)).toBe(2);
    play.undo();
    play.undo();
    expect(colorsAt(play.position, 0)).toBe(0);
    expect(play.canUndo).toBe(false);
  });

  it("add up in a cell, and the popup knows which every selected cell has", () => {
    const play = start();
    expect(play.hasColor(1)).toBe(false);
    play.select(0);
    play.paint(1);
    play.paint(5);
    expect(colorsAt(play.position, 0)).toBe(0b10001);
    play.extend(1);
    expect(play.hasColor(1)).toBe(false);
    play.paint(1);
    expect(play.hasColor(1)).toBe(true);
    play.paint(1);
    expect(colorsAt(play.position, 0)).toBe(0b10000);
    expect(colorsAt(play.position, 1)).toBe(0);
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

describe("Check and Hint", () => {
  // The solution: 642315 135642 316524 254163 521436 463251. Cell 1's digit is 4.
  const ask = (calls: number[]) => (grid: Uint8Array) => {
    calls.push(1);
    return Promise.resolve(hint(grid));
  };

  it("Check marks wrong digits, and the next move clears the marks", () => {
    const play = start();
    play.select(1);
    play.press(2);
    play.check();
    expect(play.marks).toMatchObject({ kind: "check", wrong: [1], fromHint: false });
    play.select(2);
    play.press(2);
    expect(play.marks).toBeNull();
  });

  it("Hint shows wrong digits first, for free, and selects the first", async () => {
    const play = start();
    const calls: number[] = [];
    play.select(1);
    play.press(2);
    play.select(3);
    await play.hint(ask(calls));
    expect(calls).toHaveLength(0);
    expect(play.hints).toBe(0);
    expect(play.marks).toMatchObject({ kind: "check", wrong: [1], fromHint: true });
    expect(play.selected).toBe(1);
  });

  it("Hint gives the engine's steps, selects the cell to fill, and charges once per position", async () => {
    const play = start();
    const calls: number[] = [];
    await play.hint(ask(calls));
    expect(play.hints).toBe(1);
    expect(play.marks?.kind).toBe("hint");
    const steps = play.marks?.kind === "hint" ? play.marks.steps : [];
    const last = steps.at(-1);
    expect(last && "place" in last ? last.place[0] : null).toBe(play.selected);
    await play.hint(ask(calls));
    expect(calls).toHaveLength(1);
    expect(play.hints).toBe(1);
  });

  it("shows a hint one step at a time, and selects the cell to fill at the last step", async () => {
    const play = start();
    play.select(3);
    // A made-up two-step hint: a removal, then the digit.
    const BOX0: Unit = { kind: "box", index: 0, cells: [0, 1, 2, 6, 7, 8] };
    const ROW0: Unit = { kind: "row", index: 0, cells: [0, 1, 2, 3, 4, 5] };
    const steps: Step[] = [
      { tech: "pointing", tier: 3, cells: [1, 2], digits: [4], elims: [[9, 4]], unit: BOX0, line: ROW0 },
      { tech: "nakedSingle", tier: 2, cells: [1], place: [1, 4] },
    ];
    await play.hint(() => Promise.resolve(steps));
    expect(play.hintStep).toBe(0);
    expect(play.selected).toBe(3);
    play.showHintStep(5);
    expect(play.hintStep).toBe(1);
    expect(play.selected).toBe(1);
    play.showHintStep(-1);
    expect(play.hintStep).toBe(0);
    expect(play.selected).toBe(1);
  });

  it("drops a hint that arrives after the board changed", async () => {
    const play = start();
    let answer: (steps: Step[] | null) => void = () => undefined;
    const pending = play.hint(() => new Promise((resolve) => (answer = resolve)));
    play.select(1);
    play.press(4);
    answer(hint(PUZZLE.puzzle));
    await pending;
    expect(play.marks).toBeNull();
    expect(play.hints).toBe(0);
  });

  it("flags a digit its row, column or box already has", () => {
    const play = start();
    play.select(1);
    play.press(6); // row 1 has a clue 6
    expect(play.clashes[1]).toBe(true);
    expect(play.clashes[0]).toBe(false); // clues are never flagged
  });

  it("knows when the puzzle is solved, and then takes no more digits", () => {
    const play = start();
    PUZZLE.solution.forEach((digit, cell) => {
      if (PUZZLE.puzzle[cell]) return;
      play.select(cell);
      play.press(digit);
    });
    expect(play.solved).toBe(true);
    play.select(1);
    play.press(4);
    play.erase();
    expect(valueAt(play.position, 1)).toBe(4);
  });
});

describe("a hint alongside the player (T-0043)", () => {
  // Master, seed 1, after these ten digits: claiming (6 out of r6c4 and r6c6), a turbot fish,
  // then a hidden single, 3 in r4c6 (cell 23).
  const PLACED = [
    [11, 5],
    [18, 1],
    [2, 1],
    [0, 3],
    [24, 5],
    [27, 1],
    [29, 2],
    [26, 4],
    [6, 4],
    [12, 6],
  ] as const;
  const engine =
    (calls: number[] = []) =>
    (grid: Uint8Array) => {
      calls.push(1);
      return Promise.resolve(hint(grid));
    };
  async function hinted(calls: number[] = []): Promise<Play> {
    const play = new Play(generate("master", 1));
    for (const [cell, digit] of PLACED) {
      play.select(cell);
      play.press(digit);
    }
    play.fillNotes();
    await play.hint(engine(calls));
    return play;
  }
  /** Note a digit out of a cell, as the player would. */
  const unnote = (play: Play, cell: number, digit: number): void => {
    play.select(cell);
    if (!play.notesMode) play.toggleNotes();
    play.press(digit);
    play.toggleNotes();
  };

  it("keeps the board each hint was given for", async () => {
    const play = await hinted();
    expect(play.hintsAt).toHaveLength(1);
    expect(play.hintsAt[0]).toEqual(play.position.values);
  });

  it("stays through notes, other digits and undo, and ends when its digit is placed", async () => {
    const play = await hinted();
    const before = play.position;
    unnote(play, 14, 2);
    expect(play.position).not.toBe(before);
    play.undo();
    play.select(8);
    play.press(play.puzzle.solution[8] ?? 0);
    expect(play.marks?.kind).toBe("hint");
    play.select(23);
    play.press(3);
    expect(play.marks).toBeNull();
  });

  it("ticks a step the notes show done, and moves on without taking the selection", async () => {
    const play = await hinted();
    expect(play.stepsDone).toEqual([false, false, false]);
    unnote(play, 33, 6);
    expect(play.hintStep).toBe(0);
    unnote(play, 35, 6);
    expect(play.stepsDone[0]).toBe(true);
    expect(play.hintStep).toBe(1);
    expect(play.selected).toBe(35);
  });

  it("opens at the first step not done", async () => {
    const calls: number[] = [];
    const play = await hinted(calls);
    unnote(play, 33, 6);
    unnote(play, 35, 6);
    play.closeMarks();
    await play.hint(engine(calls));
    // The board changed, so it's a new hint: the engine's steps for it start after the claiming.
    expect(play.hints).toBe(2);
    expect(play.marks?.kind === "hint" && play.marks.steps[play.hintStep]?.tech).toBe("turbot");
  });

  it("Hint while it's shown goes to the next step, free", async () => {
    const calls: number[] = [];
    const play = await hinted(calls);
    await play.hint(engine(calls));
    expect(play.hintStep).toBe(1);
    await play.hint(engine(calls));
    expect(play.hintStep).toBe(2);
    expect(play.selected).toBe(23);
    expect(calls).toHaveLength(1);
    expect(play.hints).toBe(1);
  });

  it("Check replaces it, and the next move clears Check's marks", async () => {
    const play = await hinted();
    play.check();
    expect(play.marks?.kind).toBe("check");
    unnote(play, 14, 2);
    expect(play.marks).toBeNull();
  });

  it("shows a past hint again, free, until it's closed", async () => {
    const calls: number[] = [];
    const play = await hinted(calls);
    play.closeMarks();
    await play.showPastHint(0, engine(calls));
    expect(play.marks?.kind === "hint" && play.marks.past).toBe(0);
    expect(play.hints).toBe(1);
    play.select(23);
    play.press(3);
    expect(play.marks?.kind).toBe("hint");
    play.closeMarks();
    expect(play.marks).toBeNull();
    await play.showPastHint(5, engine(calls));
    expect(play.marks).toBeNull();
  });
});

describe("a step done", () => {
  it("is a placed digit, or candidates gone from notes the player keeps", () => {
    const p = startPosition(generate("easy", 0).puzzle);
    const place: Step = { tech: "nakedSingle", tier: 2, cells: [1], place: [1, 4] };
    expect(stepDone(place, p)).toBe(false);
    expect(stepDone(place, enterDigit(p, [1], 4, false))).toBe(true);
    const unit: Unit = { kind: "row", index: 0, cells: [0, 1, 2, 3, 4, 5] };
    const remove: Step = { tech: "pointing", tier: 3, cells: [2, 3], digits: [2], elims: [[1, 2]], unit, line: unit };
    // No notes in the cell: nothing to tell from.
    expect(stepDone(remove, p)).toBe(false);
    const noted = enterDigit(p, [1], 4, true);
    expect(stepDone(remove, noted)).toBe(true);
    expect(stepDone(remove, enterDigit(noted, [1], 2, true))).toBe(false);
  });
});

describe("celebrations", () => {
  // Row 1 is 6 _ _ _ _ 5, to be 6 4 2 3 1 5. The corners 30 and 35 are empty.
  const place = (play: Play, cell: number, digit: number): void => {
    play.select(cell);
    play.press(digit);
  };

  it("say which row, column or box a digit finished", () => {
    const play = start();
    place(play, 1, 4);
    place(play, 2, 2);
    place(play, 3, 3);
    expect(play.celebration?.lines).toEqual([]);
    place(play, 4, 1);
    expect(play.celebration).toMatchObject({
      cell: 4,
      digit: 1,
      lines: [[0, 1, 2, 3, 4, 5]],
      boxes: [],
      firework: false,
    });
  });

  /** PUZZLE with another solution, and these cells empty. */
  const withSolution = (solution: string, empty: readonly number[]): Play => {
    const digits = Uint8Array.from(solution.split(/(?=\d)/), Number);
    return new Play({
      ...PUZZLE,
      solution: digits,
      puzzle: digits.map((d, c) => (empty.includes(c) ? 0 : d)),
    });
  };

  it("say which finished row reads 1 to 6 in order", () => {
    // Row 1 is 1 2 3 4 5 6; no column is in order.
    const play = withSolution("123456456123231564564231312645645312", [0, 5, 6, 11]);
    place(play, 0, 1);
    expect(play.celebration?.lines).toEqual([]);
    place(play, 5, 6);
    expect(play.celebration).toMatchObject({ lines: [[0, 1, 2, 3, 4, 5]], inOrder: [[0, 1, 2, 3, 4, 5]] });
    place(play, 11, 3);
    // Column 6 is 6 3 4 1 5 2.
    expect(play.celebration).toMatchObject({ lines: [[5, 11, 17, 23, 29, 35]], inOrder: [] });
    place(play, 6, 4);
    // Row 2 (4 5 6 1 2 3) and column 1 (1 4 2 5 3 6) finish, neither in order; the top left box
    // (1 2 3 / 4 5 6) does.
    expect(play.celebration?.lines).toHaveLength(2);
    expect(play.celebration?.inOrder).toEqual([[0, 1, 2, 6, 7, 8]]);
  });

  it("say which finished box reads 1 to 6 left to right, then top to bottom", () => {
    // The top left box is 1 2 3 / 4 5 6; row 2 and column 2 through cell 7 aren't in order.
    const play = withSolution("123456456123231564564231312645645312", [7]);
    place(play, 7, 5);
    const c = play.celebration;
    expect(c).toMatchObject({ boxes: [[0, 1, 2, 6, 7, 8]], inOrder: [[0, 1, 2, 6, 7, 8]] });
    // The board finds an in-order unit among the finished ones by identity.
    expect(c?.inOrder[0]).toBe(c?.boxes[0]);
  });

  it("don't count a box that holds 1 to 6 in another order", () => {
    // The top right box is 4 5 6 / 1 2 3.
    const play = withSolution("123456456123231564564231312645645312", [10]);
    place(play, 10, 2);
    expect(play.celebration).toMatchObject({ boxes: [[3, 4, 5, 9, 10, 11]], inOrder: [] });
  });

  it("say which finished column reads 1 to 6 in order, top to bottom", () => {
    // Column 1 is 1 2 3 4 5 6.
    const play = withSolution("134256256134312465465312521643643521", [30]);
    place(play, 30, 6);
    expect(play.celebration).toMatchObject({ inOrder: [[0, 6, 12, 18, 24, 30]], solved: true });
  });

  it("set off the firework for a 3 in an empty corner, and not for notes or a clue", () => {
    const play = start();
    place(play, 35, 3);
    expect(play.celebration).toMatchObject({ cell: 35, firework: true });
    const id = play.celebration?.id;
    play.toggleNotes();
    place(play, 30, 3);
    expect(play.celebration?.id).toBe(id);
    play.toggleNotes();
    place(play, 0, 3);
    expect(play.celebration?.id).toBe(id);
  });

  it("mark a digit's sixth placement, and the solve", () => {
    const play = start();
    let last = 0;
    PUZZLE.solution.forEach((digit, cell) => {
      if (PUZZLE.puzzle[cell]) return;
      place(play, cell, digit);
      last = cell;
    });
    expect(play.celebration).toMatchObject({ cell: last, solved: true, digitDone: true });
    expect(play.celebration?.lines.length).toBeGreaterThan(0);
  });
});

describe("a pinned cell", () => {
  // Easy, seed 0: cell 0 is the clue 6 and cell 1 is open.
  it("keeps its digit in the spotlight while others are selected, noted and coloured", () => {
    const play = start();
    play.togglePin(0);
    expect(play.selected).toBeNull();
    expect(play.spotlight).toBe(6);
    play.select(5);
    expect(play.spotlight).toBe(6);
    play.select(1);
    play.extend(2);
    play.press(4);
    play.paint(2);
    expect(play.spotlight).toBe(6);
    play.clear();
    expect(play.pinned).toBe(0);
    play.togglePin(0);
    expect(play.pinned).toBeNull();
    expect(play.spotlight).toBeNull();
  });

  it("is one at a time, and an empty one leaves the spotlight to the selection", () => {
    const play = start();
    play.togglePin(0);
    play.togglePin(1);
    expect(play.pinned).toBe(1);
    play.select(0);
    expect(play.spotlight).toBe(6);
  });

  it("gives way to a digit key pressed with nothing selected, and Esc drops it last", () => {
    const play = start();
    play.togglePin(0);
    play.press(3);
    expect(play.spotlight).toBe(3);
    play.escape();
    expect(play.spotlight).toBe(6);
    play.escape();
    expect(play.pinned).toBeNull();
  });
});
