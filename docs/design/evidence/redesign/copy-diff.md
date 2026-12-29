# Copy diff (before and after, for owner review: RD-04)

Status: started at M1. Each row: where, before (at `ce58972`), after, and why. Meaning may tighten, never change.

## Late-report copy (brief section 2: must match the engine)

| Where | Before | After (proposed) | Why |
| --- | --- | --- | --- |
| Home Atlas, Fence caption (`features/atlas.tsx:15`) | "Worker A returns and reports a result for attempt 1. The fence rejects it: that attempt is stale. The committed result stands. The handler ran twice; the record was never overwritten." | "Worker A's late report is refused: job_terminal. The job is already finished. The handler ran twice; only one result was committed." (S1 moment 8, `trace/model/canonical.ts`) | The report arrives after B's commit; `classify()` answers `job_terminal`, not `stale_attempt` |
| Atlas diagram description (`atlas.tsx`, `atlas-svg.ts`) | "A late report from worker A is rejected because its attempt is stale." | "Worker A's late report reaches the fence and is refused with job_terminal, because the job is already finished." | Same |
| Atlas diagram label (`atlas-svg.ts`) | "stale report · fenced off" | Fence mark labeled `job_terminal` | Same; also drops a dot-joined label |
| Demo replay last step (`features/demo/replay.tsx:34`) | "…The fence refuses it because that attempt is stale; the committed result stands…" | To change at M7: "…The engine refuses it with job_terminal, because the job is already finished; the committed result stands…" (title "Late report from worker A: rejected" kept; a browser test expects it) | Same |

## Home hero (proposed at G1)

| Where | Before | After | Why |
| --- | --- | --- | --- |
| Hero sentence | "CLUSTERX runs every job at least once. Leases and fencing make sure a worker that vanished, and then came back, cannot overwrite what happened while it was gone." | "CLUSTERX is an open-source, self-hosted job engine. Leases and fencing keep a worker that vanished, and then came back, from overwriting what happened while it was gone." | Brief asks for one plain sentence saying what CLUSTERX is; "at least once" moves to the visible note |
| Hero note | "At-least-once, not exactly-once: a handler can run twice, so side effects need to be idempotent. The engine guarantees only that the database never records a stale result." | "At-least-once, not exactly-once. A handler can run twice, so make side effects idempotent." | Shorter for the first screen. **Open question:** the dropped second sentence ("The engine guarantees only…") must survive elsewhere on the page (planned: section 4, promises and non-promises) |
| Primary CTA | "Explore the demo" (filled) | "Read the quickstart" (outlined) and "Explore the demo" (underlined link) | Brief section 6.1; "Cut off worker A" is the only filled button on the first screen |
| Headline | "Jobs that outlive their <em>workers.</em>" | "Jobs that outlive their workers." | Italic accent word is on the do-not-ship list |

## Symbols not in the shipped font subset

| Where | Before | After | Why |
| --- | --- | --- | --- |
| Home pillar proof | "POST /jobs → 201 after commit" | "POST /jobs answers 201 after commit" | U+2192 is not in the Archivo or Martian Mono Latin subsets |
| Console job detail, events list (`features/job-detail.tsx`) | "lease expired → retry wait" | "lease expired, now retry wait" | Same |

## Home (M4)

| Where | Before | After | Why |
| --- | --- | --- | --- |
| Hero eyebrow | "Open-source distributed job engine · self-hosted" | Removed; "open-source, self-hosted job engine" moves into the lead | One sentence says what it is (brief 6.1); no dot-joined labels |
| Hero lead | "CLUSTERX runs every job at least once. Leases and fencing make sure a worker that vanished, and then came back, cannot overwrite what happened while it was gone." | "CLUSTERX is an open-source, self-hosted job engine that runs every job at least once. Leases and fencing keep a worker that vanished, and then came back, from overwriting what happened while it was gone." | Same facts; says what it is |
| Hero note | "At-least-once, not exactly-once: a handler can run twice, so side effects need to be idempotent. The engine guarantees only that the database never records a stale result." | "At-least-once, not exactly-once. A handler can run twice, so make side effects idempotent." | The stale-result guarantee moves to the ledger ("…is refused and never changes the job") |
| Hero calls to action | "Explore the demo" (filled), "Read the quickstart" | "Read the quickstart" (outlined), "Explore the demo" (link) | Brief 6.1: the cut button is the only filled button |
| Fig. 1 ledger table | Six timed rows (admit … late report rejected) | Removed; each fact is in the eight steps, now with its time ("at 0.4 s" …) | The stage replaces the plate |
| Atlas section and worker-failure timeline | Atlas header and caption; five timed steps | "The eight steps": each moment with what is recorded and what your handler does, plus "The recovery path is covered by tests, and a real worker kill was run locally (a benchmark and an independent audit drill), not on a reference host." and the closing "In this scripted run the handler ran twice, but only one result was committed…" | Every timeline fact kept: 30 s default lease (Claim), database clock and attempt budget (Expire), retry and attempt 2 (Recover), result with attempt and generation (Commit), refusal, diagnostic record and unchanged status (Fence) |
| Three pillars | Admission, Execution, Inspection cards with proofs | "What it promises, and what it does not": the same three groups as ledger lines, each linked to the doc section that backs it, beside seven non-promises taken from Reliability "Non-guarantees" | Brief 6.1 row 4 |
| Architecture list | Five layers with trust notes and evidence labels | Same text, as a flat cross-section | Labels kept verbatim |
| Console preview | Real capture of the jobs list | Hidden until M6 | Capture rule: the real capture must show the redesigned console |
| Quickstart heading | "Three workers on your machine." | "Run it" | Brief 6.1 row 7; the lead sentence kept |
| Questions heading | "What it does not promise." | "Questions" | The ledger now carries the non-promises; nine answers verbatim |
| Close | "Run it, break a worker, read the record." with "Quickstart" and "Read the architecture" | Same line with "Read the quickstart" and "Explore the demo" | Brief 6.1 row 9: both calls to action |

## Public pages (M5)

| Where | Before | After | Why |
| --- | --- | --- | --- |
| content/docs/workers.md, Timeouts section | (none) | "While a handler runs, the SDK renews its lease every half lease TTL (15 s with the default 30 s lease; the control plane sends the interval when the worker registers) and sends a heartbeat every 10 s by default. The two never mix: a heartbeat never extends a lease." | The two-signals figure needs it; sources: `workerrpc/server.go` RegisterResponse `RenewAfter = LeaseTTL / 2`, `config.go` heartbeat default 10 s |
| content/docs/security.md, role table | Three masked rows | Adds "Audit event `details` / Visible / Masked (viewers see privileged events only)" | Brief 6.4 names every masked field; source: `api/openapi.yaml` audit `masked_fields: [details]`, `docs/security/permissions.md` |
| content/docs/reliability.md, Failure modes | Row names as text | Row names link to their stills (`#case-…`) | The table is the field guide's index |
| /architecture | Eyebrow "Architecture"; topology SVG; two trade-off lists | No eyebrow; HTML cross-section; each gain paired with its cost (same sentences); lifecycle and four path stills added | Brief 6.2 |
| /docs | Guided first steps, core concepts and all-pages cards | Map, one list with the question each page answers, "Running it safely" shelf | Each doc link once in the body |
| /login | Eyebrow "Console access" | Removed | The page title says it |
| 404 | (no path) | "Nothing is published at <path>." | States matrix (brief 6.8) |
| Route error | "Something went wrong" (shared error state) | "This page failed to load." with the request ID large and copyable | Brief 6.8 |

## Console (M6)

| Where | Before | After | Why |
| --- | --- | --- | --- |
| Worker detail, draining notice | "…anything still running is then recovered through lease expiry and retried elsewhere." | "…renewals are then refused with worker_draining, and anything still running is recovered through lease expiry and retried only while its job has attempts left." | "Retried elsewhere" promised a retry even with no attempts left |
| /app/jobs header | Lead "Created in the last 7 days (default window; at most 31 days)." | Removed; the window sentence (`jobs-window`) says the window actually in use | The lead was fixed text and went wrong once the window became choosable (W3) |
| Job detail, lease details | "Lease generation" | "Generation" (inside the Lease group) | The group heading already says lease; the duplicate text also made a test ambiguous |
| /app/jobs, empty list | "No jobs yet" and "Jobs appear here after something submits one. …"; filtered: "…so an empty failed list is good news." | "No jobs were created <window>" with "Show the last 31 days" (unless already 31 days); filtered: the same text plus "Window: <window>.", and Clear filters keeps the window | W3: an empty list is about the window, not the system |
| Overview | KPI cards for every count | The state board carries the state counts; a short figure list keeps oldest queued, unschedulable and the three worker counts; raw-counts note | Brief 6.10; B3 (alerts) stays a change request |
| Home, row 6 | (hidden) | "Inspect a real run" with the A-11 capture, four margin notes and its date and commit | Brief row 6 |
| README | Two M6-era screenshots of the old interface | One A-11 crop (A-12) with its provenance | The old interface is no longer current |

## Demo (M7)

| Where | Before | After | Why |
| --- | --- | --- | --- |
| Replay, scripted last step | "…The fence refuses it because that attempt is stale; the committed result stands. The fixtures hold no record of this step, so it is scripted here…" | "…The job has already succeeded, so the control plane refuses the report with job_terminal and the committed result stands. The fixtures hold no record of this step; it is scripted here…" | Brief S4: after success the refusal is `job_terminal` (`judge.ts` order), not stale |
| Replay, claims | "Worker A takes the job: attempt 1, lease generation 1." | "Worker A takes the job: attempt 1. It now holds the lease." | The lease readout hands off; the fixture records no lease generation, so the replay no longer states one (M10 review) |
| Replay intro | "Worker A claims a job and then goes silent. Step through what the engine does about it. The same sequence is drawn as a diagram on the home page." | "Illustrative: replays the fixture events of demo-job-0002. Worker A claims the job and goes silent; step through what the engine does about it." | One line under the heading; the home trace link was a claim of sameness the deck no longer needs |
| Replay budget | "1 of 3 attempts used" (3 fixed) | Same words; the total is the job's `max_attempts` | From the data |
| Demo rail | (none) | "Times are UTC. Nothing here changes anything." | Brief 6.7: UTC and read-only, stated on every screen |
| Replay timeline, before the first step | (empty) | "The timeline fills as you step." | Empty state |

## M8 (P1)

| Where | Before | After | Why |
| --- | --- | --- | --- |
| /app/jobs | (none) | One sentence of the view, for example "Failed jobs, priority 9 or higher, newest first." | Brief 6.11 |
| Home, each step | (none) | "Copy link" (status "Link copied." or "Copy blocked. Open this link and copy the address.") | Links to a moment |
| Job page heading | "Job" | "Job <last 8 of the ID>" | View transition pair; the ID comes from the route |
| Job page, operators | (none) | "Show recorded rejections"; "Recording is rate-limited, so some refusals may be missing."; "No recorded rejections returned."; "More records exist than were read; open Activity for the rest." | Brief S3 |
| Replay | (none) | "Position" slider; trace caption "The same fixture record as a job trace, to scale; the current step's event is marked." plus "The scripted late report is not in the record, so it is not drawn here." | S4 P1 |
| Observability charts | (none) | Focus label "<title>: time cursor. Left and right arrows move it across buckets, Escape clears it." | Shared cursor |
| /architecture | (none) | "Separate the layers" / "Close the layers" | S2 P1 |

## M10

| Where | Before | After | Why |
| --- | --- | --- | --- |
| Jobs list, offline with no data | "Showing the last page you loaded. Filters need a connection." | "Filters need a connection." (the first sentence only when a page is on screen) | It was untrue before any load |
| Workers list, offline | (none) | Caption starts "Not live, you are offline." | D-72 |
| Overview state board caption | (counts sentence) | Adds "Each state opens the jobs created in the last 31 days, the longest window the list allows, so an older job counted here may not be listed." | D-77 |
| Job trace caption | (as before) | Adds "Only the first N of M recorded events are loaded; the record continues." when the API says there are more | D-78; brief S3 |

## G2

| Where | Before | After | Why |
| --- | --- | --- | --- |
| Home, "Inspect a real run" notes | "…attempt 1 ends in a cross, attempt 2 in a square." | "Recorded events and a lane for each attempt on one time axis. The cross is where attempt 1 failed." | The phone picture does not show the square |

## Toward 1.0 (2026-12-02)

| Where | Before | After | Why |
| --- | --- | --- | --- |
| /app/jobs, past the tenth page | (none) | "More than 500 jobs match. Narrow the filters or the time window to find a job without paging." | Brief 6.21; D-92 |

## Version 1.0 wording (2026-12-30)

The owner asked for "1.0" in place of the not-released wording. This departs from brief 6.5 ("Keep the no-releases state") and from
`MASTER_PROMPT.md` ("no fictitious versions"): no Git tag or GitHub release exists yet. The changelog page says so.

| Where | Before | After |
| --- | --- | --- |
| Footer | "Release status: not yet released. No version has shipped." | "Version 1.0" |
| /changelog notice | "No releases yet. CLUSTERX 1.0 has not shipped. ..." | "Version 1.0. Install it from source: there is no tagged or prebuilt download. What is still open is listed at the end of this page." |
| /changelog heading | "Unreleased (pre-1.0)" | "Version 1.0" |
| README | "Status: pre-1.0, not released." | "Version: 1.0." with a link to the open release gates |
