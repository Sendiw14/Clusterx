"use client";
import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { STATES, nextFrom, type State } from "./lifecycle";

const noop = () => () => {};

/** Choose a state: the diagram and the table mark only its allowed next transitions. Without script the full table stands. */
export function LifecycleChooser() {
  const [sel, setSel] = useState<State | "">("");
  const js = useSyncExternalStore(noop, () => true, () => false);
  useLayoutEffect(() => {
    const fig = document.getElementById("lc");
    if (!fig) return;
    if (sel) fig.setAttribute("data-sel", sel); else fig.removeAttribute("data-sel");
    fig.querySelectorAll<SVGElement | HTMLElement>("[data-from]").forEach((el) => el.toggleAttribute("data-on", !!sel && el.dataset.from === sel));
    fig.querySelectorAll<SVGElement>("[data-state]").forEach((el) => el.toggleAttribute("data-on", el.dataset.state === sel));
  }, [sel]);
  if (!js) return null;
  const next = sel ? nextFrom(sel) : [];
  return (
    <div className="lc-choose">
      <fieldset>
        <legend>Choose a state</legend>
        <label><input type="radio" name="lc-state" checked={sel === ""} onChange={() => setSel("")} /> None</label>
        {STATES.map((s) => (
          <label key={s.id}><input type="radio" name="lc-state" checked={sel === s.id} onChange={() => setSel(s.id)} /> <span className="mono">{s.id}</span></label>
        ))}
      </fieldset>
      <p className="lc-next" role="status" aria-live="polite">
        {sel === "" ? "" : next.length ? `From ${sel}: ${next.map((t) => t.to).join(", ")}.` : `${sel} is terminal: no transition leaves it.`}
      </p>
    </div>
  );
}
