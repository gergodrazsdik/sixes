// SPDX-License-Identifier: GPL-3.0-or-later
// Accessibility (AGENTS.md, "Code principles": WCAG 2.2 AA): axe on every screen and state, in each
// layout of the play screen, with all of its rules (WCAG A and AA, and best practice); and the
// keyboard: focus moves to each new view's heading, and the tab is named after it.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** Master, seed 1: after these digits the hint is claiming, a turbot fish, a hidden single. */
const TURBOT_PLACED = [
  [11, 5],
  [18, 1],
  [2, 1],
  [0, 3],
  [24, 5],
  [27, 1],
  [29, 2],
  [26, 4],
  [6, 4],
  [12, 6],
] as const;

/** No axe violations on the page as it is now. */
async function clean(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const found = violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
  expect(found).toEqual([]);
}

/** Easy, seed 0, and its solution. */
const PUZZLE = "600005005040306500050003001036063250";
const SOLUTION = "642315135642316524254163521436463251";

test.describe("axe", () => {
  test("Home, New game, Best times, Settings and How to play", async ({ page }) => {
    await page.goto("/");
    await clean(page);
    await page.getByRole("button", { name: "New game" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("New game");
    await clean(page);
    await page.goto("/scores");
    await clean(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Settings" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Settings");
    await clean(page);
    await page.goto("/");
    await page.getByRole("button", { name: "How to play" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("How to play");
    await clean(page);
  });

  test("Share's Link copied, on Home and in Settings", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "share", { value: undefined });
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Share Sixes" }).click();
    await expect(page.locator(".tag")).toBeVisible();
    await clean(page);
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("button", { name: "Share", exact: true }).click();
    await expect(page.getByRole("button", { name: "Link copied" })).toBeVisible();
    await clean(page);
  });

  test("Settings with a new version waiting (T-0038)", async ({ page, context }) => {
    // The release: the worker served with one more line.
    let release = 0;
    await context.route("**/sw.js", async (route) => {
      const response = await route.fetch();
      const headers = Object.fromEntries(
        Object.entries(response.headers()).filter(([name]) => !/^(content-encoding|content-length|etag)$/.test(name)),
      );
      await route.fulfill({ status: 200, headers, body: `${await response.text()}\n// release ${String(release)}\n` });
    });
    await page.goto("/");
    await expect(page.getByText("Ready offline")).toBeVisible();
    await page.getByRole("button", { name: "Settings" }).click();
    release = 1;
    await page.evaluate(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(page.getByRole("button", { name: "Update now" })).toBeVisible();
    await clean(page);
  });

  test("an older share link", async ({ page }) => {
    await page.goto("/play?level=easy&seed=0&g=999");
    await expect(page.getByRole("heading", { level: 2 })).toBeVisible();
    await clean(page);
  });

  for (const viewport of [
    { name: "phone", width: 390, height: 844 },
    { name: "sideways", width: 844, height: 390 },
    { name: "desktop", width: 1280, height: 800 },
  ]) {
    test.describe(`play, ${viewport.name}`, () => {
      test.use({ viewport });

      test("the board, a hint, the colour popup and Paused", async ({ page }) => {
        await page.goto("/play?level=easy&seed=0");
        await expect(page.getByRole("grid")).toBeVisible();
        await clean(page);
        const cells = page.getByRole("gridcell");
        await cells.nth(1).click();
        await page.keyboard.press("h");
        await expect(page.locator("section[role=status]")).toBeVisible();
        await clean(page);
        await cells.nth(2).click();
        await cells.nth(3).click({ modifiers: ["Control"] });
        await page.getByRole("button", { name: "Color", exact: true }).click();
        const swatches = page.getByRole("group", { name: "Cell color" });
        await expect(swatches).toBeVisible();
        await clean(page);
        // Several colours, their swatches ticked (T-0046).
        for (const name of ["red", "green", "blue"]) await swatches.getByRole("button", { name, exact: true }).click();
        await expect(page.locator(".tick")).toHaveCount(3);
        // And a pinned cell (T-0047).
        await cells.nth(0).click({ button: "right" });
        await expect(page.locator(".pinned")).toHaveCount(1);
        await clean(page);
        await page.keyboard.press("Escape");
        await page.getByRole("button", { name: "Pause" }).click();
        await expect(page.getByRole("heading", { level: 1 })).toHaveText("Paused");
        await clean(page);
      });

      // A hint of several steps (T-0042): its step buttons, the drawing and the key.
      test("a hint of several steps", async ({ page }) => {
        await page.goto("/play?level=master&seed=1");
        const cells = page.getByRole("gridcell");
        for (const [cell, digit] of TURBOT_PLACED) {
          await cells.nth(cell).click();
          await page.keyboard.press(String(digit));
        }
        await page.keyboard.press("h");
        await page.getByRole("button", { name: "Next step" }).click();
        await expect(page.locator(".layer.under .link")).toHaveCount(3);
        await clean(page);
        // Closed, and seen again under Past hints (T-0043).
        await page.getByRole("button", { name: "Close" }).click();
        await page.getByRole("button", { name: "Past hints 1" }).click();
        await expect(page.locator("section[role=status]")).toContainText("Hint 1 of 1");
        await clean(page);
      });
    });
  }

  test("Solved, and Best times with scores and its reset dialog", async ({ page }) => {
    await page.goto("/play?level=easy&seed=0");
    const cells = page.getByRole("gridcell");
    for (let cell = 0; cell < 36; cell++) {
      if (PUZZLE[cell] !== "0") continue;
      await cells.nth(cell).click();
      await page.keyboard.press(SOLUTION[cell] ?? "0");
    }
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Solved");
    await clean(page);
    await page.goto("/scores");
    await clean(page);
    await page.getByRole("button", { name: "Reset best times" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await clean(page);
  });
});

test.describe("keyboard and screen readers", () => {
  test("a new view takes focus to its heading and names the tab", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("Sixes · 6×6 no-guess sudoku");
    await page.getByRole("button", { name: "New game" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await expect(page).toHaveTitle("New game · Sixes");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: /^Easy/ })).toBeFocused();

    await page.goto("/scores");
    await page.getByRole("button", { name: "Back" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await expect(page).toHaveTitle("Sixes · 6×6 no-guess sudoku");
  });

  test("the play screen has a heading; Pause and Resume move focus, and the arrows still move", async ({ page }) => {
    await page.goto("/play?level=hard&seed=1");
    await expect(page.getByRole("heading", { level: 1, name: "Hard puzzle" })).toBeAttached();
    await expect(page.getByRole("grid")).toBeVisible();
    await page.getByRole("button", { name: "Pause" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: "Paused" })).toBeFocused();
    await expect(page).toHaveTitle("Paused · Sixes");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Resume" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: "Hard puzzle" })).toBeFocused();
    await expect(page).toHaveTitle("Hard puzzle · Sixes");
    // From the heading, an arrow selects a cell and focus goes with it.
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("gridcell").first()).toBeFocused();
  });

  test("the tab's name follows the language", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Settings" }).click();
    await expect(page).toHaveTitle("Settings · Sixes");
    await page.getByRole("radio", { name: "Magyar" }).click();
    await expect(page).toHaveTitle("Beállítások · Sixes");
    await expect(page.getByRole("radio", { name: "Magyar" })).toBeFocused();
  });
});
