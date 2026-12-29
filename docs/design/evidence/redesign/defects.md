# Defect log

Severity: blocker (broken, unreadable, unusable), major (clear design or usability fault), minor (polish).
Images under `m1/` unless noted.

| ID | Where | Severity | Finding | Status |
| --- | --- | --- | --- | --- |
| D-01 | Demo fixture, job 2 | major (data honesty) | Attempt 1 `started_at` (14 min before as-of) is later than its `claimed` event (19.5 min); attempt 2 has the same problem. A trace drawn from these fields would put the claim after the start. | Open, fix in fixture at M7 (copy diff) |
| D-02 | S1 stage, wide | major | Under the push-in camera, `v1` slid under the PostgreSQL lane name. | Fixed: names sit on a solid paper block wide enough to cover the gutter |
| D-03 | S1 stage | minor | Renewal jump hard to see at 26 units of band height. | Fixed: band 38 units |
| D-04 | S1 stage | minor | Fence bars too small to read as a fence at rest. | Fixed: 40 by 9 units with hatching |
| D-05 | Proto V1 at 1366x650 | major | Cut button and Worker B below the fold (first-screen rule). | Revised composition; see `m1/first-screen.jsonl` |
| D-06 | Proto V2 at 1366x650 and 1280x720 | major | Headline and CTAs below the fold. | Revised: headline in the stage's clear band |
| D-07 | Proto CSS | minor | Global `.side` (console sidebar, `min-height: 100vh`) leaked into a prototype class. | Fixed by renaming; M2 must scope component classes |
| D-08 | S1 stage, wide climax | minor | `v1`/`v2` labels partly under the PostgreSQL name block during the 1.12 push-in. | Fixed M3: a solid gutter column sits behind the names during push-ins |
| D-09 | S1 stage, phone | minor | PostgreSQL column name touches the left edge. | Fixed M3: phone stage keeps the page gutter (margin) |
| D-10 | S1 stage, phone | major | The "now" line passes under the cut button at steps 4 to 8. | Fixed M3: each step's now line moves forward until clear (stepNow); covered by trace-collision.test.ts |
| D-11 | Late report prototype | blocker | Second trace's lanes crossed the radio labels; trace text rendered near 8 px. | Fixed: column-sized geometry, clipped to its column, lane names in the still |
| D-12 | Proto V3 | blocker | Lanes ran through the headline column; attempt label hit the cut button. | Fixed: lanes clipped at the column edge; attempt label above the band |
| D-13 | Proto V2 | major | Opening never played (`display: contents` root has no box for IntersectionObserver). | Fixed: observe the plot |
| D-14 | Proto marks sheet | minor | Global `.badge` leaked uppercase mono into state pills. | Fixed by renaming; M2 scopes component classes |
| D-15 | Mark A-01 | major | Owner asked to try again after the first M2 render: it read as a letter "M" with a bar. Iteration 2 joined the two leases; iteration 3 merged the teeth at stroke 2.5. | Revised: stroke 2, claim rise, two teeth, long fall to zero, gap, new rise on a second line (`m2-mark-sheet.png`) |
| D-16 | Console Overview topology | major (pre-existing at `ce58972`, visible in M0 captures) | Node rules needed a `.topo` ancestor the Overview panel lacks, so nodes rendered as solid black blocks with invisible text. | Fixed in M2 (rules also match `.topo-view`); the panel is replaced by the W1 worker graph in M6 |
| D-17 | /docs at 320 px | major | "Documentation" at width 118 overflowed by 1 px. | Fixed: display roles drop to width 100 under 480 px |
| D-18 | Status pill, running | major (contrast) | Orange glyph on signal-tint is 2.96:1, under 3:1. | Fixed: running pill on paper with an edge border (3.30:1) |
| D-19 | Trace labels (model) | major | The new collision test found crossings the G1 images hid: notch labels inside coordinator links, attempt labels on B's links, the code label on a link and on "lease expired" in late scenes, now lines through labels. | Fixed M3: candidate placement against every line, band, cap, fence, button and label; time axis cut at events |
| D-20 | Late-report stills | major | job_terminal and stale_attempt ran off the 880-unit still (placement fell back silently). | Fixed M3: tail room after the refusal; the test now fails any label off the stage |
| D-21 | S1 live region | minor | First announcement was delayed 2 s (throttle clock started at 0). | Fixed M3 |
| D-22 | Home hero at 1440 | blocker | During a push-in the D-08 gutter mask covered the hero copy where the stage tucks under it (note text and the quickstart button half hidden). | Fixed M4: the mask starts below the verdict band |
| D-23 | Public header at 1440 | minor | The header's inner width is narrower than the hero's, so the logo sits at 80 px while the headline starts at 48 px. | Fixed M5: shared frame |
| D-24 | S1 figure text, 768 to 1279 px and under 390 px | major | The 1440-unit stage scaled text to 8 to 12 px; the 358-unit tall stage to 10.4 px at 320. | Fixed M4: an 880-unit stage from 768 px and a 320-unit tall stage under 390 px, each checked at every step |
| D-25 | Trace labels (stage and console job trace) | major | The base `.meta` and `.code` classes overrode the SVG `font-size` attribute, so 15-unit labels rendered at 13 px. | Fixed M4: inline font-size on trace text |
| D-26 | Phone home at 390 | major | The tall "gen 2" label ran past the stage edge; the page was 426 px wide. | Fixed M4: labels must stay inside the stage in both orientations (test extended) |
| D-27 | Phone stage | major | Tall lanes ran on down the whole page. | Fixed M4: lanes stop at the stage's bottom edge |
| D-28 | Phone hero | major | The lead kept its desktop grid column and wrapped one word per line. | Fixed M4 |
| D-29 | Home HTML size | major | 588 KB raw (59 KB compressed): every stage size and still was drawn in full, and repeated in the RSC payload. | Reduced M4 to 394 KB raw, 51 KB compressed: step stills share one `<use>` source, static stills carry no controller attributes, strokes set in CSS. Remaining cost recorded in progress |
| D-30 | Step stills | major | Through `<use>` the clone lost its styles (bands and leases black). | Fixed M4: the symbol carries the trace class |
| D-31 | Tall verdict at 320 | major | `job_terminal` at verdict size overflowed the window. | Fixed M4: size capped by width, breaks after underscores |
| D-32 | Climax at 1024 | major | With the band tucked under the copy, the verdict overlapped the calls to action. | Fixed M4: no tuck on the 880-unit stage; a browser test checks verdict against the hero copy at every wide width |
| D-33 | Home at 1024 | minor | About 150 px of empty band above the lanes (the verdict's place). | Open: accepted for now; revisit at M9 |
| D-34 | Home at 320 | minor | The staggered lane names touch both screen edges. | Open: M9 polish |
| D-35 | 880-unit stage push-ins | major | Push-ins centred on the moment slid early labels under the gutter mask ("tion 1", "/1"). | Fixed M4: push-ins on that stage anchor at the trace start |
| D-36 | Climax at 1024 | major | The push-in to the fence on the 880-unit stage cut `job_terminal` at the window edge; the collision test did not check text leaving the window. | Fixed M4: no climax push-in on that stage; the browser test now fails any figure text outside the window |
| D-37 | 880-unit step 6 still and stage | major | The Recover now line slid past v6, so step 6 already showed the commit. | Fixed M5: a step's now line never passes the next recorded event (test added) |
| D-38 | Wide figures | minor | Every wide still carried the empty verdict band. | Fixed M5: figures drop it; only the stage keeps it |
| D-39 | Lifecycle diagram | major | Edges into canceled crossed queued and running. | Fixed M5: canceled moved above the main row |
| D-40 | /architecture at 390 | major | Long source paths pushed the page 83 px wide. | Fixed M5 |
| D-41 | /login at 768, /architecture at 1024 | major | The sign-in still and the path stills scaled text to 6.5 and 10.9 px. | Fixed M5: stacked below 1024 and 1280 px; a browser test checks all SVG text on every public page at six widths |
| D-42 | /docs/concepts | major | The glossary highlight (term and figure highlight each other, pinned under the S1 rules) was not built. | Fixed M5: quick links to every term; from 1440 px a trace beside the terms highlights what the focused link or the term in reading position names, says when a term is not drawn, and pins only at 700 px tall or more with the figure at most 60 percent of the window. The lane navigator stays above it |
| D-43 | /docs/api | major | Not reworked into the reference-sheet composition. | Fixed M5: an endpoint index of every operation with a client-side filter (open on wide screens, a closed disclosure on phones); each contract beside its examples from 1280 px, examples after it on phones. Notices, served stamps and executed markers kept; no roles added |
| D-44 | /docs on phones | minor | Search sat in the Docs menu drawer, not first on the page. | Fixed M5: below 1024 px the hub shows search first; `/` focuses whichever search is visible |
| D-45 | Share image, home | minor | First crops cut a label at the edge. | Fixed M5: crop moved past it |
| D-46 | A-11 capture | major | The worker's log line showed the capture machine's local offset (+05:30) in a public image. | Fixed M6: stack workers run with TZ=UTC; recaptured |
| D-47 | Job trace | major | Version labels for close events overlapped (`v12`). | Fixed M6: close labels merge into "vA–vB" (test added) |
| D-48 | Job trace | minor | A short span's duration label ("4 ms") sat on the attempt line. | Fixed M6: drawn above the line |
| D-49 | Overview state board | minor | Edges stopped short of the node boxes. | Fixed M6: nodes take the box height |
| D-50 | Submit at 1440 | major | The request preview overflowed its column. | Fixed M6 |
| D-51 | Home row 6 on phones | minor | The 4:5 crop cuts the trace before attempt 2, but the second note mentions attempt 2's square. | Fixed at G2: the note no longer names it, and the payload note shows only beside the wide picture |
| D-52 | Overview state board below 1024 px | major | The wide layout's inline box sizes also applied to the phone list, so nodes were about 30 px wide and their text spilled out. | Fixed M6: box sizes are CSS variables used only from 1024 px |
| D-53 | Redesign captures | major | Evidence shots showed the capturing machine's time zone. | Fixed M6: the capture spec runs in UTC; M6 shots recaptured. Earlier milestone shots not rechecked |
| D-54 | Demo rail at 1024 px and up | major | The selected "View as" radio drew ink text on an ink fill. | Fixed M7 |
| D-55 | Replay budget readout | minor | The number and "of 3 attempts used" split onto separate lines. | Fixed M7 |
| D-56 | Demo screen switch on phones | minor | One bordered strip broke across two lines with "Config" alone. | Fixed M7: separate wrapping chips |
| D-57 | Demo T2 captures | minor | Full-page shots taken after scrolling repeated the sticky header mid-page (capture only). | Fixed M7: scroll to top before each shot |
| D-58 | S2 separation | major | Tilting whole layers blurred their text. | Fixed M8: only a plane behind each layer tilts |
| D-59 | Doc Step links | minor | `Link transitionTypes` started no view transition (Next 16.4.6). | Cut M8: Step links stay cuts |
| D-60 | Root view transition | minor | Every navigation also cross-faded the whole page. | Fixed M8: root old and new have no animation |
| D-61 | Home stage lane names | major | They transitioned `top`, a layout property (brief: transform and opacity only). | Fixed M9: transform with `100cqh` of the plot, only after the opening; guard test added |
| D-62 | "Cut off worker A" button | major | It transitioned `top` and `left` with the camera. | Fixed M9: transform with `100cqw`/`100cqh` |
| D-63 | Tailwind theme | major | `theme.generated.css` was stale and still held the old brand (blue accent, IBM Plex); `bg-canvas` on the console root painted the old #F7F9FC. | Fixed M9: regenerated; classes moved to `bg-paper` |
| D-64 | Shared components | minor | Tailwind did not scan `packages/ui/src`, so the error icon's colour class never applied. | Fixed M9: `@source` added (CSS +12 B) |
| D-65 | Console perf (opt-in) | minor | The live-staleness measurement timed out once waiting for the "Jobs changed." notice and passed on rerun. The regular stream test passes. | Open: flaky measurement; watch at M10 |
| D-66 | Dependencies | major | `pnpm audit`: critical `cross-spawn` 7.0.6 via dev `eslint` (Windows-only). Existed before the redesign. | Fixed M10 with the owner's approval: 7.0.6 to 7.1.2 |
| D-67 | Demo configuration | major | The two-signals figure drew as black triangles: the demo layout did not import `docs-figures.css`. | Fixed M10 (test added) |
| D-68 | Job page, unknown ID | major | One missing job showed three error states (job, attempts, events). | Fixed M10 (test added) |
| D-69 | Jobs list offline before any data | minor | The notice said "Showing the last page you loaded" when nothing had loaded. | Fixed M10 |
| D-70 | Lease countdown (review #1) | major | A reload reset the countdown's send time while old job data stayed on screen; a failed reload kept the wrong countdown. | Fixed M10: the send time is recorded with the response |
| D-71 | Jobs list with a preset in the URL (review #2) | major | If the first request for database time failed, the list loaded forever. | Fixed M10: the failure shows with its request ID, and Retry starts over |
| D-72 | Workers page offline (review #3) | major | Offline, the graph and list still looked current. | Fixed M10: both say "Not live"; a resync refetches |
| D-73 | Evidence logs (review #4) | major (privacy) | Logs held absolute paths with the owner's local username. | Fixed M10: home path replaced with `~` in every text file under `docs/design` |
| D-74 | Overview workers (review #5) | minor | A "Next page" button did nothing; selecting a cluster added a second table. | Fixed M10: no pager when embedded; one list |
| D-75 | Jobs window errors (review #6) | minor | API errors on `?created_after` never reached the field. | Fixed M10 (test added) |
| D-76 | Recorded rejections (review #7) | minor | Unchecking during a load could turn the layer back on. | Fixed M10: stale loads are dropped |
| D-77 | State board links (review #8) | minor | Links opened the 7-day default though counts cover longer. | Fixed M10: links open 31 days and the caption says older jobs may not be listed |
| D-78 | Job trace partial record (review #9) | minor | `has_more` was ignored, so a long record looked complete. | Fixed M10: the caption says how many events are loaded |
| D-79 | Replay copy (review #10) | minor | It stated a lease generation the fixture does not record. | Fixed M10 |
| D-81 | Firefox, job page | major (test) | Six axe rules (`aria-allowed-attr`, `aria-conditional-attr`, `aria-prohibited-attr`, `label-content-name-mismatch`, `nested-interactive`, `target-size`) crash Firefox's tab on the job page. Without the scanner: no crash in 6 of 6 runs. Cause not proven. | Open as a browser issue. 2026-12-02: the owner approved skipping this one scan in Firefox only; Chromium and WebKit run it |
| D-82 | New job | major | Wider than the window at 390 px (446) and 768 px (793). | Fixed M10 (test added) |
| D-83 | Activity in Firefox | major | Long IDs made the page 417 px wide at 320 px. | Fixed M10 |
| D-84 | /docs/api | major | The endpoint index was cut off at 320 and 360 px. | Fixed M10 (test added) |
| D-85 | Overview state board | minor | The caption overlapped the Retry wait box. | Fixed M10 (test added) |
| D-86 | Demo badge | minor | "Demo data" spilled out of its pill in Firefox and WebKit. | Fixed M10 (test added) |
| D-87 | Job link in Firefox | unknown | A click on a job link did nothing once in a full run. 60 of 60 later clicks worked. | Open: not reproduced |
| D-88 | Home and README picture | major (data honesty) | The picture was taken before the "Show recorded rejections" option existed. | Fixed at G2: retaken |
| D-89 | Firefox, observability (under Playwright) | minor (test) | Reading the time-range `<option>` elements together with choosing one crashes the tab. Choosing alone, by `selectOption` or keyboard, did not crash (15 of 15). | Open as a browser issue; the new test no longer reads them |
| D-90 | New job, sign-out | major (privacy) | The saved job draft stayed in the tab after sign-out, against ADR-0006 section 6. Present before the redesign. | Fixed 2026-12-02 (test added) |
| D-91 | Docs search in Safari | major | Retry after a failed index load closed the box before the click landed. Present before the redesign. | Fixed 2026-12-02 (test added) |
| D-92 | Jobs list | minor | The "more than 500 jobs match" state of brief 6.21 was missing, and RD-16 was wrongly reported PASS. | Fixed 2026-12-02: shown past the tenth page (the API gives no total) |
| D-93 | Parallel tests | minor (test) | The API-outcomes test could hit the shared mutation rate limit (429). | Fixed 2026-12-02: it waits out Retry-After; assertions unchanged |
| D-94 | Demo tour test, Firefox on GitHub | minor (test) | The network-trap test timed out once (run 52586688073): after "Config" the "Jobs" screen never appeared. It clicked the next screen without waiting for the last change. Cause not proven. | 2026-12-30: the tour waits for each screen's heading, as the banner test does; assertions unchanged. Not yet run in a browser |
