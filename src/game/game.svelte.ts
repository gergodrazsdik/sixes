// SPDX-License-Identifier: GPL-3.0-or-later
// A game session: the play, its clock, and the documents it's saved to. It saves after every move
// and every few seconds of play, and once the puzzle is solved it stops the clock, records the
// score and forgets the game (docs/BRIEF.md, "Data and persistence").

import { untrack } from "svelte";
import { GENERATOR_VERSION, type Level, type Puzzle } from "../engine";
import type { Documents } from "../storage";
import { Clock } from "./clock.svelte";
import { Play } from "./play.svelte";
import type { Position } from "./position";
import { restore, toSaved, type Restored } from "./saved";
import { finalTime, recordSolve, today, type Recorded } from "./scoring";

/** How often the clock's time is saved while playing, in seconds. */
export const SAVE_EVERY_S = 5;

export interface GameOptions {
  /** A monotonic time source in milliseconds, for the clock. */
  readonly now?: () => number;
  /** Today's local day, YYYY-MM-DD, for the scores. */
  readonly today?: () => string;
}

/** Reads its arguments, so the effect that calls it runs again when they change. */
const depend = (...values: readonly unknown[]): number => values.length;

export class Game {
  readonly play: Play;
  readonly clock: Clock;
  /** What the solve recorded, once the puzzle is solved. */
  recorded = $state.raw<Recorded | null>(null);
  /** Show solution ended the game: no score, nothing saved. */
  revealed = $state(false);
  readonly #docs: Documents;
  readonly #today: () => string;
  /** The position a new game starts from: it isn't saved until the player does something. */
  readonly #first: Position;
  #touched: boolean;

  constructor(puzzle: Puzzle, docs: Documents, resumed?: Restored, options: GameOptions = {}) {
    this.play = new Play(puzzle, resumed);
    this.clock = new Clock(resumed?.elapsed ?? 0, options.now);
    this.#docs = docs;
    this.#today = options.today ?? today;
    this.#first = this.play.position;
    this.#touched = resumed !== undefined;
  }

  get level(): Level {
    return this.play.puzzle.level;
  }

  /** The time on the clock: seconds played plus the penalty for hints and Fill notes. */
  get shown(): number {
    return finalTime(this.clock.seconds, this.play.hints, this.play.fills);
  }

  /**
   * Save the game in progress. A new game that nobody has touched isn't saved, so opening a puzzle
   * doesn't replace the saved one until a move is made; a solved game isn't either.
   */
  save(): void {
    const play = this.play;
    if (this.recorded || this.revealed || play.solved) return;
    if (!this.#touched) {
      if (play.position === this.#first && play.hints === 0 && play.fills === 0) return;
      this.#touched = true;
    }
    this.clock.tick();
    this.#docs.game.write(
      toSaved(play.puzzle, play.position, play.history, play.hints, play.fills, play.hintsAt, this.clock.seconds),
    );
  }

  /** Once solved: stop the clock, record the score and forget the game in progress. */
  finish(): void {
    if (this.recorded || this.revealed || !this.play.solved) return;
    this.clock.stop();
    const recorded = recordSolve(this.#docs.scores.read(), {
      level: this.level,
      seed: this.play.puzzle.seed,
      elapsed: this.clock.seconds,
      hints: this.play.hints,
      fills: this.play.fills,
      day: this.#today(),
    });
    this.#docs.scores.write(recorded.scores);
    this.#docs.game.remove();
    this.recorded = recorded;
  }

  /** Show solution: the board shows it, the clock stops, and the game ends without a score. */
  reveal(): void {
    if (this.recorded || this.revealed) return;
    this.revealed = true;
    this.clock.stop();
    this.play.reveal();
    this.#docs.game.remove();
  }

  /** Start over: forget the saved game; the caller starts a new session on the same puzzle. */
  forget(): void {
    this.#docs.game.remove();
  }

  /**
   * Save after every move and hint and every SAVE_EVERY_S seconds, and finish once solved, until
   * the returned function is called. For a component's lifetime.
   */
  watch(): () => void {
    return $effect.root(() => {
      $effect(() => {
        depend(this.play.position, this.play.hints, this.play.fills, Math.floor(this.clock.seconds / SAVE_EVERY_S));
        untrack(() => {
          this.save();
        });
      });
      $effect(() => {
        if (this.play.solved)
          untrack(() => {
            this.finish();
          });
      });
    });
  }
}

/**
 * The saved game to resume, if there is one and it makes sense. With `want`, only a game of that
 * level and seed made by this generator version (a puzzle's link).
 */
export function savedGame(docs: Documents, want?: { readonly level: Level; readonly seed: number }): Restored | null {
  const saved = docs.game.read();
  if (!saved) return null;
  if (want && (saved.level !== want.level || saved.seed !== want.seed || saved.version !== GENERATOR_VERSION))
    return null;
  return restore(saved);
}
