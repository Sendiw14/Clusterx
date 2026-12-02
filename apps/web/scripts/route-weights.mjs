// Per-route weights for the M9 budgets (brief section 8): compressed HTML, CSS per route (gzip -9), font transfer and
// every raster image as delivered (bytes, and whether width and height are set). Public routes, loaded in Chromium.
// Usage: node scripts/route-weights.mjs [baseURL] [outfile.json]. Run against `node server.ts` after `pnpm build`.
import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const BASE = process.argv[2] ?? "http://localhost:3300";
const ROUTES = ["/", "/architecture", "/docs", "/docs/quickstart", "/docs/concepts", "/docs/api", "/docs/workers", "/docs/reliability", "/docs/deployment", "/docs/security", "/changelog", "/login", "/demo"];
const gz = (b) => gzipSync(b, { level: 9 }).length;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const out = [];
for (const route of ROUTES) {
  const bodies = new Map();
  const onResponse = async (r) => { try { bodies.set(r.url(), { type: r.request().resourceType(), body: await r.body() }); } catch { /* redirects have no body */ } };
  page.on("response", onResponse);
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  // Scroll through once so lazy images load, then measure.
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } });
  await page.waitForLoadState("networkidle");
  page.off("response", onResponse);
  const html = bodies.get(BASE + route) ?? [...bodies.values()].find((b) => b.type === "document");
  const css = [...bodies.values()].filter((b) => b.type === "stylesheet");
  const fonts = [...bodies.entries()].filter(([u]) => /\.woff2$/.test(u));
  const images = await page.evaluate(() => [...document.images].map((i) => ({ src: i.currentSrc || i.src, w: i.getAttribute("width"), h: i.getAttribute("height") })));
  const imgs = images.filter((i) => !/\.svg($|\?)/.test(i.src) && !i.src.startsWith("data:")).map((i) => ({ src: i.src.replace(BASE, ""), bytes: bodies.get(i.src)?.body.length ?? null, dims: !!(i.w && i.h) }));
  out.push({
    route,
    htmlGzip: html ? gz(html.body) : null,
    cssGzip: css.reduce((s, c) => s + gz(c.body), 0),
    fontBytes: fonts.reduce((s, [, f]) => s + f.body.length, 0),
    fonts: fonts.map(([u]) => u.split("/").pop()),
    images: imgs,
  });
}
await browser.close();
const text = JSON.stringify(out, null, 2) + "\n";
if (process.argv[3]) writeFileSync(process.argv[3], text); else process.stdout.write(text);
