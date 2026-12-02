"use client";
import Link from "next/link";
import { useState } from "react";
import { Notice, Region, Timestamp } from "@clusterx/ui";
import { useConsoleProvider } from "@/data/context";
import { SeriesChart } from "./chart";
import { Load } from "./common";
import { useResource } from "./use-resource";
import { workerQuery } from "./workers/fleet";
import { FleetPage } from "./workers/fleet-view";

const ANY = () => true;

/** Last hour of completed 5-minute buckets (the API returns only complete buckets). */
function useThroughput() {
  const p = useConsoleProvider();
  return useResource(async () => {
    const to = new Date();
    const from = new Date(to.getTime() - 60 * 60_000);
    const q = { from: from.toISOString(), to: to.toISOString(), step: "5m" as const };
    const [a, s, f] = await Promise.all([p.getTimeseries({ metric: "jobs_admitted", ...q }), p.getTimeseries({ metric: "jobs_succeeded", ...q }), p.getTimeseries({ metric: "jobs_failed", ...q })]);
    if (!a.ok) return a;
    if (!s.ok) return s;
    if (!f.ok) return f;
    return { ok: true as const, data: { admitted: a.data, succeeded: s.data, failed: f.data }, requestId: a.requestId };
  }, "throughput", ANY);
}

export function ThroughputPanel() {
  const res = useThroughput();
  return (
    <Region title="Throughput, last hour" id="throughput">
      <Load res={res} rows={3} label="Loading throughput" errorHeading="Throughput could not be loaded">
        {(d) => (
          <>
            <SeriesChart
              title="Jobs per 5 minutes"
              stepLabel="5-minute"
              stale={res.refreshing}
              series={[
                { label: "Admitted", color: "var(--color-ink-2)", points: d.admitted.points },
                { label: "Succeeded", color: "var(--color-ok)", points: d.succeeded.points },
                { label: "Failed", color: "var(--color-fault)", points: d.failed.points },
              ]}
            />
            <p className="meta" style={{ padding: "0 var(--space-4) var(--space-3)" }}>Complete buckets only, as of <Timestamp value={d.admitted.as_of} />. The newest open bucket appears when it closes.</p>
          </>
        )}
      </Load>
    </Region>
  );
}

/**
 * Worker topology (W1): the Workers page's graph and lanes, without its filters, on the first page (sorted by name, up
 * to 100). If that is only part of the fleet, it says so and links to Workers.
 */
export function TopologyPanel() {
  const p = useConsoleProvider();
  const wk = useResource(() => p.listWorkers(workerQuery({})), "topo-wk", ANY);
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <Region title="Workers" id="topology">
      <Load res={wk} rows={2} label="Loading workers" errorHeading="Workers could not be loaded">
        {(page) => (
          <>
            {page.next_cursor ? <div className="fleet-note"><Notice variant="info" lead="Part of the fleet.">This shows the first 100 workers by name. <Link href="/app/workers">See all workers</Link>.</Notice></div> : null}
            <FleetPage page={page} view="graph" selected={selected} onSelect={setSelected} workerLink={(w) => <Link className="id" href={`/app/workers/${w.id}`}>{w.name}</Link>} openHref={(id) => `/app/workers/${id}`} filtered={false} alsoList />
          </>
        )}
      </Load>
    </Region>
  );
}
