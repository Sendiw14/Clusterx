import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { IconSprite, PrefsBoot, RouteFocus, SkipLink } from "@clusterx/ui";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "CLUSTERX: jobs that outlive their workers", template: "%s: CLUSTERX" },
  description: "Open-source, self-hosted distributed job processing. At-least-once, fenced, inspectable.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#FFFFFF" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/archivo-latin-wdth-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="bg-paper text-ink">
        <IconSprite />
        <SkipLink />
        <PrefsBoot />
        <RouteFocus />
        {children}
      </body>
    </html>
  );
}
