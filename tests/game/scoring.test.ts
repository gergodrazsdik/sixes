// SPDX-License-Identifier: GPL-3.0-or-later
// The score rule, best times, recent games and the day streak.
import { describe, expect, it } from "vitest";
import {
  RECENT_LIMIT,
  dayBefore,
  finalTime,
  liveStreak,
  localDay,
  recordSolve,
  type Solve,
} from "../../src/game/scoring";
import { emptyScores, type Scores } from "../../src/storage";

const solve = (change: Partial<Solve> = {}): Solve => ({
  level: "easy",
  seed: 1,
  elapsed: 100,
  hints: 0,
  fills: 0,
  day: "2026-12-09",
  ...change,
});

it("adds a minute per hint and two each time Fill notes was used", () => {
  expect(finalTime(100, 0)).toBe(100);
  expect(finalTime(100, 2)).toBe(220);
  expect(finalTime(100, 2, 1)).toBe(340);
});

it("gives local days, and the day before across months and years", () => {
  expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  expect(dayBefore("2026-12-09")).toBe("2026-12-08");
  expect(dayBefore("2026-03-01")).toBe("2026-02-28");
  expect(dayBefore("2028-03-01")).toBe("2028-02-29");
  expect(dayBefore("2027-01-01")).toBe("2026-12-31");
});

it("keeps a streak while its last day is today or yesterday", () => {
  const streak = { days: 4, last: "2026-12-08" };
  expect(liveStreak(streak, "2026-12-08")).toBe(4);
  expect(liveStreak(streak, "2026-12-09")).toBe(4);
  expect(liveStreak(streak, "2026-12-10")).toBe(0);
  expect(liveStreak({ days: 0, last: null }, "2026-12-09")).toBe(0);
});

describe("recording a solve", () => {
  it("records the first solve of a level as its best", () => {
    const { scores, result, previousBest } = recordSolve(emptyScores(), solve({ hints: 1 }));
    expect(previousBest).toBeNull();
    expect(result).toEqual({ level: "easy", seed: 1, time: 160, hints: 1, day: "2026-12-09", best: true });
    expect(scores.levels.easy).toEqual({ solved: 1, clean: 0, totalTime: 160, best: { time: 160, hints: 1 } });
    expect(scores.recent).toEqual([result]);
    expect(scores.streak).toEqual({ days: 1, last: "2026-12-09" });
  });

  it("counts Fill notes as a hint, at two minutes", () => {
    const { scores, result } = recordSolve(emptyScores(), solve({ hints: 1, fills: 1 }));
    expect(result).toEqual({ level: "easy", seed: 1, time: 280, hints: 2, day: "2026-12-09", best: true });
    expect(scores.levels.easy).toEqual({ solved: 1, clean: 0, totalTime: 280, best: { time: 280, hints: 2 } });
    expect(recordSolve(emptyScores(), solve({ fills: 1 })).scores.levels.easy?.clean).toBe(0);
  });

  it("keeps the best unless the final time beats it, and counts solves without hints", () => {
    let scores: Scores = recordSolve(emptyScores(), solve({ elapsed: 100 })).scores;
    const slower = recordSolve(scores, solve({ elapsed: 100 }));
    expect(slower.result.best).toBe(false);
    expect(slower.previousBest).toEqual({ time: 100, hints: 0 });
    scores = slower.scores;
    // 50 s plus a hint is 110 s: slower than 100 s.
    scores = recordSolve(scores, solve({ elapsed: 50, hints: 1 })).scores;
    const faster = recordSolve(scores, solve({ elapsed: 90 }));
    expect(faster.result.best).toBe(true);
    expect(faster.scores.levels.easy).toEqual({
      solved: 4,
      clean: 3,
      totalTime: 400,
      best: { time: 90, hints: 0 },
    });
  });

  it("keeps levels apart", () => {
    const easy = recordSolve(emptyScores(), solve()).scores;
    const { scores, result } = recordSolve(easy, solve({ level: "hard", elapsed: 500 }));
    expect(result.best).toBe(true);
    expect(Object.keys(scores.levels).sort()).toEqual(["easy", "hard"]);
  });

  it("keeps the last results, newest first", () => {
    let scores = emptyScores();
    for (let seed = 0; seed < RECENT_LIMIT + 3; seed++) scores = recordSolve(scores, solve({ seed })).scores;
    expect(scores.recent).toHaveLength(RECENT_LIMIT);
    expect(scores.recent[0]?.seed).toBe(RECENT_LIMIT + 2);
  });

  it("counts days in a row", () => {
    const day = (d: string, scores: Scores): Scores => recordSolve(scores, solve({ day: d })).scores;
    let scores = day("2026-12-08", emptyScores());
    scores = day("2026-12-08", scores);
    expect(scores.streak).toEqual({ days: 1, last: "2026-12-08" });
    scores = day("2026-12-09", scores);
    expect(scores.streak).toEqual({ days: 2, last: "2026-12-09" });
    // A clock set back leaves it.
    scores = day("2026-12-01", scores);
    expect(scores.streak).toEqual({ days: 2, last: "2026-12-09" });
    // A missed day starts again.
    scores = day("2026-12-11", scores);
    expect(scores.streak).toEqual({ days: 1, last: "2026-12-11" });
  });
});
