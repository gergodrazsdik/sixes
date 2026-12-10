// SPDX-License-Identifier: GPL-3.0-or-later
// Screenshots for comparing the app with the mockups (AGENTS.md, "Testing"): every page at the
// three mockup viewports, and each mockup at its own viewport (handover/design/README.md).
// Output: artifacts/screens/. Run with `just screens`.
import { readFileSync, readdirSync, rmSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, type Page } from "@playwright/test";

const root = fileURLToPath(new URL("../..", import.meta.url));
const out = `${root}artifacts/screens`;

const viewports = [
  { name: "phone", width: 390, height: 844 },
  { name: "landscape", width: 844, height: 390 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

/** Tablets have no mockup (docs/design.md, "Screens"): a portrait one, and a small one sideways. */
const tablets = [
  { name: "tablet", width: 820, height: 1180 },
  { name: "tablet-landscape", width: 960, height: 600 },
] as const;

const pages = [
  { name: "home", path: "/" },
  { name: "components", path: "/components" },
  // Hard, seed 1: the board waits for the engine worker, and its opening sweep.
  { name: "play", path: "/play?level=hard&seed=1", ready: true },
] as const;

for (const page of pages) {
  for (const viewport of viewports) {
    test(`${page.name} at ${viewport.name}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });
      const tab = await context.newPage();
      await tab.goto(page.path);
      if (page.name === "home") await offlineReady(tab);
      if ("ready" in page) await boardReady(tab);
      await tab.evaluate(() => document.fonts.ready);
      await tab.screenshot({ path: `${out}/app-${page.name}-${viewport.name}.png`, fullPage: true });
      await context.close();
    });
  }
}

// Home as 01 and 02 draw it: a game in progress to continue, and (proposed, Q-0005) a streak. Then
// New game (03) with a best time on three levels, in English and Hungarian.
test("home and new game", async ({ browser }) => {
  for (const locale of ["en-GB", "hu-HU"]) {
    const context = await browser.newContext({ viewport: viewports[0], deviceScaleFactor: 2, locale });
    const tab = await context.newPage();
    const scores = {
      schema: 1,
      levels: {
        easy: { solved: 14, clean: 9, totalTime: 1372, best: { time: 72, hints: 0 } },
        medium: { solved: 12, clean: 8, totalTime: 2412, best: { time: 168, hints: 0 } },
        hard: { solved: 8, clean: 3, totalTime: 2776, best: { time: 312, hints: 1 } },
        expert: { solved: 3, clean: 1, totalTime: 2280, best: { time: 675, hints: 2 } },
      },
      recent: [],
      streak: { days: 3, last: new Date().toLocaleDateString("sv") },
    };
    await tab.addInitScript((value) => {
      if (!localStorage.getItem("sixes.scores")) localStorage.setItem("sixes.scores", value);
    }, JSON.stringify(scores));
    await tab.goto("/play?level=hard&seed=1");
    await boardReady(tab);
    for (const [row, col, digit] of [
      [0, 0, "5"],
      [2, 0, "2"],
    ] as const) {
      await tab.locator(".row").nth(row).locator(".cell").nth(col).click();
      await tab.keyboard.press(digit);
    }
    await tab.getByRole("link", { name: locale === "hu-HU" ? "Kezdőlap" : "Home" }).click();
    await tab.locator("h1").waitFor();
    await offlineReady(tab);
    await tab.evaluate(() => document.fonts.ready);
    const suffix = locale === "hu-HU" ? "-hu" : "";
    await tab.screenshot({ path: `${out}/app-home-continue${suffix}.png`, fullPage: true });
    await tab.getByRole("button", { name: locale === "hu-HU" ? "Új játék" : "New game" }).click();
    await tab.locator("h1").waitFor();
    await tab.screenshot({ path: `${out}/app-new-game${suffix}.png`, fullPage: true });
    await context.close();
  }
});

// The keyboard focus ring (design.md, "Control states"), on the link.
test("home with keyboard focus", async ({ browser }) => {
  const context = await browser.newContext({ viewport: viewports[0], deviceScaleFactor: 2 });
  const tab = await context.newPage();
  await tab.goto("/");
  await offlineReady(tab);
  await tab.evaluate(() => document.fonts.ready);
  await tab.keyboard.press("Tab");
  await tab.screenshot({ path: `${out}/app-home-phone-focus.png`, fullPage: true });
  await context.close();
});

// The play screen in use, as 04-play draws it: notes in a few cells, digits placed, a cell selected
// with its digit spotlit, Notes on and Undo enabled.
test("play in use", async ({ browser }) => {
  // 04 at the phone, 14 sideways and 16's layout on desktop, with the same digits and notes; and tablets.
  for (const viewport of [...viewports, ...tablets]) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });
    const tab = await context.newPage();
    await tab.goto("/play?level=hard&seed=1");
    await boardReady(tab);
    const cell = (row: number, col: number) => tab.locator(".row").nth(row).locator(".cell").nth(col);
    await tab.evaluate(() => document.fonts.ready);
    // Hard, seed 1's empty cells (tests/engine/recorded-seeds.json): notes into two, digits into two.
    await cell(0, 1).click();
    await tab.keyboard.press("n");
    for (const d of ["2", "5"]) await tab.keyboard.press(d);
    await cell(1, 1).click();
    for (const d of ["2", "3"]) await tab.keyboard.press(d);
    await tab.keyboard.press("n");
    await cell(0, 0).click();
    await tab.keyboard.press("5");
    await cell(2, 0).click();
    await tab.keyboard.press("2");
    await tab.keyboard.press("n");
    const suffix = viewport.name === "phone" ? "" : `-${viewport.name}`;
    await tab.screenshot({ path: `${out}/app-play-in-use${suffix}.png`, fullPage: true });
    await context.close();
  }
  // Hungarian, for the longer labels (Törlés, Jelöl)
  const hu = await browser.newContext({ viewport: viewports[0], deviceScaleFactor: 2, locale: "hu-HU" });
  const huTab = await hu.newPage();
  await huTab.goto("/play?level=hard&seed=1");
  await boardReady(huTab);
  await huTab.keyboard.press("n");
  await huTab.evaluate(() => document.fonts.ready);
  await huTab.screenshot({ path: `${out}/app-play-hu.png`, fullPage: true });
  await hu.close();
});

// The generating state (design.md, "Generating a puzzle"): a stand-in worker that only counts its
// tries up to 37, so the board's place is held for the shot and a five-second video of the motion.
test("play while the puzzle is made", async ({ browser }) => {
  test.setTimeout(30_000);
  const context = await browser.newContext({
    viewport: viewports[0],
    deviceScaleFactor: 2,
    recordVideo: { dir: `${out}/video`, size: viewports[0] },
  });
  await context.addInitScript(() => {
    class SlowWorker extends EventTarget {
      postMessage(request: { id: number }): void {
        let attempts = 0;
        const timer = setInterval(() => {
          attempts += 1;
          if (attempts >= 37) clearInterval(timer);
          this.dispatchEvent(new MessageEvent("message", { data: { id: request.id, kind: "progress", attempts } }));
        }, 90);
      }
      terminate(): void {
        /* nothing runs */
      }
    }
    Object.defineProperty(window, "Worker", { value: SlowWorker });
  });
  const tab = await context.newPage();
  await tab.goto("/play?level=master&seed=1");
  await tab.evaluate(() => document.fonts.ready);
  await tab.waitForTimeout(5_000);
  await tab.getByRole("status").getByText("37").waitFor();
  await tab.screenshot({ path: `${out}/app-play-generating.png`, fullPage: true });
  const video = tab.video();
  await context.close();
  await video?.saveAs(`${out}/app-play-generating.webm`);
  rmSync(`${out}/video`, { recursive: true, force: true });
});

// Several cells and colours (05-play-cells-selected-color-popup), in both languages, and the
// proposed long-press cue halfway through (design.md, "Not drawn yet").
test("play with several cells", async ({ browser }) => {
  // 05 in English and Hungarian, and 15 sideways.
  for (const [locale, viewport] of [
    ["en-GB", viewports[0]],
    ["hu-HU", viewports[0]],
    ["en-GB", viewports[1]],
  ] as const) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 2, locale });
    const tab = await context.newPage();
    await tab.goto("/play?level=hard&seed=1");
    await boardReady(tab);
    const cells = tab.locator("[role=gridcell]");
    const swatches = tab.locator(".swatch");
    // Colour a few cells as 05 does, then select three and leave the popup open.
    await tab
      .getByRole("button", { name: "Color" })
      .or(tab.getByRole("button", { name: "Szín" }))
      .click();
    for (const [at, swatch] of [
      [0, 3],
      [6, 3],
      [5, 4],
      [9, 0],
      [21, 4],
    ] as const) {
      await cells.nth(at).click();
      await swatches.nth(swatch).click();
    }
    await cells.nth(8).click();
    await cells.nth(14).click({ modifiers: ["Control"] });
    await cells.nth(20).click({ modifiers: ["Control"] });
    await tab.evaluate(() => document.fonts.ready);
    const suffix = (locale === "hu-HU" ? "-hu" : "") + (viewport.name === "phone" ? "" : `-${viewport.name}`);
    await tab.screenshot({ path: `${out}/app-play-colors${suffix}.png`, fullPage: true });
    // Closed, with a note in each.
    await tab.keyboard.press("Escape");
    await tab.keyboard.press("2");
    await tab.screenshot({ path: `${out}/app-play-several${suffix}.png`, fullPage: true });
    await context.close();
  }

  const context = await browser.newContext({ viewport: viewports[0], deviceScaleFactor: 2, hasTouch: true });
  const tab = await context.newPage();
  await tab.goto("/play?level=hard&seed=1");
  await boardReady(tab);
  const box = await tab.locator("[role=gridcell]").nth(14).boundingBox();
  if (!box) throw new Error("no cell");
  const cdp = await context.newCDPSession(tab);
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
  await tab.waitForTimeout(220);
  await tab.screenshot({ path: `${out}/app-play-long-press.png`, clip: { x: 0, y: 200, width: 390, height: 400 } });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await context.close();
});

// Hint (06-play-hint, on Master seed 1 without the mockup's notes), Check with a wrong digit, and
// Solved (proposed until the Solved screen, T-0023), in English and the hint in Hungarian.
test("play with a hint, a check and a solve", async ({ browser }) => {
  // 06 in English and Hungarian, sideways (not drawn), and 16 on desktop.
  for (const [locale, viewport] of [
    ["en-GB", viewports[0]],
    ["hu-HU", viewports[0]],
    ["en-GB", viewports[1]],
    ["en-GB", viewports[2]],
  ] as const) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 2, locale });
    const tab = await context.newPage();
    await tab.goto("/play?level=master&seed=1");
    await boardReady(tab);
    await tab.keyboard.press("h");
    await tab.locator("section[role=status]").waitFor();
    await tab.evaluate(() => document.fonts.ready);
    const suffix = (locale === "hu-HU" ? "-hu" : "") + (viewport.name === "phone" ? "" : `-${viewport.name}`);
    await tab.screenshot({ path: `${out}/app-play-hint${suffix}.png`, fullPage: true });
    await context.close();
  }

  const context = await browser.newContext({ viewport: viewports[0], deviceScaleFactor: 2 });
  const tab = await context.newPage();
  await tab.goto("/play?level=easy&seed=0");
  await boardReady(tab);
  const cells = tab.locator("[role=gridcell]");
  // Two digits, one wrong (row 1: 6 4 2 3 1 5), and one that repeats the clue 6.
  for (const [cell, digit] of [
    [1, "4"],
    [2, "3"],
    [3, "6"],
  ] as const) {
    await cells.nth(cell).click();
    await tab.keyboard.press(digit);
  }
  await tab.keyboard.press("c");
  await tab.evaluate(() => document.fonts.ready);
  // A frame of the flash (held at its first peak), then the cells once it has stopped.
  await tab.evaluate(() => {
    for (const flash of document.getAnimations()) {
      if (flash instanceof CSSAnimation && flash.animationName === "flash") {
        flash.pause();
        flash.currentTime = 50;
      }
    }
  });
  await tab.screenshot({ path: `${out}/app-play-check-flash.png`, fullPage: true });
  await tab.evaluate(() => {
    for (const flash of document.getAnimations()) flash.finish();
  });
  await tab.screenshot({ path: `${out}/app-play-check.png`, fullPage: true });

  // Solve it.
  const solution = "642315135642316524254163521436463251";
  const puzzle = "600005005040306500050003001036063250";
  for (let cell = 0; cell < 36; cell++) {
    if (puzzle[cell] !== "0") continue;
    await cells.nth(cell).click();
    await tab.keyboard.press("Delete");
    await tab.keyboard.press(solution[cell] ?? "0");
  }
  await tab.locator("section[role=status]").waitFor();
  await tab.screenshot({ path: `${out}/app-play-solved.png`, fullPage: true });
  await context.close();
});

// The effects in motion (07 and 08 are single frames of them): a row and its box finished, then a
// 3 in the empty bottom right corner. A frame of each, and a video of both.
test("play effects", async ({ browser }) => {
  test.setTimeout(30_000);
  const context = await browser.newContext({
    viewport: viewports[0],
    deviceScaleFactor: 2,
    recordVideo: { dir: `${out}/video`, size: viewports[0] },
  });
  const tab = await context.newPage();
  await tab.goto("/play?level=easy&seed=0");
  await boardReady(tab);
  await tab.evaluate(() => document.fonts.ready);
  const cells = tab.locator("[role=gridcell]");
  const place = async (cell: number, digit: string): Promise<void> => {
    await cells.nth(cell).click();
    await tab.keyboard.press(digit);
  };
  // Row 1 (6 4 2 3 1 5) and the top right box (315 642): fill all but cell 4, then place it.
  for (const [cell, digit] of [
    [1, "4"],
    [2, "2"],
    [3, "3"],
    [9, "6"],
    [11, "2"],
  ] as const)
    await place(cell, digit);
  await tab.waitForTimeout(600);
  await place(4, "1");
  await tab.waitForTimeout(300);
  await tab.screenshot({ path: `${out}/app-play-effects-row.png` });
  await tab.waitForTimeout(1500);
  await place(35, "3");
  await tab.waitForTimeout(620);
  await tab.screenshot({ path: `${out}/app-play-effects-firework.png` });
  await tab.waitForTimeout(1500);
  const video = tab.video();
  await context.close();
  await video?.saveAs(`${out}/app-play-effects.webm`);
  rmSync(`${out}/video`, { recursive: true, force: true });
});

// A row and a column that read 1 to 6 in order (proposed with T-0029): frames of their digits
// lighting up one after another, and a video.
test("play effects: in order", async ({ browser }) => {
  test.setTimeout(30_000);
  const context = await browser.newContext({
    viewport: viewports[0],
    deviceScaleFactor: 2,
    recordVideo: { dir: `${out}/video`, size: viewports[0] },
  });
  const tab = await context.newPage();
  const cells = tab.locator("[role=gridcell]");
  const place = async (cell: number, digit: string): Promise<void> => {
    await cells.nth(cell).click();
    await tab.keyboard.press(digit);
  };
  // Easy 273: row 2 is 1 2 3 4 5 6, with 2, 4 and 6 empty. Easy 171: column 2, with 4 and 5 empty.
  for (const [seed, steps, name] of [
    [
      273,
      [
        [7, "2"],
        [9, "4"],
        [11, "6"],
      ],
      "row",
    ],
    [
      171,
      [
        [19, "4"],
        [25, "5"],
      ],
      "column",
    ],
  ] as const) {
    await tab.goto(`/play?level=easy&seed=${String(seed)}`);
    await boardReady(tab);
    await tab.evaluate(() => document.fonts.ready);
    for (const [cell, digit] of steps) await place(cell, digit);
    await tab.waitForTimeout(330);
    await tab.screenshot({ path: `${out}/app-play-effects-in-order-${name}.png` });
    await tab.waitForTimeout(1500);
  }
  const video = tab.video();
  await context.close();
  await video?.saveAs(`${out}/app-play-effects-in-order.webm`);
  rmSync(`${out}/video`, { recursive: true, force: true });
});

// The board finishing the generating board's sweep (proposed with T-0030): the real worker's
// puzzle is held until 1.0 s into a sweep, and the shot is 0.4 s after it arrives.
test("play: the sweep goes on over the board", async ({ browser }) => {
  const context = await browser.newContext({ viewport: viewports[0], deviceScaleFactor: 2 });
  await context.addInitScript(() => {
    const Real = window.Worker;
    class Held extends Real {
      override addEventListener(type: string, listener: EventListenerOrEventListenerObject): void {
        super.addEventListener(type, (event) => {
          const call = (): void => {
            if (typeof listener === "function") listener(event);
            else listener.handleEvent(event);
          };
          const data: unknown = event instanceof MessageEvent ? event.data : null;
          const isPuzzle = typeof data === "object" && data !== null && "kind" in data && data.kind === "puzzle";
          const scan = document.querySelector(".making .scan")?.getAnimations()[0]?.currentTime;
          if (!isPuzzle || typeof scan !== "number") {
            call();
            return;
          }
          // The next time the sweep is 1.0 s in, at least one sweep from now.
          setTimeout(call, 2200 + ((1000 - (scan % 2200) + 2200) % 2200));
        });
      }
    }
    Object.defineProperty(window, "Worker", { value: Held });
  });
  const tab = await context.newPage();
  await tab.goto("/play?level=easy&seed=0");
  await tab.locator("[role=grid]").waitFor({ timeout: 10_000 });
  await tab.waitForTimeout(400);
  await tab.screenshot({ path: `${out}/app-play-sweep.png` });
  await context.close();
});

// Proposed (T-0027): Settings where the app can't be cached (a browser without service workers):
// the card without its check; Home has no tag.
test("offline unavailable", async ({ browser }) => {
  const context = await browser.newContext({ viewport: viewports[0], deviceScaleFactor: 2 });
  await context.addInitScript(() => {
    // A browser without service workers.
    Reflect.deleteProperty(Navigator.prototype, "serviceWorker");
  });
  const tab = await context.newPage();
  await tab.goto("/");
  await tab.getByRole("button", { name: "Settings" }).click();
  await tab.getByText("Offline play isn't available here").waitFor();
  await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({ path: `${out}/app-settings-offline-unavailable.png`, fullPage: true });
  await context.close();
});

// The component sheet in Hungarian, where labels run longest (02-home-hu wraps one).
test("components in Hungarian at phone", async ({ browser }) => {
  const context = await browser.newContext({ viewport: viewports[0], deviceScaleFactor: 2, locale: "hu-HU" });
  const tab = await context.newPage();
  await tab.goto("/components");
  await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({ path: `${out}/app-components-phone-hu.png`, fullPage: true });
  await context.close();
});

// The control states (design.md, "Control states") on the first secondary button: hover, pressed, focus.
test("components: hover, pressed and focus", async ({ browser }) => {
  const context = await browser.newContext({ viewport: viewports[0], deviceScaleFactor: 2 });
  const tab = await context.newPage();
  await tab.goto("/components");
  await tab.evaluate(() => document.fonts.ready);
  const button = tab.locator("main button:not([disabled])").filter({ hasText: /\w/ }).nth(1);
  const shoot = (state: string) =>
    tab.screenshot({ path: `${out}/app-components-${state}.png`, clip: { x: 0, y: 470, width: 390, height: 260 } });
  await button.hover();
  await shoot("hover");
  await tab.mouse.down();
  await shoot("pressed");
  await tab.mouse.up();
  await tab.mouse.move(0, 0);
  // Keyboard focus, as a player would reach it: the ring shows for :focus-visible only.
  await tab.reload();
  await tab.evaluate(() => document.fonts.ready);
  for (let i = 0; i < 20 && !(await button.evaluate((el) => el === document.activeElement)); i++) {
    await tab.keyboard.press("Tab");
  }
  await shoot("focus");
  await context.close();
});

// The mockups load Chakra Petch from Google Fonts. Serve it from the self-hosted files instead,
// so the screenshots show the real font without a request to another origin.
/** The service worker has cached the app, so Home and Settings show it (offline.svelte.ts). */
async function offlineReady(tab: Page): Promise<void> {
  await tab.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
}

/** The board is there and its opening sweep (Scan.svelte) is over. */
async function boardReady(tab: Page): Promise<void> {
  await tab.locator("[role=grid]").waitFor();
  await tab.locator(".stage .scan").waitFor({ state: "detached" });
}

async function serveFontLocally(tab: Page): Promise<void> {
  const files = `${root}node_modules/@fontsource/chakra-petch/files`;
  // Latin Extended first: of two faces without a unicode-range, the one declared last is tried first.
  const faces = [500, 600, 700]
    .flatMap((weight) =>
      ["latin-ext", "latin"].map((subset) => {
        const data = readFileSync(`${files}/chakra-petch-${subset}-${weight}-normal.woff2`).toString("base64");
        return `@font-face{font-family:"Chakra Petch";font-weight:${weight};src:url(data:font/woff2;base64,${data}) format("woff2")}`;
      }),
    )
    .join("\n");
  await tab.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) =>
    route.request().url().includes("googleapis")
      ? route.fulfill({ contentType: "text/css", body: faces })
      : route.abort(),
  );
}

function mockupViewport(file: string): { width: number; height: number } {
  if (file.startsWith("16-")) return { width: 1280, height: 800 };
  if (file.startsWith("14-") || file.startsWith("15-")) return { width: 844, height: 390 };
  return { width: 390, height: 844 };
}

const design = `${root}handover/design`;
let mockups: string[] = [];
try {
  mockups = readdirSync(design).filter((file) => file.endsWith(".html"));
} catch {
  // handover/ is removed in T-0028; then there are no mockups to shoot.
}

for (const file of mockups) {
  test(`mockup ${file}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: mockupViewport(file), deviceScaleFactor: 2 });
    const tab = await context.newPage();
    await serveFontLocally(tab);
    await tab.goto(pathToFileURL(`${design}/${file}`).href);
    await tab.evaluate(() => document.fonts.ready);
    await tab.screenshot({ path: `${out}/mockup-${file.replace(/\.html$/, "")}.png`, fullPage: true });
    await context.close();
  });
}

// Proposed: a share link from another generator version.
test("play from an older link", async ({ browser }) => {
  const context = await browser.newContext({ viewport: viewports[0], deviceScaleFactor: 2 });
  const tab = await context.newPage();
  await tab.goto("/play?level=hard&seed=5&g=999");
  await tab.getByRole("heading", { level: 2 }).waitFor();
  await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({ path: `${out}/app-play-stale-link.png`, fullPage: true });
  await context.close();
});

// Paused (09), Solved (10) after a hint and a new best, Best times (11) with results and (proposed)
// with none, Settings (12) with the switch on and (proposed) off, How to play (13), and (proposed)
// the board after Show solution. Solved, Best times and Settings in Hungarian too.
test("the other screens", async ({ browser }) => {
  // Easy, seed 0.
  const puzzle = "600005005040306500050003001036063250";
  const solution = "642315135642316524254163521436463251";
  const scores = {
    schema: 1,
    levels: {
      easy: { solved: 14, clean: 9, totalTime: 1372, best: { time: 340, hints: 0 } },
      medium: { solved: 12, clean: 8, totalTime: 2412, best: { time: 168, hints: 0 } },
      hard: { solved: 8, clean: 3, totalTime: 2776, best: { time: 312, hints: 1 } },
      expert: { solved: 3, clean: 1, totalTime: 2280, best: { time: 675, hints: 2 } },
    },
    recent: [
      { level: "medium", seed: 4, time: 185, hints: 0, day: "2026-12-08", best: false },
      { level: "hard", seed: 9, time: 340, hints: 0, day: "2026-12-01", best: false },
    ],
    streak: { days: 1, last: "2026-12-08" },
  };
  for (const locale of ["en-GB", "hu-HU"]) {
    const hu = locale === "hu-HU";
    const suffix = hu ? "-hu" : "";
    const context = await browser.newContext({ viewport: viewports[0], deviceScaleFactor: 2, locale });
    const tab = await context.newPage();
    const shoot = async (name: string): Promise<void> => {
      await tab.evaluate(() => document.fonts.ready);
      await tab.screenshot({ path: `${out}/app-${name}${suffix}.png`, fullPage: true });
    };

    if (!hu) {
      await tab.goto("/scores");
      await tab.locator("h1").waitFor();
      await shoot("best-times-empty");
    }
    await tab.goto("/");
    await tab.evaluate((value) => {
      localStorage.setItem("sixes.scores", value);
    }, JSON.stringify(scores));

    await tab.goto("/play?level=easy&seed=0");
    const cells = tab.getByRole("gridcell");
    await cells.nth(1).click();
    await tab.keyboard.press("4");
    if (!hu) {
      await tab.locator("button[aria-label=Pause]").click();
      await tab.locator("h1").waitFor();
      await shoot("paused");
      await tab.getByRole("button").first().waitFor();
      await tab.locator("main .actions button").first().click();
    }
    // A hint, then the rest.
    await tab.keyboard.press("h");
    await tab.locator("section[role=status]").waitFor();
    for (let cell = 2; cell < 36; cell++) {
      if (puzzle[cell] !== "0") continue;
      await cells.nth(cell).click();
      await tab.keyboard.press(solution[cell] ?? "0");
    }
    await tab.locator("main .tiles").waitFor();
    await shoot("solved");

    await tab.goto("/scores");
    await tab.locator("h1").waitFor();
    await shoot("best-times");
    // Proposed (T-0033): the reset, asking first.
    await tab.locator("button.reset").click();
    await tab.locator("dialog[open]").waitFor();
    await shoot("best-times-reset");
    await tab.keyboard.press("Escape");

    await tab.goto("/");
    await offlineReady(tab);
    await tab.locator("button[aria-label]").nth(1).click();
    await tab.locator("[role=switch]").waitFor();
    await shoot("settings");
    if (!hu) {
      await tab.locator("[role=switch]").click();
      await tab.mouse.move(0, 0);
      await shoot("settings-off");
      await tab.goBack();
      await tab.getByRole("button", { name: "How to play" }).click();
      await tab.locator("h1").waitFor();
      await shoot("how-to-play");

      await tab.goto("/play?level=hard&seed=1");
      await tab.locator("button[aria-label=Pause]").click();
      await tab.locator("main .actions button").nth(3).click();
      await tab.locator("section.revealed").waitFor();
      await shoot("play-revealed");
    }
    await context.close();
  }
});
