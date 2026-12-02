/**
 * W3, the jobs list's created-time window (brief 6.11). Pure functions so the query each preset builds is unit tested,
 * including with a browser clock one hour wrong.
 *
 * API rules (api/openapi.yaml, the control plane's v1.go): created_after is inclusive, created_before exclusive; a window
 * is at most 31 days; with neither, the last 7 days; a start sent alone must be at most 31 days old; an end sent alone
 * returns the 7 days before it. Preset times are worked out in database time: "now" is the browser clock corrected by the
 * gap between the latest response's as_of and the browser clock when it arrived. Done once when a filter is applied or the
 * list refreshed; every page of that view reuses the same values (the cursor is tied to the exact filters).
 */
export type WindowPreset = "24h" | "7d" | "31d" | "custom";
export interface JobsWindow { preset: WindowPreset; from?: string; to?: string }
export interface WindowQuery { created_after?: string; created_before?: string }

const H = 3_600_000, D = 24 * H;
export const MAX_DAYS = 31;
export const PRESETS: { value: WindowPreset; label: string }[] = [
  { value: "24h", label: "Last 24 hours" },
  { value: "7d", label: "Last 7 days" },
  { value: "31d", label: "Last 31 days" },
  { value: "custom", label: "Custom range" },
];

/** Custom bounds are UTC minutes ("2026-11-20T08:00"), the value of a datetime-local field read as UTC. */
const MINUTE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const toMs = (v?: string) => (v && MINUTE.test(v) ? Date.parse(`${v}:00Z`) : NaN);

export function parseWindow(get: (k: string) => string | null): JobsWindow {
  const p = get("window");
  if (p === "24h" || p === "31d") return { preset: p };
  if (p === "custom") {
    const from = get("from") ?? undefined, to = get("to") ?? undefined;
    return { preset: "custom", from: from && MINUTE.test(from) ? from : undefined, to: to && MINUTE.test(to) ? to : undefined };
  }
  return { preset: "7d" }; // the default, and any unknown value
}

export function windowParams(w: JobsWindow): [string, string][] {
  if (w.preset === "7d") return [];
  if (w.preset !== "custom") return [["window", w.preset]];
  return [["window", "custom"], ...(w.from ? [["from", w.from] as [string, string]] : []), ...(w.to ? [["to", w.to] as [string, string]] : [])];
}

/** Field errors for a custom range, named as the API names them. */
export function customErrors(w: JobsWindow): { from?: string; to?: string; code?: "window_inverted" | "window_too_wide" | "incomplete" } {
  if (w.preset !== "custom") return {};
  const a = toMs(w.from), b = toMs(w.to);
  if (Number.isNaN(a) || Number.isNaN(b)) return { code: "incomplete", ...(Number.isNaN(a) ? { from: "Choose a start (UTC)." } : {}), ...(Number.isNaN(b) ? { to: "Choose an end (UTC)." } : {}) };
  if (b <= a) return { code: "window_inverted", to: "The end must be after the start (window_inverted)." };
  if (b - a > MAX_DAYS * D) return { code: "window_too_wide", to: `A window can be at most ${MAX_DAYS} days (window_too_wide).` };
  return {};
}

/** Database "now" from the latest response: browser clock plus (as_of minus the browser clock when it arrived). */
export const dbNow = (asOf: string, receivedAt: number, browserNow: number) => browserNow + (Date.parse(asOf) - receivedAt);

export function windowQuery(w: JobsWindow, now: number): WindowQuery | null {
  const iso = (ms: number) => new Date(ms).toISOString();
  switch (w.preset) {
    case "7d": return {}; // the server's default: send no time
    case "24h": return { created_after: iso(now - D) };
    // A 31-day-old start sent alone fails the age check once any time has passed, so send both ends, exactly 31 days apart.
    case "31d": return { created_after: iso(now - MAX_DAYS * D), created_before: iso(now) };
    case "custom": {
      if (customErrors(w).code) return null;
      return { created_after: iso(toMs(w.from)), created_before: iso(toMs(w.to)) };
    }
  }
}

const fmt = (v: string) => `${v.replace("T", " ")} UTC`;
/** The sentence above the table that says which window is in force. */
export function describeWindow(w: JobsWindow): string {
  switch (w.preset) {
    case "24h": return "Jobs created in the last 24 hours";
    case "7d": return "Jobs created in the last 7 days";
    case "31d": return "Jobs created in the last 31 days";
    case "custom": return w.from && w.to ? `Jobs created from ${fmt(w.from)} up to ${fmt(w.to)}` : "Choose a start and an end for the custom range";
  }
}
export const windowPhrase = (w: JobsWindow) => describeWindow(w).replace(/^Jobs created /, "");
