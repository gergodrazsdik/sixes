// SPDX-License-Identifier: GPL-3.0-or-later
// The game being played, as reactive state: the position, the selection (one cell or several), the
// digit spotlight, notes mode, the colour popup, undo, and the marks Hint and Check leave. The rules are in position.ts; this keeps track of them for the screen.
// The clock, scoring and saving join with T-0020.

import type { Grid, Puzzle, Step } from "../engine";
import { enterDigit, erase, isClue, paint, sees, startPosition, valueAt, type Position } from "./position";

/** Undo steps kept, as in the proof of concept. */
export const HISTORY_LIMIT = 150;

/** What a hint costs on the clock (docs/BRIEF.md, "Score rule"). */
export const HINT_PENALTY_S = 60;

/**
 * What Hint or Check left on the board, until the next move. A hint is the engine's steps up to
 * the next digit, for the position it was asked for. Check marks the wrong digits; Hint does the
 * same, free, instead of giving a hint while there are any.
 */
export type Marks =
  | { readonly kind: "hint"; readonly steps: readonly Step[]; readonly position: Position }
  | { readonly kind: "check"; readonly wrong: readonly number[]; readonly left: number; readonly fromHint: boolean };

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
  /** Digits go in as notes. */
  notesMode = $state(false);
  /** The colour popup is open over the digit keys. */
  colorOpen = $state(false);
  canUndo = $state(false);
  /** Hint's or Check's marks, cleared by the next move. */
  marks = $state.raw<Marks | null>(null);
  /** Hints given; each adds HINT_PENALTY_S to the time. */
  hints = $state(0);
  #history: Position[] = [];

  constructor(puzzle: Puzzle) {
    this.puzzle = puzzle;
    this.position = startPosition(puzzle.puzzle);
  }

  /** More than one cell is selected. */
  get several(): boolean {
    return this.chosen.length > 1;
  }

  /**
   * The digit in the spotlight: the selected cell's digit, or the one picked with nothing selected.
   * None while several cells are selected.
   */
  get spotlight(): number | null {
    if (this.selected === null) return this.spotDigit;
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

  /**
   * Hint. With wrong digits on the board, mark them and select the first, and charge nothing.
   * Otherwise ask the engine (`ask`, the worker) for the steps up to the next digit, show them,
   * select the cell they fill, and count the hint. Asking again for the same position does nothing.
   */
  async hint(ask: (grid: Grid) => Promise<Step[] | null>): Promise<void> {
    if (this.solved) return;
    const shown = this.marks;
    if (shown?.kind === "hint" && shown.position === this.position) return;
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
    this.marks = { kind: "hint", steps, position };
    const last = steps.at(-1);
    if (last && "place" in last) this.select(last.place[0]);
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

  /** Drop the selection and the spotlight (Esc, Clear, or a click on the page). */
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
    // A solved board is finished: digits and Erase do nothing, as in the proof of concept.
    if (!this.solved) this.#apply(enterDigit(this.position, this.chosen, digit, this.notesMode));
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

  /** Paint the selected cells (0 takes the colour off). The popup stays open for the next pick. */
  paint(color: number): void {
    if (this.selected !== null) this.#apply(paint(this.position, this.chosen, color));
  }

  /** Esc: close the colour popup if it's open, else drop the selection. */
  escape(): void {
    if (this.colorOpen) this.colorOpen = false;
    else this.clear();
  }

  undo(): void {
    const previous = this.#history.pop();
    if (!previous) return;
    this.position = previous;
    this.marks = null;
    this.canUndo = this.#history.length > 0;
  }

  #apply(next: Position): void {
    if (next === this.position) return;
    this.marks = null;
    this.#history.push(this.position);
    if (this.#history.length > HISTORY_LIMIT) this.#history.shift();
    this.position = next;
    this.canUndo = true;
  }
}
