// SPDX-License-Identifier: GPL-3.0-or-later
// Hint sentences (BRIEF.md, "Quality": every technique has a hint template in both languages). One
// step of each technique, built by hand. The English wording matched the proof of concept's, which
// tests/engine/poc-parity.test.ts checked until T-0028 removed the proof of concept.
import { describe, expect, it } from "vitest";
import { TECH_TIER, type Step, type TechId, type Unit, type UnitKind } from "../../src/engine";
import { describeStep, techName } from "../../src/i18n/hints";
import { languages } from "../../src/i18n/messages";

const unit = (kind: UnitKind, index: number): Unit => ({ kind, index, cells: [] });
const elims = [
  [2, 4],
  [8, 4],
] as const;

/** One step per technique, in the shapes the engine makes (src/engine/step.ts). */
const STEPS: Readonly<Record<TechId, Step>> = {
  fullHouse: { tech: "fullHouse", tier: 1, cells: [13], place: [13, 5], unit: unit("row", 2) },
  hiddenSingle: { tech: "hiddenSingle", tier: 1, cells: [4], place: [4, 1], unit: unit("box", 1) },
  nakedSingle: { tech: "nakedSingle", tier: 2, cells: [7], place: [7, 3] },
  pointing: {
    tech: "pointing",
    tier: 3,
    cells: [0, 1],
    elims,
    digits: [4],
    unit: unit("box", 0),
    line: unit("row", 0),
  },
  claiming: { tech: "claiming", tier: 3, cells: [0, 6], elims, digits: [4], unit: unit("col", 0), box: unit("box", 0) },
  nakedPair: { tech: "nakedPair", tier: 4, cells: [0, 1], elims, digits: [2, 4], unit: unit("row", 0) },
  hiddenPair: { tech: "hiddenPair", tier: 4, cells: [0, 1], elims, digits: [2, 5], unit: unit("row", 0) },
  nakedTriple: { tech: "nakedTriple", tier: 4, cells: [14, 26, 32], elims, digits: [2, 3, 6], unit: unit("col", 2) },
  xWing: {
    tech: "xWing",
    tier: 5,
    cells: [6, 10, 30, 34],
    elims,
    digits: [3],
    lines: [unit("row", 1), unit("row", 5)],
    cross: [unit("col", 0), unit("col", 4)],
  },
  xyWing: { tech: "xyWing", tier: 5, cells: [0, 3, 12], elims, digits: [6], pivot: 0 },
  turbot: {
    tech: "turbot",
    tier: 6,
    cells: [9, 11, 17, 22],
    elims,
    digits: [4],
    units: [unit("row", 1), unit("row", 2)],
  },
  wWing: { tech: "wWing", tier: 6, cells: [0, 24, 28, 35], elims, digits: [5], link: 1, unit: unit("row", 4) },
  xyChain: { tech: "xyChain", tier: 6, cells: [0, 3, 21, 23], elims, digits: [2] },
};

describe("hint sentences", () => {
  it("exist for every technique, in every language, with every placeholder filled", () => {
    expect(Object.keys(STEPS).sort()).toEqual(Object.keys(TECH_TIER).sort());
    for (const language of languages)
      for (const step of Object.values(STEPS)) {
        const text = describeStep(step, language);
        expect(text, `${language} ${step.tech}`).not.toMatch(/[{}]|undefined|NaN/);
        expect(text, `${language} ${step.tech}`).toMatch(/^\S.*[.]$/);
        expect(techName(step.tech, language).trim(), `${language} ${step.tech}`).not.toBe("");
      }
  });

  it("read as the proof of concept's in English", () => {
    expect(describeStep(STEPS.fullHouse, "en")).toBe("Row 3 has one empty cell left, so r3c2 is 5.");
    expect(describeStep(STEPS.turbot, "en")).toBe(
      "Row 2 and row 3 each have only two places for 4, and r2c6 sees r3c6. So r2c4 or r4c5 is 4. That rules out 4 in r1c3 and r2c3.",
    );
  });

  it("put the right article and case in Hungarian", () => {
    expect(describeStep(STEPS.hiddenSingle, "hu")).toBe("A 2. blokkban az 1 csak ide fér: s1o5.");
    expect(describeStep(STEPS.fullHouse, "hu")).toBe("A 3. sor egyetlen üres cellája s3o2, így értéke 5.");
    expect(describeStep(STEPS.xWing, "hu")).toBe(
      "A 2. sorban és a 6. sorban a 3 csak az 1. oszlopban és az 5. oszlopban lehet. Így a 3 kizárható innen: s1o3 és s2o3.",
    );
  });
});
