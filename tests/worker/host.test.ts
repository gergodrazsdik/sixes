// SPDX-License-Identifier: GPL-3.0-or-later
// The worker's logic (src/worker/host.ts), with a manual task queue and a clock that ticks once per
// reading, so the slices are deterministic.
import { describe, expect, it } from "vitest";
import { generate, hint } from "../../src/engine";
import { EngineHost } from "../../src/worker/host";
import type { Response } from "../../src/worker/protocol";

function setup() {
  const posted: Response[] = [];
  const tasks: (() => void)[] = [];
  let clock = 0;
  const host = new EngineHost({
    post: (response) => posted.push(response),
    schedule: (task) => tasks.push(task),
    now: () => clock++,
  });
  /** Run the queued tasks until the host has nothing left to do. */
  const drain = (): void => {
    for (let guard = 0; tasks.length; guard++) {
      if (guard > 100_000) throw new Error("the host never stopped");
      tasks.shift()?.();
    }
  };
  return { host, posted, tasks, drain };
}

const puzzles = (posted: Response[]) => posted.filter((r) => r.kind === "puzzle");

describe("the engine host", () => {
  it("answers a hint at once, even with a generation queued", () => {
    const { host, posted, tasks } = setup();
    const grid = generate("medium", 3).puzzle;
    host.handle({ id: 1, kind: "generate", level: "hard", seed: 1 });
    host.handle({ id: 2, kind: "hint", grid });
    expect(posted).toEqual([{ id: 2, kind: "hint", steps: hint(grid) }]);
    expect(tasks.length).toBe(1); // the generation waits for its first slice
  });

  it("makes generate()'s puzzle in slices, reporting rising progress", () => {
    const { host, posted, drain } = setup();
    host.handle({ id: 7, kind: "generate", level: "medium", seed: 1 });
    drain();
    const progress = posted.filter((r) => r.kind === "progress").map((r) => r.attempts);
    expect(progress.length).toBeGreaterThan(1);
    expect(progress).toEqual([...progress].sort((a, b) => a - b));
    expect(posted.at(-1)).toEqual({ id: 7, kind: "puzzle", puzzle: generate("medium", 1) });
  });

  it("answers hints between the slices of a generation", () => {
    const { host, posted, tasks } = setup();
    const grid = generate("easy", 5).puzzle;
    host.handle({ id: 1, kind: "generate", level: "hard", seed: 1 });
    tasks.shift()?.(); // one slice
    host.handle({ id: 2, kind: "hint", grid });
    expect(posted.at(-1)).toEqual({ id: 2, kind: "hint", steps: hint(grid) });
    expect(puzzles(posted)).toEqual([]);
  });

  it("makes queued puzzles one after another, in order", () => {
    const { host, posted, drain } = setup();
    host.handle({ id: 1, kind: "generate", level: "expert", seed: 4 });
    host.handle({ id: 2, kind: "generate", level: "easy", seed: 4 });
    drain();
    expect(puzzles(posted).map((r) => r.id)).toEqual([1, 2]);
  });

  it("drops a cancelled generation", () => {
    const { host, posted, drain } = setup();
    host.handle({ id: 1, kind: "generate", level: "medium", seed: 2 });
    host.handle({ id: 2, kind: "generate", level: "medium", seed: 3 });
    host.handle({ id: 3, kind: "cancel", target: 2 });
    drain();
    expect(puzzles(posted).map((r) => r.id)).toEqual([1]);
    expect(posted.some((r) => r.id === 2)).toBe(false);
  });

  it("answers a bad seed with an error and carries on", () => {
    const { host, posted, drain } = setup();
    host.handle({ id: 1, kind: "generate", level: "easy", seed: -1 });
    host.handle({ id: 2, kind: "generate", level: "easy", seed: 1 });
    drain();
    expect(posted[0]).toMatchObject({ id: 1, kind: "error" });
    expect(puzzles(posted).map((r) => r.id)).toEqual([2]);
  });
});
