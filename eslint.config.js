// SPDX-License-Identifier: GPL-3.0-or-later
// ESLint: the recommended rules, typescript-eslint's strict type-checked set, eslint-plugin-svelte,
// and eslint-config-prettier last so formatting stays Prettier's (eslint-plugin-svelte's user guide).
import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import svelte from "eslint-plugin-svelte";
import { defineConfig } from "eslint/config";
import globals from "globals";
import ts from "typescript-eslint";
import svelteConfig from "./svelte.config.js";

export default defineConfig(
  { ignores: ["dist/", "coverage/", "artifacts/", "test-results/", "playwright-report/", "handover/"] },
  js.configs.recommended,
  ts.configs.strictTypeChecked,
  svelte.configs.recommended,
  prettier,
  svelte.configs.prettier,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        projectService: true,
        extraFileExtensions: [".svelte"],
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ["**/*.svelte", "**/*.svelte.ts", "**/*.svelte.js"],
    languageOptions: {
      parserOptions: {
        parser: ts.parser,
        svelteConfig,
      },
    },
  },
  {
    // AGENTS.md, "The engine is pure": it imports nothing from outside src/engine, uses no DOM,
    // no clock and no Math.random, so the same level and seed always give the same puzzle.
    files: ["src/engine/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ regex: "^(?!\\./)", message: "The engine imports only from src/engine itself." }] },
      ],
      "no-restricted-globals": [
        "error",
        ...["window", "document", "self", "navigator", "localStorage", "sessionStorage", "location"],
        ...["Date", "performance", "setTimeout", "setInterval", "requestAnimationFrame", "fetch", "crypto"],
      ],
      "no-restricted-properties": [
        "error",
        { object: "Math", property: "random", message: "Randomness comes from the seeded generator passed in." },
      ],
    },
  },
  {
    // docs/BRIEF.md, "Frontend": storage depends on nothing.
    files: ["src/storage/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ regex: "^(?!\\./)", message: "Storage imports only from src/storage itself." }] },
      ],
    },
  },
  {
    // AGENTS.md: no `any`, no non-null assertions.
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
    },
  },
);
