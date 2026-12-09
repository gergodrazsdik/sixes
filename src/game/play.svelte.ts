// SPDX-License-Identifier: GPL-3.0-or-later
// The game being played, as reactive state: the position, the selection, the digit spotlight,
// notes mode and undo. The rules are in position.ts; this keeps track of them for the screen.
// The clock, scoring and saving join with T-0020.

import type { Puzzle } from "../engine";
import { enterDigit, erase, startPosition, valueAt, type Position } from "./position";

/** Undo steps kept, as in the proof of concept. */
export const HISTORY_LIMIT = 150;

export class Play {
  readonly puzzle: Puzzle;
  /** The current position. Replaced, never changed in place, so old ones can be undone to. */
  position = $state.raw<Position>() as Position;
  /** The selected cell, or null. */
  selected = $state<number | null>(null);
  /** The digit spotlit while nothing is selected (a digit key pressed with no cell selected). */
  spotDigit = $state<number | null>(null);
  /** Digits go in as notes. */
  notesMode = $state(false);
  canUndo = $state(false);
  #history: Position[] = [];

  constructor(puzzle: Puzzle) {
    this.puzzle = puzzle;
    this.position = startPosition(puzzle.puzzle);
  }

  /** The digit in the spotlight: the selected cell's digit, or the one picked with nothing selected. */
  get spotlight(): number | null {
    if (this.selected === null) return this.spotDigit;
    return valueAt(this.position, this.selected) || null;
  }

  select(cell: number): void {
    this.selected = cell;
    this.spotDigit = null;
  }

  /** Drop the selection and the spotlight (Esc, or a click on the page). */
  clear(): void {
    this.selected = null;
    this.spotDigit = null;
  }

  /** Move the selection by rows and columns, stopping at the edges; from nothing, select the first cell. */
  move(rows: number, cols: number): void {
    if (this.selected === null) {
      this.select(0);
      return;
    }
    const row = Math.min(5, Math.max(0, Math.floor(this.selected / 6) + rows));
    const col = Math.min(5, Math.max(0, (this.selected % 6) + cols));
    this.select(row * 6 + col);
  }

  /** A digit key: into the selected cell, or, with nothing selected, the spotlight on and off. */
  press(digit: number): void {
    if (this.selected === null) {
      this.spotDigit = this.spotDigit === digit ? null : digit;
      return;
    }
    this.#apply(enterDigit(this.position, [this.selected], digit, this.notesMode));
  }

  erase(): void {
    if (this.selected !== null) this.#apply(erase(this.position, [this.selected]));
  }

  toggleNotes(): void {
    this.notesMode = !this.notesMode;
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
