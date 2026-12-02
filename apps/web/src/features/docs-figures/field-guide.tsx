import { FAILURES } from "@/features/trace/model/failures";
import { TallStill } from "@/features/trace/figure";

/**
 * Reliability field guide (brief 6.4, P0): one scripted still for each row of the Failure modes table, with what
 * happens, what is recorded and what your code must handle. The table links to each case (#case-<id>).
 */
export function FieldGuide() {
  return (
    <section className="guide" aria-labelledby="guide-h">
      <h3 id="guide-h" className="doc-h">Field guide: each failure, drawn</h3>
      <p>Illustrative, scripted. Time compressed; gaps not to scale. Lanes, left to right: PostgreSQL, the coordinator, worker A and, where it runs, worker B.</p>
      <ol className="guide-list">
        {FAILURES.map((f) => {
          const title = `${f.row}, scripted`;
          const desc = `Illustrative, scripted. ${f.happens} ${f.recorded}`;
          return (
            <li key={f.id} id={`case-${f.id}`} className="guide-case">
              <div className="guide-text">
                <h4>{f.row}</h4>
                <dl>
                  <dt>What happens</dt><dd>{f.happens}</dd>
                  <dt>What is recorded</dt><dd>{f.recorded}</dd>
                  <dt>Your code must</dt><dd>{f.handle}</dd>
                  <dt>Verified</dt><dd>{f.verified}</dd>
                </dl>
              </div>
              <figure className="guide-fig">
                <TallStill run={f.run} id={`case-${f.id}-t`} title={title} desc={desc} className="tall-wide-enough" />
                <TallStill run={f.run} id={`case-${f.id}-n`} title={title} desc={desc} className="tall-narrow" narrow />
              </figure>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
