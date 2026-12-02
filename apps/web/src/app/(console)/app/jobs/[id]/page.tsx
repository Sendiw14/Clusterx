import type { Metadata } from "next";
import { ViewTransition } from "react";
import { PageHeader } from "@clusterx/ui";
import { JobDetailConsole } from "@/features/console-views";

export const metadata: Metadata = { title: "Job: Console" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <>
      {/* The heading carries the short ID straight from the route, so a row's ID can carry into it in the same commit. */}
      <PageHeader title={<>Job <ViewTransition name={`job-${id}`} share="morph" default="none"><span className="mono">{id.slice(-8)}</span></ViewTransition></>} lead="Status, attempts and the event timeline." />
      <JobDetailConsole id={id} />
    </>
  );
}
