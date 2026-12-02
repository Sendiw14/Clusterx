# Interaction inventory (redesign regression checklist)

Status: **specified** at M0 from commit `ce58972` (branch `redesign/worldline`). Source: the route sources under
`apps/web/src`, `packages/ui/src`, and the 213 Chromium browser checks that passed at M0
(`m0/e2e-behaviors-chromium.txt`, one line per checked behavior). Each item below must still work after the redesign
(RD-02). The list is extended at the start of every slice when the route's source is reread; items found later are
added, never removed.

Legend: **[T]** covered by an existing browser test; **[U]** covered by a unit test; **[M]** manual check needed.

## Shared frame (public)

- Skip link is first in tab order and moves focus to `main` [T]. `RouteFocus` moves focus to main after in-app navigation [M].
- Header: mark + wordmark link home; Architecture, Docs, Changelog, Demo; current-page marking; Sign in as a full-document load to `/login` [T].
- Mobile menu: opens, traps focus, Esc closes, focus returns to the button [T]; its links into `/login` and `/app` are full-document loads [T].
- Footer: four link groups; release status line (not released, no version shipped); UTC time zone notice; license [M].
- Every internal link and `#fragment` resolves [T]. No horizontal overflow at 320 to 1920 px [T]. Wheel scrolls natively [T].
- `prefers-reduced-motion` and the app preference (`clusterx.prefs.v1`, `data-rm`) leave no running animation [T]; storage failure degrades quietly [T].
- Static prerender with the static CSP [T]; no `/api` or `/bff` request from public pages [T for home].

## `/` Home

- Hero: headline "Jobs that outlive their workers." (italic accent today, to be removed), one-sentence what-it-is, at-least-once note; no exactly-once, HA or workflow claim [T copy check].
- CTAs: Explore the demo, Read the quickstart [M]. Scripted ledger figure (6 rows, "Illustrative, scripted") [M].
- Execution Atlas: "Illustrative, scripted", never "Live"; Play/Pause with `aria-pressed`; Step; Reset; "Step N of 8"; polite caption; step list "The eight steps"; auto-plays once at 60% visibility, pauses off-screen or hidden tab; nothing auto-plays under reduced motion; keyboard Step reaches 8 of 8; Reset returns; at 390 the diagram is replaced by the step list [T].
- Three pillars Admission / Execution / Inspection with proofs [M]. Five layers with evidence labels and link to `/architecture` [M].
- Worker-failure story (5 timed entries) [M] — to be absorbed by "The eight steps"; every fact must survive.
- Console capture figure with route, date, commit (`content/console-capture.ts`) [M].
- Quickstart: code block with exact-text Copy that announces [T]; Verified / Not yet verified notices [M].
- FAQ: nine `details` answers, readable without script [M]. Closing CTA band "Run it, break a worker, read the record." [M].

## `/architecture`

- Topology SVG `svg#arch-svg` with title and description and the same facts as text; build status stated [T]. Layers, connections and credentials tables; job and lease path with timing defaults; trade-offs; failure domains; limitations; sources [M].

## `/docs` hub and seven docs

- Search over the static same-origin index; `/` focuses; keyboard-only results; Esc clears; empty-result message never claims a hit; axe with popup open [T]. Loading and index-failure states [M].
- Each doc: sidebar current page, on-this-page with section-in-view marking, previous/next links, heading anchors resolve [T]. Code blocks copy exact text and announce [T]. Mobile Docs menu drawer holds search and navigation, traps focus, Esc restores focus [T].
- API reference generated from `api/openapi.yaml`: spec version, every operation, served status, draft warning [T]; executed-example markers [M].
- Quickstart and deployment mark what is not verified; production is not claimed [T].

## `/changelog`

- Only merged milestones; no invented version numbers or release dates; "Unreleased" work [T].

## `/login`

- No password input; one plain GitHub link to `/auth/github`; no default credentials [T]. Closed outcome sets (errors `auth_error`, `no_entitlement`, `user_disabled`, `provider_unavailable`, `upstream_auth`; reasons `signed_out`, `session_expired`); unknown values render nothing; query never echoed [T]. `next` clamped to `/app` paths, max 512 [T]. Signed-in redirect rules [T]. Links to demo and security doc; noindex [M].

## `/demo`

- Banner on every screen; nothing says Live; no mutation controls; synthetic IDs only [T]. Screens: Overview, Jobs, Workers, Recovery replay, Config; operator/viewer switch; job detail and back [T]. Jobs filter and dead-letter preset client-side [T]. Retry lineage links both ways [T]. Viewer view removes payload, result, error and log text from the DOM [T]. Times always UTC [T]. Network trap: no `/api`, `/bff`, sockets, cookies or auth header [T]. Recovery replay: Step reaches the scripted late-report rejection, Show all, Reset, no timers [T].

## Console frame (`/app/**`)

- OAuth session through the BFF: operator and viewer roles; expired session returns to `/login` with reason and resumes at the page [T]; sign-out revokes; disabled account outcome [T]; role refresh on 403 [T].
- Sidebar (Overview, Jobs, Workers, Observability, Activity; Configuration, Tokens operator-only, Preferences); user, role, sign out; drawer below 1024 px holds everything the sidebar holds [T]. Viewer banner [M].
- Ctrl/Cmd+K command dialog: jumps to pages the role may open, exact-ID lookup is live; Esc closes and restores focus [T]. No free-text search.
- Live indicator `.live[role=status]` with live, reconnecting, polling, offline; stream drop reconnects with backoff and reconciles; falls back to polling and marks stale; auth_expiring notice; logout closes the socket [T].
- Offline: banner, frozen list, mutation controls say why [T]. Errors: 429 with Retry-After, 500, upstream_unavailable, copyable request ID [T].

## `/app` Overview

- Twelve figures (scheduled, queued, retry wait, running, oldest queued age, unschedulable, succeeded, failed, canceled, live/stale/draining workers), recent jobs, last-hour throughput (complete 5-minute buckets, chart/table switch), topology summary and up to 20 workers, snapshot time [M + axe T].

## `/app/jobs`

- Filters in the URL (status, exact handler, minimum priority, unschedulable reason, sort), removable chips, clear all; invalid values ignored [T]. Server filters, dead-letter view, sort and cursor pagination (50) [T]. Rows open by real link [M]. Live hint offers refresh instead of reordering [T]. Too-many-rows state [M]. 320 px with every filter reachable [T].

## `/app/jobs/new`

- Fields: handler, version, schema, JSON payload with schema check (blocks before request, names the field), priority, max attempts, timeout, run-after UTC, idempotency key (any edit makes a new key) [T]. API outcomes 201, 200 replay, 409 conflict, 422 fields, 413 [T]. No live worker notice [T]. Double-submit protection; opens new job [M]. Draft in per-tab session storage, cleared after success and sign-out [M]. Viewer: 403 state, not in nav [T].

## `/app/jobs/[id]`

- Fields, attempts, log tails, events; cancel with confirmation (202 while running, then canceled) [T]; 409 on finished job carries current state [T]; manual retry creates linked job once; non-failed cannot retry [T]; 404 and 410 states [T]. Viewer: payload, result and logs absent from DOM; no controls [T]. Live update without reload [T].

## `/app/workers` and `/app/workers/[id]`

- List with status, capacity, capabilities, last seen; viewer hostname masked; no drain control for viewer [T]. Detail: drain asks first then reads Draining; grace 60 (0 to 3600) [T]; unknown worker is not-found [T].

## `/app/observability`, `/app/activity`, `/app/settings*`

- Observability: ranges 1 h, 6 h, 24 h, 7 d; eight metrics; chart/table switch; complete-buckets note [M + axe T].
- Activity: category, subject type, subject ID with full-ID check, window filters; viewer sees privileged events only, details hidden; lists actions the suite performed [T].
- Configuration: read-only grouped values [M]. Tokens: create (empty name refused), reveal exactly once in a blocking dialog, list without secret, revoke, rotate (replacement first, then offer revoke), worker credentials create and revoke [T]. Preferences: time zone and reduce motion stored under `clusterx.prefs.v1`, survives storage failure [T].

## Not found and errors

- Unknown URL is a 404 with links home, docs and console, names no stack trace [T]. `/app/workflows*`, `/app/workflow-runs/*` answer the global 404 [T]. Console-namespace 404 hydrates under the nonce CSP [T]. Route error and global error screens [M].

## Security and platform (unchanged by design, still regression-checked)

- CSP: one static policy on public pages, one nonce policy on `/app`, `/login`, `/auth` [T]. BFF allowlist, body cap, CSRF, session cookie flags, stream relay limits [T]. No secrets in bundles or pages [T].
