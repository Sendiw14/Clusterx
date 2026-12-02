import { STATES, TRANSITIONS, type State } from "./lifecycle";
import { LifecycleChooser } from "./lifecycle-chooser";

/**
 * A-09 drawn from TRANSITIONS: the same rows as the table below it. Choosing a state marks only its allowed next
 * transitions (a cut). Two layouts so state names never render under 13 px: wide from 1024 px, tall below.
 */
type Pos = Record<State | "admit", { x: number; y: number }>;
export const W = 128, H = 40;
export const WIDE: { w: number; h: number; size: number; p: Pos } = {
  w: 940, h: 320, size: 15,
  // canceled sits above the main row: every edge into it rises, so none passes through another state.
  p: { admit: { x: 10, y: 157 }, scheduled: { x: 110, y: 20 }, queued: { x: 300, y: 140 }, running: { x: 560, y: 140 }, retry_wait: { x: 430, y: 270 }, succeeded: { x: 800, y: 80 }, failed: { x: 800, y: 210 }, canceled: { x: 430, y: 20 } },
};
export const TALL: { w: number; h: number; size: number; p: Pos } = {
  w: 300, h: 640, size: 16,
  p: { admit: { x: 10, y: 10 }, scheduled: { x: 150, y: 50 }, queued: { x: 20, y: 170 }, running: { x: 20, y: 310 }, retry_wait: { x: 170, y: 250 }, succeeded: { x: 20, y: 470 }, failed: { x: 20, y: 580 }, canceled: { x: 170, y: 470 } },
};

/** Where the segment from the centre of box a towards point b leaves box a. */
function edgePoint(a: { x: number; y: number }, b: { x: number; y: number }, w: number, h: number) {
  const cx = a.x + w / 2, cy = a.y + h / 2, dx = b.x - cx, dy = b.y - cy;
  const k = Math.min(Math.abs((w / 2) / (dx || 1e-9)), Math.abs((h / 2) / (dy || 1e-9)));
  return { x: cx + dx * k, y: cy + dy * k };
}

export function Diagram({ L, id, w, decorative }: { L: typeof WIDE; id: string; w: number; /** The hub map: the list carries the facts. */ decorative?: boolean }) {
  const box = (s: State | "admit") => (s === "admit" ? { x: L.p.admit.x, y: L.p.admit.y, w: 6, h: 6 } : { ...L.p[s], w, h: H });
  const centre = (s: State | "admit") => { const b = box(s); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; };
  return (
    <svg className="lc" viewBox={`0 0 ${L.w} ${L.h}`} width={L.w} height={L.h} {...(decorative ? { "aria-hidden": true, focusable: "false" } : { role: "img", "aria-labelledby": `${id}-t`, "aria-describedby": "lc-table-cap" })}>
      {!decorative && <title id={`${id}-t`}>Job lifecycle: seven states and their allowed transitions</title>}
      <defs><marker id={`${id}-ah`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" className="lc-ah" /></marker></defs>
      {TRANSITIONS.map((t, i) => {
        const from = t.from ?? "admit", fb = box(from), tb = box(t.to);
        const a = t.from ? edgePoint(fb, centre(t.to), fb.w, fb.h) : centre("admit");
        const b = edgePoint(tb, centre(from), tb.w, tb.h);
        return <line key={i} className="lc-edge" data-from={from} data-to={t.to} x1={a.x} y1={a.y} x2={b.x} y2={b.y} markerEnd={`url(#${id}-ah)`} />;
      })}
      <circle className="lc-admit" cx={centre("admit").x} cy={centre("admit").y} r={5} />
      {STATES.map((s) => (
        <g key={s.id} className="lc-node" data-state={s.id} data-terminal={s.terminal || undefined}>
          <rect x={L.p[s.id].x} y={L.p[s.id].y} width={w} height={H} />
          <text x={L.p[s.id].x + w / 2} y={L.p[s.id].y + H / 2 + L.size * 0.35} textAnchor="middle" style={{ fontSize: L.size }}>{s.id}</text>
        </g>
      ))}
    </svg>
  );
}

/** `tall`: the narrow layout at every width (a reading column is too narrow for the wide one at 13 px text). */
export function LifecycleFigure({ tall = false }: { tall?: boolean } = {}) {
  return (
    <div id="lc" className="lc-fig">
      <LifecycleChooser />
      {!tall && <div className="from-lg"><Diagram L={WIDE} id="lc-w" w={W} /></div>}
      <div className={tall ? "lc-tall" : "below-lg lc-tall"}><Diagram L={TALL} id="lc-t" w={W - 8} /></div>
      <div className="tbl-wrap" role="region" tabIndex={0} aria-label="Lifecycle transitions table">
        <table className="tbl lc-table">
          <caption id="lc-table-cap">Every allowed transition and the events that cause it (docs/architecture/state-machine.md)</caption>
          <thead><tr><th scope="col">From</th><th scope="col">To</th><th scope="col">Events</th></tr></thead>
          <tbody>
            {TRANSITIONS.map((t, i) => (
              <tr key={i} data-from={t.from ?? "admit"}>
                <td data-label="From" data-primary className="mono">{t.from ?? "(admission)"}</td>
                <td data-label="To" className="mono">{t.to}</td>
                <td data-label="Events">{t.events}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
