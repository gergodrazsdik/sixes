// SPDX-License-Identifier: GPL-3.0-or-later
// One fixed position per technique (BRIEF.md, "Quality"): from these digits, with candidates worked
// out fresh, the cheapest step is that technique, and it's exactly this step. The positions were
// taken from seeded puzzles (the comments say which); each step is also checked against the
// position's one solution, so a fixture can't record a wrong deduction.
import { describe, expect, it } from "vitest";
import { TECH_TIER, countSolutions, hint, solve, type Step, type TechId } from "../../src/engine";

/** A step in a comparable form: units as "kind index", absent fields left out. */
interface Expected {
  tech: TechId;
  tier: number;
  cells: readonly number[];
  place?: readonly [number, number];
  elims?: readonly (readonly [number, number])[];
  digits?: readonly number[];
  units?: readonly string[];
  pivot?: number;
  link?: number;
}

function normalize(st: Step): Expected {
  const units = [
    "unit" in st ? st.unit : undefined,
    "line" in st ? st.line : undefined,
    "box" in st ? st.box : undefined,
    ...("lines" in st ? st.lines : []),
    ...("cross" in st ? st.cross : []),
    ...("units" in st ? st.units : []),
  ]
    .filter((u) => u !== undefined)
    .map((u) => `${u.kind} ${String(u.index)}`);
  const out: Expected = { tech: st.tech, tier: st.tier, cells: st.cells };
  if ("place" in st) out.place = st.place;
  if ("elims" in st) out.elims = st.elims;
  if ("digits" in st) out.digits = st.digits;
  if (units.length) out.units = units;
  if ("pivot" in st) out.pivot = st.pivot;
  if ("link" in st) out.link = st.link;
  return out;
}

const parse = (grid: string): Uint8Array => Uint8Array.from(grid, (c) => Number(c));

const FIXTURES: readonly { grid: string; step: Expected }[] = [
  {
    // easy, seed 1
    grid: "560241241060015020020500002050000600",
    step: { tech: "fullHouse", tier: 1, cells: [2], place: [2, 3], units: ["box 0"] },
  },
  {
    // easy, seed 1
    grid: "060241241060015020020500002050000600",
    step: { tech: "hiddenSingle", tier: 1, cells: [0], place: [0, 5], units: ["box 0"] },
  },
  {
    // medium, seed 1
    grid: "506020030600000200010406003042420060",
    step: { tech: "nakedSingle", tier: 2, cells: [1], place: [1, 4] },
  },
  {
    // hard, seed 1
    grid: "004016006420541632632100000201000000",
    step: {
      tech: "pointing",
      tier: 3,
      cells: [0, 6],
      elims: [
        [24, 3],
        [30, 3],
      ],
      digits: [3],
      units: ["box 0", "col 0"],
    },
  },
  {
    // hard, seed 98
    grid: "500000102400201003300000613200425361",
    step: {
      tech: "claiming",
      tier: 3,
      cells: [15, 21],
      elims: [
        [16, 5],
        [22, 5],
        [23, 5],
      ],
      digits: [5],
      units: ["col 3", "box 3"],
    },
  },
  {
    // hard, seed 10
    grid: "400000001500502300100025600230000056",
    step: {
      tech: "nakedPair",
      tier: 4,
      cells: [3, 4],
      elims: [
        [5, 1],
        [10, 6],
      ],
      digits: [1, 6],
      units: ["box 1"],
    },
  },
  {
    // hard, seed 196
    grid: "060201200006050300430060020603000020",
    step: {
      tech: "hiddenPair",
      tier: 4,
      cells: [30, 32],
      elims: [
        [30, 1],
        [30, 5],
        [32, 1],
        [32, 4],
        [32, 5],
      ],
      digits: [3, 6],
      units: ["box 4"],
    },
  },
  {
    // master, seed 66
    grid: "020605000204100540000301040150510403",
    step: {
      tech: "nakedTriple",
      tier: 4,
      cells: [14, 26, 32],
      elims: [
        [2, 3],
        [8, 3],
        [8, 6],
        [20, 2],
        [20, 6],
      ],
      digits: [2, 3, 6],
      units: ["col 2"],
    },
  },
  {
    // expert, seed 2
    grid: "250004046520514236632145005400400050",
    step: {
      tech: "xWing",
      tier: 5,
      cells: [6, 11, 24, 29],
      elims: [[35, 3]],
      digits: [3],
      units: ["row 1", "row 4", "col 0", "col 5"],
    },
  },
  {
    // expert, seed 10
    grid: "300012021043000125215364102406060201",
    step: { tech: "xyWing", tier: 5, cells: [6, 1, 12], elims: [[13, 4]], digits: [4], pivot: 6 },
  },
  {
    // master, seed 2
    grid: "001002423165010023302010205001130250",
    step: {
      tech: "turbot",
      tier: 6,
      cells: [19, 14, 32, 35],
      elims: [[23, 4]],
      digits: [4],
      units: ["box 2", "row 5"],
    },
  },
  {
    // master, seed 29
    grid: "603200005030364512152000501004006100",
    step: {
      tech: "wWing",
      tier: 6,
      cells: [9, 27, 28, 22],
      elims: [
        [4, 4],
        [21, 4],
      ],
      digits: [4],
      units: ["box 5"],
      link: 6,
    },
  },
  {
    // master, seed 77
    grid: "500160016050002001140006000310001600",
    step: {
      tech: "xyChain",
      tier: 6,
      cells: [2, 20, 21, 9],
      elims: [
        [5, 4],
        [6, 4],
      ],
      digits: [4],
    },
  },
];

describe("each technique, from a fixed position", () => {
  it("covers all thirteen techniques", () => {
    expect(FIXTURES.map((f) => f.step.tech).sort()).toEqual(Object.keys(TECH_TIER).sort());
  });

  it.each(FIXTURES)("$step.tech", ({ grid, step }) => {
    const position = parse(grid);
    const first = hint(position)?.[0];
    expect(first && normalize(first)).toEqual(step);

    // The step is true: the position has one solution, and the step agrees with it.
    expect(countSolutions(position)).toBe(1);
    const solved = solve(position);
    expect(solved.solved).toBe(true);
    const solution = solved.grid;
    if (step.place) expect(solution[step.place[0]]).toBe(step.place[1]);
    for (const [cell, digit] of step.elims ?? []) expect(solution[cell]).not.toBe(digit);
  });
});
