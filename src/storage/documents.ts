// SPDX-License-Identifier: GPL-3.0-or-later
// The three documents (docs/BRIEF.md, "Data and persistence"): the game in progress, the scores and
// the settings. These check the shape of what was stored; src/game checks what it means (a level
// it knows, a position that fits the puzzle).

import { StoredDocument, isCode, isFields, isInt, type DocumentSpec, type Fields, type KeyValue } from "./store";

/** The game in progress (`sixes.game`). Written after every move and every few seconds. */
export interface SavedGame {
  readonly level: string;
  readonly seed: number;
  /** The generator version that made the puzzle. */
  readonly version: number;
  readonly attempts: number;
  /** The clues, 36 digits, 0 for an open cell. */
  readonly puzzle: string;
  /** The solution, 36 digits. */
  readonly solution: string;
  /** The grade: the highest tier the solve needs. */
  readonly tier: number;
  /** How many times the solve used each technique. */
  readonly counts: Readonly<Record<string, number>>;
  /** The current position, encoded by src/game/saved.ts. */
  readonly position: string;
  /** Positions to undo to, oldest first, encoded the same way. */
  readonly history: readonly string[];
  /** Seconds played, without the hint penalty. */
  readonly elapsed: number;
  readonly hints: number;
  /** Times Fill notes was used (schema 2; T-0041). */
  readonly fills: number;
  /** The digits on the board when each hint was given, 36 digits each (schema 3; T-0043). */
  readonly hintsAt: readonly string[];
}

const DIGITS = "0123456789";
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const isDay = (value: unknown): value is string => typeof value === "string" && DAY.test(value);

function parseCounts(value: unknown): Record<string, number> | null {
  if (!isFields(value)) return null;
  const counts: Record<string, number> = {};
  for (const [tech, n] of Object.entries(value)) {
    if (!isInt(n)) return null;
    counts[tech] = n;
  }
  return counts;
}

/**
 * Up to schema 3 a position's last 36 characters were each cell's one colour, 0 to 6. The mask with
 * only colour n in it, written as src/game/saved.ts writes masks, is ONE_COLOR[n].
 */
const ONE_COLOR = "01248gw";

function colorMasks(code: unknown): unknown {
  if (typeof code !== "string") return code;
  return code.slice(0, 72) + code.slice(72).replace(/[1-6]/g, (n) => ONE_COLOR.charAt(Number(n)));
}

export const GAME: DocumentSpec<SavedGame | null> = {
  key: "sixes.game",
  schema: 4,
  defaults: () => null,
  migrations: {
    // Schema 2 adds Fill notes' count (T-0041).
    1: (old) => ({ ...old, fills: 0 }),
    // Schema 3 adds the boards past hints were given for (T-0043).
    2: (old) => ({ ...old, hintsAt: [] }),
    // Schema 4 lets a cell have several colours (T-0046): a mask in place of a number.
    3: (old) => ({
      ...old,
      position: colorMasks(old.position),
      history: Array.isArray(old.history) ? old.history.map(colorMasks) : old.history,
    }),
  },
  parse(f: Fields): SavedGame | null {
    const counts = parseCounts(f.counts);
    const history = f.history;
    const hintsAt = f.hintsAt;
    if (
      typeof f.level !== "string" ||
      !isInt(f.seed) ||
      !isInt(f.version, 1) ||
      !isInt(f.attempts, 1) ||
      !isCode(f.puzzle, 36, DIGITS) ||
      !isCode(f.solution, 36, DIGITS) ||
      !isInt(f.tier) ||
      !counts ||
      typeof f.position !== "string" ||
      !Array.isArray(history) ||
      !history.every((h): h is string => typeof h === "string") ||
      !isInt(f.elapsed) ||
      !isInt(f.hints) ||
      !isInt(f.fills) ||
      !Array.isArray(hintsAt) ||
      !hintsAt.every((h): h is string => isCode(h, 36, DIGITS))
    )
      return null;
    return {
      level: f.level,
      seed: f.seed,
      version: f.version,
      attempts: f.attempts,
      puzzle: f.puzzle,
      solution: f.solution,
      tier: f.tier,
      counts,
      position: f.position,
      history,
      elapsed: f.elapsed,
      hints: f.hints,
      fills: f.fills,
      hintsAt,
    };
  },
};

/** One level's record. Times are final times: playing time plus the hint penalty, in seconds. */
export interface LevelScore {
  readonly solved: number;
  /** Solved without hints. */
  readonly clean: number;
  /** All the final times added up, for the average. */
  readonly totalTime: number;
  /** The best final time, and the hints it took. */
  readonly best: { readonly time: number; readonly hints: number } | null;
}

/** A solved puzzle, for the recent games. */
export interface GameResult {
  readonly level: string;
  readonly seed: number;
  /** The final time, in seconds. */
  readonly time: number;
  readonly hints: number;
  /** The local day it was solved, YYYY-MM-DD. */
  readonly day: string;
  /** It set a new best for its level. */
  readonly best: boolean;
}

/** The scores (`sixes.scores`). Written when a puzzle is solved. */
export interface Scores {
  readonly levels: Readonly<Record<string, LevelScore>>;
  /** The last results, newest first. */
  readonly recent: readonly GameResult[];
  /** Days in a row with a solved puzzle, up to `last`. */
  readonly streak: { readonly days: number; readonly last: string | null };
}

export const emptyScores = (): Scores => ({ levels: {}, recent: [], streak: { days: 0, last: null } });

function parseLevel(value: unknown): LevelScore | null {
  if (!isFields(value)) return null;
  const { solved, clean, totalTime, best } = value;
  if (!isInt(solved) || !isInt(clean) || !isInt(totalTime)) return null;
  if (best === null) return { solved, clean, totalTime, best: null };
  if (!isFields(best) || !isInt(best.time) || !isInt(best.hints)) return null;
  return { solved, clean, totalTime, best: { time: best.time, hints: best.hints } };
}

function parseResult(value: unknown): GameResult | null {
  if (!isFields(value)) return null;
  const { level, seed, time, hints, day, best } = value;
  if (typeof level !== "string" || !isInt(seed) || !isInt(time) || !isInt(hints) || !isDay(day)) return null;
  if (typeof best !== "boolean") return null;
  return { level, seed, time, hints, day, best };
}

export const SCORES: DocumentSpec<Scores> = {
  key: "sixes.scores",
  schema: 1,
  defaults: emptyScores,
  migrations: {},
  // A bad entry is dropped, and the rest kept.
  parse(f: Fields): Scores {
    const levels: Record<string, LevelScore> = {};
    if (isFields(f.levels))
      for (const [level, value] of Object.entries(f.levels)) {
        const score = parseLevel(value);
        if (score) levels[level] = score;
      }
    const recent = Array.isArray(f.recent) ? f.recent.map(parseResult).filter((r): r is GameResult => r !== null) : [];
    const s = f.streak;
    const streak =
      isFields(s) && isInt(s.days) && (s.last === null || isDay(s.last))
        ? { days: s.days, last: s.last }
        : { days: 0, last: null };
    return { levels, recent, streak };
  },
};

/** The settings (`sixes.settings`). Written when a setting changes. */
export interface Settings {
  /** "en" or "hu"; null follows the browser's language. */
  readonly language: string | null;
  readonly animations: boolean;
}

export const SETTINGS: DocumentSpec<Settings> = {
  key: "sixes.settings",
  schema: 1,
  defaults: () => ({ language: null, animations: true }),
  migrations: {},
  // A bad setting falls back to its default, and the others are kept.
  parse: (f: Fields): Settings => ({
    language: typeof f.language === "string" ? f.language : null,
    animations: typeof f.animations === "boolean" ? f.animations : true,
  }),
};

export interface Documents {
  readonly game: StoredDocument<SavedGame | null>;
  readonly scores: StoredDocument<Scores>;
  readonly settings: StoredDocument<Settings>;
}

/** The three documents in a store (localStorage in the app, a stand-in in tests). */
export function openDocuments(store: KeyValue | null): Documents {
  return {
    game: new StoredDocument(GAME, store),
    scores: new StoredDocument(SCORES, store),
    settings: new StoredDocument(SETTINGS, store),
  };
}
