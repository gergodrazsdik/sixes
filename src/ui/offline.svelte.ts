// SPDX-License-Identifier: GPL-3.0-or-later
// Offline play (docs/BRIEF.md, "Offline and install"): registers the service worker (src/sw/sw.ts)
// in the built site, and says how it stands for Home's tag and Settings' card (01, 12):
// - unavailable: no service worker here (the dev server, a browser without one, or registration
//   refused, as in some private windows);
// - preparing: registered, caching the app;
// - ready: the app is cached and plays with no connection.
// `update` is a newer version, downloaded and waiting for the next launch.

export type OfflineState = "unavailable" | "preparing" | "ready";

class Offline {
  state = $state<OfflineState>("unavailable");
  update = $state(false);

  /** Register the worker; nothing in development, where Vite serves the files itself. */
  start(): void {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    const workers = navigator.serviceWorker;
    this.state = "preparing";
    workers.register("/sw.js").then(
      (registration) => {
        this.#watch(registration);
      },
      () => {
        this.state = "unavailable";
      },
    );
    void workers.ready.then(() => {
      this.state = "ready";
    });
  }

  /** A new version found while this one runs waits for the next launch: say so. */
  #watch(registration: ServiceWorkerRegistration): void {
    if (registration.waiting && navigator.serviceWorker.controller) this.update = true;
    registration.addEventListener("updatefound", () => {
      const incoming = registration.installing;
      incoming?.addEventListener("statechange", () => {
        if (incoming.state === "installed" && navigator.serviceWorker.controller) this.update = true;
      });
    });
  }
}

export const offline = new Offline();
