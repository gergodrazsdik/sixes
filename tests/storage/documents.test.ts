// SPDX-License-Identifier: GPL-3.0-or-later
// The three documents: their keys, round trips, and what a bad value reads as.
import { describe, expect, it } from "vitest";
import { emptyScores, openDocuments, type SavedGame, type Scores } from "../../src/storage";
import { MemoryStore } from "./memory";

const GAME: SavedGame = {
  level: "easy",
  seed: 0,
  version: 1,
  attempts: 3,
  puzzle: "600005005040306500050003001036063250",
  solution: "642315135642316524254163521436463251",
  tier: 0,
  counts: { lastEmpty: 4, hiddenSingle: 12 },
  position: "x".repeat(108),
  history: [],
  elapsed: 61,
  hints: 1,
  fills: 1,
  hintsAt: ["600005005040306500050003001036063250"],
};

const SCORES: Scores = {
  levels: { easy: { solved: 2, clean: 1, totalTime: 300, best: { time: 120, hints: 0 } } },
  recent: [{ level: "easy", seed: 4, time: 120, hints: 0, day: "2026-12-09", best: true }],
  streak: { days: 3, last: "2026-12-09" },
};

function open(): { store: MemoryStore; docs: ReturnType<typeof openDocuments> } {
  const store = new MemoryStore();
  return { store, docs: openDocuments(store) };
}

describe("sixes.game", () => {
  it("is empty at first, round-trips, and is removed", () => {
    const { store, docs } = open();
    expect(docs.game.read()).toBeNull();
    docs.game.write(GAME);
    expect(store.items.has("sixes.game")).toBe(true);
    expect(docs.game.read()).toEqual(GAME);
    docs.game.remove();
    expect(docs.game.read()).toBeNull();
  });

  it.each([
    ["a puzzle with a letter", { puzzle: "a".repeat(36) }],
    ["a short solution", { solution: "1" }],
    ["a negative time", { elapsed: -1 }],
    ["a count that isn't a number", { counts: { lastEmpty: "4" } }],
    ["a history entry that isn't text", { history: [1] }],
    ["a Fill notes count that isn't a number", { fills: "1" }],
    ["a past hint's board that's too short", { hintsAt: ["1"] }],
  ])("reads nothing for %s", (_, change) => {
    const { store, docs } = open();
    store.items.set("sixes.game", JSON.stringify({ ...GAME, ...change, schema: 4 }));
    expect(docs.game.read()).toBeNull();
  });

  it("migrates a schema 1 game, from before Fill notes, to none used", () => {
    const { store, docs } = open();
    const older = Object.fromEntries(
      Object.entries(GAME).filter(([field]) => field !== "fills" && field !== "hintsAt"),
    );
    store.items.set("sixes.game", JSON.stringify({ ...older, schema: 1 }));
    expect(docs.game.read()).toEqual({ ...GAME, fills: 0, hintsAt: [] });
  });

  it("migrates a schema 2 game, from before past hints, to none", () => {
    const { store, docs } = open();
    const older = Object.fromEntries(Object.entries(GAME).filter(([field]) => field !== "hintsAt"));
    store.items.set("sixes.game", JSON.stringify({ ...older, schema: 2 }));
    expect(docs.game.read()).toEqual({ ...GAME, hintsAt: [] });
  });

  it("migrates a schema 3 game's one colour per cell to masks, in the undo history too", () => {
    const { store, docs } = open();
    const cells = "123456".repeat(12);
    const old = cells + "0123456".padEnd(36, "0");
    const masks = cells + "01248gw".padEnd(36, "0");
    store.items.set("sixes.game", JSON.stringify({ ...GAME, position: old, history: [old], schema: 3 }));
    expect(docs.game.read()).toEqual({ ...GAME, position: masks, history: [masks] });
  });
});

describe("sixes.scores", () => {
  it("is empty at first and round-trips", () => {
    const { docs } = open();
    expect(docs.scores.read()).toEqual(emptyScores());
    docs.scores.write(SCORES);
    expect(docs.scores.read()).toEqual(SCORES);
  });

  it("drops a bad entry and keeps the rest", () => {
    const { store, docs } = open();
    store.items.set(
      "sixes.scores",
      JSON.stringify({
        schema: 1,
        levels: { ...SCORES.levels, hard: { solved: "many" } },
        recent: [...SCORES.recent, { level: "hard", day: "yesterday" }],
        streak: { days: 1, last: "soon" },
      }),
    );
    expect(docs.scores.read()).toEqual({ ...SCORES, streak: { days: 0, last: null } });
  });
});

describe("sixes.settings", () => {
  it("follows the browser and has animations on at first, and round-trips", () => {
    const { docs } = open();
    expect(docs.settings.read()).toEqual({ language: null, animations: true });
    docs.settings.write({ language: "hu", animations: false });
    expect(docs.settings.read()).toEqual({ language: "hu", animations: false });
  });

  it("keeps the good settings when one is bad", () => {
    const { store, docs } = open();
    store.items.set("sixes.settings", JSON.stringify({ schema: 1, language: "hu", animations: "no" }));
    expect(docs.settings.read()).toEqual({ language: "hu", animations: true });
  });
});
