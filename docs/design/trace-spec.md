# Trace specification

This replaces `execution-atlas.md` (the M2 Atlas grammar), which the redesign retired. The trace is the product's one figure. It draws a job's life as lanes over time. The same grammar appears in three places:

| Scene | Where | Data | Label | Source |
| --- | --- | --- | --- | --- |
| S1 story | Home stage, the eight steps, docs stills, sign-in still | The canonical scripted run (`model/canonical.ts`) and seven failure runs (`model/failures.ts`) | "Illustrative, scripted" on every scripted figure | `features/trace/` |
| S3 job trace | Console job page | The API's job, attempts and events, and recorded rejections for operators (P1) | None: it is the record | `features/trace/adapters/from-job.ts`, `svg/job-trace.tsx` |
| S4 replay trace | Demo, Recovery replay | The fixture job's events and attempts (P1); the scripted last step is not drawn | "Illustrative" in the demo banner and caption | `features/demo/replay.tsx` |

## 1. Lanes

- **S1:** PostgreSQL (`db`), Coordinator (`coord`), Worker A (`a`), Worker B (`b`), in that order (`LANES`). PostgreSQL holds the record, so versions (`v1`, `v2` …) sit on its lane only.
- **S3 and S4:** one Record lane of versioned events, then one lane per attempt, at most five (the most recent five).
- Wide scenes run time left to right. Tall scenes (`TALL_NARROW`, and below 768 px) run it top to bottom. S3 stacks by attempt under 768 px.

## 2. Marks

| Mark | Meaning | S1 | S3 / S4 |
| --- | --- | --- | --- |
| Notch with `vN` | A recorded event and its version | On PostgreSQL | On Record; close versions share one label "vA–vB" |
| Lease band | Lease time left (illustrative) | Yes, a separate layer labelled illustrative | Never: the API records no renewals |
| Attempt span | `started_at` to `finished_at`; an active one ends at `as_of` | As lease and work | Yes; very short spans get a minimum width and the exact duration in text above the line |
| End cap | The attempt's end: square succeeded, cross failed, circle-slash canceled, cut lease expired or deadline | Yes | Yes, from attempt state; an unknown state gets a neutral mark |
| Fence | A refused call and its code (`job_terminal`, `stale_attempt` …) | The late report at the climax; the five late answers | Recorded rejections only (P1, operators): on the attempt's lane, never on Record |
| Break | A long empty gap cut, with the time left out stated | Outages and cuts | Gaps longer than 10 min and 30 % of the run |

Refusal codes come from `model/judge.ts`, a mirror of `classify()` in `apps/control-plane/internal/store/lease.go`, checked in the same order. `trace-model.test.ts` and `trace-failures.test.ts` hold the two to the same answers.

## 3. Rules

1. Draw only what the data says. For S3, that means no renewals, heartbeats, sawtooth or guessed events. Unknown event types get a neutral notch and a name.
2. Scripted scenes say so in text near the figure. Real data is never labelled scripted, and scripted data is never called live.
3. Text in figures is 13 CSS px or more at every width. A figure is drawn at its container's width, or gets a narrow layout, before it shrinks. Answer codes longer than 13 characters break after their first underscore.
4. Labels never collide with each other or with marks. Codes are placed first. Optional labels move away from moments or drop out.
5. A step's now line never passes the next recorded event.
6. The trace has a text alternative: the eight steps (S1) and the attempts and event tables (S3). No fact lives only in the figure. In S3, focusing or hovering a trace item highlights its table row, and the reverse. Arrow keys move through the items; Home and End jump to the ends.
7. Lease countdown (S3): only for a running job with `lease_expires_at`. It is computed from `as_of` and `performance.now()`, never from the browser clock. At zero it says it is waiting for the server and refetches.

## 4. Motion

S1 moves only when the visitor asks (Play, Step, Cut off worker A, reading position), apart from the one opening, which runs once to moment 3. A `#moment-<id>` link opens at that step and plays nothing. The camera moves the SVG by transform. HTML labels follow by transform too, never `top` or `left`. S3 and S4 never animate. See the motion matrix in `motion-and-assets.md`.

## 5. Layouts

`model/geometry.ts`: the wide stage, `STAGE_MEDIUM` (880 units, for the 1024 to 1279 px stage), `TALL_NARROW` (320 units), and `LATE_LAYOUT` for the late-report stills. Step stills share one `<symbol>` source through `<use>`, which keeps the home page's HTML weight inside its budget.

## 6. Tests

| What | Test |
| --- | --- |
| Model, judge mirror, failure runs | `trace-model.test.ts`, `trace-failures.test.ts` |
| Label and mark collisions at every step and layout | `trace-collision.test.ts`; in the browser, `e2e/home.spec.ts` "trace collisions" |
| Real-data adapter (states, gaps, partial events, unknown values, clock skew) | `trace-from-job.test.ts`, `trace-job-view.test.tsx` |
| Recorded rejections | `recorded-rejections.test.tsx`, `e2e/console-m8.spec.ts` |
| Replay steps and trace | `replay-steps.test.ts`, `e2e/demo-isolation.spec.ts` |
| 13 px text everywhere | `e2e/public-pages.spec.ts` (SVG text on every public page at six widths) |
| Stage sizes and first screen | `trace-stage-size.test.ts`, `e2e/home.spec.ts` "first screen" |
