// SPDX-License-Identifier: GPL-3.0-or-later
import { describe, expect, it } from "vitest";
import { formatClock } from "../../src/ui/time";

describe("formatClock", () => {
  it.each([
    [0, "00:00"],
    [9, "00:09"],
    [221, "03:41"],
    [3599, "59:59"],
    [3600, "1:00:00"],
    [3821, "1:03:41"],
    [36_000, "10:00:00"],
    [59.9, "00:59"],
    [-5, "00:00"],
  ])("%d s → %s", (seconds, shown) => {
    expect(formatClock(seconds)).toBe(shown);
  });
});
