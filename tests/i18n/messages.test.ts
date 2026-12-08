// SPDX-License-Identifier: GPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { catalogues, languages, pickLanguage } from "../../src/i18n/messages";

describe("the message catalogues", () => {
  it("have the same keys in every language, none of them empty", () => {
    const keys = Object.keys(catalogues.en).sort();
    for (const language of languages) {
      const catalogue = catalogues[language];
      expect(Object.keys(catalogue).sort(), language).toEqual(keys);
      for (const [key, text] of Object.entries(catalogue)) expect(text.trim(), `${language} ${key}`).not.toBe("");
    }
  });
});

describe("pickLanguage", () => {
  it("takes the first preferred language Sixes speaks", () => {
    expect(pickLanguage(["de-DE", "hu-HU", "en"])).toBe("hu");
    expect(pickLanguage(["en-GB", "hu"])).toBe("en");
    expect(pickLanguage(["HU"])).toBe("hu");
  });

  it("falls back to English", () => {
    expect(pickLanguage(["de", "fr-FR"])).toBe("en");
    expect(pickLanguage([])).toBe("en");
  });
});
