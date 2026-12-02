# ADR-0007: Worldline web redesign

Status: **approved at G1** for direction (owner, chat, 2026-12-01: "Approve V1"); implementation in progress. Date: 2026-11-30. Lane: frontend (`apps/web/**`, `packages/ui/**`,
`docs/design/**`, browser tests). Brief: `docs/design/redesign-brief.md`. Starting commit: `ce58972`.

## Context

The owner's redesign brief replaces only the visual side of R2 section 9 (visual direction, tokens, typography,
layouts, component styling, public composition, motion matrix and budgets, and the Execution Atlas look). Everything
else in R2 stays binding, including the console graph requirements of section 9 (zoom and pan, clustering, detail
focus, a synchronized accessible list, and no stale picture that looks current after a reconnect).

## Decision (proposed)

1. **Direction "Worldline", composition V1** (headline column above a full-bleed stage). A job is drawn as a space-time trace: one lane per actor (PostgreSQL, Coordinator, workers),
   time left to right on wide screens and top to bottom on narrow ones. Orange (`#FF4F00`) means only "holds the
   current lease"; everything else is ink on white. The engine's refusal code is the largest type on the home page.
2. **One scene model, several renderers** under `apps/web/src/features/trace/`: a pure model (canonical run, eight
   moments, a mirror of `classify()` in `internal/store/lease.go`, a piecewise time scale and a layout), a server-rendered
   SVG renderer, a small client controller that only sets attributes, and an adapter from API data for the console.
3. **Fonts.** Archivo variable (wdth 62-125, wght 100-900) and Martian Mono variable (wdth 75-112.5, wght 100-800),
   both SIL OFL 1.1, taken from `@fontsource-variable/archivo@5.3.0` and `@fontsource-variable/martian-mono@5.3.0`
   upright Latin `wdth` files (90,104 B and 38,492 B) and self-hosted. This supersedes OD-17 (IBM Plex and Newsreader)
   for visual design only. Font packages are copied, not added as runtime dependencies.
4. **No new runtime dependency** so far. No GSAP or smooth-scroll library (brief default). WebGL is an optional P1
   layer decided at M8 under its quality gate.

## Temporary ownership used (brief section 1)

| Item | Use | When |
| --- | --- | --- |
| This ADR | Created | M1 |
| R2 section 9 | Rewritten (visual side only); the console graph sentence is kept verbatim; screenshots-must-match kept | 2026-12-01, after G1 |
| `package.json` / lockfile | Not changed | — |
| `.github/workflows/ci.yml` | Not changed | — |
| README screenshots | Not changed | — |

## Recorded differences and conflicts

- `CLAUDE.md` assigns web/design to Sonnet 5.5 high; this session runs Opus 5.5. The brief assigns the frontend lane to
  the session that runs it. Reported to the owner, not resolved here.
- R2 section 9 lists a cobalt accent and starting tokens; the brief replaces them. Non-visual R2 text is unchanged.
- Fixture defect D-01: demo job 2's attempt 1 `started_at` is later than its claim event; to be fixed in the fixture
  (web lane) at M7 with the demo, and reported in the copy diff.

## Consequences

- The home page, docs figures, console job trace and demo replay share one grammar and one source of story facts.
- Server-rendered SVG adds HTML weight; measured against the M0 baseline at M4.
- Removal: the redesign stays on branch `redesign/worldline` and can be dropped as one unit before merge.
