import type { MetadataRoute } from "next";
import { publicOrigin } from "./share";

/** Indexable public routes (brief section 8). /login stays out of the sitemap but is not blocked: crawlers must read its noindex. */
export const INDEXABLE = ["/", "/architecture", "/docs", "/docs/quickstart", "/docs/concepts", "/docs/api", "/docs/workers", "/docs/reliability", "/docs/deployment", "/docs/security", "/changelog", "/demo"];

/** Addresses only from the configured public origin; without one the sitemap is empty (a domain is never made up). */
export function sitemapFor(env?: Record<string, string | undefined>): MetadataRoute.Sitemap {
  const o = publicOrigin(env);
  return o ? INDEXABLE.map((p) => ({ url: new URL(p, o).toString() })) : [];
}

export function robotsFor(env?: Record<string, string | undefined>): MetadataRoute.Robots {
  const o = publicOrigin(env);
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/app/", "/bff/", "/auth/"] }],
    ...(o ? { sitemap: new URL("/sitemap.xml", o).toString() } : {}),
  };
}
