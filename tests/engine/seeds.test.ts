// SPDX-License-Identifier: GPL-3.0-or-later
// The recorded seed list (BRIEF.md, "Quality", "Share links"): these level and seed pairs still give
// exactly the puzzles they gave when recorded, under the same generator version. Share links depend
// on it. A change that alters a puzzle must raise GENERATOR_VERSION (src/engine/generate.ts) and
// re-record the list with `just record-seeds`, in the same pull request.
import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GENERATOR_VERSION, LEVELS, MAX_SEED, generate, type Level } from "../../src/engine";

interface Recorded {
  version: number;
  puzzles: { level: Level; seed: number; puzzle: string; solution: string }[];
}

const FILE = new URL("./recorded-seeds.json", import.meta.url);
const LEVEL_KEYS = Object.keys(LEVELS) as Level[];
/** Both ends of the seed range, the brief's example link seed, and 1. */
const SEEDS = [0, 1, 48213, MAX_SEED];

const digits = (grid: Uint8Array): string => Array.from(grid).join("");

function record(): Recorded {
  return {
    version: GENERATOR_VERSION,
    puzzles: LEVEL_KEYS.flatMap((level) =>
      SEEDS.map((seed) => {
        const p = generate(level, seed);
        return { level, seed, puzzle: digits(p.puzzle), solution: digits(p.solution) };
      }),
    ),
  };
}

if (process.env.RECORD_SEEDS === "1") {
  // `just record-seeds`: write the list for the current generator version.
  it("records the seed list", () => {
    writeFileSync(FILE, `${JSON.stringify(record(), null, 2)}\n`);
  }, 120_000);
} else {
  const recorded = JSON.parse(readFileSync(FILE, "utf8")) as Recorded;

  describe("the recorded seed list", () => {
    it("was recorded with this generator version", () => {
      expect(
        recorded.version,
        "GENERATOR_VERSION changed: re-record the list with `just record-seeds` in the same pull request",
      ).toBe(GENERATOR_VERSION);
    });

    it("covers every level and seed", () => {
      expect(recorded.puzzles.map((p) => `${p.level} ${String(p.seed)}`)).toEqual(
        LEVEL_KEYS.flatMap((level) => SEEDS.map((seed) => `${level} ${String(seed)}`)),
      );
    });

    it.each(recorded.puzzles)(
      "$level, seed $seed still gives its recorded puzzle",
      ({ level, seed, puzzle, solution }) => {
        const p = generate(level, seed);
        const changed =
          "the generator now gives this seed a different puzzle: raise GENERATOR_VERSION " +
          "(src/engine/generate.ts) and re-record with `just record-seeds`, or undo the change";
        expect(digits(p.puzzle), changed).toBe(puzzle);
        expect(digits(p.solution), changed).toBe(solution);
      },
      60_000,
    );
  });
}
