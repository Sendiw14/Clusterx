import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TraceStage } from "@/features/trace/stage";
import { TraceSteps } from "@/features/trace/text/steps";
import { MOMENTS } from "@/features/trace/model/canonical";

/** S1 controls (replacing the Atlas checks): illustrative label, keyboard Step to 8 of 8, Reset, the cut button, reduced motion. */
let reduce = false;
const observers: { cb: IntersectionObserverCallback }[] = [];
beforeEach(() => {
  observers.length = 0;
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: reduce && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("IntersectionObserver", class { constructor(cb: IntersectionObserverCallback) { observers.push({ cb }); } observe() {} disconnect() {} unobserve() {} takeRecords() { return []; } });
  vi.useFakeTimers();
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); reduce = false; });

const stage = () => document.querySelector<HTMLElement>(".stage")!;
const btn = (name: RegExp) => within(screen.getByRole("group", { name: "Story controls" })).getByRole("button", { name });

describe("S1 stage", () => {
  it("is labeled illustrative and scripted, never live", () => {
    render(<TraceStage o="wide" id="t" />);
    expect(screen.getAllByText(/Illustrative, scripted/).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/\blive\b/i);
  });
  it("Step reaches 8 of 8 by keyboard and Reset returns to 0", () => {
    render(<TraceStage o="wide" id="t" />);
    for (let i = 1; i <= 8; i++) { fireEvent.click(btn(/^Step$/)); expect(stage().dataset.step).toBe(String(i)); }
    expect(screen.getByText("Step 8 of 8")).toBeTruthy();
    fireEvent.click(btn(/^Reset$/));
    expect(stage().dataset.step).toBe("0");
  });
  it("Play is a toggle with aria-pressed", () => {
    render(<TraceStage o="wide" id="t" />);
    const play = btn(/^Play$/);
    expect(play.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(play);
    expect(btn(/^Pause$/).getAttribute("aria-pressed")).toBe("true");
  });
  it("Cut off worker A runs the story to the fence, then stays focusable but unavailable with its reason", () => {
    render(<TraceStage o="wide" id="t" />);
    const cut = screen.getByRole("button", { name: "Cut off worker A" });
    fireEvent.click(cut);
    act(() => { vi.advanceTimersByTime(20_000); });
    expect(stage().dataset.step).toBe("8");
    expect(cut.getAttribute("aria-disabled")).toBe("true");
    expect(document.getElementById(cut.getAttribute("aria-describedby")!)?.textContent).toMatch(/already cut off/);
    fireEvent.click(cut);
    expect(stage().dataset.step).toBe("8");
  });
  it("shows the engine's answer at verdict size at step 8", () => {
    render(<TraceStage o="wide" id="t" />);
    for (let i = 0; i < 8; i++) fireEvent.click(btn(/^Step$/));
    expect(document.querySelector(".verdict[data-on]")?.textContent).toBe("job_terminal");
  });
  it("announces the step title and one sentence in a polite live region, at most every 2 s", () => {
    render(<TraceStage o="wide" id="t" />);
    fireEvent.click(btn(/^Step$/));
    fireEvent.click(btn(/^Step$/));
    act(() => { vi.advanceTimersByTime(10); });
    const live = screen.getByRole("status");
    expect(live.textContent).toBe("Claim. Worker A claims the job.");
    for (let i = 0; i < 6; i++) fireEvent.click(btn(/^Step$/));
    act(() => { vi.advanceTimersByTime(2100); });
    expect(live.textContent).toBe("Fence. Worker A's late report is refused: job_terminal.");
  });
  it("with reduced motion nothing plays: the stage stays at step 0 when it becomes visible", () => {
    reduce = true;
    render(<TraceStage o="wide" id="t" />);
    expect(observers).toHaveLength(0);
    act(() => { vi.advanceTimersByTime(5000); });
    expect(stage().dataset.step).toBe("0");
    expect(stage().dataset.renderState).toBe("settled");
  });
  it("accepts an outside step (trace:goto) and never scrolls the page", () => {
    const scroll = vi.fn(); window.scrollTo = scroll;
    render(<TraceStage o="tall" id="t" />);
    act(() => { stage().dispatchEvent(new CustomEvent("trace:goto", { detail: { step: 5 } })); });
    expect(stage().dataset.step).toBe("5");
    expect(scroll).not.toHaveBeenCalled();
  });
  it("a narrow screen offers all eight steps as text with anchors", () => {
    render(<TraceSteps />);
    expect(screen.getAllByRole("listitem")).toHaveLength(8);
    MOMENTS.forEach((m) => expect(document.getElementById(`moment-${m.id}`)?.textContent).toContain(m.title));
  });
});
