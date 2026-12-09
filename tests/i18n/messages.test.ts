// SPDX-License-Identifier: GPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { catalogues, fill, languages, pickLanguage } from "../../src/i18n/messages";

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

describe("placeholders", () => {
  const names = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

  // Hint and unit templates may use grammar placeholders one language needs and another doesn't
  // (Hungarian {theDigit}, {unitIn}); hints.test.ts fills them from real steps instead.
  it("are the same in every language", () => {
    for (const [key, text] of Object.entries(catalogues.en)) {
      if (key.startsWith("hint.") || key.startsWith("unit.")) continue;
      for (const language of languages) {
        const other = catalogues[language][key as keyof typeof catalogues.en];
        expect(names(other), `${language} ${key}`).toEqual(names(text));
      }
    }
  });

  it("are filled by fill(), and a missing value stays visible", () => {
    expect(fill("Row {row}, column {col}", { row: 2, col: 5 })).toBe("Row 2, column 5");
    expect(fill("{a} and {b}", { a: "x" })).toBe("x and {b}");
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
