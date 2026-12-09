// SPDX-License-Identifier: GPL-3.0-or-later
// The message catalogues: every piece of UI text is a key here, in both languages (AGENTS.md).
// Hint sentences are templates here too, filled from step data by hints.ts.

export const languages = ["en", "hu"] as const;
export type Language = (typeof languages)[number];

const en = {
  "app.name": "Sixes",
  "placeholder.tagline": "A 6×6 sudoku you solve by logic alone. No guessing, ever.",
  "placeholder.status.title": "Under construction",
  "placeholder.status.body":
    "The game arrives milestone by milestone. This page checks the pipeline, the colours and the font.",
  "placeholder.palette.title": "Three colours, three meanings",
  "placeholder.palette.structure": "Structure",
  "placeholder.palette.yours": "Yours",
  "placeholder.palette.time": "Time and help",
  "placeholder.source": "Source code",
  "placeholder.footer": "Every puzzle has exactly one solution",
  "nav.home": "Home",
  "nav.pause": "Pause",
  "nav.settings": "Settings",
  "action.newGame": "New game",
  "action.continue": "Continue",
  "action.bestTimes": "Best times",
  "action.howToPlay": "How to play",
  "action.undo": "Undo",
  "level.easy": "Easy",
  "level.medium": "Medium",
  "level.hard": "Hard",
  "level.expert": "Expert",
  "level.master": "Master",
  "tag.noHints": "no hints",
  "clock.label": "Time",
  "progress.label": "Cells filled",
  "board.label": "Sudoku board",
  "board.cell": "Row {row}, column {col}, {content}",
  "cell.clue": "clue {digit}",
  "cell.yours": "your {digit}",
  "cell.notes": "notes {digits}",
  "cell.empty": "empty",
  "keys.label": "Digits",
  "key.left": "Digit {digit}, {left} left",
  "key.allPlaced": "Digit {digit}, all placed",
  "tools.label": "Tools",
  "tool.undo": "Undo",
  "tool.erase": "Erase",
  "tool.notes": "Notes",
  "tool.color": "Color",
  "tool.check": "Check",
  "tool.hint": "Hint",
  "play.footer": "One solution · no guessing · hint +1 min",
  "selection.count": "{count} cells selected",
  "selection.help": "Tap a digit to note it in each, or pick a color.",
  "selection.helpColor": "Pick a color, or close it and tap a digit to note it in each.",
  "colors.label": "Cell color",
  "colors.selectFirst": "Select cells first, then pick a color",
  "color.red": "red",
  "color.orange": "orange",
  "color.yellow": "yellow",
  "color.green": "green",
  "color.blue": "blue",
  "color.purple": "purple",
  "color.none": "no color",
  "cell.colored": "{content}, {color}",
  "selection.clear": "Clear",
  "play.generating": "Making a puzzle",
  "play.attempts": "{attempts} tries",
  // Hints (src/i18n/hints.ts): technique names, then one sentence per technique, filled from the
  // step. {cell} and lists of cells are cell names; a unit is "row 3", "column 2" or "box 4".
  "tech.fullHouse": "last empty cell",
  "tech.hiddenSingle": "hidden single",
  "tech.nakedSingle": "naked single",
  "tech.pointing": "locked candidates (pointing)",
  "tech.claiming": "locked candidates (claiming)",
  "tech.nakedPair": "naked pair",
  "tech.hiddenPair": "hidden pair",
  "tech.nakedTriple": "naked triple",
  "tech.xWing": "X-wing",
  "tech.xyWing": "XY-wing",
  "tech.turbot": "turbot fish",
  "tech.wWing": "W-wing",
  "tech.xyChain": "XY-chain",
  "hint.cell": "r{row}c{col}",
  "hint.and": "and",
  "unit.row": "row {n}",
  "unit.col": "column {n}",
  "unit.box": "box {n}",
  "unit.rowIn": "row {n}",
  "unit.colIn": "column {n}",
  "unit.boxIn": "box {n}",
  "hint.fullHouse": "{Unit} has one empty cell left, so {cell} is {digit}.",
  "hint.hiddenSingle": "In {unitIn}, {digit} fits only in {cell}.",
  "hint.nakedSingle": "{cell} already sees every other digit, so it is {digit}.",
  "hint.pointing": "In {unitIn}, {digit} fits only in {line}. That rules out {digit} in {elims}.",
  "hint.claiming": "In {unitIn}, {digit} fits only inside {box}. That rules out {digit} in {elims}.",
  "hint.nakedPair": "In {unitIn}, {cells} can only hold {digits}. That rules those digits out in {elims}.",
  "hint.nakedTriple": "In {unitIn}, {cells} can only hold {digits}. That rules those digits out in {elims}.",
  "hint.hiddenPair": "In {unitIn}, {digits} fit only in {cells}, so those two cells hold nothing else.",
  "hint.xWing":
    "In {line1In} and {line2In}, {digit} fits only in {cross1} and {cross2}. That rules out {digit} in {elims}.",
  "hint.xyWing":
    "Whichever digit {pivot} takes, {wing1} or {wing2} becomes {digit}. That rules out {digit} in {elims}.",
  "hint.turbot":
    "{Unit1} and {unit2} each have only two places for {digit}, and {a2} sees {b1}. So {a1} or {b2} is {digit}. That rules out {digit} in {elims}.",
  "hint.wWing":
    "{a} and {b} both hold only {link} or {digit}. In {unitIn}, {link} fits only in {p} and {q}, so the pair can't both be {link}. One of them is {digit}. That rules out {digit} in {elims}.",
  "hint.xyChain":
    "Follow {cells}: if {first} isn't {digit}, each cell forces the next and {last} is {digit}. That rules out {digit} in {elims}.",
} as const;

export type MessageKey = keyof typeof en;
export type Catalogue = Readonly<Record<MessageKey, string>>;

const hu: Catalogue = {
  "app.name": "Sixes",
  "placeholder.tagline": "6×6-os sudoku, amit tisztán logikával fejtesz meg. Tippelni sosem kell.",
  "placeholder.status.title": "Építés alatt",
  "placeholder.status.body":
    "A játék mérföldkőről mérföldkőre készül el. Ez az oldal a kiadási folyamatot, a színeket és a betűtípust ellenőrzi.",
  "placeholder.palette.title": "Három szín, három jelentés",
  "placeholder.palette.structure": "Szerkezet",
  "placeholder.palette.yours": "A tiéd",
  "placeholder.palette.time": "Idő és segítség",
  "placeholder.source": "Forráskód",
  "placeholder.footer": "Minden feladványnak egy megoldása van",
  "nav.home": "Kezdőlap",
  "nav.pause": "Szünet",
  "nav.settings": "Beállítások",
  "action.newGame": "Új játék",
  "action.continue": "Folytatás",
  "action.bestTimes": "Toplista",
  "action.howToPlay": "Szabályok",
  "action.undo": "Visszavonás",
  "level.easy": "Könnyű",
  "level.medium": "Közepes",
  "level.hard": "Nehéz",
  "level.expert": "Szakértő",
  "level.master": "Mester",
  "tag.noHints": "tipp nélkül",
  "clock.label": "Idő",
  "progress.label": "Kitöltött mezők",
  "board.label": "Sudoku tábla",
  "board.cell": "{row}. sor, {col}. oszlop, {content}",
  "cell.clue": "adott {digit}",
  "cell.yours": "saját {digit}",
  "cell.notes": "jegyzetek: {digits}",
  "cell.empty": "üres",
  "keys.label": "Számok",
  "key.left": "{digit}, még {left} hiányzik",
  "key.allPlaced": "{digit}, mind a hat a helyén",
  "tools.label": "Eszközök",
  "tool.undo": "Vissza",
  "tool.erase": "Törlés",
  "tool.notes": "Jelöl",
  "tool.color": "Szín",
  "tool.check": "Hibák",
  "tool.hint": "Tipp",
  "play.footer": "Egy megoldás · nincs találgatás · tipp +1 perc",
  "selection.count": "{count} cella kijelölve",
  "selection.help": "Koppints egy számra, és mindegyikbe jegyzetként kerül, vagy válassz színt.",
  "selection.helpColor": "Válassz színt, vagy zárd be, és koppints egy számra: mindegyikbe jegyzetként kerül.",
  "colors.label": "Cellaszín",
  "colors.selectFirst": "Előbb jelölj ki cellákat, aztán válassz színt",
  "color.red": "piros",
  "color.orange": "narancs",
  "color.yellow": "sárga",
  "color.green": "zöld",
  "color.blue": "kék",
  "color.purple": "lila",
  "color.none": "nincs szín",
  "cell.colored": "{content}, {color}",
  "selection.clear": "Mégse",
  "play.generating": "Feladvány készül",
  "play.attempts": "{attempts} próbálkozás",
  "tech.fullHouse": "utolsó üres cella",
  "tech.hiddenSingle": "rejtett egyes",
  "tech.nakedSingle": "meztelen egyes",
  "tech.pointing": "zárolt jelöltek (mutató)",
  "tech.claiming": "zárolt jelöltek (igénylő)",
  "tech.nakedPair": "meztelen pár",
  "tech.hiddenPair": "rejtett pár",
  "tech.nakedTriple": "meztelen hármas",
  "tech.xWing": "X-szárny",
  "tech.xyWing": "XY-szárny",
  "tech.turbot": "turbóhal",
  "tech.wWing": "W-szárny",
  "tech.xyChain": "XY-lánc",
  "hint.cell": "s{row}o{col}",
  "hint.and": "és",
  "unit.row": "{the} {n}. sor",
  "unit.col": "{the} {n}. oszlop",
  "unit.box": "{the} {n}. blokk",
  "unit.rowIn": "{the} {n}. sorban",
  "unit.colIn": "{the} {n}. oszlopban",
  "unit.boxIn": "{the} {n}. blokkban",
  "hint.fullHouse": "{Unit} egyetlen üres cellája {cell}, így értéke {digit}.",
  "hint.hiddenSingle": "{UnitIn} {theDigit} {digit} csak ide fér: {cell}.",
  "hint.nakedSingle": "{cell} már minden más számot lát, így értéke {digit}.",
  "hint.pointing": "{UnitIn} {theDigit} {digit} csak {lineIn} lehet. Így {theDigit} {digit} kizárható innen: {elims}.",
  "hint.claiming": "{UnitIn} {theDigit} {digit} csak {boxIn} lehet. Így {theDigit} {digit} kizárható innen: {elims}.",
  "hint.nakedPair":
    "{UnitIn} ezekben a cellákban csak {digits} lehet: {cells}. Így ezek a számok kizárhatók innen: {elims}.",
  "hint.nakedTriple":
    "{UnitIn} ezekben a cellákban csak {digits} lehet: {cells}. Így ezek a számok kizárhatók innen: {elims}.",
  "hint.hiddenPair": "{UnitIn} {digits} csak ide fér: {cells}, így ebben a két cellában más nem lehet.",
  "hint.xWing":
    "{Line1In} és {line2In} {theDigit} {digit} csak {cross1In} és {cross2In} lehet. Így {theDigit} {digit} kizárható innen: {elims}.",
  "hint.xyWing":
    "Akármelyik számot kapja {pivot}, {wing1} vagy {wing2} értéke {digit} lesz. Így {theDigit} {digit} kizárható innen: {elims}.",
  "hint.turbot":
    "{Unit1In} és {unit2In} is csak két helyen lehet {theDigit} {digit}, {a2} és {b1} pedig látják egymást. Ezért {a1} vagy {b2} értéke {digit}. Így {theDigit} {digit} kizárható innen: {elims}.",
  "hint.wWing":
    "{a} és {b} is csak {theLink} {link} vagy {theDigit} {digit} lehet. {UnitIn} {theLink} {link} csak ide fér: {p} és {q}, így a kettő nem lehet egyszerre {link}. Valamelyikük értéke {digit}. Így {theDigit} {digit} kizárható innen: {elims}.",
  "hint.xyChain":
    "Kövesd a láncot: {cells}. Ha {first} értéke nem {digit}, minden cella meghatározza a következőt, és {last} értéke {digit} lesz. Így {theDigit} {digit} kizárható innen: {elims}.",
};

export const catalogues: Readonly<Record<Language, Catalogue>> = { en, hu };

/** The first of the browser's preferred languages that Sixes speaks, or English. */
export function pickLanguage(preferred: readonly string[]): Language {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split("-")[0];
    const match = languages.find((language) => language === base);
    if (match) return match;
  }
  return "en";
}

/** A message with its {placeholders} filled in; a placeholder without a value is left as it is. */
export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = values[name];
    return value === undefined ? match : String(value);
  });
}
