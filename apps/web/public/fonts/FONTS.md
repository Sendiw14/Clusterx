# Self-hosted fonts (ADR-0007; supersedes OD-17 for visual design)

Both families are licensed under the SIL Open Font License 1.1. The licence texts travel with the files:
`OFL-Archivo.txt` and `OFL-Martian-Mono.txt` are the `LICENSE` files shipped in the Fontsource packages below (each
checked to contain "SIL OPEN FONT LICENSE Version 1.1"). Files were taken with `npm pack --ignore-scripts` on
2026-11-30, upright Latin `wdth` subset only. No italic is shipped; nothing fakes one.

| File | Source package | Version | Axes | Bytes | SHA-256 |
|---|---|---|---|---|---|
| archivo-latin-wdth-normal.woff2 | @fontsource-variable/archivo | 5.3.0 | wght 100-900, wdth 62-125 | 90,104 | e3a28eade21a900c7155a247757f4b2834c07bb7ef07ad7efa55cebaac1e8f5e |
| martian-mono-latin-wdth-normal.woff2 | @fontsource-variable/martian-mono | 5.3.0 | wght 100-800, wdth 75-112.5 | 38,492 | f9c1655c2c9d1ed5bb8b301a57d1169a1123ffef1a588dc50a7a487810f7d732 |

Only Archivo is preloaded. Tabular figures: Archivo has `tnum`; Martian Mono is monospaced. Not in the subsets:
U+2192 (→) and U+2264 (≤), among others; the glyph-coverage test keeps site text inside the shipped subsets.
Metric-matched fallbacks (`Archivo Fallback`, `Martian Mono Fallback` in `src/app/globals.css`) were computed with
fontTools against Arial and Courier New at widths 100 and 87; layout shift is measured with Lighthouse at M9.
