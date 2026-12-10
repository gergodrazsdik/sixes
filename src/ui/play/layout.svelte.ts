// SPDX-License-Identifier: GPL-3.0-or-later
// The play screen's layout (docs/BRIEF.md, "Responsive layout"; docs/design.md, "Screens"):
// - column: phone portrait, and tablet portrait with the board capped at 560 px (mockup 04);
// - side: held sideways below desktop width, the board at full height with the bar, the keys and
//   the tools beside it (mockups 14, 15);
// - wide: 1024 px and up, the top bar across, the board at the left and a panel at the right with
//   the keys, the tools with their keyboard shortcuts, the hint and a line on the shortcuts (16).
import { MediaQuery } from "svelte/reactivity";

export type Layout = "column" | "side" | "wide";

const wide = new MediaQuery("min-width: 1024px");
const sideways = new MediaQuery("orientation: landscape");

export const layout = {
  get current(): Layout {
    return wide.current ? "wide" : sideways.current ? "side" : "column";
  },
};
