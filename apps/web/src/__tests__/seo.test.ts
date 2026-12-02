import { describe, expect, it } from "vitest";
import { INDEXABLE, robotsFor, sitemapFor } from "@/lib/seo";
import { PUBLIC_ROUTES } from "../../e2e/helpers";

describe("sitemap and robots (M9 SEO)", () => {
  it("without a public origin: no sitemap entries and no sitemap address", () => {
    expect(sitemapFor({})).toEqual([]);
    expect(sitemapFor({ CLUSTERX_APP_ORIGIN: "http://localhost:3000" })).toEqual([]);
    expect(robotsFor({}).sitemap).toBeUndefined();
  });
  it("with one: every indexable public route, and never /login or the console", () => {
    const s = sitemapFor({ CLUSTERX_APP_ORIGIN: "https://clusterx.example.org" }).map((e) => e.url);
    expect(s).toHaveLength(INDEXABLE.length);
    expect(s).toContain("https://clusterx.example.org/docs/api");
    expect(s.some((u) => /\/login|\/app|\/bff/.test(u))).toBe(false);
    expect(robotsFor({ CLUSTERX_APP_ORIGIN: "https://clusterx.example.org" }).sitemap).toBe("https://clusterx.example.org/sitemap.xml");
  });
  it("indexable routes are the public routes except sign-in", () => {
    expect([...INDEXABLE].sort()).toEqual(PUBLIC_ROUTES.filter((r) => r !== "/login").sort());
  });
  it("robots blocks the console and BFF but not /login, so its noindex header can be read", () => {
    const r = robotsFor({}).rules as { disallow: string[] }[];
    expect(r[0]!.disallow).toEqual(["/app/", "/bff/", "/auth/"]);
    expect(JSON.stringify(r)).not.toContain("/login");
  });
});
