// SPDX-License-Identifier: GPL-3.0-or-later
// The browser smoke test, against the production build served with the Static Web App's headers.
// For now it covers the placeholder page; the game's flow joins it with milestones 3 and 4.
import { expect, test } from "@playwright/test";

test("the placeholder loads from its own origin only, in Chakra Petch, without CSP violations", async ({
  page,
  baseURL,
}) => {
  const foreign: string[] = [];
  page.on("request", (request) => {
    if (!baseURL || !request.url().startsWith(baseURL)) foreign.push(request.url());
  });
  const violations: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") violations.push(message.text());
  });

  const response = await page.goto("/");
  expect(response?.headers()["content-security-policy"]).toContain("default-src 'self'");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sixes");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const fontLoaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.fonts.check('600 16px "Chakra Petch"');
  });
  expect(fontLoaded).toBe(true);

  expect(foreign).toEqual([]);
  expect(violations).toEqual([]);
});

test("the component sheet loads from its own origin only, without CSP violations", async ({ page, baseURL }) => {
  const foreign: string[] = [];
  page.on("request", (request) => {
    if (!baseURL || !request.url().startsWith(baseURL)) foreign.push(request.url());
  });
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("/components");
  // Icon buttons are reachable by their spoken names.
  await expect(page.getByRole("button", { name: "Home" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();
  await expect(page.getByRole("progressbar", { name: "Cells filled" }).first()).toHaveAttribute("aria-valuenow", "12");
  await expect(page.getByRole("timer", { name: "Time" }).first()).toHaveText("03:41");

  expect(foreign).toEqual([]);
  expect(errors).toEqual([]);
});

test("a route the app owns falls back to the page", async ({ page }) => {
  await page.goto("/scores");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sixes");
});

test.describe("in Hungarian", () => {
  test.use({ locale: "hu-HU" });

  test("the page follows the browser language", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "hu");
    await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText("Építés alatt");
  });
});

test.describe("the play screen", () => {
  // Easy, seed 0: 600005 005040 306500 050003 001036 063250. Row 1, column 2 is open.
  test("places a digit, undoes it, takes notes and moves with the keyboard, without CSP violations", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    await page.goto("/play?level=easy&seed=0");
    const board = page.getByRole("grid", { name: "Sudoku board" });
    await expect(board).toBeVisible();
    await expect(page.getByRole("gridcell", { name: "Row 1, column 1, clue 6" })).toBeVisible();
    const undo = page.getByRole("button", { name: "Undo" });
    await expect(undo).toBeDisabled();

    // Select a cell and place a digit with the on-screen key.
    await page.getByRole("gridcell", { name: "Row 1, column 2, empty" }).click();
    await page.getByRole("button", { name: "Digit 1, 5 left" }).click();
    await expect(page.getByRole("gridcell", { name: "Row 1, column 2, your 1" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Digit 1, 4 left" })).toBeVisible();
    await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");

    // Undo it.
    await undo.click();
    await expect(page.getByRole("gridcell", { name: "Row 1, column 2, empty" })).toBeVisible();
    await expect(undo).toBeDisabled();

    // Notes from the keyboard.
    await page.getByRole("gridcell", { name: "Row 1, column 2, empty" }).click();
    await page.keyboard.press("n");
    await expect(page.getByRole("button", { name: "Notes" })).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("2");
    await page.keyboard.press("3");
    await expect(page.getByRole("gridcell", { name: "Row 1, column 2, notes 2 3" })).toBeVisible();

    // The arrows move the selection, and focus follows it.
    await page.keyboard.press("ArrowRight");
    const next = page.getByRole("gridcell", { name: "Row 1, column 3, empty" });
    await expect(next).toHaveAttribute("aria-selected", "true");
    await expect(next).toBeFocused();

    // Esc drops the selection.
    await page.keyboard.press("Escape");
    await expect(page.locator("[role=gridcell][aria-selected=true]")).toHaveCount(0);

    expect(errors).toEqual([]);
  });
});
