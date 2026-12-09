// SPDX-License-Identifier: GPL-3.0-or-later
// The one random number generator: mulberry32, seeded with an unsigned 32-bit integer. Every random
// choice the generator makes comes from it, so a level and a seed always give the same puzzle. It's
// the generator handover/poc/engine-check.js verified the proof of concept with. Changing it changes
// every seed's puzzle: that needs a new generator version (generate.ts).

import type { Random } from "./generator";

/** The largest seed: seeds are unsigned 32-bit integers, 0 to 4294967295. */
export const MAX_SEED = 0xffffffff;

/** Whether a value can be a seed: an integer from 0 to MAX_SEED. */
export const isSeed = (value: number): boolean => Number.isInteger(value) && value >= 0 && value <= MAX_SEED;

/** mulberry32: a fast 32-bit generator with a full 2^32 period, returning numbers in [0, 1). */
export function mulberry32(seed: number): Random {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
