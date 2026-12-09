// SPDX-License-Identifier: GPL-3.0-or-later
// T-0009's acceptance test: the TypeScript engine gives the same results as the proof of concept
// (handover/poc/engine.js) for the same random stream. Every attempt, successful or not, and every
// solve and hint step of the puzzles they make, and every step's English hint sentence (T-0019).
// T-0028 deletes this with handover/.
import { readFileSync } from "node:fs";
import { runInThisContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { TECH_TIER, attempt, countSolutions, hint, solve, type Level, type Step } from "../../src/engine";
import { describeStep } from "../../src/i18n/hints";

interface PocUnit {
  kind: string;
  index: number;
}
interface PocStep {
  tech: string;
  tier: number;
  cells: number[];
  place?: { cell: number; digit: number };
  elims?: [number, number][];
  digits?: number[];
  unit?: PocUnit;
  line?: PocUnit;
  box?: PocUnit;
  lines?: PocUnit[];
  cross?: PocUnit[];
  units?: PocUnit[];
  pivot?: number;
  link?: number;
  /** The step in English (describe()). */
  text: string;
}
interface PocAttempt {
  puzzle: number[];
  solution: number[];
  clues: number;
  tier: number;
  counts: Record<string, number>;
}
interface PocEngine {
  attempt(level: string, rnd: () => number): PocAttempt | null;
  solve(grid: number[], maxTier?: number, keepSteps?: boolean): { solved: boolean; tier: number; steps: PocStep[] };
  hint(grid: number[]): PocStep[] | null;
  countSolutions(grid: number[]): number;
}

// engine.js is a plain script that defines `Engine` (and exports it only under CommonJS). This
// package is an ES module, so it's evaluated as a script in this realm and its Engine returned.
const source = readFileSync(new URL("../../handover/poc/engine.js", import.meta.url), "utf8");
const poc = runInThisContext(`(() => {\n${source}\nreturn Engine;\n})()`) as PocEngine;

/** mulberry32, as handover/poc/engine-check.js seeds it. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Both engines' steps in one shape: the fields a hint sentence uses, units as "kind index". */
interface Common {
  tech: string;
  tier: number;
  cells: number[];
  place: [number, number] | null;
  elims: [number, number][];
  digits: number[];
  units: string[];
  pivot: number | null;
  link: number | null;
}
const unitKey = (u: PocUnit): string => `${u.kind} ${String(u.index)}`;

function fromPoc(st: PocStep): Common {
  const units = [st.unit, st.line, st.box, ...(st.lines ?? []), ...(st.cross ?? []), ...(st.units ?? [])];
  return {
    tech: st.tech,
    tier: st.tier,
    cells: st.cells,
    place: st.place ? [st.place.cell, st.place.digit] : null,
    elims: st.elims ?? [],
    digits: st.digits ?? [],
    units: units.filter((u) => u !== undefined).map(unitKey),
    pivot: st.pivot ?? null,
    link: st.link ?? null,
  };
}

function fromPort(st: Step): Common {
  const units = [
    "unit" in st ? st.unit : undefined,
    "line" in st ? st.line : undefined,
    "box" in st ? st.box : undefined,
    ...("lines" in st ? st.lines : []),
    ...("cross" in st ? st.cross : []),
    ...("units" in st ? st.units : []),
  ];
  return {
    tech: st.tech,
    tier: st.tier,
    cells: [...st.cells],
    place: "place" in st ? [st.place[0], st.place[1]] : null,
    elims: "elims" in st ? st.elims.map(([c, d]) => [c, d]) : [],
    digits: "digits" in st ? [...st.digits] : [],
    units: units.filter((u) => u !== undefined).map(unitKey),
    pivot: "pivot" in st ? st.pivot : null,
    link: "link" in st ? st.link : null,
  };
}

const LEVELS: readonly Level[] = ["easy", "medium", "hard", "expert", "master"];
const SEEDS = [12345, 1, 2026];
/** At least this many attempts per level and seed, and on until one makes a puzzle. */
const MIN_ATTEMPTS = 150;
/** Hard makes about one puzzle in 600 attempts (handover/poc/README.md); this leaves room. */
const MAX_ATTEMPTS = 5000;

/** The techniques whose sentences were compared. */
const described = new Set<string>();

describe("the engine port matches the proof of concept", () => {
  for (const seed of SEEDS)
    for (const level of LEVELS)
      it(`${level}, seed ${String(seed)}: the same attempts, solves and hints`, () => {
        const rndPoc = mulberry32(seed);
        const rndPort = mulberry32(seed);
        let made = 0;
        for (let i = 0; i < MAX_ATTEMPTS && (i < MIN_ATTEMPTS || made === 0); i++) {
          const want = poc.attempt(level, rndPoc);
          const got = attempt(level, rndPort);
          expect(got === null, `attempt ${String(i)} succeeded in one engine only`).toBe(want === null);
          if (!want || !got) continue;
          made++;
          expect(Array.from(got.puzzle)).toEqual(want.puzzle);
          expect(Array.from(got.solution)).toEqual(want.solution);
          expect(got.clues).toBe(want.clues);
          expect(got.tier).toBe(want.tier);
          expect(got.counts).toEqual(want.counts);

          const full = solve(got.puzzle, 6, true);
          const fullPoc = poc.solve(want.puzzle, 6, true);
          expect(full.solved).toBe(fullPoc.solved);
          expect(full.tier).toBe(fullPoc.tier);
          expect(full.steps.map(fromPort)).toEqual(fullPoc.steps.map(fromPoc));
          expect(full.steps.map((st) => describeStep(st, "en"))).toEqual(fullPoc.steps.map((st) => st.text));
          for (const st of full.steps) described.add(st.tech);

          expect(hint(got.puzzle)?.map(fromPort)).toEqual(poc.hint(want.puzzle)?.map(fromPoc));
          expect(countSolutions(got.puzzle)).toBe(poc.countSolutions(want.puzzle));
        }
        // At least one puzzle, so its solve and hints were compared too, not only rejections.
        expect(made).toBeGreaterThanOrEqual(1);
      }, 120_000);
});

describe("the hint sentences match the proof of concept's", () => {
  // The seeds above never need a naked triple; this is its fixture (techniques.test.ts, master seed 66).
  it("for a naked triple", () => {
    const grid = "020605000204100540000301040150510403";
    const steps = hint(Uint8Array.from(grid, Number)) ?? [];
    expect(steps.map((st) => st.tech)).toContain("nakedTriple");
    expect(steps.map((st) => describeStep(st, "en"))).toEqual(poc.hint(Array.from(grid, Number))?.map((st) => st.text));
    for (const st of steps) described.add(st.tech);
  });

  it("for every technique", () => {
    expect([...described].sort()).toEqual(Object.keys(TECH_TIER).sort());
  });
});
