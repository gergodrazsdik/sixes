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
