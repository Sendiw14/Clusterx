import { MarkdownDoc, docMetadata } from "@/features/docs";
import { FieldGuide } from "@/features/docs-figures/field-guide";

export const metadata = docMetadata("reliability");

export default function Page() {
  return <MarkdownDoc slug="reliability" figures={{ "failure-modes": { at: "end", node: <FieldGuide /> } }} />;
}
