"use client";
import { useEffect } from "react";

/**
 * S1 read-through (brief section 5). The stage holds the one step value; this only writes to it (trace:goto) while a
 * block sits in the reading band, and follows it (trace:step) to mark the current block with aria-current.
 * Pins the stage only when the window is at least 700 px tall, at least 768 px wide, and the stage covers at most 60
 * percent of it; otherwise every block shows its own still frame. Scrolling stays native (sticky + IntersectionObserver).
 */
// Renders nothing: the step text and its stills stay server-rendered (never serialized through a client component).
export function ReadThrough({ scope }: { scope: string }) {
  useEffect(() => {
    const host = document.getElementById(scope);
    const list = host?.querySelector<HTMLElement>(".steps8");
    if (!host || !list) return;
    // Every stage size reports its step; only the one on screen can be pinned and driven by reading position.
    const stages = [...host.querySelectorAll<HTMLElement>(".stage")];
    const blocks = [...list.querySelectorAll<HTMLElement>("[data-moment]")];
    const mark = (n: number) => blocks.forEach((b) => (Number(b.dataset.moment) === n ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
    const onStep = (e: Event) => mark((e as CustomEvent<{ step: number }>).detail.step);
    stages.forEach((st) => st.addEventListener("trace:step", onStep));

    let io: IntersectionObserver | null = null;
    const measure = () => {
      io?.disconnect();
      io = null;
      const h = window.innerHeight;
      const pinBox = [...host.querySelectorAll<HTMLElement>("[data-pin-stage]")].find((b) => b.offsetParent !== null);
      const stage = pinBox?.querySelector<HTMLElement>(".stage");
      if (!pinBox || !stage) { host.removeAttribute("data-pin"); return; }
      const stageH = pinBox.getBoundingClientRect().height;
      const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 64;
      const pin = window.matchMedia("(min-width: 768px)").matches && h >= 700 && stageH <= 0.6 * h;
      host.toggleAttribute("data-pin", pin);
      if (!pin) return;
      // The reading line: a thin strip just below the pinned stage. Only the block crossing it writes the step.
      const top = header + stageH + 32;
      const band = 8;
      io = new IntersectionObserver((entries) => {
        const hit = entries.filter((e) => e.isIntersecting).at(-1);
        if (hit) stage.dispatchEvent(new CustomEvent("trace:goto", { detail: { step: Number((hit.target as HTMLElement).dataset.moment) } }));
      }, { rootMargin: `-${Math.round(top)}px 0px -${Math.max(0, Math.round(h - top - band))}px 0px` });
      blocks.forEach((b) => io!.observe(b));
    };
    measure();
    let raf = 0;
    const onResize = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); };
    window.addEventListener("resize", onResize);
    return () => {
      io?.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      stages.forEach((st) => st.removeEventListener("trace:step", onStep));
    };
  }, [scope]);
  return null;
}
