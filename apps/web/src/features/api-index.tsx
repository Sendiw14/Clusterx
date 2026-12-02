"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const noop = () => () => {};
interface Item { id: string; method: string; path: string; summary: string; served?: boolean | null }

/**
 * Endpoint index (brief 6.4, API reference sheet): every operation from the contract with a stable anchor, and a
 * client-side filter. A disclosure: open on wide screens, closed on phones; without script it is open and unfiltered.
 */
export function ApiIndex({ ops }: { ops: Item[] }) {
  const [q, setQ] = useState("");
  const js = useSyncExternalStore(noop, () => true, () => false);
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (ref.current && window.matchMedia("(max-width: 767px)").matches) ref.current.open = false; }, []);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = ops.filter((o) => words.every((w) => `${o.method} ${o.path} ${o.summary} ${o.id}`.toLowerCase().includes(w)));
  return (
    <details ref={ref} className="api-index" open>
      <summary>Endpoint index <span>{ops.length} operations</span></summary>
      {js && (
        <label className="api-filter">
          <span>Filter endpoints</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Method, path or word" autoComplete="off" />
        </label>
      )}
      {js && <p className="api-count" role="status" aria-live="polite">{q ? `${shown.length} of ${ops.length} operations` : ""}</p>}
      <ul>
        {shown.map((o) => (
          <li key={o.id}>
            <a href={`#${o.id}`}><span className="verb" data-m={o.method}>{o.method}</span> <code>{o.path}</code></a>
            <span className="api-sum">{o.summary}{o.served === false ? " (not served yet)" : ""}</span>
          </li>
        ))}
      </ul>
      {js && q && !shown.length ? <p className="api-none">No operation matches “{q}”.</p> : null}
    </details>
  );
}
