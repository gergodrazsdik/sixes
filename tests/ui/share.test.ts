// SPDX-License-Identifier: GPL-3.0-or-later
import { describe, expect, it, vi } from "vitest";
import { share, type ShareTarget } from "../../src/ui/share";

const data = { title: "Sixes", text: "6×6 sudoku.", url: "https://sixes.gergodrazsdik.com/" };

function clipboard(fails = false): NonNullable<ShareTarget["clipboard"]> {
  return { writeText: vi.fn(() => (fails ? Promise.reject(new Error("denied")) : Promise.resolve())) };
}

describe("share", () => {
  it("opens the share sheet where there is one", async () => {
    const target = { share: vi.fn(() => Promise.resolve()), clipboard: clipboard() };
    expect(await share(data, target)).toBe("shared");
    expect(target.share).toHaveBeenCalledWith(data);
    expect(target.clipboard.writeText).not.toHaveBeenCalled();
  });

  it("does nothing more when the sheet is closed unused", async () => {
    const target = {
      share: vi.fn(() => Promise.reject(new DOMException("closed", "AbortError"))),
      clipboard: clipboard(),
    };
    expect(await share(data, target)).toBe("cancelled");
    expect(target.clipboard.writeText).not.toHaveBeenCalled();
  });

  it("copies the address when the sheet fails", async () => {
    const target = {
      share: vi.fn(() => Promise.reject(new DOMException("no", "NotAllowedError"))),
      clipboard: clipboard(),
    };
    expect(await share(data, target)).toBe("copied");
    expect(target.clipboard.writeText).toHaveBeenCalledWith(data.url);
  });

  it("copies the address when the browser can't share this", async () => {
    const target = { share: vi.fn(), canShare: () => false, clipboard: clipboard() };
    expect(await share(data, target)).toBe("copied");
    expect(target.share).not.toHaveBeenCalled();
  });

  it("copies the address where there is no share sheet", async () => {
    const target = { clipboard: clipboard() };
    expect(await share(data, target)).toBe("copied");
    expect(target.clipboard.writeText).toHaveBeenCalledWith(data.url);
  });

  it("says so when it can do neither", async () => {
    expect(await share(data, { clipboard: clipboard(true) })).toBe("failed");
    expect(await share(data, {})).toBe("failed");
  });
});
