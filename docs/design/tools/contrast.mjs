#!/usr/bin/env node
// WCAG 2.x contrast calculator for CLUSTERX tokens. Reads packages/ui/tokens/tokens.css (single source).
// Usage:  node docs/design/tools/contrast.mjs                 -> prints table, exit 1 if a REQUIRED pair fails
//         node docs/design/tools/contrast.mjs --inject FILE   -> also rewrites the block between the
//                                                                 <!-- CONTRAST:BEGIN --> / <!-- CONTRAST:END --> markers in FILE
// Relative luminance and ratio per WCAG 2.2 definition (sRGB, 0.04045 threshold).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, '../../../packages/ui/tokens/tokens.css'), 'utf8');
const tok = {};
for (const m of css.matchAll(/--([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})\b/g)) tok[m[1]] = m[2].toUpperCase();
for (const m of css.matchAll(/--([a-z0-9-]+):\s*var\(--([a-z0-9-]+)\)/g)) tok[m[1]] = tok[m[2]];
const hex = (n) => { if (!tok[n]) throw new Error('unknown token ' + n); return tok[n]; };

const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = (h) => { const n = parseInt(h.slice(1), 16); return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// Worldline roles (brief section 4). Every pair the interface actually uses.
const LIGHT = ['color-paper', 'color-chart'];
const TINTS = ['color-signal-tint', 'color-ok-tint', 'color-hold-tint', 'color-fault-tint', 'color-idle-tint'];
const rows = []; // {kind, fg, bg, need, required, note}
const add = (kind, fg, bgs, need, note = '', required = true) => bgs.forEach((bg) => rows.push({ kind, fg, bg, need, required, note }));

// Text (AA 4.5:1)
add('text', 'color-ink', [...LIGHT, ...TINTS], 4.5, 'primary text, also on every tint (status pills, notices, lease band)');
add('text', 'color-ink-2', [...LIGHT, ...TINTS], 4.5, 'secondary text');
add('text', 'color-ink-3', [...LIGHT, 'color-idle-tint'], 4.5, 'lightest text; idle states');
add('text', 'color-signal-ink', ['color-paper', 'color-chart', 'color-signal-tint'], 4.5, 'text that refers to the lease');
add('text', 'color-ok', ['color-paper', 'color-chart', 'color-ok-tint'], 4.5, 'succeeded, online');
add('text', 'color-hold', ['color-paper', 'color-chart', 'color-hold-tint'], 4.5, 'retry wait, stale, draining');
add('text', 'color-fault', ['color-paper', 'color-chart', 'color-fault-tint'], 4.5, 'failed, rejected, revoked; the verdict');
add('text', 'color-on-ink', ['color-ink', 'color-fault'], 4.5, 'text on filled buttons (primary, destructive)');
add('text', 'color-ink', ['color-signal'], 4.5, 'ink on signal (only if ever needed)');

// Non-text (3:1)
add('non-text', 'color-edge', LIGHT, 3, 'control borders, trace lanes');
add('non-text', 'color-focus', [...LIGHT, ...TINTS], 3, 'focus outline');
add('non-text', 'color-on-ink', ['color-ink'], 3, 'inner focus ring on ink fills');
add('non-text', 'color-signal', LIGHT, 3, 'lease stroke, mark');
for (const c of ['color-ok', 'color-hold', 'color-fault', 'color-ink-3']) add('non-text', c, LIGHT, 3, 'status glyph, chart line');
add('non-text', 'color-ok', ['color-ok-tint'], 3, 'glyph on its tint');
add('non-text', 'color-hold', ['color-hold-tint'], 3, 'glyph on its tint');
add('non-text', 'color-fault', ['color-fault-tint'], 3, 'glyph on its tint');
add('non-text', 'color-ink-3', ['color-idle-tint'], 3, 'idle glyph on its tint');

// Documented rejections: measured, deliberately NOT used for the stated purpose.
const rej = [];
const rejectPair = (fg, bg, need, why) => rej.push({ fg, bg, need, why });
rejectPair('color-signal', 'color-paper', 4.5, 'orange is graphics only; text about the lease uses color-signal-ink');
rejectPair('color-on-ink', 'color-signal', 4.5, 'white on orange fails; nothing sets text on signal');
rejectPair('color-rule', 'color-paper', 3, 'decorative divider only; never the only edge of a control');
rejectPair('color-signal', 'color-signal-tint', 3, 'orange glyph on its own tint is 2.96: the running pill sits on paper with an edge border instead');

const f = (n) => n.toFixed(2);
const out = [];
const fails = [];
out.push('| Kind | Foreground token | Hex | Background token | Hex | Ratio | Required | Result | Use |');
out.push('|---|---|---|---|---|---|---|---|---|');
for (const r of rows) {
  const v = ratio(hex(r.fg), hex(r.bg));
  const ok = v >= r.need;
  if (!ok && r.required) fails.push(r);
  out.push(`| ${r.kind} | \`${r.fg}\` | ${hex(r.fg)} | \`${r.bg}\` | ${hex(r.bg)} | ${f(v)} | ${r.need}:1 | ${ok ? 'PASS' : 'FAIL'} | ${r.note} |`);
}
const rout = ['| Foreground | Hex | Background | Hex | Ratio | Needs | Result | Decision |', '|---|---|---|---|---|---|---|---|'];
for (const r of rej) {
  const v = ratio(hex(r.fg), hex(r.bg));
  rout.push(`| \`${r.fg}\` | ${hex(r.fg)} | \`${r.bg}\` | ${hex(r.bg)} | ${f(v)} | ${r.need}:1 | ${v >= r.need ? 'PASS' : 'FAIL'} | ${r.why} |`);
}
const summary = `Pairs checked: ${rows.length} required (${rows.filter((r) => ratio(hex(r.fg), hex(r.bg)) >= r.need).length} pass, ${fails.length} fail); ${rej.length} documented rejections.`;
const block = ['### Required pairs', '', ...out, '', '### Measured and deliberately rejected for the stated use', '', ...rout, '', summary].join('\n');

const inj = process.argv.indexOf('--inject');
if (inj > -1) {
  const file = process.argv[inj + 1];
  const src = readFileSync(file, 'utf8');
  const b = '<!-- CONTRAST:BEGIN -->', e = '<!-- CONTRAST:END -->';
  const i = src.indexOf(b), j = src.indexOf(e);
  if (i < 0 || j < 0) throw new Error('markers not found in ' + file);
  writeFileSync(file, src.slice(0, i + b.length) + '\n' + block + '\n' + src.slice(j));
}
console.log(block);
if (fails.length) { console.error('FAIL: ' + fails.length + ' required pair(s) below threshold'); process.exit(1); }
