// SPDX-License-Identifier: GPL-3.0-or-later
// The language for this visit: the browser's first language that Sixes speaks (a setting will
// override it, T-0023). It also sets the page's lang, for screen readers and hyphenation.

import { catalogues, pickLanguage, type Catalogue, type Language } from "../i18n/messages";

export function useLanguage(): Language {
  const language = pickLanguage(navigator.languages);
  document.documentElement.lang = language;
  return language;
}

export function useCatalogue(): Catalogue {
  return catalogues[useLanguage()];
}
