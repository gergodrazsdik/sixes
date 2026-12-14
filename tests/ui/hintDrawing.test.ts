// SPDX-License-Identifier: GPL-3.0-or-later
// What a hint's step draws over the board (src/ui/play/hintDrawing.ts), on positions from real
// puzzles where the next hint uses the technique.
import { describe, expect, it } from "vitest";
import { generate, hint, type Level, type Step } from "../../src/engine";
import { enterDigit, startPosition, valueAt, type Position } from "../../src/game/position";
import { candidates, drawStep, keyItems, type Shape } from "../../src/ui/play/hintDrawing";

/** A puzzle with the digits placed, and the hint for it. */
function at(
  level: Level,
  seed: number,
  placed: readonly (readonly [number, number])[],
): {
  position: Position;
  steps: Step[];
} {
  let position = startPosition(generate(level, seed).puzzle);
  for (const [cell, digit] of placed) position = enterDigit(position, [cell], digit, false);
  const steps = hint(position.values);
  if (!steps) throw new Error("no hint");
  return { position, steps };
}

const of = <K extends Shape["kind"]>(shapes: readonly Shape[], kind: K): Extract<Shape, { kind: K }>[] =>
  shapes.filter((s): s is Extract<Shape, { kind: K }> => s.kind === kind);

// Master, seed 1, after ten digits: claiming, then a turbot fish, then a hidden single.
const TURBOT = at("master", 1, [
  [11, 5],
  [18, 1],
  [2, 1],
  [0, 3],
  [24, 5],
  [27, 1],
  [29, 2],
  [26, 4],
  [6, 4],
  [12, 6],
]);

it("finds the positions the tests describe", () => {
  expect(TURBOT.steps.map((s) => s.tech)).toEqual(["claiming", "turbot", "hiddenSingle"]);
});

it("gives an empty cell the digits its row, column and box don't hold, and a filled one none", () => {
  const cand = candidates(TURBOT.position);
  for (let c = 0; c < 36; c++) if (valueAt(TURBOT.position, c)) expect(cand[c]).toBe(0);
  // r6c4 (cell 33): the claiming step removes its 6, so 6 is a candidate before it.
  expect((cand[33] ?? 0) & (1 << 5)).not.toBe(0);
});

describe("a hint's steps, one at a time", () => {
  it("claiming: the line, its box faint, the digit's places ringed, the removals crossed", () => {
    const step = TURBOT.steps[0];
    if (step?.tech !== "claiming") throw new Error("not claiming");
    const shapes = drawStep(TURBOT.steps, 0, TURBOT.position);
    expect(of(shapes, "unit").map((u) => u.faint)).toEqual([false, true]);
    expect(of(shapes, "ring").map((r) => r.spot)).toEqual(step.cells.map((c) => [c, 6]));
    expect(of(shapes, "elim").map((e) => e.spot)).toEqual(step.elims);
    expect(of(shapes, "link")).toEqual([]);
    expect(of(shapes, "done")).toEqual([]);
  });

  it("turbot fish: strong, weak, strong; the removal leads to both ends; the first step's removals done", () => {
    const step = TURBOT.steps[1];
    if (step?.tech !== "turbot") throw new Error("not a turbot fish");
    const [a1, a2, b1, b2] = step.cells;
    const d = step.digits[0];
    const shapes = drawStep(TURBOT.steps, 1, TURBOT.position);
    expect(of(shapes, "link").map((l) => [l.from, l.to, l.strong])).toEqual([
      [[a1, d], [a2, d], true],
      [[a2, d], [b1, d], false],
      [[b1, d], [b2, d], true],
    ]);
    const [elim] = of(shapes, "elim");
    expect(elim?.by).toEqual([
      [a1, d],
      [b2, d],
    ]);
    expect(of(shapes, "done").map((s) => s.spot)).toEqual(
      TURBOT.steps[0] && "elims" in TURBOT.steps[0] ? TURBOT.steps[0].elims : [],
    );
  });

  it("hidden single: the digits that keep it out of the unit's other empty cells, and the digit to place", () => {
    const step = TURBOT.steps[2];
    if (step?.tech !== "hiddenSingle") throw new Error("not a hidden single");
    const shapes = drawStep(TURBOT.steps, 2, TURBOT.position);
    expect(of(shapes, "place").map((s) => s.spot)).toEqual([step.place]);
    // Every other empty cell of the unit is blocked by a beam from a digit that sees it, or lost
    // the digit in an earlier step (crossed out as done).
    const blocked = of(shapes, "beam").flatMap((b) => b.cells);
    const done = of(shapes, "done")
      .filter((s) => s.spot[1] === step.place[1])
      .map((s) => s.spot[0]);
    const open = step.unit.cells.filter((c) => c !== step.place[0] && !valueAt(TURBOT.position, c));
    expect([...blocked, ...done].sort((x, y) => x - y)).toEqual(open);
    for (const beam of of(shapes, "beam")) expect(valueAt(TURBOT.position, beam.from)).toBe(step.place[1]);
    expect(of(shapes, "done").length).toBeGreaterThan(0);
  });

  it("XY-chain: arrows from the first cell's other digit to the last cell's", () => {
    const chain = at("master", 14, [
      [4, 6],
      [35, 6],
      [29, 2],
      [23, 5],
      [30, 5],
      [32, 2],
      [0, 2],
      [18, 3],
      [28, 5],
    ]);
    const step = chain.steps[1];
    if (step?.tech !== "xyChain") throw new Error("not an XY-chain");
    const links = of(drawStep(chain.steps, 1, chain.position), "link");
    const z = step.digits[0];
    expect(links.every((l) => l.arrow)).toBe(true);
    // In a cell strong (it's one or the other), between cells weak (they see each other).
    expect(links.map((l) => l.strong)).toEqual(links.map((_, i) => i % 2 === 0));
    expect(links[0]?.from).toEqual([step.cells[0], z]);
    expect(links.at(-1)?.to).toEqual([step.cells.at(-1), z]);
  });
});

it("lists the symbols a step uses, in the key's order", () => {
  expect(keyItems(drawStep(TURBOT.steps, 1, TURBOT.position))).toEqual([
    "unit",
    "ring",
    "strong",
    "weak",
    "elim",
    "done",
  ]);
  expect(keyItems(drawStep(TURBOT.steps, 2, TURBOT.position))).toEqual(["unit", "ring", "beam", "done", "place"]);
});
