// SPDX-License-Identifier: GPL-3.0-or-later
// The scan's timing (Scan.svelte), shared by the generating board and the board.

/** One sweep, in milliseconds. */
export const SWEEP_MS = 2200;

/** Milliseconds into the current sweep of the scan inside `host`, or 0 if none is moving. */
export function sweepAt(host: Element | undefined): number {
  const time = host?.querySelector(".scan")?.getAnimations()[0]?.currentTime;
  return typeof time === "number" ? time % SWEEP_MS : 0;
}
