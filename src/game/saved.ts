// SPDX-License-Identifier: GPL-3.0-or-later
// The game in progress to and from its stored form (src/storage, `sixes.game`). The puzzle is
// stored whole, so a saved game resumes without the worker, whatever the generator version. A
// position is 108 characters: 36 digits, then 36 note masks and 36 colour masks, one character each.

import { CELLS, LEVELS, TECH_TIER, type Grid, type Level, type Puzzle, type TechCounts, type TechId } from "../engine";
import type { SavedGame } from "../storage";
import type { Position } from "./position";

/** Undo steps kept in the saved game (the game itself keeps HISTORY_LIMIT): about 5 KB. */
export const SAVED_HISTORY = 50;

/** A mask of notes or colours (0 to 63) as one character. */
const MASK_CODE = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_";

const gridCode = (grid: ArrayLike<number>): string => Array.from(grid, String).join("");

const maskCode = (masks: Uint8Array): string => Array.from(masks, (mask) => MASK_CODE[mask] ?? "0").join("");

export const encodePosition = (p: Position): string => gridCode(p.values) + maskCode(p.notes) + maskCode(p.colors);

/** A grid from digits, or null when a character isn't a digit from 0 to max. */
function gridOf(code: string, max: number): Uint8Array | null {
  const grid = new Uint8Array(code.length);
  for (let i = 0; i < code.length; i++) {
    const d = code.charCodeAt(i) - 48;
    if (d < 0 || d > max) return null;
    grid[i] = d;
  }
  return grid;
}

/**
 * A position from its code, or null when it doesn't fit the clues: every clue in its place, every
 * other digit from 1 to 6, notes only in empty cells.
 */
export function decodePosition(code: string, clues: Uint8Array): Position | null {
  if (code.length !== CELLS * 3) return null;
  const values = gridOf(code.slice(0, CELLS), 6);
  if (!values) return null;
  const notes = new Uint8Array(CELLS);
  const colors = new Uint8Array(CELLS);
  for (let c = 0; c < CELLS; c++) {
    const mask = MASK_CODE.indexOf(code.charAt(CELLS + c));
    const painted = MASK_CODE.indexOf(code.charAt(CELLS * 2 + c));
    if (mask < 0 || painted < 0 || (mask && values[c])) return null;
    if (clues[c] && values[c] !== clues[c]) return null;
    notes[c] = mask;
    colors[c] = painted;
  }
  return { clues, values, notes, colors };
}

const isLevel = (value: string): value is Level => Object.hasOwn(LEVELS, value);
const isTech = (value: string): value is TechId => Object.hasOwn(TECH_TIER, value);

function countsOf(stored: SavedGame["counts"]): TechCounts | null {
  const counts: TechCounts = {};
  for (const [tech, n] of Object.entries(stored)) {
    if (!isTech(tech)) return null;
    counts[tech] = n;
  }
  return counts;
}

/**
 * The game to resume: the puzzle, the position, the undo history, the hints, Fill notes, the boards
 * past hints were given for, and the time.
 */
export interface Restored {
  readonly puzzle: Puzzle;
  readonly position: Position;
  readonly history: readonly Position[];
  readonly hints: number;
  readonly fills: number;
  readonly hintsAt: readonly Grid[];
  readonly elapsed: number;
}

/** The stored game, or null when it doesn't make sense (then the game starts afresh). */
export function restore(saved: SavedGame): Restored | null {
  const { level, puzzle: puzzleCode, solution: solutionCode } = saved;
  const clues = gridOf(puzzleCode, 6);
  const solution = gridOf(solutionCode, 6);
  const counts = countsOf(saved.counts);
  if (!isLevel(level) || !clues || !solution || !counts) return null;
  if (solution.some((d, c) => d === 0 || (clues[c] !== 0 && clues[c] !== d))) return null;
  const position = decodePosition(saved.position, clues);
  const history = saved.history.map((code) => decodePosition(code, clues));
  if (!position || history.some((p) => p === null)) return null;
  // A past hint's board holds the clues; else it's dropped, and the game still resumes.
  const hintsAt = saved.hintsAt
    .map((code) => gridOf(code, 6))
    .filter((g): g is Uint8Array => g !== null && clues.every((d, c) => d === 0 || g[c] === d));
  const puzzle: Puzzle = {
    level,
    puzzle: clues,
    solution,
    clues: clues.filter((d) => d !== 0).length,
    tier: saved.tier,
    counts,
    seed: saved.seed,
    version: saved.version,
    attempts: saved.attempts,
  };
  return {
    puzzle,
    position,
    history: history.filter((p): p is Position => p !== null),
    hints: saved.hints,
    fills: saved.fills,
    hintsAt,
    elapsed: saved.elapsed,
  };
}

/** The game in its stored form. */
export function toSaved(
  puzzle: Puzzle,
  position: Position,
  history: readonly Position[],
  hints: number,
  fills: number,
  hintsAt: readonly Grid[],
  elapsed: number,
): SavedGame {
  return {
    level: puzzle.level,
    seed: puzzle.seed,
    version: puzzle.version,
    attempts: puzzle.attempts,
    puzzle: gridCode(puzzle.puzzle),
    solution: gridCode(puzzle.solution),
    tier: puzzle.tier,
    counts: { ...puzzle.counts },
    position: encodePosition(position),
    history: history.slice(-SAVED_HISTORY).map(encodePosition),
    elapsed,
    hints,
    fills,
    hintsAt: hintsAt.map(gridCode),
  };
}
