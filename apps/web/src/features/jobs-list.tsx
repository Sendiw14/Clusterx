"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Button, DataTable, EmptyState, FilterChip, Icon, Pagination, ReasonChip, Select, StatusBadge, TextInput, Timestamp, JOB_STATES, Notice, useOnline, type Column } from "@clusterx/ui";
import { useDataProvider } from "@/data/context";
import { useRealtime } from "@/data/realtime";
import type { JobQuery, JobSort, JobStatus, JobSummary, Page, Result, UnschedulableReason } from "@/data/provider";
import { Load, reasonLabel } from "./common";
import { useResource } from "./use-resource";
import { EmptyLaneFigure } from "./state-figures";
import { PRESETS, customErrors, dbNow, describeWindow, windowPhrase, windowQuery, type JobsWindow, type WindowPreset, type WindowQuery } from "./jobs-window";

export interface JobFilters { status?: JobStatus; handler?: string; priorityMin?: number; reason?: UnschedulableReason; sort?: JobSort; window?: JobsWindow }

export const SORTS: { value: JobSort; label: string }[] = [
  { value: "-created_at", label: "Newest first" },
  { value: "created_at", label: "Oldest first" },
  { value: "-available_at", label: "Next eligible, latest first" },
  { value: "available_at", label: "Next eligible, soonest first" },
  { value: "-priority", label: "Claim order (priority)" },
];
export const REASONS: { value: UnschedulableReason; label: string }[] = [
  { value: "no_capable_worker", label: "No capable worker" },
  { value: "capable_workers_offline", label: "Capable workers offline" },
  { value: "capable_workers_draining", label: "Capable workers draining" },
];

const NEVER = () => false;
const STATUS_LABEL: Record<JobStatus, string> = { scheduled: "Scheduled", queued: "Queued", running: "Running", retry_wait: "Retry wait", succeeded: "Succeeded", failed: "Failed", canceled: "Canceled" };

/** P1 query sentence (brief 6.11): the current view in words, built only from the URL filters. Text, not a search box. */
const STATUS_PHRASE: Record<JobStatus, string> = { scheduled: "Scheduled jobs", queued: "Queued jobs", running: "Running jobs", retry_wait: "Jobs waiting to retry", succeeded: "Succeeded jobs", failed: "Failed jobs", canceled: "Canceled jobs" };
const SORT_PHRASE: Record<JobSort, string> = { "-created_at": "newest first", created_at: "oldest first", "-available_at": "next eligible, latest first", available_at: "next eligible, soonest first", "-priority": "in claim order" };
export function querySentence(f: JobFilters): string {
  const parts = [f.status ? STATUS_PHRASE[f.status] : "All jobs"];
  if (f.handler) parts[0] += ` for handler ${f.handler}`;
  if (f.reason) parts.push(`unschedulable: ${(REASONS.find((r) => r.value === f.reason)?.label ?? f.reason).toLowerCase()}`);
  if (f.priorityMin !== undefined) parts.push(`priority ${f.priorityMin} or higher`);
  parts.push(SORT_PHRASE[f.sort ?? "-created_at"] ?? "newest first");
  return `${parts.join(", ")}.`;
}

export function filtersToQuery(f: JobFilters, w: WindowQuery = {}): JobQuery {
  return { status: f.status ? [f.status] : undefined, handler_name: f.handler || undefined, priority_min: f.priorityMin, unschedulable_reason: f.reason ? [f.reason] : undefined, sort: f.sort, ...w };
}

/** Attempts used of the maximum: one mark per allowed attempt, filled when used, plus the same fact as text. */
function AttemptMarks({ used, max }: { used: number; max: number }) {
  return (
    <span className="att-marks">
      <span aria-hidden="true">{Array.from({ length: max }, (_, i) => <i key={i} data-used={i < used || undefined} />)}</span>
      {used} of {max}
    </span>
  );
}

/**
 * Jobs list view shared by the console (live provider, URL-synced filters) and the demo (fixtures, local state).
 * Server-filtered and cursor-paginated through the provider; Previous uses a client-kept cursor stack.
 */
export function JobsListView({ filters, onFilters, jobLink, headingLevel = 2 }: { filters: JobFilters; onFilters: (f: JobFilters) => void; jobLink: (j: JobSummary) => ReactNode; headingLevel?: 2 | 3 }) {
  const provider = useDataProvider();
  const online = useOnline();
  const [stack, setStack] = useState<string[]>([]);
  const cursor = stack.at(-1);
  const win: JobsWindow = filters.window ?? { preset: "7d" };
  const winKey = JSON.stringify(win);
  // W3: the window's times, worked out once in database time when the window is applied or the list refreshed, then
  // reused for every page (the cursor is tied to the exact filters). The latest as_of fixes database "now".
  const lastAsOf = useRef<{ asOf: string; receivedAt: number } | null>(null);
  const [wq, setWq] = useState<{ key: string; q: WindowQuery | null; n: number; err?: Extract<Result<Page<JobSummary>>, { ok: false }> } | null>(null);
  const [refreshN, setRefreshN] = useState(0);
  useEffect(() => {
    let alive = true;
    const needsNow = win.preset === "24h" || win.preset === "31d";
    const done = (now: number) => { if (alive) { setStack([]); setWq({ key: winKey, q: windowQuery(win, now), n: refreshN }); } };
    if (!needsNow) { done(0); return () => { alive = false; }; }
    const known = lastAsOf.current;
    if (known) done(dbNow(known.asOf, known.receivedAt, Date.now()));
    // First load with a preset in the URL: ask for the database time with the default list request first.
    else void provider.listJobs({ limit: 1 }).then((r) => { if (r.ok) { lastAsOf.current = { asOf: r.data.as_of, receivedAt: Date.now() }; done(Date.parse(r.data.as_of)); } else if (alive) setWq({ key: winKey, q: null, n: refreshN, err: r }); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [winKey, refreshN, provider]);
  const refresh = () => setRefreshN((n) => n + 1);
  const ready = wq !== null && wq.key === winKey && wq.n === refreshN;
  const fieldErr = customErrors(win);
  const key = JSON.stringify([filters, cursor, provider.kind, ready ? wq.q : "pending"]);
  // If the first request for the database time failed, show that failure (with its request ID) instead of loading forever.
  const res = useResource(() => (ready && wq.q ? provider.listJobs({ ...filtersToQuery(filters, wq.q), cursor, limit: 50 }) : ready && wq.err ? Promise.resolve(wq.err) : new Promise<never>(() => {})), key, NEVER);
  useEffect(() => { if (res.state === "ok") lastAsOf.current = { asOf: res.data.as_of, receivedAt: Date.now() }; }, [res]);
  const [retention, setRetention] = useState<number | null>(null);
  useEffect(() => { void provider.getConfig().then((r) => { if (r.ok) setRetention(r.data.retention.terminal_jobs_days); }); }, [provider]);
  
  // A 422 about the window (window_inverted, window_too_wide, ...) shows beside the field it names.
  const serverField = (name: string) => {
    if (res.state !== "error") return undefined;
    const f = (res.error.details?.fields as { field: string; rule?: string; message: string }[] | undefined)?.find((x) => x.field === name || x.field === `?${name}`); // query parameters come back as ?name
    return f ? `${f.message}${f.rule ? ` (${f.rule})` : ""}` : undefined;
  };
  const H = `h${headingLevel}` as "h2" | "h3";
  // Phones: the filters live in a disclosure (closed at first); wide screens keep them open.
  const drawer = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (drawer.current && window.matchMedia("(max-width: 767px)").matches) drawer.current.open = false; }, []);
  const live = provider.kind === "live";
  // Rows never reorder under the reader: job hints only flag that a refresh is worth it. Resync and polling refetch.
  const rt = useRealtime();
  const [dirty, setDirty] = useState(false);
  useEffect(() => rt?.subscribe((e) => { if (e.type === "hint" && e.entity === "job") setDirty(true); }), [rt]);

  const active = useMemo(() => {
    const chips: { id: string; label: string; remove: () => void }[] = [];
    if (filters.status) chips.push({ id: "status", label: `Status: ${STATUS_LABEL[filters.status]}`, remove: () => change({ ...filters, status: undefined }) });
    if (filters.handler) chips.push({ id: "handler", label: `Handler: ${filters.handler}`, remove: () => change({ ...filters, handler: undefined }) });
    if (filters.reason) chips.push({ id: "reason", label: `Reason: ${REASONS.find((r) => r.value === filters.reason)?.label ?? filters.reason}`, remove: () => change({ ...filters, reason: undefined }) });
    if (filters.priorityMin !== undefined) chips.push({ id: "priority", label: `Priority ${filters.priorityMin} or higher`, remove: () => change({ ...filters, priorityMin: undefined }) });
    return chips;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  function change(f: JobFilters) {
    setStack([]);
    onFilters(f);
  }

  const columns: Column<JobSummary>[] = [
    { key: "id", header: "Job", primary: true, render: (j) => <>{jobLink(j)} <StatusBadge state={j.status} />{j.unschedulable_reason ? <> <ReasonChip>{reasonLabel(j.unschedulable_reason)}</ReasonChip></> : null}</> },
    { key: "handler", header: "Handler", render: (j) => <span className="mono">{j.handler_name}@{j.handler_version}</span> },
    { key: "priority", header: "Priority", numeric: true, render: (j) => j.priority },
    { key: "created", header: "Created", render: (j) => <Timestamp value={j.created_at} /> },
    { key: "attempts", header: "Attempts", numeric: true, render: (j) => <AttemptMarks used={j.attempts_used} max={j.max_attempts} /> },
  ];

  return (
    <>
      <section className="card" aria-labelledby="jf-h">
        <div className="fbar">
          <H id="jf-h" className="sr-only">Filters</H>
          <details ref={drawer} className="fdrawer" open>
          <summary>Filters{active.length ? ` (${active.length})` : ""}</summary>
          <form className="filters" role="search" aria-label="Filter jobs" onSubmit={(e) => e.preventDefault()}>
            <Select label="Status" value={filters.status ?? ""} onChange={(e) => change({ ...filters, status: (e.target.value || undefined) as JobStatus | undefined })}>
              <option value="">All states</option>
              {JOB_STATES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </Select>
            <TextInput label="Handler" placeholder="exact name" value={filters.handler ?? ""} onChange={(e) => change({ ...filters, handler: e.target.value || undefined })} autoComplete="off" spellCheck={false} />
            <Select label="Priority at least" help="9 is highest" value={filters.priorityMin ?? ""} onChange={(e) => change({ ...filters, priorityMin: e.target.value === "" ? undefined : Number(e.target.value) })}>
              <option value="">0 (any)</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((p) => <option key={p} value={p}>{p === 9 ? "9 (highest)" : `${p} or higher`}</option>)}
            </Select>
            {live ? (
              <Select label="Unschedulable reason" help="Queued jobs no worker can take" value={filters.reason ?? ""} onChange={(e) => change({ ...filters, reason: (e.target.value || undefined) as UnschedulableReason | undefined })}>
                <option value="">Any</option>
                {REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </Select>
            ) : null}
            {live ? (
              <Select label="Sort" value={filters.sort ?? "-created_at"} onChange={(e) => change({ ...filters, sort: e.target.value === "-created_at" ? undefined : (e.target.value as JobSort) })}>
                {SORTS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </Select>
            ) : null}
            <Select label="Created" help="Database time; at most 31 days" value={win.preset} onChange={(e) => change({ ...filters, window: (e.target.value as WindowPreset) === "7d" ? undefined : { preset: e.target.value as WindowPreset } })}>
              {PRESETS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </Select>
            {win.preset === "custom" ? (
              <>
                <TextInput label="From (UTC)" type="datetime-local" value={win.from ?? ""} error={fieldErr.from ?? serverField("created_after")} onChange={(e) => change({ ...filters, window: { ...win, from: e.target.value || undefined } })} />
                <TextInput label="Up to (UTC)" help="Not included" type="datetime-local" value={win.to ?? ""} error={fieldErr.to ?? serverField("created_before")} onChange={(e) => change({ ...filters, window: { ...win, to: e.target.value || undefined } })} />
              </>
            ) : null}
            <div className="field">
              <span className="label">Dead-letter view</span>
              <button type="button" className="btn" aria-pressed={filters.status === "failed"} onClick={() => change({ ...filters, status: filters.status === "failed" ? undefined : "failed" })}>
                <Icon name="g-failed" />Failed (dead-letter)
              </button>
            </div>
          </form>
          </details>
          {active.length ? (
            <div className="chips" aria-label="Active filters" style={{ marginTop: "var(--space-3)" }}>
              {active.map((c) => <FilterChip key={c.id} label={c.label} onRemove={c.remove} />)}
              {active.length > 1 ? <Button size="sm" variant="ghost" onClick={() => change({ window: filters.window })}>Clear all filters</Button> : null}
            </div>
          ) : null}
        </div>
      </section>

      <section className="card sect" aria-labelledby="jl-h" style={{ marginTop: "var(--space-4)" }}>
        <H id="jl-h" className="sr-only">Jobs list</H>
        <p className="jl-query" data-testid="jobs-query">{querySentence(filters)}</p>
        <p className="jl-window" data-testid="jobs-window">{describeWindow(win)}{win.preset !== "custom" || (win.from && win.to) ? " (database time)." : "."} Finished jobs are removed {retention ? `${retention} days after they finish` : "after the retention period"}, so older ones are not listed.</p>
        {dirty ? <div style={{ padding: "var(--space-3) var(--space-4)" }}><Notice variant="info" lead="Jobs changed." actions={<Button size="sm" onClick={() => { setDirty(false); if (win.preset === "24h" || win.preset === "31d") refresh(); else res.reload(); }}>Refresh list</Button>}>The list keeps its order until you refresh it.</Notice></div> : null}
        {!online ? <div style={{ padding: "var(--space-4)" }}><Notice variant="warning" icon="i-signal-off" lead="You are offline.">{res.state === "ok" ? "Showing the last page you loaded. " : ""}Filters need a connection.</Notice></div> : null}
        {fieldErr.code ? <div style={{ padding: "var(--space-4)" }}><Notice variant="warning" lead={fieldErr.code === "incomplete" ? "Choose both ends of the range." : "Fix the range to list jobs."}>The message is beside the field. Nothing is requested until the range is valid.</Notice></div> : (
        <Load res={ready && wq.err ? { ...res, reload: refresh } : res} rows={5} label="Loading jobs" errorHeading={res.state === "error" && /window/.test(JSON.stringify(res.error.details ?? {})) ? "That window is not allowed" : "Jobs could not be loaded"}>
          {(page) =>
            page.items.length === 0 ? (
              active.length ? (
                <EmptyState icon="i-filter" title="No jobs match these filters" actions={<Button onClick={() => change({ window: filters.window })}>Clear filters</Button>}>
                  Widen the filters or clear one. Dead-letter is the failed view, so an empty failed list is good news. Window: {windowPhrase(win)}.
                </EmptyState>
              ) : (
                <EmptyState title={`No jobs were created ${windowPhrase(win)}`} actions={win.preset !== "31d" ? <Button onClick={() => change({ ...filters, window: { preset: "31d" } })}>Show the last 31 days</Button> : null}>
                  <EmptyLaneFigure />
                  The list always covers one window of creation time. Choose a wider or earlier window; jobs older than the retention period are no longer stored.
                </EmptyState>
              )
            ) : (
              <>
                <DataTable
                  busy={res.refreshing}
                  caption={<>Jobs, {page.items.length} shown · as of <Timestamp value={page.as_of} frozen={!online} /></>}
                  columns={columns}
                  rows={page.items}
                  rowKey={(j) => j.id}
                />
                {/* The API gives no total: only past the tenth page of 50 is "more than 500" known to be true. */}
                {stack.length >= 10 ? <div style={{ padding: "var(--space-3) var(--space-4)" }}><Notice variant="info" lead="More than 500 jobs match.">Narrow the filters or the time window to find a job without paging.</Notice></div> : null}
                <Pagination
                  hasPrev={stack.length > 0}
                  hasNext={Boolean(page.next_cursor)}
                  onPrev={() => setStack((s) => s.slice(0, -1))}
                  onNext={() => page.next_cursor && setStack((s) => [...s, page.next_cursor as string])}
                  note={`50 per page · ${SORTS.find((x) => x.value === (filters.sort ?? "-created_at"))?.label.toLowerCase()}. Reordering happens only when you refresh.`}
                />
              </>
            )
          }
        </Load>
        )}
      </section>
      <p className="meta" style={{ marginTop: "var(--space-3)" }}>Dead-letter is a view of jobs whose status is failed, not a separate state. Unschedulable is a reason shown on queued jobs, not a status. There are no bulk actions.</p>
    </>
  );
}
