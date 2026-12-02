import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ConsoleError from "@/app/(console)/app/error";

/** Console route boundary (brief 6.8): rendered inside the console layout; the digest as a request ID, never the raw message. */
describe("console route error", () => {
  it("shows the copyable request ID, hides the message, links to Overview and retries by keyboard", async () => {
    const reset = vi.fn();
    const err = Object.assign(new Error("token cxt_abcd leaked at handler.go:9"), { digest: "2718281828" });
    render(<ConsoleError error={err} reset={reset} />);
    expect(screen.getByRole("alert")).toHaveAttribute("data-error-code", "internal");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("This page failed to load.");
    expect(screen.getByText("2718281828")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy the request ID" })).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("cxt_");
    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute("href", "/app");
    screen.getByRole("button", { name: "Retry" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(reset).toHaveBeenCalledOnce();
  });
  it("offers Retry and Overview without a digest", () => {
    render(<ConsoleError error={new Error("x")} reset={() => {}} />);
    expect(screen.queryByText("Request ID")).toBeNull();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });
});
