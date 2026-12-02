import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { withShare } from "@/lib/share";
import Link from "next/link";
import { ButtonLink, CodeBlock } from "@clusterx/ui";
import { TraceStage, TraceStepStill, TraceStillSourceCanonical } from "@/features/trace/stage";
import { STAGE_MEDIUM, TALL_NARROW } from "@/features/trace/model/geometry";
import { TraceSteps } from "@/features/trace/text/steps";
import { ReadThrough } from "@/features/trace/controls/read-through";
import { LateReport } from "@/features/trace/late/late-report";
import { HOME_QUICKSTART, VERIFICATION } from "@/content/commands";
import { FAQ, LAYERS, NON_PROMISES, PROMISES } from "@/features/home/content";
import { CONSOLE_CAPTURE as C } from "@/content/console-capture";
import "@/features/trace/trace.css";
import "@/features/home/home.css";

export const metadata: Metadata = withShare({
  title: "Jobs that outlive their workers",
  description: "CLUSTERX runs every job at least once. Leases and fencing keep a returning worker from overwriting what happened while it was gone.",
}, "home", "/");

const LEAD = "CLUSTERX is an open-source, self-hosted job engine that runs every job at least once. Leases and fencing keep a worker that vanished, and then came back, from overwriting what happened while it was gone.";

/** Margin notes for row 6; `y` is the height on the 16:10 crop that each note sits level with. */
const REAL_NOTES: { y: string; text: string; /** Only the wide picture shows it. */ wide?: boolean }[] = [
  { y: "11%", text: "The outcome in one sentence, built from the job's own fields." },
  { y: "28%", text: "Recorded events and a lane for each attempt on one time axis. The cross is where attempt 1 failed." },
  { y: "70%", text: "Payload in and result out, exactly as the API returned them.", wide: true },
  { y: "88%", text: "Attempt 1 failed with planned_failure, marked retryable; the job had attempts left, so it was retried." },
];

function Note() {
  return <p className="hm-note"><b>At-least-once, not exactly-once.</b> A handler can run twice, so make side effects idempotent.</p>;
}
function Ctas() {
  return (
    <div className="hm-ctas">
      <ButtonLink href="/docs/quickstart" size="lg">Read the quickstart</ButtonLink>
      <Link className="hm-link" href="/demo">Explore the demo</Link>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      {/* 1 and 2: the hero, the stage and the eight steps share one block so the stage can stay pinned while the steps scroll. */}
      <div id="s1" className="s1">
        <section className="hero" aria-labelledby="hero-h">
          <div className="hm-grid">
            <div className="hm-main">
              <h1 id="hero-h" className="hm-h1">Jobs that outlive their workers.</h1>
              <Note />
              <div className="only-wide"><Ctas /></div>
            </div>
            <p className="hm-lead only-wide">{LEAD}</p>
          </div>
        </section>
        {/* One stage per size so figure text never renders under 13 px: 1440 units from 1280 px, 880 from 768 px, tall 358 from 390 px, tall 320 below. */}
        <div className="hm-stage hm-stage-l only-xl" data-pin-stage=""><TraceStage o="wide" id="home-l" /></div>
        <div className="hm-stage hm-stage-m only-md" data-pin-stage=""><TraceStage o="wide" id="home-m" {...STAGE_MEDIUM} /></div>
        <div className="tall-std"><TraceStage o="tall" id="home-t" /></div>
        <div className="tall-narrow"><TraceStage o="tall" id="home-n" {...TALL_NARROW} /></div>
        <div className="hm-after only-tall">
          <p className="hm-lead">{LEAD}</p>
          <Ctas />
        </div>

        <section className="read" aria-labelledby="steps-h">
          <div className="read-in">
            <h2 id="steps-h" className="h2">The eight steps</h2>
            <p className="read-intro">The run above, one moment at a time: what PostgreSQL records and what your handler has to do. The recovery path is covered by tests, and a real worker kill was run locally (a benchmark and an independent audit drill), not on a reference host.</p>
            <TraceStillSourceCanonical />
            <TraceSteps still={(n) => <TraceStepStill step={n} />} />
            <ReadThrough scope="s1" />
            <p className="read-end">In this scripted run the handler ran twice, but only one result was committed. Fencing protects the record, not the outside world: read <Link href="/docs/reliability#side-effect-caveats">the side-effect caveats</Link> and make your handlers idempotent.</p>
          </div>
        </section>
      </div>

      {/* 3: Move the late report */}
      <section className="late" aria-labelledby="late-h">
        <div className="late-head">
          <h2 id="late-h" className="h2">Move the late report</h2>
          <p className="late-assume">Assumptions: worker A was cut off, not restarted; its credential is still valid; the job&apos;s hard deadline has not passed. Had the deadline passed while attempt 1 was still open, the answer would be <code>deadline_exceeded</code>.</p>
        </div>
        <LateReport />
      </section>

      {/* 4: promises and non-promises */}
      <section className="ledger-sec" aria-labelledby="prom-h">
        <h2 id="prom-h" className="h2 ledger-h">What it promises, and what it does not</h2>
        <div className="ledger2">
          <div>
            <h3 className="ledger-col">Promises</h3>
            {PROMISES.map((g) => (
              <div key={g.group} className="ledger-group">
                <h4 className="ledger-g">{g.group}</h4>
                <ul className="ledger-list">
                  {g.lines.map((l) => <li key={l.text}><Link href={l.href}>{l.text}</Link></li>)}
                </ul>
              </div>
            ))}
          </div>
          <div>
            <h3 className="ledger-col">Does not promise</h3>
            <ul className="ledger-list">
              {NON_PROMISES.map((l) => <li key={l.text}><Link href={l.href}>{l.text}</Link></li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* 5: five layers, one authority (a still, flat cross-section) */}
      <section className="layers-sec" aria-labelledby="layers-h">
        <div className="layers-head">
          <h2 id="layers-h" className="h2">Five layers, one authority</h2>
          <p className="lede">PostgreSQL decides. Workers never touch it: they ask the coordinator for work and report back over authenticated gRPC.</p>
        </div>
        <ol className="strata">
          {LAYERS.map((l) => (
            <li key={l.name} className="stratum" data-boundary={l.boundary ? "" : undefined}>
              <span className="stratum-n">{l.n}</span>
              <h3 className="stratum-name">{l.name}</h3>
              <p className="stratum-role">{l.role}</p>
              <p className="stratum-trust">{l.trust}</p>
              <p className="stratum-ev">{l.evidence}</p>
            </li>
          ))}
        </ol>
        <p className="layers-more"><Link href="/architecture">Read the full architecture, trade-offs and failure domains</Link></p>
      </section>

      {/* 6: Inspect a real run: a real A-11 capture with margin notes. Leaders run in the gutter only, so they cross no text. */}
      <section className="real" aria-labelledby="real-h">
        <div className="real-head">
          <h2 id="real-h" className="h2">Inspect a real run</h2>
          <p className="lede">One job, as the console shows it: it failed on its first attempt, waited, and succeeded on the second. Nothing here is scripted.</p>
        </div>
        <figure className="real-fig" aria-labelledby="real-cap">
          <picture className="real-img">
            <source media="(min-width: 1024px)" srcSet={C.crops.wide.file} width={C.crops.wide.width} height={C.crops.wide.height} />
            <source media="(min-width: 600px)" srcSet={C.crops.medium.file} width={C.crops.medium.width} height={C.crops.medium.height} />
            <img src={C.crops.tall.file} width={C.crops.tall.width} height={C.crops.tall.height} loading="lazy" decoding="async"
              alt="The CLUSTERX job page for a fail_n_times job marked Succeeded. Its sentence reads: Succeeded on attempt 2. Attempt 1 failed. A trace shows the record lane and one lane per attempt; attempt 1 ends in a cross after 3 ms. Below, attempt 1 lists error code planned_failure, retryable." />
          </picture>
          <ol className="real-notes">
            {REAL_NOTES.map((n) => <li key={n.y} className={n.wide ? "real-wide" : undefined} style={{ "--y": n.y } as CSSProperties}>{n.text}</li>)}
          </ol>
          <figcaption id="real-cap" className="caption">
            A real capture of <code>{C.route}</code> from a local stack, {C.date}, commit <code>{C.commit}</code> {C.commitNote}. {C.seed}
          </figcaption>
        </figure>
        <p className="layers-more"><Link href="/demo">Open the same views in the demo, with scripted data</Link></p>
      </section>

      {/* 7: Run it */}
      <section className="run" aria-labelledby="run-h">
        <h2 id="run-h" className="h2 run-h">Run it</h2>
        <p className="lede run-lede">A local development stack: PostgreSQL, the coordinator and three example workers. It is not a production setup, and it does not include the web console yet.</p>
        <div className="run-code"><CodeBlock code={HOME_QUICKSTART} language="Shell" label="Quickstart commands" /></div>
        <div className="run-check">
          <div><h3 className="run-k">Verified</h3><p>{VERIFICATION.verified}</p></div>
          <div><h3 className="run-k">Not yet verified</h3><p>{VERIFICATION.open}</p></div>
          <p><Link href="/docs/quickstart">Full quickstart, with what each step does</Link></p>
        </div>
      </section>

      {/* 8: questions, readable without script */}
      <section className="faq-sec" aria-labelledby="faq-h">
        <h2 id="faq-h" className="h2 faq-h">Questions</h2>
        <nav className="faq-nav" aria-label="Questions">
          <ol>{FAQ.map((q) => <li key={q.id}><a href={`#${q.id}`}>{q.q}</a></li>)}</ol>
        </nav>
        <div className="faq-col">
          {FAQ.map((q) => (
            <article key={q.id} id={q.id} className="faq-a">
              <h3 className="h3">{q.q}</h3>
              <p>{q.a}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 9: close */}
      <section className="close" aria-labelledby="close-h">
        <h2 id="close-h" className="close-h">Run it, break a worker, read the record.</h2>
        <Ctas />
      </section>
    </>
  );
}
