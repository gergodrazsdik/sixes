// SPDX-License-Identifier: GPL-3.0-or-later
// Hint sentences (docs/BRIEF.md, "Languages"): a solving step from the engine, told in a language.
// The words are the catalogue's hint.* templates; this fills them from the step's data, so the
// engine stays language-free. The English sentences are the proof of concept's (describe() in
// engine.js; docs/proof-of-concept.md).
//
// A template can use, besides {digit}, {cells} and the like:
// - a unit's name, as "unit" or "unitIn" (Hungarian puts unit names in a case), and either
//   capitalised for the start of a sentence ("Unit", "UnitIn");
// - {theDigit} and {theLink}: the article a language puts before that number (Hungarian a or az).

import { colOf, rowOf, type Step, type TechId, type Unit } from "../engine";
import { catalogues, fill, type Language } from "./messages";

/** The article before a number (a digit or a unit's ordinal), by how the number is said. */
const ARTICLE: Readonly<Record<Language, (n: number) => string>> = {
  en: () => "",
  // az before the numbers said with a vowel: egy, öt (and első, ötödik).
  hu: (n) => (n === 1 || n === 5 ? "az" : "a"),
};

/** The technique's name in running text ("hidden single", "X-wing"). */
export function techName(tech: TechId, language: Language): string {
  return catalogues[language][`tech.${tech}`];
}

/** The step as one or more sentences. */
export function describeStep(step: Step, language: Language): string {
  const m = catalogues[language];
  const article = ARTICLE[language];
  const capital = (text: string): string => text.charAt(0).toLocaleUpperCase(language) + text.slice(1);
  const cellName = (cell: number): string => fill(m["hint.cell"], { row: rowOf(cell) + 1, col: colOf(cell) + 1 });
  const list = (items: readonly (string | number)[]): string =>
    items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${m["hint.and"]} ${String(items.at(-1))}`;
  const nth = (i: number): number => {
    const cell = step.cells.at(i);
    if (cell === undefined) throw new RangeError(`${step.tech} has no cell ${String(i)}`);
    return cell;
  };

  const values: Record<string, string | number> = {};
  const put = (name: string, text: string): void => {
    values[name] = text;
    values[capital(name)] = capital(text);
  };
  const putCell = (name: string, cell: number): void => {
    put(name, cellName(cell));
  };
  const putDigit = (name: string, digit: number): void => {
    values[name] = digit;
    values[`the${capital(name)}`] = article(digit);
  };
  const putUnit = (name: string, unit: Unit): void => {
    const n = unit.index + 1;
    put(name, fill(m[`unit.${unit.kind}`], { n, the: article(n) }));
    put(`${name}In`, fill(m[`unit.${unit.kind}In`], { n, the: article(n) }));
  };

  put("cells", list(step.cells.map(cellName)));
  if ("place" in step) {
    putCell("cell", step.place[0]);
    putDigit("digit", step.place[1]);
  } else {
    putDigit("digit", step.digits[0] ?? 0);
    put("digits", list(step.digits));
    put("elims", list([...new Set(step.elims.map(([cell]) => cell))].map(cellName)));
  }

  switch (step.tech) {
    case "fullHouse":
    case "hiddenSingle":
    case "nakedPair":
    case "nakedTriple":
    case "hiddenPair":
      putUnit("unit", step.unit);
      break;
    case "nakedSingle":
      break;
    case "pointing":
      putUnit("unit", step.unit);
      putUnit("line", step.line);
      break;
    case "claiming":
      putUnit("unit", step.unit);
      putUnit("box", step.box);
      break;
    case "xWing":
      putUnit("line1", step.lines[0]);
      putUnit("line2", step.lines[1]);
      putUnit("cross1", step.cross[0]);
      putUnit("cross2", step.cross[1]);
      break;
    case "xyWing":
      putCell("pivot", step.pivot);
      putCell("wing1", nth(1));
      putCell("wing2", nth(2));
      break;
    case "turbot":
      putUnit("unit1", step.units[0]);
      putUnit("unit2", step.units[1]);
      putCell("a1", nth(0));
      putCell("a2", nth(1));
      putCell("b1", nth(2));
      putCell("b2", nth(3));
      break;
    case "wWing":
      putUnit("unit", step.unit);
      putDigit("link", step.link);
      putCell("a", nth(0));
      putCell("p", nth(1));
      putCell("q", nth(2));
      putCell("b", nth(3));
      break;
    case "xyChain":
      putCell("first", nth(0));
      putCell("last", nth(-1));
      break;
  }
  return fill(m[`hint.${step.tech}`], values);
}
