# G2: owner review

Status: **approved 2026-12-02** by the owner in chat ("Approve G2"). The owner did not report a Memorability result or their own scores, so those stay unrecorded. Approval does not commit, push or merge. Site: http://localhost:3300 (public pages and demo; the live console needs the full test stack, so use the pictures in `m10/shots/` or the demo for it).

## 1. Memorability (about 2 minutes)

Best done by someone who has not seen the site. Open the home page, press **Cut off worker A**, watch to the end, then close it. Ask them:

1. Who finished the job?
2. Why was worker A's report refused?

Both must be right for this item to score 4 or more.

## 2. Text changes that could change meaning (RD-04)

The full list is `copy-diff.md`. These five matter most:

| # | Where | Change | Question for you |
| --- | --- | --- | --- |
| 1 | Home opening note | Dropped "The engine guarantees only that the database never records a stale result." The idea now lives lower down the page as "is refused and never changes the job". | Is it fine lower on the page? |
| 2 | Late report, home and demo | The refusal was "that attempt is stale". It is now `job_terminal`, because the job had already finished. This matches the engine. | OK? |
| 3 | Worker draining notice | "retried elsewhere" became "retried only while its job has attempts left". | OK? |
| 4 | Empty jobs list | "No jobs yet" became "No jobs were created" in the chosen time range. | OK? |
| 5 | Home buttons | "Explore the demo" was the main button. Now "Read the quickstart" is a button and the demo is a link. | OK? |

## 3. Scores (`scores.md`)

I scored my own work, so please check it. Every item must reach 4. One is below: **the demo on phones, 3**, because the required "not live" banner fills most of the first screen.

## 4. Known problems

| ID | Problem | Size |
| --- | --- | --- |
| D-81 | One Firefox test fails: the accessibility scanner crashes the job page. No crash in 6 tries without the scanner. | major, test only so far as known |
| D-87 | A job link click did nothing once in Firefox. 60 of 60 later clicks worked. | not reproduced |
| D-33 | At 1024 px the home page has an empty band of about 150 px above the lanes. | minor |
| D-34 | At 320 px the home lane names touch the screen edges. | minor |
| D-65 | One optional speed measurement failed once. | minor |

## 5. Not checked

Lighthouse, screen readers, real phones, real GitHub sign-in, backend late-report tests, and the line-by-line check of every control and layout (RD-02, RD-33). See `verification.md`.

## Decision

Approve, approve with changes, or send back. Approval does not commit, push or merge anything; each of those still needs its own yes.
