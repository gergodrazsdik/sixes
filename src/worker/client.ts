// SPDX-License-Identifier: GPL-3.0-or-later
// The page's side of the engine worker: promises for puzzles and hints, and prefetch, which makes
// the next puzzle while the current one is played. Which seed comes next is the game's choice.

import type { Grid, Level, Puzzle, Step } from "../engine";
import type { Request, Response } from "./protocol";

/** What the client needs of a Worker; a real one, or a stand-in in tests. */
export interface WorkerLike {
  postMessage(message: Request): void;
  addEventListener(type: "message", listener: (event: MessageEvent<Response>) => void): void;
}

interface Pending {
  readonly resolve: (response: Response) => void;
  onProgress?: (attempts: number) => void;
}

const key = (level: Level, seed: number): string => `${level}:${String(seed)}`;

export class EngineClient {
  private nextId = 1;
  private readonly pending = new Map<number, Pending>();
  /** Prefetched generations, by level and seed: their request id and their result. */
  private readonly prefetched = new Map<string, { readonly id: number; readonly puzzle: Promise<Puzzle> }>();

  constructor(private readonly worker: WorkerLike) {
    worker.addEventListener("message", (event) => {
      const response = event.data;
      const pending = this.pending.get(response.id);
      if (!pending) return;
      if (response.kind === "progress") {
        pending.onProgress?.(response.attempts);
        return;
      }
      this.pending.delete(response.id);
      pending.resolve(response);
    });
  }

  /**
   * The puzzle for a level and seed. A prefetched one is handed over (its progress, if it's still
   * being made, goes to onProgress from now on).
   */
  generate(level: Level, seed: number, onProgress?: (attempts: number) => void): Promise<Puzzle> {
    const prefetched = this.prefetched.get(key(level, seed));
    if (prefetched) {
      this.prefetched.delete(key(level, seed));
      const pending = this.pending.get(prefetched.id);
      if (pending && onProgress) pending.onProgress = onProgress;
      return prefetched.puzzle;
    }
    return this.request(level, seed, onProgress).puzzle;
  }

  /** Start making a puzzle now, for a later generate() with the same level and seed. */
  prefetch(level: Level, seed: number): void {
    if (this.prefetched.has(key(level, seed))) return;
    const started = this.request(level, seed);
    // A prefetch nobody collects must not surface as an unhandled rejection.
    started.puzzle.catch(() => undefined);
    this.prefetched.set(key(level, seed), started);
  }

  /** Drop every prefetched puzzle that hasn't been collected, and stop making them. */
  dropPrefetched(): void {
    for (const { id } of this.prefetched.values()) {
      this.worker.postMessage({ id: this.nextId++, kind: "cancel", target: id });
      this.pending.delete(id);
    }
    this.prefetched.clear();
  }

  /** The steps up to the next placeable digit, or null if no technique applies. */
  async hint(grid: Grid): Promise<Step[] | null> {
    const id = this.nextId++;
    const response = await this.send({ id, kind: "hint", grid });
    if (response.kind === "hint") return response.steps;
    throw new Error(response.kind === "error" ? response.message : `unexpected ${response.kind} answer`);
  }

  private request(
    level: Level,
    seed: number,
    onProgress?: (attempts: number) => void,
  ): { readonly id: number; readonly puzzle: Promise<Puzzle> } {
    const id = this.nextId++;
    const puzzle = this.send({ id, kind: "generate", level, seed }, onProgress).then((response) => {
      if (response.kind === "puzzle") return response.puzzle;
      throw new Error(response.kind === "error" ? response.message : `unexpected ${response.kind} answer`);
    });
    return { id, puzzle };
  }

  private send(request: Request, onProgress?: (attempts: number) => void): Promise<Response> {
    return new Promise((resolve) => {
      const pending: Pending = { resolve };
      if (onProgress) pending.onProgress = onProgress;
      this.pending.set(request.id, pending);
      this.worker.postMessage(request);
    });
  }
}

/** The client for a new engine worker. */
export function createEngineClient(): EngineClient {
  const worker = new Worker(new URL("./engine.worker.ts", import.meta.url), { type: "module", name: "engine" });
  return new EngineClient(worker);
}
