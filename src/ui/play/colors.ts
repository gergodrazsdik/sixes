// SPDX-License-Identifier: GPL-3.0-or-later
// The six cell colours (docs/design.md, "Cell colours"), in the order of the popup: colour n of a
// position is COLORS[n - 1]. Their tokens are --paint-<name>, --paint-<name>-tint, --paint-<name>-swatch.

export const COLORS = ["red", "orange", "yellow", "green", "blue", "purple"] as const;

export type ColorName = (typeof COLORS)[number];

/** The colour for a cell's number (1 to 6), or null for none. */
export const colorName = (color: number): ColorName | null => COLORS[color - 1] ?? null;
