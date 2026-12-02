import { MarkdownDoc, docMetadata } from "@/features/docs";
import { TwoSignals } from "@/features/docs-figures/two-signals";

export const metadata = docMetadata("workers");

export default function Page() {
  return <MarkdownDoc slug="workers" plate={<TwoSignals />} />;
}
