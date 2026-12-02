# CLUSTERX design system: how to change it safely

This page is short on purpose. The details are in the files it links to. Each change below names the test that protects it. If you can't make that test pass honestly, don't ship the change.

## Add a colour role

1. Add the role to `packages/ui/tokens/tokens.css`, built from a primitive (`--p-…`). Raw colour values are allowed only in `tokens.css`, `theme.generated.css`, `apps/web/src/app/global-error.tsx` and `apps/web/src/app/layout.tsx` (see `ALLOW` in `design-guards.test.ts`).
2. Regenerate the Tailwind theme: `node packages/ui/tools/gen-theme.mjs`.
3. Add the role's text and background pairs to `docs/design/tools/contrast.mjs` and run `node docs/design/tools/contrast.mjs` (exit 1 if a required pair fails).
4. Protected by `design-guards.test.ts` (no raw colours), `tokens.test.ts` (theme not stale) and `contrast.mjs`. There are no aliases: point every use at the role itself.

## Add a component

1. Shared parts go in `packages/ui/src`, app-only parts in `apps/web/src/features`. Render on the server unless the part handles input or live data. Tailwind scans both folders.
2. Specify its states in `component-specs.md` and its empty, error and loading states in `states-matrix.md`.
3. Protected by axe on every route and state (`e2e/routes.spec.ts`, `e2e/console-a11y.spec.ts`, `e2e/a11y-states.spec.ts`), the bundle budgets (`node apps/web/scripts/bundle-size.mjs`) and a component test of its own.

## Add a figure

1. Draw it from data or from a model, never by hand. Trace figures follow `trace-spec.md`.
2. Text in it is 13 CSS px or more at every width: draw it at the container's width, or give it a narrow layout. Scripted figures say "Illustrative, scripted".
3. It needs a name and a description, and a text alternative that holds every fact.
4. Protected by `e2e/public-pages.spec.ts` (SVG text size at six widths), `trace-collision.test.ts` for trace figures, and the glyph coverage check in `design-guards.test.ts` (`tools/font-coverage.json`).

## Add a motion

1. Add a row to the matrix in `motion-and-assets.md` (ID, trigger, element, properties, duration, easing, interruption, reduced motion, test) before you write the code. Motion that is not in the matrix is a bug.
2. Animate transform and opacity only; colour is allowed for hover, focus and press. Use the duration and easing tokens. Make it instant under `prefers-reduced-motion` and under `html[data-rm="1"]`.
3. Protected by `motion-guards.test.ts` (no layout property animates), `e2e/runtime.spec.ts` (no frame loop or running animation at rest; controls answer within 100 ms) and the reduced-motion cases in each feature's spec.

## Repeatable evidence

| Evidence | Command (from `apps/web` unless noted) |
| --- | --- |
| Screenshots at seven widths | `REDESIGN_CAPTURE=<label> REDESIGN_WIDTHS=320,360,390,768,1024,1440,1920 pnpm exec playwright test --project=chromium e2e/redesign-capture.spec.ts` |
| Real console capture (A-11) | `CAPTURE_A11=1 CAPTURE_A11_OUT=<dir> pnpm exec playwright test --project=chromium e2e/capture-a11.spec.ts`, then `python3 scripts/crop-a11.py` |
| JavaScript per route | `pnpm build && node scripts/bundle-size.mjs <out.json>` |
| HTML, CSS, fonts and images per route | `node scripts/route-weights.mjs http://localhost:3300 <out.json>` against `node server.ts` |
| Home performance (Lighthouse stand-in) | `REDESIGN_PERF=<label> pnpm exec playwright test --config playwright.public.config.ts e2e/redesign-perf.spec.ts` |
| Contrast | `node docs/design/tools/contrast.mjs` (from the repository root) |
| Glyph coverage | `pnpm exec vitest run src/__tests__/design-guards.test.ts` |
| Share images | `node scripts/share-images.mjs [baseURL]`; `SHARE_ONLY=<name>` renders one |
