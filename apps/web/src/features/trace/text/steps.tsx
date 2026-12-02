import type { ReactNode } from "react";
import { MOMENTS } from "../model/canonical";
import { MomentLink } from "./moment-link";

/**
 * "The eight steps": the S1 read-through as text. Complete without script; each block has an anchor (#moment-admit ...)
 * and carries data-moment so the stage controller can follow the reading position. `still` renders an optional still
 * frame per block (narrow screens and unpinned stages).
 */
export function TraceSteps({ still }: { still?: (index: number) => ReactNode }) {
  return (
    <ol className="steps8">
      {MOMENTS.map((m, i) => (
        <li key={m.id} id={`moment-${m.id}`} data-moment={i + 1} className="step8">
          <h3 className="step8-h"><span className="step8-n">{i + 1}</span> {m.title} <span className="step8-t">at {m.at}</span></h3>
          <p className="step8-cap">{m.caption}</p>
          <dl className="step8-dl">
            <dt>Recorded</dt><dd>{m.records}</dd>
            <dt>Your handler</dt><dd>{m.handler}</dd>
          </dl>
          <MomentLink id={m.id} n={i + 1} title={m.title} />
          {still?.(i + 1)}
        </li>
      ))}
    </ol>
  );
}
