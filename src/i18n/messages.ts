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
  "action.bestTimes": "Legjobb idők",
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
