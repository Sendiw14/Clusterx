import type { Metadata } from "next";

/**
 * Share metadata (asset A-05, brief section 8): only from a public origin configured at build time
 * (CLUSTERX_APP_ORIGIN, https, not a local host). Without one, no canonical, Open Graph or card image is emitted:
 * a domain is never made up and no localhost address reaches built HTML.
 */
export function publicOrigin(env: Record<string, string | undefined> = process.env): URL | null {
  try {
    const u = new URL(env.CLUSTERX_APP_ORIGIN ?? "");
    if (u.protocol !== "https:" || /^(localhost|127\.|\[::1\]|0\.0\.0\.0)/.test(u.hostname) || u.hostname.endsWith(".localhost") || u.hostname.endsWith(".test")) return null;
    return new URL(u.origin);
  } catch { return null; }
}

/** Adds share images and the canonical address to a page's metadata when a public origin is configured. */
export function withShare(meta: Metadata, image: string, path: string, env?: Record<string, string | undefined>): Metadata {
  const origin = publicOrigin(env);
  if (!origin) return meta;
  const img = { url: `/share/${image}.png`, width: 1200, height: 630 };
  return {
    ...meta,
    metadataBase: origin,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "CLUSTERX", url: path, title: String(meta.title ?? "CLUSTERX"), description: meta.description ?? undefined, images: [img] },
    twitter: { card: "summary_large_image", images: [img.url] },
  };
}
