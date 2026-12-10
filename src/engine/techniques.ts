// SPDX-License-Identifier: GPL-3.0-or-later
// The thirteen techniques in six tiers. Each returns the first step it finds, or null. Ported from
// the proof of concept's engine.js line for line: the loops and their order decide which step comes first,
// and so which puzzle a seed gives. Change them only with a new generator version.

import {
  ALL,
  BOXES,
  CELLS,
  COLS,
  N,
  ROWS,
  UNITS,
  at,
  bit,
  boxOf,
  colOf,
  digitsOf,
  peersOf,
  pop,
  rowOf,
  sees,
  type Unit,
} from "./grid";
import { elimsFor, type State } from "./state";
import type { Step } from "./step";

// Each technique returns its step complete, tier included, so the solver adds nothing to it.
type Technique = (s: State) => Step | null;

// Hot path: direct typed-array reads (indices are always 0–35), not at().
const isEmpty = (s: State, c: number): boolean => s.v[c] === 0;
const cand = (s: State, c: number): number => s.cand[c] ?? 0;
const firstDigit = (mask: number): number => digitsOf(mask)[0] ?? 0;

/** The unit's only empty cell, when its candidate is down to one. */
const fullHouse: Technique = (s) => {
  for (const unit of UNITS) {
    const empty = unit.cells.filter((c) => isEmpty(s, c));
    const cell = empty[0];
    if (empty.length === 1 && cell !== undefined && pop(cand(s, cell)) === 1)
      return { tech: "fullHouse", tier: 1, unit, place: [cell, firstDigit(cand(s, cell))], cells: [cell] };
  }
  return null;
};

/** A digit with one place left in a unit. */
const hiddenSingle: Technique = (s) => {
  for (const unit of UNITS)
    for (let d = 1; d <= N; d++) {
      const places = unit.cells.filter((c) => cand(s, c) & bit(d));
      const cell = places[0];
      if (places.length === 1 && cell !== undefined)
        return { tech: "hiddenSingle", tier: 1, unit, place: [cell, d], cells: [cell] };
    }
  return null;
};

/** A cell with one candidate left. */
const nakedSingle: Technique = (s) => {
  for (let c = 0; c < CELLS; c++)
    if (isEmpty(s, c) && pop(cand(s, c)) === 1)
      return { tech: "nakedSingle", tier: 2, place: [c, firstDigit(cand(s, c))], cells: [c] };
  return null;
};

/** Pointing (a box's digit confined to one line) first, then claiming (a line's digit confined to one box). */
const locked: Technique = (s) => {
  const lineKinds: readonly [(c: number) => number, readonly Unit[]][] = [
    [rowOf, ROWS],
    [colOf, COLS],
  ];
  for (const box of BOXES)
    for (let d = 1; d <= N; d++) {
      const places = box.cells.filter((c) => cand(s, c) & bit(d));
      if (places.length < 2) continue;
      const first = at(places, 0);
      for (const [of, lines] of lineKinds) {
        if (!places.every((c) => of(c) === of(first))) continue;
        const line = at(lines, of(first));
        const elims = elimsFor(
          s,
          line.cells.filter((c) => boxOf(c) !== box.index),
          bit(d),
        );
        if (elims.length) return { tech: "pointing", tier: 3, unit: box, line, digits: [d], cells: places, elims };
      }
    }
  for (const line of [...ROWS, ...COLS])
    for (let d = 1; d <= N; d++) {
      const places = line.cells.filter((c) => cand(s, c) & bit(d));
      if (places.length < 2) continue;
      const first = at(places, 0);
      if (!places.every((c) => boxOf(c) === boxOf(first))) continue;
      const box = at(BOXES, boxOf(first));
      const elims = elimsFor(
        s,
        box.cells.filter((c) => !line.cells.includes(c)),
        bit(d),
      );
      if (elims.length) return { tech: "claiming", tier: 3, unit: line, box, digits: [d], cells: places, elims };
    }
  return null;
};

/** Every k-element subset of `items`, in lexicographic order of positions. */
function combos<T>(items: readonly T[], k: number): T[][] {
  const out: T[][] = [];
  const pick: T[] = [];
  const rec = (start: number): void => {
    if (pick.length === k) {
      out.push(pick.slice());
      return;
    }
    for (let i = start; i < items.length; i++) {
      const item = items[i];
      if (item === undefined) continue;
      pick.push(item);
      rec(i + 1);
      pick.pop();
    }
  };
  rec(0);
  return out;
}

/** k cells of a unit holding only k digits between them: those digits go from the unit's other cells. */
const nakedSubset =
  (k: 2 | 3): Technique =>
  (s) => {
    for (const unit of UNITS) {
      const empty = unit.cells.filter((c) => isEmpty(s, c));
      if (empty.length <= k) continue;
      for (const set of combos(empty, k)) {
        let mask = 0;
        for (const c of set) mask |= cand(s, c);
        if (pop(mask) !== k) continue;
        const elims = elimsFor(
          s,
          empty.filter((c) => !set.includes(c)),
          mask,
        );
        if (elims.length)
          return {
            tech: k === 2 ? "nakedPair" : "nakedTriple",
            tier: 4,
            unit,
            digits: digitsOf(mask),
            cells: set,
            elims,
          };
      }
    }
    return null;
  };

/** Two digits that fit only in the same two cells of a unit: those cells hold nothing else. */
const hiddenPair: Technique = (s) => {
  for (const unit of UNITS)
    for (let d1 = 1; d1 < N; d1++)
      for (let d2 = d1 + 1; d2 <= N; d2++) {
        const mask = bit(d1) | bit(d2);
        const p1 = unit.cells.filter((c) => cand(s, c) & bit(d1));
        const p2 = unit.cells.filter((c) => cand(s, c) & bit(d2));
        if (!p1.length || !p2.length) continue;
        const cells = [...new Set([...p1, ...p2])];
        if (cells.length !== 2) continue;
        const elims = elimsFor(s, cells, ALL & ~mask);
        if (elims.length) return { tech: "hiddenPair", tier: 4, unit, digits: [d1, d2], cells, elims };
      }
  return null;
};

/** A digit with two places in each of two lines, in the same two cross lines. */
const xWing: Technique = (s) => {
  const orientations: readonly [readonly Unit[], readonly Unit[], (c: number) => number][] = [
    [ROWS, COLS, colOf],
    [COLS, ROWS, rowOf],
  ];
  for (const [lines, cross, crossOf] of orientations)
    for (let d = 1; d <= N; d++) {
      const pos = lines.map((line) => line.cells.filter((c) => cand(s, c) & bit(d)));
      for (let a = 0; a < N; a++)
        for (let b = a + 1; b < N; b++) {
          const pa = at(pos, a);
          const pb = at(pos, b);
          if (pa.length !== 2 || pb.length !== 2) continue;
          const ca = pa.map(crossOf);
          const cb = pb.map(crossOf);
          if (at(ca, 0) !== at(cb, 0) || at(ca, 1) !== at(cb, 1)) continue;
          const corner = [...pa, ...pb];
          const crossA = at(cross, at(ca, 0));
          const crossB = at(cross, at(ca, 1));
          const elims = elimsFor(
            s,
            [...crossA.cells, ...crossB.cells].filter((c) => !corner.includes(c)),
            bit(d),
          );
          if (elims.length)
            return {
              tech: "xWing",
              tier: 5,
              digits: [d],
              cells: corner,
              lines: [at(lines, a), at(lines, b)],
              cross: [crossA, crossB],
              elims,
            };
        }
    }
  return null;
};

/** A two-candidate pivot and two wings: whichever the pivot is, one wing is z. */
const xyWing: Technique = (s) => {
  for (let p = 0; p < CELLS; p++) {
    const cp = cand(s, p);
    if (pop(cp) !== 2) continue;
    const wings = peersOf(p).filter((c) => pop(cand(s, c)) === 2 && pop(cand(s, c) & cp) === 1);
    for (let i = 0; i < wings.length; i++)
      for (let j = i + 1; j < wings.length; j++) {
        const a = at(wings, i);
        const b = at(wings, j);
        if ((cand(s, a) & cp) === (cand(s, b) & cp)) continue;
        const z = cand(s, a) & cand(s, b) & ~cp;
        if (pop(z) !== 1) continue;
        const targets = peersOf(a).filter((c) => c !== p && sees(c, b));
        const elims = elimsFor(s, targets, z);
        if (elims.length) return { tech: "xyWing", tier: 5, digits: digitsOf(z), cells: [p, a, b], pivot: p, elims };
      }
  }
  return null;
};

interface StrongLink {
  readonly a: number;
  readonly b: number;
  readonly unit: Unit;
}

/** Strong links: units where a digit has exactly two places left, so one of them holds it. */
function strongLinks(s: State, d: number): StrongLink[] {
  const out: StrongLink[] = [];
  for (const unit of UNITS) {
    const places = unit.cells.filter((c) => cand(s, c) & bit(d));
    const [a, b] = places;
    if (places.length === 2 && a !== undefined && b !== undefined) out.push({ a, b, unit });
  }
  return out;
}

/** Turbot fish (skyscraper, two-string kite): a1 = a2 - b1 = b2, so a1 or b2 holds the digit. */
const turbot: Technique = (s) => {
  for (let d = 1; d <= N; d++) {
    const links = strongLinks(s, d);
    if (links.length < 2) continue;
    const withD: number[] = [];
    for (let c = 0; c < CELLS; c++) if (cand(s, c) & bit(d)) withD.push(c);
    for (const A of links)
      for (const B of links) {
        if (A === B) continue;
        for (const [a1, a2] of [
          [A.a, A.b],
          [A.b, A.a],
        ] as const)
          for (const [b1, b2] of [
            [B.a, B.b],
            [B.b, B.a],
          ] as const) {
            if (new Set([a1, a2, b1, b2]).size < 4 || !sees(a2, b1)) continue;
            const elims = elimsFor(
              s,
              withD.filter((c) => c !== a1 && c !== a2 && c !== b1 && c !== b2 && sees(c, a1) && sees(c, b2)),
              bit(d),
            );
            if (elims.length)
              return { tech: "turbot", tier: 6, digits: [d], cells: [a1, a2, b1, b2], units: [A.unit, B.unit], elims };
          }
      }
  }
  return null;
};

/** W-wing: two cells with the same pair {x, y} that don't see each other, bridged by a strong link on x. */
const wWing: Technique = (s) => {
  const bivalue: number[] = [];
  for (let c = 0; c < CELLS; c++) if (pop(cand(s, c)) === 2) bivalue.push(c);
  for (let i = 0; i < bivalue.length; i++)
    for (let j = i + 1; j < bivalue.length; j++) {
      const a = at(bivalue, i);
      const b = at(bivalue, j);
      if (cand(s, a) !== cand(s, b) || sees(a, b)) continue;
      const [x, y] = digitsOf(cand(s, a));
      if (x === undefined || y === undefined) continue;
      for (const [link, other] of [
        [x, y],
        [y, x],
      ] as const)
        for (const L of strongLinks(s, link)) {
          if (L.a === a || L.a === b || L.b === a || L.b === b) continue;
          let p: number;
          let q: number;
          if (sees(L.a, a) && sees(L.b, b)) {
            p = L.a;
            q = L.b;
          } else if (sees(L.b, a) && sees(L.a, b)) {
            p = L.b;
            q = L.a;
          } else continue;
          const elims = elimsFor(
            s,
            peersOf(a).filter((c) => sees(c, b)),
            bit(other),
          );
          if (elims.length)
            return { tech: "wWing", tier: 6, digits: [other], link, cells: [a, p, q, b], unit: L.unit, elims };
        }
    }
  return null;
};

/** XY-chain: two-candidate cells where each forces the next; both ends share z, so one of them is z. Shortest first. */
const xyChain: Technique = (s) => {
  const bivalue: number[] = [];
  for (let c = 0; c < CELLS; c++) if (pop(cand(s, c)) === 2) bivalue.push(c);
  for (let len = 4; len <= 6; len++)
    for (const start of bivalue)
      for (const z of digitsOf(cand(s, start))) {
        // A holder, not a plain variable: the walk assigns it from inside the closure.
        const result: { found: Step | null } = { found: null };
        const path = [start];
        const walk = (cell: number, notDigit: number): void => {
          const forced = cand(s, cell) & ~bit(notDigit); // the cell isn't notDigit, so it is this
          if (path.length === len) {
            if (forced !== bit(z)) return;
            const elims = elimsFor(
              s,
              peersOf(start).filter((c) => sees(c, cell) && !path.includes(c)),
              bit(z),
            );
            if (elims.length) result.found = { tech: "xyChain", tier: 6, digits: [z], cells: path.slice(), elims };
            return;
          }
          for (const next of bivalue) {
            if (path.includes(next) || !sees(next, cell) || !(cand(s, next) & forced)) continue;
            path.push(next);
            walk(next, firstDigit(forced));
            path.pop();
            if (result.found) return;
          }
        };
        walk(start, z);
        if (result.found) return result.found;
      }
  return null;
};

/** The ladder, cheapest first, with each rung's tier: the solver takes the first step any rung finds. */
export const LADDER: readonly (readonly [tier: number, technique: Technique])[] = [
  [1, fullHouse],
  [1, hiddenSingle],
  [2, nakedSingle],
  [3, locked],
  [4, nakedSubset(2)],
  [4, hiddenPair],
  [4, nakedSubset(3)],
  [5, xWing],
  [5, xyWing],
  [6, turbot],
  [6, wWing],
  [6, xyChain],
];
