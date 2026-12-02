"use client";
import { useRef, useState } from "react";
import { Timestamp } from "@clusterx/ui";
import { useConsoleProvider } from "@/data/context";
import type { AuditEvent } from "@/data/console-provider";
import type { Attempt } from "@/data/provider";
import { rejectionsFrom, type JobRejection } from "@/features/trace/adapters/from-job";

const PAGE_CAP = 20; // pages per category; a job with more refusals than this says so

/**
 * P1 recorded rejections (brief S3), operators only: reads the audit record for this job (`subject_type=job`), one request
 * per category (diagnostic and security), following the cursor. Off by default. Never claims completeness: recording is
 * rate-limited, and an empty result is "none returned", not "none happened". No BFF or API change.
 */
export function RecordedRejections({ jobId, attempts, onChange }: { jobId: string; attempts: Attempt[]; onChange: (r: JobRejection[] | null) => void }) {
  const p = useConsoleProvider();
  const [st, setSt] = useState<{ kind: "off" } | { kind: "loading" } | { kind: "ok"; items: JobRejection[]; capped: boolean } | { kind: "error"; requestId?: string }>({ kind: "off" });
  // Each load gets a token; unchecking (or a newer load) makes an older result stale, and stale results are dropped.
  const token = useRef(0);
  async function load() {
    const mine = ++token.current;
    setSt({ kind: "loading" });
    const all: AuditEvent[] = [];
    let capped = false;
    for (const category of ["diagnostic", "security"] as const) {
      let cursor: string | undefined;
      for (let i = 0; ; i++) {
        if (i === PAGE_CAP) { capped = true; break; }
        const r = await p.listAudit({ category, subject_type: "job", subject_id: jobId, cursor, limit: 100 });
        if (mine !== token.current) return;
        if (!r.ok) { setSt({ kind: "error", requestId: r.error.requestId }); onChange(null); return; }
        all.push(...r.data.items);
        if (!r.data.next_cursor) break;
        cursor = r.data.next_cursor;
      }
    }
    if (mine !== token.current) return;
    const items = rejectionsFrom(all, attempts);
    setSt({ kind: "ok", items, capped });
    onChange(items);
  }
  const on = st.kind !== "off";
  return (
    <section className="dos-rej" aria-labelledby="dos-rej-h">
      <h2 id="dos-rej-h" className="sr-only">Recorded rejections</h2>
      <label className="dos-rej-toggle">
        <input type="checkbox" checked={on} onChange={(e) => { if (e.target.checked) void load(); else { token.current++; setSt({ kind: "off" }); onChange(null); } }} />
        Show recorded rejections
      </label>
      {on ? <p className="meta">Recording is rate-limited, so some refusals may be missing.</p> : null}
      <div role="status" className="dos-rej-out">
        {st.kind === "loading" ? <p className="meta">Loading recorded rejections…</p> : null}
        {st.kind === "error" ? <p className="meta">Recorded rejections could not be loaded{st.requestId ? ` (request ${st.requestId})` : ""}. The trace shows the record without them.</p> : null}
        {st.kind === "ok" && st.items.length === 0 ? <p className="meta" data-testid="rej-empty">No recorded rejections returned.</p> : null}
        {st.kind === "ok" && st.items.length ? (
          <ol className="timeline" aria-label="Recorded rejections, oldest first">
            {st.items.map((r) => <li key={r.id} data-kind="bad"><span className="t"><Timestamp value={new Date(r.t).toISOString()} /></span><p>Attempt {r.attempt}: <strong className="mono">{r.reason}</strong></p></li>)}
          </ol>
        ) : null}
        {st.kind === "ok" && st.capped ? <p className="meta">More records exist than were read; open Activity for the rest.</p> : null}
      </div>
    </section>
  );
}
