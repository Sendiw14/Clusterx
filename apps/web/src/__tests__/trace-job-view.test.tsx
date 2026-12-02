import { act, fireEvent, render, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FIXTURE_ATTEMPTS, FIXTURE_EVENTS, FIXTURE_JOBS, jobId } from "@/data/fixtures/data";
import { fromJob } from "@/features/trace/adapters/from-job";
import { JobTrace, useLeaseCountdown } from "@/features/trace/svg/job-trace";

const job = FIXTURE_JOBS.find((j) => j.id === jobId(2))!;
const scene = fromJob(job, FIXTURE_ATTEMPTS[job.id]!, FIXTURE_EVENTS[job.id]!);
const fmt = (ms: number) => new Date(ms).toISOString().slice(11, 19);
afterEach(() => vi.useRealTimers());

describe("JobTrace", () => {
  it("names every item, keeps one tab stop, and moves with arrow keys", () => {
    const onItem = vi.fn();
    const { container } = render(<JobTrace scene={scene} formatTime={fmt} onItem={onItem} />);
    const items = [...container.querySelectorAll<SVGGElement>(".jt-item")];
    expect(items).toHaveLength(scene.notches.length + scene.spans.length);
    items.forEach((i) => expect(i.getAttribute("aria-label")).toBeTruthy());
    expect(items.filter((i) => i.getAttribute("tabindex") === "0")).toHaveLength(1);
    act(() => items[0]!.focus());
    fireEvent.keyDown(items[0]!, { key: "ArrowRight" });
    expect(document.activeElement).toBe(items[1]);
    expect(onItem).toHaveBeenLastCalledWith(items[1]!.getAttribute("data-item"));
    fireEvent.keyDown(items[1]!, { key: "End" });
    expect(document.activeElement).toBe(items.at(-1));
  });
  it("highlights the item the table points at", () => {
    const { container } = render(<JobTrace scene={scene} formatTime={fmt} highlight="attempt-2" />);
    expect(container.querySelector('[data-item="attempt-2"]')?.hasAttribute("data-hl")).toBe(true);
  });
  it("draws no renewal, heartbeat or band", () => {
    const { container } = render(<JobTrace scene={scene} formatTime={fmt} />);
    expect(container.querySelectorAll(".band, .hb")).toHaveLength(0);
  });
});

describe("useLeaseCountdown", () => {
  it("counts down once a second from performance time and calls onZero once at zero", () => {
    vi.useFakeTimers();
    const t0 = performance.now();
    const running = { status: "running" as const, as_of: "2026-03-02T10:00:00Z", lease_expires_at: "2026-03-02T10:00:03Z" };
    const onZero = vi.fn();
    const { result } = renderHook(() => useLeaseCountdown(running, t0, onZero));
    expect(result.current).toBeCloseTo(3, 0);
    act(() => { vi.advanceTimersByTime(5000); });
    expect(result.current).toBe(0);
    expect(onZero).toHaveBeenCalledTimes(1);
  });
});

describe("job trace version labels", () => {
  it("notches milliseconds apart share one label, so labels never overlap", async () => {
    const { render } = await import("@testing-library/react");
    const { JobTrace } = await import("@/features/trace/svg/job-trace");
    const { fromJob } = await import("@/features/trace/adapters/from-job");
    const { FIXTURE_ATTEMPTS, FIXTURE_EVENTS, FIXTURE_JOBS } = await import("@/data/fixtures/data");
    const j = FIXTURE_JOBS[0]!;
    const T = Date.parse(j.created_at);
    const ev = (v: number, ms: number) => ({ ...(FIXTURE_EVENTS[j.id] ?? [])[0]!, version: v, event_type: "claimed", occurred_at: new Date(T + ms).toISOString() });
    const scene = fromJob({ ...j, as_of: new Date(T + 60_000).toISOString() }, (FIXTURE_ATTEMPTS[j.id] ?? []).slice(0, 0), [ev(1, 0), ev(2, 3), ev(3, 6), ev(4, 50_000)] as never);
    const { container } = render(<JobTrace scene={scene} width={800} formatTime={String} />);
    const labels = [...container.querySelectorAll("text.ver")].map((t) => t.textContent);
    expect(labels).toEqual(["v1–v3", "v4"]);
  });
});
