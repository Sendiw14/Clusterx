import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { clipboardContext, readClipboard, tabKey } from "./helpers";

/**
 * Home page checks from the redesign brief (sections 5 and 9): the first screen, trace collisions in the browser,
 * figure text size, Move the late report, the page without script, and the pinned read-through.
 */

type Box = { x: number; y: number; width: number; height: number };
const inside = (b: Box, w: number, h: number) => b.x >= 0 && b.y >= 0 && b.x + b.width <= w + 0.5 && b.y + b.height <= h + 0.5;
const overlap = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

async function open(browser: Browser, width: number, height: number, opts: { reduce?: boolean; js?: boolean } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: opts.reduce ? "reduce" : "no-preference", javaScriptEnabled: opts.js ?? true, isMobile: width < 768, hasTouch: width < 768 });
  return { ctx, page: await ctx.newPage() };
}
const visibleStage = (p: Page) => p.locator("#s1 .stage:visible").first();

async function boxes(items: [string, Locator][]) {
  const out: [string, Box][] = [];
  for (const [name, l] of items) {
    const b = await l.boundingBox();
    expect(b, `${name} has no box`).not.toBeNull();
    out.push([name, b!]);
  }
  return out;
}

/** Each required item lies inside the viewport, and no two overlap. */
async function firstScreen(p: Page, width: number, height: number, label: string) {
  const stage = visibleStage(p);
  const items: [string, Locator][] = [
    ["headline", p.locator("#hero-h")],
    ["note", p.locator(".hm-note")],
    ["Read the quickstart", p.locator(".hm-main").getByRole("link", { name: "Read the quickstart" })],
    ["Explore the demo", p.locator(".hm-main").getByRole("link", { name: "Explore the demo" })],
    ["Cut off worker A", stage.getByRole("button", { name: "Cut off worker A" })],
    ...(["db", "coord", "a", "b"] as const).map((id) => [`lane name ${id}`, stage.locator(`.lane-names li[data-lane="${id}"]`)] as [string, Locator]),
  ];
  const got = await boxes(items);
  for (const [n, b] of got) expect(inside(b, width, height), `${label}: ${n} ${JSON.stringify(b)} is outside ${width}x${height}`).toBe(true);
  for (let i = 0; i < got.length; i++) for (let j = i + 1; j < got.length; j++) expect(overlap(got[i]![1], got[j]![1]), `${label}: ${got[i]![0]} overlaps ${got[j]![0]}`).toBe(false);
  // Worker A holds its lease: its orange stroke is drawn and on screen.
  const lease = await stage.locator("svg line.lease").first().boundingBox();
  expect(lease && inside(lease, width, height), `${label}: worker A's lease is not on screen`).toBe(true);
  expect(await stage.locator("svg line.lease").first().evaluate((el) => getComputedStyle(el).visibility)).toBe("visible");
}

test.describe("first screen", () => {
  for (const [w, h] of [[1440, 789], [1366, 650], [1280, 720]] as const) {
    test(`${w}x${h}: at first paint, after the opening and with reduced motion`, async ({ browser }) => {
      for (const reduce of [false, true]) {
        const { ctx, page } = await open(browser, w, h, { reduce });
        await page.goto("/", { waitUntil: "domcontentloaded" });
        if (!reduce) await firstScreen(page, w, h, "first paint");
        await expect(visibleStage(page)).toHaveAttribute("data-open", "done");
        await expect(visibleStage(page)).toHaveAttribute("data-render-state", "settled", { timeout: 5000 });
        await firstScreen(page, w, h, reduce ? "reduced motion" : "after the opening");
        await ctx.close();
      }
    });
  }

  test("390x664: headline, note and the whole cut button; scrolled to its top, the trace and its controls fit below the header", async ({ browser }) => {
    for (const reduce of [false, true]) {
      const { ctx, page } = await open(browser, 390, 664, { reduce });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      const stage = visibleStage(page);
      await expect(stage).toHaveAttribute("data-o", "tall");
      await expect(stage).toHaveAttribute("data-render-state", "settled", { timeout: 5000 });
      const got = await boxes([["headline", page.locator("#hero-h")], ["note", page.locator(".hm-note")], ["Cut off worker A", stage.getByRole("button", { name: "Cut off worker A" })]]);
      for (const [n, b] of got) expect(inside(b, 390, 664), `${n} ${JSON.stringify(b)}`).toBe(true);
      for (let i = 0; i < got.length; i++) for (let j = i + 1; j < got.length; j++) expect(overlap(got[i]![1], got[j]![1]), `${got[i]![0]} overlaps ${got[j]![0]}`).toBe(false);
      const header = (await page.locator("header").first().boundingBox())!.height;
      const top = await stage.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
      await page.evaluate((y) => window.scrollTo(0, y), top - header);
      const plot = (await stage.locator(".stage-plot").boundingBox())!;
      expect(plot.y).toBeGreaterThanOrEqual(header - 1);
      expect(plot.y + plot.height, "the trace ends inside the viewport").toBeLessThanOrEqual(664);
      for (const c of [stage.getByRole("button", { name: "Play" }), stage.getByRole("button", { name: "Step", exact: true }), stage.getByRole("button", { name: "Reset" }), stage.locator(".stage-count")]) {
        const b = (await c.boundingBox())!;
        expect(b.y + b.height, "controls end inside the viewport").toBeLessThanOrEqual(664);
      }
      // Moving between steps never scrolls the page.
      // (A real pointer, and the keyboard: Playwright's own click() scrolls its target, which would hide a regression.)
      const y0 = await page.evaluate(() => window.scrollY);
      const sb = (await stage.getByRole("button", { name: "Step", exact: true }).boundingBox())!;
      await page.mouse.click(sb.x + sb.width / 2, sb.y + sb.height / 2);
      await expect(stage.locator(".stage-count")).toHaveText(/Step [1-8] of 8/);
      expect(await page.evaluate(() => window.scrollY), "after a pointer Step").toBe(y0);
      // Tab from Step to Reset (Playwright's focus() scrolls its target itself), then activate with the keyboard.
      await page.keyboard.press(tabKey());
      await expect(stage.getByRole("button", { name: "Reset" })).toBeFocused();
      // Moving focus may scroll by the page's scroll-padding (native); activating a control must not.
      const yFocus = await page.evaluate(() => window.scrollY);
      await page.keyboard.press("Enter");
      await expect(stage.locator(".stage-count")).toHaveText("Step 0 of 8");
      expect(await page.evaluate(() => window.scrollY), "after a keyboard Reset").toBe(yFocus);
      await ctx.close();
    }
  });
});

/**
 * At every step: sample every drawn path with getPointAtLength, map with getScreenCTM, and check that no point falls in
 * a text box padded by 2 px; the cut button and the end caps are checked as rectangles. Also: figure text is 13 px or more.
 */
async function collisionsAt(p: Page) {
  return visibleStage(p).evaluate((root) => {
    const svg = root.querySelector("svg")!;
    const shown = (el: Element) => getComputedStyle(el).visibility !== "hidden" && !el.closest("[data-future]");
    const clipRect = svg.querySelector<SVGRectElement>(".nowclip")!;
    const wide = svg.getAttribute("data-axis") === "wide";
    const clipEnd = (wide ? Number(clipRect.getAttribute("width")) : Number(clipRect.getAttribute("height"))) - 6000;
    const pad = (r: { x: number; y: number; width: number; height: number }) => ({ x: r.x - 2, y: r.y - 2, w: r.width + 4, h: r.height + 4 });
    // The union of the letters' own boxes: Firefox pads getBoundingClientRect and getBBox of SVG text by 2 to 3 px of empty space.
    const glyphs = (t: SVGTextElement) => {
      const m = t.getScreenCTM()!, c = Array.from({ length: t.getNumberOfChars() }, (_, i) => t.getExtentOfChar(i));
      const x = Math.min(...c.map((b) => b.x)), y = Math.min(...c.map((b) => b.y));
      return { x: m.a * x + m.e, y: m.d * y + m.f, width: m.a * (Math.max(...c.map((b) => b.x + b.width)) - x), height: m.d * (Math.max(...c.map((b) => b.y + b.height)) - y) };
    };
    const texts = [...svg.querySelectorAll<SVGTextElement>(".labels text")].filter(shown).map((t) => ({ name: t.textContent ?? "", box: pad(glyphs(t)) }));
    for (const li of root.querySelectorAll<HTMLElement>(".lane-names li")) texts.push({ name: `lane name ${li.textContent}`, box: pad(li.getBoundingClientRect()) });
    const verdict = root.querySelector<HTMLElement>(".verdict[data-on]");
    if (verdict) texts.push({ name: "verdict", box: pad(verdict.getBoundingClientRect()) });
    // Paths may meet end caps by design (a report reaches its cap); caps are checked against text only.
    const rects: { name: string; r: DOMRect }[] = [{ name: "cut button", r: root.querySelector("button.cut")!.getBoundingClientRect() }];
    const caps = [...svg.querySelectorAll(".past rect.cap-ok")].filter(shown).map((q) => ({ name: "end cap", r: q.getBoundingClientRect() }));
    const hits: string[] = [];
    const inBox = (x: number, y: number, b: { x: number; y: number; w: number; h: number }) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h;
    const paths = [...svg.querySelectorAll<SVGGeometryElement>(".cam line, .cam polygon, .cam path")].filter(shown).filter((el) => !el.classList.contains("now") || !el.hasAttribute("data-off"));
    const vw = window.innerWidth, vh = window.innerHeight;
    const plotBottom = root.querySelector(".stage-plot")!.getBoundingClientRect().bottom;
    const names = root.querySelector<HTMLElement>(".lane-names[data-cam]");
    const before = names && getComputedStyle(names, "::before");
    const nr = names?.getBoundingClientRect();
    const mask = before && nr && before.content !== "none" ? { x: nr.x, y: nr.y + parseFloat(before.top), w: parseFloat(before.width), h: nr.height - parseFloat(before.top) } : null;
    for (const el of paths) {
      const m = el.getScreenCTM();
      if (!m) continue;
      const len = el.getTotalLength();
      const inPast = !!el.closest(".past");
      const n = Math.min(4000, Math.ceil(len / 1.5));
      for (let i = 0; i <= n; i++) {
        const pt = el.getPointAtLength((len * i) / n);
        if (inPast && (wide ? pt.x : pt.y) > clipEnd) continue; // clipped: not drawn yet
        const x = m.a * pt.x + m.c * pt.y + m.e, y = m.b * pt.x + m.d * pt.y + m.f;
        if (x < 0 || y < 0 || x > vw || y > vh) continue;
        if (!wide && y > plotBottom) continue; // tall lanes stop at the stage's bottom edge (clip-path on .stage-plot)
        if (mask && inBox(x, y, mask)) continue; // under the solid gutter behind the lane names during a push-in (D-08)
        for (const t of texts) if (inBox(x, y, t.box)) { hits.push(`${el.getAttribute("class")} crosses "${t.name}" at ${Math.round(x)},${Math.round(y)} box ${Math.round(t.box.x)},${Math.round(t.box.y)},${Math.round(t.box.w)}x${Math.round(t.box.h)}`); break; }
        if (!el.classList.contains("lane")) for (const r of rects) if (r.r.width && inBox(x, y, { x: r.r.x, y: r.r.y, w: r.r.width, h: r.r.height })) hits.push(`${el.getAttribute("class")} under the ${r.name}`);
      }
    }
    // No figure text may leave the window (text under the gutter mask during a push-in is covered on purpose).
    for (const t of [...svg.querySelectorAll<SVGTextElement>(".labels text")].filter(shown)) {
      const r = glyphs(t);
      if (r.x + r.width > vw + 0.5 || r.x < -0.5) hits.push(`"${t.textContent}" leaves the window`);
    }
    for (const t of texts) for (const r of [...rects, ...caps]) if (r.r.width && t.box.x < r.r.right && r.r.x < t.box.x + t.box.w && t.box.y < r.r.bottom && r.r.y < t.box.y + t.box.h) hits.push(`${r.name} covers "${t.name}"`);
    const small = [...svg.querySelectorAll<SVGTextElement>(".labels text")].filter(shown).map((t) => ({ t: t.textContent, px: parseFloat(getComputedStyle(t).fontSize) * Math.abs(t.getScreenCTM()!.a) })).filter((x) => x.px < 12.99);
    return { hits: [...new Set(hits)], small };
  });
}

test.describe("trace collisions in the browser", () => {
  for (const [w, h] of [[1920, 1080], [1440, 900], [1280, 800], [1024, 768], [768, 1024], [390, 800], [320, 700]] as const) {
    test(`every step at ${w}x${h}`, async ({ browser }) => {
      const { ctx, page } = await open(browser, w, h, { reduce: true });
      await page.goto("/", { waitUntil: "load" });
      const stage = visibleStage(page);
      await stage.scrollIntoViewIfNeeded();
      for (let step = 0; step <= 8; step++) {
        if (step > 0) await stage.getByRole("button", { name: "Step", exact: true }).click();
        await expect(stage.locator(".stage-count")).toHaveText(`Step ${step} of 8`);
        const { hits, small } = await collisionsAt(page);
        expect(hits, `${w}x${h} step ${step}`).toEqual([]);
        expect(small, `${w}x${h} step ${step}: figure text under 13 px`).toEqual([]);
        if (step === 8 && w >= 768) {
          // The verdict tucks under the page copy above the stage; it must not touch any of it.
          const v = (await stage.locator(".verdict[data-on]").boundingBox())!;
          for (const sel of ["#hero-h", ".hm-note", ".hm-main a", ".hm-lead:visible"]) {
            for (const el of await page.locator(sel).all()) {
              const b = await el.boundingBox();
              if (b) expect(overlap(v, b), `${w}x${h}: the verdict overlaps ${sel}`).toBe(false);
            }
          }
        }
      }
      await ctx.close();
    });
  }
});

test.describe("move the late report", () => {
  const ANSWERS: [string, string, RegExp][] = [
    ["Before its lease ends", "accepted", /^Accepted\. The partition healed in time/],
    ["After the lease ends, before the scheduler closes attempt 1", "lease_expired", /^Refused: lease_expired\. Too late/],
    ["While the job waits to retry", "stale_attempt", /^Refused: stale_attempt\. The job is no longer running attempt 1/],
    ["While worker B holds attempt 2", "stale_attempt", /^Refused: stale_attempt\. A newer attempt and lease generation are current/],
    ["After worker B's result is committed", "job_terminal", /^Refused: job_terminal\. The job is finished/],
  ];

  test("every choice by pointer, then by keyboard; the stage above keeps its step", async ({ browser }) => {
    for (const w of [1440, 390]) {
      const { ctx, page } = await open(browser, w, 900, { reduce: true });
      await page.goto("/", { waitUntil: "load" });
      const stage = visibleStage(page);
      await stage.getByRole("button", { name: "Step", exact: true }).click();
      const group = page.getByRole("group", { name: "When does worker A's report arrive?" });
      const verdict = page.locator(".late-verdict");
      const status = page.locator(".late-mean[role=status]");
      for (const [label, code, sentence] of ANSWERS) {
        await group.getByRole("radio", { name: label }).click();
        await expect(verdict).toHaveText(code);
        await expect(status).toHaveText(sentence);
        await expect(page.locator(".late-stills svg:visible")).toHaveCount(1);
        await expect(page.locator(".late-stills > li[data-on]")).toHaveCount(1);
      }
      // Keyboard: arrows move through the native radio group from the last choice back to the first.
      await group.getByRole("radio", { name: ANSWERS[4]![0] }).focus();
      for (let i = 3; i >= 0; i--) {
        await page.keyboard.press("ArrowUp");
        await expect(group.getByRole("radio", { name: ANSWERS[i]![0] })).toBeChecked();
        await expect(verdict).toHaveText(ANSWERS[i]![1]);
      }
      await expect(stage.locator(".stage-count")).toHaveText("Step 1 of 8");
      await ctx.close();
    }
  });

  test("the late stills' figure text is 13 px or more at every width", async ({ browser }) => {
    for (const w of [1920, 1440, 1280, 1024, 768, 390, 320]) {
      const { ctx, page } = await open(browser, w, 900, { reduce: true });
      await page.goto("/", { waitUntil: "load" });
      const group = page.getByRole("group", { name: "When does worker A's report arrive?" });
      for (const [label] of ANSWERS) {
        await group.getByRole("radio", { name: label }).click();
        const small = await page.locator(".late-stills svg:visible").evaluate((svg) => [...svg.querySelectorAll<SVGTextElement>("text")].map((t) => ({ t: t.textContent, px: parseFloat(getComputedStyle(t).fontSize) * Math.abs(t.getScreenCTM()!.a) })).filter((x) => x.px < 12.99));
        expect(small, `${w}: ${label}`).toEqual([]);
      }
      await ctx.close();
    }
  });
});

test.describe("without script", () => {
  test("the whole still trace, all eight steps, all five late answers and all nine questions; no dead controls", async ({ browser }) => {
    for (const w of [1440, 390]) {
      const { ctx, page } = await open(browser, w, 900, { js: false });
      await page.goto("/", { waitUntil: "load" });
      const stage = page.locator("#s1 .stage:visible").first();
      await expect(stage.locator("svg")).toBeVisible();
      await expect(stage.locator("svg [data-future]")).toHaveCount(0);
      await expect(stage.getByRole("button")).toHaveCount(0);
      await expect(stage.locator(".stage-label")).toHaveText(/^Illustrative, scripted/);
      await expect(stage.locator(".stage-label")).toBeVisible();
      await expect(page.locator(".steps8 > li")).toHaveCount(8);
      for (const id of ["admit", "claim", "renew", "silence", "expire", "recover", "commit", "fence"]) await expect(page.locator(`#moment-${id}`)).toBeVisible();
      await expect(page.locator(".step8-still:visible")).toHaveCount(8);
      await expect(page.locator(".late-stills > li")).toHaveCount(5);
      await expect(page.locator(".late-stills svg:visible")).toHaveCount(5);
      await expect(page.locator(".late-choices")).toHaveCount(0);
      for (const code of ["accepted", "lease_expired", "stale_attempt", "job_terminal"]) await expect(page.locator(".late-stills .late-code").filter({ hasText: code }).first()).toBeVisible();
      await expect(page.locator(".faq-a")).toHaveCount(9);
      for (const a of await page.locator(".faq-a p").all()) await expect(a).toBeVisible();
      await ctx.close();
    }
  });
});

test.describe("read-through", () => {
  test("pins the stage on a tall window; reading position drives the step, buttons write the same value and never scroll", async ({ browser }) => {
    const { ctx, page } = await open(browser, 1920, 1080, { reduce: true });
    await page.goto("/", { waitUntil: "load" });
    await expect(page.locator("#s1")).toHaveAttribute("data-pin", "");
    const stage = visibleStage(page);
    for (const [id, n] of [["expire", 5], ["recover", 6], ["claim", 2]] as const) {
      // Bring the block's top into the reading band just below the pinned stage.
      // Where the pinned stage ends once it sticks under the header, plus the reading line's offset.
      const band = await stage.evaluate((el) => 64 + el.closest("[data-pin-stage]")!.getBoundingClientRect().height + 34);
      await page.evaluate(([sel, y]) => { const b = document.querySelector(sel)!; window.scrollBy(0, b.getBoundingClientRect().top - (y as number)); }, [`#moment-${id}`, band] as const);
      await expect(stage.locator(".stage-count")).toHaveText(`Step ${n} of 8`);
      await expect(page.locator(".steps8 li[aria-current=step]")).toHaveAttribute("id", `moment-${id}`);
      const pinTop = await stage.evaluate((el) => el.closest("[data-pin-stage]")!.getBoundingClientRect().top);
      expect(pinTop, "the stage stays pinned under the header").toBeLessThanOrEqual(70);
    }
    // A button writes the same step value; the latest action wins and the page does not scroll.
    const y = await page.evaluate(() => window.scrollY);
    await stage.getByRole("button", { name: "Step", exact: true }).click();
    await expect(stage.locator(".stage-count")).toHaveText("Step 3 of 8");
    await expect(page.locator(".steps8 li[aria-current=step]")).toHaveAttribute("id", "moment-renew");
    expect(await page.evaluate(() => window.scrollY)).toBe(y);
    await ctx.close();
  });

  test("does not pin under 700 px tall or where the stage would cover more than 60 percent; each block shows its still", async ({ browser }) => {
    for (const [w, h] of [[1366, 650], [1440, 789], [390, 800]] as const) {
      const { ctx, page } = await open(browser, w, h, { reduce: true });
      await page.goto("/", { waitUntil: "load" });
      await expect(page.locator("#s1")).not.toHaveAttribute("data-pin", "");
      await expect(page.locator(".step8-still:visible")).toHaveCount(8);
      await ctx.close();
    }
  });
});

test.describe("inspect a real run (row 6)", () => {
  test("a real capture with its date and commit; margin notes sit in the gutter, level with the image, and never overlap", async ({ browser }) => {
    for (const [w, h, crop] of [[1440, 900, "16x10"], [1024, 768, "16x10"], [768, 1024, "4x3"], [360, 780, "4x5"]] as const) {
      const { ctx, page } = await open(browser, w, h);
      await page.goto("/");
      const fig = page.locator(".real-fig");
      await fig.scrollIntoViewIfNeeded();
      const img = fig.locator("img");
      await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
      expect(await img.evaluate((i: HTMLImageElement) => i.currentSrc)).toContain(`job-dossier-${crop}.webp`);
      await expect(fig.locator("figcaption")).toContainText(/local stack, \d+ \w+ \d{4}, commit [0-9a-f]{7}/);
      if (w >= 1024) {
        const ib = (await img.boundingBox())!;
        const notes = await fig.locator(".real-notes li").evaluateAll((ls) => ls.map((l) => { const r = l.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }));
        for (const [i, n] of notes.entries()) {
          // The leader runs from the note's left edge across the gutter to the image edge: no text lies between them.
          expect(n.x, `note ${i} at ${w}`).toBeGreaterThan(ib.x + ib.width);
          expect(n.y + n.height / 2, `note ${i} level with the image at ${w}`).toBeLessThan(ib.y + ib.height);
          if (i) expect(overlap(notes[i - 1]!, n), `notes ${i - 1} and ${i} at ${w}`).toBe(false);
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
      await ctx.close();
    }
  });
});

test.describe("links to a moment (P1)", () => {
  test("a #moment link shows that step at once and plays nothing; Copy link copies the address; a hash change moves the stage", async ({ browser }) => {
    const ctx = await clipboardContext(browser);
    const page = await ctx.newPage();
    await page.goto("/#moment-recover");
    const stage = page.locator(".stage").filter({ visible: true }).first();
    const n = (id: string) => page.locator(`#moment-${id}`).getAttribute("data-moment");
    const recover = await n("recover");
    await expect(stage).toHaveAttribute("data-step", recover!);
    await expect(stage.getByRole("button", { name: "Play" })).toHaveAttribute("aria-pressed", "false");
    await page.waitForTimeout(2600); // longer than the home opening: nothing moved
    await expect(stage).toHaveAttribute("data-step", recover!);
    await page.locator("#moment-claim").getByRole("link", { name: /^Copy link to step \d+: Claim$/ }).click();
    await expect(page.locator("#moment-claim [role=status]")).toHaveText("Link copied.");
    expect(await readClipboard(page)).toBe(`${new URL(page.url()).origin}/#moment-claim`);
    await page.evaluate(() => { location.hash = "#moment-silence"; });
    await expect(stage).toHaveAttribute("data-step", (await n("silence"))!);
    await ctx.close();
  });

  test("without script each Copy link is a plain link to its step", async ({ browser }) => {
    const { ctx, page } = await open(browser, 390, 844, { js: false });
    await page.goto("/");
    const links = page.locator(".step8-link a");
    await expect(links).toHaveCount(8);
    for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")))) {
      expect(href).toMatch(/^#moment-[a-z]+$/);
      await expect(page.locator(href!)).toHaveCount(1);
    }
    await ctx.close();
  });
});
