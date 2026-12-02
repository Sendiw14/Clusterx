import { MarkdownDoc, docMetadata } from "@/features/docs";
import { CrossSection } from "@/features/architecture/cross-section";

export const metadata = docMetadata("security");

export default function Page() {
  return <MarkdownDoc slug="security" plate={<CrossSection compact />} />;
}
