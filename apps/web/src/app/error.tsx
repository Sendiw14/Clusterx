"use client";
import { Button, ButtonLink, CopyButton } from "@clusterx/ui";
import "@/features/record.css";

/**
 * GLOBAL-500 / segment boundary, Fault report (brief 6.8): what failed, the request ID from the digest set large and
 * copyable, Retry and Home. Never a raw server message or stack trace.
 */
export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" tabIndex={-1} className="fault frame">
      <div className="fault-in" data-testid="error-state" data-error-code="internal" role="alert">
        <h1 className="fault-h1">This page failed to load.</h1>
        <p className="lede">Something went wrong while rendering it. Nothing was changed. Retry, or go back to the home page.</p>
        {error.digest ? (
          <div className="fault-id">
            <p className="fault-k">Request ID</p>
            <p className="fault-v"><code>{error.digest}</code></p>
            <CopyButton text={error.digest} ariaLabel="Copy the request ID" />
            <p className="meta">Quote it if you report the problem.</p>
          </div>
        ) : null}
        <div className="open-ctas">
          <Button variant="primary" onClick={reset}>Retry</Button>
          <ButtonLink href="/">Home</ButtonLink>
        </div>
      </div>
    </main>
  );
}
