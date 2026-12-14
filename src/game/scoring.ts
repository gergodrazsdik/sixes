// SPDX-License-Identifier: GPL-3.0-or-later
// The score rule (docs/BRIEF.md, "Data and persistence"): the solving time plus a minute per hint,
// and two minutes each time Fill notes was used (T-0041), which counts as a hint in the scores.
// Results are kept per level, with the best time and the hints it took, the last 20 results and
// the day streak.

import type { Level } from "../engine";
import type { GameResult, LevelScore, Scores } from "../storage";

/** What a hint costs, in seconds. */
export const HINT_PENALTY_S = 60;

/** What Fill notes costs, in seconds. */
export const FILL_PENALTY_S = 120;

/** Results kept for Best times' recent games. */
export const RECENT_LIMIT = 20;

/** The final time: seconds played plus the penalty for hints and Fill notes. */
export const finalTime = (elapsed: number, hints: number, fills = 0): number =>
  elapsed + hints * HINT_PENALTY_S + fills * FILL_PENALTY_S;

const pad = (n: number): string => String(n).padStart(2, "0");

/** The local day of a moment, YYYY-MM-DD. */
export const localDay = (date: Date): string =>
  `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Today's local day. */
export const today = (): string => localDay(new Date());

/** The day before a YYYY-MM-DD day. */
export function dayBefore(day: string): string {
  const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d - 1));
  return `${String(date.getUTCFullYear())}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** The streak's days while it lasts: a puzzle solved today or yesterday keeps it; else 0. */
export const liveStreak = (streak: Scores["streak"], day: string): number =>
  streak.last === day || streak.last === dayBefore(day) ? streak.days : 0;

/** A solved puzzle, before it's recorded. */
export interface Solve {
  readonly level: Level;
  readonly seed: number;
  /** Seconds played, without the penalty. */
  readonly elapsed: number;
  readonly hints: number;
  /** Times Fill notes was used. */
  readonly fills: number;
  /** The local day, YYYY-MM-DD. */
  readonly day: string;
}

export interface Recorded {
  readonly scores: Scores;
  readonly result: GameResult;
  /** The level's best before this solve, for Solved's "Previous best". */
  readonly previousBest: LevelScore["best"];
}

/** Add a solve to the scores. A new best needs a lower final time than the old one. */
export function recordSolve(scores: Scores, solve: Solve): Recorded {
  const time = finalTime(solve.elapsed, solve.hints, solve.fills);
  // The scores count Fill notes as a hint.
  const hints = solve.hints + solve.fills;
  const before = scores.levels[solve.level] ?? { solved: 0, clean: 0, totalTime: 0, best: null };
  const best = before.best === null || time < before.best.time;
  const level: LevelScore = {
    solved: before.solved + 1,
    clean: before.clean + (hints === 0 ? 1 : 0),
    totalTime: before.totalTime + time,
    best: best ? { time, hints } : before.best,
  };
  const result: GameResult = { level: solve.level, seed: solve.seed, time, hints, day: solve.day, best };
  const { days, last } = scores.streak;
  // A later solve on the same day, or a clock set back, leaves the streak as it is.
  const streak =
    last !== null && last >= solve.day
      ? scores.streak
      : { days: last === dayBefore(solve.day) ? days + 1 : 1, last: solve.day };
  return {
    scores: {
      levels: { ...scores.levels, [solve.level]: level },
      recent: [result, ...scores.recent].slice(0, RECENT_LIMIT),
      streak,
    },
    result,
    previousBest: before.best,
  };
}
