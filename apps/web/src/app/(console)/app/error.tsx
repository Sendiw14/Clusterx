"use client";
import { Button, ButtonLink, CopyButton } from "@clusterx/ui";

/**
 * Console route boundary (brief 6.8): a failure inside one console page renders here, inside the console layout, so the
 * sidebar stays usable. What failed, the request ID from the digest (copyable), Retry and Overview; never a raw message.
 */
export default function ConsoleError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="fault-in" data-testid="error-state" data-error-code="internal" role="alert">
      <h1 className="h2">This page failed to load.</h1>
      <p>Something went wrong while rendering it. Nothing was changed. Retry, or use the sidebar to go elsewhere.</p>
      {error.digest ? (
        <div className="fault-id">
          <p className="fault-k">Request ID</p>
          <p className="fault-v"><code>{error.digest}</code></p>
          <CopyButton text={error.digest} ariaLabel="Copy the request ID" />
        </div>
      ) : null}
      <div className="open-ctas">
        <Button variant="primary" onClick={reset}>Retry</Button>
        <ButtonLink href="/app">Overview</ButtonLink>
      </div>
    </div>
  );
}
