import type { Worker } from "@/data/provider";

/**
 * Workers (brief 6.14, W1 and W2): the query each filter sends, and the graph model. Pure, so both are unit tested.
 */
export type WorkerStateFilter = "all" | "online" | "stale" | "draining" | "deregistered";
export interface FleetFilters { handler?: string; state?: WorkerStateFilter }
export interface WorkerQuery { handler_name?: string; status?: ("active" | "draining" | "deregistered")[]; liveness?: "live" | "stale"; sort?: "name"; cursor?: string; limit?: number }

export const STATE_FILTERS: { value: WorkerStateFilter; label: string }[] = [
  { value: "all", label: "All states" },
  { value: "online", label: "Online" },
  { value: "stale", label: "Stale" },
  { value: "draining", label: "Draining" },
  { value: "deregistered", label: "Deregistered" },
];

/**
 * All states (the default) includes deregistered workers, as today. Online is status=active&liveness=live; Stale is
 * status=active&liveness=stale (liveness=stale alone also returns deregistered workers). Sorted by name, which heartbeats
 * do not reorder. There is no Revoked filter: the API cannot filter revoked credentials (change request CR-R1).
 */
export function workerQuery(f: FleetFilters, cursor?: string): WorkerQuery {
  const q: WorkerQuery = { sort: "name", limit: 100, ...(cursor ? { cursor } : {}), ...(f.handler ? { handler_name: f.handler } : {}) };
  switch (f.state ?? "all") {
    case "online": return { ...q, status: ["active"], liveness: "live" };
    case "stale": return { ...q, status: ["active"], liveness: "stale" };
    case "draining": return { ...q, status: ["draining"] };
    case "deregistered": return { ...q, status: ["deregistered"] };
    default: return q;
  }
}

/** One page, de-duplicated by id (a worker can move between pages while they are fetched). */
export const dedupe = (ws: Worker[]) => [...new Map(ws.map((w) => [w.id, w])).values()];

export type Health = "online" | "stale" | "draining" | "deregistered" | "revoked";
/** Today's badge order: revoked, then deregistered, then draining, then liveness. */
export function health(w: Worker): Health {
  if (w.credential_revoked) return "revoked";
  if (w.status === "deregistered") return "deregistered";
  if (w.status === "draining") return "draining";
  return w.live ? "online" : "stale";
}

export const MAX_NODES = 12;
export interface WorkerNode { kind: "worker"; id: string; worker: Worker }
export interface ClusterNode { kind: "cluster"; id: string; handler: string; members: Worker[]; counts: Partial<Record<Health, number>>; healthy: boolean }
export interface Graph { nodes: (WorkerNode | ClusterNode)[]; omitted: number; omittedUnit: "workers" | "clusters" | null; mode: "workers" | "clusters" }

/** A worker with several handlers is placed under its first; a worker with none under "no handlers". */
export const clusterKey = (w: Worker) => (w.capabilities[0] ? `${w.capabilities[0].name}@${w.capabilities[0].version}` : "no handlers");

/** 1 to 12 workers: one node each. From 13: handler-and-version clusters. Never more than 12 nodes; the rest are counted. */
export function buildGraph(ws: Worker[]): Graph {
  if (ws.length <= MAX_NODES) return { mode: "workers", nodes: ws.map((w) => ({ kind: "worker", id: w.id, worker: w })), omitted: 0, omittedUnit: null };
  const groups = new Map<string, Worker[]>();
  for (const w of ws) groups.set(clusterKey(w), [...(groups.get(clusterKey(w)) ?? []), w]);
  const all = [...groups.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  const nodes: ClusterNode[] = all.slice(0, MAX_NODES).map(([handler, members]) => {
    const counts: Partial<Record<Health, number>> = {};
    for (const m of members) counts[health(m)] = (counts[health(m)] ?? 0) + 1;
    // A cluster with a stale, draining or revoked member never looks healthy.
    const healthy = !counts.stale && !counts.draining && !counts.revoked;
    return { kind: "cluster", id: `cluster:${handler}`, handler, members, counts, healthy };
  });
  return { mode: "clusters", nodes, omitted: Math.max(0, all.length - MAX_NODES), omittedUnit: all.length > MAX_NODES ? "clusters" : null };
}

const ORDER: Health[] = ["online", "stale", "draining", "deregistered", "revoked"];
/** "3 online, 1 stale": every state present, in words. */
export const countsInWords = (c: Partial<Record<Health, number>>) => ORDER.filter((h) => c[h]).map((h) => `${c[h]} ${h}`).join(", ");
