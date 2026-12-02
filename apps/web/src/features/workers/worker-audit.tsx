"use client";
import { useState } from "react";
import { Button, MaskedField, Timestamp } from "@clusterx/ui";
import { useConsoleProvider, useRole } from "@/data/context";
import { Load } from "../common";
import { useResource } from "../use-resource";

const ANY = () => true;

/**
 * W4: the worker's audit events (`GET /audit`, subject_type=worker), newest first, paginated. Not logs or history: the
 * control plane files drain requests and incarnation takeovers under a worker; refused renewals and reports are filed
 * under the job. Viewers see privileged events only, with details masked. Worker logs stay open (B1).
 */
export function WorkerAudit({ id }: { id: string }) {
  const p = useConsoleProvider();
  const role = useRole();
  const [stack, setStack] = useState<string[]>([]);
  const cursor = stack.at(-1);
  const res = useResource(() => p.listAudit({ subject_type: "worker", subject_id: id, cursor, limit: 25 }), JSON.stringify(["waudit", id, cursor]), ANY);
  return (
    <section className="w-audit" aria-labelledby="waudit-h">
      <h2 id="waudit-h" className="sect-h">Audit events</h2>
      <p className="meta">Drain requests and incarnation takeovers are filed under the worker. Refused renewals and reports are filed under each job.</p>
      <Load res={res} rows={3} label="Loading audit events" errorHeading="Audit events could not be loaded">
        {(page) => page.items.length === 0 ? (
          <p className="muted" data-testid="worker-audit-empty">{role === "viewer" ? "No privileged events visible to your role." : "No audit events have been recorded for this worker."}</p>
        ) : (
          <>
            <ol className="timeline" aria-label="Audit events for this worker, newest first">
              {page.items.map((e) => (
                <li key={e.id}>
                  <span className="t"><Timestamp value={e.occurred_at} /></span>
                  <p><strong className="mono">{e.action}</strong>, {e.outcome} <span className="meta">by {e.actor}{e.request_id ? `, request ${e.request_id}` : ""}</span></p>
                  {e.masked_fields.includes("details") ? <p><MaskedField what="audit details" /></p> : e.details ? <p className="meta">{Object.entries(e.details).map(([k, v]) => `${k.replace(/_/g, " ")}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`).join("; ")}</p> : null}
                </li>
              ))}
            </ol>
            {stack.length || page.next_cursor ? (
              <div className="pager">
                <Button size="sm" unavailable={!stack.length} onClick={() => setStack((s) => s.slice(0, -1))}>Newer</Button>
                <Button size="sm" unavailable={!page.next_cursor} onClick={() => page.next_cursor && setStack((s) => [...s, page.next_cursor as string])}>Older</Button>
              </div>
            ) : null}
          </>
        )}
      </Load>
    </section>
  );
}
