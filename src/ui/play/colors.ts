// SPDX-License-Identifier: GPL-3.0-or-later
// The six cell colours (docs/design.md, "Cell colours"), in the order of the popup: colour n of a
// position is COLORS[n - 1], bit n - 1 of a cell's mask. Their tokens are --paint-<name>, --paint-<name>-tint, --paint-<name>-swatch.

export const COLORS = ["red", "orange", "yellow", "green", "blue", "purple"] as const;

export type ColorName = (typeof COLORS)[number];

/** The colours in a cell's mask, in the popup's order. */
export const colorNames = (mask: number): ColorName[] => COLORS.filter((_, i) => (mask & (1 << i)) !== 0);

/** Where the first region starts, clockwise from the top: the bottom-left corner. */
const START_DEG = 225;

/**
 * A cell's background for its colours: one fills it; more share it as equal regions round its
 * centre. Two meet on the diagonal from the bottom left to the top right, the first at the top left.
 * A degree of blending between regions keeps their edges smooth.
 */
export function paintOf(colors: readonly ColorName[]): string {
  const tints = colors.map((name) => `var(--paint-${name}-tint)`);
  const last = tints.at(-1);
  if (last === undefined) return "none";
  if (tints.length === 1) return last;
  const step = 360 / tints.length;
  const stops = tints.map((tint, i) => `${tint} ${String(i * step + 0.5)}deg ${String((i + 1) * step - 0.5)}deg`);
  return `conic-gradient(from ${String(START_DEG)}deg, ${stops.join(", ")})`;
}
