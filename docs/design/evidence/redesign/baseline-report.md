# M0 baseline report

Starting commit: `ce58972e35417ba419e4324067ea19f526b85641` (`main`, clean). Work branch: `redesign/worldline` (local, no commits).
Date: 2026-11-30. Machine: Apple Silicon Mac, macOS (Darwin 27). Node 26.13.1 (`/opt/homebrew/opt/node@26`; the default
`node` on PATH is 24.11.1, so every command below was run with Node 26 first on PATH), pnpm 9.15.9, Go 1.27.4,
PostgreSQL 18.7 (`/opt/homebrew/opt/postgresql@18`). Logs are in `m0/`.

## Checks

| Check | Command | Result | Evidence |
| --- | --- | --- | --- |
| Install | `pnpm install --frozen-lockfile` | exit 0 | `m0/install.log` |
| Contract lint | `pnpm contract:lint` | exit 0 | `m0/contract-lint.log` |
| SDK drift | `pnpm sdk:check` | exit 0 | `m0/sdk-check.log` |
| Lint | `pnpm --filter web lint` | exit 0 | `m0/lint.log` |
| Typecheck | `pnpm --filter web typecheck` | exit 0 | `m0/typecheck.log` |
| Unit | `pnpm --filter web test` | 136 passed, exit 0 | `m0/unit.log` |
| Build | `pnpm --filter web build` | exit 0; all 13 public routes plus search index and icon static (○) | `m0/build.log` |
| Browser, Chromium, full stack | `pnpm e2e:chromium` | **213 passed, 0 failed, 58 skipped** (skips are opt-in screenshot, perf and capture specs) | `m0/e2e-chromium.log`, `m0/e2e-behaviors-chromium.txt` |
| Browser, Firefox | `pnpm e2e:firefox` | **NOT RUN**: Playwright's Firefox build (firefox-1572) is not installed on this machine; every test failed at browser launch. Needs `pnpm exec playwright install firefox webkit` (a download; owner approval asked) | `m0/e2e-firefox.log` |
| Browser, WebKit | `pnpm e2e:webkit` | **NOT RUN**: same cause | `m0/e2e-webkit.log` |
| Captures | `REDESIGN_CAPTURE=m0 npx playwright test --project=chromium e2e/redesign-capture.spec.ts` | 56 images, 13 public routes + 404 + 13 console views (operator, seeded jobs) + viewer submit + first screen, at 390 and 1440 | `m0/shots/`, `m0/contact-1440.png`, `m0/contact-390.png` |
| Lighthouse 13.6.0 | — | **NOT RUN** at M0: needs a download of the Lighthouse CLI. Planned before M4 (home) so the comparison exists before home changes | — |
| Backend AC-03 Go tests | — | NOT RUN yet (stack and database are available; scheduled with M3 engine-truth checks) | — |

The first capture attempt timed out on console pages because the live stream keeps the network busy (`networkidle`
never fires) and an empty table wait had no timeout; the spec was fixed to wait for load and skeleton removal and to
seed two real jobs (disposable, local). This is a capture-script fix, not a product failure.

The browser run with axe rewrites tracked axe reports only when those specs write them; `git status` showed no tracked
file changed after the run.

## Size baselines (gzip -9)

**First-load JavaScript** (`apps/web/scripts/bundle-size.mjs`, KiB = 1024 bytes; `m0/bundle-size.json`):
public `/` 150.7, `/architecture` and `/changelog` 144.8, docs 147.5 to 148.1, `/login` 144.8, demo 160.9, console 173.6,
not-found 144.8. Room under the 170 KB public ceiling: about 19 KiB on home.

**CSS** (three chunks; every route loads the shared one): 11,715 B (main), 2,802 B, 377 B. M0 route ceiling = baseline + 20 KB.

**Fonts** (`public/fonts`, seven files): 223,224 B in all; home preloads four (Plex Sans 400/600, Plex Mono 400, Newsreader).

**Prerendered HTML** (`.next/server/app/*.html`, whole response body, gzip): `/` 19,229; `/architecture` 19,137;
`/changelog` 16,848; `/demo` 7,073; `/docs` 9,041; `/docs/api` 59,442; concepts 17,515; deployment 21,062;
quickstart 23,489; reliability 20,286; security 19,691; workers 20,140; not-found 6,072. Proposed home ceiling: 19,229 + 40 KB.

## Facts rechecked at `ce58972`

- `classify()` (`internal/store/lease.go:424`) decision order matches the brief: terminal (`stale_attempt` if not the
  caller's attempt, credential, idempotent, `result_mismatch`, `job_terminal`), then non-terminal (`stale_attempt`,
  `deadline_exceeded`, `lease_expired`, `incarnation_mismatch`, `worker_deregistered`, credential). All five late-report
  rows hold; mirrored and unit-tested in `src/__tests__/trace-model.test.ts`.
- Timing defaults: heartbeat 10 s, liveness 30 s, cancel grace 15 s (`config.go:271-274`); `RenewAfter = LeaseTTL / 2`
  (`workerrpc/server.go:275`).
- Late-report copy defect confirmed in three places: `features/atlas.tsx:15` (Fence caption: "that attempt is stale"),
  the diagram description in `atlas.tsx` and `atlas-svg.ts` ("rejected because its attempt is stale", label "stale
  report"), and `features/demo/replay.tsx:34` ("because that attempt is stale"). The engine answers `job_terminal` there.
- W1: Overview fetches `listWorkers({ limit: 20 })` (`overview-live.tsx:83`) with no cut-off notice. W2: Workers fetches
  `listWorkers({ limit: 100 })` once (`workers.tsx:23`), no filters, switch or paging. W3: no provider sends
  `created_after`/`created_before`; the empty list says "No jobs yet" (`jobs-list.tsx:127`). W4: worker detail has no
  audit list. All four still missing.
- Platform: React 19.3.1 exports `ViewTransition` (stable) and `addTransitionType`; runtime behavior in this build is
  checked in M1 in the browser. Baseline statuses in the brief's table were not re-researched online at M0.

## Fonts for the redesign (checked, not yet installed)

`@fontsource-variable/archivo@5.3.0` and `@fontsource-variable/martian-mono@5.3.0` (both OFL-1.1) fetched with
`npm pack --ignore-scripts` into the session scratchpad. `archivo-latin-wdth-normal.woff2` 90,104 B: axes wght 100-900,
wdth 62-125; has `tnum`. `martian-mono-latin-wdth-normal.woff2` 38,492 B: axes wght 100-800, wdth 75-112.5 (87 is
inside); no `tnum` (monospace, aligned anyway). Neither has U+2192 (→) or U+2264 (≤); text using them must change
(home pillar "POST /jobs → 201" today).

## Existing issues and pending items (none hidden)

- Firefox and WebKit browser runs NOT RUN (browsers missing). Lighthouse NOT RUN.
- `.nvmrc` asks for Node 26 but the shell default is Node 24; commands must put Node 26 first.
- Lane ownership: `CLAUDE.md` assigns web/design to Sonnet 5.5 high; this session runs Opus 5.5. The brief gives the
  frontend lane to the session that runs it; recorded here and in the ADR for the owner.
- OD-17 approved IBM Plex and Newsreader; the brief replaces them (visual side of R2 section 9). Recorded in the ADR.
- Pending owner items stay pending: OD-03 (real GitHub OAuth), OD-04 (hosting), OD-06 (SLOs).
