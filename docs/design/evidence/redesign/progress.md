# Redesign progress log

Brief: `docs/design/redesign-brief.md` (byte copy of the owner's file, SHA-256 `d1e03094…b054`). Reread the relevant
sections at the start of every milestone and after any context reset.

## M0 Baseline — done 2026-11-30

- Branch `redesign/worldline` created locally from `ce58972`. No commits (default: none allowed).
- Report: `baseline-report.md`. Inventory: `interaction-inventory.md`.
- Decisions: captures use a new opt-in spec `apps/web/e2e/redesign-capture.spec.ts` (seeds two disposable local jobs);
  contact sheets from `apps/web/scripts/contact-sheet.py` (Pillow, layout review only).
- Open: Firefox/WebKit browsers not installed (owner approval to download asked); Lighthouse not run; AC-03 Go tests not run.

## M1 Direction and proof — in progress

- Trace scene model: `apps/web/src/features/trace/model/` (`judge.ts` classify mirror, `canonical.ts` run + moments +
  late-report choices, `scale.ts` piecewise time scale, `geometry.ts` layout). 20 unit tests pass.
- Built (throwaway, removed after G1): build-gated route `apps/web/src/app/proto/[slug]` (`CLUSTERX_PROTO=1`; 404
  otherwise) with three home compositions (v1, v2, v3), Move the late report (late), job dossier on labeled fixtures
  (job), marks/type/color/orange check (marks), raw WebGL2 spike (gl). Draft tokens in `proto/proto.css`.
- Shipped-path code started: `features/trace/svg/trace-svg.tsx`, `features/trace/controls/story.tsx`,
  `features/trace/stage.tsx`, `features/trace/adapters/from-job.ts` (4 adapter tests).
- Public-only Playwright config `playwright.public.config.ts` (labeled public-only) and prototype spec
  `e2e/redesign-proto.spec.ts` with first-screen box checks.
- ADR-0007 proposed. Copy diff, defects and change requests started.
- M1 checks (normal build): lint 0, typecheck 0, unit 160 passed, build 0, Chromium e2e full stack 213 passed / 0 failed
  (`m1/*.log`). `/proto/*` answers 404 in a normal build. Prototype first-screen checks 36/36 (public-only).
- **Stopped at G1** (`g1-review.md`). Waiting for the owner. Next after approval: remove `/proto`, rewrite R2 section 9,
  start M2 (tokens, fonts, assets A-01 to A-04, components).

## G1 — approved 2026-12-01 (owner: "Approve V1")

- `/proto` route and `e2e/redesign-proto.spec.ts` removed. `playwright.public.config.ts` now targets public specs.
- Calls made under "make every other call yourself": mark C goes forward; orange stays on the running badge.

## M2 System — done 2026-12-01

- Tokens: `packages/ui/tokens/tokens.css` rewritten as primitives (`--p-*`), semantic roles and component tokens; old
  names kept as marked migration aliases (remove by M9). Theme regenerated; token test passes.
- Fonts: Archivo and Martian Mono self-hosted, metric-matched fallbacks, only Archivo preloaded; seven old files removed.
  Font transfer for a public page: 90,104 B (Archivo) plus 38,492 B (Martian, when code shows) = 128,596 B, under 140 KB.
- Styles: `packages/ui/src/styles.css` split into seven files under `styles/`; every existing selector kept.
- Assets A-01 to A-04 built by scripts (`scripts/icons.mjs`, `wordmark.py`, `app-icons.mjs`/`.py`); manifest at
  `docs/design/assets/manifest.md`. Mark revised three times at the owner's request; owner approved ("Mark is good").
- Guards: `src/__tests__/design-guards.test.ts` (no raw colors outside tokens; glyph coverage). Contrast tool ported:
  56/56 required pairs pass (`m2-contrast.md`), injected into `brand-and-tokens.md`.
- Gate: lint 0, typecheck 0, unit 416 passed, build 0, Chromium full stack 213 passed / 0 failed (`m2/e2e-chromium.log`),
  captures 26 views at 390 and 1440 (`m2/contact-*.png`). Fixed during the gate: D-16, D-17, D-18.
- After the final e2e run, two CSS-only fixes landed (topology node rules, sub-label size); the build and the Overview
  capture were rerun, the full suite was not.
- Open: `docs/design/brand-and-tokens.md`, `component-specs.md` and `motion-and-assets.md` still describe the old
  direction apart from the injected contrast table; rewritten by M9 (maintenance). Firefox/WebKit NOT RUN.
- Next: M3, trace P0 (full model, SVG, camera, controls, text alternatives, collision tests, real-data adapter).

## M3 Trace P0 — done 2026-12-01

- Model: label placement by candidates against every mark (`model/collide.ts`, `model/text-box.ts` with real font advances), per-step now lines (`stepNow`), time axis cut at events, `LATE_LAYOUT` for the late-report stills.
- Moments carry what the database records and what the handler must do; `text/steps.tsx` renders the eight steps with `#moment-*` anchors. Controller: throttled live region (title plus one sentence, at most every 2 s), `trace:goto` step API for the M4 read-through, listeners kept under reduced motion.
- S3: `adapters/from-job.ts` (scene, cut axis, skew-proof countdown, state sentence) and `svg/job-trace.tsx` (roving focus, table-highlight hooks, `useLeaseCountdown`). Recorded rejections (P1) left for M6/M8.
- Trace styles restored as `features/trace/trace.css` (no page imports it yet; M4 does).
- Gate: lint 0, typecheck 0, unit 487 passed (86 trace tests), build 0, Chromium full stack 213 passed / 0 failed. Rendered stills reviewed in Chromium: `m3/w-*.png`, `m3/t-*.png`, `m3/late.png`.
- Not yet: browser-level collision check and first-screen check on the real home page (M4); motion frames on a real page; WebGL (M8). Firefox/WebKit NOT RUN.
- Next: M4 home (section 6.1), including Move the late report and stills A-08.

## M4 Home — built 2026-12-01 (G2 review pending)

- Home rebuilt on the V1 composition (`app/(public)/page.tsx`, `features/home/`): hero against the S1 stage, the eight steps with a pinned read-through, Move the late report, the promise ledger, five layers as a flat cross-section, Run it, nine questions with a lane navigator, the close. The Atlas component files were removed (`features/atlas.tsx`, `atlas-svg.ts`); the old `home.css` stays for /architecture and /demo until M5/M7.
- One stage per size so figure text never renders under 13 px: 1440 units from 1280 px, 880 units (`STAGE_MEDIUM`) from 768 px, tall 358 units from 390 px, tall 320 units (`TALL_NARROW`, staggered names) below. Late-report stills: 880-unit wide from 1024 px (full width below 1360 px), tall below.
- Read-through (`controls/read-through.tsx`): pins only at 768 px or wider, 700 px or taller and stage at most 60 percent of the window; a thin reading line under the pinned stage writes the step; the stage reports every step (`trace:step`) and the current block gets `aria-current="step"`. Unpinned and phones: one still per block from a shared `<use>` source.
- Move the late report: native radio group (client) beside server-rendered stills; without script all five answers, codes, sentences and stills read in order.
- Performance (stand-in for Lighthouse, which needs a download the owner has not approved; Chromium, 4x CPU, median of 3, `perf-m4-before.json` / `perf-m4-after.json`): LCP 124 to 156 ms at 1440x789, CLS 0.003 to 0, long tasks 2 to 9 ms, HTML 25 KB to 51 KB compressed (394 KB raw: four stage sizes, five late scenes in three sizes; the RSC payload repeats server output). Scripts 175 KB to 174 KB.
- Decision (brief 6.1 row 6, capture rule): "Inspect a real run" is hidden until M6. The capture must show the redesigned job detail from a real stack; the current console is not the redesigned one, so showing it as current would break the rule. Real capture NOT RUN at M4.
- Visual review: T2 widths 320, 360, 390, 768, 1024, 1440, 1920 at first screen, full page and the climax (`m4/shots/`); sampled frames of one full run from the cut button, 2 per second (`m4/frames/`, `m4/run-contact.png`): plays in about 13 s, climax holds, camera returns. Break-it pass (rapid Play, Step, Reset, Cut; reset mid-run; scroll during Play): state stays consistent, no console errors. Findings D-22 to D-36.
- Firefox/WebKit NOT RUN (download not approved). Real Safari/iOS/Android NOT RUN. AC-03 Go tests NOT RUN.
- Gate (final build): lint 0, typecheck 0, unit 542 passed, build 0, Chromium full stack 229 passed / 0 failed / 93 opt-in skipped (`m4/e2e-chromium.log`), home browser checks 16/16 (`e2e/home.spec.ts`). Public-only config: `demo-isolation` fails there because that config serves on `localhost:3300` and the trap expects the main config's origin; it passes on the full stack.
- Open: D-23 (header inset, M5), D-33 (empty band at 1024), D-34 (320 names at the edges). Nothing committed.
- Next: M5 public pages (architecture, docs hub, the seven docs, changelog, sign in, not found and errors) and the shared public frame.

## M5 Public pages — built 2026-12-02 (parts open, see below)

- Shared frame: header and footer on the 1600 px page frame (fixes D-23); the header hairline appears only once the page has scrolled; the release status line is set in mono like a log entry.
- Trace model: a cancel request caps the lease (E9), canceled and failed end caps, lane outages, two-line answer codes, answer codes placed first, now lines never pass the next recorded event and start below the version labels. Seven scripted failure runs and a cancellation run (`model/failures.ts`), refusal codes from the classify() mirror.
- /architecture: flat S2 cross-section in HTML (A-07) with what crosses each boundary and which credential; workers sit below the coordinator, so no wire joins a worker or the browser to PostgreSQL; "Show a flow" marks hops (a cut). Lifecycle diagram and table from one transition list (A-09), checked against state-machine.md. Four path stills (claim, renewal, recovery, cancellation); trade-offs paired gain with cost; sources as marked external links.
- Docs: hub map with pinned pages (pointer-only), list as the real navigation, "Running it safely" shelf. Figures (A-10): two signals (workers), seven-case field guide (reliability, linked from the failure table), topology plan with verified and not-yet-verified zones (deployment), trust map (security), lifecycle, two signals and the five late answers (concepts). Quickstart runbook rail; expected-output blocks now look different from commands. Raw HTML in Markdown stays blocked; figures come in by heading id.
- Changelog on a dated spine (dates only where the source states them); sign-in gate with a still at moment 3 and an offline outcome; 404 open end with the missing path filled in after mount; route error as a fault report with a copyable request ID.
- Share images A-05: 12 routes, 28 to 93 KB, rendered by `scripts/share-images.mjs`; metadata only when CLUSTERX_APP_ORIGIN is a public https origin (none is configured, so built HTML carries none).
- Gate: lint 0, typecheck 0, unit 613 passed, build 0, Chromium full stack 246 passed / 0 failed / 93 opt-in skipped (`m5/e2e-chromium.log`). Public-only run: 106 passed; `demo-isolation` fails only under the public config (origin quirk, passes on the full stack).
- Visual: T2 captures of all M5 routes at 320, 360, 390, 768, 1024, 1440, 1920 (`m5/shots/`, contact sheets `m5/contact-390.png`, `m5/contact-1440.png`): no sideways overflow, no console errors. Findings D-36 to D-45.
- Open items finished on 2026-12-02: the Concepts glossary highlight (D-42), the API reference sheet (D-43) and hub search on phones (D-44). Final gate: lint 0, typecheck 0, unit 619 passed, build 0, Chromium full stack 250 passed / 0 failed / 93 opt-in skipped; public-pages browser checks 21/21. Still for M6: the console route boundary that keeps the sidebar usable. Fault report captured by component test only (no route raises an error in a browser): browser capture NOT RUN. Firefox/WebKit NOT RUN. Nothing committed.

## M6 Console P0 — built 2026-12-02

- Job detail (Dossier): status, `handler@version`, copyable ID, the state sentence with a live lease countdown, the job trace at container width (close version labels merge into "vA–vB"), attempts with log tails, timeline, payload, result and error, and grouped details.
- Jobs with W3: 24 h, 7 d, 31 d and custom windows computed in database time; `window_inverted` and `window_too_wide` shown on the fields; the window is reused on every page and written to the URL. Phones get a Filters disclosure.
- Workers with W1 and W2: State filter (Online, Stale, Draining, Deregistered; no Revoked, CR-R1), list or graph view remembered per browser, graph of up to 12 workers or handler@version clusters, zoom, pan and arrow keys, summary with Open worker.
- Overview as the state board on the lifecycle layout; a short figure list; the topology panel is the fleet graph. Submit as the bench, with a request preview from the same validation. Worker detail as the station with slots and the W4 audit list. Observability, activity (audit axis), configuration (spec grid, two signals from `/config`), tokens (reveal dialog) and preferences (effect sentence). State figures A-06 (fence, open end, empty lane) and a console route boundary that keeps the sidebar.
- A-11: real capture of `/app/jobs/[id]` (job `01a23320-6ae2-7b22-a2f6-377a96baddff`, 2026-12-01T19:41:36Z, 1440 x 900 at 2x, UTC) in three crops of 50 to 58 KB; record in `apps/web/src/content/console-capture.ts`. Home row 6 "Inspect a real run" uses it with four margin notes in the gutter. A-12: the README now shows the 16:10 crop instead of the old interface.
- Gate: lint 0, typecheck 0, unit 668 passed, build 0, Chromium full stack 259 passed / 0 failed / 94 opt-in skipped (`m6/*.log`). New browser checks: `console-m6.spec.ts` (5), `console-jobs-window.spec.ts` (3), row 6 in `home.spec.ts`, W4 and storage checks added to existing tests (see test-changes.md).
- Visual: T2 captures of every route at 320, 360, 390, 768, 1024, 1440 and 1920 (`m6/shots/`, 203 files, UTC), contact sheets `m6/contact-console-390.png` and `-1440.png`. Findings D-46 to D-53; D-51 open.
- NOT RUN: Firefox and WebKit (browser download not approved); real-browser timing at 100 workers (the stack has 2 workers; jsdom render 1.6 ms); a sideways-overflow sweep of every console route at every width (only `/app/jobs` at 320 and the home row are checked). Earlier milestone shots were not rechecked for the time-zone leak (D-53).
- Left for later: compact page headers and the query sentence (P1, M8). Nothing committed.

## M7 Demo — built 2026-12-02

- Own frame: the banner and its meaning unchanged; a rail of the five screens with the operator or viewer switch beside the stage from 1024 px, wrapping chips above it below that; a standing note that times are UTC and nothing changes anything. Views are the finished M6 console views on fixtures; no mutation controls, no live indicator.
- Recovery replay as a flight deck (S4, P0): four readouts that change in place (job, worker A, worker B, budget), the caption, the transport (Step, Show all, Reset, step counter) and the timeline. Step count and attempt budget come from the data (`features/demo/replay-steps.ts`); the lease mark is on at most one worker and hands off A, nobody, B; the scripted last step stays labelled and now names `job_terminal`. No timers, no autoplay. At 1440 x 900 the whole deck fits one screen; on phones the readouts are two by two above the caption, the transport sits above the timeline, nothing is pinned. One DOM order at every width.
- Share image A-05 for `/demo` rendered again from the demo frame (`SHARE_ONLY=demo node scripts/share-images.mjs`), 34.4 KB.
- Gate: lint 0, typecheck 0, unit 674 passed, build 0, Chromium full stack 261 passed / 0 failed / 94 opt-in skipped (`m7/*.log`). After the gate, one CSS change (phone screen chips) and capture-spec scroll fixes: rebuilt (0) and the demo spec rerun, 10/10; the full suite was not rerun for that CSS-only change.
- Visual: T2 captures of every demo screen, job detail and the viewer job detail at 320, 360, 390, 768, 1024, 1440, 1920 (`m7/shots/`, 56 files, UTC), contact sheets `m7/contact-demo-390.png`, `-1440.png`. Findings D-54 to D-57.
- NOT RUN: Firefox and WebKit. P1 (scrubber and trace view) left for M8. Nothing committed.

## M8 Enhancements (P1) — built 2026-12-02

One item at a time, each with its fallback and tests:

| P1 item | Status | Fallback | Evidence |
| --- | --- | --- | --- |
| Jobs query sentence | PASS | Plain text from the URL filters | `query-sentence.test.ts` (3), `console-m8.spec.ts` |
| Links to a moment | PASS | Without script each "Copy link" is a plain `#moment-…` link; a blocked clipboard opens the link | `home.spec.ts` (2): the linked step shows at once and nothing plays for 2.6 s; copy; hash change |
| Recorded rejections (operators) | PASS, drawing proven by component test only | Off by default; on error the trace stays without them; text list beside the trace | `recorded-rejections.test.tsx` (3); `console-m8.spec.ts`: both categories requested for this job, rate-limit sentence, "No recorded rejections returned", viewers get no toggle. A real rejection on the stack: NOT RUN (the worker SDK stops cleanly on cancel, so the shared stack produces none; producing one needs a revoked or stale worker mid-run) |
| S4 scrubber and replay trace | PASS | Step, Show all and Reset remain | `demo-isolation.spec.ts` (aria-valuetext, keys, shared value with buttons, trace marks the current event, scripted step not drawn); axe passes |
| Shared chart cursor | PASS | Readouts show the latest bucket | `console-m8.spec.ts`: keyboard and pointer move one cursor across four charts; Escape clears |
| S2 separation and flow marker | PASS | Flat view below 1024 px and under reduced motion; hops marked without motion | `public-pages.spec.ts` (2): gaps grow, text upright and selectable, wires meet both layers, closes again; marker per hop in order, once |
| View transitions | PARTIAL: docs entry to title, job row to heading, demo screens PASS; doc Step direction CUT | Without support the change happens at once | `view-transitions.spec.ts` (3), `console-m8.spec.ts` |
| Failure field guide | Done in M5 | — | M5 |
| WebGL layer for S1 | CUT by the owner (2026-12-02) | SVG renderer only | A suitable context exists (WebGL2 with `failIfMajorPerformanceCaveat` opens in the app's browser on the Apple M4 GPU, and in headless Chromium on SwiftShader). Building it and the brief's quality gate (a fresh viewer, who may be the owner, must say what the depth means) need the owner's go-ahead |

- Gate: lint 0, typecheck 0, unit 684 passed, build 0, Chromium full stack 273 passed / 0 failed / 96 opt-in skipped (`m8/*.log`); public config: home, public-pages, view-transitions pass.
- Visual: T2 captures at seven widths (`m8/shots/`, 252 files, UTC), contact sheets `m8/contact-m8-390.png`, `-1440.png`.
- NOT RUN: Firefox and WebKit. P2 not started (only after every P1 passes or is cut). Nothing committed.
- 2026-12-02: the owner chose to cut the WebGL layer. S1 ships with the SVG renderer only (RD-15: documented cut). The container keeps `data-renderer="svg"`.

## M9 Hardening — 2026-12-02

| Check | Result | Evidence |
| --- | --- | --- |
| JS per route (gzip) | PASS. Public and docs at most 153.5 KB (limit 170); demo 179.2 (190); console at most 193.3 at `/app/workers/[id]` (205) | `m9/bundle-size.json` |
| CSS per route (gzip) | PASS. 25.6 KB on every public route; M0 was 14.9 KB, so the ceiling is 34.9 KB (never above 60) | `m9/route-weights.json` |
| Home HTML (gzip) | PASS. 50.7 KB; ceiling M0 18.8 KB + 40 KB = 58.8 KB | `m9/route-weights.json` |
| Fonts on a public page | PASS. 125.6 KB (limit 140), two files | `m9/route-weights.json` |
| Raster images | PASS. Each under 200 KB with width and height set | `m9/route-weights.json` |
| Lighthouse | NOT RUN (needs a download the owner has not approved). Stand-in, home at 4x CPU: LCP 132 ms (1440) and 160 ms (390), CLS 0, long tasks 4 ms | `perf-m9.json` |
| Run time | PASS. Trace controls answer under 100 ms; at 4x CPU no long task during the interactions; no frame loop or running animation at rest on four pages; DOM counters identical after 2 and 10 round trips (3,202 nodes, 461 listeners, 1 document) | `e2e/runtime.spec.ts`, `m9/runtime.json` |
| Console at 100 workers (real browser, M6 had NOT RUN) | Fleet graph ready p50 73.8 ms, p95 227.7 ms; to worker detail p50 63.3 ms; workers table of 100 rows ready p50 69.1 ms (2,229 DOM nodes). Jobs query through the BFF p95 4.6 ms; console route transitions p95 78.2 ms | `m9/console-perf-chromium.json` |
| Frame rate on real graphics hardware | NOT MEASURED | — |
| Field LCP, INP, CLS | NOT MEASURED (not deployed) | — |
| Accessibility | PASS for automated checks: axe on every route and state, 0 findings of any impact; added error, empty, recorded rejections, layers separated, replay mid-way, linked moment, cursor on, and forced colors. Screen-reader scripts S1 to S15: NOT RUN | `m9/axe.md`, `e2e/a11y-states.spec.ts`, `accessibility-plan.md` |
| SEO | PASS. `robots.ts` and `sitemap.ts` added; addresses only from a configured public origin (none is set, so the sitemap is empty and robots names no sitemap); `/login` not blocked; titles and descriptions unique on every public route; no metadata address points at localhost (local addresses appear only in documented commands) | `seo.test.ts` |
| Third-party requests | PASS. None on any public or console route | `e2e/runtime.spec.ts`, `e2e/console-m8.spec.ts` |
| Secrets | PASS. gitleaks on the working tree of every changed area: 0 findings | `m9/security/gitleaks-*.json` |
| Dependency audit | FAIL, existing before this work: 1 critical advisory, `cross-spawn` 7.0.6 (GHSA-ghv9-86vm-4v8m, Windows-only command injection) through dev-time `eslint`. The lockfile is unchanged by the redesign. Fixing it needs a pnpm override and an install: owner decision | `m9/security/pnpm-audit.txt` |
| osv-scanner, govulncheck | NOT RUN (osv-scanner sends the dependency list to an outside service; govulncheck is not installed) | — |
| SVG review | PASS. 3 SVG files: no script, event handler, foreignObject or outside reference | — |
| Motion audit | PASS after fixes. Matrix rewritten to match the code; a guard test fails any layout-property animation | `motion-and-assets.md`, `motion-guards.test.ts` |
| Old assets and aliases | Done. 66 token aliases removed (18 uses rewritten); stale Tailwind theme regenerated; old home capture `public/images/console-jobs.png` removed; `features/home.css` removed in M7; no unimported source file | — |
| Docs | Done. `trace-spec.md` replaces `execution-atlas.md` (now a pointer, since other lanes link to it); design `README.md`; motion matrix; screen-reader scripts S12 to S15; token note in `brand-and-tokens.md` | — |
| Other browsers | NOT RUN: Firefox and WebKit need a download the owner has not approved | — |

- Gate: lint 0, typecheck 0, unit 696 passed, build 0, Chromium full stack 281 passed / 0 failed / 96 opt-in skipped (`m9/*.log`). Visual: T2 at seven widths (`m9/shots/`, 252 files, UTC), `m9/contact-m9-1440.png`.
- Nothing committed.

## M10 Verification — 2026-12-02

- Owner-approved fix first: `cross-spawn` override (`pnpm audit` now clean).
- Final run, T3 (Chromium), state sheet, independent review (10 findings, all fixed), `verification.md`, `scores.md`, `final-report.md`. Defects D-67 to D-79 fixed. Evidence in `m10/`.
- Gate: lint 0, typecheck 0, unit 696, build 0, Chromium full stack 284 passed / 0 failed / 98 opt-in skipped; public-only config 126 passed with its 2 known config-only failures.
- Waiting for G2 (owner review). Nothing committed.

### Firefox and WebKit, approved and run 2026-12-02

- Browsers downloaded with the owner's approval. Full stack: Chromium 290 / 0, WebKit 290 / 0, Firefox 289 / 1 (D-81, open). T3 in both at 390 and 1440. Fixed D-82 to D-86. Nothing committed.

## G2: approved 2026-12-02 (owner: "Approve G2")

- Full suite on the approved version: Chromium 290 / 0, WebKit 290 / 0, Firefox 289 / 1 (D-81). Nothing committed: commit, push and merge each need the owner's own yes.
