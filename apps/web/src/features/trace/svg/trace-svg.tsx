import { VERDICT_BAND, type Geometry, type Seg } from "../model/geometry";
import { LINE } from "../model/text-box";

/**
 * Server-rendered trace. On the stage every mark carries `data-t` (the time it appears) so the controller can hide the
 * future; marks that span time are also clipped at the "now" line. Static stills carry no controller attributes.
 * Lane names are not drawn here: the stage places them as HTML in the gutter so they keep their size under the camera.
 * Strokes keep their width under the camera through CSS (`vector-effect` in trace.css).
 */

interface MarksProps { g: Geometry; clip: string; openAt?: number; names?: boolean; bare?: boolean; clipAt?: number; noLanes?: boolean; upTo?: number }

function Marks({ g, clip, openAt, names, bare, clipAt, noLanes, upTo }: MarksProps) {
  const wide = g.o === "wide";
  const live = openAt !== undefined;
  // data-t only where a controller reads it; data-pre marks what CSS hides before first paint when the opening will play.
  const T = (t: number) => (live ? t : undefined);
  const pre = (t: number) => (live && t > openAt! ? "" : undefined);
  const line = (s: Seg, i: number) => <line key={i} className={s.cls} x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y} data-t={T(s.t)} data-pre={pre(s.t)} />;
  const end = clipAt ?? (upTo !== undefined ? g.toAxis(upTo) : g.toAxis(Infinity) + 40);
  // A still at one moment draws only what has happened by then.
  const has = (x: { t: number }) => upTo === undefined || x.t <= upTo;
  return (
    <>
      <defs>
        <clipPath id={clip}>
          {/* The visible past: everything before the "now" line. The controller only changes its width (wide) or height (tall). */}
          <rect className="nowclip" x={wide ? -6000 : -2000} y={wide ? -2000 : -6000} width={wide ? 6000 + end : 6000} height={wide ? 6000 : 6000 + end} />
        </clipPath>
      </defs>
      <g className="cam">
        {!noLanes && <g className="lanes">{g.laneLines.map(line)}</g>}
        <g className="past" clipPath={`url(#${clip})`}>
          {g.gaps.filter(has).map((x, i) => <rect key={`gap${i}`} className="gap" x={x.box.x} y={x.box.y} width={x.box.w} height={x.box.h} data-t={T(x.t)} data-pre={pre(x.t)} />)}
          {g.bands.filter(has).map((b, i) => <polygon key={i} className="band" points={b.points} data-t={T(b.t)} data-pre={pre(b.t)} />)}
          {g.segs.filter(has).map(line)}
          {g.fences.filter(has).map((f, i) => (
            <g key={i} className="fence-g" data-t={T(f.t)} data-pre={pre(f.t)}>
              <path className="hatch" d={f.hatch} />
              {f.lines.map(line)}
            </g>
          ))}
          {g.squares.filter(has).map((s, i) => <rect key={i} className="cap-ok" x={s.x} y={s.y} width={s.s} height={s.s} data-t={T(s.t)} data-pre={pre(s.t)} />)}
          {g.dots.filter(has).map((d, i) => <circle key={i} className={d.cls} cx={d.x} cy={d.y} r={d.r} data-t={T(d.t)} data-pre={pre(d.t)} />)}
        </g>
        {names && wide && (
          <g className="lane-text">{g.lanes.map((l) => <text key={l.id} x={8} y={l.at - 10} style={{ fontSize: 14 }}>{l.name}</text>)}</g>
        )}
        {!bare && (
          <g className="labels">
            {g.labels.filter(has).map((l, i) => (
              <text key={i} className={`${l.cls}${l.mono ? " mono" : ""}`} x={l.x} y={l.y} textAnchor={l.anchor} style={{ fontSize: l.size }} data-t={T(l.t)} data-pre={pre(l.t)}>
                {l.text.includes("\n") ? l.text.split("\n").map((part, j) => <tspan key={j} x={l.x} dy={j ? `${LINE}em` : undefined}>{part}</tspan>) : l.text}
              </text>
            ))}
          </g>
        )}
        {upTo !== undefined && <line className="now" x1={wide ? g.toAxis(upTo) : g.nowSpan[0]} y1={wide ? g.nowSpan[0] : g.toAxis(upTo)} x2={wide ? g.toAxis(upTo) : g.nowSpan[1]} y2={wide ? g.nowSpan[1] : g.toAxis(upTo)} />}
        {live && <line className="now" data-off="" x1={wide ? 0 : g.nowSpan[0]} y1={wide ? g.nowSpan[0] : 0} x2={wide ? 0 : g.nowSpan[1]} y2={wide ? g.nowSpan[1] : 0} />}
      </g>
    </>
  );
}

export function TraceSvg({ g, id, title, desc, openAt, names, step, figure }: {
  g: Geometry; id: string; title: string; desc: string; openAt?: number; names?: boolean;
  /** A labelled still at this step of the canonical moments. */ step?: number;
  /** A figure, not the stage: a wide one drops the verdict band (kept only where the answer appears at verdict size). */ figure?: boolean;
}) {
  const top = figure && g.o === "wide" ? VERDICT_BAND - 40 : 0;
  return (
    <svg
      className={`trace trace-${g.o}`}
      viewBox={`0 ${top} ${g.width} ${g.height - top}`}
      width={g.width}
      height={g.height - top}
      role="img"
      aria-labelledby={`${id}-t`}
      aria-describedby={`${id}-d`}
      data-axis={g.o}
      style={openAt !== undefined ? ({ "--open-clip": `${6000 + g.toAxis(openAt)}px` } as React.CSSProperties) : undefined}
    >
      <title id={`${id}-t`}>{title}</title>
      <desc id={`${id}-d`}>{desc}</desc>
      <Marks g={g} clip={`${id}-clip`} openAt={openAt} names={names} upTo={step === undefined ? undefined : g.stepNow[step - 1]} />
    </svg>
  );
}

/**
 * Step thumbnails draw the whole run once, as a symbol, and each still shows it clipped at its step's now line. Every
 * mark sits at its own time on the axis, so clipping at the now line hides exactly the future; lanes run on past it. Decorative: the step
 * text beside each still carries the facts. Wide thumbnails drop the empty verdict band above the lanes.
 */
export function TraceStillSource({ g, id }: { g: Geometry; id: string }) {
  return (
    <svg className={`trace trace-${g.o} still-src`} width="0" height="0" aria-hidden="true" focusable="false">
      {/* The class repeats on the symbol: rules match inside the use clone only against its own ancestors. */}
      <symbol id={id} className={`trace trace-${g.o}`} viewBox={`0 0 ${g.width} ${g.height}`}>
        <Marks g={g} clip={`${id}-clip`} bare noLanes />
      </symbol>
    </svg>
  );
}

export function TraceStill({ g, source, step }: { g: Geometry; source: string; step: number }) {
  const at = g.toAxis(g.stepNow[step - 1]!);
  const top = g.o === "wide" ? VERDICT_BAND - 24 : 0;
  const clip = `${source}-at-${step}`;
  const [a, b] = g.nowSpan;
  return (
    <svg className={`trace trace-${g.o}`} viewBox={`0 ${top} ${g.width} ${g.height - top}`} width={g.width} height={g.height - top} aria-hidden="true" focusable="false">
      <defs><clipPath id={clip}><rect x={-6000} y={-2000} width={6000 + at} height={6000} /></clipPath></defs>
      <g className="lanes">{g.laneLines.map((s, i) => <line key={i} className={s.cls} x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y} />)}</g>
      <use href={`#${source}`} width={g.width} height={g.height} clipPath={`url(#${clip})`} />
      <line className="now" x1={at} y1={a} x2={at} y2={b} />
    </svg>
  );
}
