import { describe, expect, it } from "vitest";
import { querySentence } from "@/features/jobs-list";

describe("jobs query sentence (P1)", () => {
  it("states the default view", () => expect(querySentence({})).toBe("All jobs, newest first."));
  it("follows the brief's example", () => expect(querySentence({ status: "failed", handler: "send-report", priorityMin: 5 })).toBe("Failed jobs for handler send-report, priority 5 or higher, newest first."));
  it("names the unschedulable reason and every sort", () => {
    expect(querySentence({ status: "queued", reason: "capable_workers_draining", sort: "-priority" })).toBe("Queued jobs, unschedulable: capable workers draining, in claim order.");
    expect(querySentence({ status: "retry_wait", sort: "available_at" })).toBe("Jobs waiting to retry, next eligible, soonest first.");
    expect(querySentence({ priorityMin: 0, sort: "created_at" })).toBe("All jobs, priority 0 or higher, oldest first.");
  });
});
