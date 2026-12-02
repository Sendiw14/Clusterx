/**
 * A-10 "two signals" (workers plate): heartbeat ticks and the lease sawtooth on two tracks of one time axis that never
 * touch. Facts from the workers page: heartbeat every 10 s, lease 30 s, renewal every half lease TTL (15 s). Text is HTML,
 * so it keeps its size at every width; the SVG tracks draw no text.
 */
const W = 600, H = 44;

/** Defaults are the documented ones; the console's configuration page passes the values `/config` returned. */
export function TwoSignals({ beat: BEAT = 10, lease: LEASE = 30, caption, id = "sig-cap" }: { beat?: number; lease?: number; caption?: string; id?: string } = {}) {
  const RENEW = LEASE / 2;
  const T = Math.max(2 * LEASE, 6 * BEAT);
  const x = (t: number) => (t / T) * W;
  const renewals = Array.from({ length: Math.floor(T / RENEW) + 1 }, (_, i) => i * RENEW);
  // Time left: falls one second per second, back to full at each renewal.
  const band = ["0,44", ...renewals.flatMap((r, i) => { const next = renewals[i + 1] ?? T; const top = (left: number) => H - (left / LEASE) * (H - 4); return [`${x(r)},${top(LEASE)}`, `${x(next)},${top(LEASE - (next - r))}`]; }), `${W},44`].join(" ");
  const ticks = [0, T / 4, T / 2, (3 * T) / 4, T].map((t) => Math.round(t));
  return (
    <figure className="sig" aria-labelledby={id}>
      <div className="sig-row">
        <p className="sig-k">Heartbeat<span>the worker process, every {BEAT} s</span></p>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <line className="sig-base" x1={0} x2={W} y1={H - 1} y2={H - 1} />
          {Array.from({ length: Math.floor(T / BEAT) + 1 }, (_, i) => <line key={i} className="sig-beat" x1={x(i * BEAT)} x2={x(i * BEAT)} y1={H - 18} y2={H - 1} />)}
        </svg>
      </div>
      <div className="sig-row">
        <p className="sig-k">Lease<span>one attempt, {LEASE} s, renewed every {RENEW} s</span></p>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <polygon className="sig-band" points={band} />
          <line className="sig-lease" x1={0} x2={W} y1={H - 2} y2={H - 2} />
          {renewals.map((r) => <line key={r} className="sig-renew" x1={x(r)} x2={x(r)} y1={4} y2={H - 2} />)}
        </svg>
      </div>
      <ol className="sig-axis" aria-hidden="true">{ticks.map((t) => <li key={t} style={{ left: `${(t / T) * 100}%` }}>{t} s</li>)}</ol>
      <figcaption id={id}>{caption ?? "Two signals on one time axis. A heartbeat says the worker is alive; only a renewal extends the lease. The band is the lease time left. Illustrative, with the default timings."}</figcaption>
    </figure>
  );
}
