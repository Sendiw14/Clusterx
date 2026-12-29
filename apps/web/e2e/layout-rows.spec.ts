import { expect, test, type Page } from "@playwright/test";
import { bff, openConsole, waitJobStatus } from "./console";

/**
 * RD-33: each route of the layout table (redesign brief, section 5) shows the centrepiece its row names, on a wide screen
 * and on a phone. The error rows are proven by component tests (error-page, console-error): no route raises one.
 */
const SIZES = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];
const PUBLIC: [route: string, row: string, selector: string, min?: number][] = [
  ["/", "Stage: the S1 trace", ".stage"],
  ["/architecture", "Cross-section: the five layers", "#arch-xs"],
  ["/docs", "Map: lifecycle map", ".docs-map"],
  ["/docs/quickstart", "Runbook: step rail", ".step-body", 8],
  ["/docs/concepts", "Glossary map: every term linked", ".gloss-links, #gloss"],
  ["/docs/api", "Reference sheet: endpoint index", ".api-index"],
  ["/docs/workers", "Two signals: heartbeat and lease tracks", ".sig .sig-row", 2],
  ["/docs/reliability", "Field guide: failure stills", ".guide-case", 7],
  ["/docs/deployment", "Topology plan: zones", ".plan-zone", 2],
  ["/docs/security", "Trust map: boundaries", "#arch-xs"],
  ["/changelog", "Record: one dated spine", ".spine"],
  ["/login", "Gate: still trace", ".login-plate svg"],
  ["/no-such-page", "Open end: a lane that stops, naming the path", ".open-path"],
];

async function shows(page: Page, selector: string, min: number, label: string) {
  await expect.poll(() => page.locator(selector).filter({ visible: true }).count(), { message: label, timeout: 15_000 }).toBeGreaterThanOrEqual(min);
}

test("public layout rows: each centrepiece shows wide and on a phone", async ({ page }) => {
  test.setTimeout(120_000);
  for (const size of SIZES) {
    await page.setViewportSize(size);
    for (const [route, row, selector, min = 1] of PUBLIC) {
      await page.goto(route);
      await shows(page, selector, min, `${route} @${size.width} (${row})`);
    }
    await expect(page.locator("body")).toContainText("/no-such-page");
    await page.goto("/demo", { waitUntil: "networkidle" });
    await page.getByRole("group", { name: "Demo screen" }).getByRole("button", { name: "Recovery replay" }).click();
    for (const s of [".deck-state", ".deck-transport"]) await shows(page, s, 1, `/demo @${size.width} (Flight deck)`);
  }
});

test("console layout rows: each centrepiece shows wide and on a phone", async ({ page }) => {
  test.setTimeout(180_000);
  await openConsole(page, "operator", "/app");
  const job = await (await bff(page, "POST", "/jobs", { handler_name: "hash_sha256", handler_version: 1, payload: { data: "rows" } }, { "Idempotency-Key": `rows-${Date.now()}` })).json();
  await waitJobStatus(page, job.id, "succeeded");
  const worker = (await (await bff(page, "GET", "/workers")).json()).items[0].id as string;
  const rows: [string, string, string, number?][] = [
    ["/app", "State board: counts on states", ".sboard .sb-node", 7],
    ["/app/jobs", "Register: the query sentence", "[data-testid=jobs-query]"],
    ["/app/jobs/new", "Bench: request preview", ".bench-preview"],
    [`/app/jobs/${job.id}`, "Dossier: job trace and state sentence", ".dos-trace, [data-testid=state-sentence]", 2],
    ["/app/workers", "Fleet lanes: capacity as slots", ".slots", 2],
    [`/app/workers/${worker}`, "Station: slot rack", ".rack"],
    ["/app/observability", "Instrument panel: four charts", "[data-testid=series-chart]", 4],
    ["/app/activity", "Audit axis", ".axis"],
    ["/app/settings", "Spec sheet: configured timing figure", ".spec .sig"],
    ["/app/settings/tokens", "Vault: credential ledger", "main [role=tab]", 2],
    ["/app/settings/preferences", "Quiet form: effect sentence", "[data-testid=prefs-effect]"],
  ];
  for (const size of SIZES) {
    await page.setViewportSize(size);
    for (const [route, row, selector, min = 1] of rows) {
      await page.goto(route);
      await shows(page, selector, min, `${route.replace(/[0-9a-f-]{36}/, "[id]")} @${size.width} (${row})`);
    }
  }
});
