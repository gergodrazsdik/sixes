// SPDX-License-Identifier: GPL-3.0-or-later
// The engine worker's logic, apart from the worker global so it can be tested in Node.
//
// A worker runs one thing at a time, and making a Hard puzzle can take a second on a phone. So
// generations run in short slices, one request after another: between slices the worker answers
// hints and cancels, and reports progress. A hint never waits for a generation.

import { generating, hint, type Puzzle } from "../engine";
import type { Request, Response } from "./protocol";

/** How long one slice of generation runs before the worker looks at its messages again. */
export const SLICE_MS = 8;

interface Job {
  readonly id: number;
  readonly steps: Generator<number, Puzzle, void>;
}

export interface HostOptions {
  /** Send a response to the page. */
  readonly post: (response: Response) => void;
  /** Run a function soon, after the messages already waiting (a macrotask). */
  readonly schedule: (task: () => void) => void;
  /** A clock in milliseconds, for the slices. */
  readonly now: () => number;
}

export class EngineHost {
  private readonly jobs: Job[] = [];
  private pumping = false;

  constructor(private readonly options: HostOptions) {}

  /** Handle one request from the page. */
  handle(request: Request): void {
    switch (request.kind) {
      case "hint":
        this.answer(request.id, () => ({ id: request.id, kind: "hint", steps: hint(request.grid) }));
        break;
      case "generate":
        this.jobs.push({ id: request.id, steps: generating(request.level, request.seed) });
        this.wake();
        break;
      case "cancel": {
        const index = this.jobs.findIndex((job) => job.id === request.target);
        if (index >= 0) this.jobs.splice(index, 1);
        break;
      }
    }
  }

  private answer(id: number, make: () => Response): void {
    try {
      this.options.post(make());
    } catch (error) {
      this.options.post({ id, kind: "error", message: error instanceof Error ? error.message : String(error) });
    }
  }

  private wake(): void {
    if (this.pumping) return;
    this.pumping = true;
    this.options.schedule(() => {
      this.pump();
    });
  }

  /** Work on the first job for one slice, then let the worker read its messages. */
  private pump(): void {
    this.pumping = false;
    const job = this.jobs[0];
    if (!job) return;
    const end = this.options.now() + SLICE_MS;
    try {
      for (;;) {
        const next = job.steps.next();
        if (next.done) {
          this.jobs.shift();
          this.options.post({ id: job.id, kind: "puzzle", puzzle: next.value });
          break;
        }
        if (this.options.now() >= end) {
          this.options.post({ id: job.id, kind: "progress", attempts: next.value });
          break;
        }
      }
    } catch (error) {
      this.jobs.shift();
      this.options.post({ id: job.id, kind: "error", message: error instanceof Error ? error.message : String(error) });
    }
    if (this.jobs.length) this.wake();
  }
}
