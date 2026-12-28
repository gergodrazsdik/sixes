// SPDX-License-Identifier: GPL-3.0-or-later
// The game being played, as reactive state: the position, the selection (one cell or several), the
// digit spotlight, notes mode, the colour popup, undo, and the marks Hint and Check leave. The
// rules are in position.ts; this keeps track of them for the screen. The clock and saving are in
// game.svelte.ts.

import { boxOf, colOf, rowOf, type Grid, type Puzzle, type Step } from "../engine";
import {
  enterDigit,
  erase,
  fillNotes,
  hasColor,
  hasNote,
  isClue,
  noteDigits,
  notesAt,
  paint,
  sees,
  startPosition,
  valueAt,
  type Position,
} from "./position";

/** Undo steps kept, as in the proof of concept. */
export const HISTORY_LIMIT = 150;

/** The corner cells, where a 3 sets off the firework. */
const CORNERS: readonly number[] = [0, 5, 30, 35];

/**
 * What a placed digit finished, for the effects (docs/design.md, "Effects"); `id` tells one
 * placement from the next. Rows and columns play first, then the box, then the whole grid.
 */
export interface Celebration {
  readonly id: number;
  /** The cell the digit went into. */
  readonly cell: number;
  readonly digit: number;
  /** Rows and columns the digit completed, each as its cells. */
  readonly lines: readonly (readonly number[])[];
  /**
   * Those of `lines` and `boxes` that read 1 to 6 in order: a row left to right, a column top to
   * bottom, a box left to right and then top to bottom.
   */
  readonly inOrder: readonly (readonly number[])[];
  /** The box, if the digit completed it. */
  readonly boxes: readonly (readonly number[])[];
  readonly solved: boolean;
  /** This was the digit's sixth placement. */
  readonly digitDone: boolean;
  /** A 3 in an empty corner cell. */
  readonly firework: boolean;
}

/** The row, column and box through a cell, each as its cells. */
function unitsThrough(cell: number): { kind: "row" | "col" | "box"; cells: number[] }[] {
  const all = Array.from({ length: 36 }, (_, c) => c);
  return [
    { kind: "row", cells: all.filter((c) => rowOf(c) === rowOf(cell)) },
    { kind: "col", cells: all.filter((c) => colOf(c) === colOf(cell)) },
    { kind: "box", cells: all.filter((c) => boxOf(c) === boxOf(cell)) },
  ];
}

/** Every cell of the unit holds a different digit. */
const complete = (p: Position, cells: readonly number[]): boolean =>
  new Set(cells.map((c) => valueAt(p, c)).filter(Boolean)).size === 6;

/** The digit sits in six cells that don't see each other. */
function digitDone(p: Position, digit: number): boolean {
  const at = p.values.reduce<number[]>((cells, v, c) => (v === digit ? [...cells, c] : cells), []);
  return at.length === 6 && at.every((a) => at.every((b) => !sees(a, b)));
}

/**
 * What Hint or Check left on the board. A hint is the engine's steps up to the next digit, for the
 * position it was asked for; it stays while the player works (T-0043) until its digit is placed
 * or it's closed. `past` is the index in `hintsAt` of a past hint shown again, free; null for the
 * hint just given. Check marks the wrong digits, until the next move; Hint does the same, free,
 * instead of giving a hint while there are any.
 */
export type Marks =
  | {
      readonly kind: "hint";
      readonly steps: readonly Step[];
      readonly position: Position;
      readonly past: number | null;
    }
  | { readonly kind: "check"; readonly wrong: readonly number[]; readonly left: number; readonly fromHint: boolean };

/**
 * A hint's step is done on the board: its digit is placed, or every candidate it removes is gone
 * from notes the player keeps in that cell (or the cell has a digit). A cell without notes says
 * nothing, so the step isn't done.
 */
export function stepDone(step: Step, p: Position): boolean {
  if ("place" in step) return valueAt(p, step.place[0]) === step.place[1];
  return step.elims.every(
    ([cell, digit]) => valueAt(p, cell) !== 0 || (notesAt(p, cell) !== 0 && !hasNote(p, cell, digit)),
  );
}

export class Play {
  readonly puzzle: Puzzle;
  /** The current position. Replaced, never changed in place, so old ones can be undone to. */
  position = $state.raw<Position>() as Position;
  /** The cursor: the selected cell, or the last one reached in a selection of several. Null when none. */
  selected = $state<number | null>(null);
  /** Every selected cell, in the order they were picked. Empty when nothing is selected. */
  chosen = $state.raw<readonly number[]>([]);
  /** The digit spotlit while nothing is selected (a digit key pressed with no cell selected). */
  spotDigit = $state<number | null>(null);
  /**
   * The pinned cell (T-0047), apart from the selection: its digit stays in the spotlight while the
   * player selects, notes and colours other cells. Null when none.
   */
  pinned = $state<number | null>(null);
  /** Digits go in as notes. */
  notesMode = $state(false);
  /** The colour popup is open over the digit keys. */
  colorOpen = $state(false);
  canUndo = $state(false);
  /** Hint's or Check's marks. */
  marks = $state.raw<Marks | null>(null);
  /** Which of the hint's steps the board draws and the panel tells. */
  hintStep = $state(0);
  /** Hints given; each adds a minute to the time (scoring.ts). */
  hints = $state(0);
  /** Times Fill notes was used; each adds two minutes (scoring.ts). */
  fills = $state(0);
  /** The digits on the board when each hint of this game was given, oldest first: past hints. */
  hintsAt = $state.raw<readonly Grid[]>([]);
  /** What the last placed digit finished, for the effects; null before any. */
  celebration = $state.raw<Celebration | null>(null);
  #history: Position[] = [];

  /** A new game, or one resumed from its position, undo history and hints. */
  constructor(
    puzzle: Puzzle,
    resumed?: {
      readonly position: Position;
      readonly history: readonly Position[];
      readonly hints: number;
      readonly fills: number;
      readonly hintsAt: readonly Grid[];
    },
  ) {
    this.puzzle = puzzle;
    this.position = resumed?.position ?? startPosition(puzzle.puzzle);
    if (resumed) {
      this.#history = resumed.history.slice(-HISTORY_LIMIT);
      this.hints = resumed.hints;
      this.fills = resumed.fills;
      this.hintsAt = resumed.hintsAt;
      this.canUndo = this.#history.length > 0;
    }
  }

  /** The positions undo goes back to, oldest first. */
  get history(): readonly Position[] {
    return this.#history;
  }

  /** More than one cell is selected. */
  get several(): boolean {
    return this.chosen.length > 1;
  }

  /**
   * The digit in the spotlight: the one picked with nothing selected, else the pinned cell's digit,
   * else the selected cell's. Without a pinned digit, none while several cells are selected.
   */
  get spotlight(): number | null {
    if (this.selected === null && this.spotDigit !== null) return this.spotDigit;
    const pinned = this.pinned === null ? 0 : valueAt(this.position, this.pinned);
    if (pinned) return pinned;
    if (this.selected === null) return null;
    if (this.several) return null;
    return valueAt(this.position, this.selected) || null;
  }

  /** Every digit is in place. */
  get solved(): boolean {
    return this.position.values.every((v, i) => v === this.puzzle.solution[i]);
  }

  /** Per cell: the player's digit there repeats one its row, column or box already has. */
  get clashes(): readonly boolean[] {
    const p = this.position;
    return Array.from({ length: 36 }, (_, a) => {
      const v = valueAt(p, a);
      if (!v || isClue(p, a)) return false;
      for (let b = 0; b < 36; b++) if (valueAt(p, b) === v && sees(a, b)) return true;
      return false;
    });
  }

  /** How many cells are still empty. */
  get left(): number {
    return this.position.values.filter((v) => v === 0).length;
  }

  /** The player's digits that differ from the solution. */
  #wrong(): number[] {
    const out: number[] = [];
    this.position.values.forEach((v, cell) => {
      if (v && v !== this.puzzle.solution[cell]) out.push(cell);
    });
    return out;
  }

  /** Check: mark the wrong digits, or say that all are right so far. */
  check(): void {
    this.marks = { kind: "check", wrong: this.#wrong(), left: this.left, fromHint: false };
  }

  /** Which of the shown hint's steps are done on the board (stepDone). */
  get stepsDone(): readonly boolean[] {
    const marks = this.marks;
    return marks?.kind === "hint" ? marks.steps.map((step) => stepDone(step, this.position)) : [];
  }

  /**
   * Hint. While the hint just given is shown, go to its next step, free. With wrong digits on the
   * board, mark them and select the first, and charge nothing. Otherwise ask the engine (`ask`, the
   * worker) for the steps up to the next digit, show them from the first not done yet, count the
   * hint and keep the board it was given for.
   */
  async hint(ask: (grid: Grid) => Promise<Step[] | null>): Promise<void> {
    if (this.solved) return;
    const shown = this.marks;
    if (shown?.kind === "hint" && shown.past === null) {
      this.showHintStep(this.#nextUndone(this.hintStep));
      return;
    }
    const wrong = this.#wrong();
    const first = wrong[0];
    if (first !== undefined) {
      this.marks = { kind: "check", wrong, left: this.left, fromHint: true };
      this.select(first);
      return;
    }
    const position = this.position;
    const steps = await ask(position.values);
    // Nothing to give, or the board changed while the worker thought: that hint is stale.
    if (!steps?.length || this.position !== position) return;
    this.hints += 1;
    this.hintsAt = [...this.hintsAt, position.values.slice()];
    this.marks = { kind: "hint", steps, position, past: null };
    this.showHintStep(this.#nextUndone(-1));
  }

  /**
   * Show a past hint again, free: the engine's steps for the board it was given for (`ask`, the
   * worker; the same board always gives the same hint). It stays until it's closed.
   */
  async showPastHint(index: number, ask: (grid: Grid) => Promise<Step[] | null>): Promise<void> {
    const grid = this.hintsAt[index];
    if (!grid) return;
    const steps = await ask(grid);
    if (!steps?.length) return;
    const position = { ...this.position, values: grid.slice() };
    this.marks = { kind: "hint", steps, position, past: index };
    this.showHintStep(this.#nextUndone(-1));
  }

  /** Close the hint, or Check's marks. */
  closeMarks(): void {
    this.marks = null;
  }

  /** The first step after `index` that isn't done, or the last step. */
  #nextUndone(index: number): number {
    const done = this.stepsDone;
    for (let i = index + 1; i < done.length; i++) if (!done[i]) return i;
    return Math.max(done.length - 1, 0);
  }

  /**
   * Fill notes: every empty cell gets the digits its row, column and box don't have yet, in one
   * undo step. It's counted only when it changes something.
   */
  fillNotes(): void {
    if (this.solved) return;
    const before = this.position;
    this.#apply(fillNotes(before));
    if (this.position !== before) this.fills += 1;
  }

  /**
   * Show a step of the hint on the board, clamped to its steps. The last step's cell to fill is
   * selected when that step is shown, not before, so the selection doesn't sit in the earlier ones;
   * not with `select` false, when a move of the player's moved the hint on.
   */
  showHintStep(index: number, select = true): void {
    if (this.marks?.kind !== "hint") return;
    const steps = this.marks.steps;
    this.hintStep = Math.max(0, Math.min(index, steps.length - 1));
    const shown = steps[this.hintStep];
    if (select && this.hintStep === steps.length - 1 && shown && "place" in shown) this.select(shown.place[0]);
  }

  isChosen(cell: number): boolean {
    return this.chosen.includes(cell);
  }

  /** Select one cell, dropping any other. */
  select(cell: number): void {
    this.selected = cell;
    this.chosen = [cell];
    this.spotDigit = null;
  }

  /** Add a cell to the selection (a drag, or Shift with an arrow) and move the cursor to it. */
  extend(cell: number): void {
    if (this.selected === null) {
      this.select(cell);
      return;
    }
    if (!this.isChosen(cell)) this.chosen = [...this.chosen, cell];
    this.selected = cell;
  }

  /** Ctrl-click: add the cell, or take it out if it's selected and not the only one. */
  toggle(cell: number): void {
    if (this.selected === null) {
      this.select(cell);
      return;
    }
    if (!this.isChosen(cell)) {
      this.extend(cell);
      return;
    }
    if (!this.several) return;
    this.chosen = this.chosen.filter((c) => c !== cell);
    if (this.selected === cell) this.selected = this.chosen.at(-1) ?? null;
  }

  /** Pin a cell, in place of any other, or take the pin off it. The selection stays as it is. */
  togglePin(cell: number): void {
    this.pinned = this.pinned === cell ? null : cell;
  }

  /** Drop the selection and the spotlight (Esc, Clear, or a click on the page). A pin stays. */
  clear(): void {
    this.selected = null;
    this.chosen = [];
    this.spotDigit = null;
  }

  /**
   * Move the cursor by rows and columns, wrapping at the edges as in the proof of concept; from
   * nothing, select the first cell. With `extend` (Shift), the cells passed join the selection.
   */
  move(rows: number, cols: number, extend = false): void {
    if (this.selected === null) {
      this.select(0);
      return;
    }
    const row = (Math.floor(this.selected / 6) + rows + 6) % 6;
    const col = ((this.selected % 6) + cols + 6) % 6;
    if (extend) this.extend(row * 6 + col);
    else this.select(row * 6 + col);
  }

  /**
   * A digit key: into the selected cell; with several cells, a note in each (or out of each, if all
   * have it); with nothing selected, the spotlight on and off.
   */
  press(digit: number): void {
    if (this.selected === null) {
      this.spotDigit = this.spotDigit === digit ? null : digit;
      return;
    }
    this.#enter(this.chosen, digit, this.notesMode);
  }

  /**
   * A double tap or double click on a cell: if it's empty and its notes hold one digit, put that
   * digit in, as a digit key would outside notes mode. The cell is selected either way.
   */
  placeNote(cell: number): void {
    this.select(cell);
    const notes = noteDigits(this.position, cell);
    const digit = notes[0];
    if (notes.length !== 1 || digit === undefined || valueAt(this.position, cell) !== 0) return;
    this.#enter([cell], digit, false);
  }

  /** A digit into the cells, or a note; the cursor's cell is the one a placed digit celebrates. */
  #enter(cells: readonly number[], digit: number, asNote: boolean): void {
    // A solved board is finished: digits and Erase do nothing, as in the proof of concept.
    if (this.solved || this.selected === null) return;
    const before = this.position;
    this.#apply(enterDigit(before, cells, digit, asNote));
    const cell = this.selected;
    if (this.position !== before && valueAt(this.position, cell) === digit && valueAt(before, cell) !== digit)
      this.#celebrate(before, cell, digit);
  }

  /** What placing the digit finished, compared with the position before. */
  #celebrate(before: Position, cell: number, digit: number): void {
    const fresh = unitsThrough(cell).filter((u) => complete(this.position, u.cells) && !complete(before, u.cells));
    const lines = fresh.filter((u) => u.kind !== "box").map((u) => u.cells);
    const boxes = fresh.filter((u) => u.kind === "box").map((u) => u.cells);
    this.celebration = {
      id: (this.celebration?.id ?? 0) + 1,
      cell,
      digit,
      lines,
      // A unit's cells run left to right and top to bottom; the board finds them by identity.
      inOrder: [...lines, ...boxes].filter((cells) => cells.every((c, i) => valueAt(this.position, c) === i + 1)),
      boxes,
      solved: this.solved,
      digitDone: digitDone(this.position, digit) && !digitDone(before, digit),
      firework: digit === 3 && CORNERS.includes(cell) && valueAt(before, cell) === 0,
    };
  }

  /** Clear the selected cells' digits and notes. */
  erase(): void {
    if (this.selected !== null && !this.solved) this.#apply(erase(this.position, this.chosen));
  }

  toggleNotes(): void {
    this.notesMode = !this.notesMode;
  }

  toggleColor(): void {
    this.colorOpen = !this.colorOpen;
  }

  /** Every selected cell has the colour, so picking it takes it off. */
  hasColor(color: number): boolean {
    return this.chosen.length > 0 && this.chosen.every((cell) => hasColor(this.position, cell, color));
  }

  /**
   * Add a colour to the selected cells, or take it off if all have it; 0 takes every colour off.
   * The popup stays open for the next pick.
   */
  paint(color: number): void {
    if (this.selected !== null) this.#apply(paint(this.position, this.chosen, color));
  }

  /** Esc: close the colour popup if it's open, else drop the selection, else the pin. */
  escape(): void {
    if (this.colorOpen) this.colorOpen = false;
    else if (this.selected === null && this.spotDigit === null) this.pinned = null;
    else this.clear();
  }

  /** Show solution: every cell gets its digit, notes go, and nothing can be undone. */
  reveal(): void {
    this.#history = [];
    this.canUndo = false;
    this.marks = null;
    this.colorOpen = false;
    this.position = { ...this.position, values: this.puzzle.solution.slice(), notes: new Uint8Array(36) };
  }

  undo(): void {
    const previous = this.#history.pop();
    if (!previous) return;
    this.#moved(previous);
    this.canUndo = this.#history.length > 0;
  }

  #apply(next: Position): void {
    if (next === this.position) return;
    this.#history.push(this.position);
    if (this.#history.length > HISTORY_LIMIT) this.#history.shift();
    this.#moved(next);
    this.canUndo = true;
  }

  /**
   * A move to a new position. Check's marks go. The hint just given stays: once its digit is in
   * place it's over, and if the move finished the step shown, the next one not done is shown. A
   * past hint stays until it's closed.
   */
  #moved(next: Position): void {
    const marks = this.marks;
    const wasDone = this.stepsDone[this.hintStep] ?? false;
    this.position = next;
    if (marks?.kind !== "hint") {
      this.marks = null;
      return;
    }
    if (marks.past !== null) return;
    const done = this.stepsDone;
    if (done.at(-1)) this.marks = null;
    else if (!wasDone && done[this.hintStep]) this.showHintStep(this.#nextUndone(this.hintStep), false);
  }
}
