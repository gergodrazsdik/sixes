// SPDX-License-Identifier: GPL-3.0-or-later
// A new view (a navigation, or Paused and Solved taking the play screen's place) moves focus to its
// level-one heading, so a screen reader says where the player is and Tab starts from the top, and
// the tab is named after it ("Best times · Sixes").
import { tick } from "svelte";

/**
 * Name the tab after the view's heading; on Home, whose heading is the name, `homeTitle`, which
 * says what the game is (index.html's title, for search results too).
 */
export function nameTab(appName: string, homeTitle: string): void {
  const heading = document.querySelector("h1")?.textContent.trim();
  document.title = heading && heading !== appName ? `${heading} · ${appName}` : homeTitle;
}

/** Once the view is drawn, focus its heading and name the tab. */
export async function focusView(appName: string, homeTitle: string): Promise<void> {
  await tick();
  const heading = document.querySelector("h1");
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  nameTab(appName, homeTitle);
}
