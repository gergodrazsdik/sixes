// SPDX-License-Identifier: GPL-3.0-or-later
// Offline play (docs/BRIEF.md, "Offline and install"): registers the service worker (src/sw/sw.ts)
// in the built site, and says how it stands for Home's tag and Settings' card (01, 12):
// - unavailable: no service worker here (the dev server, a browser without one, or registration
//   refused, as in some private windows);
// - preparing: registered, caching the app;
// - ready: the app is cached and plays with no connection.
//
// Updates (T-0038): the browser looks for a new version when the app loads, and this asks again
// each time the app comes back to the foreground, since an installed app on a phone can stay open
// for days. A new version downloads and waits (`update`). apply() lets it take over and reloads
// the page into it (ADR 0003); Root.svelte calls it when that can't interrupt a game, and Settings'
// Update now button calls it at once.

import type { TakeOver } from "../sw/precache";

export type OfflineState = "unavailable" | "preparing" | "ready";

const TAKE_OVER: TakeOver = "take-over";

class Offline {
  state = $state<OfflineState>("unavailable");
  /** A newer version is waiting, or has taken over while this page still runs the old one. */
  update = $state(false);

  #registration: ServiceWorkerRegistration | undefined;
  /** Whether a worker controlled the page before: the first one taking over isn't an update. */
  #controlled = false;
  /** apply() asked for the new version: reload once it controls the page. */
  #applying = false;

  /** Register the worker; nothing in development, where Vite serves the files itself. */
  start(): void {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    const workers = navigator.serviceWorker;
    this.state = "preparing";
    this.#controlled = workers.controller !== null;
    workers.register("/sw.js").then(
      (registration) => {
        this.#registration = registration;
        this.#watch(registration);
      },
      () => {
        this.state = "unavailable";
      },
    );
    void workers.ready.then(() => {
      this.state = "ready";
    });
    workers.addEventListener("controllerchange", () => {
      if (!this.#controlled) {
        this.#controlled = true;
        return;
      }
      // A new version took over: this page's files are the old version's, so it reloads as soon
      // as apply() allows (another tab may have applied it).
      this.update = true;
      if (this.#applying) location.reload();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") this.check();
    });
  }

  /** Ask the server for a new version. Offline, or with the server away, nothing happens. */
  check(): void {
    this.#registration?.update().catch(() => undefined);
  }

  /** Move to the new version: the waiting worker takes over, and the page reloads into it. */
  apply(): void {
    if (!this.update || this.#applying) return;
    this.#applying = true;
    const waiting = this.#registration?.waiting;
    if (waiting) waiting.postMessage(TAKE_OVER);
    // Already taken over (from another tab): only the reload is left.
    else location.reload();
  }

  #watch(registration: ServiceWorkerRegistration): void {
    if (registration.waiting && this.#controlled) this.update = true;
    registration.addEventListener("updatefound", () => {
      const incoming = registration.installing;
      incoming?.addEventListener("statechange", () => {
        if (incoming.state === "installed" && this.#controlled) this.update = true;
      });
    });
  }
}

export const offline = new Offline();
