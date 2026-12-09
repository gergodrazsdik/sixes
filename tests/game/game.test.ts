// SPDX-License-Identifier: GPL-3.0-or-later
// A game session: the clock, saving, resuming, and recording the score on a solve. The effects that
// call save() and finish() in the page are covered by the browser smoke test.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { generate } from "../../src/engine";
import { Clock } from "../../src/game/clock.svelte";
import { Game, savedGame } from "../../src/game/game.svelte";
import { valueAt } from "../../src/game/position";
import { openDocuments } from "../../src/storage";
import { MemoryStore } from "../storage/memory";

// Easy, seed 0: 600005 005040 306500 050003 001036 063250; the solution's row 1 is 6 4 2 3 1 5.
const PUZZLE = generate("easy", 0);

/** A clock source the test moves by hand. */
function fakeTime(): { now: () => number; pass: (seconds: number) => void } {
  let ms = 0;
  return {
    now: () => ms,
    pass: (seconds) => {
      ms += seconds * 1000;
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the clock", () => {
  it("counts only while running, and from where it was resumed", () => {
    const time = fakeTime();
    const clock = new Clock(10, time.now);
    time.pass(5);
    clock.tick();
    expect(clock.seconds).toBe(10);
    clock.start();
    expect(clock.running).toBe(true);
    time.pass(3.5);
    vi.advanceTimersByTime(250);
    expect(clock.seconds).toBe(13);
    clock.stop();
    time.pass(60);
    clock.tick();
    expect(clock.seconds).toBe(13);
    expect(clock.running).toBe(false);
    clock.start();
    time.pass(0.6);
    clock.stop();
    expect(clock.seconds).toBe(14);
  });
});

function session(store = new MemoryStore()): { store: MemoryStore; game: Game; time: ReturnType<typeof fakeTime> } {
  const time = fakeTime();
  const docs = openDocuments(store);
  const resumed = savedGame(docs) ?? undefined;
  const game = new Game(resumed?.puzzle ?? PUZZLE, docs, resumed, { now: time.now, today: () => "2026-12-09" });
  return { store, game, time };
}

describe("a game session", () => {
  it("doesn't save a game nobody has touched", () => {
    const { store, game } = session();
    game.save();
    expect(store.items.has("sixes.game")).toBe(false);
  });

  it("saves a move, and resumes with the digit, the undo, the hints and the time", () => {
    const { store, game, time } = session();
    game.clock.start();
    game.play.select(1);
    game.play.press(4);
    game.play.hints = 1;
    time.pass(42);
    game.save();
    expect(store.items.has("sixes.game")).toBe(true);

    const again = session(store).game;
    expect(valueAt(again.play.position, 1)).toBe(4);
    expect(again.play.canUndo).toBe(true);
    expect(again.play.hints).toBe(1);
    expect(again.clock.seconds).toBe(42);
    expect(again.shown).toBe(102);
    again.play.undo();
    expect(valueAt(again.play.position, 1)).toBe(0);
  });

  it("keeps saving after undo back to the start", () => {
    const { store, game } = session();
    game.play.select(1);
    game.play.press(4);
    game.save();
    game.play.undo();
    game.save();
    expect(valueAt(session(store).game.play.position, 1)).toBe(0);
  });

  it("resumes only the puzzle a link asks for", () => {
    const { store, game } = session();
    game.play.select(1);
    game.play.press(4);
    game.save();
    const docs = openDocuments(store);
    expect(savedGame(docs, { level: "easy", seed: 0 })).not.toBeNull();
    expect(savedGame(docs, { level: "easy", seed: 1 })).toBeNull();
    expect(savedGame(docs, { level: "hard", seed: 0 })).toBeNull();
  });

  it("on a solve, stops the clock, records the score and forgets the game", () => {
    const { store, game, time } = session();
    game.clock.start();
    game.play.select(1);
    game.play.press(4);
    game.save();
    for (let cell = 0; cell < 36; cell++) {
      if (valueAt(game.play.position, cell)) continue;
      game.play.select(cell);
      game.play.press(PUZZLE.solution[cell] ?? 0);
    }
    time.pass(200);
    game.play.hints = 1;
    expect(game.play.solved).toBe(true);
    game.finish();
    expect(game.clock.running).toBe(false);
    expect(store.items.has("sixes.game")).toBe(false);
    expect(game.recorded?.result).toEqual({
      level: "easy",
      seed: 0,
      time: 260,
      hints: 1,
      day: "2026-12-09",
      best: true,
    });
    expect(openDocuments(store).scores.read().levels.easy?.solved).toBe(1);
    // Once is enough, and a solved game isn't saved again.
    game.finish();
    game.save();
    expect(openDocuments(store).scores.read().levels.easy?.solved).toBe(1);
    expect(store.items.has("sixes.game")).toBe(false);
  });

  it("Show solution fills the board and ends the game without a score", () => {
    const { store, game } = session();
    game.clock.start();
    game.play.select(1);
    game.play.press(4);
    game.save();
    game.reveal();
    expect(game.play.position.values).toEqual(PUZZLE.solution);
    expect(game.play.canUndo).toBe(false);
    expect(game.clock.running).toBe(false);
    expect(store.items.has("sixes.game")).toBe(false);
    game.finish();
    game.save();
    expect(game.recorded).toBeNull();
    expect(store.items.has("sixes.scores")).toBe(false);
    expect(store.items.has("sixes.game")).toBe(false);
  });

  it("stays playable when storage fails", () => {
    const store = new MemoryStore();
    store.fail = "write";
    const { game } = session(store);
    game.play.select(1);
    game.play.press(4);
    expect(() => {
      game.save();
    }).not.toThrow();
    expect(valueAt(game.play.position, 1)).toBe(4);
  });
});
