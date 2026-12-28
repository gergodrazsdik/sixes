// SPDX-License-Identifier: GPL-3.0-or-later
/// <reference types="vitest/config" />
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig, type Plugin } from "vite";
import { precacheUrls, type Manifest } from "./src/sw/precache.ts";

// `vite preview` sends the same headers as the Static Web App (public/staticwebapp.config.json),
// so the browser tests run under the production Content Security Policy, and the same content
// types for the extensions it names (F-0014: llms.txt is UTF-8).
interface StaticWebAppConfig {
  globalHeaders: Record<string, string>;
  mimeTypes: Record<string, string>;
}
const swa = JSON.parse(
  readFileSync(new URL("./public/staticwebapp.config.json", import.meta.url), "utf8"),
) as StaticWebAppConfig;

/** Every file under a folder, as paths relative to it with `/`. */
function filesIn(folder: string): string[] {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(folder, join(entry.parentPath, entry.name)).split(sep).join("/"));
}

/**
 * The service worker (src/sw/sw.ts), built as /sw.js beside the app. Once the build is written,
 * its manifest goes in front of it: the files to precache (precacheUrls) and a version, the hash
 * of their contents, so every deploy that changes a file is a new version and nothing is listed
 * by hand (docs/BRIEF.md, "Offline and install").
 */
function serviceWorker(): Plugin {
  let outDir = "dist";
  return {
    name: "sixes-service-worker",
    apply: "build",
    config: () => ({
      build: {
        rolldownOptions: {
          input: { index: "index.html", sw: "src/sw/sw.ts" },
          output: {
            entryFileNames: (chunk: { name: string }) => (chunk.name === "sw" ? "sw.js" : "assets/[name]-[hash].js"),
          },
        },
      },
    }),
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    writeBundle() {
      const files = filesIn(outDir);
      const urls = precacheUrls(files);
      const hash = createHash("sha256");
      for (const url of urls) {
        hash.update(url);
        hash.update(readFileSync(join(outDir, url === "/" ? "index.html" : url.slice(1))));
      }
      const manifest: Manifest = { version: hash.digest("hex").slice(0, 16), files: urls };
      const worker = join(outDir, "sw.js");
      writeFileSync(worker, `const SIXES_PRECACHE = ${JSON.stringify(manifest)};\n${readFileSync(worker, "utf8")}`);
    },
  };
}

/** In `vite preview`, the Static Web App's content type for each extension it names. */
function hostMimeTypes(): Plugin {
  return {
    name: "sixes-host-mime-types",
    configurePreviewServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = (request.url ?? "").split("?")[0] ?? "";
        const type = Object.entries(swa.mimeTypes).find(([extension]) => path.endsWith(extension))?.[1];
        if (type) {
          // The static server sets its own type later; the host's wins, as on Azure.
          const setHeader = response.setHeader.bind(response);
          response.setHeader = (name: string, value: number | string | readonly string[]) =>
            setHeader(name, name.toLowerCase() === "content-type" ? type : value);
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [svelte(), serviceWorker(), hostMimeTypes()],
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
