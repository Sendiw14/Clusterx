#!/usr/bin/env node
// Asset A-04: renders src/app/icon.svg (the mark) to src/app/apple-icon.png (180 px, opaque white, mark inset) and
// to 16/32/48 px PNGs that scripts/app-icons.py packs into src/app/favicon.ico. Uses the installed Playwright Chromium.
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = join(dirname(fileURLToPath(import.meta.url)), "../src/app");
const OUT = process.argv[2] ?? APP;
const svg = readFileSync(join(APP, "icon.svg"), "utf8").replace(/<style>[\s\S]*?<\/style>/, "").replace('class="b"', 'stroke="#0E1113"');
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
const shot = async (size, inset, file) => {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:#FFFFFF;display:grid;place-items:center;width:${size}px;height:${size}px">${svg.replace('width="24" height="24"', `width="${size - 2 * inset}" height="${size - 2 * inset}"`)}</body></html>`);
  await page.screenshot({ path: join(OUT, file), omitBackground: false });
};
await shot(180, 28, "apple-icon.png");
for (const s of [16, 32, 48]) await shot(s, s === 16 ? 0 : 2, `fav-${s}.png`);
await browser.close();
console.log("rendered apple-icon.png and fav-16/32/48.png");
