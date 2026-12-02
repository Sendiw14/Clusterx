# Gate G1: direction and proof

Status: **approved 2026-12-01** by the owner in chat ("Approve V1"). Composition V1 goes forward. The owner did not
answer the Firefox/WebKit download question, so those browsers stay NOT RUN until approved. The `/proto` route and its
spec were removed after approval (sources kept outside the repository only as a scratch copy). Evidence: `m1/` (captures, `first-screen.jsonl`), `defects.md`, `copy-diff.md`, ADR-0007.

How to view: `CLUSTERX_PROTO=1 pnpm --filter web build`, then `NODE_ENV=production PORT=3300 node server.ts` in
`apps/web`, then open `/proto/v1`, `/proto/v2`, `/proto/v3`, `/proto/late`, `/proto/job`, `/proto/marks` and `/proto/gl`.
In a normal build every `/proto` page answers 404.

## Three home compositions (same story, same grammar, different composition)

| ID | Composition | Wide | Phone |
| --- | --- | --- | --- |
| V1 | Headline column above a full-bleed stage | Headline, note and CTAs on the left (8 columns), the sentence on the right; the stage rises under the sentence so its verdict band sits beside the left column | Headline, note, then the vertical trace |
| V2 | Trace first, headline in its clear space | The stage starts under the header; the headline is set in the band above the PostgreSQL lane, which is otherwise empty until the verdict; note and CTAs sit under the controls | Note above a condensed headline, then the vertical trace |
| V3 | Headline column, lanes off the right edge | 5:7 split; lanes start beside the headline and run off the right edge; the time scale is tighter (10.5 px per second) | As V1 |

First-screen results (Chromium, **public-only** config against a production build with `CLUSTERX_PROTO=1`; viewports
1440x789, 1366x650, 1280x720, 390x664; first paint, after the opening, reduced motion): **36 of 36 checks pass**
(every required element inside the viewport, no overlaps). `m1/first-screen.jsonl`, `m1/run.log`.
Side by side: `m1/g1-compare-1440.png`, `m1/g1-compare-1366-reduced.png`, `m1/g1-compare-390.png`.

## Recommendation: V1

- **Hierarchy.** First glance (self-check, about five seconds on `v1-1440x789-after-opening.png`): headline, then
  worker A's orange lease, then the black "Cut off worker A" button. That is the intended order. V2 lands on the trace
  first and its headline, squeezed into the band, reads weaker; V3 lands on the headline but its narrow trace
  (10.5 px per second) crowds the story and its lane labels.
- **Climax.** In V1 the verdict band tucks under the sentence column, so `job_terminal` appears beneath the headline,
  larger than it, without covering anything (`v1-run-step8-*.png`). V3 has the least room for the verdict.
- **Swap and crop tests** (self-checks): with the name removed, all three still read as this product, because the
  trace is the composition; V1 keeps the most of the trace on screen.
- Risk: V1 has the least slack at 1366x650 (the step-3 push-in was reduced from 1.15 to 1.1 to keep Worker B on screen).

## Decisions made in M1 that the owner should know

- **Opening frame vs first-screen rule.** The brief asks the first screen to show worker A holding its lease at first
  paint, and also asks the opening to play moments 1 to 3 from a frame set before paint. Both cannot start from an
  empty trace. Resolved: the pre-paint frame is moment 2 (v1, v2 and A's fresh lease drawn), the opening plays on to
  moment 3 and rests; without motion the whole trace (step 0) shows. Recorded here and in ADR-0007.
- **Camera.** Push-ins anchor at the PostgreSQL lane so the verdict band above stays clear; climax push-in is 1.12.
- **Orange as warning.** In color, running (orange tint, ink word) does not read as a warning next to retry wait (hold)
  and failed (fault); in grayscale the three differ by glyph and word. Recommendation: keep orange on lease graphics and
  the running badge, owner to confirm (`m1/marks-1440.png`).
- **Mark.** Recommend **C, tooth block**: at 16 px its single vertical second line still reads as "a new rise on a
  second line", while A and B blur their thin second stroke. To refine in M2 at 16, 32 and 180 px.

## Also shown at G1

- **Climax**: `job_terminal` in Martian Mono at 1.22 times the headline size, red (fault), in the band above the lanes,
  appearing in one cut at step 8; the fence holds and B's committed square does not move. Frames: `m1/*-run-step*.png`.
- **Move the late report**: five choices, native radio group, the answer at verdict size, one sentence, a second trace
  from the same renderer; without script all five read in order with stills. Codes come from the `classify()` mirror
  (unit tested: accepted, `lease_expired`, `stale_attempt`, `stale_attempt`, `job_terminal`; deadline case
  `deadline_exceeded`).
- **Job dossier on labeled fixtures** (S3 direction): state sentence, job trace to scale from events and attempts only,
  tables below.
- **Marks**: three variants at 16, 32 and 180 px, one and two colors, on light and dark.
- **Orange as warning**: running, retry wait and failed side by side in color and grayscale, with an ink fallback for
  running.
- **WebGL spike**: raw WebGL2, no library, real GPU context (ANGLE Metal, Apple M4) with `failIfMajorPerformanceCaveat`;
  depth = lease generation only. Spike quality is not judged; the layer is decided at M8.

## Open defects carried to M2 and M3

- D-08 (minor): under the climax push-in, `v1`/`v2` labels slide partly under the PostgreSQL name block.
- D-09 (minor): phone, the PostgreSQL column name touches the left edge (no gutter).
- D-10 (major, M3): the phone "now" line passes under the cut button at steps 4 to 8; the M3 collision test must cover it.
- D-01 (major, M7): demo fixture attempt start times.

## Not run or limited

- Firefox and WebKit: browsers not installed (download needs owner approval).
- Motion review is by sampled frames, not video; the owner should watch the run in a browser.
- Frame rate, screen readers, real devices: NOT RUN.
