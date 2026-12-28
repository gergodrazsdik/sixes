// SPDX-License-Identifier: GPL-3.0-or-later
// The stroke icons from the Neon noir mockups, as SVG paths in a 24×24 box.

export const ICON_PATHS = {
  back: "M15 5l-7 7 7 7",
  forward: "M8 5l8 7-8 7",
  pause: "M9 6v12M15 6v12",
  check: "M5 12.5l4.5 4.5L19 7.5",
  settings: "M4 7h10M18 7h2M4 17h2M10 17h10M18 7a2 2 0 1 1-4 0a2 2 0 1 1 4 0M10 17a2 2 0 1 1-4 0a2 2 0 1 1 4 0",
  trophy: "M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 20h8",
  help: "M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01",
  undo: "M8 8H15a5 5 0 0 1 0 10H9M8 8l3.5-3.5M8 8l3.5 3.5",
  erase: "M9 6h10a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 18H9l-5.5-6zM12 9.5l5 5M17 9.5l-5 5",
  notes: "M5 19l1-4L16.5 4.5a1.8 1.8 0 0 1 2.6 0l.4.4a1.8 1.8 0 0 1 0 2.6L9 18zM14.5 6.5l3 3",
  color: "M12 3.5c3 3.6 5.5 6.4 5.5 9.5a5.5 5.5 0 0 1-11 0c0-3.1 2.5-5.9 5.5-9.5z",
  hint: "M9.5 18h5M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.3 1 2.1h5c0-.8.4-1.6 1-2.1A6 6 0 0 0 12 3z",
  /** Close: a cross (T-0043). */
  close: "M6 6l12 12M18 6L6 18",
  none: "M20.5 12a8.5 8.5 0 1 1-17 0a8.5 8.5 0 1 1 17 0M6 18L18 6",
  code: "M8 7 3 12l5 5M16 7l5 5-5 5M14 4l-4 16",
  home: "M4 11l8-7 8 7M6 10v9h12v-9",
  play: "M8 5l11 7-11 7z",
  restart: "M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  /** Three linked nodes (T-0037). */
  share:
    "M20.5 5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M8.5 12a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M20.5 19a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M8.2 10.7l7.6-4.4M8.2 13.3l7.6 4.4",
  eye: "M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12zM14.8 12a2.8 2.8 0 1 1-5.6 0a2.8 2.8 0 1 1 5.6 0",
  /** Fill notes: a cell with its 3×2 grid of notes (T-0041). */
  fill: "M4 4h16v16H4zM8.5 9.5h.01M12 9.5h.01M15.5 9.5h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01",
  /** A pinned cell: its corners round a dot (T-0047). */
  pin: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M12 12h.01",
  /** Several cells: three squares and a dashed fourth (13-how-to-play). */
  cells: "M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h2M17.5 14h1.5v1.5M19 17.5V19h-1.5M16 19h-2v-1.5M14 16v0",
} as const;

export type IconName = keyof typeof ICON_PATHS;
