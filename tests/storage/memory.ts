// SPDX-License-Identifier: GPL-3.0-or-later
// A stand-in for localStorage in the unit tests.
import type { KeyValue } from "../../src/storage/store";

/** A key-value store in memory; `fail` makes every call throw, as a refused or full storage does. */
export class MemoryStore implements KeyValue {
  readonly items = new Map<string, string>();
  fail: "read" | "write" | null = null;

  getItem(key: string): string | null {
    if (this.fail === "read") throw new Error("SecurityError");
    return this.items.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.fail) throw new Error("QuotaExceededError");
    this.items.set(key, value);
  }

  removeItem(key: string): void {
    if (this.fail) throw new Error("SecurityError");
    this.items.delete(key);
  }
}
