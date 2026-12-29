# Asset manifest (redesign brief section 4)

All assets are original to this repository (Apache-2.0) unless a license is named. Sizes as committed.

| ID | Asset | Source | Build | License | Size |
| --- | --- | --- | --- | --- | --- |
| A-01 | Mark | `apps/web/scripts/icons.mjs` (`MARK`) | `node scripts/icons.mjs` (from `apps/web`) | Apache-2.0 | `assets/mark.svg` 497 B |
| A-02 | Wordmark path | `apps/web/scripts/wordmark.py` from Archivo wdth 125 / wght 720 | `python3 -I scripts/wordmark.py` | Outlines from Archivo, SIL OFL 1.1 | `packages/ui/src/wordmark-data.ts` |
| A-03 | Icon sprite, 53 symbols (42 kept, 11 new) | `apps/web/scripts/icons.mjs` | `node scripts/icons.mjs` | Apache-2.0 | `packages/ui/src/sprite-data.ts` gzip 1,753 B before, 1,765 B after |
| A-04 | App icons | `apps/web/src/app/icon.svg` (from A-01) | `node scripts/app-icons.mjs && python3 -I scripts/app-icons.py src/app` | Apache-2.0 | `icon.svg`, `apple-icon.png` 180 px, `favicon.ico` 16/32/48 |
| Fonts | Archivo, Martian Mono | `apps/web/public/fonts/FONTS.md` | copied from Fontsource 5.3.0 | SIL OFL 1.1 | 90,104 B and 38,492 B |

Review sheet: `docs/design/evidence/redesign/m2-mark-sheet.png` (16, 32, 180 px; one and two colors; dark tile).

## M5

| ID | Asset | Source | Build | License | Size |
| --- | --- | --- | --- | --- | --- |
| A-05 | Share images, 12 routes (`apps/web/public/share/*.png`, 1200 x 630) | The production build's own plates and titles | `node apps/web/scripts/share-images.mjs` against `node server.ts` (fails if any image is over 200 KB) | Project (Apache-2.0) | 28 to 93 KB each |
| A-07 | Cross-section (flat S2) | `apps/web/src/features/architecture/cross-section.tsx`, facts in `content.ts` | Rendered at build | Project | HTML, no image |
| A-09 | Lifecycle diagram | `apps/web/src/features/architecture/lifecycle.ts` (one transition table) and `lifecycle-figure.tsx` | Rendered at build; `src/__tests__/lifecycle.test.ts` checks it against `docs/architecture/state-machine.md` | Project | Inline SVG |
| A-10 | Doc figures: two signals, field guide (seven failure stills), fence (five late answers), lifecycle, topology plan, trust map | `apps/web/src/features/docs-figures/`, `src/features/trace/model/failures.ts` | Rendered at build | Project | Inline SVG and HTML |

## M6

| ID | Asset | Source | Build | License | Size |
| --- | --- | --- | --- | --- | --- |
| A-06 | State figures: fence (403), open end (404), empty lane | `apps/web/src/features/state-figures.tsx` | Rendered at build | Project | Inline SVG |
| A-11 | Console captures: job dossier, crops 16:10 (1600 x 1000), 4:3 (1200 x 900), 4:5 (1000 x 1250) in `apps/web/public/images/console/` | Real local E2E stack, `/app/jobs/[id]`, job `01a2374b-5a98-7792-a75d-26eb86169960`, captured 2026-12-02T15:06:58Z at 1440 x 900, scale 2, UTC; seed: one `fail_n_times` job, `n` 1, `max_attempts` 3. Record: `apps/web/src/content/console-capture.ts` | `CAPTURE_A11=1 CAPTURE_A11_OUT=<dir> pnpm exec playwright test --project=chromium e2e/capture-a11.spec.ts`, then `python3 scripts/crop-a11.py <dir>/job-dossier-raw.png public/images/console` (asserts 200 KB or less) | Project | 51.7, 40.1 and 53.4 KB WebP |
| A-12 | README screenshot | Home page first screen, 1280 x 800 at 2x, UTC, reduced motion, captured 2026-12-30 (before: the A-11 16:10 crop) | Production build of `8ac3c6a` in Chrome; the trace is illustrative | Project | `docs/assets/readme-home.webp` |

## M7

| ID | Asset | Source | Build | License | Size |
| --- | --- | --- | --- | --- | --- |
| A-05 | Share image, `/demo` (re-rendered) | The demo frame on fixtures, top 47.5 percent | `SHARE_ONLY=demo node apps/web/scripts/share-images.mjs` against `node server.ts` | Project | 34.4 KB |
