// SPDX-License-Identifier: GPL-3.0-or-later
/// <reference types="vitest/config" />
import { readFileSync } from "node:fs";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

// `vite preview` sends the same headers as the Static Web App (public/staticwebapp.config.json),
// so the browser tests run under the production Content Security Policy.
interface StaticWebAppConfig {
  globalHeaders: Record<string, string>;
}
const swa = JSON.parse(
  readFileSync(new URL("./public/staticwebapp.config.json", import.meta.url), "utf8"),
) as StaticWebAppConfig;

export default defineConfig({
  plugins: [svelte()],
  build: {
    target: "es2023",
    // Never inline assets as data: URLs: the CSP allows the site's own origin only.
    assetsInlineLimit: 0,
  },
  preview: {
    headers: swa.globalHeaders,
  },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
  },
});
