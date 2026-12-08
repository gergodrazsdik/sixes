// SPDX-License-Identifier: GPL-3.0-or-later
// Screenshots for comparing the app with the mockups (AGENTS.md, "Testing"): every page at the
// three mockup viewports, and each mockup at its own viewport (handover/design/README.md).
// Output: artifacts/screens/. Run with `just screens`.
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, type Page } from "@playwright/test";

const root = fileURLToPath(new URL("../..", import.meta.url));
const out = `${root}artifacts/screens`;

const viewports = [
  { name: "phone", width: 390, height: 844 },
  { name: "landscape", width: 844, height: 390 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

const pages = [{ name: "home", path: "/" }] as const;

for (const page of pages) {
  for (const viewport of viewports) {
    test(`${page.name} at ${viewport.name}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });
      const tab = await context.newPage();
      await tab.goto(page.path);
      await tab.evaluate(() => document.fonts.ready);
      await tab.screenshot({ path: `${out}/app-${page.name}-${viewport.name}.png`, fullPage: true });
      await context.close();
    });
  }
}

// The proposed keyboard focus ring (design.md, "Not drawn yet"; tracker Q-0004), on the link.
test("home with keyboard focus", async ({ browser }) => {
  const context = await browser.newContext({ viewport: viewports[0], deviceScaleFactor: 2 });
  const tab = await context.newPage();
  await tab.goto("/");
  await tab.evaluate(() => document.fonts.ready);
  await tab.keyboard.press("Tab");
  await tab.screenshot({ path: `${out}/app-home-phone-focus.png`, fullPage: true });
  await context.close();
});

// The mockups load Chakra Petch from Google Fonts. Serve it from the self-hosted files instead,
// so the screenshots show the real font without a request to another origin.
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
