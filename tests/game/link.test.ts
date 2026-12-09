// SPDX-License-Identifier: GPL-3.0-or-later
// Share links: what an address asks for.
import { describe, expect, it } from "vitest";
import { GENERATOR_VERSION } from "../../src/engine";
import { puzzleLink, readLink } from "../../src/game/link";

const read = (query: string): ReturnType<typeof readLink> => readLink(new URLSearchParams(query));

it("writes the level, the seed and the generator version", () => {
  expect(puzzleLink("hard", 48213)).toBe(`/play?level=hard&seed=48213&g=${String(GENERATOR_VERSION)}`);
});

describe("reading an address", () => {
  it("reads its own links back", () => {
    expect(read(puzzleLink("hard", 48213).split("?")[1] ?? "")).toEqual({ kind: "puzzle", level: "hard", seed: 48213 });
  });

  it("takes a link without a version as this one's", () => {
    expect(read("level=easy&seed=0")).toEqual({ kind: "puzzle", level: "easy", seed: 0 });
  });

  it("tells a link from another generator version", () => {
    expect(read(`level=master&seed=1&g=${String(GENERATOR_VERSION + 1)}`)).toEqual({
      kind: "other-version",
      level: "master",
      version: GENERATOR_VERSION + 1,
    });
  });

  it.each([
    ["no seed", "level=medium"],
    ["an empty seed", "level=medium&seed="],
    ["a negative seed", "level=medium&seed=-1"],
    ["a seed past the last", "level=medium&seed=4294967296"],
    ["a fractional seed", "level=medium&seed=1.5"],
  ])("asks for a new puzzle of the level with %s", (_, query) => {
    expect(read(query)).toEqual({ kind: "level", level: "medium" });
  });

  it.each([
    ["nothing", ""],
    ["an unknown level", "level=legendary&seed=1"],
    ["a level that's a property of every object", "level=constructor&seed=1"],
  ])("asks for nothing with %s", (_, query) => {
    expect(read(query)).toEqual({ kind: "none" });
  });

  it("ignores a version that isn't a number", () => {
    expect(read("level=easy&seed=3&g=x")).toEqual({ kind: "puzzle", level: "easy", seed: 3 });
  });
});
