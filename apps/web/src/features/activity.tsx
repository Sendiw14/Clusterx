"use client";
import { useState } from "react";
import { Button, Card, EmptyState, MaskedField, Notice, Pagination, Select, Timestamp, TextInput, browserZone, usePrefs } from "@clusterx/ui";
import { useConsoleProvider, useRole } from "@/data/context";
import type { AuditEvent, AuditQuery } from "@/data/console-provider";
import { Load } from "./common";
import { useResource } from "./use-resource";

const ANY = () => true;
const WINDOWS = { "1h": 3_600_000, "24h": 86_400_000, "7d": 7 * 86_400_000, "30d": 30 * 86_400_000 } as const;
type Win = keyof typeof WINDOWS;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Day label in the viewer's zone (the time-zone preference, or the browser's). */
function dayOf(iso: string, zone: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: zone, weekday: "short", day: "2-digit", month: "short", year: "numeric" }).format(new Date(iso));
}

/** Audit axis (brief 6.17): grouped by day in the chosen zone, newest first, sticky day labels; details open in place. */
function AuditAxis({ events, asOf, busy }: { events: AuditEvent[]; asOf: string; busy: boolean }) {
  const prefs = usePrefs();
  const zone = prefs.timezone === "browser" ? browserZone() : prefs.timezone;
  const days: { day: string; items: AuditEvent[] }[] = [];
  for (const e of events) { const d = dayOf(e.occurred_at, zone); if (days.at(-1)?.day === d) days.at(-1)!.items.push(e); else days.push({ day: d, items: [e] }); }
  return (
    <div className="axis" aria-busy={busy || undefined}>
      <p className="meta axis-cap">Audit events, {events.length} shown, newest first, grouped by day in {zone} · as of <Timestamp value={asOf} /></p>
      {days.map((d) => (
        <section key={d.day} className="axis-day" aria-label={d.day}>
          <h3 className="axis-label">{d.day}</h3>
          <ol className="axis-list">
            {d.items.map((e) => (
              <li key={e.id} className="axis-item" data-outcome={e.outcome}>
                <span className="axis-t"><Timestamp value={e.occurred_at} /></span>
                <span className="mono axis-action">{e.action}</span>
                <span className="badge" data-outcome={e.outcome}>{e.outcome}</span>
                <span className="axis-k">Category</span> <span>{e.category}</span>
                <span className="axis-k">Actor</span> <span className="mono">{e.actor}</span>
                <span className="axis-k">Subject</span> {e.subject_type ? <span className="mono">{e.subject_type} {e.subject_id ?? ""}</span> : <span className="meta">none</span>}
                <span className="axis-k">Request</span> {e.request_id ? <span className="mono">{e.request_id}</span> : <span className="meta">none</span>}
                {e.masked_fields.includes("details") ? <span className="axis-details"><MaskedField what="audit details" /> <span className="meta">Details are masked for your role.</span></span>
                  : e.details ? (
                    <details className="axis-details">
                      <summary>Details</summary>
                      <dl className="dl-tight">{Object.entries(e.details).map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k.replace(/_/g, " ")}</dt><dd>{typeof v === "object" ? JSON.stringify(v) : String(v)}</dd></div>)}</dl>
                      <details><summary>Raw JSON</summary><pre className="jsonblock" tabIndex={0} aria-label="Raw details JSON">{JSON.stringify(e.details, null, 2)}</pre></details>
                    </details>
                  ) : <span className="axis-details meta">No details</span>}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

/** `/audit`: category, subject and window filters only (GAP-AUDIT-01). Viewers see privileged events with details masked. */
export function ActivityView() {
  const p = useConsoleProvider();
  const role = useRole();
  const [category, setCategory] = useState<NonNullable<AuditQuery["category"]> | "">("");
  const [subjectType, setSubjectType] = useState<NonNullable<AuditQuery["subject_type"]> | "">("");
  const [subjectId, setSubjectId] = useState("");
  const [win, setWin] = useState<Win>("7d");
  const [stack, setStack] = useState<string[]>([]);
  const cursor = stack.at(-1);
  const idBad = subjectId !== "" && !UUID.test(subjectId);
  const reset = () => setStack([]);

  const res = useResource(() => {
    const to = new Date();
    return p.listAudit({ category: category || undefined, subject_type: subjectType || undefined, subject_id: !idBad && subjectId ? subjectId : undefined, from: new Date(to.getTime() - WINDOWS[win]).toISOString(), to: to.toISOString(), cursor, limit: 50 });
  }, JSON.stringify([category, subjectType, subjectId, win, cursor]), ANY);


  return (
    <>
      <Card className="fbar">
        <form className="filters" role="search" aria-label="Filter activity" onSubmit={(e) => e.preventDefault()}>
          <Select label="Category" value={category} onChange={(e) => { setCategory(e.target.value as typeof category); reset(); }}>
            <option value="">All visible</option>
            <option value="privileged">Privileged</option>
            {role === "operator" ? <option value="security">Security</option> : null}
            {role === "operator" ? <option value="diagnostic">Diagnostic</option> : null}
          </Select>
          <Select label="Subject type" value={subjectType} onChange={(e) => { setSubjectType(e.target.value as typeof subjectType); reset(); }}>
            <option value="">Any</option>
            {["job", "worker", "worker_credential", "api_token", "user", "session"].map((t) => <option key={t} value={t}>{t.replace("_", " ")}</option>)}
          </Select>
          <TextInput label="Subject ID" placeholder="full UUID" className="mono" value={subjectId} onChange={(e) => { setSubjectId(e.target.value.trim()); reset(); }} error={idBad ? "Enter a full UUID." : undefined} spellCheck={false} autoComplete="off" />
          <Select label="Window" value={win} onChange={(e) => { setWin(e.target.value as Win); reset(); }}>
            {(Object.keys(WINDOWS) as Win[]).map((w) => <option key={w} value={w}>Last {w}</option>)}
          </Select>
          {category || subjectType || subjectId ? <div className="field"><span className="label">&nbsp;</span><Button onClick={() => { setCategory(""); setSubjectType(""); setSubjectId(""); reset(); }}>Clear filters</Button></div> : null}
        </form>
      </Card>
      <p className="meta" style={{ marginTop: "var(--space-3)" }}>This is the audit record. Job events are on each job&apos;s page: the API has no feed of events across jobs yet.</p>
      {role === "viewer" ? <div style={{ marginTop: "var(--space-3)" }}><Notice variant="info" lead="Viewer scope." role="none">You see privileged events only, with their details hidden. Security and diagnostic events are for operators.</Notice></div> : null}
      <section className="card sect" aria-label="Activity events" style={{ marginTop: "var(--space-4)" }}>
        <Load res={res} rows={6} label="Loading activity" errorHeading="Activity could not be loaded">
          {(page) => page.items.length === 0 ? (
            <EmptyState title="No events in this window">Nothing matched. Widen the window or clear a filter. Audit events are kept for the configured retention period.</EmptyState>
          ) : (
            <>
              <AuditAxis events={page.items} asOf={page.as_of} busy={res.refreshing} />
              <Pagination hasPrev={stack.length > 0} hasNext={Boolean(page.next_cursor)} onPrev={() => setStack((s) => s.slice(0, -1))} onNext={() => page.next_cursor && setStack((s) => [...s, page.next_cursor as string])} note="50 per page · newest first" />
            </>
          )}
        </Load>
      </section>
    </>
  );
}
