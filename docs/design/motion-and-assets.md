# CLUSTERX Motion Matrix and Asset Inventory

- Ticket: TASK-M2-FE-01, deliverable 6. Requirement IDs: FR-WEB-05, FR-WEB-07, NFR-A11Y-01, AC-22, AC-23.
- Inputs: MASTER section 9 motion budgets (hero 450 to 650 ms, editorial entrances 180 to 350 ms, hover and focus 120 to 180 ms, popovers and dialogs 160 to 240 ms, route changes 150 to 250 ms), `route-inventory.md` section 1.7 (M-* IDs), `tokens.css` (`--duration-*`, `--ease-*`).
- Status: **specified**. Values are starting values within the MASTER budgets; durations in the prototypes use the same tokens. No motion performance or reduced-motion run on real components has happened: **NOT RUN** except the prototype check in section 4.

## 1. Principles

1. Motion explains a state change (something appeared, something is being processed, something was refused). It is never decoration for its own sake and never loops without a reason.
2. Only `opacity` and `transform` animate (plus `stroke-dasharray` on the lease ring, `background-color` and `border-color` on hover). No width, height, top, left or box-shadow animation (no layout thrash).
3. Everything is interruptible: a new trigger reverses from the current value, never jumps.
4. Critical controls, focus movement, form submission and navigation never wait for an animation.
5. No parallax, no scroll hijacking, no autoplaying loops, no animated numeric counters in the console (numbers are authoritative and change instantly).
6. Easing: `--ease-out` (`cubic-bezier(0.2, 0, 0, 1)`) for entrances and state changes, `--ease-in-out` for pulses, `linear` for travelling tokens and the lease ring (time is linear).
7. Reduced motion is a first-class path: two sources, one result. (a) OS `prefers-reduced-motion: reduce`; (b) the app preference "Reduce motion: always" in `/app/settings/preferences`. The override can only add reduction, never force motion on. Under either, durations collapse to 0 ms (tokens), translate and scale are removed, state changes are still announced, no function is lost.

## 2. Motion matrix (rewritten at M9; matches the shipped code)

Motion that is not in this table is a bug. Every row collapses to an instant change under reduced motion, whether it comes from the system setting or the app's "Always reduce motion" (`html[data-rm="1"]`). Durations are tokens in `packages/ui/tokens/tokens.css`. Easing is `cubic-bezier(0.2, 0, 0, 1)` (`--ease-out`), or `cubic-bezier(0.4, 0, 1, 1)` (`--ease-exit`) for exits. Only transform and opacity animate in the DOM, plus short colour changes. `src/__tests__/motion-guards.test.ts` fails any transition or keyframe that moves a layout property.

| ID | Trigger | Element | Properties | Duration | Easing | Interruption | Reduced motion | Test |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S1-OPEN | Home stage first visible (not with a `#moment-…` link) | S1 stage: now line, camera, lane names, cut button | SVG camera transform, clip reveal; HTML labels by transform | Plays to moment 3 in at most 2.5 s, once | `--ease-out` | Any scroll, Pause, Step or a moment link stops it | No opening: the whole run at rest | `home.spec.ts` first screen and read-through |
| S1-STEP | Play, Step, Reset, Cut off worker A, read-through position | Same as S1-OPEN | Same; camera push-ins on the wide stage only | `--duration-beat` 600 ms per change; Play holds each step 2 s; the fence holds 1.8 s, then the camera returns | `--ease-out` | Latest action wins; leaving the tab or scrolling pauses Play | Instant steps; Play still works | `home.spec.ts`, `runtime.spec.ts` (under 100 ms to respond) |
| S1-LABELS | Camera change after the opening | Wide lane names; the cut button | transform only (`100cqh` / `100cqw` of the plot) | `--duration-beat` | `--ease-out` | Follows the camera | Instant | `home.spec.ts` collisions at every step |
| LATE | Choosing where the late report arrives | Late report still | None (a cut) | 0 | n/a | n/a | Same | `home.spec.ts` move the late report |
| S2-OPEN | "Separate the layers" (from 1024 px) | `/architecture` layer rows; a plane behind each layer | transform (rows translateY; plane rotateX 6 deg); wires opacity | 360 ms; wires 120 ms | `--ease-out` | A second press reverses from the current position | Button not offered | `public-pages.spec.ts` |
| S2-MARK | Choosing a flow | One fill per hop wire, in hop order | transform (scaleY), opacity | 480 ms per hop, once | `--ease-out` | A new choice restarts it | No marker | `public-pages.spec.ts` |
| VT-1 | Docs hub entry to its page | Entry title to the page h1 | View transition morph; the page root is a cut | 320 ms | `--ease-out` | Browser; clicks pass through | 0 s | `view-transitions.spec.ts` |
| VT-2 | Job row to job page | Row ID to the h1 ID | View transition morph | 320 ms | `--ease-out` | As VT-1 | 0 s | `console-m8.spec.ts` |
| VT-3 | Demo screen change | Demo stage | Crossfade (opacity) | 120 ms out, 180 ms in | exit then out | As VT-1 | 0 s | `view-transitions.spec.ts` |
| DIALOG | A dialog opens | `dialog[open]` | opacity, translateY 6 px to 0 | `--duration-overlay-in` 220 ms | `--ease-out` | Closing is instant | None | `console-a11y.spec.ts` dialogs |
| DRAWER | A drawer opens | `dialog.drawer[open]` | opacity, translateX -16 px to 0 | 220 ms | `--ease-out` | Closing is instant | None | `behaviors.spec.ts` menu |
| TOAST | A toast appears | `.toast-live` | opacity | 220 ms | `--ease-out` | Next toast replaces it | None | `console-*` specs |
| ROW | A reconciled snapshot changes a row | Table cells of that row | background colour fade | `--duration-highlight` 400 ms, at most once every 2 s | `--ease-out` | Next change restarts it | None | `console-stream.spec.ts` |
| PENDING | A request is in flight | Button spinner | transform rotate | 800 ms per turn while pending | linear | Stops with the request | Still | `console-*` specs |
| HOVER | Hover, focus, press | Links, buttons, rows, heading anchors | colour, text-decoration thickness, anchor opacity | `--duration-hover` 140 ms, press 100 ms | `--ease-out` | Immediate | 0 ms | design guards |
| CUR-1 | Pointer or arrow keys on an Observability chart | Cursor line, readouts on all four charts | None (a cut) | 0 | n/a | Latest input wins; Escape clears | Same | `console-m8.spec.ts` |
| NONE | Everything else: numbers, statuses, sorting, chips, form errors, live state, replay steps, query sentence | n/a | Instant | 0 | n/a | n/a | Same | `runtime.spec.ts` (no frame loop or running animation at rest) |

Retired with the redesign: M-HERO, M-SECTION, M-ROUTE, the Atlas token, node and ring motions, M-TOPO pulse, M-SKEL pulse and the M-CHART stale dim (skeletons and stale data no longer animate). Cut in M8: the doc Step direction and the WebGL layer.

## 3. Implementation rules

- Durations and easings come from tokens. Reduced-motion collapses durations to 0 in `tokens.css` and components remove translate and scale in the same media block and under `data-rm="1"`.
- Library: CSS first (transitions, keyframes, the native `dialog`, `View Transitions` only if proven). Motion (the library, 14.x) is allowed only where CSS cannot express interruption (the Atlas controller, if proven necessary); no library is justified for hover, overlay, reveal or skeleton.
- No `will-change` by default; no animation on elements outside the viewport; no animation continues after the tab is hidden.
- Reveal and hero animations must not change layout (transform and opacity only) so CLS stays at 0.
- Any element that fades in must be in the DOM and focusable before it is visible; hidden-by-opacity elements are never reachable by keyboard before they are shown.
- Server-rendered content is complete without JavaScript; the `reveal` class only applies once script has marked the document (`.js`).

## 4. Prototype evidence (what was and was not checked)

| Check | Command | Result |
|---|---|---|
| Reduced motion: running animations after load at 390 px, each of the six prototypes | `render.mjs` (Playwright, `reducedMotion: 'reduce'`, `document.getAnimations()`) | 0 running animations on all six (`docs/design/evidence/render-check.json`) |
| Hero, reveal and Atlas honored | Same, plus manual read of the CSS | Reveal and hero keyframes are disabled under `prefers-reduced-motion` and `data-rm="1"`; the Atlas controller places the token without travel and does not auto-play |
| Interruption, repeat mount, visibility pause on components | n/a | **NOT RUN** (no components exist yet) |
| Frame budget or long tasks | n/a | **NOT RUN** |
| Real `prefers-reduced-motion` across Chrome, Firefox, Safari, Edge | n/a | **NOT RUN** (only Chromium headless) |

## 5. Asset inventory

All assets are original to this repository or open-licensed. No raster image, stock photo, third-party illustration or third-party logo is used. Nothing here is fetched at runtime.

| Asset | Kind | Path | Source and author | License | Responsive export | Status |
|---|---|---|---|---|---|---|
| CLUSTERX mark | SVG | `docs/design/assets/mark.svg` | Original, authored in this repository | Apache-2.0 (repository license, OD-02) | Vector, 16 to 64 px; favicon and touch icon rasterized from this SVG at M7 | specified, done as SVG |
| Wordmark | Live text, 600 weight, 0.14 em tracking beside the mark | none (CSS) | Original | Apache-2.0 (the typeface carries its own OFL, below) | n/a | specified |
| Icon set (status glyphs and UI icons, 41 symbols plus the mark) | SVG sprite | `docs/design/assets/icons-sprite.svg` (generated from `prototypes/_src/sprite.html` by `tools/build-prototypes.mjs`) | Original geometry from primitive shapes, authored in this repository, 16 px grid, 1.5 px stroke | Apache-2.0 | Vector, rendered at 16, 20, 24 px | done in prototype; production sprite moves to `packages/ui` at M6 |
| Execution Atlas diagram | Inline SVG | in `prototypes/_src/home.html` (production: a component) | Original | Apache-2.0 | Vector; scrolls in region below 680 px; steps list below 480 px | done in prototype |
| Atlas legend glyphs | Inline SVG | `home.html` | Original | Apache-2.0 | Vector | done |
| Console topology and charts | Generated SVG | `prototypes/_src/shared.js`, `overview.html` | Original | Apache-2.0 | Vector | done in prototype (illustrative data) |
| Architecture diagram (`/architecture`) | SVG | not yet drawn | Will reuse Atlas shapes | Apache-2.0 | Vector plus text list | not started (route has no prototype in M2) |
| Console preview image on `/` | Raster (WebP or AVIF) | none yet | A capture of the shipped console at M7 | n/a | Required: 2 widths with `srcset`, fixed aspect box, alt text, caption naming the version captured | **blocked until M6/M7** (the prototype shows an HTML mock labelled illustrative) |
| Open Graph image | Raster | none | Generated at M7 from the mark and title | Apache-2.0 | 1200 by 630 | not started |
| IBM Plex Sans, IBM Plex Mono | Fonts (WOFF2, Latin) | not committed | IBM, upstream `github.com/IBM/plex` | SIL OFL 1.1 | Subset Latin, `font-display: swap` | licence **not re-verified this session**; files not committed (see `brand-and-tokens.md`) |
| Newsreader | Variable font (WOFF2, Latin) | not committed | Production Type, upstream `github.com/productiontype/Newsreader` | SIL OFL 1.1 | As above | same |
| Screenshots | PNG | `docs/design/screenshots/` | Rendered from the prototypes by `tools/render.mjs` (Chromium headless) | Apache-2.0 | 390 and 1440 px, full page | done; they show the system fallback faces, not Plex or Newsreader |

Icon inventory by purpose (all in the sprite, all with accessible labels where meaning is carried by the icon alone):

- Job states: scheduled, queued, running, retry, succeeded, failed, canceled.
- Worker states: online, stale, draining, deregistered (off), revoked.
- UI: lock, copy, check, search, menu, close, chevrons (down, right, left), external, info, alert, refresh, plus, minus, play, pause, step, reset, up, down, list, graph, filter, signal-off, dot, pause-bar, clock, arrows.

Rules: icons are decorative (`aria-hidden`) next to text; an icon-only control has an `aria-label`; no icon carries meaning alone. The mark has a title when used as a link target and `aria-hidden` inside the wordmark link that already has text.

## 6. M7 addendum (public site, docs, demo)

Status: implemented and tested on Chromium only. Source: TASK-M7-FE-01.

| ID | Where | What shipped | Reduced-motion result |
|---|---|---|---|
| M-HERO | Home hero | Title block unchanged (stagger 60 ms). The "Fig. 1" ledger plate no longer waits for JavaScript: it uses the same CSS keyframe with a 240 ms delay (`.hero-rise`). The first M7 Lighthouse run showed the plate, inside a scroll-reveal wrapper, as the mobile LCP element (4.1 s, 411 ms render delay), which is why | `animation: none`, content visible at first paint |
| M-SECTION | Home, architecture diagram | As specified (260 ms, once) | Final state at mount |
| M-ATLAS-* | Home Atlas | Unchanged from M3. Auto-play once at 60 percent visible, never under reduced motion | Verified: no auto-play, Play toggles by keyboard |
| (none) | Docs search popup, on-this-page highlight, copy button, docs menu drawer | No entrance animation. The current section marker changes instantly | n/a |
| (none) | Architecture topology SVG | Static. It does not animate; it carries a title, description, a layer list and a connections table | n/a |
| (none) | Demo recovery replay | Visitor-driven (Step, Show all, Reset). No timers, no auto-play, no animation | n/a |

No scroll hijacking: a wheel event scrolls the document by the native amount (tested). No animation library was added.

Asset inventory changes: the architecture diagram (`/architecture`) is now drawn as an inline SVG reusing the Atlas shapes (service block, chamfered worker, slotted store). The console preview image on `/` is still an HTML sample labelled "preview sample, not a capture of shipped software": a real capture is blocked until the console is connected to live data (M6).

## 7. Redesign M8 addendum (P1 motion)

| ID | Trigger | Element | Properties | Duration | Easing | Interruption | Reduced motion | Test |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S2-OPEN | "Separate the layers" button (from 1024 px) | `/architecture` cross-section rows; a plane behind each layer | transform (translateY per row, plane rotateX 6 deg); wires hidden (opacity) during the move and redrawn longer at its end | 360 ms | cubic-bezier(0.2, 0, 0, 1) | A second press reverses from the current position (CSS transition) | Button not offered; flat view | `public-pages.spec.ts` S2 tests |
| S2-MARK | Choosing a flow | One fill per hop wire, in hop order | transform (scaleY), opacity | 480 ms per hop, run once | cubic-bezier(0.2, 0, 0, 1) | A new choice restarts the run | No marker; hops still marked | `public-pages.spec.ts` (animations listed, then none running) |
| VT-1 | Docs hub entry to its page | Entry title to the page h1 (`doc-<slug>`) | View transition morph; root is a cut | 320 ms | cubic-bezier(0.2, 0, 0, 1) | Browser default; clicks pass through | 0 s | `view-transitions.spec.ts` |
| VT-2 | Job row to job page | Row short ID to the h1 ID (`job-<id>`), rendered at once from the route | View transition morph | 320 ms | cubic-bezier(0.2, 0, 0, 1) | As VT-1 | 0 s | `console-m8.spec.ts` |
| VT-3 | Demo screen change | The demo stage | Crossfade (opacity) | 120 ms out, 180 ms in | exit cubic-bezier(0.4, 0, 1, 1), enter cubic-bezier(0.2, 0, 0, 1) | As VT-1 | 0 s | `view-transitions.spec.ts` |
| CUR-1 | Pointer or arrow keys over an Observability chart | One cursor line and readouts on all four charts | none (a cut) | none | none | Latest input wins; Escape clears | Same | `console-m8.spec.ts` |

Cut: the doc Step direction (previous and next links). `Link transitionTypes` started no view transition in this build (Next 16.4.6, React 19.3.1), so those links stay cuts.
