// SPDX-License-Identifier: GPL-3.0-or-later
// The Animations setting (docs/design.md, "Effects"): with it off, as with the system's reduced
// motion, CSS animations stop (base.css reads the page's data-animations) and the effects canvas
// plays only the quiet outline.

import { docs } from "./docs";
import { reducedMotion } from "./play/effects";

class Prefs {
  animations = $state(true);

  constructor() {
    this.animations = docs.settings.read().animations;
    this.#apply();
  }

  setAnimations(on: boolean): void {
    this.animations = on;
    docs.settings.write({ ...docs.settings.read(), animations: on });
    this.#apply();
  }

  /** Effects stay still: the setting is off, or the system asks for reduced motion. */
  get still(): boolean {
    return !this.animations || reducedMotion();
  }

  #apply(): void {
    document.documentElement.dataset.animations = this.animations ? "on" : "off";
  }
}

export const prefs = new Prefs();
