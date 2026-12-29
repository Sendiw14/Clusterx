# Release gates (MASTER §11, §14 M9, §15)

The owner decides GO/NO-GO; reviewer approval is not release authorization. State as of 2026-12-29: `main` at
`aa2cd79` (the web redesign, merged) plus fixes not yet on `main`. Local logs of 2026-12-02: `docs/testing/evidence/rc/`.
On 2026-12-29 Go moved to 1.27.5, `golang.org/x/net` to v0.64.0 and `minimatch` 11 to 11.0.31; rows dated 2026-12-29 ran after that.

| Gate | State | Evidence / blocker |
|---|---|---|
| Go vet + race, all modules (incl. chaos, e2e) | PASS (local 2026-12-29 on Go 1.27.5; GitHub on `aa2cd79` with 1.27.4) | Log of the 1.27.4 run: `evidence/rc/go-test.log`, no test skipped |
| Contract lint, SDK reproducible | PASS (local 2026-12-29; GitHub on `aa2cd79`) | `evidence/rc/contract-lint.log`, `sdk-check.log`; GitHub also checks proto codegen |
| Web lint/typecheck/unit/build | PASS (local 2026-12-29) | 698 unit tests; `evidence/rc/*.log` |
| Live E2E, mock OAuth (local) | PASS with one approved skip on 2026-12-02; **NOT RUN since the dependency updates** | Chromium 302 / 0, WebKit 302 / 0, Firefox 301 / 0 with one scan skipped (owner approved 2026-12-02, D-81) |
| GitHub CI on the exact commit | **FAIL** on `aa2cd79`; fix not yet run there | On `aa2cd79`: `contract`, `go`, `security` pass; `web` failed on D-81 only and never reached WebKit. The skip is not yet pushed |
| Automated accessibility (axe) | PASS with one approved skip | 0 serious or critical: Chromium 127, WebKit 127, Firefox 126 scans (D-81 scan not run in Firefox) |
| **Manual accessibility (screen reader, keyboard, zoom)** | **NOT RUN — needs a human** | Scripts S1 to S15 in `docs/design/accessibility-plan.md` |
| Public performance (lab Lighthouse) | **NOT RUN for the redesign** | Needs a download the owner has not approved. The M9 result predates the redesign |
| Bundle budgets | PASS | Largest first load: public 153.2 KB, docs 153.5, demo 179.6, console 193.7 (`evidence/rc/bundle-size.json`) |
| Supply chain (govulncheck, pnpm audit, OSV, gitleaks, SBOM) | **FAIL** on GitHub `main` (weekly scan, 2026-12-07 to 2026-12-28); fix not yet run there | Run 52302512252: 3 reachable Go 1.27.4 advisories and `minimatch` 11.0.9. After the updates, local 2026-12-29: govulncheck, pnpm audit, OSV and gitleaks (tree) clean; gitleaks history, SBOM and image builds NOT RUN |
| Clean-checkout reproduction | **NOT RUN for this commit** | Last: Linux arm64 VM before the redesign. amd64 NOT RUN |
| Backup/restore, upgrade, alert drills | PASS (local, before the redesign; backend unchanged) | M8 evidence |
| Production example (TLS, isolation, retention, fail-closed) | PASS (local VM, before the redesign) | `infra/production/verify-local-proof.sh` |
| **Reference host (amd64, DNS/ACME, firewall)** | **blocked-by-owner** | **OD-04**, AC-27 |
| **Real GitHub OAuth + first operator** | **blocked-by-owner** | **OD-03** |
| **SLO / RPO / RTO / console budgets frozen** | **blocked-by-owner** | **OD-06** (needs measurements on the reference host) |
| Independent reviews | Web redesign reviewed at M10 | Fixes after `aa2cd79` not independently reviewed |
| Requirement traceability (AC-30) and public claims (AC-28) | **FAIL / not re-audited** | `docs/product/traceability.md` is not reconciled to the redesign |

**Recommendation: NO-GO for 1.0** until the bold rows are closed.
