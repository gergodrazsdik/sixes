// SPDX-License-Identifier: GPL-3.0-or-later
// The three addressable views (docs/BRIEF.md, "Routing"): `/` Home, `/play` the game, `/scores`
// Best times, through the History API. Links to the site's own pages navigate here without
// reloading; the Static Web App rewrites unknown paths to index.html, so every address loads the
// app. States that aren't addresses (New game, the Settings and How to play sheets) live in
// history.state, so the browser's back button leaves them too.

export type View = "home" | "play" | "scores" | "components";

/** What a history entry carries besides its address. */
export interface NavState {
  /** The play view shows New game instead of a game. */
  readonly newGame?: boolean;
  /** A sheet over Home. */
  readonly sheet?: "settings" | "help";
  /** How many entries this visit to the site has pushed before this one (set by the router). */
  readonly depth?: number;
}

export interface Route {
  readonly view: View;
  readonly path: string;
  readonly params: URLSearchParams;
  readonly state: NavState;
  /** Counts navigations, so a view can tell one visit from the next. */
  readonly visit: number;
}

const VIEWS: Readonly<Record<string, View>> = {
  "/": "home",
  "/play": "play",
  "/scores": "scores",
  "/components": "components",
};

/** The view for a path; an unknown path shows Home. */
export const viewOf = (path: string): View => VIEWS[path] ?? "home";

function isNavState(value: unknown): value is NavState {
  return typeof value === "object" && value !== null;
}

function current(visit: number): Route {
  const state: unknown = history.state;
  return {
    view: viewOf(location.pathname),
    path: location.pathname,
    params: new URLSearchParams(location.search),
    state: isNavState(state) ? state : {},
    visit,
  };
}

class Router {
  route = $state.raw<Route>(current(0));

  constructor() {
    addEventListener("popstate", () => {
      this.route = current(this.route.visit + 1);
    });
  }

  /** Go to an address of this site, as a new history entry or in place of the current one. */
  go(href: string, options: { readonly replace?: boolean; readonly state?: NavState } = {}): void {
    const url = new URL(href, location.href);
    const depth = this.route.state.depth ?? 0;
    const state: NavState = { ...options.state, depth: options.replace ? depth : depth + 1 };
    if (options.replace) history.replaceState(state, "", url);
    else history.pushState(state, "", url);
    this.route = current(this.route.visit + 1);
    scrollTo(0, 0);
  }

  /**
   * Change the address without showing anything new: the play view does this once it knows the
   * puzzle, so the address is always its link.
   */
  amend(href: string): void {
    history.replaceState(history.state, "", new URL(href, location.href));
    this.route = current(this.route.visit);
  }

  /** The previous entry, if the site pushed it; otherwise `fallback`, so back never leaves the site. */
  back(fallback = "/"): void {
    if ((this.route.state.depth ?? 0) > 0) history.back();
    else this.go(fallback, { replace: true });
  }
}

export const router = new Router();

/**
 * A click on a link to one of the site's pages navigates in place. Clicks with a modifier key, on
 * links to elsewhere, or with a target or download keep the browser's behaviour.
 */
export function followLink(event: MouseEvent): void {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
    return;
  const target = event.target;
  const link = target instanceof Element ? target.closest("a") : null;
  if (!link || link.target || link.hasAttribute("download")) return;
  if (link.origin !== location.origin || !Object.hasOwn(VIEWS, link.pathname)) return;
  event.preventDefault();
  router.go(link.pathname + link.search);
}
