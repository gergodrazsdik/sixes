// SPDX-License-Identifier: GPL-3.0-or-later
// public/staticwebapp.config.json: what the brief's "Hosting" section asks of it.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface Route {
  route: string;
  headers?: Record<string, string>;
}
interface Config {
  navigationFallback: { rewrite: string; exclude: string[] };
  routes: Route[];
  globalHeaders: Record<string, string>;
}

const file = new URL("../../public/staticwebapp.config.json", import.meta.url);
const config = JSON.parse(readFileSync(file, "utf8")) as Config;
const csp = config.globalHeaders["Content-Security-Policy"] ?? "";

describe("staticwebapp.config.json", () => {
  it("stays under the 20 KB limit", () => {
    expect(readFileSync(file).length).toBeLessThan(20 * 1024);
  });

  it("falls back to index.html for the app's routes, but not for assets", () => {
    expect(config.navigationFallback.rewrite).toBe("/index.html");
    expect(config.navigationFallback.exclude).toContain("/assets/*");
  });

  it("caches hashed assets for good and everything else not at all", () => {
    const assets = config.routes.find((route) => route.route === "/assets/*");
    expect(assets?.headers?.["Cache-Control"]).toBe("public, max-age=31536000, immutable");
    // Route rules don't apply to the navigation fallback, so no-cache is the global default.
    expect(config.globalHeaders["Cache-Control"]).toBe("no-cache");
  });

  it("allows the site's own origin only, with no inline scripts or styles", () => {
    expect(csp).toContain("default-src 'self'");
    expect(csp).not.toMatch(/unsafe-|https?:|data:|blob:|\*/);
    for (const directive of ["script-src", "style-src", "font-src", "connect-src", "worker-src"]) {
      expect(csp).toContain(`${directive} 'self'`);
    }
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it("sends the other security headers", () => {
    expect(config.globalHeaders["X-Content-Type-Options"]).toBe("nosniff");
    expect(config.globalHeaders["Referrer-Policy"]).toBe("no-referrer");
  });
});
