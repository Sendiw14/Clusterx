"use client";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { DataTable, Segmented, Timestamp, type Column } from "@clusterx/ui";

export interface ChartPoint { t: string; v: number | null }
export interface ChartSeries { label: string; points: ChartPoint[]; color: string }

const H = 168;
const PAD = { l: 52, r: 12, t: 10, b: 12 };

const fmt = (v: number, unit: string) => (unit === "s" ? (v < 90 ? `${v.toFixed(v < 10 ? 1 : 0)} s` : `${Math.round(v / 60)} min`) : String(Math.round(v)));

/** Y-axis tick values. Counts get unique whole numbers (0 and 1 for a max of 1, never "1" twice); seconds keep halves. */
export function axisTicks(max: number, unit: string): number[] {
  if (unit === "s") return [0, max / 2, max];
  const m = Math.max(1, Math.ceil(max));
  return m <= 2 ? Array.from({ length: m + 1 }, (_, i) => i) : [0, Math.ceil(m / 2), m];
}

/** Break the line at null buckets: null means "no samples", never zero (GAP-OBS-02). */
export function segments(points: ChartPoint[], x: (i: number) => number, y: (v: number) => number): string[] {
  const out: string[] = [];
  let cur = "";
  points.forEach((p, i) => {
    if (p.v === null) {
      if (cur) out.push(cur);
      cur = "";
    } else cur += `${cur ? "L" : "M"}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`;
  });
  if (cur) out.push(cur);
  return out;
}

/**
 * Line chart with its data table (WCAG: the table is the accessible equivalent; the SVG is `role=img` with a text
 * summary). Series share the time axis. `stale` dims the chart (S-STALE). No animation.
 */
/** The latest complete bucket of each series, or "no data" when that bucket has no samples (never zero). */
export function Readout({ series, unit = "", at }: { series: ChartSeries[]; unit?: string; /** Bucket index under the shared cursor; the latest bucket when absent. */ at?: number }) {
  const i = at ?? (series[0]?.points.length ?? 0) - 1;
  const last = series[0]?.points[i];
  return (
    <dl className="readout" aria-label={at === undefined ? "Latest complete bucket" : "Bucket under the cursor"} data-cursor={at === undefined ? undefined : ""}>
      <dt className="readout-t">{last ? <>Bucket from <Timestamp value={last.t} /></> : "No buckets"}</dt><dd className="sr-only">{" "}</dd>
      {series.map((s) => { const v = s.points[i]?.v ?? null; return <div key={s.label} className="readout-row"><dt><svg width="14" height="6" aria-hidden="true"><line x1="0" x2="14" y1="3" y2="3" stroke={s.color} strokeWidth="3" /></svg>{s.label}</dt><dd>{v === null ? <span className="meta">no data</span> : fmt(v, unit)}</dd></div>; })}
    </dl>
  );
}

export function SeriesChart({ title, unit = "", series, stale, stepLabel, rail, cursor, onCursor }: { title: string; unit?: string; series: ChartSeries[]; stale?: boolean; stepLabel: string; /** A readout beside the chart (under it on phones). */ rail?: boolean; /** P1 shared time cursor: the bucket start under it, shared by every chart on the page. */ cursor?: string | null; onCursor?: (t: string | null) => void }) {
  const [view, setView] = useState("chart");
  const id = useId();
  // The chart is drawn at its container's width, so axis text keeps its size at every width (never scaled).
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(640);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (typeof ResizeObserver === "undefined") return; // keeps the default width
    const ro = new ResizeObserver(() => { if (el.clientWidth) setW(Math.round(el.clientWidth)); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [view]);
  const n = series[0]?.points.length ?? 0;
  const max = useMemo(() => Math.max(1, ...series.flatMap((s) => s.points.map((p) => p.v ?? 0))), [series]);
  const x = (i: number) => PAD.l + (n <= 1 ? 0 : (i / (n - 1)) * (W - PAD.l - PAD.r));
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b);
  const times = series[0]?.points.map((p) => p.t) ?? [];
  const ci = cursor ? times.indexOf(cursor) : -1;
  const at = ci >= 0 ? ci : undefined;
  const pick = (clientX: number, el: Element) => {
    if (!onCursor || n === 0) return;
    const r = el.getBoundingClientRect();
    const px = ((clientX - r.left) / r.width) * W;
    const i = n <= 1 ? 0 : Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (n - 1));
    onCursor(times[Math.max(0, Math.min(n - 1, i))] ?? null);
  };
  const onKey = (e: KeyboardEvent) => {
    if (!onCursor || n === 0) return;
    const from = at ?? n - 1;
    const next = e.key === "ArrowLeft" ? from - 1 : e.key === "ArrowRight" ? from + 1 : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (e.key === "Escape") { onCursor(null); return; }
    if (next === null) return;
    e.preventDefault();
    onCursor(times[Math.max(0, Math.min(n - 1, next))] ?? null);
  };
  const total = series.map((s) => `${s.label}: ${fmt(s.points.reduce((a, p) => a + (p.v ?? 0), 0), unit)}${unit === "s" ? " summed" : " total"}`).join("; ");
  const summary = n === 0 ? `${title}: no data in this window.` : `${title}, ${n} ${stepLabel} buckets. ${total}. Peak ${fmt(max, unit)}. The data table below has every value.`;

  const rows = useMemo(() => (series[0]?.points ?? []).map((p, i) => ({ t: p.t, vals: series.map((s) => s.points[i]?.v ?? null) })), [series]);
  const columns: Column<(typeof rows)[number]>[] = [
    { key: "t", header: "Bucket start", primary: true, render: (r) => <Timestamp value={r.t} /> },
    ...series.map((s, si) => ({ key: s.label, header: s.label, numeric: true, render: (r: (typeof rows)[number]) => (r.vals[si] === null ? <span className="meta">no samples</span> : fmt(r.vals[si] as number, unit)) })),
  ];

  return (
    <figure className={`chart${stale ? " is-stale" : ""}`} aria-labelledby={`${id}-t`} style={{ margin: 0 }}>
      <div className="toolbar" style={{ padding: "var(--space-3) var(--space-4)", justifyContent: "space-between" }}>
        <figcaption id={`${id}-t`} style={{ fontWeight: 600 }}>{title}</figcaption>
        <Segmented label={`${title} view`} value={view} onChange={setView} options={[{ value: "chart", label: "Chart" }, { value: "table", label: "Table" }]} />
      </div>
      {view === "chart" ? (
        <div className={rail ? "chart-with-rail" : undefined}>
        <div ref={box} className="chart-box" {...(onCursor ? { tabIndex: 0, role: "group", "aria-label": `${title}: time cursor. Left and right arrows move it across buckets, Escape clears it.`, onKeyDown: onKey } : {})}>
          <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={summary} data-testid="series-chart"
            onPointerMove={onCursor ? (e) => pick(e.clientX, e.currentTarget) : undefined}>
            <g className="grid axis">
              {axisTicks(max, unit).map((v) => (
                <g key={v}>
                  <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} />
                  <text x={PAD.l - 6} y={y(v) + 4} textAnchor="end">{fmt(v, unit)}</text>
                </g>
              ))}
            </g>
            {series.map((s) => segments(s.points, x, y).map((d, k) => <path key={`${s.label}${k}`} d={d} fill="none" stroke={s.color} strokeWidth={2} />))}
            {at !== undefined ? (
              <g className="chart-cursor" aria-hidden="true">
                <line x1={x(at)} x2={x(at)} y1={PAD.t} y2={H - PAD.b} />
                {series.map((s) => { const v = s.points[at]?.v; return v === null || v === undefined ? null : <circle key={s.label} cx={x(at)} cy={y(v)} r={4} fill={s.color} />; })}
              </g>
            ) : null}
            {series.map((s) => (n === 1 ? s.points.map((p, i) => (p.v === null ? null : <circle key={`${s.label}${i}`} cx={x(i)} cy={y(p.v)} r={3} fill={s.color} />)) : null))}
          </svg>
          {rail ? null : (
          <ul className="chart-legend" aria-label="Series">
            {series.map((s) => (<li key={s.label}><svg width="18" height="6" aria-hidden="true"><line x1="0" x2="18" y1="3" y2="3" stroke={s.color} strokeWidth="3" /></svg>{s.label}</li>))}
          </ul>
          )}
        </div>
        {rail ? <Readout series={series} unit={unit} at={at} /> : null}
        </div>
      ) : (
        <div style={{ maxHeight: "22rem", overflow: "auto" }}>
          <DataTable caption={`${title}: every ${stepLabel} bucket`} columns={columns} rows={rows} rowKey={(r) => r.t} />
        </div>
      )}
    </figure>
  );
}
