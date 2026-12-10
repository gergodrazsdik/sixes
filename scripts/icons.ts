// SPDX-License-Identifier: GPL-3.0-or-later
// Draws the app icons into public/icons/ (`just icons`; tracker Q-0011): a magenta neon 6 on the
// ground, in a cyan-lined tile like Home's digit tiles. Chromium (Playwright's) renders them with the
// self-hosted Chakra Petch, so they match the game. Run it again after changing the drawing, and
// commit the images.
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const font = readFileSync(
  new URL("../node_modules/@fontsource/chakra-petch/files/chakra-petch-latin-700-normal.woff2", import.meta.url),
).toString("base64");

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
    @font-face { font-family: "Chakra Petch"; font-weight: 700; src: url(data:font/woff2;base64,${font}) format("woff2"); }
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

const browser = await chromium.launch();
const tab = await browser.newPage();
for (const icon of icons) {
  await tab.setViewportSize({ width: icon.size, height: icon.size });
  await tab.setContent(page(icon));
  await tab.evaluate(() => document.fonts.ready);
  await tab.locator(".icon").screenshot({ path: `public/icons/${icon.file}` });
}
await browser.close();
