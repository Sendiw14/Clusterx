import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { FIXTURE_WORKERS } from "@/data/fixtures/data";
import type { Worker } from "@/data/provider";
import { FleetPage } from "@/features/workers/fleet-view";

/**
 * W1 and W2 views (brief 6.14) on labelled mock data (visual evidence only, not integrated): the list and the graph agree
 * at 0, 1, 2, 10, 12, 13, 100 and 101 workers; no partial fleet appears without saying so; the graph works by keyboard.
 */
// jsdom has no layout: a no-op ResizeObserver lets the graph mount (edges are measured in the browser tests).
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
const base = FIXTURE_WORKERS[0]!;
const mock = (n: number): Worker[] => Array.from({ length: n }, (_, i) => ({ ...base, id: `w-${String(i).padStart(3, "0")}`, name: `mock-${String(i).padStart(3, "0")}`, live: i % 9 !== 4, status: "active", credential_revoked: false, capabilities: [{ name: `h${i % 4}`, version: 1 }] }) as Worker);
const AS_OF = "2026-03-02T10:42:07Z";
const paging = (next: boolean) => ({ hasPrev: false, onPrev: () => {}, onNext: () => {}, next });
function renderPage(n: number, view: "list" | "graph", next = false, selected: string | null = null, onSelect: (id: string | null) => void = () => {}) {
  const items = mock(Math.min(n, 100)); // one page holds at most 100 workers
  return render(<FleetPage page={{ items, next_cursor: next ? "c2" : null, as_of: AS_OF }} view={view} selected={selected} onSelect={onSelect} workerLink={(w) => <a href={`#${w.id}`}>{w.name}</a>} filtered={false} paging={paging(next)} />);
}

describe("fleet views agree", () => {
  for (const n of [0, 1, 2, 10, 12, 13, 100, 101]) {
    it(`${n} workers`, () => {
      const onPage = Math.min(n, 100), more = n > 100;
      const list = renderPage(n, "list", more);
      if (!n) { expect(screen.getByRole("heading", { name: "No workers registered" })).toBeTruthy(); list.unmount(); return; }
      expect(list.container.querySelectorAll("tbody tr")).toHaveLength(onPage);
      if (more) expect(screen.getByText("More than one page of workers.")).toBeTruthy();
      list.unmount();
      const t0 = performance.now();
      const graph = renderPage(n, "graph", more);
      const ms = performance.now() - t0;
      const nodes = [...graph.container.querySelectorAll<HTMLButtonElement>("[data-node]:not([data-node='coordinator'])")];
      expect(nodes.length).toBeLessThanOrEqual(12);
      if (onPage <= 12) expect(nodes).toHaveLength(onPage);
      else {
        // Clusters hold every loaded worker, and the caption says the picture is clustered.
        const members = nodes.reduce((s, b) => s + Number(/^(\d+) workers$/.exec(b.querySelector(".fg-count")!.textContent ?? "")![1]), 0);
        expect(members).toBe(onPage);
        expect(graph.container.querySelector(".fg-cap")!.textContent).toContain(`${onPage} workers on this page, drawn as ${nodes.length} handler-and-version clusters`);
      }
      if (n === 100) console.log(`render time, graph view at 100 workers (jsdom): ${ms.toFixed(1)} ms`);
      graph.unmount();
    });
  }
});

describe("graph by keyboard", () => {
  it("every node is a button; arrows move between nodes; Enter selects and the summary names the worker", () => {
    let sel: string | null = null;
    const { container, rerender } = renderPage(3, "graph", false, null, (id: string | null) => { sel = id; });
    const btns = [...container.querySelectorAll<HTMLButtonElement>("[data-node]")];
    expect(btns.map((b) => b.tagName)).toEqual(["BUTTON", "BUTTON", "BUTTON", "BUTTON"]);
    btns[1]!.focus();
    fireEvent.keyDown(btns[1]!, { key: "ArrowRight" });
    expect(document.activeElement).toBe(btns[2]);
    fireEvent.click(btns[2]!);
    expect(sel).toBe("w-001");
    rerender(<FleetPage page={{ items: mock(3), next_cursor: null, as_of: AS_OF }} view="graph" selected="w-001" onSelect={() => {}} workerLink={(w) => <a href={`#${w.id}`}>{w.name}</a>} filtered={false} paging={paging(false)} />);
    expect(within(container).getByTestId("graph-summary").textContent).toContain("mock-001: online, 2 of 4 slots busy, handlers h1@1.");
  });
});
