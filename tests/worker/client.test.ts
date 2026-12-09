// SPDX-License-Identifier: GPL-3.0-or-later
// The page's client (src/worker/client.ts), talking to a real EngineHost in-process through a
// stand-in worker that delivers messages asynchronously, as a worker does.
import { describe, expect, it } from "vitest";
import { generate, hint } from "../../src/engine";
import { EngineClient, type WorkerLike } from "../../src/worker/client";
import { EngineHost } from "../../src/worker/host";
import type { Request, Response } from "../../src/worker/protocol";

function connect() {
  const sent: Request[] = [];
  const listeners: ((event: MessageEvent<Response>) => void)[] = [];
  const host = new EngineHost({
    post: (response) =>
      setTimeout(() => {
        for (const listener of listeners) listener({ data: response } as MessageEvent<Response>);
      }, 0),
    schedule: (task) => setTimeout(task, 0),
    now: () => performance.now(),
  });
  const worker: WorkerLike = {
    postMessage: (request) => {
      sent.push(request);
      setTimeout(() => {
        host.handle(request);
      }, 0);
    },
    addEventListener: (_type, listener) => listeners.push(listener),
  };
  return { client: new EngineClient(worker), sent };
}

describe("the engine client", () => {
  it("resolves generate() with the puzzle, reporting progress on the way", async () => {
    const { client } = connect();
    const progress: number[] = [];
    const puzzle = await client.generate("hard", 1, (attempts) => progress.push(attempts));
    expect(puzzle).toEqual(generate("hard", 1));
    expect(progress.length).toBeGreaterThan(0);
  });

  it("resolves hint() with the engine's steps", async () => {
    const { client } = connect();
    const grid = generate("medium", 9).puzzle;
    expect(await client.hint(grid)).toEqual(hint(grid));
  });

  it("hands over a prefetched puzzle instead of making it again", async () => {
    const { client, sent } = connect();
    client.prefetch("expert", 3);
    client.prefetch("expert", 3); // a second prefetch of the same puzzle is ignored
    const puzzle = await client.generate("expert", 3);
    expect(puzzle).toEqual(generate("expert", 3));
    expect(sent.filter((r) => r.kind === "generate")).toHaveLength(1);
    // Once collected, the same level and seed is made again on request.
    await client.generate("expert", 3);
    expect(sent.filter((r) => r.kind === "generate")).toHaveLength(2);
  });

  it("answers hints while a prefetch is being made", async () => {
    const { client } = connect();
    client.prefetch("hard", 1);
    const grid = generate("easy", 2).puzzle;
    const steps = await client.hint(grid);
    expect(steps).toEqual(hint(grid));
  });

  it("cancels prefetches nobody collected", () => {
    const { client, sent } = connect();
    client.prefetch("hard", 1);
    client.prefetch("hard", 2);
    client.dropPrefetched();
    const generated = sent.filter((r) => r.kind === "generate").map((r) => r.id);
    expect(sent.flatMap((r) => (r.kind === "cancel" ? [r.target] : []))).toEqual(generated);
  });

  it("rejects generate() for a bad seed", async () => {
    const { client } = connect();
    await expect(client.generate("easy", 2 ** 32)).rejects.toThrow(/not a seed/);
  });
});
