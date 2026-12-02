"use client";
import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { FLOWS } from "./content";

const noop = () => () => {};
/** Motion is allowed only when neither the system nor the app's "Always reduce motion" asks for less. */
const moving = () => !(document.documentElement.getAttribute("data-rm") === "1" || window.matchMedia("(prefers-reduced-motion: reduce)").matches);

/**
 * "Show a flow": a native radio group that marks one flow's hops in the cross-section and its words below. Without script the
 * words list all six flows. P1: with motion allowed, one marker runs along the chosen flow's hops, in order, once.
 * "Separate the layers" (P1, from 1024 px with motion allowed): the layers part and each boundary opens into a labelled gap.
 */
export function FlowChooser() {
  const [flow, setFlow] = useState("");
  const [open, setOpen] = useState(false);
  const js = useSyncExternalStore(noop, () => true, () => false);
  useLayoutEffect(() => {
    const fig = document.getElementById("arch-xs");
    if (!fig) return;
    const f = FLOWS.find((x) => x.id === flow);
    if (flow) fig.setAttribute("data-flow", flow); else fig.removeAttribute("data-flow");
    fig.querySelectorAll<HTMLElement>("[data-hop]").forEach((el) => {
      const i = f ? f.hops.indexOf(el.dataset.joins as (typeof f.hops)[number]) : -1;
      el.toggleAttribute("data-on", i >= 0);
      el.style.setProperty("--hop-i", String(Math.max(0, i)));
      // Worker wires carry requests up to the coordinator, except a cancellation, which reaches the worker.
      el.toggleAttribute("data-up", el.dataset.joins === "worker-grpc" && flow !== "cancel");
    });
    fig.querySelectorAll<HTMLElement>("[data-flow-text]").forEach((el) => el.toggleAttribute("data-on", el.dataset.flowText === flow));
    // Restart the one-time marker run for a new choice.
    fig.removeAttribute("data-run");
    if (flow && moving()) { void fig.offsetWidth; fig.setAttribute("data-run", ""); }
  }, [flow]);
  useLayoutEffect(() => {
    const fig = document.getElementById("arch-xs");
    if (!fig) return;
    fig.toggleAttribute("data-open", open);
    // Wires hide while the layers move and are redrawn at their new length when the motion ends.
    fig.setAttribute("data-moving", "");
    const t = setTimeout(() => fig.removeAttribute("data-moving"), moving() ? 380 : 0);
    return () => clearTimeout(t);
  }, [open]);
  if (!js) return null;
  return (
    <div className="xs-controls">
      <button type="button" className="btn btn-sm xs-open" aria-pressed={open} onClick={() => setOpen((o) => !o)}>{open ? "Close the layers" : "Separate the layers"}</button>
      <fieldset className="xs-choose">
        <legend>Show a flow</legend>
        <label><input type="radio" name="arch-flow" value="" checked={flow === ""} onChange={() => setFlow("")} /> None</label>
        {FLOWS.map((f) => (
          <label key={f.id}><input type="radio" name="arch-flow" value={f.id} checked={flow === f.id} onChange={() => setFlow(f.id)} /> {f.label}</label>
        ))}
      </fieldset>
    </div>
  );
}
