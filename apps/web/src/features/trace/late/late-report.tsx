import { LATE_CHOICES, lateAnswer, runForChoice } from "../model/canonical";
import { answerCode } from "../model/judge";
import { LATE_LAYOUT, layout } from "../model/geometry";
import { TallStill } from "../figure";
import { TraceSvg } from "../svg/trace-svg";
import { LateChooser } from "./late-chooser";
import { Verdict, lateSentence } from "./verdict";

/**
 * S1 epilogue, "Move the late report" (brief section 5). Answers come from the classify() mirror (model/judge.ts), never
 * from copy. `still` (the docs version) lists all five with tall stills and no chooser. Each choice gets a still from the same renderer: wide from 1024 px (880 units, so text stays at 13 px or more), tall below.
 */
export function LateReport({ still = false }: { still?: boolean } = {}) {
  const items = LATE_CHOICES.map((c) => {
    const code = answerCode(lateAnswer(c));
    const run = runForChoice(c);
    const title = `Worker A's report arrives ${c.label.charAt(0).toLowerCase()}${c.label.slice(1)}`;
    const desc = `Illustrative, scripted. The engine answers ${code}. ${c.meaning}`;
    return {
      item: { id: c.id, label: c.label, code, meaning: c.meaning },
      still: (
        <li key={c.id} className="late-still" data-choice={c.id}>
          <div className="late-text">
            <h3 className="h3">{c.label}</h3>
            <Verdict code={code} className="late-code" />
            <p>{lateSentence({ id: c.id, label: c.label, code, meaning: c.meaning })}</p>
          </div>
          <figure className="late-fig">
            {!still && <div className="from-lg"><TraceSvg names figure g={layout({ o: "wide", run, ...LATE_LAYOUT })} id={`late-${c.id}-w`} title={title} desc={desc} /></div>}
            <TallStill run={run} id={`late-${c.id}-t`} title={title} desc={desc} className={still ? "tall-wide-enough" : "below-lg tall-wide-enough"} />
            <TallStill run={run} id={`late-${c.id}-n`} title={title} desc={desc} className="tall-narrow" narrow />
            <figcaption className="caption">Illustrative, scripted. Time compressed; gaps not to scale.</figcaption>
          </figure>
        </li>
      ),
    };
  });
  // The stills never pass through the client chooser, so they are not serialized twice.
  return (
    <div id={still ? "late-still" : "late-root"} className="late-body" data-still={still || undefined}>
      {!still && <LateChooser items={items.map((x) => x.item)} root="late-root" />}
      <ol className="late-stills">{items.map((x) => x.still)}</ol>
    </div>
  );
}
