# CLUSTERX web redesign ("Worldline"): final report (M10)

Branch `redesign/worldline`: commit `ce58972` plus uncommitted changes. Nothing is committed, pushed or deployed. **Status: approved at G2 on 2026-12-02, and incomplete** in the sense of the brief: the checks listed under "Not run" were not run.

## What shipped

- **Public site:** home with the S1 trace story (opening, camera, eight steps, the late-report fence, links to a moment, the real "Inspect a real run" capture); architecture (flat cross-section, layer separation, flow marker, lifecycle); docs (hub, figures, API reference sheet); changelog, sign-in, 404 and error pages; share images; robots and sitemap.
- **Console:** job dossier with trace, state sentence and lease countdown; jobs with time windows (W3) and the query sentence; workers graph and list (W1, W2) and worker audit (W4); overview state board; submit bench; observability with a shared cursor; activity axis; configuration; tokens; preferences; recorded rejections for operators.
- **Demo:** its own frame; the recovery replay as a flight deck with slider and trace.
- **Cut:** the WebGL layer (owner, M8); the doc Step transition direction (did not work in this Next.js build).

## Evidence

- Final run (`m10/`): contract lint, SDK check, lint, typecheck and build exit 0; unit 696 passed. Full stack: Chromium 290 passed / 0 failed, WebKit 290 / 0, Firefox 289 / 1 (D-81, on the rerun). axe: 0 findings in every scan that finished. Budgets pass.
- T3: 252 images in Chromium at seven widths, 72 each in Firefox and WebKit, plus a state sheet.
- `verification.md` (every RD, AC and MW item), `scores.md`, `defects.md` (D-01 to D-87), `copy-diff.md`, `test-changes.md`, `change-requests.md`, `docs/design/assets/manifest.md`, `docs/design/trace-spec.md`, `docs/design/README.md`.
- Independent fresh-context review: 4 major and 6 minor findings, all fixed with tests where testable.
- Dependency audit: clean after the owner-approved `cross-spawn` override (7.0.6 to 7.1.2).

## Not run, and who can unblock it

| Item | Unblock |
| --- | --- |
| One Firefox accessibility scan (D-81) | A newer axe-core or Firefox build, or a report upstream |
| Lighthouse lab scores | Owner approves the download |
| Screen readers (S1 to S15), manual keyboard walkthrough | A person |
| Real devices, frame rate on real graphics hardware | A person with the devices |
| Real GitHub OAuth, deployment, field Web Vitals | Owner (OAuth app, deployment) |
| Item-by-item reconciliation of the interaction and layout inventories (RD-02, RD-33) | Can be done next; not done in M10 |
| Backend AC-03 tests, osv-scanner, govulncheck | Backend unchanged; run before release |
| Memorability result and a demo phone score of 4 (RD-31) | Owner |

## Risks to know

- Firefox's tab crashes when six axe rules read the job page. The page did not crash in 6 runs without the scanner, so there is no sign that users are affected, but the cause is not proven.
- An earlier claim that no page scrolls sideways was wrong: New job, Activity and the API index were too wide at some sizes. They are fixed and tested.
- Two rare glitches showed up once each in Firefox and did not repeat: a job link click that did nothing (60 of 60 worked later) and a rate-limited test request.
- Scores are self-assessed. The demo's phone first screen scores 3 (banner height).
- B1 to B4 remain open change requests, so R2 section 8 is not complete.
