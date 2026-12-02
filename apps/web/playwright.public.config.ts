import { defineConfig, devices } from "@playwright/test";

/**
 * Public-only runs (redesign brief section 9, layer 4): public and prototype specs against an already running production
 * server (`node server.ts`, default http://localhost:3300), with no Go, PostgreSQL or mock sign-in. Results are labeled
 * public-only; console behavior is NOT RUN under this config. The main config keeps the whole stack.
 */
export default defineConfig({
  testDir: "./e2e",
  testMatch: ["site.spec.ts", "home.spec.ts", "public-pages.spec.ts", "routes.spec.ts", "docs.spec.ts", "static-public.spec.ts", "demo-isolation.spec.ts", "view-transitions.spec.ts", "runtime.spec.ts", "redesign-*.spec.ts"],
  timeout: 60_000,
  retries: 0,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: process.env.PUBLIC_BASE_URL ?? "http://localhost:3300" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
