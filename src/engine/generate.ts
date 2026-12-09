// SPDX-License-Identifier: GPL-3.0-or-later
// generate(level, seed): the puzzle a level and a seed stand for. It runs attempt() on one seeded
// stream until an attempt lands in the level's band (rejection sampling), so the same level, seed
// and generator version always give the same puzzle. Share links carry all three.

import { attempt, type Attempt, type Level } from "./generator";
import { isSeed, mulberry32 } from "./random";

/**
 * The generator's version. Raise it, on purpose and in the same pull request, with any change that
 * makes a level and seed give a different puzzle: to the random generator, the grid or unit order,
 * a technique, the ladder or the levels. Links from an older version can't be regenerated, and the
 * recorded seed list test (T-0011) fails until the version and the list are updated together.
 */
export const GENERATOR_VERSION = 1;

/**
 * A cap on attempts, so a generator bug fails instead of hanging. Hard, the level that takes the
 * most, needed 1,172 attempts at worst over 200 seeds (median 132); every attempt is independent,
 * so 20,000 is out of reach in practice.
 */
export const MAX_ATTEMPTS = 20_000;

export interface Puzzle extends Attempt {
  readonly seed: number;
  /** GENERATOR_VERSION when the puzzle was made. */
  readonly version: number;
  /** How many attempts the seed took, this one included. */
  readonly attempts: number;
}

/**
 * generate(), one attempt at a time: yields the number of attempts made after each rejected one,
 * and returns the puzzle. The worker runs it in slices, so it can answer hints and report progress
 * while a puzzle is being made.
 */
export function* generating(level: Level, seed: number): Generator<number, Puzzle, void> {
  if (!isSeed(seed)) throw new RangeError(`not a seed: ${String(seed)} (an integer from 0 to 4294967295)`);
  const rnd = mulberry32(seed);
  for (let attempts = 1; attempts <= MAX_ATTEMPTS; attempts++) {
    const made = attempt(level, rnd);
    if (made) return { ...made, seed, version: GENERATOR_VERSION, attempts };
    yield attempts;
  }
  throw new Error(`no ${level} puzzle from seed ${String(seed)} in ${String(MAX_ATTEMPTS)} attempts`);
}

/** The puzzle for a level and a seed (an unsigned 32-bit integer). */
export function generate(level: Level, seed: number): Puzzle {
  const steps = generating(level, seed);
  for (;;) {
    const next = steps.next();
    if (next.done) return next.value;
  }
}
