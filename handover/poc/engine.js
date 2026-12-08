/* ---------- 6x6 sudoku engine: logic-only solver + generator ---------- */
const Engine = (() => {
  'use strict';
  const N = 6, CELLS = 36, ALL = 0b111111;
  const rowOf = c => (c / 6) | 0, colOf = c => c % 6;
  const boxOf = c => ((rowOf(c) / 2) | 0) * 2 + ((colOf(c) / 3) | 0);
  const bit = d => 1 << (d - 1);
  const POP = Array.from({ length: 64 }, (_, m) => { let n = 0; while (m) { n += m & 1; m >>= 1; } return n; });
  const digitsOf = m => { const o = []; for (let d = 1; d <= N; d++) if (m & bit(d)) o.push(d); return o; };

  // Units in the order a person scans them: boxes, rows, columns.
  const UNITS = [];
  for (const kind of ['box', 'row', 'col'])
    for (let i = 0; i < N; i++) {
      const cells = [];
      for (let c = 0; c < CELLS; c++)
        if ((kind === 'box' ? boxOf(c) : kind === 'row' ? rowOf(c) : colOf(c)) === i) cells.push(c);
      UNITS.push({ kind, index: i, cells });
    }
  const BOXES = UNITS.slice(0, 6), ROWS = UNITS.slice(6, 12), COLS = UNITS.slice(12, 18);
  const sees = (a, b) => a !== b && (rowOf(a) === rowOf(b) || colOf(a) === colOf(b) || boxOf(a) === boxOf(b));
  const PEERS = Array.from({ length: CELLS }, (_, a) => {
    const p = []; for (let b = 0; b < CELLS; b++) if (sees(a, b)) p.push(b); return p;
  });

  const MAX_TIER = 6;
  const TIER_NAMES = ['', 'Hidden single', 'Naked single', 'Locked candidates', 'Pairs and triples', 'Wings', 'Chains'];
  const TECH = {
    fullHouse:    { tier: 1, name: 'Last empty cell' },
    hiddenSingle: { tier: 1, name: 'Hidden single' },
    nakedSingle:  { tier: 2, name: 'Naked single' },
    pointing:     { tier: 3, name: 'Locked candidates (pointing)' },
    claiming:     { tier: 3, name: 'Locked candidates (claiming)' },
    nakedPair:    { tier: 4, name: 'Naked pair' },
    hiddenPair:   { tier: 4, name: 'Hidden pair' },
    nakedTriple:  { tier: 4, name: 'Naked triple' },
    xWing:        { tier: 5, name: 'X-wing' },
    xyWing:       { tier: 5, name: 'XY-wing' },
    turbot:       { tier: 6, name: 'Turbot fish' },
    wWing:        { tier: 6, name: 'W-wing' },
    xyChain:      { tier: 6, name: 'XY-chain' },
  };
  // Lower-case form for running text; proper names keep their capitals.
  for (const k in TECH) TECH[k].word = /^(X|XY|W)-/.test(TECH[k].name) ? TECH[k].name : TECH[k].name.toLowerCase();

  /* ----- candidate state ----- */
  function makeState(grid) {
    const v = grid.slice(), cand = new Array(CELLS).fill(0);
    for (let c = 0; c < CELLS; c++) {
      if (v[c]) continue;
      let m = ALL;
      for (const p of PEERS[c]) if (v[p]) m &= ~bit(v[p]);
      cand[c] = m;
    }
    return { v, cand };
  }
  function applyStep(s, step) {
    if (step.place) {
      const { cell, digit } = step.place;
      s.v[cell] = digit; s.cand[cell] = 0;
      for (const p of PEERS[cell]) s.cand[p] &= ~bit(digit);
    }
    if (step.elims) for (const [c, d] of step.elims) s.cand[c] &= ~bit(d);
  }
  const elimsFor = (s, cells, mask) => {
    const out = [];
    for (const c of cells) for (const d of digitsOf(s.cand[c] & mask)) out.push([c, d]);
    return out;
  };

  /* ----- techniques: each returns the first step it finds, or null ----- */
  function fullHouse(s) {
    for (const u of UNITS) {
      const empty = u.cells.filter(c => !s.v[c]);
      if (empty.length === 1 && POP[s.cand[empty[0]]] === 1)
        return { tech: 'fullHouse', unit: u, place: { cell: empty[0], digit: digitsOf(s.cand[empty[0]])[0] }, cells: [empty[0]] };
    }
    return null;
  }
  function hiddenSingle(s) {
    for (const u of UNITS)
      for (let d = 1; d <= N; d++) {
        const places = u.cells.filter(c => s.cand[c] & bit(d));
        if (places.length === 1)
          return { tech: 'hiddenSingle', unit: u, place: { cell: places[0], digit: d }, cells: [places[0]] };
      }
    return null;
  }
  function nakedSingle(s) {
    for (let c = 0; c < CELLS; c++)
      if (!s.v[c] && POP[s.cand[c]] === 1)
        return { tech: 'nakedSingle', place: { cell: c, digit: digitsOf(s.cand[c])[0] }, cells: [c] };
    return null;
  }
  function locked(s) {
    for (const b of BOXES)
      for (let d = 1; d <= N; d++) {
        const places = b.cells.filter(c => s.cand[c] & bit(d));
        if (places.length < 2) continue;
        for (const [of, LINES] of [[rowOf, ROWS], [colOf, COLS]]) {
          if (!places.every(c => of(c) === of(places[0]))) continue;
          const line = LINES[of(places[0])];
          const elims = elimsFor(s, line.cells.filter(c => boxOf(c) !== b.index), bit(d));
          if (elims.length) return { tech: 'pointing', unit: b, line, digits: [d], cells: places, elims };
        }
      }
    for (const line of [...ROWS, ...COLS])
      for (let d = 1; d <= N; d++) {
        const places = line.cells.filter(c => s.cand[c] & bit(d));
        if (places.length < 2 || !places.every(c => boxOf(c) === boxOf(places[0]))) continue;
        const b = BOXES[boxOf(places[0])];
        const elims = elimsFor(s, b.cells.filter(c => !line.cells.includes(c)), bit(d));
        if (elims.length) return { tech: 'claiming', unit: line, box: b, digits: [d], cells: places, elims };
      }
    return null;
  }
  function combos(arr, k) {
    const out = [];
    (function rec(start, pick) {
      if (pick.length === k) { out.push(pick.slice()); return; }
      for (let i = start; i < arr.length; i++) { pick.push(arr[i]); rec(i + 1, pick); pick.pop(); }
    })(0, []);
    return out;
  }
  function nakedSubset(s, k) {
    for (const u of UNITS) {
      const empty = u.cells.filter(c => !s.v[c]);
      if (empty.length <= k) continue;
      for (const set of combos(empty, k)) {
        let m = 0; for (const c of set) m |= s.cand[c];
        if (POP[m] !== k) continue;
        const elims = elimsFor(s, empty.filter(c => !set.includes(c)), m);
        if (elims.length) return { tech: k === 2 ? 'nakedPair' : 'nakedTriple', unit: u, digits: digitsOf(m), cells: set, elims };
      }
    }
    return null;
  }
  function hiddenPair(s) {
    for (const u of UNITS)
      for (let d1 = 1; d1 < N; d1++)
        for (let d2 = d1 + 1; d2 <= N; d2++) {
          const m = bit(d1) | bit(d2);
          const p1 = u.cells.filter(c => s.cand[c] & bit(d1)), p2 = u.cells.filter(c => s.cand[c] & bit(d2));
          if (!p1.length || !p2.length) continue;
          const cells = [...new Set([...p1, ...p2])];
          if (cells.length !== 2) continue;
          const elims = elimsFor(s, cells, ALL & ~m);
          if (elims.length) return { tech: 'hiddenPair', unit: u, digits: [d1, d2], cells, elims };
        }
    return null;
  }
  function xWing(s) {
    for (const [LINES, CROSS, crossOf] of [[ROWS, COLS, colOf], [COLS, ROWS, rowOf]])
      for (let d = 1; d <= N; d++) {
        const pos = LINES.map(l => l.cells.filter(c => s.cand[c] & bit(d)));
        for (let a = 0; a < N; a++)
          for (let b = a + 1; b < N; b++) {
            if (pos[a].length !== 2 || pos[b].length !== 2) continue;
            const ca = pos[a].map(crossOf), cb = pos[b].map(crossOf);
            if (ca[0] !== cb[0] || ca[1] !== cb[1]) continue;
            const corner = [...pos[a], ...pos[b]];
            const elims = elimsFor(s, [...CROSS[ca[0]].cells, ...CROSS[ca[1]].cells].filter(c => !corner.includes(c)), bit(d));
            if (elims.length)
              return { tech: 'xWing', digits: [d], cells: corner, lines: [LINES[a], LINES[b]], cross: [CROSS[ca[0]], CROSS[ca[1]]], elims };
          }
      }
    return null;
  }
  function xyWing(s) {
    for (let p = 0; p < CELLS; p++) {
      if (POP[s.cand[p]] !== 2) continue;
      const wings = PEERS[p].filter(c => POP[s.cand[c]] === 2 && POP[s.cand[c] & s.cand[p]] === 1);
      for (let i = 0; i < wings.length; i++)
        for (let j = i + 1; j < wings.length; j++) {
          const a = wings[i], b = wings[j];
          if ((s.cand[a] & s.cand[p]) === (s.cand[b] & s.cand[p])) continue;
          const z = s.cand[a] & s.cand[b] & ~s.cand[p];
          if (POP[z] !== 1) continue;
          const targets = PEERS[a].filter(c => c !== p && sees(c, b));
          const elims = elimsFor(s, targets, z);
          if (elims.length) return { tech: 'xyWing', digits: digitsOf(z), cells: [p, a, b], pivot: p, elims };
        }
    }
    return null;
  }
  /* Strong link: a unit where a digit has exactly two places left, so one of them must hold it. */
  function strongLinks(s, d) {
    const out = [];
    for (const u of UNITS) {
      const p = u.cells.filter(c => s.cand[c] & bit(d));
      if (p.length === 2) out.push({ a: p[0], b: p[1], unit: u });
    }
    return out;
  }
  /* Turbot fish (skyscraper, two-string kite): two strong links on one digit joined by a weak link.
     a1 = a2 - b1 = b2, so a1 or b2 holds the digit. */
  function turbot(s) {
    for (let d = 1; d <= N; d++) {
      const links = strongLinks(s, d);
      if (links.length < 2) continue;
      const withD = []; for (let c = 0; c < CELLS; c++) if (s.cand[c] & bit(d)) withD.push(c);
      for (const A of links) for (const B of links) {
        if (A === B) continue;
        for (const [a1, a2] of [[A.a, A.b], [A.b, A.a]]) for (const [b1, b2] of [[B.a, B.b], [B.b, B.a]]) {
          if (new Set([a1, a2, b1, b2]).size < 4 || !sees(a2, b1)) continue;
          const elims = elimsFor(s, withD.filter(c => c !== a1 && c !== a2 && c !== b1 && c !== b2 && sees(c, a1) && sees(c, b2)), bit(d));
          if (elims.length) return { tech: 'turbot', digits: [d], cells: [a1, a2, b1, b2], units: [A.unit, B.unit], elims };
        }
      }
    }
    return null;
  }
  /* W-wing: two cells with the same pair {x, y} that don't see each other, bridged by a strong link on x.
     They can't both be x, so one is y. */
  function wWing(s) {
    const bi = []; for (let c = 0; c < CELLS; c++) if (POP[s.cand[c]] === 2) bi.push(c);
    for (let i = 0; i < bi.length; i++) for (let j = i + 1; j < bi.length; j++) {
      const a = bi[i], b = bi[j];
      if (s.cand[a] !== s.cand[b] || sees(a, b)) continue;
      const [x, y] = digitsOf(s.cand[a]);
      for (const [link, other] of [[x, y], [y, x]]) for (const L of strongLinks(s, link)) {
        if (L.a === a || L.a === b || L.b === a || L.b === b) continue;
        let p, q;
        if (sees(L.a, a) && sees(L.b, b)) { p = L.a; q = L.b; } else if (sees(L.b, a) && sees(L.a, b)) { p = L.b; q = L.a; } else continue;
        const elims = elimsFor(s, PEERS[a].filter(c => sees(c, b)), bit(other));
        if (elims.length) return { tech: 'wWing', digits: [other], link, cells: [a, p, q, b], unit: L.unit, elims };
      }
    }
    return null;
  }
  /* XY-chain: two-candidate cells where each one forces the next. Both ends share a digit z,
     and one of them must hold it. Shortest chains are tried first. */
  function xyChain(s) {
    const bi = []; for (let c = 0; c < CELLS; c++) if (POP[s.cand[c]] === 2) bi.push(c);
    for (let len = 4; len <= 6; len++)
      for (const start of bi) for (const z of digitsOf(s.cand[start])) {
        let found = null;
        (function walk(cell, notDigit, path) {
          const forced = s.cand[cell] & ~bit(notDigit);              // cell isn't notDigit, so it is this
          if (path.length === len) {
            if (forced !== bit(z)) return;
            const elims = elimsFor(s, PEERS[start].filter(c => sees(c, cell) && !path.includes(c)), bit(z));
            if (elims.length) found = { tech: 'xyChain', digits: [z], cells: path.slice(), elims };
            return;
          }
          for (const next of bi) {
            if (path.includes(next) || !sees(next, cell) || !(s.cand[next] & forced)) continue;
            path.push(next); walk(next, digitsOf(forced)[0], path); path.pop();
            if (found) return;
          }
        })(start, z, [start]);
        if (found) return found;
      }
    return null;
  }
  const LADDER = [
    [1, fullHouse], [1, hiddenSingle], [2, nakedSingle], [3, locked],
    [4, s => nakedSubset(s, 2)], [4, hiddenPair], [4, s => nakedSubset(s, 3)],
    [5, xWing], [5, xyWing],
    [6, turbot], [6, wWing], [6, xyChain],
  ];

  /* ----- solver: always takes the cheapest available step; never guesses ----- */
  function nextStep(s, maxTier = MAX_TIER) {
    for (const [tier, fn] of LADDER) {
      if (tier > maxTier) break;
      const step = fn(s);
      if (step) { step.tier = tier; step.name = TECH[step.tech].name; return step; }
    }
    return null;
  }
  function solve(grid, maxTier = MAX_TIER, keepSteps = false) {
    const s = makeState(grid), steps = [];
    let left = s.v.filter(x => !x).length, tier = 0;
    const counts = {};
    while (left) {
      const step = nextStep(s, maxTier);
      if (!step) break;
      applyStep(s, step);
      if (step.place) left--;
      if (step.tier > tier) tier = step.tier;
      counts[step.tech] = (counts[step.tech] || 0) + 1;
      if (keepSteps) { step.text = describe(step); steps.push(step); }
    }
    return { solved: left === 0, tier, counts, steps, grid: s.v };
  }
  /* Steps from a position up to and including the next digit that can be placed. */
  function hint(grid) {
    const s = makeState(grid), steps = [];
    for (let guard = 0; guard < 200; guard++) {
      const step = nextStep(s);
      if (!step) return steps.length ? steps : null;
      step.text = describe(step);
      steps.push(step);
      if (step.place) return steps;
      applyStep(s, step);
    }
    return null;
  }

  /* ----- plain-language step descriptions ----- */
  const cellName = c => `r${rowOf(c) + 1}c${colOf(c) + 1}`;
  const unitName = u => `${u.kind === 'col' ? 'column' : u.kind} ${u.index + 1}`;
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const elimCells = st => list([...new Set(st.elims.map(e => e[0]))].map(cellName));
  function describe(st) {
    const d = st.place ? st.place.digit : null, c = st.place ? cellName(st.place.cell) : null;
    switch (st.tech) {
      case 'fullHouse': return `${cap(unitName(st.unit))} has one empty cell left, so ${c} is ${d}.`;
      case 'hiddenSingle': return `In ${unitName(st.unit)}, ${d} fits only in ${c}.`;
      case 'nakedSingle': return `${c} already sees every other digit, so it is ${d}.`;
      case 'pointing': return `In ${unitName(st.unit)}, ${st.digits[0]} fits only in ${unitName(st.line)}. That rules out ${st.digits[0]} in ${elimCells(st)}.`;
      case 'claiming': return `In ${unitName(st.unit)}, ${st.digits[0]} fits only inside ${unitName(st.box)}. That rules out ${st.digits[0]} in ${elimCells(st)}.`;
      case 'nakedPair':
      case 'nakedTriple': return `In ${unitName(st.unit)}, ${list(st.cells.map(cellName))} can only hold ${list(st.digits)}. That rules those digits out in ${elimCells(st)}.`;
      case 'hiddenPair': return `In ${unitName(st.unit)}, ${list(st.digits)} fit only in ${list(st.cells.map(cellName))}, so those two cells hold nothing else.`;
      case 'xWing': return `In ${unitName(st.lines[0])} and ${unitName(st.lines[1])}, ${st.digits[0]} fits only in ${unitName(st.cross[0])} and ${unitName(st.cross[1])}. That rules out ${st.digits[0]} in ${elimCells(st)}.`;
      case 'xyWing': return `Whichever digit ${cellName(st.pivot)} takes, ${cellName(st.cells[1])} or ${cellName(st.cells[2])} becomes ${st.digits[0]}. That rules out ${st.digits[0]} in ${elimCells(st)}.`;
      case 'turbot': return `${cap(unitName(st.units[0]))} and ${unitName(st.units[1])} each have only two places for ${st.digits[0]}, and ${cellName(st.cells[1])} sees ${cellName(st.cells[2])}. So ${cellName(st.cells[0])} or ${cellName(st.cells[3])} is ${st.digits[0]}. That rules out ${st.digits[0]} in ${elimCells(st)}.`;
      case 'wWing': return `${cellName(st.cells[0])} and ${cellName(st.cells[3])} both hold only ${st.link} or ${st.digits[0]}. In ${unitName(st.unit)}, ${st.link} fits only in ${cellName(st.cells[1])} and ${cellName(st.cells[2])}, so the pair can't both be ${st.link}. One of them is ${st.digits[0]}. That rules out ${st.digits[0]} in ${elimCells(st)}.`;
      case 'xyChain': return `Follow ${list(st.cells.map(cellName))}: if ${cellName(st.cells[0])} isn't ${st.digits[0]}, each cell forces the next and ${cellName(st.cells[st.cells.length - 1])} is ${st.digits[0]}. That rules out ${st.digits[0]} in ${elimCells(st)}.`;
    }
    return '';
  }
  const cap = t => t[0].toUpperCase() + t.slice(1);

  /* ----- generator ----- */
  const LEVELS = {
    easy:   { label: 'Easy',   floor: 1, ceil: 1, minClues: 16 },
    medium: { label: 'Medium', floor: 2, ceil: 2, minClues: 0 },
    hard:   { label: 'Hard',   floor: 3, ceil: 4, minClues: 0 },
    expert: { label: 'Expert', floor: 5, ceil: 5, minClues: 0 },
    master: { label: 'Master', floor: 6, ceil: 6, minClues: 0 },
  };
  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function randomSolution(rnd) {
    const g = new Array(CELLS).fill(0);
    (function fill(c) {
      if (c === CELLS) return true;
      let used = 0;
      for (const p of PEERS[c]) if (g[p]) used |= bit(g[p]);
      for (const d of shuffle(digitsOf(ALL & ~used), rnd)) { g[c] = d; if (fill(c + 1)) return true; }
      g[c] = 0; return false;
    })(0);
    return g;
  }
  /* One attempt: dig clues out of a full grid while the capped solver still finishes it.
     Returns a puzzle if its hardest required step lands in the level's band, else null. */
  function attempt(levelKey, rnd = Math.random) {
    const L = LEVELS[levelKey];
    const solution = randomSolution(rnd), puzzle = solution.slice();
    let clues = CELLS;
    for (const c of shuffle([...Array(CELLS).keys()], rnd)) {
      if (clues <= L.minClues) break;
      const keep = puzzle[c];
      puzzle[c] = 0;
      if (solve(puzzle, L.ceil).solved) clues--; else puzzle[c] = keep;
    }
    const r = solve(puzzle, L.ceil);
    if (!r.solved || r.tier < L.floor) return null;
    return { puzzle, solution, clues, tier: r.tier, counts: r.counts, level: levelKey };
  }

  /* Brute-force solution counter. Not used to build puzzles; only to double-check them. */
  function countSolutions(grid, limit = 2) {
    const g = grid.slice(); let n = 0;
    (function rec() {
      let best = -1, bestMask = 0, bestPop = 9;
      for (let c = 0; c < CELLS; c++) {
        if (g[c]) continue;
        let m = ALL; for (const p of PEERS[c]) if (g[p]) m &= ~bit(g[p]);
        if (POP[m] < bestPop) { best = c; bestMask = m; bestPop = POP[m]; }
      }
      if (best < 0) { n++; return; }
      for (const d of digitsOf(bestMask)) { g[best] = d; rec(); if (n >= limit) break; }
      g[best] = 0;
    })();
    return n;
  }

  return { N, CELLS, PEERS, UNITS, TECH, TIER_NAMES, MAX_TIER, LEVELS, rowOf, colOf, boxOf, cellName,
           solve, hint, attempt, countSolutions, makeState };
})();
if (typeof module !== 'undefined') module.exports = Engine;
