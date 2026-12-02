import type { ReactNode } from "react";
import { DocsSidebar } from "@clusterx/ui";
import { DocsSearch } from "@/features/docs-search";
import "@/features/trace/trace.css";
import "@/features/architecture/architecture.css";
import "@/features/docs-figures/docs-figures.css";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="frame docs">
      <DocsSidebar search={<DocsSearch />} />
      {children}
    </div>
  );
}
