// SPDX-License-Identifier: GPL-3.0-or-later
// The game being played, as reactive state: the position, the selection (one cell or several), the
// digit spotlight, notes mode, the colour popup and undo. The rules are in position.ts; this keeps track of them for the screen.
// The clock, scoring and saving join with T-0020.

import type { Puzzle } from "../engine";
import { enterDigit, erase, paint, startPosition, valueAt, type Position } from "./position";

/** Undo steps kept, as in the proof of concept. */
export const HISTORY_LIMIT = 150;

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
    this.#apply(enterDigit(this.position, this.chosen, digit, this.notesMode));
  }

  /** Clear the selected cells' digits and notes. */
  erase(): void {
    if (this.selected !== null) this.#apply(erase(this.position, this.chosen));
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
    this.canUndo = this.#history.length > 0;
  }

  #apply(next: Position): void {
    if (next === this.position) return;
    this.#history.push(this.position);
    if (this.#history.length > HISTORY_LIMIT) this.#history.shift();
    this.position = next;
    this.canUndo = true;
  }
}
