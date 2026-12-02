"use client";
import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { Verdict, lateSentence, type LateItem } from "./verdict";

const noop = () => () => {};

/**
 * S1 epilogue chooser: a native radio group moves worker A's report. The stills are server-rendered siblings (one per
 * choice, `[data-choice]` inside `#root`); this only marks the chosen one. Without script nothing renders here and all
 * five answers read in order with their stills.
 */
export function LateChooser({ items, root }: { items: LateItem[]; root: string }) {
  const [sel, setSel] = useState(items[items.length - 1]!.id);
  const js = useSyncExternalStore(noop, () => true, () => false);
  useLayoutEffect(() => {
    const el = document.getElementById(root);
    if (!el || !js) return;
    el.setAttribute("data-js", "");
    el.querySelectorAll<HTMLElement>("[data-choice]").forEach((li) => li.toggleAttribute("data-on", li.dataset.choice === sel));
  }, [sel, root, js]);
  if (!js) return null;
  const cur = items.find((it) => it.id === sel)!;
  return (
    <>
      <fieldset className="late-choices">
        <legend>When does worker A&apos;s report arrive?</legend>
        {items.map((it) => (
          <label key={it.id}>
            <input type="radio" name="late-report" value={it.id} checked={sel === it.id} onChange={() => setSel(it.id)} />
            <span>{it.label}</span>
          </label>
        ))}
      </fieldset>
      <div className="late-out" data-choice-out={cur.id}>
        <Verdict code={cur.code} className="late-verdict" />
        <p className="late-mean" role="status" aria-live="polite">{lateSentence(cur)}</p>
      </div>
    </>
  );
}
