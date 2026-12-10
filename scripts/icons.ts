// SPDX-License-Identifier: GPL-3.0-or-later
// Draws the app icons into public/icons/ (`just icons`; tracker Q-0011): a magenta neon 6 on the
// ground, in a cyan-lined tile like Home's digit tiles; and the link preview, public/og-image.png
// (T-0034): Home's six tiles, the SIXES sign and the tagline. Chromium (Playwright's) renders them
// with the self-hosted Chakra Petch, so they match the game. Run it again after changing the
// drawing, and commit the images.
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const fontFile = (weight: number): string =>
  readFileSync(
    new URL(
      `../node_modules/@fontsource/chakra-petch/files/chakra-petch-latin-${String(weight)}-normal.woff2`,
      import.meta.url,
    ),
  ).toString("base64");
const font = fontFile(700);
const fontFaces = `
  @font-face { font-family: "Chakra Petch"; font-weight: 700; src: url(data:font/woff2;base64,${font}) format("woff2"); }
  @font-face { font-family: "Chakra Petch"; font-weight: 500; src: url(data:font/woff2;base64,${fontFile(500)}) format("woff2"); }`;

interface Icon {
  readonly file: string;
  readonly size: number;
  /** The tile's inset from the edge, as a share of the size. A maskable icon keeps it in the safe circle. */
  readonly inset: number;
}

const icons: readonly Icon[] = [
  { file: "favicon-32.png", size: 32, inset: 0.03 },
  { file: "apple-touch-icon.png", size: 180, inset: 0.12 },
  { file: "icon-192.png", size: 192, inset: 0.1 },
  { file: "icon-512.png", size: 512, inset: 0.1 },
  { file: "icon-maskable-512.png", size: 512, inset: 0.22 },
];

function page({ size, inset }: Icon): string {
  const edge = Math.round(size * inset);
  const line = Math.max(2, Math.round(size * 0.03));
  const glow = Math.max(1, Math.round(size * 0.035));
  const tile = size - 2 * edge;
  return `<!doctype html><html><head><style>
    ${fontFaces}
    html, body { margin: 0; background: #0a0f14; }
    .icon { position: relative; width: ${String(size)}px; height: ${String(size)}px; background: #0a0f14; }
    .tile {
      position: absolute; inset: ${String(edge)}px; display: grid; place-items: center;
      box-sizing: border-box; border: ${String(line)}px solid #38e1ff;
      box-shadow: 0 0 ${String(glow * 2)}px rgba(56, 225, 255, 0.45), inset 0 0 ${String(glow * 2)}px rgba(56, 225, 255, 0.35);
      color: #ff3d9a; font: 700 ${String(Math.round(tile * 0.74))}px/1 "Chakra Petch";
      text-shadow: 0 0 ${String(glow * 2)}px rgba(255, 61, 154, 0.9), 0 0 ${String(glow)}px #ff3d9a;
    }
  </style></head><body><div class="icon"><div class="tile">6</div></div></body></html>`;
}

/** The link preview (Open Graph, 1200×630): Home's tiles, sign and tagline, on the ground. */
const card = `<!doctype html><html><head><style>
  ${fontFaces}
  html, body { margin: 0; }
  .card {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 34px;
    width: 1200px; height: 630px; background: #0a0f14; color: #e6f4ff; font-family: "Chakra Petch";
    background-image: repeating-linear-gradient(102deg, rgba(120, 200, 255, 0.055) 0, rgba(120, 200, 255, 0.055) 1px, transparent 1px, transparent 13px);
  }
  .tiles { display: grid; grid-template-columns: repeat(3, 96px); gap: 18px; }
  .tile {
    display: grid; place-items: center; height: 96px; box-sizing: border-box; border: 4px solid currentColor;
    background: rgba(10, 15, 20, 0.82); font-size: 60px; font-weight: 700; line-height: 1;
    text-shadow: 0 0 16px currentColor; box-shadow: 0 0 22px color-mix(in srgb, currentColor 45%, transparent), inset 0 0 14px color-mix(in srgb, currentColor 40%, transparent);
  }
  .cyan { color: #38e1ff; } .magenta { color: #ff3d9a; } .amber { color: #ffb23e; }
  h1 {
    margin: 0; padding-left: 0.16em; color: #ff3d9a; font-size: 112px; font-weight: 700; line-height: 1; letter-spacing: 0.16em;
    text-shadow: 0 0 22px rgba(255, 61, 154, 0.85), 0 0 60px rgba(255, 61, 154, 0.45);
  }
  p { margin: 0; font-size: 36px; font-weight: 500; }
</style></head><body><div class="card">
  <div class="tiles">
    <span class="tile cyan">1</span><span class="tile magenta">2</span><span class="tile amber">3</span>
    <span class="tile amber">4</span><span class="tile cyan">5</span><span class="tile magenta">6</span>
  </div>
  <h1>SIXES</h1>
  <p>6×6 sudoku. No guessing, ever.</p>
</div></body></html>`;

const browser = await chromium.launch();
const tab = await browser.newPage();
for (const icon of icons) {
  await tab.setViewportSize({ width: icon.size, height: icon.size });
  await tab.setContent(page(icon));
  await tab.evaluate(() => document.fonts.ready);
  await tab.locator(".icon").screenshot({ path: `public/icons/${icon.file}` });
}
await tab.setViewportSize({ width: 1200, height: 630 });
await tab.setContent(card);
await tab.evaluate(() => document.fonts.ready);
await tab.locator(".card").screenshot({ path: "public/og-image.png" });
await browser.close();
