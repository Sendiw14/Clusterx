# Test changes (brief section 7: old check, new check, reason)

No existing test was deleted, skipped or weakened through M3. New tests:

| Milestone | File | What it proves |
| --- | --- | --- |
| M1 | `src/__tests__/trace-model.test.ts` | Trace rules (one lease at a time, only claim or renewal raise the band, renewal within half the lease, expiry not before the granted end, generation and attempt rise per claim, rejected calls change nothing, versions only increase); every late-report row and the deadline case against `classify()` |
| M1-M3 | `src/__tests__/trace-from-job.test.ts` | S3 adapter: only API facts, every attempt state and unknown values, active spans end at as_of, partial events, short spans, cut gaps with omitted time, countdown immune to a skewed browser clock, state sentence for every job state |
| M2 | `src/__tests__/design-guards.test.ts` | No raw colors outside tokens; glyph coverage of site, docs and OpenAPI text |
| M3 | `src/__tests__/trace-collision.test.ts` | RD-35 at model level: no line, band, cap, fence or button crosses text at rest or at any step's now line, both orientations, canonical and late scenes; labels stay on the stage; figure text at least 13 units |
| M3 | `src/__tests__/trace-stage.test.tsx` | Replacement for the Atlas checks: illustrative label and no "live"; keyboard Step to 8 of 8; Reset to 0; Play aria-pressed; cut button runs to the fence then stays unavailable with its reason; verdict at step 8; throttled live region; reduced motion plays nothing; outside step API never scrolls; eight text steps with anchors |
| M3 | `src/__tests__/trace-stage-size.test.ts` | Phone trace fits one screen with its controls; wide verdict band stays clear |
| M3 | `src/__tests__/trace-job-view.test.tsx` | Job trace: every item named, one tab stop, arrow keys, table highlight, no band or heartbeat; countdown calls onZero once |

To do when the Atlas is removed (M4): the Atlas checks in `e2e/behaviors.spec.ts` and `e2e/site.spec.ts` move to the new stage with checks at least as strong, recorded here.

## M4

Replaced (Atlas removed; each replacement keeps every assertion of the old test, on the S1 stage):

| Old test | New test | Notes |
| --- | --- | --- |
| `e2e/behaviors.spec.ts` "Atlas: labelled illustrative, no Live label, keyboard Step reaches 8 of 8 and Reset returns" | "S1 stage: labelled illustrative, no Live label, keyboard Step reaches 8 of 8 and Reset returns" | Steps now by keyboard (Enter) rather than clicks; the current block with `aria-current=step` contains "Fence"; no "live" in the stage |
| `e2e/site.spec.ts` "home: Atlas Play toggles by keyboard, Step and Reset work, nothing autoplays under reduced motion" | "home: S1 Play toggles by keyboard, Step and Reset work, nothing autoplays under reduced motion" | The old counter text "Step 1 of 8 · Admit" is checked as "Step 1 of 8" plus the current step block containing "Admit" |
| `e2e/site.spec.ts` "home: mobile menu …; Atlas diagram is replaced by the step list at 390" | "home: mobile menu …; the wide stage is replaced by the vertical trace and the step list at 390" | Both wide stages hidden, the visible stage is tall, heading visible |

Strengthened or added:

| File | What it proves |
| --- | --- |
| `src/__tests__/trace-collision.test.ts` | The off-stage label check now covers tall traces too (it was wide only). Added scenes: the 880-unit stage at every step, the 320-unit tall stage at every step and its late stills, the tall late stills without a cut button. Guard: the 1440-unit stage keeps the note on A's dashed line |
| `src/__tests__/trace-model.test.ts` | Every time a step heading states is a time in the canonical run |
| `e2e/home.spec.ts` (new) | First screen at 1440x789, 1366x650, 1280x720 at first paint, after the opening and with reduced motion (every required item inside the viewport, none overlapping, A's lease drawn); 390x664 (headline, note, cut button; the trace and its controls below the header; a pointer Step and a keyboard Reset never scroll). Browser collisions at every step at 1920, 1440, 1280, 1024, 768, 390 and 320 (getPointAtLength and getScreenCTM against text boxes padded 2 px; the cut button as a rectangle; caps against text), figure text 13 px or more, and the verdict clear of the hero copy. Late report: every choice by pointer and by keyboard with code and sentence, the stage keeps its step, still text 13 px or more at seven widths. Without script: still trace, no buttons, eight steps with stills, five answers with stills, nine questions. Read-through: pins on a tall window, reading position drives the step and `aria-current`, buttons write the same value and never scroll; no pin under 700 px tall or above 60 percent |
| `e2e/redesign-perf.spec.ts` (new, opt-in `REDESIGN_PERF=<label>`) | LCP, CLS, long tasks and transfer sizes for the home page; a stand-in while Lighthouse is NOT RUN |
| `playwright.public.config.ts` | Includes `home.spec.ts` |

Count note: `src/__tests__/design-guards.test.ts` runs its raw-color and glyph checks once per source file, so deleting `features/atlas.tsx` and `features/atlas-svg.ts` removed four generated cases (546 to 542 unit tests). No test was deleted or weakened.

## M5

| Change | Why |
| --- | --- |
| `e2e/site.spec.ts` architecture test: the `svg#arch-svg` role and description check is replaced by the same check on the HTML cross-section (`figure#arch-xs` with its labelled title and description containing "never to the database"), plus a new check that the only wires are browser-next, next-rest, client-rest, worker-grpc and coord-db, and that the lifecycle diagram and table have the same 12 transitions | The topology SVG is gone; the replacement checks more |
| `e2e/behaviors.spec.ts` sign-in echo test: `not.toContain("script")` became "the page text with the hostile query equals the plain page text", plus `not.toContain("<script")`, `"alert(1)"` and `"evil"` | The scripted still's required label "Illustrative, scripted" contains "script"; the new check catches any echo, not only that word |
| Added `src/__tests__/lifecycle.test.ts`, `trace-failures.test.ts`, `share.test.ts`, `error-page.test.tsx`; `trace-collision.test.ts` gains the failure runs, cancellation, the next-event rule; `e2e/public-pages.spec.ts` (links and fragments on every public page, SVG text 13 px or more at six widths, hub keyboard order, lifecycle and flow choosers, field guide, two tracks apart, deployment zones in grayscale, masked fields, changelog dates, 404 path, offline sign-in, header hairline) | M5 done-when checks |
| Added to `e2e/public-pages.spec.ts`: the Concepts glossary (keyboard and reading position drive the highlight, terms not drawn say so, pinning follows the S1 rules), the API reference sheet (every operation in the index with a working anchor, the filter, contract beside examples, closed disclosure on phones) and hub search first on phones | The three M5 items finished on 2026-12-02 |

## M6

| Change | Why |
| --- | --- |
| `e2e/console-jobs.spec.ts` activity test: `getByRole("table")` became `locator(".axis")` with the same assertions (rows, actions, masked details) | Activity is now the audit axis, not a table; nothing asserted was dropped |
| `e2e/console-workers.spec.ts`: the drain test also checks the drain request appears in the worker's W4 audit list after a reload; the viewer test also checks the W4 empty wording "No privileged events visible to your role." | W4 |
| `e2e/console-tokens.spec.ts` reveal test: also checks the secret is in no localStorage, sessionStorage, cookie or URL while it is shown | Brief: secrets never go into storage or URLs |
| Added `e2e/console-m6.spec.ts`: overview figures equal the latest `/metrics/overview` the page received; the submit preview's key and body are what the API stored (replay with the same key and previewed body returns the same job, 200); the State filter sends `status=active&liveness=stale&sort=name`; graph view is remembered across reloads, arrow keys move between nodes, Enter selects, "Open worker" opens it; configuration values equal `/config`; the preferences effect sentence follows zone and motion with no request sent | M6 done-when checks |
| Added `e2e/console-jobs-window.spec.ts` (W3, 3 tests), `src/__tests__/jobs-window.test.ts` (7), `fleet.test.ts` (15), `fleet-view.test.tsx` (9), `console-error.test.tsx` (2) | W1 to W3 and the console route boundary |
| Added to `e2e/home.spec.ts`: row 6 shows the real capture with date and commit, the right crop at 1440, 1024, 768 and 360, notes right of the image edge, level with it and not overlapping | Brief row 6: leader lines cross no text |
| `e2e/capture-a11.spec.ts` (opt-in) and `e2e/stack/stack.ts` (workers run with `TZ=UTC`) | A-11 capture; the worker log line had shown the machine's local offset |

| `e2e/behaviors.spec.ts` 320 px jobs test: opens the "Filters" disclosure with Enter before checking each filter is visible; labels matched exactly | On phones the filters now start closed behind one disclosure (brief 6.12); the test still requires every filter to be reachable, now also by keyboard, and no sideways scroll |

The submit check first compared the intercepted request body; Chromium does not expose a body sent as a `Request` object, so it proves the same thing through the API's idempotency rule (same key, other content would be 409). No test was deleted or weakened.

## M7

| Change | Why |
| --- | --- |
| Added `src/__tests__/replay-steps.test.ts` (5): one step per event plus one scripted step naming `job_terminal`; step count from the data; lease A, nobody, B, never both; attempts counted from events; no scripted step unless the job succeeded after a second worker | S4 P0 |
| Added to `e2e/demo-isolation.spec.ts`: the deck at 1440 x 900 (lease on at most one worker at each step, in order A then B; the caption names `job_terminal`; the deck fits one screen) and on a 390 phone (readouts two by two above the caption, transport above the timeline, nothing fixed or sticky, no sideways scroll) | Brief 6.7 and S4 |
| `e2e/redesign-capture.spec.ts`: demo screens added to T2; scrolls to the top before each demo shot | Evidence; a mid-scroll full-page shot repeated the sticky header |
| `scripts/share-images.mjs`: `SHARE_ONLY` filter; demo plate is the demo frame, cropped | Re-render one share image without touching the other eleven |

The existing replay test (Step by keyboard to "Step 7 of 7", scripted label, Reset, Show all, no network) passes unchanged. No test was deleted or weakened.

## M8

| Change | Why |
| --- | --- |
| Added `query-sentence.test.ts` (3), `recorded-rejections.test.tsx` (3); `e2e/console-m8.spec.ts` (query sentence, recorded rejections, shared cursor, job view transition); `e2e/view-transitions.spec.ts` (3); to `home.spec.ts` links to a moment (2); to `public-pages.spec.ts` S2 separation and marker (2); to `demo-isolation.spec.ts` the replay scrubber (1) | P1 items, each with its fallback |
| `playwright.public.config.ts` runs `view-transitions.spec.ts` | Public routes only |

No test was deleted or weakened.

## M9

| Change | Why |
| --- | --- |
| Added `e2e/runtime.spec.ts` (control response, 4x CPU long tasks, idle, round-trip counters, third-party requests), `e2e/a11y-states.spec.ts` (axe on states, forced colors), `src/__tests__/seo.test.ts` (4), `motion-guards.test.ts` (2); to `console-m8.spec.ts` third-party requests on console routes | M9 checks |
| `playwright.public.config.ts` runs `runtime.spec.ts` | Public routes only |
| `e2e/perf-console.spec.ts` (opt-in): the 100-worker test reads the M6 markup (fleet graph, lanes table) instead of the retired topology list | Its selectors targeted markup that no longer exists; same measurements |
| `e2e/screenshots-m6.spec.ts` (opt-in): writes its jobs capture to its evidence folder, not to `public/images` | The old home capture is retired |

No test was deleted or weakened.

## M10

| Change | Why |
| --- | --- |
| Added `e2e/capture-states.spec.ts` (opt-in state sheet) | T3 state sheet |
| Added to `demo-isolation.spec.ts`: the demo timing figure is styled; to `console-m8.spec.ts`: an unknown job is one not-found state; to `console-jobs-window.spec.ts`: an API `?created_after` error reaches the From field | Regressions for D-67, D-68, D-75 |

No test was deleted or weakened.

### Firefox and WebKit (M10)

| Change | Why |
| --- | --- |
| Added `e2e/layout-widths.spec.ts` (3 tests): every listed route at seven widths; the state board caption; the demo badge | RD-20 and D-82 to D-86 |
| `home.spec.ts` collisions measure the letters' own boxes | Firefox pads the box of SVG text by 2 to 3 px of empty space; in Chromium the letters' box equals the old one |
| `behaviors`, `home` and `public-pages` specs press Option+Tab in WebKit; one focuses the radio first | Safari's own defaults; `behaviors` now also checks that a link has focus |
| `home.spec.ts` Copy link uses the shared clipboard helper | Only Chromium grants clipboard permission |
| `demo-isolation.spec.ts` waits for each screen's heading | The screen change is a transition; before, a check could read the previous screen |
| `runtime.spec.ts`: the 100 ms check runs in every engine. CPU throttling and listener counts run in Chromium only (no such tool elsewhere); other engines compare element counts | These parts never could run elsewhere |
| `a11y-states.spec.ts`: one test became four, one per state | So the Firefox crash does not hide the other states |
| `console-m8.spec.ts` view transition test creates its own job | It failed on an empty stack |
| `redesign-capture.spec.ts`: Firefox images stop at 30,000 px | Firefox's limit |

No test was deleted or weakened.

## Toward 1.0 (2026-12-02)

| Change | Why |
| --- | --- |
| Added `e2e/inventory.spec.ts` (10): every interaction-inventory item that was marked manual, plus the draft cleared on sign-out and the many-jobs notice | RD-02, D-90, D-91, D-92 |
| Added `e2e/layout-rows.spec.ts` (2): each layout-table route shows its centrepiece at 1440 and 390 | RD-33 |
| `console-jobs.spec.ts` API-outcomes test waits out a 429 and resends; assertions unchanged | D-93 |
| `a11y-states.spec.ts` "recorded rejections on": **skipped in Firefox only** (`test.skip` with the reason) | **Owner approved 2026-12-02** ("Yes, skip in Firefox"). The axe scan crashes the Firefox tab (D-81). This is a real loss of Firefox coverage for that one state; Chromium and WebKit still run it |

Apart from that approved skip, no test was deleted, skipped or weakened.
