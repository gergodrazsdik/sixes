// SPDX-License-Identifier: GPL-3.0-or-later
// Share links (docs/BRIEF.md, "Routing"): the play view's address with the level, the seed and the
// generator version, for example /play?level=hard&seed=48213&g=1. Opening one makes the same
// puzzle again on the device; a link from another generator version can't, because the same seed
// gives a different puzzle there.

import { GENERATOR_VERSION, LEVELS, isSeed, type Level } from "../engine";

export const isLevel = (value: string | null): value is Level => value !== null && Object.hasOwn(LEVELS, value);

/** The address of a puzzle. */
export const puzzleLink = (level: Level, seed: number, version = GENERATOR_VERSION): string =>
  `/play?level=${level}&seed=${String(seed)}&g=${String(version)}`;

/** What a play address asks for. */
export type Asked =
  /** Nothing usable: no level, or one Sixes doesn't have. */
  | { readonly kind: "none" }
  /** A level, for a new puzzle with a random seed. */
  | { readonly kind: "level"; readonly level: Level }
  /** One puzzle, which this generator makes. A link without `g` is taken as this version's. */
  | { readonly kind: "puzzle"; readonly level: Level; readonly seed: number }
  /** A puzzle from another generator version: it can't be made again. */
  | { readonly kind: "other-version"; readonly level: Level; readonly version: number };

export function readLink(params: URLSearchParams): Asked {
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
