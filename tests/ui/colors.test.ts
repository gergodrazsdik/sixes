// SPDX-License-Identifier: GPL-3.0-or-later
// The colours of a cell, and how it shows them.
import { describe, expect, it } from "vitest";
import { colorNames, paintOf } from "../../src/ui/play/colors";

describe("a cell's colours", () => {
  it("are named from the mask, in the popup's order", () => {
    expect(colorNames(0)).toEqual([]);
    expect(colorNames(0b010001)).toEqual(["red", "blue"]);
    expect(colorNames(0b111111)).toHaveLength(6);
  });

  it("fill the cell alone, and share it as equal regions from the bottom-left corner", () => {
    expect(paintOf([])).toBe("none");
    expect(paintOf(["green"])).toBe("var(--paint-green-tint)");
    expect(paintOf(["red", "blue"])).toBe(
      "conic-gradient(from 225deg, var(--paint-red-tint) 0.5deg 179.5deg, var(--paint-blue-tint) 180.5deg 359.5deg)",
    );
    expect(paintOf(["red", "green", "purple"])).toContain("var(--paint-green-tint) 120.5deg 239.5deg");
  });
});
