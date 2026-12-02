#!/usr/bin/env node
// Asset A-01 and A-03 source (redesign brief section 4): the mark and the icon sprite, as original geometry.
// Strokes are 1.5 px on 16/20/24 px grids with square ends and miter joins, like the trace. Run: node scripts/icons.mjs
// Writes: packages/ui/src/sprite-data.ts, docs/design/assets/icons-sprite.svg, docs/design/assets/mark.svg,
// apps/web/src/app/icon.svg. Prints gzip sizes of the sprite before and after.
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const S = 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="bevel"';
const F = 'fill="currentColor"';
const p = (d, a = S) => `<path d="${d}" ${a}/>`;

/** The mark: a lease drawn as its band edge. Claim and two renewals make two short teeth, then one long fall to zero;
 * the next lease rises on a second line and starts its first tooth. 24 px grid. */
const MARK = { first: "M2 12V3l3.5 3.5V3L9 6.5V3l9 9", second: "M20 21v-7.5l2.5 2.25" };
const markSymbol = `<symbol id="mark" viewBox="0 0 24 24"><path d="${MARK.first}" fill="none" stroke="var(--color-signal,currentColor)" stroke-width="2" stroke-linecap="square" stroke-linejoin="bevel"/><path d="${MARK.second}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="bevel"/></symbol>`;

// State glyphs (16 px). Each differs in grayscale by shape, not only color.
const G = {
  "g-scheduled": p("M8 2.75a5.25 5.25 0 1 0 0 10.5 5.25 5.25 0 0 0 0-10.5zM8 5v3.25l2 1.5"),        // clock
  "g-queued": p("M3 5h10M3 8h10M3 11h10"),                                                       // stacked bars
  "g-running": `<path d="M1.5 6.5h13v3h-13z" ${F}/>`,                                            // solid lease segment
  "g-retry": p("M12.5 8a4.5 4.5 0 1 1-1.3-3.2M12.5 3v2.5H10", 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="1.5 2" stroke-linecap="butt"'), // dotted loop
  "g-succeeded": `<path d="M2 2h12v12H2z" ${F}/><path d="M5 8.2l2 2 4-4.4" fill="none" stroke="var(--color-paper)" stroke-width="1.75" stroke-linecap="square"/>`, // filled square with check
  "g-failed": p("M3.5 3.5l9 9M12.5 3.5l-9 9", 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"'), // cross
  "g-canceled": p("M8 2.75a5.25 5.25 0 1 0 0 10.5 5.25 5.25 0 0 0 0-10.5zM4.3 11.7l7.4-7.4"),    // open circle with slash
  "g-online": `<path d="M3.5 3.5h9v9h-9z" ${F}/>`,                                               // filled square
  "g-stale": p("M3.5 3.5h9v9h-9z", 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2 1.5"'), // dashed square
  "g-draining": p("M9.5 3.5h-6v9h6M7 8h7M11.5 5.5L14 8l-2.5 2.5"),                                // exit arrow
  "g-off": p("M3.5 3.5h9v9h-9z"),                                                                 // open square
  "g-revoked": p("M3.5 3.5h9v9h-9zM3.5 12.5l9-9"),                                                // square with slash
};
// Interface icons (16 px).
const I = {
  "i-lock": p("M4 7.5h8v6H4zM5.75 7.5V5.25a2.25 2.25 0 0 1 4.5 0V7.5"),
  "i-copy": p("M5.5 5.5h7v8h-7zM3.5 10.5v-8h7"),
  "i-check": p("M3 8.5l3 3 7-7"),
  "i-search": p("M7 2.75a4.25 4.25 0 1 0 0 8.5 4.25 4.25 0 0 0 0-8.5zM10.25 10.25l3.5 3.5"),
  "i-menu": p("M2.5 4.5h11M2.5 8h11M2.5 11.5h11"),
  "i-x": p("M3.75 3.75l8.5 8.5M12.25 3.75l-8.5 8.5"),
  "i-chev-d": p("M4 6l4 4 4-4"),
  "i-chev-r": p("M6 4l4 4-4 4"),
  "i-chev-l": p("M10 4L6 8l4 4"),
  "i-ext": p("M9 2.75h4.25V7M13.25 2.75L7.5 8.5M11.5 9.5v3.75H2.75V4.5H6.5"),
  "i-info": p("M8 2.75a5.25 5.25 0 1 0 0 10.5 5.25 5.25 0 0 0 0-10.5zM8 7.25v4M8 5v.25"),
  "i-alert": p("M8 2l6.25 11.25H1.75zM8 6.5v3.25M8 11.25v.25"),
  "i-refresh": p("M13 8a5 5 0 1 1-1.5-3.55M13 2.5v3h-3"),
  "i-plus": p("M8 3v10M3 8h10"),
  "i-minus": p("M3 8h10"),
  "i-play": `<path d="M4.5 3v10l8.5-5z" ${F}/>`,
  "i-pause": `<path d="M4 3h3v10H4zM9 3h3v10H9z" ${F}/>`,
  "i-step": `<path d="M3.5 3v10l7-5z" ${F}/><path d="M11.5 3h2v10h-2z" ${F}/>`,
  "i-reset": p("M3 8a5 5 0 1 0 1.5-3.55M3 2.5v3h3"),
  "i-up": p("M8 13V3.5M4 7.5l4-4 4 4"),
  "i-down": p("M8 3v9.5M4 8.5l4 4 4-4"),
  "i-list": p("M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.5M2.5 8h.5M2.5 12h.5"),
  "i-graph": p("M2.5 4h4M9.5 12h4M6.5 4l3 8M2.5 4v0M13.5 12v0"),
  "i-filter": p("M2.5 3.5h11L9.25 8.5v4.5l-2.5-1.5v-3z"),
  "i-signal-off": p("M2.5 8h3l1.5-3 2 6 1.5-3h3M2.5 2.5l11 11"),
  "i-clock": p("M8 2.75a5.25 5.25 0 1 0 0 10.5 5.25 5.25 0 0 0 0-10.5zM8 5v3.25l2.25 1.5"),
  "i-dot": `<path d="M5.5 5.5h5v5h-5z" ${F}/>`,
  "i-pausebar": p("M6 3.5v9M10 3.5v9"),
  "i-arrows": p("M2.5 5.5h10M10 3l2.5 2.5L10 8M13.5 10.5h-10M6 8l-2.5 2.5L6 13"),
  // New in the redesign.
  "i-fence": `<path d="M2 6h12M2 10h12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="butt"/>${p("M4 10l4-4M8 10l4-4", 'fill="none" stroke="currentColor" stroke-width="1"')}`,
  "i-notch": p("M1.5 8h13M8 4v8"),
  "i-drain": p("M3 3.5v9M3 8h9M9.5 5.5L12 8l-2.5 2.5M14 3.5v9"),
  "i-rotate": p("M12.5 6A5 5 0 0 0 3.2 6.5M3.5 3v3.5H7M3.5 10a5 5 0 0 0 9.3-.5M12.5 13V9.5H9"),
  "i-revoke": p("M4 7.5h8v6H4zM5.75 7.5V5.25a2.25 2.25 0 0 1 4.5 0M2 14L14 2"),
  "i-retry": p("M13 8a5 5 0 1 1-1.5-3.55M13 2.5v3h-3M7 8h2"),
  "i-cancel": p("M8 2.75a5.25 5.25 0 1 0 0 10.5 5.25 5.25 0 0 0 0-10.5zM4.3 11.7l7.4-7.4"),
  "i-truncated": p("M2.5 4.5h11M2.5 8h11M2.5 11.5h4M9 11.5h.5M11.5 11.5h.5M14 11.5v0"),
  "i-expired": p("M8 2.75a5.25 5.25 0 1 0 0 10.5 5.25 5.25 0 0 0 0-10.5zM8 5v3.25M3 13L13 3"),
  "i-prev": p("M13 8H3.5M7.5 4l-4 4 4 4"),
  "i-next": p("M3 8h9.5M8.5 4l4 4-4 4"),
};

const sym = (id, body, vb = 16) => `<symbol id="${id}" viewBox="0 0 ${vb} ${vb}">${body}</symbol>`;
const defs = [markSymbol, ...Object.entries(G).map(([k, v]) => sym(k, v)), ...Object.entries(I).map(([k, v]) => sym(k, v))].join("");
const names = ["mark", ...Object.keys(G), ...Object.keys(I)];

const spritePath = join(ROOT, "packages/ui/src/sprite-data.ts");
const before = gzipSync(readFileSync(spritePath), { level: 9 }).length;
writeFileSync(spritePath, `// GENERATED by apps/web/scripts/icons.mjs (assets A-01, A-03). Original geometry, Apache-2.0. Do not edit.
export const SPRITE_DEFS = ${JSON.stringify(defs)};
export const ICON_NAMES = ${JSON.stringify(names)} as const;
export type IconName = (typeof ICON_NAMES)[number];
`);
const after = gzipSync(readFileSync(spritePath), { level: 9 }).length;

writeFileSync(join(ROOT, "docs/design/assets/icons-sprite.svg"), `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0"><defs>${defs}</defs></svg>\n`);
// Standalone mark (two colors) and the app icon: the second line switches to white on dark browser chrome.
const markFile = (title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" role="img" aria-label="${title}"><title>${title}</title><style>.b{stroke:#0E1113}@media (prefers-color-scheme:dark){.b{stroke:#FFFFFF}}</style><path d="${MARK.first}" fill="none" stroke="#FF4F00" stroke-width="2" stroke-linecap="square" stroke-linejoin="bevel"/><path class="b" d="${MARK.second}" fill="none" stroke-width="2" stroke-linecap="square" stroke-linejoin="bevel"/></svg>\n`;
writeFileSync(join(ROOT, "docs/design/assets/mark.svg"), markFile("CLUSTERX mark"));
writeFileSync(join(ROOT, "apps/web/src/app/icon.svg"), markFile("CLUSTERX"));
console.log(`symbols ${names.length}; sprite-data.ts gzip ${before} B -> ${after} B; mark.svg ${markFile("CLUSTERX mark").length} B`);
