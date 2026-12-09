// SPDX-License-Identifier: GPL-3.0-or-later
// The message catalogues: every piece of UI text is a key here, in both languages (AGENTS.md).
// The placeholder page's text and the base components' labels so far; T-0019 builds the full
// catalogue and the hint templates.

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
