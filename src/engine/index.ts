// SPDX-License-Identifier: GPL-3.0-or-later
// The puzzle engine: pure functions, no DOM, no clock, no Math.random. It imports nothing from
// outside src/engine (ESLint enforces it), so it runs the same in the worker and in Node tests.

export { CELLS, N, boxOf, colOf, rowOf, type Grid, type Unit, type UnitKind } from "./grid";
export { MAX_TIER, TECH_TIER, type Elimination, type Placement, type Step, type TechId } from "./step";
export { hint, rate, solve, type SolveResult, type TechCounts } from "./solver";
export { countSolutions } from "./count";
export { LEVELS, attempt, type Attempt, type Level, type LevelRule, type Random } from "./generator";
export { MAX_SEED, isSeed, mulberry32 } from "./random";
export { GENERATOR_VERSION, MAX_ATTEMPTS, generate, generating, type Puzzle } from "./generate";
