// SPDX-License-Identifier: GPL-3.0-or-later
// Sharing the game (T-0037): the system's share sheet where the browser has one (navigator.share),
// else the address copied to the clipboard, which the button then says.

/** What happened: the sheet opened and was used, closed unused, the address copied, or neither. */
export type Shared = "shared" | "cancelled" | "copied" | "failed";

/** The parts of `navigator` this needs, so tests can pass their own. */
export interface ShareTarget {
  share?: (data: ShareData) => Promise<void>;
  canShare?: (data: ShareData) => boolean;
  clipboard?: Pick<Clipboard, "writeText">;
}

export async function share(data: ShareData & { url: string }, target: ShareTarget = navigator): Promise<Shared> {
  if (target.share && (target.canShare?.(data) ?? true)) {
    try {
      await target.share(data);
      return "shared";
    } catch (error) {
      // Closing the sheet rejects with AbortError: nothing more to do. Anything else (a refused
      // permission, a busy sheet) falls back to the clipboard.
      if (typeof error === "object" && error !== null && "name" in error && error.name === "AbortError") {
        return "cancelled";
      }
    }
  }
  try {
    if (!target.clipboard) return "failed";
    await target.clipboard.writeText(data.url);
    return "copied";
  } catch {
    return "failed";
  }
}
