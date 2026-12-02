// Asset A-05: one 1200 x 630 PNG per public route: the page title set large beside a still crop of its plate.
// Rendered from the production build (run `node server.ts` first; default http://localhost:3300). Output:
// public/share/<name>.png, each 200 KB or less (the script fails otherwise). Usage: node scripts/share-images.mjs [baseURL]
import { chromium } from "@playwright/test";
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = process.argv[2] ?? "http://localhost:3300";
const OUT = join(dirname(fileURLToPath(import.meta.url)), "../public/share");
const ROUTES = [
  { name: "home", path: "/", plate: "#s1 .hm-stage-l .stage-plot", title: "Jobs that outlive their workers.", crop: { x: 0.69, y: 0.22, w: 0.31, h: 0.78 } },
  { name: "architecture", path: "/architecture", plate: "#arch-xs .xs-grid", crop: { x: 0, y: 0, w: 1, h: 0.55 } },
  { name: "docs", path: "/docs", plate: ".docs-map .map-wide .map-stage" },
  { name: "docs-quickstart", path: "/docs/quickstart", plate: ".docs-article .step-body" },
  { name: "docs-concepts", path: "/docs/concepts", plate: ".docs-article .lc-fig .lc-tall" },
  { name: "docs-api", path: "/docs/api", plate: ".docs-article table" },
  { name: "docs-workers", path: "/docs/workers", plate: ".sig" },
  { name: "docs-reliability", path: "/docs/reliability", plate: "#case-worker-partitioned .guide-fig" },
  { name: "docs-deployment", path: "/docs/deployment", plate: ".plan" },
  { name: "docs-security", path: "/docs/security", plate: "#arch-xs .xs-grid" },
  { name: "changelog", path: "/changelog", plate: ".spine" },
  { name: "demo", path: "/demo", plate: ".demo-frame", crop: { x: 0, y: 0, w: 1, h: 0.475 } },
];

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
const failures = [];
// SHARE_ONLY=<name,name> renders just those routes.
const ONLY = process.env.SHARE_ONLY?.split(",");
for (const r of ROUTES.filter((x) => !ONLY || ONLY.includes(x.name))) {
  await page.goto(BASE + r.path, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const title = r.title ?? (await page.locator("main h1").first().innerText()).trim();
  const plate = page.locator(r.plate).first();
  await plate.scrollIntoViewIfNeeded();
  // An optional crop (fractions of the plate) keeps the still readable at 600 px wide.
  const b = (await plate.boundingBox()) ?? { x: 0, y: 0, width: 1, height: 1 };
  const c = r.crop ?? { x: 0, y: 0, w: 1, h: 1 };
  const shot = await page.screenshot({ clip: { x: b.x + b.width * c.x, y: b.y + b.height * c.y, width: b.width * c.w, height: b.height * c.h }, animations: "disabled" });
  const box = { width: b.width * c.w, height: b.height * c.h };
  // Compose on the site's own page so its fonts and tokens apply; nothing is fetched from elsewhere.
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.evaluate(({ title, src, ratio }) => {
    document.body.innerHTML = "";
    const root = Object.assign(document.createElement("div"), {});
    root.style.cssText = "position:fixed;inset:0;background:#fff;display:grid;grid-template-columns:520px 1fr;gap:40px;padding:56px;box-sizing:border-box;align-items:center;font-family:Archivo,sans-serif;color:#0E1113";
    const left = document.createElement("div");
    left.style.cssText = "display:grid;gap:24px;align-content:center";
    const h = document.createElement("p");
    h.textContent = title;
    h.style.cssText = "margin:0;font-size:58px;line-height:0.98;font-weight:760;font-stretch:118%;letter-spacing:-0.02em";
    const brand = document.createElement("p");
    brand.textContent = "CLUSTERX";
    brand.style.cssText = "margin:0;font-size:18px;font-weight:720;font-stretch:125%;letter-spacing:0.06em";
    left.append(brand, h);
    const img = Object.assign(document.createElement("img"), { src });
    img.style.cssText = `max-width:100%;max-height:518px;object-fit:contain;justify-self:center;${ratio > 1.6 ? "" : ""}`;
    root.append(left, img);
    document.body.append(root);
  }, { title, src: `data:image/png;base64,${shot.toString("base64")}`, ratio: box.width / box.height });
  await page.waitForTimeout(100);
  const file = join(OUT, `${r.name}.png`);
  writeFileSync(file, await page.screenshot({ type: "png" }));
  const kb = statSync(file).size / 1024;
  console.log(`${r.name}.png ${kb.toFixed(1)} KB`);
  if (kb > 200) failures.push(`${r.name}.png is ${kb.toFixed(1)} KB (limit 200 KB)`);
  await page.setViewportSize({ width: 1440, height: 1000 });
}
await browser.close();
if (failures.length) { console.error(failures.join("\n")); process.exit(1); }
