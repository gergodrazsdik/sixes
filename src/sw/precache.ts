// SPDX-License-Identifier: GPL-3.0-or-later
// The service worker's rules (docs/BRIEF.md, "Offline and install"), kept pure so they're tested
// in Node: which built files it precaches, which cache is its own, and how it answers a request.
// The build (vite.config.ts) uses precacheUrls() to make the list; sw.ts uses the rest.

/** The page every navigation gets: index.html, cached under the site's root. */
export const SHELL = "/";

/**
 * What a page posts to a waiting worker to make it take over (src/ui/offline.svelte.ts, T-0038).
 * A type, not a value: the app importing a value from here would make this file a chunk the two
 * share, and a classic worker script can't import one.
 */
export type TakeOver = "take-over";

/** What the build tells the worker: its version (a hash of the files) and the files' addresses. */
export interface Manifest {
  readonly version: string;
  readonly files: readonly string[];
}

/**
 * Built files the worker doesn't cache: itself, source maps, the host's configuration, and what
 * only crawlers and link previews read (robots.txt, sitemap.xml, llms.txt, og-image.png).
 */
const SKIPPED = [
  /^sw\.js$/,
  /\.map$/,
  /^staticwebapp\.config\.json$/,
  /^robots\.txt$/,
  /^sitemap\.xml$/,
  /^llms\.txt$/,
  /^og-image\.png$/,
];

/**
 * The addresses to precache, from the build's files (paths relative to its folder, with `/`):
 * every one but SKIPPED, index.html as SHELL, sorted.
 */
export function precacheUrls(files: readonly string[]): string[] {
  return files
    .filter((file) => !SKIPPED.some((skip) => skip.test(file)))
    .map((file) => (file === "index.html" ? SHELL : `/${file}`))
    .sort();
}

const PREFIX = "sixes-";

/** The cache that holds one version's files. */
export const cacheName = (version: string): string => `${PREFIX}${version}`;

/** A cache an earlier version left, to delete once this one takes over. */
export const isOldCache = (name: string, current: string): boolean => name.startsWith(PREFIX) && name !== current;

/** An address of one of the app's views, as `/`, `/play` or `/scores`: no file name with a dot. */
const isView = (pathname: string): boolean => !(pathname.split("/").pop() ?? "").includes(".");

/**
 * How the worker answers: a page load of one of the app's views gets the cached SHELL (the app
 * routes itself), a precached file comes from the cache, and anything else (another site, a POST,
 * a file not in the build, or a file opened as a page, such as /robots.txt) goes to the network
 * untouched (F-0013).
 */
export function route(
  request: { readonly url: string; readonly method: string; readonly mode: string },
  origin: string,
  files: ReadonlySet<string>,
): "shell" | "cache" | "network" {
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== origin) return "network";
  if (request.mode === "navigate" && isView(url.pathname)) return "shell";
  return files.has(url.pathname) ? "cache" : "network";
}
