"use client";
import { useEffect } from "react";

/**
 * Drives the glossary figure: the term whose heading sits in the reading band, or the quick link that has focus or the
 * pointer (that wins until it is left), sets `data-term` on #gloss and the marks it names. Pins the figure only under the
 * S1 window rules (at least 700 px tall, figure at most 60 percent of the window). Renders nothing.
 */
export function GlossaryController() {
  useEffect(() => {
    const fig = document.getElementById("gloss");
    if (!fig) return;
    const defs = new Map([...fig.querySelectorAll<HTMLTemplateElement>("template[data-term]")].map((t) => [t.dataset.term!, t.dataset]));
    const name = fig.querySelector<HTMLElement>(".gloss-name")!, note = fig.querySelector<HTMLElement>(".gloss-note")!;
    const allName = name.textContent, allNote = note.textContent;
    let reading = "", pointed = "";
    const show = () => {
      const id = pointed || reading;
      const d = id ? defs.get(id) : undefined;
      if (d) fig.dataset.term = id; else delete fig.dataset.term;
      const marks = (d?.marks ?? "").split(" ").filter(Boolean);
      fig.querySelectorAll<SVGElement>("svg.trace :is(line, polygon, rect, circle, text, g.fence-g)").forEach((el) => {
        const cls = el.getAttribute("class") ?? "";
        el.toggleAttribute("data-hl", marks.some((m) => cls.split(" ").includes(m) || (m === "fence" && cls === "fence-g")));
      });
      fig.toggleAttribute("data-empty", !!d && !marks.length);
      name.textContent = d ? d.label! : allName;
      note.textContent = d ? d.note! : allNote;
    };
    const heads = [...document.querySelectorAll<HTMLElement>(".docs-article h2.doc-h[id]")].filter((h) => defs.has(h.id));
    const io = new IntersectionObserver((entries) => {
      const hit = entries.filter((e) => e.isIntersecting).at(-1);
      if (hit) { reading = (hit.target as HTMLElement).id; show(); }
    }, { rootMargin: "-20% 0px -60% 0px" });
    heads.forEach((h) => io.observe(h));
    const links = [...document.querySelectorAll<HTMLAnchorElement>(".gloss-links a[data-term]")];
    const on = (e: Event) => { pointed = (e.currentTarget as HTMLElement).dataset.term!; show(); };
    const off = () => { pointed = ""; show(); };
    for (const a of links) { a.addEventListener("focus", on); a.addEventListener("mouseenter", on); a.addEventListener("blur", off); a.addEventListener("mouseleave", off); }
    const pin = () => fig.toggleAttribute("data-pin", window.innerHeight >= 700 && fig.getBoundingClientRect().height <= 0.6 * window.innerHeight);
    pin();
    window.addEventListener("resize", pin);
    return () => {
      io.disconnect();
      window.removeEventListener("resize", pin);
      for (const a of links) { a.removeEventListener("focus", on); a.removeEventListener("mouseenter", on); a.removeEventListener("blur", off); a.removeEventListener("mouseleave", off); }
    };
  }, []);
  return null;
}
