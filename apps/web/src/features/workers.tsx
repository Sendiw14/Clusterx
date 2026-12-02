"use client";
import type { ReactNode } from "react";
import { DefinitionList, MaskedField, StatusBadge, Timestamp, type StatusKey } from "@clusterx/ui";
import { useCallback } from "react";
import { useDataProvider } from "@/data/context";
import type { Worker, WorkerDetail } from "@/data/provider";
import { Load } from "./common";
import { useResource, type LiveMatch } from "./use-resource";
import { WorkerActions } from "./worker-actions";
import { FleetView } from "./workers/fleet-view";
import { WorkerAudit } from "./workers/worker-audit";


export function workerState(w: Worker): StatusKey {
  if (w.credential_revoked) return "revoked";
  if (w.status === "deregistered") return "deregistered";
  if (w.status === "draining") return "draining";
  return w.live ? "online" : "stale";
}

/** The Workers list (W1, W2): fleet lanes with the graph as a second view. The demo passes no `openHref` (it has no worker detail). */
export function WorkersListView({ workerLink, openHref }: { workerLink: (w: Worker) => ReactNode; openHref?: (id: string) => string }) {
  return <FleetView workerLink={workerLink} openHref={openHref} />;
}

/** The slot rack: one slot per unit of capacity. Busy slots hold an active attempt; slots are not numbered (the API assigns none). */
function SlotRack({ w, jobLink }: { w: WorkerDetail; jobLink?: (id: string) => ReactNode }) {
  const free = Math.max(0, w.capacity - w.active.length);
  return (
    <section className="rack" aria-labelledby="rack-h">
      <h2 id="rack-h" className="sect-h">Slots: {w.active.length} of {w.capacity} busy</h2>
      <ul className="rack-slots">
        {w.active.map((a) => (
          <li key={a.attempt_id} className="rack-slot" data-busy="">
            <span className="rack-job">{jobLink ? jobLink(a.job_id) : <span className="mono">{a.job_id}</span>} attempt {a.attempt_number}</span>
            {a.handler_name ? <span className="mono">{a.handler_name}</span> : null}
            <span>Lease expires <Timestamp value={a.lease_expires_at} /></span>
            {a.cancel_requested ? <span className="data">Cancellation requested</span> : null}
          </li>
        ))}
        {Array.from({ length: free }, (_, i) => <li key={`free-${i}`} className="rack-slot"><span className="meta">Free</span></li>)}
      </ul>
    </section>
  );
}

export function WorkerDetailView({ id, jobLink }: { id: string; jobLink?: (id: string) => ReactNode }) {
  const provider = useDataProvider();
  const match = useCallback<LiveMatch<WorkerDetail>>((e) => e.entity === "worker" && (e.id === id || e.id === null), [id]);
  const res = useResource(() => provider.getWorker(id), `worker-${id}-${provider.kind}`, match);
  return (
    <div className="station">
      <Load res={res} rows={3} label="Loading worker" errorHeading={res.state === "error" && res.error.code === "worker_not_found" ? "No worker with that ID" : "The worker could not be loaded"}>
        {(w: WorkerDetail) => (
          <>
            <header className="dos-head">
              <span className="dos-handler">{w.name}</span>
              <StatusBadge state={workerState(w)} />
              <span className="dos-id"><span className="mono">{w.id}</span></span>
            </header>
            <SlotRack w={w} jobLink={jobLink} />
            <section aria-labelledby="facts-h">
              <h2 id="facts-h" className="sect-h">Facts</h2>
              <DefinitionList
                items={[
                  { term: "ID", value: <span className="mono">{w.id}</span> },
                  { term: "Name", value: w.name },
                  { term: "State", value: <StatusBadge state={workerState(w)} /> },
                  { term: "Capacity", value: `${w.active_attempts} active of ${w.capacity}` },
                  { term: "Handlers", value: <span className="mono">{w.capabilities.map((c) => `${c.name}@${c.version}`).join(", ") || "none"}</span> },
                  { term: "Versions", value: <span className="mono">protocol {w.protocol_version}, SDK {w.sdk_version ?? "not reported"}, record {w.version}</span> },
                  { term: "Incarnation", value: <span className="mono">{w.incarnation_id ?? "none"}</span> },
                  { term: "Credential", value: w.credential_revoked ? <>Revoked{w.credential_revoked_at ? <> <Timestamp value={w.credential_revoked_at} /></> : null}. Its attempts are recovered at lease expiry.</> : "Not revoked" },
                  { term: "Drain", value: w.drain_requested_at ? <>Requested <Timestamp value={w.drain_requested_at} />{w.drain_deadline_at ? <>, deadline <Timestamp value={w.drain_deadline_at} /></> : null}</> : "Not requested" },
                  { term: "Hostname", value: w.masked_fields.includes("hostname") ? <MaskedField /> : <span className="mono">{w.hostname ?? "not reported"}</span> },
                  { term: "Last heartbeat", value: <Timestamp value={w.last_seen_at} /> },
                  { term: "Registered", value: <Timestamp value={w.registered_at} /> },
                ]}
              />
            </section>
            {provider.kind === "live" ? <div className="station-drain"><WorkerActions worker={w} onChanged={res.reload} /></div> : null}
            {provider.kind === "live" ? <WorkerAudit id={w.id} /> : null}
          </>
        )}
      </Load>
    </div>
  );
}
