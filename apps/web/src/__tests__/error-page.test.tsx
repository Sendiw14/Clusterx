import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ErrorBoundary from "@/app/error";

/** Route error, Fault report (brief 6.8): what failed, the request ID large and copyable, Retry and Home; no raw message. */
describe("route error page", () => {
  it("shows the digest as a copyable request ID, never the error message, and retries by keyboard", async () => {
    const reset = vi.fn();
    const err = Object.assign(new Error("SELECT * FROM secrets failed at db.go:42"), { digest: "3141592653" });
    render(<ErrorBoundary error={err} reset={reset} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("This page failed to load.");
    expect(screen.getByText("3141592653")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy the request ID" })).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("SELECT");
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    screen.getByRole("button", { name: "Retry" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(reset).toHaveBeenCalledOnce();
  });
  it("still offers Retry and Home without a digest", () => {
    render(<ErrorBoundary error={new Error("x")} reset={() => {}} />);
    expect(screen.queryByText("Request ID")).toBeNull();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });
});
