// SPDX-License-Identifier: GPL-3.0-or-later
// How the clock shows elapsed time: mm:ss, and h:mm:ss from an hour on. Digits and colons only,
// the same in every language.

/** 221 → "03:41"; 3821 → "1:03:41". Negative and fractional seconds count as whole seconds from 0. */
export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mmss = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return h ? `${String(h)}:${mmss}` : mmss;
}
