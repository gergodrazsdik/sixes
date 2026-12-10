// SPDX-License-Identifier: GPL-3.0-or-later
// Seeded generation (T-0010): the random generator, generate(level, seed) and the generator version.
// The per-level batches and the recorded seed list are T-0011.
import { describe, expect, it } from "vitest";
import {
  GENERATOR_VERSION,
  LEVELS,
  MAX_SEED,
  countSolutions,
  generate,
  isSeed,
  mulberry32,
  type Level,
} from "../../src/engine";

const LEVEL_KEYS = Object.keys(LEVELS) as Level[];

describe("mulberry32", () => {
  // From the reference implementation, the proof of concept's engine-check.js, which verified the proof
  // of concept: a change here changes every seed's puzzle and needs a new generator version.
  const vectors: [number, number[]][] = [
    [0, [0.26642920868471265, 0.0003297457005828619, 0.2232720274478197, 0.1462021479383111]],
    [12345, [0.9797282677609473, 0.3067522644996643, 0.484205421525985, 0.817934412509203]],
    [4294967295, [0.8964226141106337, 0.189478256739676, 0.7156526781618595, 0.9440599093213677]],
  ];

  it.each(vectors)("seed %i gives the reference sequence", (seed, want) => {
    const rnd = mulberry32(seed);
    expect(want.map(() => rnd())).toEqual(want);
  });

  it("stays in [0, 1)", () => {
    const rnd = mulberry32(7);
    for (let i = 0; i < 10_000; i++) {
      const x = rnd();
      expect(x >= 0 && x < 1).toBe(true);
    }
  });
});

describe("isSeed", () => {
  it("accepts the unsigned 32-bit integers", () => {
    expect([0, 1, 48213, MAX_SEED].every(isSeed)).toBe(true);
  });

  it("refuses anything else", () => {
    expect([-1, MAX_SEED + 1, 1.5, Number.NaN, Number.POSITIVE_INFINITY].some(isSeed)).toBe(false);
  });
});

describe("generate", () => {
  it.each(LEVEL_KEYS)("%s: the same seed gives the same puzzle", (level) => {
    expect(generate(level, 48213)).toEqual(generate(level, 48213));
  });

  it.each(LEVEL_KEYS)("%s: a fair puzzle in the level's band, with its seed and version", (level) => {
    const p = generate(level, 2026);
    const rule = LEVELS[level];
    expect(p.level).toBe(level);
    expect(p.seed).toBe(2026);
    expect(p.version).toBe(GENERATOR_VERSION);
    expect(p.attempts).toBeGreaterThanOrEqual(1);
    expect(p.tier).toBeGreaterThanOrEqual(rule.floor);
    expect(p.tier).toBeLessThanOrEqual(rule.ceil);
    expect(countSolutions(p.puzzle)).toBe(1);
    // Every clue is the solution's digit, and the clue count is right.
    const clues = Array.from(p.puzzle).filter((d, i) => {
      if (d) expect(d).toBe(p.solution[i]);
      return d !== 0;
    });
    expect(clues).toHaveLength(p.clues);
    expect(Array.from(p.solution).includes(0)).toBe(false);
  });

  it("gives different puzzles for different seeds", () => {
    const a = generate("medium", 1);
    const b = generate("medium", 2);
    expect(Array.from(a.puzzle)).not.toEqual(Array.from(b.puzzle));
  });

  it.each([-1, MAX_SEED + 1, 0.5, Number.NaN])("refuses the seed %s", (seed) => {
    expect(() => generate("easy", seed)).toThrow(RangeError);
  });
});
