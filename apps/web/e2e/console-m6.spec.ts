import { expect, test } from "@playwright/test";
import { bff, openConsole } from "./console";

/** M6 console views against the real stack: each figure on screen is checked against the response the page itself received. */
test.describe("M6 console views", () => {
  test("overview: every state count and worker figure equals the latest /metrics/overview the page received", async ({ page }) => {
    // The page polls, and parallel tests add jobs, so the DOM is compared with the latest response, not the first.
    let last: { jobs_by_status: Record<string, number>; unschedulable_jobs: number; workers: Record<string, number> } | undefined;
    page.on("response", async (r) => { if (r.url().endsWith("/bff/api/v1/metrics/overview") && r.status() === 200) last = await r.json(); });
    await openConsole(page, "operator", "/app");
    const states = ["scheduled", "queued", "running", "retry_wait", "succeeded", "failed", "canceled"];
    const ids = [...states.map((s) => `count-${s}`), "fig-unschedulable", "fig-live", "fig-stale", "fig-draining"];
    await expect.poll(async () => {
      if (!last) return "no response yet";
      const want = [...states.map((s) => String(last!.jobs_by_status[s])), String(last.unschedulable_jobs), String(last.workers.live), String(last.workers.stale), String(last.workers.draining)];
      const dom = await Promise.all(ids.map((id) => page.getByTestId(id).first().innerText()));
      return JSON.stringify(dom) === JSON.stringify(want) ? "match" : `${dom} vs ${want}`;
    }, { timeout: 15_000 }).toBe("match");
  });

  test("submit: the preview body and idempotency key are exactly what the BFF receives", async ({ page }) => {
    await openConsole(page, "operator", "/app/jobs/new");
    await page.getByLabel("Handler").selectOption("hash_sha256");
    await page.getByLabel("Payload (JSON)").fill('{"data":"m6-preview"}');
    await page.getByLabel("Priority").fill("7");
    const shown = JSON.parse(await page.getByTestId("preview-body").innerText());
    const head = await page.getByTestId("preview-head").innerText();
    const key = head.match(/^Idempotency-Key: (.+)$/m)?.[1];
    expect(key).toBeTruthy();
    const sent = page.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/bff/api/v1/jobs"));
    await page.getByRole("button", { name: "Submit job" }).click();
    const req = await sent;
    expect(req.headers()["idempotency-key"]).toBe(key);
    await page.waitForURL(/\/app\/jobs\/[0-9a-f-]{36}/);
    const id = page.url().split("/").pop();
    // Chromium does not expose a body sent as a Request object, so prove it on the server: the same key with the previewed
    // body replays the created job (200, same id); the API answers 409 when the key is reused with any other content.
    const replay = await bff(page, "POST", "/jobs", shown, { "Idempotency-Key": key! });
    expect(replay.status()).toBe(200);
    expect((await replay.json()).id).toBe(id);
  });

  test("workers: the State filter sends the documented query; graph view is remembered, keyboard-navigable and opens a worker", async ({ page }) => {
    await openConsole(page, "operator", "/app/workers");
    const stale = page.waitForRequest((r) => r.url().includes("/bff/api/v1/workers?") && r.url().includes("liveness=stale"));
    await page.getByLabel("State", { exact: true }).selectOption("stale");
    const q = new URL((await stale).url()).searchParams;
    expect(q.getAll("status")).toEqual(["active"]);
    expect(q.get("sort")).toBe("name");
    await page.getByLabel("State", { exact: true }).selectOption("all");

    await page.getByRole("button", { name: "Graph", exact: true }).click();
    await expect(page.getByRole("button", { name: "Graph", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.reload();
    await expect(page.getByRole("button", { name: "Graph", exact: true })).toHaveAttribute("aria-pressed", "true");

    const graph = page.locator("figure.fleet-graph");
    await graph.locator("[data-node=coordinator]").focus();
    await page.keyboard.press("ArrowRight");
    const focused = page.locator("figure.fleet-graph [data-node]:focus");
    await expect(focused).not.toHaveAttribute("data-node", "coordinator");
    await page.keyboard.press("Enter");
    await expect(focused).toHaveAttribute("aria-pressed", "true");
    const summary = page.getByTestId("graph-summary");
    await expect(summary).toContainText("slots busy");
    await summary.getByRole("link", { name: "Open worker" }).click();
    await page.waitForURL(/\/app\/workers\/[0-9a-f-]{36}$/);
  });

  test("configuration shows the values /config returned, and the timing figure uses them", async ({ page }) => {
    const got = page.waitForResponse((r) => r.url().endsWith("/bff/api/v1/config") && r.status() === 200);
    await openConsole(page, "operator", "/app/settings");
    const c = await (await got).json();
    const dd = (term: string) => page.locator("dt", { hasText: new RegExp(`^${term}$`) }).locator("xpath=following-sibling::dd[1]");
    await expect(dd("Lease TTL")).toHaveText(`${c.timing.lease_ttl_seconds} s`);
    await expect(dd("Heartbeat")).toHaveText(`${c.timing.heartbeat_interval_seconds} s`);
    await expect(dd("Cancel grace")).toHaveText(`${c.timing.cancel_grace_seconds} s`);
    await expect(dd("Terminal jobs")).toHaveText(`${c.retention.terminal_jobs_days} days`);
    await expect(page.locator("#cfg-sig")).toContainText(`heartbeat every ${c.timing.heartbeat_interval_seconds} s and a ${c.timing.lease_ttl_seconds} s lease`);
  });

  test("preferences: the effect sentence follows the chosen zone and motion, and nothing is sent", async ({ page }) => {
    await openConsole(page, "viewer", "/app/settings/preferences");
    const posts: string[] = [];
    page.on("request", (r) => { if (r.method() !== "GET") posts.push(r.url()); });
    await page.getByLabel("Time zone").selectOption("Asia/Tokyo");
    await expect(page.getByTestId("prefs-effect")).toHaveText("Times show in Asia/Tokyo. Motion follows your system.");
    await page.getByLabel("Reduce motion").selectOption("always");
    await expect(page.getByTestId("prefs-effect")).toHaveText("Times show in Asia/Tokyo. Motion is always reduced.");
    expect(posts).toEqual([]);
  });
});
