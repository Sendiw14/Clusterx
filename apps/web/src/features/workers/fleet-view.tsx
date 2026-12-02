"use client";
import Link from "next/link";
import { useLayoutEffect, useSyncExternalStore, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button, DataTable, FilterChip, Notice, Select, StatusBadge, TextInput, Timestamp, useOnline, type Column } from "@clusterx/ui";
import { useDataProvider } from "@/data/context";
import type { Page, Worker } from "@/data/provider";
import { Load } from "../common";
import { useResource } from "../use-resource";
import { STATE_FILTERS, buildGraph, countsInWords, dedupe, health, workerQuery, type ClusterNode, type FleetFilters, type WorkerNode, type WorkerStateFilter } from "./fleet";

/**
 * Workers, Fleet lanes (brief 6.14): the list is the default and complete form; the graph (W1) is a second view of the same
 * page. Both share selection by worker ID and the filters (W2). Drawn only from API snapshots, never from a hint; no pulses.
 */
const ANY = () => true;
const noopSub = () => () => {};
const VIEW_KEY = "cx.workers.view";
const readView = (): "list" | "graph" => {
  try { if (window.matchMedia("(max-width: 767px)").matches) return "list"; return window.localStorage.getItem(VIEW_KEY) === "graph" ? "graph" : "list"; } catch { return "list"; }
};
const saveView = (v: string) => { try { window.localStorage.setItem(VIEW_KEY, v); } catch { /* storage may be unavailable: keep working */ } };

/** Capacity as slot marks plus text; one meter above 16 slots. */
export function Slots({ used, cap }: { used: number; cap: number }) {
  return (
    <span className="slots">
      {cap > 16
        ? <span className="slot-meter" aria-hidden="true"><i style={{ inlineSize: `${cap ? Math.min(100, (used / cap) * 100) : 0}%` }} /></span>
        : <span aria-hidden="true">{Array.from({ length: cap }, (_, i) => <i key={i} data-used={i < used || undefined} />)}</span>}
      {used} of {cap} slots busy
    </span>
  );
}

/** Last seen relative to the snapshot (never the browser clock), with the exact time. */
function LastSeen({ at, asOf }: { at: string; asOf: string }) {
  const s = Math.max(0, Math.round((Date.parse(asOf) - Date.parse(at)) / 1000));
  const rel = s < 60 ? `${s} s` : s < 3600 ? `${Math.round(s / 60)} min` : s < 86_400 ? `${Math.round(s / 3600)} h` : `${Math.round(s / 86_400)} d`;
  return <span className="last-seen">{rel} before the snapshot <span className="meta">(<Timestamp value={at} />)</span></span>;
}

export function lanesColumns(workerLink: (w: Worker) => ReactNode, asOf: string): Column<Worker>[] {
  return [
    { key: "name", header: "Worker", primary: true, render: (w) => <>{workerLink(w)} <StatusBadge state={health(w)} /></> },
    { key: "cap", header: "Capacity", render: (w) => <Slots used={w.active_attempts} cap={w.capacity} /> },
    { key: "caps", header: "Handlers", render: (w) => <span className="mono">{w.capabilities.map((c) => `${c.name}@${c.version}`).join(", ") || "none"}</span> },
    { key: "seen", header: "Last seen", render: (w) => <LastSeen at={w.last_seen_at} asOf={asOf} /> },
  ];
}

/** W1 graph: a coordinator node and up to 12 worker or cluster nodes. Every node is a button; arrows move, Enter selects. */
export function FleetGraph({ workers, asOf, selected, onSelect, openHref, stale }: { workers: Worker[]; asOf: string; selected: string | null; onSelect: (id: string | null) => void; openHref?: (id: string) => string; stale?: boolean }) {
  const g = useMemo(() => buildGraph(workers), [workers]);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const canvas = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<{ x1: number; y1: number; x2: number; y2: number; id: string }[]>([]);
  // Edges are measured in untransformed coordinates (offsets ignore the zoom transform).
  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const measure = () => {
      const c = el.querySelector<HTMLElement>("[data-node='coordinator']");
      if (!c) return;
      const cx = c.offsetLeft + c.offsetWidth / 2, cy = c.offsetTop + c.offsetHeight;
      setEdges([...el.querySelectorAll<HTMLElement>("[data-node]:not([data-node='coordinator'])")].map((n) => ({ id: n.dataset.node!, x1: n.offsetLeft + n.offsetWidth / 2, y1: n.offsetTop, x2: cx, y2: cy })));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return; // edges stay as first measured
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [g]);
  const step = 0.25, clamp = (z: number) => Math.min(2, Math.max(0.25, Math.round(z * 100) / 100));
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const btns = [...(canvas.current?.querySelectorAll<HTMLButtonElement>("[data-node]") ?? [])];
    const i = btns.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    btns[Math.max(0, Math.min(btns.length - 1, i + d))]!.focus();
  };
  const sel = g.nodes.find((n) => n.id === selected) ?? (selected ? g.nodes.find((n) => n.kind === "cluster" && n.members.some((m) => m.id === selected)) : undefined);
  const selWorker = selected ? workers.find((w) => w.id === selected) : undefined;
  return (
    <figure className="fleet-graph" data-stale={stale || undefined} aria-label="Worker graph">
      <div className="fg-tools" role="group" aria-label="Zoom and pan">
        <Button size="sm" onClick={() => setZoom((z) => clamp(z + step))} unavailable={zoom >= 2}>Zoom in</Button>
        <Button size="sm" onClick={() => setZoom((z) => clamp(z - step))} unavailable={zoom <= 0.25}>Zoom out</Button>
        <Button size="sm" onClick={() => setPan((p) => ({ ...p, x: p.x + 80 }))}>Pan left</Button>
        <Button size="sm" onClick={() => setPan((p) => ({ ...p, x: p.x - 80 }))}>Pan right</Button>
        <Button size="sm" onClick={() => setPan((p) => ({ ...p, y: p.y + 60 }))}>Pan up</Button>
        <Button size="sm" onClick={() => setPan((p) => ({ ...p, y: p.y - 60 }))}>Pan down</Button>
        <Button size="sm" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}>Reset</Button>
        <span className="meta" aria-live="polite">{Math.round(zoom * 100)} percent{zoom >= 2 ? " (the largest)" : zoom <= 0.25 ? " (the smallest)" : ""}</span>
      </div>
      <div className="fg-view">
        <div ref={canvas} className="fg-canvas" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }} onKeyDown={onKey}>
          <svg className="fg-edges" aria-hidden="true" focusable="false">
            {edges.map((e) => <line key={e.id} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} data-on={sel?.id === e.id || undefined} />)}
          </svg>
          <div className="fg-coord-row">
            <button type="button" className="fg-node fg-coord" data-node="coordinator" aria-pressed={false} onClick={() => onSelect(null)}>
              <span className="fg-name">Coordinator</span><span className="meta">clears the selection</span>
            </button>
          </div>
          <div className="fg-row">
            {g.nodes.map((n) => n.kind === "worker" ? <WorkerBtn key={n.id} n={n} on={selected === n.id} onSelect={onSelect} /> : <ClusterBtn key={n.id} n={n} on={sel?.id === n.id} onSelect={onSelect} />)}
          </div>
        </div>
      </div>
      <figcaption className="fg-cap">
        {g.mode === "clusters" ? <>{workers.length} workers on this page, drawn as {g.nodes.length} handler-and-version clusters. </> : null}
        {g.omitted ? <>{g.omitted} more clusters are left out; narrow the filter to see them. </> : null}
        {stale ? <>Not live: the picture is as of <Timestamp value={asOf} />. </> : <>As of <Timestamp value={asOf} />. </>}
      </figcaption>
      <p className="fg-summary" aria-live="polite" data-testid="graph-summary">
        {selWorker ? <>{selWorker.name}: {health(selWorker)}, {selWorker.active_attempts} of {selWorker.capacity} slots busy, handlers {selWorker.capabilities.map((c) => `${c.name}@${c.version}`).join(", ") || "none"}. {openHref ? <a href={openHref(selWorker.id)}>Open worker</a> : null}</>
          : sel?.kind === "cluster" ? <>Cluster {sel.handler}: {countsInWords(sel.counts)}. The list shows its {sel.members.length} loaded members.</> : "Select a node to see its summary."}
      </p>
    </figure>
  );
}

function WorkerBtn({ n, on, onSelect }: { n: WorkerNode; on: boolean; onSelect: (id: string | null) => void }) {
  const w = n.worker;
  return (
    <button type="button" className="fg-node" data-node={n.id} data-h={health(w)} aria-pressed={on} onClick={() => onSelect(on ? null : n.id)}>
      <span className="fg-name">{w.name}</span>
      <StatusBadge state={health(w)} />
      <Slots used={w.active_attempts} cap={w.capacity} />
    </button>
  );
}
function ClusterBtn({ n, on, onSelect }: { n: ClusterNode; on: boolean; onSelect: (id: string | null) => void }) {
  return (
    <button type="button" className="fg-node fg-cluster" data-node={n.id} data-healthy={n.healthy || undefined} aria-pressed={on} onClick={() => onSelect(on ? null : n.id)}>
      <span className="fg-name mono">{n.handler}</span>
      <span className="fg-count">{n.members.length} workers</span>
      <span className="meta">{countsInWords(n.counts)}</span>
    </button>
  );
}

/** The Workers page: filters, the list or graph switch, paging, shared selection. */
export function FleetView({ workerLink, openHref }: { workerLink: (w: Worker) => ReactNode; openHref?: (id: string) => string }) {
  const provider = useDataProvider();
  const [filters, setFilters] = useState<FleetFilters>({});
  const [stack, setStack] = useState<string[]>([]);
  // The remembered view: the server renders the list; the client reads storage after hydration (no mismatch).
  const stored = useSyncExternalStore(noopSub, readView, () => "list" as const);
  const [chosen, setView] = useState<"list" | "graph" | null>(null);
  const view = chosen ?? stored;
  const [selected, setSelected] = useState<string | null>(null);
  const cursor = stack.at(-1);
  const res = useResource(() => provider.listWorkers(workerQuery(filters, cursor)), JSON.stringify(["fleet", filters, cursor, provider.kind]), ANY);
  const change = (f: FleetFilters) => { setStack([]); setSelected(null); setFilters(f); };
  const chips = [
    ...(filters.handler ? [{ id: "h", label: `Handler: ${filters.handler}`, remove: () => change({ ...filters, handler: undefined }) }] : []),
    ...(filters.state && filters.state !== "all" ? [{ id: "s", label: `State: ${STATE_FILTERS.find((x) => x.value === filters.state)!.label}`, remove: () => change({ ...filters, state: undefined }) }] : []),
  ];
  const switchView = (v: "list" | "graph") => { setView(v); saveView(v); };
  return (
    <>
      <section className="card fbar" aria-label="Worker filters">
        <form className="filters" role="search" aria-label="Filter workers" onSubmit={(e) => e.preventDefault()}>
          <TextInput label="Handler" placeholder="exact name" value={filters.handler ?? ""} onChange={(e) => change({ ...filters, handler: e.target.value || undefined })} autoComplete="off" spellCheck={false} />
          <Select label="State" help="All states includes deregistered workers" value={filters.state ?? "all"} onChange={(e) => change({ ...filters, state: e.target.value as WorkerStateFilter })}>
            {STATE_FILTERS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
          <div className="field">
            <span className="label" id="fv-l">View</span>
            <div className="seg" role="group" aria-labelledby="fv-l">
              <button type="button" className="btn btn-sm" aria-pressed={view === "list"} onClick={() => switchView("list")}>List</button>
              <button type="button" className="btn btn-sm" aria-pressed={view === "graph"} onClick={() => switchView("graph")}>Graph</button>
            </div>
          </div>
        </form>
        {chips.length ? <div className="chips" aria-label="Active filters">{chips.map((c) => <FilterChip key={c.id} label={c.label} onRemove={c.remove} />)}</div> : null}
        <p className="meta">There is no Revoked filter: the API cannot filter revoked credentials. A revoked worker shows its Revoked badge under any state.</p>
      </section>
      <section className="card sect" aria-label={view === "graph" ? "Worker graph" : "Worker list"}>
        <Load res={res} rows={4} label="Loading workers" errorHeading="Workers could not be loaded">
          {(p: Page<Worker>) => <FleetPage page={p} view={view} selected={selected} onSelect={setSelected} workerLink={workerLink} openHref={openHref} filtered={chips.length > 0}
            paging={{ hasPrev: stack.length > 0, onPrev: () => { setSelected(null); setStack((s) => s.slice(0, -1)); }, onNext: () => { if (p.next_cursor) { setSelected(null); setStack((s) => [...s, p.next_cursor as string]); } } }} />}
        </Load>
      </section>
    </>
  );
}

export function FleetPage({ page, view, selected, onSelect, workerLink, openHref, filtered, paging, alsoList }: { page: Page<Worker>; view: "list" | "graph"; selected: string | null; onSelect: (id: string | null) => void; workerLink: (w: Worker) => ReactNode; openHref?: (id: string) => string; filtered: boolean; /** Absent where the page is embedded (Overview): no pager there, the embedding page links to Workers. */ paging?: { hasPrev: boolean; onPrev: () => void; onNext: () => void }; /** Show the lanes list under the graph as well (Overview). */ alsoList?: boolean }) {
  // Offline, the picture is no longer current: both views say so (a resync on reconnect refetches it).
  const stale = !useOnline();
  const workers = useMemo(() => dedupe(page.items), [page.items]);
  const g = useMemo(() => buildGraph(workers), [workers]);
  const cluster = g.nodes.find((n) => n.kind === "cluster" && n.id === selected) as ClusterNode | undefined;
  const shown = cluster ? workers.filter((w) => cluster.members.some((m) => m.id === w.id)) : workers;
  const multi = paging ? paging.hasPrev || Boolean(page.next_cursor) : false;
  if (!workers.length) {
    return filtered
      ? <div className="empty"><h3>No workers match these filters</h3><p>Clear a filter to see more workers.</p></div>
      : <div className="empty"><h3>No workers registered</h3><p>Workers appear after a trusted worker registers with a credential issued by an operator. See the Worker SDK documentation.</p><Link href="/docs/workers">Worker SDK docs</Link></div>;
  }
  return (
    <>
      {multi ? <div className="fleet-note"><Notice variant="info" lead="More than one page of workers.">Both views show this page of up to 100 workers, and their counts cover this page only; the API gives no total. A narrower filter shows fewer pages.</Notice></div> : null}
      {view === "graph" ? <FleetGraph workers={workers} asOf={page.as_of} selected={selected} onSelect={onSelect} openHref={openHref} stale={stale} /> : null}
      {cluster ? <div className="chips" aria-label="Graph selection"><FilterChip label={`Cluster: ${cluster.handler} (${cluster.members.length} loaded)`} onRemove={() => onSelect(null)} /></div> : null}
      {view === "list" || cluster || alsoList ? (
        <DataTable caption={<>{stale ? "Not live, you are offline. " : null}Workers on this page, {shown.length} shown, sorted by name · as of <Timestamp value={page.as_of} /></>} columns={lanesColumns(workerLink, page.as_of)} rows={shown} rowKey={(w) => w.id}
          rowProps={(w) => ({ "data-selected": selected === w.id || undefined })} />
      ) : null}
      {multi ? (
        <div className="pager">
          <Button size="sm" onClick={paging!.onPrev} unavailable={!paging!.hasPrev}>Previous page</Button>
          <Button size="sm" onClick={paging!.onNext} unavailable={!page.next_cursor}>Next page</Button>
        </div>
      ) : null}
    </>
  );
}
