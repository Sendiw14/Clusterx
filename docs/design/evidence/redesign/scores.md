# Score sheet (M10, self-review)

I scored my own work, so these scores prove nothing about quality; the owner decides at G2. The independent reviewer checked code and data honesty, not design. Anchors: 1 broken, 2 generic, 3 competent but could belong to any product, 4 specific and intentional with no major finding, 5 memorable. Images are in `m10/shots/` (`<view>-<width>.png`) and the contact sheets in `m10/`.

## Quick tests

| Test | Home (`public-home-1440`) | Console job (`console-app-jobs-id-two-attempts-1440`) |
| --- | --- | --- |
| First glance, about 5 s | The headline, then the orange lease ending on Worker A and the `job_terminal` fence | The state sentence "Succeeded on attempt 2. Attempt 1 failed.", then the attempt lanes |
| Swap: another tool's name | Does not fit: lanes named PostgreSQL, Coordinator, Worker A and B, and the fence on a late report, are this engine's story | Partly fits: the dossier layout is generic, but the trace and the lease vocabulary are not |
| Crop: no logo or name | Still recognisable from the trace | Recognisable from the trace and the sentence |

## Scores

| Item | Public | Docs | Console | Demo | Notes |
| --- | --- | --- | --- | --- | --- |
| Distinctiveness | 4 | 4 | 4 | 4 | The trace is the signature on every family; the console list views are the most ordinary part |
| Memorability | owner | owner | owner | owner | Needs a fresh viewer: can they say who finished the job and why A was refused? Left for G2 |
| Hierarchy | 4 | 4 | 4 | 4 | First glance lands on the intended focal point in the captures above |
| Typography | 4 | 4 | 4 | 4 | No figure text under 13 px (tested); no accidental display breaks seen at seven widths |
| Composition | 4 | 4 | 4 | 4 | Each route keeps its own composition; inventory rows not re-reconciled one by one (RD-33 NOT RUN) |
| Color discipline | 4 | 4 | 4 | 4 | Orange is the lease and the mark only; the M9 fix removed the old pale-blue console background |
| Motion | 4 | 4 | 4 | 4 | The matrix matches the code (guard test); no motion delays a control (runtime test) |
| Data honesty | 4 | 4 | 4 | 4 | Scripted figures labelled; recorded rejections never claim none happened; the replay no longer states a lease generation the fixture lacks; a partial event record is now stated |
| Consistency | 4 | 4 | 4 | 4 | One state badge and one error pattern; a missing job is now one state, not three |
| Small screens | 4 | 4 | 4 | 3 | Demo on phones: the "not live" banner takes most of the first screen (it must stay, but could be shorter). D-51: the 4:5 home crop cuts attempt 2 while a note names it |
| Console speed | — | — | 4 | 4 | All three task checks pass (below) |

Items below 4: Demo small screens (3), and Memorability (left to the owner). So RD-31 cannot pass without the owner.

## Console task checks (checked against the shipped code and the M10 captures; not walked through by hand)

1. **Why is a queued job not running?** 0 actions: the jobs list shows the unschedulable reason inline in the row ("No capable worker"); 1 action opens the job with the reason as a notice.
2. **More than one attempt, at 1440 × 900, without scrolling?** Yes: the state sentence and the attempt lanes are in the first screen (A-11 capture). The page says "Attempt 1 failed", never that the handler ran twice.
3. **Know what Cancel does before confirming?** Yes: the dialog states the consequence. For a running job: "Canceling asks the worker to stop; the job ends as canceled once the worker acknowledges or the lease expires. Work already done is not undone." `console-jobs.spec.ts` checks the dialog.

## After G2 (2026-12-02)

The demo notice now stacks on phones (191 px tall at 390 px wide, full text kept), so the screen buttons and the first panel fit on the first screen. My own re-score of Demo, small screens: 4. The owner has not re-scored it. Memorability is still unrecorded.
