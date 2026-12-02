import { MarkdownDoc, docMetadata } from "@/features/docs";
import { DeploymentPlan } from "@/features/docs-figures/deployment-plan";

export const metadata = docMetadata("deployment");

export default function Page() {
  return <MarkdownDoc slug="deployment" plate={<DeploymentPlan />} />;
}
