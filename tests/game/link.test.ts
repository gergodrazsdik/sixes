// SPDX-License-Identifier: GPL-3.0-or-later
// Share links: the code a puzzle's address holds, and what an address asks for.
import { describe, expect, it } from "vitest";
import { GENERATOR_VERSION, LEVELS, type Level } from "../../src/engine";
import { levelLink, puzzleLink, readLink, shareCode } from "../../src/game/link";

const read = (query: string): ReturnType<typeof readLink> => readLink(new URLSearchParams(query));
const queryOf = (link: string): string => link.split("?")[1] ?? "";

describe("the share code", () => {
  it("is the version, then the seed and the level in base 32", () => {
    // Version 1; Hard is the third level: 48213 × 5 + 2 = 241067 = 7bdb in Crockford's base 32.
    expect(shareCode("hard", 48213, 1)).toBe("17bdb");
    expect(shareCode("easy", 0, 1)).toBe("10");
    expect(shareCode("master", 4294967295, 1)).toBe("1kzzzzzz");
    expect(puzzleLink("hard", 48213)).toBe(`/play?p=${shareCode("hard", 48213)}`);
  });

  it("reads back every level, and the first and the last seed", () => {
    for (const level of Object.keys(LEVELS) as Level[])
      for (const seed of [0, 1, 48213, 4294967295])
        expect(read(queryOf(puzzleLink(level, seed)))).toEqual({ kind: "puzzle", level, seed });
  });

  it("reads capitals and the letters that look like digits", () => {
    expect(read("p=17BDB")).toEqual({ kind: "puzzle", level: "hard", seed: 48213 });
    expect(read("p=l7bdb")).toEqual(read("p=17bdb"));
    expect(read("p=1O")).toEqual({ kind: "puzzle", level: "easy", seed: 0 });
  });

  it("tells a code from another generator version", () => {
    expect(read(`p=${shareCode("expert", 7, GENERATOR_VERSION + 1)}`)).toEqual({
      kind: "other-version",
      level: "expert",
      version: GENERATOR_VERSION + 1,
    });
  });

  it.each([
    ["an empty code", "p="],
    ["a version alone", "p=1"],
    ["a character that isn't a digit", "p=1u2"],
    ["too many digits", "p=100000000"],
    ["a seed past the last", "p=1zzzzzzz"],
  ])("asks for nothing with %s", (_, query) => {
    expect(read(query)).toEqual({ kind: "none" });
  });

  it("goes before the old parameters", () => {
    expect(read("p=17bdb&level=easy&seed=3")).toEqual({ kind: "puzzle", level: "hard", seed: 48213 });
  });
});

describe("a level alone", () => {
  it("asks for a new puzzle of the level", () => {
    expect(read(queryOf(levelLink("expert")))).toEqual({ kind: "level", level: "expert" });
  });
});

describe("the links from before the code", () => {
  it("still open their puzzle", () => {
    expect(read(`level=hard&seed=48213&g=${String(GENERATOR_VERSION)}`)).toEqual({
      kind: "puzzle",
      level: "hard",
      seed: 48213,
    });
  });

  it("take a link without a version as this one's", () => {
    expect(read("level=easy&seed=0")).toEqual({ kind: "puzzle", level: "easy", seed: 0 });
  });

  it("tell a link from another generator version", () => {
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
  ])("ask for a new puzzle of the level with %s", (_, query) => {
    expect(read(query)).toEqual({ kind: "level", level: "medium" });
  });

  it.each([
    ["nothing", ""],
    ["an unknown level", "level=legendary&seed=1"],
    ["a level that's a property of every object", "level=constructor&seed=1"],
  ])("ask for nothing with %s", (_, query) => {
    expect(read(query)).toEqual({ kind: "none" });
  });

  it("ignore a version that isn't a number", () => {
    expect(read("level=easy&seed=3&g=x")).toEqual({ kind: "puzzle", level: "easy", seed: 3 });
  });
});
