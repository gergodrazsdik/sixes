// SPDX-License-Identifier: GPL-3.0-or-later
// The service worker (docs/BRIEF.md, "Offline and install"), served as /sw.js. The build
// (vite.config.ts) puts the manifest in front of it as SIXES_PRECACHE: this version's files and a
// hash of them. Installing caches them all; the new version then waits until no page of the old
// one is open, or until a page asks it to take over (TAKE_OVER, T-0038), which the page does only
// where that can't interrupt a game, and then reloads; activating deletes the old version's cache. Requests are answered by route() in precache.ts, cache first.

import { cacheName, isOldCache, route, SHELL, type Manifest, type TakeOver } from "./precache";

declare const SIXES_PRECACHE: Manifest;

/** The parts of the service worker global this uses (the project's types are the DOM's). */
interface ExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void;
}

interface FetchEvent extends ExtendableEvent {
  readonly request: Request;
  respondWith(response: Promise<Response>): void;
}

interface WorkerScope {
  addEventListener(type: "install" | "activate", listener: (event: ExtendableEvent) => void): void;
  addEventListener(type: "fetch", listener: (event: FetchEvent) => void): void;
  addEventListener(type: "message", listener: (event: MessageEvent) => void): void;
  readonly location: Location;
  readonly clients: { claim(): Promise<void> };
  skipWaiting(): Promise<void>;
}

const scope = self as unknown as WorkerScope;
const cache = cacheName(SIXES_PRECACHE.version);
const files = new Set(SIXES_PRECACHE.files);
const TAKE_OVER: TakeOver = "take-over";

scope.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cache).then((open) => open.addAll([...files])));
});

scope.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => isOldCache(name, cache)).map((name) => caches.delete(name))))
      // The first version takes the page that installed it, so it plays offline from then on.
      .then(() => scope.clients.claim()),
  );
});

scope.addEventListener("message", (event) => {
  if (event.data === TAKE_OVER) void scope.skipWaiting();
});

scope.addEventListener("fetch", (event) => {
  const { request } = event;
  const how = route(request, scope.location.origin, files);
  if (how === "network") return;
  event.respondWith(
    // ignoreVary: a module script asks with an Origin header that the precache's requests didn't
    // have, and a host's "Vary: Origin" would otherwise miss it.
    caches
      .match(how === "shell" ? SHELL : request, { cacheName: cache, ignoreVary: true })
      .then((hit) => hit ?? fetch(request)),
  );
});
