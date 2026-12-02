import { describe, expect, it } from "vitest";
import { publicOrigin, withShare } from "@/lib/share";

describe("share metadata", () => {
  it("is left out without a configured public https origin (no invented domain, no localhost)", () => {
    for (const o of [undefined, "", "http://example.org", "https://localhost:3000", "https://127.0.0.1", "https://app.localhost", "https://box.test", "not a url"]) {
      expect(publicOrigin({ CLUSTERX_APP_ORIGIN: o })).toBeNull();
      expect(withShare({ title: "T" }, "home", "/", { CLUSTERX_APP_ORIGIN: o })).toEqual({ title: "T" });
    }
  });
  it("uses the configured origin for the canonical address and the 1200 x 630 image", () => {
    const m = withShare({ title: "Docs", description: "d" }, "docs", "/docs", { CLUSTERX_APP_ORIGIN: "https://clusterx.example.org/ignored" });
    expect(String(m.metadataBase)).toBe("https://clusterx.example.org/");
    expect(m.alternates?.canonical).toBe("/docs");
    expect(m.openGraph?.images).toEqual([{ url: "/share/docs.png", width: 1200, height: 630 }]);
  });
});
