import type { Run } from "./model/canonical";
import { STAGE_MEDIUM, TALL_NARROW, layout } from "./model/geometry";
import { TraceSvg } from "./svg/trace-svg";

/**
 * A labelled still of a scripted run, at three sizes so figure text never renders under 13 px: 880-unit wide from
 * 1024 px, 358-unit tall from 390 px, 320-unit tall below. Used for the architecture path stills and the reliability
 * field guide. `step` stops the canonical run at one of its eight moments.
 */
export function TraceFigure({ run, id, title, desc, step, caption = "Illustrative, scripted. Time compressed; gaps not to scale." }: { run: Run; id: string; title: string; desc: string; step?: number; caption?: string }) {
  return (
    <figure className="trace-fig" data-figure={id}>
      <div className="from-lg"><TraceSvg names g={layout({ o: "wide", run, ...STAGE_MEDIUM, cutButton: false })} id={`${id}-w`} title={title} desc={desc} step={step} figure /></div>
      <TallStill run={run} id={`${id}-t`} title={title} desc={desc} step={step} className="below-lg tall-wide-enough" />
      <TallStill run={run} id={`${id}-n`} title={title} desc={desc} step={step} className="tall-narrow" narrow />
      {caption && <figcaption className="caption">{caption}</figcaption>}
    </figure>
  );
}

/** Tall still with the lane names set as HTML above their lanes, as on the stage. */
export function TallStill({ run, id, title, desc, className, narrow, step }: { run: Run; id: string; title: string; desc: string; className: string; narrow?: boolean; step?: number }) {
  const g = layout({ o: "tall", run, cutButton: false, ...(narrow ? TALL_NARROW : {}) });
  return (
    <div className={`${className} still-tall`} data-narrow={narrow || undefined}>
      <ul className="lane-names" aria-hidden="true">
        {g.lanes.map((l) => <li key={l.id} style={{ left: `${(l.at / g.width) * 100}%` }}>{l.name}</li>)}
      </ul>
      <TraceSvg g={g} id={id} title={title} desc={desc} step={step} />
    </div>
  );
}
