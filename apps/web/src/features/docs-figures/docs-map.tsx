import { Diagram, TALL, W, WIDE } from "@/features/architecture/lifecycle-figure";
import type { State } from "@/features/architecture/lifecycle";

/**
 * Docs hub plate: the job lifecycle with each doc pinned at the states it explains. Pins are pointer shortcuts to the
 * same links as the list below; they are hidden from assistive technology and left out of the tab order.
 */
const PINS: { href: string; label: string; at: State | "admit"; dx?: number; dy?: number }[] = [
  { href: "/docs/quickstart", label: "Quickstart: run it, submit a job", at: "admit", dy: -56 },
  { href: "/docs/api", label: "API reference: submit, read, cancel", at: "queued", dy: -46 },
  { href: "/docs/workers", label: "Worker SDK: claim, renew, report", at: "running", dy: -46 },
  { href: "/docs/concepts", label: "Concepts: states, leases, fencing", at: "running", dy: 52 },
  { href: "/docs/reliability", label: "Reliability: retries and failures", at: "retry_wait", dy: 52 },
];

function Pins({ L, w }: { L: typeof WIDE; w: number }) {
  return (
    <ul className="map-pins" aria-hidden="true">
      {PINS.map((p) => {
        const pos = L.p[p.at];
        const x = ((pos.x + (p.at === "admit" ? 0 : w / 2) + (p.dx ?? 0)) / L.w) * 100;
        const y = ((pos.y + (p.dy ?? 0)) / L.h) * 100;
        return <li key={p.href + p.at} style={{ left: `${x}%`, top: `${y}%` }}><a href={p.href} tabIndex={-1}>{p.label}</a></li>;
      })}
    </ul>
  );
}

export function DocsMap() {
  return (
    <figure className="docs-map" aria-label="Which page explains which part of a job's life (the list below has the same links)">
      <div className="map-wide"><div className="map-stage"><Diagram L={WIDE} id="map-w" w={W} decorative /><Pins L={WIDE} w={W} /></div></div>
      <div className="map-tall"><div className="map-stage"><Diagram L={TALL} id="map-t" w={W - 8} decorative /></div></div>
    </figure>
  );
}
