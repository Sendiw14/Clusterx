# CLUSTERX Brand and Design Tokens

- Ticket: TASK-M2-FE-01, deliverable 1. Lane: frontend. Author model: `claude-sonnet-5-5`, effort high requested (effective effort not observable from inside the session, MW-04: UNVERIFIED).
- Contract: `docs/product/MASTER_PROMPT.md` R2 section 9 (identity), section 10 (accessibility). API contract base `contract-m1-draft.4` (c48b62f88ac76337f43a21e2adb08ae6dccc5ab2). Nothing in this file touches the API.
- Token source of truth: `packages/ui/tokens/tokens.css`. Every number in the contrast table below is computed from that file by `docs/design/tools/contrast.mjs`; the table is regenerated, not hand-typed.
- Status: **specified** (design). Visual review by an independent reviewer is still required before it is **approved**.

## 1. Identity: Precision Under Motion

CLUSTERX is a distributed job engine, so the identity is about exact things that change over time: leases, attempts, clocks, fences. White is the ground. Structure comes from one-pixel rules, not from shadows or tinted cards. Three recurring devices carry the brand:

| Device | Where | Rule |
|---|---|---|
| **Tick rule** | Section dividers on public pages, timelines | A one-pixel ink baseline with short ticks every 8 px, like a ruler or a time axis. Decorative: `aria-hidden`, never conveys data. |
| **Mono label** | Eyebrows, ledger tables, IDs, step numbers | Uppercase mono at 12 px with 0.08 em tracking, always preceded by a short rule. Used for labels only, never for sentences. |
| **Fenced plate** | Hero figure, atlas card, preview frame | A 1 px ink border with a second 1 px offset border behind it (6 px down and right). Used at most once per viewport. |

Rules that keep it original and uncluttered:

- One accent (cobalt `#2457E7`). Success, warning and danger are status colors, not decoration.
- Large display type is a serif (Newsreader) used only for public hero and page titles; everything else is a grotesque sans (IBM Plex Sans) with mono (IBM Plex Mono) for technical values. The console uses sans and mono only.
- No gradients, glass, glow, neon, dark theme, stock illustrations or emoji. The only dark surfaces are code blocks, the prototype label bar and the footer call-to-action band, each used deliberately as contrast.
- Depth: borders first. The only shadow in the system lifts overlays (dialogs, drawers, toasts).
- Corners are small (6 px default). Pills are reserved for status chips and the live indicator.
- The wordmark is the text CLUSTERX in 600 weight with 0.14 em tracking beside a mark: a 2 by 2 grid of squares whose fourth square is detached and dashed, meaning "the unit that moved". The mark is original geometry (`docs/design/assets/mark.svg`).

Originality check: no layout, illustration, wording or motion is taken from another product. The trace grammar (`trace-spec.md`, which replaced the Execution Atlas) is original; the fenced plate, tick rule and mono labels are drawn from general editorial and engineering-drawing conventions, not from a specific site. The icon set is built from primitive shapes in this repository (section 8 of `motion-and-assets.md`).

## 2. Color tokens

Starting values are the section 9 palette. Two starting values fail AA as **text** on white and were split into a graphic token and a text token. Measured results are in section 3.

| Token | Hex | Role |
|---|---|---|
| `--color-white` | `#FFFFFF` | Primary surface, cards, inputs |
| `--color-canvas` | `#F7F9FC` | Console page background behind white cards, alternate public sections |
| `--color-panel` | `#EEF2F7` | Table headers, code wells on light, neutral status tint |
| `--color-ink` | `#111827` | Primary text, ink borders on fenced plates |
| `--color-ink-2` | `#475569` | Secondary text |
| `--color-ink-3` | `#5B6678` | Meta text, timestamps (still at least 4.5:1 on white, canvas and panel) |
| `--color-ink-disabled` | `#8A94A6` | Disabled controls only (WCAG exempts inactive components; the disabled state is also stated in text or `aria-disabled`) |
| `--color-line` | `#E2E8F0` | Decorative dividers and card borders. Never the only boundary of an input or button. |
| `--color-line-strong` | `#7C8A9E` | Control boundaries (inputs, buttons, chips, seg controls): at least 3:1 |
| `--color-accent` | `#2457E7` | Primary action, links, focus ring |
| `--color-accent-ink` | `#1B46C2` | Hover and text on accent tint |
| `--color-accent-tint` | `#E8EEFD` | Selected row, current nav item, running chip |
| `--color-success` / `-ink` / `-tint` | `#0C8A63` / `#0A7050` / `#E5F4EE` | Base for glyphs and chart lines only; `-ink` for text |
| `--color-warning` / `-ink` / `-tint` | `#A96B08` / `#8A5806` / `#FBF0DC` | Same split |
| `--color-danger` / `-ink` / `-tint` | `#C33444` / `#A82A39` / `#FBE8EA` | Base passes as text on white and canvas; `-ink` is used on tints and panel |
| `--color-neutral` / `-tint` | `#64748B` / `#EEF2F7` | Glyphs for scheduled, queued, canceled; text on neutral uses `--color-ink-2` |
| `--color-focus` | `#2457E7` | 2 px focus ring, 2 px offset, on light surfaces |
| `--color-focus-on-dark` | `#9DB7FF` | Focus ring inside code blocks, prototype bar, footer band |
| `--color-code-*` | bg `#0F172A`; ink `#E2E8F0`; mute `#94A3B8`; key `#9DB7FF`; string `#7FD6B0`; number `#F2C57C`; error `#FF9AA5` | Code block syntax; all at least 4.5:1 on the code background |

60-30-10 distribution on a console page: about 60 percent white and canvas, 30 percent ink and secondary text with line, 10 percent accent plus status.

## 3. Measured contrast

Command (exit 0 means every required pair passes):

```
PATH=/opt/homebrew/opt/node@26/bin:$PATH node docs/design/tools/contrast.mjs
```

Method: WCAG 2.2 relative luminance (sRGB, 0.04045 threshold), ratio `(L1+0.05)/(L2+0.05)`. Required thresholds: 4.5:1 for normal text, 3:1 for non-text UI and graphical objects. No large-text relaxation is used anywhere: every text pair is held to 4.5:1. The raw run is saved at `docs/design/evidence/contrast-output.md`.

<!-- CONTRAST:BEGIN -->
### Required pairs

| Kind | Foreground token | Hex | Background token | Hex | Ratio | Required | Result | Use |
|---|---|---|---|---|---|---|---|---|
| text | `color-ink` | #0E1113 | `color-paper` | #FFFFFF | 18.95 | 4.5:1 | PASS | primary text, also on every tint (status pills, notices, lease band) |
| text | `color-ink` | #0E1113 | `color-chart` | #F3F5F6 | 17.33 | 4.5:1 | PASS | primary text, also on every tint (status pills, notices, lease band) |
| text | `color-ink` | #0E1113 | `color-signal-tint` | #FFF0E8 | 17.04 | 4.5:1 | PASS | primary text, also on every tint (status pills, notices, lease band) |
| text | `color-ink` | #0E1113 | `color-ok-tint` | #E3F3EE | 16.53 | 4.5:1 | PASS | primary text, also on every tint (status pills, notices, lease band) |
| text | `color-ink` | #0E1113 | `color-hold-tint` | #FAF0CC | 16.60 | 4.5:1 | PASS | primary text, also on every tint (status pills, notices, lease band) |
| text | `color-ink` | #0E1113 | `color-fault-tint` | #FCE8EE | 16.17 | 4.5:1 | PASS | primary text, also on every tint (status pills, notices, lease band) |
| text | `color-ink` | #0E1113 | `color-idle-tint` | #ECEFF1 | 16.41 | 4.5:1 | PASS | primary text, also on every tint (status pills, notices, lease band) |
| text | `color-ink-2` | #434A50 | `color-paper` | #FFFFFF | 9.00 | 4.5:1 | PASS | secondary text |
| text | `color-ink-2` | #434A50 | `color-chart` | #F3F5F6 | 8.23 | 4.5:1 | PASS | secondary text |
| text | `color-ink-2` | #434A50 | `color-signal-tint` | #FFF0E8 | 8.09 | 4.5:1 | PASS | secondary text |
| text | `color-ink-2` | #434A50 | `color-ok-tint` | #E3F3EE | 7.85 | 4.5:1 | PASS | secondary text |
| text | `color-ink-2` | #434A50 | `color-hold-tint` | #FAF0CC | 7.88 | 4.5:1 | PASS | secondary text |
| text | `color-ink-2` | #434A50 | `color-fault-tint` | #FCE8EE | 7.68 | 4.5:1 | PASS | secondary text |
| text | `color-ink-2` | #434A50 | `color-idle-tint` | #ECEFF1 | 7.79 | 4.5:1 | PASS | secondary text |
| text | `color-ink-3` | #586067 | `color-paper` | #FFFFFF | 6.39 | 4.5:1 | PASS | lightest text; idle states |
| text | `color-ink-3` | #586067 | `color-chart` | #F3F5F6 | 5.85 | 4.5:1 | PASS | lightest text; idle states |
| text | `color-ink-3` | #586067 | `color-idle-tint` | #ECEFF1 | 5.54 | 4.5:1 | PASS | lightest text; idle states |
| text | `color-signal-ink` | #B23600 | `color-paper` | #FFFFFF | 6.14 | 4.5:1 | PASS | text that refers to the lease |
| text | `color-signal-ink` | #B23600 | `color-chart` | #F3F5F6 | 5.61 | 4.5:1 | PASS | text that refers to the lease |
| text | `color-signal-ink` | #B23600 | `color-signal-tint` | #FFF0E8 | 5.52 | 4.5:1 | PASS | text that refers to the lease |
| text | `color-ok` | #006B52 | `color-paper` | #FFFFFF | 6.51 | 4.5:1 | PASS | succeeded, online |
| text | `color-ok` | #006B52 | `color-chart` | #F3F5F6 | 5.95 | 4.5:1 | PASS | succeeded, online |
| text | `color-ok` | #006B52 | `color-ok-tint` | #E3F3EE | 5.68 | 4.5:1 | PASS | succeeded, online |
| text | `color-hold` | #745700 | `color-paper` | #FFFFFF | 6.76 | 4.5:1 | PASS | retry wait, stale, draining |
| text | `color-hold` | #745700 | `color-chart` | #F3F5F6 | 6.18 | 4.5:1 | PASS | retry wait, stale, draining |
| text | `color-hold` | #745700 | `color-hold-tint` | #FAF0CC | 5.92 | 4.5:1 | PASS | retry wait, stale, draining |
| text | `color-fault` | #A80F3C | `color-paper` | #FFFFFF | 7.50 | 4.5:1 | PASS | failed, rejected, revoked; the verdict |
| text | `color-fault` | #A80F3C | `color-chart` | #F3F5F6 | 6.86 | 4.5:1 | PASS | failed, rejected, revoked; the verdict |
| text | `color-fault` | #A80F3C | `color-fault-tint` | #FCE8EE | 6.40 | 4.5:1 | PASS | failed, rejected, revoked; the verdict |
| text | `color-on-ink` | #FFFFFF | `color-ink` | #0E1113 | 18.95 | 4.5:1 | PASS | text on filled buttons (primary, destructive) |
| text | `color-on-ink` | #FFFFFF | `color-fault` | #A80F3C | 7.50 | 4.5:1 | PASS | text on filled buttons (primary, destructive) |
| text | `color-ink` | #0E1113 | `color-signal` | #FF4F00 | 5.75 | 4.5:1 | PASS | ink on signal (only if ever needed) |
| non-text | `color-edge` | #747D84 | `color-paper` | #FFFFFF | 4.19 | 3:1 | PASS | control borders, trace lanes |
| non-text | `color-edge` | #747D84 | `color-chart` | #F3F5F6 | 3.83 | 3:1 | PASS | control borders, trace lanes |
| non-text | `color-focus` | #0E1113 | `color-paper` | #FFFFFF | 18.95 | 3:1 | PASS | focus outline |
| non-text | `color-focus` | #0E1113 | `color-chart` | #F3F5F6 | 17.33 | 3:1 | PASS | focus outline |
| non-text | `color-focus` | #0E1113 | `color-signal-tint` | #FFF0E8 | 17.04 | 3:1 | PASS | focus outline |
| non-text | `color-focus` | #0E1113 | `color-ok-tint` | #E3F3EE | 16.53 | 3:1 | PASS | focus outline |
| non-text | `color-focus` | #0E1113 | `color-hold-tint` | #FAF0CC | 16.60 | 3:1 | PASS | focus outline |
| non-text | `color-focus` | #0E1113 | `color-fault-tint` | #FCE8EE | 16.17 | 3:1 | PASS | focus outline |
| non-text | `color-focus` | #0E1113 | `color-idle-tint` | #ECEFF1 | 16.41 | 3:1 | PASS | focus outline |
| non-text | `color-on-ink` | #FFFFFF | `color-ink` | #0E1113 | 18.95 | 3:1 | PASS | inner focus ring on ink fills |
| non-text | `color-signal` | #FF4F00 | `color-paper` | #FFFFFF | 3.30 | 3:1 | PASS | lease stroke, mark |
| non-text | `color-signal` | #FF4F00 | `color-chart` | #F3F5F6 | 3.01 | 3:1 | PASS | lease stroke, mark |
| non-text | `color-ok` | #006B52 | `color-paper` | #FFFFFF | 6.51 | 3:1 | PASS | status glyph, chart line |
| non-text | `color-ok` | #006B52 | `color-chart` | #F3F5F6 | 5.95 | 3:1 | PASS | status glyph, chart line |
| non-text | `color-hold` | #745700 | `color-paper` | #FFFFFF | 6.76 | 3:1 | PASS | status glyph, chart line |
| non-text | `color-hold` | #745700 | `color-chart` | #F3F5F6 | 6.18 | 3:1 | PASS | status glyph, chart line |
| non-text | `color-fault` | #A80F3C | `color-paper` | #FFFFFF | 7.50 | 3:1 | PASS | status glyph, chart line |
| non-text | `color-fault` | #A80F3C | `color-chart` | #F3F5F6 | 6.86 | 3:1 | PASS | status glyph, chart line |
| non-text | `color-ink-3` | #586067 | `color-paper` | #FFFFFF | 6.39 | 3:1 | PASS | status glyph, chart line |
| non-text | `color-ink-3` | #586067 | `color-chart` | #F3F5F6 | 5.85 | 3:1 | PASS | status glyph, chart line |
| non-text | `color-ok` | #006B52 | `color-ok-tint` | #E3F3EE | 5.68 | 3:1 | PASS | glyph on its tint |
| non-text | `color-hold` | #745700 | `color-hold-tint` | #FAF0CC | 5.92 | 3:1 | PASS | glyph on its tint |
| non-text | `color-fault` | #A80F3C | `color-fault-tint` | #FCE8EE | 6.40 | 3:1 | PASS | glyph on its tint |
| non-text | `color-ink-3` | #586067 | `color-idle-tint` | #ECEFF1 | 5.54 | 3:1 | PASS | idle glyph on its tint |

### Measured and deliberately rejected for the stated use

| Foreground | Hex | Background | Hex | Ratio | Needs | Result | Decision |
|---|---|---|---|---|---|---|---|
| `color-signal` | #FF4F00 | `color-paper` | #FFFFFF | 3.30 | 4.5:1 | FAIL | orange is graphics only; text about the lease uses color-signal-ink |
| `color-on-ink` | #FFFFFF | `color-signal` | #FF4F00 | 3.30 | 4.5:1 | FAIL | white on orange fails; nothing sets text on signal |
| `color-rule` | #D8DDE0 | `color-paper` | #FFFFFF | 1.37 | 3:1 | FAIL | decorative divider only; never the only edge of a control |
| `color-signal` | #FF4F00 | `color-signal-tint` | #FFF0E8 | 2.96 | 3:1 | FAIL | orange glyph on its own tint is 2.96: the running pill sits on paper with an edge border instead |

Pairs checked: 56 required (56 pass, 0 fail); 4 documented rejections.
<!-- CONTRAST:END -->

Reading the rejected pairs: they are not bugs, they are measured exclusions. `--color-success` and `--color-warning` are never set as text on white (4.35 and 4.38, below 4.5): a success or warning message uses the `-ink` token. `--color-neutral` is a glyph color only. `--color-line` is decorative.

Forced colors: status chips, chips, the live indicator and badges gain a one-pixel `CanvasText` border under `forced-colors: active`; focus rings use `Highlight`. Glyph silhouettes and text already carry meaning, so nothing depends on the replaced colors.

## 4. Typography

### 4.1 Fonts (OQ-13 recommendation, owner decision pending)

| Role | Family | License | Source | Weights and files |
|---|---|---|---|---|
| UI and body | **IBM Plex Sans** | SIL Open Font License 1.1 | Upstream repository `github.com/IBM/plex` (release assets); npm mirror `@fontsource/ibm-plex-sans` | 400, 500, 600; Latin subset, WOFF2 |
| Technical values, code, labels | **IBM Plex Mono** | SIL Open Font License 1.1 | `github.com/IBM/plex`; npm mirror `@fontsource/ibm-plex-mono` | 400, 500; Latin subset, WOFF2 |
| Public display titles only | **Newsreader** | SIL Open Font License 1.1 | `github.com/productiontype/Newsreader`; npm mirror `@fontsource-variable/newsreader` | Variable, roman and italic, Latin subset, WOFF2 |

Licence status: the three licences above are recorded from the upstream projects' published licence files as known to the author. **Not re-verified against the live sources in this session** (no network fetch was made): confirm each `OFL.txt` when the files are downloaded, and commit those files next to the fonts. OFL 1.1 permits bundling and self-hosting; it forbids selling the font by itself and requires the licence text to travel with it. No font file is committed in M2.

Self-hosting plan (applies at M3/M6, in `apps/web`, outside this lane's M2 paths):

1. Download the Latin WOFF2 files from the upstream releases or the pinned npm packages; commit them with each family's `OFL.txt` and a `FONTS.md` listing source, version and SHA-256.
2. Serve from the same origin (`/fonts/...`), `font-display: swap`, preload only IBM Plex Sans 400 and 600 (above-the-fold), lazy for mono and display where not used above the fold.
3. Fallback stacks are in `tokens.css` (`--font-sans`, `--font-mono`, `--font-display`). Metric-matched fallbacks (`size-adjust`, `ascent-override`) are **NOT MEASURED**; measure CLS at M7 and add overrides only if layout shift appears.
4. Prototypes in `docs/design/prototypes/` use only the system fallback stacks and no font files, so they load offline and render in the system serif/sans/mono on the reviewer's machine. Screenshots therefore show system faces, not Plex or Newsreader; the type scale, sizes and tracking are the real tokens.

If the owner rejects these families, the replacement must be OFL, Apache-2.0 or equivalent and self-hostable; the tokens, not the markup, change.

### 4.2 Fluid scale (public site and docs)

Fluid between a 320 px and a 1440 px viewport using `clamp()`. Body never drops below 16 px.

| Token | Min to max | Used for |
|---|---|---|
| `--text-step--1` | 13 to 14 px | Captions, table meta on public pages |
| `--text-step-0` | 16 to 17 px | Body, docs prose (line height 1.6, measure about 68 characters) |
| `--text-step-1` | 18 to 21 px | Lede, card titles |
| `--text-step-2` | 21 to 28 px | Docs `h2` |
| `--text-step-3` | 26 to 40 px | Section titles (display serif on public pages) |
| `--text-step-4` | 32 to 56 px | Page titles |
| `--text-step-5` | 40 to 80 px | Home hero only (line height 1.04, tracking -0.028 em) |

### 4.3 Console scale (fixed)

Dense tools need stable sizes: 12 px (mono micro-labels only), 13 px (table meta), 14 px (body and cells), 16 px (inputs, which also prevents iOS zoom-on-focus), then 18 px (section and card titles, 1.29 times body), 20 px (empty-state titles), and 28 px (page title, 2.0 times body); KPI values are 32 px. Type-hierarchy check (computed styles, `docs/design/evidence/type-hierarchy.txt`): page title to body is at least 1.66 times on every prototype at 390 and 1440 px (home hero 4.71 times at 1440), and section heading to body is at least 1.29 times. An earlier build had console section headings at 16 px (1.14 times body, weight only); that was real and is fixed. Tabular figures (`font-variant-numeric: tabular-nums`) on every numeric column and KPI.

## 5. Grid, spacing, shape, depth

| Aspect | Token and value |
|---|---|
| Columns | 12, gutter `clamp(16px, 0.6rem + 1.6vw, 32px)`, outer margin `clamp(16px, 0.4rem + 3vw, 48px)` |
| Max widths | Marketing 1200 px, console 1440 px, prose 680 px |
| Spacing | 4 px base: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 (`--space-1..10`); public section gap `clamp(48px, 2rem + 5vw, 112px)` |
| Breakpoints | 480, 640 (table to stacked cards below), 768, 1024 (console sidebar docks), 1440 |
| Radii | 2, 4, 6 (default), 10 (dialogs), 999 (chips only) |
| Borders | 1 px. Decorative `--color-line`; interactive `--color-line-strong` |
| Shadows | `--shadow-xs` (a 1 px under-edge on cards), `--shadow-sm`, `--shadow-overlay` (dialogs, drawers, toasts). Nothing else casts a shadow. |
| Icon stroke | 1.5 px at 16 and 20 px, round caps and joins, 16 px grid; sizes 16, 20, 24 |
| Table density | Comfortable rows 44 px (default), compact 32 px. Both above the 24 px WCAG 2.5.8 target floor. A density *preference* is not implemented in 1.0, so only comfortable ships; compact exists for the topology list and the command dialog. |
| Controls | 40 px high (32 px small); touch contexts keep at least 44 px hit area through padding |

## 6. Status encodings (never color alone)

Every status is **text plus a glyph with a distinct silhouette**; color only reinforces. The same glyph and wording appear in tables, chips, legends, the docs concepts page and the demo.

| State | Text | Glyph silhouette (`#g-...` in the sprite) | Color token (glyph) | Chip tint |
|---|---|---|---|---|
| scheduled | Scheduled | Dashed circle with clock hand | neutral | neutral |
| queued | Queued | Rounded square with stacked bars | neutral | neutral |
| running | Running | Circle, right half filled | accent | accent |
| retry_wait | Retry wait | Circular arrow | warning | warning |
| succeeded | Succeeded | Circle with check | success | success |
| failed | Failed | Square with cross | danger | danger |
| canceled | Canceled | Circle with slash | neutral | neutral |
| worker online | Online | Ring with center dot | success | success |
| worker stale | Stale | Triangle with exclamation, dashed node outline | warning | warning |
| worker draining | Draining | Down arrow into a tray | warning | warning |
| worker revoked | Credential revoked | Shield with cross | danger | danger |
| worker deregistered | Deregistered | Circle with dash | neutral | neutral |
| unschedulable (reason, not a state) | Reason text (for example "No capable worker") | Warning triangle in an outlined chip on queued rows | warning | warning |
| masked | Hidden for viewer role | Padlock, dashed outline | ink-2 | panel |
| expired by retention | Expired by retention | Clock | ink-2 | panel |

`blocked` and `skipped` (reserved for 1.1) have no glyph and never appear.

Live indicator (text plus glyph): Live (ring with dot), Reconnecting (circular arrow), Polling (circular arrow, interval in text), Stale (triangle), Offline (crossed signal), Paused (boxed pause), Demo data (filled dot, public demo only).

Severity words follow the same rule: a notice states its meaning in its first words ("Failed", "Stale", "Rejected"), and the icon is secondary.

## 7. Chart encoding

Charts are SVG with a mandatory text alternative (title, description, data table, summary of min, max and last).

| Series | Line | Marker | Direct label |
|---|---|---|---|
| Succeeded | Solid 2.25 px, `--chart-succeeded` | Circle | "succeeded" at a point |
| Failed | Dashed 6 3, `--chart-failed` | Square (white fill) | "failed" |
| Canceled | Dotted 1 3, `--chart-canceled` | Triangle | "canceled" |
| Single-series metrics (queue age p95, run duration p95, attempts started, lease expirations, jobs admitted) | Solid, `--chart-single` | Diamond | Metric name in the chart title |

- Color is never the only channel: dash pattern, marker shape and a direct label also separate series, and a legend repeats all three.
- All chart lines are at least 3:1 on white (measured above). Gridlines use `--color-line`; axes `--color-ink-2` (7.58:1).
- Gaps are drawn as gaps. A bucket with no data is never plotted as zero. Buckets after `as_of` are absent.
- Failure counts share the axis with successes; they are never rescaled to look larger. If failures are invisible at that scale, the table and a separate small chart carry them.
- No animated redraw; a data swap is instant. Stale or offline: opacity 0.45 and the "as of" time written under the chart.
- Tooltips are supplementary; every value is reachable through the table, so no point inspection depends on hover (NFR-A11Y-01).
- Seven-day maximum range, at most 2016 points (the API limit), shown through step presets so a request is never over-limit.

## 8. Motion tokens

Durations and easings are tokens (`--duration-*`, `--ease-*`); the full per-component matrix is `motion-and-assets.md`. `@media (prefers-reduced-motion: reduce)` sets every duration token to 0 ms in `tokens.css`, and components additionally drop translate and scale.

## 9. Tailwind 4 adoption note

**Verified in M3 (TASK-M3-FE-01), Tailwind 4.3.5 with `@tailwindcss/postcss`.** A bare `:root` block does not create utilities, so the file is not a drop-in `@theme`. The fix is generated, not copied: `packages/ui/tools/gen-theme.mjs` reads `tokens.css` and writes `packages/ui/tokens/theme.generated.css` (an `@theme static` block holding only the namespaces Tailwind understands: color, font, text, leading, tracking, radius, shadow, ease, breakpoint, spacing). `tokens.css` stays the single source of truth and is still imported for the plain variables (space, grid, icon, duration, chart) and the reduced-motion block. A Vitest check (`tokens.test.ts`) fails if the generated file is stale. Result: `bg-canvas`, `bg-white` and `text-ink` compile to `var(--color-*)` utilities in the production build. Component styles (ported from the prototypes) load in `@layer components`, below Tailwind utilities. Breakpoints still cannot be read by `@media` from custom properties, so tests and docs treat them as constants.

Fonts: the three OFL families are now self-hosted (see `apps/web/public/fonts/FONTS.md` for sources, licences and SHA-256). Prototype screenshots still show system faces; the M3 screenshots in `screenshots/m3/` show Plex Sans, Plex Mono and Newsreader.


## Token aliases removed (M9)

The migration aliases (old names such as `--color-accent`, `--color-success`, `--text-ui-sm` and `--radius-md` pointing at the new roles) were removed at M9. Their uses were rewritten to the roles they pointed at, and the Tailwind `@theme` file was regenerated from `tokens.css` (`node packages/ui/tools/gen-theme.mjs`; `tokens.test.ts` fails if it is stale). Tailwind now also scans `packages/ui/src` (`@source` in `globals.css`), so utility classes in shared components apply.
