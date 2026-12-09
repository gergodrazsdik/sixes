// SPDX-License-Identifier: GPL-3.0-or-later
// Versioned documents: defaults for anything unreadable, migrations, and storage that fails.
import { describe, expect, it } from "vitest";
import { StoredDocument, isFields, type DocumentSpec } from "../../src/storage/store";
import { MemoryStore } from "./memory";

// A test document at schema 3: schema 1 had `name`, 2 renamed it `title`, 3 added `count`.
interface Note {
  title: string;
  count: number;
}

const NOTE: DocumentSpec<Note> = {
  key: "sixes.test",
  schema: 3,
  defaults: () => ({ title: "", count: 0 }),
  migrations: {
    1: ({ name, ...rest }) => ({ ...rest, title: name }),
    2: (old) => ({ ...old, count: 1 }),
  },
  parse: (f) =>
    typeof f.title === "string" && typeof f.count === "number" ? { title: f.title, count: f.count } : null,
};

function open(): { store: MemoryStore; doc: StoredDocument<Note> } {
  const store = new MemoryStore();
  return { store, doc: new StoredDocument(NOTE, store) };
}

describe("a stored document", () => {
  it("reads the defaults when nothing is stored", () => {
    expect(open().doc.read()).toEqual({ title: "", count: 0 });
  });

  it("writes with its schema and reads back", () => {
    const { store, doc } = open();
    expect(doc.write({ title: "a", count: 2 })).toBe(true);
    expect(JSON.parse(store.items.get("sixes.test") ?? "")).toEqual({ title: "a", count: 2, schema: 3 });
    expect(doc.read()).toEqual({ title: "a", count: 2 });
  });

  it("migrates an old schema on read", () => {
    const { store, doc } = open();
    store.items.set("sixes.test", JSON.stringify({ schema: 1, name: "old" }));
    expect(doc.read()).toEqual({ title: "old", count: 1 });
  });

  it.each([
    ["bad JSON", "{"],
    ["not an object", "[1, 2]"],
    ["null", "null"],
    ["no schema", JSON.stringify({ title: "a", count: 1 })],
    ["schema 0", JSON.stringify({ schema: 0, title: "a", count: 1 })],
    ["a fractional schema", JSON.stringify({ schema: 2.5, title: "a", count: 1 })],
    ["a wrong shape", JSON.stringify({ schema: 3, title: 4, count: 1 })],
  ])("reads the defaults for %s", (_, text) => {
    const { store, doc } = open();
    store.items.set("sixes.test", text);
    expect(doc.read()).toEqual({ title: "", count: 0 });
  });

  it("reads the defaults for a newer schema, and doesn't overwrite it", () => {
    const { store, doc } = open();
    const newer = JSON.stringify({ schema: 4, title: "new", count: 1, extra: true });
    store.items.set("sixes.test", newer);
    expect(doc.read()).toEqual({ title: "", count: 0 });
    expect(doc.write({ title: "a", count: 2 })).toBe(false);
    expect(store.items.get("sixes.test")).toBe(newer);
  });

  it("reads the defaults when a migration throws", () => {
    const store = new MemoryStore();
    const doc = new StoredDocument<Note>(
      {
        ...NOTE,
        migrations: {
          ...NOTE.migrations,
          1: () => {
            throw new Error("bad");
          },
        },
      },
      store,
    );
    store.items.set("sixes.test", JSON.stringify({ schema: 1, name: "old" }));
    expect(doc.read()).toEqual({ title: "", count: 0 });
  });

  it("survives storage that throws, and says the write failed", () => {
    const { store, doc } = open();
    doc.write({ title: "a", count: 2 });
    store.fail = "read";
    expect(doc.read()).toEqual({ title: "", count: 0 });
    store.fail = "write";
    expect(doc.write({ title: "b", count: 3 })).toBe(false);
    expect(doc.remove()).toBe(false);
  });

  it("works without storage at all", () => {
    const doc = new StoredDocument(NOTE, null);
    expect(doc.read()).toEqual({ title: "", count: 0 });
    expect(doc.write({ title: "a", count: 2 })).toBe(false);
    expect(doc.remove()).toBe(false);
  });

  it("removes the document", () => {
    const { store, doc } = open();
    doc.write({ title: "a", count: 2 });
    expect(doc.remove()).toBe(true);
    expect(store.items.has("sixes.test")).toBe(false);
  });
});

it("tells plain objects from arrays and null", () => {
  expect(isFields({})).toBe(true);
  expect(isFields([])).toBe(false);
  expect(isFields(null)).toBe(false);
  expect(isFields("x")).toBe(false);
});
