// SPDX-License-Identifier: GPL-3.0-or-later
// The game's clock: the seconds played, which stop while the game is paused, hidden or solved.
// It counts from a monotonic time source (performance.now in the page), so changing the
// device's clock doesn't change it.

/** How often the shown seconds are brought up to date, in milliseconds. */
const TICK_MS = 250;

export class Clock {
  /** Whole seconds played. */
  seconds = $state(0);
  running = $state(false);
  /** Milliseconds counted before the current run. */
  #banked: number;
  /** When the current run started; null while stopped. */
  #since: number | null = null;
  #timer: ReturnType<typeof setInterval> | undefined;
  readonly #now: () => number;

  constructor(seconds = 0, now: () => number = () => performance.now()) {
    this.#banked = seconds * 1000;
    this.seconds = seconds;
    this.#now = now;
  }

  start(): void {
    if (this.#since !== null) return;
    this.#since = this.#now();
    this.running = true;
    this.#timer = setInterval(() => {
      this.tick();
    }, TICK_MS);
  }

  stop(): void {
    if (this.#since === null) return;
    this.#banked += this.#now() - this.#since;
    this.#since = null;
    this.running = false;
    clearInterval(this.#timer);
    this.tick();
  }

  /** Bring `seconds` up to date. */
  tick(): void {
    const ms = this.#banked + (this.#since === null ? 0 : this.#now() - this.#since);
    this.seconds = Math.floor(ms / 1000);
  }
}
