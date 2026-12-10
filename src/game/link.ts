// SPDX-License-Identifier: GPL-3.0-or-later
// Share links (docs/adr/0002-share-codes.md): the play view's address holds one short code for the
// puzzle, /play?p=1b8nb7. Its first character is the generator version; the rest is the seed and
// the level as one number, seed × 5 + the level's place, in Crockford's base 32 (digits and
// lowercase letters without i, l, o and u, so it reads aloud and types without mix-ups). Opening
// one makes the same puzzle again on the device; a code from another generator version can't,
// because the same seed gives a different puzzle there.
//
// The links from before the code, /play?level=hard&seed=48213&g=1, still open, and a level alone,
// /play?level=hard, still asks for a new puzzle of that level.

import { GENERATOR_VERSION, LEVELS, isSeed, type Level } from "../engine";

export const isLevel = (value: string | null): value is Level => value !== null && Object.hasOwn(LEVELS, value);

/** The levels in their order, which numbers them in a code. */
const ORDER = Object.keys(LEVELS) as Level[];

/** Crockford's base 32: no i, l, o or u. */
const DIGITS = "0123456789abcdefghjkmnpqrstvwxyz";

/** Read as the digits they look like, in any case. */
const ALIASES: Readonly<Record<string, string>> = { i: "1", l: "1", o: "0" };

/** A seed and a level fit in seven digits: (2³² − 1) × 5 + 4 < 32⁷. */
const MAX_DIGITS = 7;

function encode(n: number): string {
  let text = "";
  do {
    text = (DIGITS[n % 32] ?? "") + text;
    n = Math.floor(n / 32);
  } while (n > 0);
  return text;
}

/** The number a run of digits spells, or null if one isn't a digit. */
function decode(text: string): number | null {
  let n = 0;
  for (const raw of text.toLowerCase()) {
    const digit = DIGITS.indexOf(ALIASES[raw] ?? raw);
    if (digit < 0) return null;
    n = n * 32 + digit;
  }
  return n;
}

/**
 * The code of a puzzle. A version past 31 would take a second character, and with it a new
 * format: ADR 0002 says how.
 */
export function shareCode(level: Level, seed: number, version = GENERATOR_VERSION): string {
  return encode(version) + encode(seed * ORDER.length + ORDER.indexOf(level));
}

/** The address of a puzzle. */
export const puzzleLink = (level: Level, seed: number, version = GENERATOR_VERSION): string =>
  `/play?p=${shareCode(level, seed, version)}`;

/** The address of a new puzzle of a level. */
export const levelLink = (level: Level): string => `/play?level=${level}`;

/** What a play address asks for. */
export type Asked =
  /** Nothing usable: no level, or one Sixes doesn't have, or a code that isn't one. */
  | { readonly kind: "none" }
  /** A level, for a new puzzle with a random seed. */
  | { readonly kind: "level"; readonly level: Level }
  /** One puzzle, which this generator makes. An old link without `g` is taken as this version's. */
  | { readonly kind: "puzzle"; readonly level: Level; readonly seed: number }
  /** A puzzle from another generator version: it can't be made again. */
  | { readonly kind: "other-version"; readonly level: Level; readonly version: number };

/** A share code, read. */
function readCode(code: string): Asked {
  if (code.length < 2 || code.length > 1 + MAX_DIGITS) return { kind: "none" };
  const version = decode(code.slice(0, 1));
  const n = decode(code.slice(1));
  if (version === null || n === null) return { kind: "none" };
  const seed = Math.floor(n / ORDER.length);
  const level = ORDER[n % ORDER.length];
  if (level === undefined || !isSeed(seed)) return { kind: "none" };
  if (version !== GENERATOR_VERSION) return { kind: "other-version", level, version };
  return { kind: "puzzle", level, seed };
}

export function readLink(params: URLSearchParams): Asked {
  const code = params.get("p");
  if (code !== null) return readCode(code);
  // The links from before the code.
  const level = params.get("level");
  if (!isLevel(level)) return { kind: "none" };
  const seedText = params.get("seed");
  const seed = Number(seedText);
  if (seedText === null || seedText === "" || !isSeed(seed)) return { kind: "level", level };
  const versionText = params.get("g");
  const version = Number(versionText);
  if (versionText !== null && versionText !== "" && version !== GENERATOR_VERSION && Number.isInteger(version))
    return { kind: "other-version", level, version };
  return { kind: "puzzle", level, seed };
}
