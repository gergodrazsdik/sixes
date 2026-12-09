// SPDX-License-Identifier: GPL-3.0-or-later
// Versioned JSON documents in localStorage (docs/BRIEF.md, "Data and persistence"). Every document
// carries a `schema` number; older ones are migrated on read, and anything that can't be read (no
// storage, bad JSON, a wrong shape, a newer schema) gives the defaults. Every read and write is
// wrapped, because storage can be missing (private browsing), refused or full: the game stays
// playable, it just doesn't remember. It imports nothing from outside src/storage.

/** The part of the Web Storage API the documents use, so tests can pass their own. */
export interface KeyValue {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** The page's localStorage, or null where reaching it throws (some browsers' private modes). */
export function browserStorage(): KeyValue | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export type Fields = Readonly<Record<string, unknown>>;

export interface DocumentSpec<T> {
  /** The localStorage key, `sixes.…`. */
  readonly key: string;
  /** The current schema number, from 1. */
  readonly schema: number;
  /** What a missing or unreadable document reads as. */
  readonly defaults: () => T;
  /**
   * Migrations: the function at n turns a schema-n document into a schema n+1 one. Every schema
   * from 1 to the current one has one.
   */
  readonly migrations: Readonly<Record<number, (old: Fields) => Fields>>;
  /** The value of a current-schema document, or null when its fields aren't valid. */
  readonly parse: (fields: Fields) => T | null;
}

export const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** One document in a key-value store. */
export class StoredDocument<T> {
  readonly #spec: DocumentSpec<T>;
  readonly #store: KeyValue | null;

  constructor(spec: DocumentSpec<T>, store: KeyValue | null) {
    this.#spec = spec;
    this.#store = store;
  }

  /** The stored value, or the defaults when there is none or it can't be read. */
  read(): T {
    return this.#load().value ?? this.#spec.defaults();
  }

  /**
   * Store a value. False when it wasn't stored: no storage, storage refused or full, or the stored
   * document has a newer schema (an older copy of the app must not overwrite a newer one's data).
   */
  write(value: T): boolean {
    if (!this.#store || this.#load().newer) return false;
    try {
      this.#store.setItem(this.#spec.key, JSON.stringify({ ...value, schema: this.#spec.schema }));
      return true;
    } catch {
      return false;
    }
  }

  /** Remove the document. False when that failed. */
  remove(): boolean {
    if (!this.#store) return false;
    try {
      this.#store.removeItem(this.#spec.key);
      return true;
    } catch {
      return false;
    }
  }

  #load(): { value: T | null; newer: boolean } {
    const spec = this.#spec;
    let text: string | null;
    try {
      text = this.#store?.getItem(spec.key) ?? null;
    } catch {
      return { value: null, newer: false };
    }
    if (text === null) return { value: null, newer: false };
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      return { value: null, newer: false };
    }
    if (!isFields(raw)) return { value: null, newer: false };
    const schema = raw.schema;
    if (typeof schema !== "number" || !Number.isInteger(schema) || schema < 1) return { value: null, newer: false };
    if (schema > spec.schema) return { value: null, newer: true };
    let fields: Fields = raw;
    try {
      for (let n = schema; n < spec.schema; n++) {
        const migrate = spec.migrations[n];
        if (!migrate) return { value: null, newer: false };
        fields = migrate(fields);
      }
      return { value: spec.parse(fields), newer: false };
    } catch {
      return { value: null, newer: false };
    }
  }
}

// Small checks for parse functions.

export const isInt = (value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;

/** A string of exactly `length` characters, each one of `alphabet`. */
export function isCode(value: unknown, length: number, alphabet: string): value is string {
  if (typeof value !== "string" || value.length !== length) return false;
  for (let i = 0; i < length; i++) if (!alphabet.includes(value.charAt(i))) return false;
  return true;
}
