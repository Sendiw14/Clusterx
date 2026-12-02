"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { MOMENTS } from "../model/canonical";

export interface Camera { s: number; fx: number; fy: number }
interface Props {
  id: string;
  o: "wide" | "tall";
  width: number;
  height: number;
  /** Time-axis position of the "now" line per step; index 0 is the whole run. */
  nowAt: number[];
  momentTimes: number[];
  end: number;
  lanes: { id: string; name: string; at: number }[];
  cut: { x: number; y: number; w: number; h: number };
  cams: Camera[];
  code: string;
  distorted: boolean;
  children: ReactNode;
}

const STEPS = MOMENTS.length;
const BEAT_MS = 2000; // one beat per step: read time included, and the live region speaks at most every 2 s
const OPENING_BEAT_MS = 900; // the opening rests on moment 3 well within 2.5 s
const CUT_STEP = 4;

const reduced = () =>
  typeof window !== "undefined" &&
  (document.documentElement.getAttribute("data-rm") === "1" || window.matchMedia("(prefers-reduced-motion: reduce)").matches);

/** One step value; buttons write it, the latest action wins. The SVG is server-rendered; this only sets attributes. */
export function StoryControls(p: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [climax, setClimax] = useState(false);
  const [cam, setCam] = useState<Camera>({ s: 1, fx: 0, fy: 0 });
  const [spoken, setSpoken] = useState("");
  const lastSpoke = useRef(-Infinity);
  const speakTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stepRef = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const frame = useRef(0);
  const nowRef = useRef(Number.NaN);
  const wide = p.o === "wide";

  const apply = useCallback((n: number, opts: { drainSlow?: boolean } = {}) => {
    const el = root.current;
    if (!el) return;
    const svg = el.querySelector("svg");
    if (!svg) return;
    const now = p.nowAt[n] ?? p.nowAt[0]!;
    const tNow = n === 0 ? Infinity : p.momentTimes[n - 1]!;
    const dur = reduced() ? "0ms" : opts.drainSlow ? "1600ms" : "600ms";
    el.style.setProperty("--beat", dur);
    const rect = svg.querySelector<SVGRectElement>(".nowclip")!;
    const nowLine = svg.querySelector<SVGLineElement>(".now")!;
    nowLine.toggleAttribute("data-off", n === 0);
    // Clip reveal by attribute: CSS transforms on clipPath children are not applied in every engine.
    const set = (v: number) => {
      rect.setAttribute(wide ? "width" : "height", String(6000 + v));
      nowLine.setAttribute(wide ? "x1" : "y1", String(v));
      nowLine.setAttribute(wide ? "x2" : "y2", String(v));
    };
    cancelAnimationFrame(frame.current);
    const from = nowRef.current;
    nowRef.current = now;
    const ms = reduced() ? 0 : opts.drainSlow ? 1600 : 600;
    if (!ms || !Number.isFinite(from)) set(now);
    else {
      const t0 = performance.now();
      const ease = (k: number) => 1 - Math.pow(1 - k, 3);
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / ms);
        set(from + (now - from) * ease(k));
        if (k < 1) frame.current = requestAnimationFrame(tick);
      };
      frame.current = requestAnimationFrame(tick);
    }
    svg.querySelectorAll<SVGElement>("[data-t]").forEach((m) => m.toggleAttribute("data-future", Number(m.dataset.t) > tNow));
    const c = p.cams[n] ?? p.cams[0]!;
    svg.querySelector<SVGGElement>(".cam")!.style.transform = `translate(${c.fx * (1 - c.s)}px, ${c.fy * (1 - c.s)}px) scale(${c.s})`;
    setCam(c);
    el.dataset.step = String(n);
    // The read-through follows the one step value (aria-current on its block).
    if (stepRef.current !== n) el.dispatchEvent(new CustomEvent("trace:step", { detail: { step: n }, bubbles: true }));
    stepRef.current = n;
    setStep(n);
    setClimax(n === STEPS);
    // Live region: the step's title and one sentence, at most every 2 s; the latest step wins.
    const m = MOMENTS[n - 1];
    const text = m ? `${m.title}. ${m.caption.split(/(?<=\.)\s/)[0]}` : "";
    if (speakTimer.current) clearTimeout(speakTimer.current);
    const wait = Math.max(0, lastSpoke.current + 2000 - performance.now());
    speakTimer.current = setTimeout(() => { lastSpoke.current = performance.now(); setSpoken(text); }, wait);
  }, [p.nowAt, p.momentTimes, p.cams, wide]);

  const stop = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setPlaying(false);
    if (root.current) root.current.dataset.renderState = "settled";
  }, []);

  const returnCamera = useCallback(() => {
    const svg = root.current?.querySelector("svg");
    if (!svg) return;
    svg.querySelector<SVGGElement>(".cam")!.style.transform = "translate(0px, 0px) scale(1)";
    setCam({ s: 1, fx: 0, fy: 0 });
  }, []);

  const runFrom = useCallback((target: number, beat = BEAT_MS) => {
    if (timer.current) clearTimeout(timer.current);
    setPlaying(true);
    if (root.current) root.current.dataset.renderState = "animating";
    const tick = () => {
      const n = stepRef.current + 1;
      apply(n, { drainSlow: n === 5 });
      if (n >= target) {
        // The fence holds for at least 1.5 s, then the camera returns to the whole run.
        timer.current = setTimeout(() => { if (n === STEPS) returnCamera(); stop(); }, n === STEPS ? 1800 : 0);
        return;
      }
      timer.current = setTimeout(tick, beat);
    };
    tick();
  }, [apply, stop, returnCamera]);


  // Listeners for the whole life of the stage, then the opening: once visible, play on to moment 3 and rest on a healthy
  // worker A. Reduced motion (system or app): no opening; the whole trace stays at step 0.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    // Outside step API: the read-through (M4) dispatches trace:goto with { step }. The latest action wins.
    const onGoto = (e: Event) => { const n = (e as CustomEvent<{ step: number }>).detail?.step; if (typeof n === "number" && n >= 0 && n <= STEPS) { stop(); el.dataset.open = "done"; apply(n); } };
    const onVis = () => { if (document.hidden) stop(); };
    const onScroll = () => { if (timer.current) stop(); }; // any user scroll pauses Play
    el.addEventListener("trace:goto", onGoto);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("wheel", onScroll, { passive: true });
    window.addEventListener("touchmove", onScroll, { passive: true });
    // P1 links to a moment: #moment-<id> shows that step at once, with no opening and nothing playing.
    const linked = () => MOMENTS.findIndex((m) => location.hash === `#moment-${m.id}`) + 1;
    const onHash = () => { const n = linked(); if (n > 0) { stop(); el.dataset.open = "done"; apply(n); } };
    window.addEventListener("hashchange", onHash);
    let io: IntersectionObserver | null = null;
    if (linked() > 0) { el.dataset.open = "done"; apply(linked()); }
    else if (reduced()) { el.dataset.open = "done"; apply(0); }
    else {
      let started = false;
      io = new IntersectionObserver((entries) => {
        if (started || !entries.some((e) => e.isIntersecting)) return;
        started = true;
        // The opening frame (moment 2: A holds its lease) is already on screen from CSS; play on to moment 3 and rest.
        nowRef.current = p.nowAt[2]!;
        apply(2);
        el.dataset.open = "done";
        runFrom(3, OPENING_BEAT_MS);
      }, { threshold: 0.35 });
      io.observe(el.querySelector(".stage-plot") ?? el); // the root may be display: contents in some compositions
    }
    return () => {
      io?.disconnect();
      el.removeEventListener("trace:goto", onGoto);
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("wheel", onScroll);
      window.removeEventListener("touchmove", onScroll);
      if (timer.current) clearTimeout(timer.current);
      if (speakTimer.current) clearTimeout(speakTimer.current);
      cancelAnimationFrame(frame.current);
    };
  }, [apply, runFrom, stop, p.nowAt]);

  const cutDone = step >= CUT_STEP;
  const onCut = () => {
    if (cutDone) return;
    if (stepRef.current < 3) apply(3);
    runFrom(STEPS);
  };
  const onPlay = () => {
    if (playing) { stop(); return; }
    if (stepRef.current >= STEPS) apply(0);
    runFrom(STEPS);
  };
  const onStep = () => { stop(); apply(stepRef.current >= STEPS ? 1 : stepRef.current + 1, { drainSlow: stepRef.current + 1 === 5 }); };
  const onReset = () => { stop(); apply(0); };

  const m = step > 0 ? MOMENTS[step - 1] : undefined;
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  const camY = (y: number) => cam.fy * (1 - cam.s) + cam.s * y;
  const camX = (x: number) => cam.fx * (1 - cam.s) + cam.s * x;
  const reasonId = `${p.id}-cut-why`;
  return (
    <div ref={root} className="stage" data-o={p.o} data-step={0} data-renderer="svg" data-render-state="settled" data-open="pending">
      <div className="stage-plot" style={{ aspectRatio: `${p.width} / ${p.height}` }}>
        {p.children}
        <ul className="lane-names" aria-hidden="true" data-cam={cam.s > 1 ? "in" : undefined}>
          {p.lanes.map((l) => (
            <li key={l.id} data-lane={l.id} style={wide ? ({ "--ly": camY(l.at) / p.height } as CSSProperties) : { left: pct(l.at, p.width) }}>{l.name}</li>
          ))}
        </ul>
        {wide && (
          <p className="verdict" data-on={climax || undefined} aria-hidden="true">
            {p.code.split("_").map((part, i, a) => <span key={i}>{part}{i < a.length - 1 ? <>_<wbr /></> : null}</span>)}
          </p>
        )}
        <button
          type="button"
          className="cut"
          aria-disabled={cutDone || undefined}
          aria-describedby={cutDone ? reasonId : undefined}
          onClick={onCut}
          style={{ "--cx": camX(p.cut.x) / p.width, "--cy": camY(p.cut.y) / p.height, width: pct(p.cut.w, p.width) } as CSSProperties}
        >
          Cut off worker A
        </button>
        <span id={reasonId} className="sr-only">Worker A is already cut off. Reset to run it again.</span>
      </div>
      {!wide && (
        <p className="verdict verdict-tall" data-on={climax || undefined} aria-hidden="true">
          {p.code.split("_").map((part, i, a) => <span key={i}>{part}{i < a.length - 1 ? <>_<wbr /></> : null}</span>)}
        </p>
      )}
      <div className="stage-bar" role="group" aria-label="Story controls">
        <button type="button" className="sbtn" aria-pressed={playing} onClick={onPlay}>{playing ? "Pause" : "Play"}</button>
        <button type="button" className="sbtn" onClick={onStep}>Step</button>
        <button type="button" className="sbtn" onClick={onReset}>Reset</button>
        <span className="stage-count">Step {step} of {STEPS}</span>
        <span className="stage-label">Illustrative, scripted{p.distorted ? ". Time compressed; gaps not to scale" : ". Time compressed"}</span>
      </div>
      <p className="stage-cap">
        {m ? <><b>{m.title}.</b> {m.caption}</> : step === 0 && !playing ? "The whole run, drawn at rest. Cut off worker A, or press Play or Step." : ""}
      </p>
      <p className="sr-only" role="status" aria-live="polite">{spoken}</p>
    </div>
  );
}
