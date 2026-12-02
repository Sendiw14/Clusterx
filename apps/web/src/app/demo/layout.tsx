import type { Metadata } from "next";
import { withShare } from "@/lib/share";
import type { ReactNode } from "react";
import "@/features/trace/trace.css";
import "@/features/docs-figures/docs-figures.css";
import "@/features/console/console.css";
import { PublicFooter, PublicHeader } from "@clusterx/ui";

export const metadata: Metadata = withShare({ title: "Demo", description: "An isolated, read-only tour of the CLUSTERX console on seeded fixture data." }, "demo", "/demo");

export default function DemoLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PublicHeader />
      <main id="main" tabIndex={-1}>{children}</main>
      <PublicFooter />
    </>
  );
}
