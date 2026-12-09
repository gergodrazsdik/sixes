// SPDX-License-Identifier: GPL-3.0-or-later
// The language: the one chosen in Settings (or with Home's language button), else the browser's
// first language that Sixes speaks. Changing it re-renders every screen in the new language, saves
// the choice, and sets the page's lang for screen readers and hyphenation.

import { catalogues, languages, pickLanguage, type Catalogue, type Language } from "../i18n/messages";
import { docs } from "./docs";

const isLanguage = (value: string | null): value is Language =>
  value !== null && (languages as readonly string[]).includes(value);

class Locale {
  language = $state<Language>("en");
  /** The player chose the language; otherwise it follows the browser. */
  chosen = $state(false);

  constructor() {
    const saved = docs.settings.read().language;
    this.chosen = isLanguage(saved);
    this.language = isLanguage(saved) ? saved : pickLanguage(navigator.languages);
    document.documentElement.lang = this.language;
  }

  get m(): Catalogue {
    return catalogues[this.language];
  }

  set(language: Language): void {
    this.language = language;
    this.chosen = true;
    document.documentElement.lang = language;
    docs.settings.write({ ...docs.settings.read(), language });
  }
}

export const locale = new Locale();
