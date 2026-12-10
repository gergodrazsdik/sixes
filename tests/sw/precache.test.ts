// SPDX-License-Identifier: GPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { cacheName, isOldCache, precacheUrls, route, SHELL } from "../../src/sw/precache";

describe("precacheUrls", () => {
  it("lists every built file but the worker, source maps, the host's config and the crawlers', index.html as /", () => {
    expect(
      precacheUrls([
        "staticwebapp.config.json",
        "robots.txt",
        "sitemap.xml",
        "llms.txt",
        "og-image.png",
        "sw.js",
        "index.html",
        "assets/index-abc.js",
        "assets/index-abc.js.map",
        "assets/chakra-petch-latin-500-normal-x.woff2",
        "manifest.webmanifest",
        "icons/icon-192.png",
      ]),
    ).toEqual([
      "/",
      "/assets/chakra-petch-latin-500-normal-x.woff2",
      "/assets/index-abc.js",
      "/icons/icon-192.png",
      "/manifest.webmanifest",
    ]);
  });
});

describe("caches", () => {
  it("names a version's cache, and knows an older one", () => {
    const current = cacheName("abc123");
    expect(current).toBe("sixes-abc123");
    expect(isOldCache("sixes-0ld", current)).toBe(true);
    expect(isOldCache(current, current)).toBe(false);
    expect(isOldCache("someone-else", current)).toBe(false);
  });
});

describe("route", () => {
  const origin = "https://sixes.example";
  const files = new Set([SHELL, "/assets/index-abc.js"]);
  const get = (url: string, mode = "cors") => route({ url, method: "GET", mode }, origin, files);

  it("answers every page load with the app's page", () => {
    expect(get(`${origin}/play?level=hard&seed=3`, "navigate")).toBe("shell");
    expect(get(`${origin}/scores`, "navigate")).toBe("shell");
  });

  it("leaves a file opened as a page to the network (F-0013)", () => {
    for (const file of ["/robots.txt", "/sitemap.xml", "/llms.txt", "/og-image.png", "/sw.js"])
      expect(get(`${origin}${file}`, "navigate")).toBe("network");
    expect(get(`${origin}/assets/index-abc.js`, "navigate")).toBe("cache");
  });

  it("answers a precached file from the cache", () => {
    expect(get(`${origin}/assets/index-abc.js`)).toBe("cache");
  });

  it("leaves other sites, other methods and unknown files to the network", () => {
    expect(get("https://elsewhere.example/a.js")).toBe("network");
    expect(get(`${origin}/assets/index-old.js`)).toBe("network");
    expect(route({ url: `${origin}/assets/index-abc.js`, method: "POST", mode: "cors" }, origin, files)).toBe(
      "network",
    );
  });
});
