import { CANONICAL, MOMENTS, type Run } from "./model/canonical";
import { layout, VERDICT_BAND, type Geometry, type Orientation } from "./model/geometry";
import { TraceStill, TraceStillSource, TraceSvg } from "./svg/trace-svg";
import { StoryControls, type Camera } from "./controls/story";

const DESC =
  "Illustrative, scripted. Worker A claims the job as attempt 1 under lease generation 1, renews once, then is cut off. " +
  "Its lease runs out at 42 seconds and the scheduler records lease_expired. After backoff worker B claims attempt 2 under " +
  "lease generation 2 and commits the result. Worker A's late report reaches the fence and is refused with job_terminal, " +
  "because the job is already finished. The handler ran twice; only one result was committed. The eight steps are listed in text below.";

/** Camera frames per step, wide orientation only (tall traces fit one screen and cut between steps). */
function cameras(g: Geometry, run: Run): Camera[] {
  if (g.o === "tall") return MOMENTS.map(() => ({ s: 1, fx: 0, fy: 0 })).concat([{ s: 1, fx: 0, fy: 0 }]);
  // The 880-unit stage anchors push-ins at the trace start, so nothing slides under the lane names in the gutter.
  const X = g.width < 1200 ? () => g.toAxis(0) : g.toAxis, lane = (id: string) => g.lanes.find((l) => l.id === id)?.at ?? 0;
  const rest = { s: 1, fx: 0, fy: 0 };
  const fenceX = g.toAxis(run.rejections[0]?.t ?? run.end);
  return [
    rest,
    rest, rest,
    // Push-ins anchor vertically at the PostgreSQL lane: lanes grow downward and the band above stays clear.
    { s: 1.1, fx: X(12), fy: lane("db") },
    { s: 1.1, fx: X(22), fy: lane("db") },
    { s: 1.15, fx: X(42), fy: lane("db") },
    rest,
    { s: 1.15, fx: X(46.1), fy: lane("db") },
    // Push in to the fence, keeping the verdict band clear; the controller returns to the whole run after the hold.
    // The 880-unit stage has no room right of the fence for a push-in: its climax holds the whole run (D-36).
    g.width < 1200 ? rest : { s: 1.12, fx: fenceX, fy: VERDICT_BAND },
  ];
}

export function TraceStage({ o, id, pxPerSecond, origin, width, minTailPx }: { o: Orientation; id: string; pxPerSecond?: number; origin?: number; width?: number; minTailPx?: number }) {
  const run = CANONICAL;
  const g = layout({ o, run, pxPerSecond, origin, width, minTailPx });
  const nowAt = [g.toAxis(run.end) + 40, ...g.stepNow.map((t) => g.toAxis(t))];
  const lanes = g.lanes.map((l) => ({ id: l.id, name: l.name, at: l.at }));
  return (
    <StoryControls
      id={id}
      o={o}
      width={g.width}
      height={g.height}
      nowAt={nowAt}
      momentTimes={g.stepNow}
      end={run.end}
      lanes={lanes}
      cut={g.cutButton}
      cams={cameras(g, run)}
      code={run.rejections[0]?.code ?? ""}
      distorted={g.distorted}
    >
      <TraceSvg g={g} id={id} openAt={MOMENTS[1]!.now} title="One job, two workers: a lease expires and a late report is refused" desc={DESC} />
    </StoryControls>
  );
}

/** Step thumbnails for read-through blocks when the stage is not pinned: one shared source, one clipped view per step. */
const STILL_SOURCE = "trace-still-src";
export function TraceStillSourceCanonical() {
  return <TraceStillSource g={layout({ o: "wide", run: CANONICAL })} id={STILL_SOURCE} />;
}
export function TraceStepStill({ step }: { step: number }) {
  return <div className="step8-still"><TraceStill g={layout({ o: "wide", run: CANONICAL })} source={STILL_SOURCE} step={step} /></div>;
}
