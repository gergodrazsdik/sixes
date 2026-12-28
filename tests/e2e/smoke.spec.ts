// SPDX-License-Identifier: GPL-3.0-or-later
// The browser smoke test, against the production build served with the Static Web App's headers.
// Home, New game, the play screen, saving and routing; the other screens join with milestone 4.
import { expect, test, type Locator, type Page } from "@playwright/test";

test("Home loads from its own origin only, in Chakra Petch, without CSP violations", async ({ page, baseURL }) => {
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

test("the app's routes, and any other path, load the page", async ({ page }) => {
  await page.goto("/scores");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Best times");
  await page.goto("/somewhere/else");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sixes");
});

test.describe("in Hungarian", () => {
  test.use({ locale: "hu-HU" });

  test("the page follows the browser language", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "hu");
    await expect(page.getByRole("button", { name: "Új játék" })).toBeVisible();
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
    await expect(page.getByRole("button", { name: "Notes", exact: true })).toHaveAttribute("aria-pressed", "true");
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

test.describe("several cells", () => {
  // Easy, seed 0: row 1 is 6 _ _ _ _ 5, so columns 2 to 5 are open.
  const cell = (page: Page, row: number, col: number, content = "empty"): Locator =>
    page.getByRole("gridcell", { name: `Row ${String(row)}, column ${String(col)}, ${content}`, exact: true });
  const centre = async (target: Locator): Promise<{ x: number; y: number }> => {
    const box = await target.boundingBox();
    if (!box) throw new Error("no box");
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const selected = (page: Page): Locator => page.locator("[role=gridcell][aria-selected=true]");

  test("are picked by mouse drag, Ctrl-click and Shift with the arrows, and noted together", async ({ page }) => {
    await page.goto("/play?level=easy&seed=0");
    await expect(page.getByRole("grid")).toBeVisible();

    // Drag across row 1, columns 2 to 4.
    const from = await centre(cell(page, 1, 2));
    const to = await centre(cell(page, 1, 4));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await page.mouse.up();
    await expect(selected(page)).toHaveCount(3);
    await expect(page.getByRole("status")).toHaveText("3 cells selected");

    // A digit notes itself in each.
    await page.keyboard.press("4");
    await expect(cell(page, 1, 2, "notes 4")).toBeVisible();
    await expect(cell(page, 1, 4, "notes 4")).toBeVisible();
    await expect(selected(page)).toHaveCount(3);

    // Ctrl-click takes one out; Clear drops them all.
    await cell(page, 1, 3, "notes 4").click({ modifiers: ["Control"] });
    await expect(selected(page)).toHaveCount(2);
    await page.getByRole("button", { name: "Clear" }).click();
    await expect(selected(page)).toHaveCount(0);

    // Shift with the arrows.
    await cell(page, 1, 5).click();
    await page.keyboard.press("Shift+ArrowDown");
    await page.keyboard.press("Shift+ArrowLeft");
    await expect(selected(page)).toHaveCount(3);
    await page.keyboard.press("ArrowLeft");
    await expect(selected(page)).toHaveCount(1);
  });

  // T-0047: a pinned cell keeps its digit in the spotlight.
  test("work beside a pinned one: right click or P, and again to unpin", async ({ page }) => {
    await page.goto("/play?level=easy&seed=0");
    await expect(page.getByRole("grid")).toBeVisible();
    await cell(page, 1, 2).click();
    await cell(page, 1, 1, "clue 6").click({ button: "right" });
    const pinned = cell(page, 1, 1, "clue 6, pinned");
    await expect(pinned).toHaveClass(/spot/);
    // The selection didn't move: a note goes into it.
    await page.keyboard.press("n");
    await page.keyboard.press("4");
    await expect(cell(page, 1, 2, "notes 4")).toBeVisible();
    await expect(pinned).toHaveClass(/spot/);
    await pinned.click({ button: "right" });
    await expect(cell(page, 1, 1, "clue 6")).toBeVisible();
    // From the keyboard, on the selected cell; Esc drops the selection, then the pin.
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("p");
    await expect(pinned).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(pinned).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(cell(page, 1, 1, "clue 6")).toBeVisible();
  });

  test("are painted from the colour popup, and the colour is spoken", async ({ page }) => {
    await page.goto("/play?level=easy&seed=0");
    await expect(page.getByRole("grid")).toBeVisible();
    const color = page.getByRole("button", { name: "Color", exact: true });

    await cell(page, 1, 2).click();
    await cell(page, 1, 1, "clue 6").click({ modifiers: ["Control"] });
    await color.click();
    await expect(color).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("group", { name: "Cell color" }).getByRole("button", { name: "green", exact: true }).click();
    await expect(cell(page, 1, 2, "empty, green")).toBeVisible();
    await expect(cell(page, 1, 1, "clue 6, green")).toBeVisible();
    // A second colour joins the first; picked again, it goes.
    const swatch = (name: string) =>
      page.getByRole("group", { name: "Cell color" }).getByRole("button", { name, exact: true });
    await swatch("red").click();
    await expect(cell(page, 1, 2, "empty, red, green")).toBeVisible();
    await expect(swatch("red")).toHaveAttribute("aria-pressed", "true");
    await swatch("red").click();
    await expect(cell(page, 1, 2, "empty, green")).toBeVisible();
    await expect(swatch("red")).toHaveAttribute("aria-pressed", "false");
    // Taking a colour off keeps the selection.
    await expect(selected(page)).toHaveCount(2);
    await swatch("red").click();
    await swatch("no color").click();
    await expect(cell(page, 1, 2)).toBeVisible();
    for (let i = 0; i < 4; i++) await page.keyboard.press("z");
    await expect(cell(page, 1, 2, "empty, green")).toBeVisible();
    await expect(page.getByText("Pick a color, or close it and tap a digit to note it in each.")).toBeVisible();

    // The digit keys are under the popup; Esc closes it, and undo takes the colour back.
    await expect(page.locator(".key-row")).toHaveAttribute("inert");
    await page.keyboard.press("Escape");
    await expect(color).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(".key-row")).not.toHaveAttribute("inert");
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(cell(page, 1, 2)).toBeVisible();
  });

  test.describe("on touch", () => {
    test.use({ hasTouch: true });

    test("a long press then a drag selects; a quick swipe doesn't", async ({ page }) => {
      await page.goto("/play?level=easy&seed=0");
      await expect(page.getByRole("grid")).toBeVisible();
      const cdp = await page.context().newCDPSession(page);
      const touch = (
        type: "touchStart" | "touchMove" | "touchEnd",
        points: { x: number; y: number }[],
      ): Promise<unknown> => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
      const a = await centre(cell(page, 1, 2));
      const b = await centre(cell(page, 1, 4));

      // A swipe that starts moving at once is a scroll, not a selection.
      await touch("touchStart", [a]);
      await touch("touchMove", [{ x: a.x + 40, y: a.y }]);
      await touch("touchMove", [b]);
      await touch("touchEnd", []);
      await expect(selected(page)).toHaveCount(0);

      // Hold, wait for the cue to finish, then drag.
      await touch("touchStart", [a]);
      await expect(page.locator(".pressing")).toHaveCount(1);
      await page.waitForTimeout(550);
      await expect(selected(page)).toHaveCount(0);
      await touch("touchMove", [{ x: (a.x + b.x) / 2, y: a.y }]);
      await touch("touchMove", [b]);
      await touch("touchEnd", []);
      await expect(selected(page)).toHaveCount(3);
      await expect(page.getByRole("status")).toHaveText("3 cells selected");
    });

    test("a long press let go on its cell pins it, and again unpins it (T-0047)", async ({ page }) => {
      await page.goto("/play?level=easy&seed=0");
      await expect(page.getByRole("grid")).toBeVisible();
      const cdp = await page.context().newCDPSession(page);
      const hold = async (at: { x: number; y: number }): Promise<void> => {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] });
        await page.waitForTimeout(400);
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      };
      const at = await centre(cell(page, 1, 1, "clue 6"));
      await hold(at);
      await expect(cell(page, 1, 1, "clue 6, pinned")).toBeVisible();
      await expect(selected(page)).toHaveCount(0);
      // Another cell is selected; the pin and its digit's spotlight stay.
      await cell(page, 1, 2).tap();
      await expect(selected(page)).toHaveCount(1);
      await expect(cell(page, 1, 1, "clue 6, pinned")).toHaveClass(/spot/);
      await hold(at);
      await expect(cell(page, 1, 1, "clue 6")).toBeVisible();
    });

    // F-0016: a touch screen keeps hover on the last control tapped; it mustn't look on.
    test("Notes tapped on and off looks like the other tools", async ({ page }) => {
      await page.goto("/play?level=easy&seed=0");
      const notes = page.getByRole("button", { name: "Notes", exact: true });
      const border = (name: string): Promise<string> =>
        page.getByRole("button", { name, exact: true }).evaluate((el) => getComputedStyle(el).borderColor);
      await notes.tap();
      await expect(notes).toHaveAttribute("aria-pressed", "true");
      await notes.tap();
      await expect(notes).toHaveAttribute("aria-pressed", "false");
      expect(await border("Notes")).toBe(await border("Erase"));
    });
  });
});

// T-0040: a double tap or double click on a cell whose notes hold one digit puts it in.
test.describe("a cell's only note", () => {
  // Easy, seed 0: row 1 is 6 4 2 3 1 5 solved, and columns 2 to 5 are open.
  const cell = (page: Page, content: string): Locator =>
    page.getByRole("gridcell", { name: `Row 1, column 2, ${content}` });

  const noteFour = async (page: Page): Promise<void> => {
    await page.goto("/play?level=easy&seed=0");
    await cell(page, "empty").click();
    await page.keyboard.press("n");
    await page.keyboard.press("4");
    await page.keyboard.press("n");
    await expect(cell(page, "notes 4")).toBeVisible();
  };

  test("goes in with a double click", async ({ page }) => {
    await noteFour(page);
    await cell(page, "notes 4").dblclick();
    await expect(cell(page, "your 4")).toBeVisible();
  });

  test.describe("on touch", () => {
    test.use({ hasTouch: true });

    test("goes in with a double tap, and one tap only selects", async ({ page }) => {
      await noteFour(page);
      await page.waitForTimeout(400);
      await cell(page, "notes 4").tap();
      await expect(cell(page, "notes 4")).toHaveAttribute("aria-selected", "true");
      await page.waitForTimeout(400);
      await cell(page, "notes 4").tap();
      await cell(page, "notes 4").tap();
      await expect(cell(page, "your 4")).toBeVisible();
    });
  });
});

test.describe("Check and Hint", () => {
  // Easy, seed 0. The solution's row 1 is 6 4 2 3 1 5.
  test("Check marks a wrong digit; Hint first points at it, then explains a step and costs a minute", async ({
    page,
  }) => {
    await page.goto("/play?level=easy&seed=0");
    await expect(page.getByRole("grid")).toBeVisible();
    const panel = page.locator("section[role=status]");

    await page.getByRole("gridcell", { name: "Row 1, column 2, empty" }).click();
    await page.keyboard.press("2");
    await page.getByRole("button", { name: "Check" }).click();
    const wrong = page.getByRole("gridcell", { name: "Row 1, column 2, your 2, wrong" });
    await expect(wrong).toBeVisible();
    await expect(panel).toContainText("1 digit is wrong.");

    // The wrong cell flashes, and flashes again on the next Check.
    const flash = wrong.locator(".flash");
    await expect(flash).toHaveCount(1);
    await flash.evaluate((el) => {
      el.setAttribute("data-old", "");
    });
    await page.keyboard.press("c");
    await expect(wrong.locator(".flash:not([data-old])")).toHaveCount(1);

    // Hint with a mistake on the board: the mistake, for free.
    await page.getByRole("gridcell", { name: "Row 2, column 1, empty" }).click();
    await page.keyboard.press("h");
    await expect(panel).toContainText("Erase the mistake, then ask for a hint again.");
    await expect(page.getByRole("gridcell", { name: "Row 1, column 2, your 2, wrong" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.getByRole("timer")).toHaveText(/^00:0/);

    // Erase it and ask again: a hint, a minute on the clock, the cell to fill selected.
    await page.keyboard.press("Delete");
    await page.getByRole("button", { name: "Hint" }).click();
    await expect(panel).toContainText(/^Hint · /);
    await expect(panel).toContainText("+01:00");
    await expect(page.getByRole("timer")).toHaveText(/^01:0/);
    await expect(page.locator("[role=gridcell][aria-selected=true]")).toHaveAccessibleName(/in the hint$/);

    // Another move leaves the hint up (T-0043); its digit, 6 in row 2, column 4, ends it.
    await page.keyboard.press("Escape");
    await page.getByRole("gridcell", { name: "Row 1, column 3, empty" }).click();
    await page.keyboard.press("2");
    await expect(panel).toContainText(/^Hint · /);
    await page.getByRole("gridcell", { name: /^Row 2, column 4,/ }).click();
    await page.keyboard.press("6");
    await expect(panel).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Past hints 1" })).toBeVisible();
  });
});

// T-0041: Fill notes notes every empty cell's candidates, for two minutes, and counts as a hint.
test("Fill notes fills every empty cell's notes, costs two minutes, and counts as a hint", async ({ page }) => {
  // Easy, seed 0: row 1 is 6 _ _ _ _ 5; cell 2 sees 6 and 5, cell 4 sees 6, 5, 2 and 4.
  await page.goto("/play?level=easy&seed=0");
  const fillNotes = page.getByRole("button", { name: "Fill notes" });
  await expect(fillNotes).toHaveAccessibleName("Fill notes +2 min");
  await fillNotes.click();
  await expect(page.getByRole("gridcell", { name: "Row 1, column 2, notes 1 2 3 4" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "Row 1, column 4, notes 1 3" })).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText(/^02:0/);

  // Undo takes the notes back, not the minutes; F fills them again, for two more.
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("gridcell", { name: "Row 1, column 2, empty" })).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText(/^02:0/);
  await page.keyboard.press("f");
  await expect(page.getByRole("gridcell", { name: "Row 1, column 2, notes 1 2 3 4" })).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText(/^04:0/);
  // With nothing left to fill, it's free.
  await page.keyboard.press("f");
  await expect(page.getByRole("timer")).toHaveText(/^04:0/);

  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText("Hints used").locator("xpath=following-sibling::dd[1]")).toHaveText("2");
});

// A hint of several steps, one at a time (T-0042). Master, seed 1, after these ten digits, the
// hint is claiming, then a turbot fish, then a hidden single.
test("a hint of several steps shows one at a time, drawn on the board, with a key", async ({ page }) => {
  const placed = [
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
  await page.goto("/play?level=master&seed=1");
  const cells = page.getByRole("gridcell");
  for (const [cell, digit] of placed) {
    await cells.nth(cell).click();
    await page.keyboard.press(String(digit));
  }
  await page.keyboard.press("Escape");
  await page.keyboard.press("h");
  const panel = page.locator("section[role=status]");
  const steps = panel.getByRole("group", { name: "The hint's steps" }).getByRole("button");
  await expect(steps).toHaveCount(3);
  await expect(steps.nth(0)).toHaveAttribute("aria-pressed", "true");
  await expect(panel).toContainText(/^Hint · turbot fish/);
  await expect(panel).toContainText("Locked candidates (claiming). In column 5");
  // Nothing is selected until the step with the digit to place.
  await expect(page.locator("[role=gridcell][aria-selected=true]")).toHaveCount(0);

  await panel.getByRole("button", { name: "Next step" }).click();
  await expect(steps.nth(1)).toHaveAttribute("aria-pressed", "true");
  await expect(panel).toContainText("Turbot fish. Box 3 and row 5");
  // Strong, weak, strong; the removal; and the key for them.
  await expect(page.locator(".layer.under .link")).toHaveCount(3);
  await expect(page.locator(".layer.under .link.weak")).toHaveCount(1);
  await expect(page.locator(".layer.over .elim")).toHaveCount(1);
  await expect(panel.getByText("one of the two")).toBeVisible();
  await expect(panel.getByText("not both")).toBeVisible();

  await steps.nth(2).click();
  await expect(panel.getByRole("button", { name: "Next step" })).toBeDisabled();
  await expect(page.locator("[role=gridcell][aria-selected=true]")).toHaveAccessibleName(
    "Row 4, column 6, empty, in the hint",
  );
});

// T-0043: the hint stays while the player works, ticks the steps their notes show, moves on, and
// can be seen again, free, after it's closed, and after a reload.
test("a hint stays while the player works, ticks done steps, and comes back free", async ({ page }) => {
  const placed = [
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
  await page.goto("/play?level=master&seed=1");
  const cells = page.getByRole("gridcell");
  for (const [cell, digit] of placed) {
    await cells.nth(cell).click();
    await page.keyboard.press(String(digit));
  }
  await page.keyboard.press("f");
  await page.keyboard.press("h");
  const panel = page.locator("section[role=status]");
  const steps = panel.getByRole("group", { name: "The hint's steps" }).getByRole("button");
  await expect(steps.nth(0)).toHaveAttribute("aria-pressed", "true");
  const clock = page.getByRole("timer");
  await expect(clock).toHaveText(/^03:0/);

  // The claiming step by hand: 6 out of r6c4 and r6c6. It's ticked, and the hint moves on.
  await page.keyboard.press("n");
  for (const name of [/^Row 6, column 4,/, /^Row 6, column 6,/]) {
    await page.getByRole("gridcell", { name }).click();
    await page.keyboard.press("6");
  }
  await page.keyboard.press("n");
  await expect(steps.nth(0)).toHaveAccessibleName("Step 1: locked candidates (claiming), done");
  await expect(steps.nth(1)).toHaveAttribute("aria-pressed", "true");

  // H goes to the next step, free.
  await page.keyboard.press("h");
  await expect(steps.nth(2)).toHaveAttribute("aria-pressed", "true");
  await expect(clock).toHaveText(/^03:0/);

  // Closed, it's under Past hints, free: no penalty tag, and the clock doesn't move.
  await panel.getByRole("button", { name: "Close" }).click();
  await expect(panel).toHaveCount(0);
  await page.getByRole("button", { name: "Past hints 1" }).click();
  await expect(panel).toContainText(/^Past hint · turbot fish/);
  await expect(panel).toContainText("Hint 1 of 1");
  await expect(panel).not.toContainText("+01:00");
  await expect(clock).toHaveText(/^03:0/);

  // After a reload too.
  await page.reload();
  await page.getByRole("button", { name: "Past hints 1" }).click();
  await expect(panel).toContainText(/^Past hint · turbot fish/);
});

test("a cell's colour doesn't hide the lines under the cells (F-0018)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // The turbot fish hint of screens.spec.ts: its first step outlines column 5.
  await page.goto("/play?level=master&seed=1");
  await expect(page.getByRole("grid")).toBeVisible();
  const cells = page.getByRole("gridcell");
  for (const [at, digit] of [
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
  ] as const) {
    await cells.nth(at).click();
    await page.keyboard.press(String(digit));
  }
  await page.keyboard.press("f");
  await cells.nth(4).click();
  await page.getByRole("button", { name: "Color", exact: true }).click();
  await page.getByRole("group", { name: "Cell color" }).getByRole("button", { name: "blue", exact: true }).click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.keyboard.press("h");
  await page.locator(".steps button").first().click();
  const lines = page.locator(".layer.under");
  await expect(lines.locator(".unit").first()).toBeVisible();
  // Everything drawn over the cells is out of the way, so only the lines can make a difference.
  await page.locator(".layer.over").evaluate((el) => (el.style.visibility = "hidden"));
  const shown = await cells.nth(4).screenshot();
  await lines.evaluate((el) => (el.style.visibility = "hidden"));
  expect(shown.equals(await cells.nth(4).screenshot())).toBe(false);
});

test.describe("effects", () => {
  // Easy, seed 0: row 1 is 6 _ _ _ _ 5, to be 6 4 2 3 1 5; the bottom right corner is empty.
  const lit = (page: Page): Promise<number> =>
    page
      .locator(".stage > canvas.fx")
      .first()
      .evaluate((canvas) => {
        if (!(canvas instanceof HTMLCanvasElement)) return 0;
        const data = canvas.getContext("2d")?.getImageData(0, 0, canvas.width, canvas.height).data ?? [];
        let n = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i]) n++;
        return n;
      });
  const place = async (page: Page, row: number, col: number, digit: string): Promise<void> => {
    await page.getByRole("gridcell", { name: new RegExp(`^Row ${String(row)}, column ${String(col)},`) }).click();
    await page.keyboard.press(digit);
  };

  test("a finished row glows on the board's canvas, without errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.goto("/play?level=easy&seed=0");
    await expect(page.getByRole("grid")).toBeVisible();
    await place(page, 1, 2, "4");
    await place(page, 1, 3, "2");
    await place(page, 1, 4, "3");
    expect(await lit(page)).toBe(0);
    await place(page, 1, 5, "1");
    await expect.poll(() => lit(page)).toBeGreaterThan(0);
    // It ends, and the canvas is clear again.
    await expect.poll(() => lit(page), { timeout: 5000 }).toBe(0);
    expect(errors).toEqual([]);
  });

  test("the board sweeps once as it appears, including a resumed game", async ({ page }) => {
    const sweep = page.locator(".stage .scan");
    await page.goto("/play?level=easy&seed=0");
    await expect(sweep).toHaveCount(1);
    await expect(sweep).toHaveCount(0, { timeout: 4000 });
    await place(page, 1, 2, "4");
    await page.reload();
    await expect(page.getByRole("grid")).toBeVisible();
    await expect(sweep).toHaveCount(1);
  });

  test("Resume brings the board back without replaying them (F-0019)", async ({ page }) => {
    await page.goto("/play?level=easy&seed=0");
    await expect(page.getByRole("grid")).toBeVisible();
    // A 3 in the corner: a firework, and a wrong digit, which Check flashes.
    await place(page, 6, 6, "3");
    await expect.poll(() => lit(page)).toBeGreaterThan(0);
    await page.keyboard.press("c");
    await expect(page.locator(".flash")).toHaveCount(1);
    await page.getByRole("button", { name: "Pause" }).click();
    await page.getByRole("button", { name: "Resume" }).click();
    await expect(page.locator(".cell.wrong")).toHaveCount(1);
    // At once: a sweep or a firework would be over if these waited.
    expect.soft(await page.locator(".stage .scan").count()).toBe(0);
    expect.soft(await page.locator(".flash").count()).toBe(0);
    await page.waitForTimeout(400);
    expect.soft(await lit(page)).toBe(0);
    // A new Check flashes, and Start over is a new board.
    await page.keyboard.press("c");
    await expect(page.locator(".flash")).toHaveCount(1);
    await page.getByRole("button", { name: "Pause" }).click();
    await page.getByRole("button", { name: "Start over" }).click();
    await expect(page.locator(".stage .scan")).toHaveCount(1);
  });

  test.describe("with reduced motion", () => {
    test("no sweep", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/play?level=easy&seed=0");
      await expect(page.getByRole("grid")).toBeVisible();
      await expect(page.locator(".scan")).toHaveCount(0);
    });

    test("no firework", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/play?level=easy&seed=0");
      await expect(page.getByRole("grid")).toBeVisible();
      await place(page, 6, 6, "3");
      await page.waitForTimeout(400);
      expect(await lit(page)).toBe(0);
    });
  });
});

test.describe("saving", () => {
  // Easy, seed 0: the clues and the solution.
  const PUZZLE = "600005005040306500050003001036063250";
  const SOLUTION = "642315135642316524254163521436463251";
  const errors = (page: Page): string[] => {
    const seen: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") seen.push(message.text());
    });
    page.on("pageerror", (error) => seen.push(error.message));
    return seen;
  };

  test("a game resumes after a reload, and a solve records the score and forgets the game", async ({ page }) => {
    const seen = errors(page);
    await page.goto("/play?level=easy&seed=0");
    await page.getByRole("gridcell", { name: "Row 1, column 2, empty" }).click();
    await page.keyboard.press("4");
    await expect(page.getByRole("timer")).toHaveText("00:02");

    await page.reload();
    await expect(page.getByRole("gridcell", { name: "Row 1, column 2, your 4" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled();
    await expect(page.getByRole("timer")).toHaveText(/^00:0[2-9]$/);

    // Without a puzzle in the address, the saved game is the one played.
    await page.goto("/play");
    await expect(page.getByRole("gridcell", { name: "Row 1, column 2, your 4" })).toBeVisible();

    const cells = page.getByRole("gridcell");
    for (let cell = 2; cell < 36; cell++) {
      if (PUZZLE[cell] !== "0") continue;
      await cells.nth(cell).click();
      await page.keyboard.press(SOLUTION[cell] ?? "0");
    }
    await expect(page.locator("section[role=status]")).toContainText("Solved in");
    const stored = await page.evaluate(() => ({
      game: localStorage.getItem("sixes.game"),
      scores: localStorage.getItem("sixes.scores"),
    }));
    expect(stored.game).toBeNull();
    const scores = JSON.parse(stored.scores ?? "{}") as { schema: number; levels: Record<string, { solved: number }> };
    expect(scores.schema).toBe(1);
    expect(scores.levels.easy?.solved).toBe(1);

    // The score is still there on the next visit, and the same puzzle's link starts it afresh.
    await page.goto("/play?level=easy&seed=0");
    await expect(page.getByRole("gridcell", { name: "Row 1, column 2, empty" })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("sixes.scores"))).toBe(stored.scores);
    expect(seen).toEqual([]);
  });

  test("the game is playable when storage throws", async ({ page }) => {
    const seen = errors(page);
    await page.addInitScript(() => {
      const refuse = (): never => {
        throw new DOMException("refused", "SecurityError");
      };
      Storage.prototype.getItem = refuse;
      Storage.prototype.setItem = refuse;
      Storage.prototype.removeItem = refuse;
    });
    await page.goto("/play?level=easy&seed=0");
    await page.getByRole("gridcell", { name: "Row 1, column 2, empty" }).click();
    await page.keyboard.press("4");
    await expect(page.getByRole("gridcell", { name: "Row 1, column 2, your 4" })).toBeVisible();
    await expect(page.getByRole("timer")).toHaveText("00:01");
    expect(seen).toEqual([]);
  });
});

test.describe("routing and share links", () => {
  test("links move between views without reloading, and the address is the puzzle's code", async ({ page }) => {
    // A link from before the code opens, and the address becomes the code: Easy, seed 0, version 1.
    await page.goto("/play?level=easy&seed=0");
    await expect(page).toHaveURL(/\/play\?p=10$/);
    await page.getByRole("gridcell", { name: "Row 1, column 2, empty" }).click();
    await page.keyboard.press("4");
    await page.evaluate(() => {
      document.body.dataset.visit = "same";
    });

    await page.getByRole("link", { name: "Home" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("body")).toHaveAttribute("data-visit", "same");

    await page.goBack();
    await expect(page.getByRole("gridcell", { name: "Row 1, column 2, your 4" })).toBeVisible();
    await expect(page.locator("body")).toHaveAttribute("data-visit", "same");
  });

  test("a level alone gets a new puzzle, and its link", async ({ page }) => {
    await page.goto("/play?level=medium");
    await expect(page).toHaveURL(/\/play\?p=1[0-9a-z]+$/);
    await expect(page.getByRole("grid")).toBeVisible();
  });

  test("a code from another generator version says it can't be made", async ({ page }) => {
    // Version 2; 19 = seed 3 × 5 + 4, Master.
    await page.goto("/play?p=2k");
    await expect(page.getByRole("heading", { name: "An older puzzle link" })).toBeVisible();
    await expect(page.getByRole("link", { name: "New Master puzzle" })).toBeVisible();
  });

  test("a link from another generator version says it can't be made, and offers a new puzzle", async ({ page }) => {
    await page.goto("/play?level=hard&seed=5&g=999");
    await expect(page.getByRole("heading", { name: "An older puzzle link" })).toBeVisible();
    await expect(page.getByRole("grid")).toHaveCount(0);
    await page.getByRole("link", { name: "New Hard puzzle" }).click();
    await expect(page).toHaveURL(/\/play\?p=1[0-9a-z]+$/);
    await expect(page.getByRole("grid")).toBeVisible();
  });
});

test.describe("Home and New game", () => {
  test("a first visit has nothing to continue; New game starts the chosen level", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: /^Continue/ })).toHaveCount(0);
    await page.getByRole("button", { name: "New game" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("New game");
    await expect(page.getByRole("button", { name: /^Easy/ })).toHaveAttribute("aria-pressed", "true");

    // Back goes home; forward again, and pick Hard.
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.getByRole("button", { name: "New game" }).click();
    await page.getByRole("button", { name: /^Hard/ }).click();
    await expect(page.getByRole("button", { name: /^Hard/ })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Start Hard puzzle" }).click();
    await expect(page).toHaveURL(/\/play\?p=1[0-9a-z]+$/);
    await expect(page.getByRole("grid")).toBeVisible();

    // Back from the game goes home, not to New game.
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
  });

  test("Continue shows the game in progress and resumes it", async ({ page }) => {
    await page.goto("/play?level=easy&seed=0");
    await page.getByRole("gridcell", { name: "Row 1, column 2, empty" }).click();
    await page.keyboard.press("4");
    await page.getByRole("link", { name: "Home" }).click();
    const resume = page.getByRole("link", { name: /^Continue/ });
    await expect(resume).toContainText(/Easy · 00:0\d · 1 of 20 filled/);
    await resume.click();
    await expect(page).toHaveURL(/\/play\?p=10$/);
    await expect(page.getByRole("gridcell", { name: "Row 1, column 2, your 4" })).toBeVisible();
  });

  test("the language button switches the language, and it stays chosen", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "EN, English. Switch to Magyar" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "hu");
    await expect(page.getByRole("button", { name: "Új játék" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "Új játék" })).toBeVisible();
    await page.getByRole("button", { name: "HU, magyar. Váltás erre: English" }).click();
    await expect(page.getByRole("button", { name: "New game" })).toBeVisible();
  });

  test("a streak shows while it lasts", async ({ page }) => {
    const day = (offset: number): string => {
      const date = new Date();
      date.setDate(date.getDate() + offset);
      return date.toLocaleDateString("sv");
    };
    const scores = (last: string): string =>
      JSON.stringify({ schema: 1, levels: {}, recent: [], streak: { days: 3, last } });
    await page.goto("/");
    await page.evaluate(
      (value) => {
        localStorage.setItem("sixes.scores", value);
      },
      scores(day(-1)),
    );
    await page.reload();
    await expect(page.getByText("3 days in a row")).toBeVisible();
    await page.evaluate(
      (value) => {
        localStorage.setItem("sixes.scores", value);
      },
      scores(day(-2)),
    );
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("days in a row")).toHaveCount(0);
  });
});

test.describe("Paused, Solved and Best times", () => {
  // Easy, seed 0: the clues and the solution.
  const PUZZLE = "600005005040306500050003001036063250";
  const SOLUTION = "642315135642316524254163521436463251";

  const solve = async (page: Page, from = 0): Promise<void> => {
    const cells = page.getByRole("gridcell");
    for (let cell = from; cell < 36; cell++) {
      if (PUZZLE[cell] !== "0") continue;
      await cells.nth(cell).click();
      await page.keyboard.press(SOLUTION[cell] ?? "0");
    }
  };

  test("Pause hides the grid and stops the clock; Resume and Start over", async ({ page }) => {
    await page.goto("/play?level=easy&seed=0");
    await page.getByRole("gridcell", { name: "Row 1, column 2, empty" }).click();
    await page.keyboard.press("4");
    await expect(page.getByRole("timer")).toHaveText("00:01");
    await page.getByRole("button", { name: "Pause" }).click();
    await expect(page.getByRole("heading", { name: "Paused" })).toBeVisible();
    await expect(page.getByRole("grid")).toHaveCount(0);
    await expect(page.getByText("1 of 20")).toBeVisible();
    const stopped = await page.locator(".clock").textContent();
    await page.waitForTimeout(1500);
    await expect(page.locator(".clock")).toHaveText(stopped ?? "");
    // Keys do nothing while paused.
    await page.keyboard.press("5");

    await page.getByRole("button", { name: "Resume" }).click();
    await expect(page.getByRole("gridcell", { name: "Row 1, column 2, your 4" })).toBeVisible();

    await page.getByRole("button", { name: "Pause" }).click();
    await page.getByRole("button", { name: "Start over" }).click();
    await expect(page.getByRole("gridcell", { name: "Row 1, column 2, empty" })).toBeVisible();
    await expect(page.getByRole("timer")).toHaveText(/^00:0[01]$/);
  });

  test("Show solution fills the grid and ends the game without a score", async ({ page }) => {
    await page.goto("/play?level=easy&seed=0");
    await page.getByRole("gridcell", { name: "Row 1, column 2, empty" }).click();
    await page.keyboard.press("4");
    await page.getByRole("button", { name: "Pause" }).click();
    await page.getByRole("button", { name: "Show solution" }).click();
    await expect(page.getByRole("heading", { name: "Solution" })).toBeVisible();
    await expect(page.getByRole("gridcell", { name: "Row 1, column 3, your 2" })).toBeVisible();
    const stored = await page.evaluate(() => [
      localStorage.getItem("sixes.game"),
      localStorage.getItem("sixes.scores"),
    ]);
    expect(stored).toEqual([null, null]);
    await page.getByRole("button", { name: "New game" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("New game");
  });

  test("a solve shows Solved, which leads to the next puzzle and to Best times", async ({ page }) => {
    await page.goto("/scores");
    await expect(page.getByText("Nothing solved yet.")).toBeVisible();
    await page.goto("/play?level=easy&seed=0");
    await solve(page);
    await expect(page.getByRole("heading", { name: "Solved" })).toBeVisible();
    await expect(page.getByText("How you got there")).toBeVisible();
    await expect(page.getByText("No hints")).toBeVisible();

    await page.getByRole("button", { name: "Next Easy puzzle" }).click();
    await expect(page).toHaveURL(/\/play\?p=1[0-9a-z]+$/);
    await expect(page.getByRole("grid")).toBeVisible();
    expect(page.url()).not.toMatch(/p=10$/);

    await page.goto("/play?level=easy&seed=0");
    await solve(page);
    await page.getByRole("button", { name: "Best times" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Best times");
    await expect(page.getByText("2 solved · avg")).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: "Today" })).toHaveCount(2);
  });

  test("Best times resets after asking, and keeps the game in progress", async ({ page }) => {
    await page.goto("/play?level=easy&seed=0");
    await solve(page);
    await expect(page.getByRole("heading", { name: "Solved" })).toBeVisible();
    await page.goto("/play?level=hard&seed=1");
    await page
      .getByRole("gridcell", { name: /empty$/ })
      .first()
      .click();
    await page.keyboard.press("2");
    await page.goto("/scores");
    await expect(page.getByText("1 solved · avg")).toBeVisible();

    // Cancel keeps them; Esc too.
    const reset = page.getByRole("button", { name: "Reset best times" });
    await reset.click();
    const dialog = page.getByRole("dialog", { name: "Reset best times?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await expect(reset).toBeFocused();
    await reset.click();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByText("1 solved · avg")).toBeVisible();

    await reset.click();
    await dialog.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Nothing solved yet.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Try it" })).toHaveCount(5);
    await expect(reset).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await page.reload();
    await expect(page.getByText("Nothing solved yet.")).toBeVisible();
    // The game in progress is still there.
    await page.goto("/");
    await expect(page.getByRole("link", { name: /Continue/ })).toBeVisible();
  });

  test("Copy link copies the puzzle's address", async ({ page, context, baseURL }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/play?level=easy&seed=0");
    await page.getByRole("button", { name: "Pause" }).click();
    await page.getByRole("button", { name: "Copy link to this puzzle" }).click();
    await expect(page.getByRole("button", { name: "Link copied" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL ?? ""}/play?p=10`);
  });
});

// For search engines and link previews (T-0034): the page's description, canonical address, Open
// Graph tags and structured data, and robots.txt, sitemap.xml, llms.txt and the preview image,
// served as themselves and not as the app's page.
test("search engines and link previews find what they read", async ({ page, request }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("Content Security Policy")) violations.push(message.text());
  });
  await page.goto("/");
  const site = "https://sixes.gergodrazsdik.com";
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${site}/`);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", `${site}/og-image.png`);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /6×6 sudoku/);
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}") as {
    "@type": string;
  };
  expect(data["@type"]).toBe("WebApplication");
  expect(violations).toEqual([]);

  for (const [path, type, text] of [
    ["/robots.txt", "text/plain", "Sitemap: https://sixes.gergodrazsdik.com/sitemap.xml"],
    ["/sitemap.xml", "xml", "<loc>https://sixes.gergodrazsdik.com/</loc>"],
    ["/llms.txt", "text/plain", "# Sixes"],
  ] as const) {
    const response = await request.get(path);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain(type);
    expect(await response.text()).toContain(text);
  }
  // F-0014: the text files are UTF-8, and say so, or a browser shows "6Ã—6" for "6×6".
  expect((await request.get("/llms.txt")).headers()["content-type"]).toBe("text/plain; charset=utf-8");
  await page.goto("/llms.txt");
  await expect(page.locator("body")).toContainText("6×6 sudoku");
  const image = await request.get("/og-image.png");
  expect(image.headers()["content-type"]).toBe("image/png");
});

// Offline play (src/sw/, src/ui/offline.svelte.ts): after one visit the service worker has cached
// the app, which then loads, makes puzzles and plays with the network off.
test.describe("offline", () => {
  test("after one visit, the app loads and plays with the network off", async ({ page, context }) => {
    await page.goto("/");
    await expect(page.getByText("Ready offline")).toBeVisible();
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.getByRole("button", { name: "Settings" }).click();
    await expect(page.getByText("Ready to play offline")).toBeVisible();
    await expect(page.getByText(/Version \S+ · up to date/)).toBeVisible();

    await context.setOffline(true);
    // A new puzzle, made on the device, on a page loaded from the cache.
    await page.goto("/play?level=medium&seed=7");
    await expect(page.getByRole("grid")).toBeVisible();
    const empty = page.getByRole("gridcell", { name: /empty$/ }).first();
    await empty.click();
    await page.keyboard.press("n");
    await page.keyboard.press("1");
    await expect(page.getByRole("gridcell", { name: /notes 1$/ }).first()).toBeVisible();
    await page.reload();
    await expect(page.getByRole("grid")).toBeVisible();
    await page.goto("/scores");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Best times");
  });

  // T-0038: a release, played here by serving the worker with one more line, so the browser sees a
  // new version.
  test.describe("a new version", () => {
    let release = 0;

    test.beforeEach(async ({ page, context }) => {
      release = 0;
      await context.route("**/sw.js", async (route) => {
        const response = await route.fetch();
        const body = `${await response.text()}\n// release ${String(release)}\n`;
        // The body is sent as text: not with the original's encoding and length.
        const headers = Object.fromEntries(
          Object.entries(response.headers()).filter(([name]) => !/^(content-encoding|content-length|etag)$/.test(name)),
        );
        await route.fulfill({ status: 200, headers, body });
      });
      await page.goto("/");
      await expect(page.getByText("Ready offline")).toBeVisible();
      await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
    });

    /** Publish a release, and bring the app back to the foreground, which looks for it. */
    async function publish(page: Page): Promise<void> {
      release += 1;
      await page.evaluate(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
    }

    /** Mark this page, to tell it from a reloaded one. */
    const mark = (page: Page): Promise<void> =>
      page.evaluate(() => {
        Object.assign(window, { marked: true });
      });
    const marked = (page: Page): Promise<boolean> => page.evaluate(() => "marked" in window);

    test("Settings offers it, and Update now reloads into it", async ({ page }) => {
      await page.getByRole("button", { name: "Settings" }).click();
      await expect(page.getByText(/Version \S+ · up to date/)).toBeVisible();
      await expect(page.getByRole("button", { name: "Update now" })).toHaveCount(0);
      await mark(page);
      await publish(page);
      await expect(page.getByText(/Version \S+ · new version ready/)).toBeVisible();
      expect(await marked(page)).toBe(true);
      const reloaded = page.waitForEvent("load");
      await page.getByRole("button", { name: "Update now" }).click();
      await reloaded;
      await expect(page.getByText(/Version \S+ · up to date/)).toBeVisible();
      expect(await marked(page)).toBe(false);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Settings");
      await expect(page.getByRole("button", { name: "Update now" })).toHaveCount(0);
    });

    test("it waits through a game, and takes over on the way home", async ({ page }) => {
      await page.goto("/play?level=easy&seed=0");
      await expect(page.getByRole("grid")).toBeVisible();
      await page.getByRole("gridcell", { name: "Row 1, column 2, empty" }).click();
      await page.keyboard.press("4");
      await mark(page);
      await publish(page);
      await expect
        .poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting !== null))
        .toBe(true);
      // Coming back to the game doesn't reload it.
      await page.evaluate(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await expect(page.getByRole("gridcell", { name: "Row 1, column 2, your 4" })).toBeVisible();
      expect(await marked(page)).toBe(true);

      const reloaded = page.waitForEvent("load");
      await page.getByRole("link", { name: "Home" }).click();
      await reloaded;
      expect(await marked(page)).toBe(false);
      await expect(page.getByRole("link", { name: /^Continue/ })).toContainText("1 of 20 filled");
      await page.getByRole("button", { name: "Settings" }).click();
      await expect(page.getByText(/Version \S+ · up to date/)).toBeVisible();
    });

    test("on Home, it takes over when the app goes to the background", async ({ page }) => {
      await mark(page);
      await publish(page);
      await expect
        .poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting !== null))
        .toBe(true);
      expect(await marked(page)).toBe(true);
      const reloaded = page.waitForEvent("load");
      await page.evaluate(() => {
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await reloaded;
      expect(await marked(page)).toBe(false);
      await expect(page.getByRole("button", { name: "New game" })).toBeVisible();
    });
  });

  test("with the worker running, robots.txt and sitemap.xml open as themselves (F-0013)", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
    await page.goto("/robots.txt");
    await expect(page.locator("body")).toContainText("User-agent: *");
    await expect(page.locator("#app")).toHaveCount(0);
    await page.goto("/sitemap.xml");
    await expect(page.locator("#app")).toHaveCount(0);
    await page.goto("/scores");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Best times");
  });

  test("the manifest and its icons are served, and the page links them", async ({ page, request }) => {
    await page.goto("/");
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
    const response = await request.get("/manifest.webmanifest");
    expect(response.headers()["content-type"]).toContain("application/manifest+json");
    const manifest = (await response.json()) as {
      icons: { src: string; purpose: string }[];
      display: string;
      display_override: string[];
    };
    expect(manifest.display).toBe("fullscreen");
    expect(manifest.display_override).toEqual(["fullscreen", "standalone"]);
    expect(manifest.icons.map((icon) => icon.purpose)).toContain("maskable");
    for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
    expect((await request.get("/icons/apple-touch-icon.png")).ok()).toBe(true);
    expect((await request.get("/icons/favicon-32.png")).ok()).toBe(true);
  });
});

// The play screen's layouts (src/ui/play/layout.svelte.ts); the other tests run at the phone's.
test.describe("layouts", () => {
  const box = async (locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> => {
    const found = await locator.boundingBox();
    if (!found) throw new Error("not on screen");
    return found;
  };
  const fits = (page: Page): Promise<boolean> =>
    page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight);

  test.describe("the smallest phones", () => {
    test.use({ viewport: { width: 320, height: 640 } });

    test("the digit keys and the tools stay 44 px wide (F-0012)", async ({ page }) => {
      await page.goto("/play?level=easy&seed=0");
      await expect(page.getByRole("grid")).toBeVisible();
      for (const name of [/^Digit 1,/, /^Digit 6,/, /^Undo$/, /^Hint$/]) {
        const { width } = await box(page.getByRole("button", { name }));
        expect(width).toBeGreaterThanOrEqual(44);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    });
  });

  test.describe("sideways", () => {
    test.use({ viewport: { width: 844, height: 390 } });

    test("the board at the left, the keys and the tools 3×2 beside it, all on one screen", async ({ page }) => {
      await page.goto("/play?level=easy&seed=0");
      const board = await box(page.getByRole("grid"));
      const one = await box(page.getByRole("button", { name: /^Digit 1,/ }));
      const four = await box(page.getByRole("button", { name: /^Digit 4,/ }));
      const undo = await box(page.getByRole("button", { name: "Undo" }));
      expect(one.x).toBeGreaterThan(board.x + board.width);
      expect(four.x).toBe(one.x);
      expect(four.y).toBeGreaterThan(one.y);
      expect(undo.y).toBe(one.y);
      expect(undo.x).toBeGreaterThan(one.x);
      expect(await fits(page)).toBe(true);
    });
  });

  test.describe("on desktop", () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test("the top bar's links, the shortcuts, all on one screen", async ({ page, context, baseURL }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.goto("/play?level=easy&seed=0");
      await expect(page.getByRole("grid")).toBeVisible();
      expect(await fits(page)).toBe(true);
      await expect(page.getByRole("button", { name: "Undo" })).toHaveAttribute("aria-keyshortcuts", "Z");
      await expect(page.getByText("Drag or Ctrl-click selects several cells.")).toBeVisible();
      await expect(page.getByText(/^0 of \d+ filled$/)).toBeVisible();

      await page.getByRole("button", { name: "Copy link" }).click();
      await expect(page.getByRole("button", { name: "Link copied" })).toBeVisible();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL ?? ""}/play?p=10`);

      await page.getByRole("button", { name: "New game" }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("New game");
      await page.goBack();
      await expect(page.getByRole("grid")).toBeVisible();
      await page.getByRole("link", { name: "Best times" }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Best times");
      await page.goBack();
      await page.getByRole("link", { name: "Sixes" }).click();
      await expect(page).toHaveURL(`${baseURL ?? ""}/`);
    });
  });
});

test.describe("Settings and How to play", () => {
  test("Settings changes the language and the animations, and both stay", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Settings" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Settings");
    await expect(page.getByRole("radio", { name: "English" })).toHaveAttribute("aria-checked", "true");

    // The source code opens in a new tab, and says so to a screen reader.
    const source = page.getByRole("link", { name: "Source code (opens in a new tab)" });
    await expect(source).toHaveAttribute("target", "_blank");
    await expect(source).toHaveAttribute("rel", "noopener noreferrer");
    await expect(source).toHaveAttribute("href", "https://github.com/gergodrazsdik/sixes");
    const author = page.getByRole("link", { name: "Author (opens in a new tab)" });
    await expect(author).toHaveAttribute("target", "_blank");
    await expect(author).toHaveAttribute("href", "https://gergodrazsdik.com");

    const animations = page.getByRole("switch", { name: "Sparks and fireworks" });
    await expect(animations).toHaveAttribute("aria-checked", "true");
    await animations.click();
    await expect(animations).toHaveAttribute("aria-checked", "false");
    await expect(page.locator("html")).toHaveAttribute("data-animations", "off");

    await page.getByRole("radio", { name: "Magyar" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Beállítások");
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Beállítások");
    await expect(page.getByRole("switch", { name: "Szikrák és tűzijáték" })).toHaveAttribute("aria-checked", "false");
    await expect(page.locator("html")).toHaveAttribute("lang", "hu");

    await page.getByRole("button", { name: "Vissza" }).click();
    await expect(page.getByRole("button", { name: "Új játék" })).toBeVisible();
  });

  test("How to play leads to New game", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "How to play" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("How to play");
    await page.getByRole("button", { name: "Pick a level" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("New game");
    await page.goBack();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("How to play");
    await page.goBack();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sixes");
  });
});

test.describe("Share", () => {
  test("opens the share sheet with the game's address, from Home and Settings", async ({ page, baseURL }) => {
    await page.addInitScript(() => {
      const calls: ShareData[] = [];
      Object.assign(window, { shared: calls });
      Object.defineProperty(Navigator.prototype, "share", {
        value: (data: ShareData) => {
          calls.push(data);
          return Promise.resolve();
        },
      });
    });
    const shared = (): Promise<ShareData[]> =>
      page.evaluate(() => (window as unknown as { shared: ShareData[] }).shared);
    const game = {
      title: "Sixes",
      text: "A 6×6 sudoku with no guessing. Every puzzle has exactly one solution.",
      url: `${baseURL ?? ""}/`,
    };

    await page.goto("/");
    await page.getByRole("button", { name: "Share Sixes" }).click();
    await expect.poll(shared).toEqual([game]);

    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("button", { name: "Share", exact: true }).click();
    await expect.poll(shared).toEqual([game, game]);
    await expect(page.getByRole("button", { name: "Share", exact: true })).toBeVisible();
  });

  test("copies the address where the browser has no share sheet", async ({ page, context, baseURL }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "share", { value: undefined });
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Share Sixes" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Link copied" })).toBeAttached();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL ?? ""}/`);
    // The tag under the button goes after two seconds.
    await expect(page.locator(".tag")).toHaveCount(0, { timeout: 4000 });

    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("button", { name: "Share", exact: true }).click();
    await expect(page.getByRole("button", { name: "Link copied" })).toBeVisible();
  });
});
