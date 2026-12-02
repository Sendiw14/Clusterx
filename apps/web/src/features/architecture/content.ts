/**
 * /architecture content. Moved verbatim from the previous page (checked against ADR-0005 and ADR-0006); the cross-section,
 * the flows and the lifecycle are new and cite their sources. One place for these facts: the page renders text and figures
 * from the same arrays.
 */
export const LAYERS: { name: string; text: string; trust: string; stat?: string }[] = [
  { name: "Browser", text: "Public site and console over HTTPS. Holds a session cookie only: no API tokens, no worker credentials.", trust: "session cookie only", stat: "Implemented, tested in Chromium" },
  { name: "Next.js server (BFF)", text: "Human sessions, CSRF and origin checks, and a server-side proxy. Signs a short-lived, audience-bound service assertion for every upstream request. It never decides authorization.", trust: "trust boundary", stat: "Implemented, tested against a mock GitHub" },
  { name: "Go control plane", text: "Job admission, due-job promotion, transactional claims, fencing, retries, cancellation, recovery, worker registration and REST authorization on every call.", trust: "enforces roles and scopes" },
  { name: "PostgreSQL", text: "The only authoritative store for jobs, attempts, leases and events. Time for leases is the database clock.", trust: "single source of truth" },
  { name: "Workers", text: "Trusted, precompiled Go handlers. They pull work, renew leases and report over authenticated gRPC. They cannot write to the database.", trust: "credential per worker" },
];

export const CONNECTIONS = [
  { from: "Browser", to: "Next.js server", proto: "HTTPS", cred: "Session cookie (server-held session)", status: "Implemented, tested against a mock sign-in server; real GitHub sign-in not run. TLS proven once in a local production example", src: "ADR-0005, ADR-0006" },
  { from: "Next.js server", to: "Control plane REST", proto: "HTTP, /api/v1", cred: "Signed service assertion, 60 s at most", status: "Implemented, tested against the real control plane", src: "ADR-0005, ADR-0006" },
  { from: "API client", to: "Control plane REST", proto: "HTTP, /api/v1", cred: "Scoped API token (cxt_ prefix)", status: "Implemented, tested", src: "ADR-0005, api/openapi.yaml" },
  { from: "Worker", to: "Control plane gRPC", proto: "gRPC, pull model", cred: "Worker credential (cxw_ prefix), checked on every call", status: "Implemented, tested", src: "ADR-0005, packages/proto" },
  { from: "Control plane", to: "PostgreSQL", proto: "SQL (pgx), READ COMMITTED", cred: "Least-privilege runtime role", status: "Implemented, tested", src: "ADR-0001, ADR-0004" },
];

export const PATH = [
  { h: "Admit.", t: "A job is acknowledged only after its transaction commits: the job row, an admitted event and any idempotency record go in together. A database outage answers 503, never a premature success." },
  { h: "Promote.", t: "A scheduler loop moves due scheduled jobs to queued. It runs in the coordinator, in short transactions, about once a second." },
  { h: "Claim.", t: "A worker asks for work for the handlers it advertised. One transaction creates an attempt, increments the lease generation and marks the job running. Rows are locked with SKIP LOCKED so concurrent claimers never take the same job." },
  { h: "Renew.", t: "While the handler runs, the SDK renews the lease. Renewing a lease and sending a worker heartbeat are two separate signals; a heartbeat never extends a lease." },
  { h: "Report.", t: "A result is accepted only for the current attempt, lease generation, worker incarnation and a non-revoked credential, judged on the database clock after row locks are held." },
  { h: "Recover.", t: "A lease that runs out is closed by the scheduler. The job returns to the queue after backoff while attempt budget remains; otherwise it fails. A late report from the old worker is rejected." },
];

export const TIMING = [
  { k: "Lease TTL", v: "30 s", b: "5 to 300 s" },
  { k: "Heartbeat interval", v: "10 s", b: "2 to 60 s" },
  { k: "Liveness timeout", v: "30 s", b: "at least 3 x heartbeat" },
  { k: "Cancel grace", v: "15 s", b: "1 to 120 s" },
  { k: "Drain grace", v: "60 s", b: "0 to 1 h" },
  { k: "Scheduler tick", v: "1 s", b: "0.2 to 10 s" },
  { k: "Retry backoff", v: "2 s base, 5 min cap, jittered", b: "base 0.1 s to 60 s" },
  { k: "Attempts per job", v: "3 (includes the first run)", b: "1 to 5" },
];

export const FAILURE_DOMAINS = [
  { f: "A worker crashes", w: "Its lease stops being renewed and expires on the database clock. The job is retried if budget remains. If the worker comes back, its late report is rejected.", s: "Tested, including a real SIGKILL of a worker container locally (arm64); no reference host" },
  { f: "A worker is partitioned but keeps running", w: "Its handler may still run and cause side effects. Its reports are rejected once the lease expires. This is why execution is at-least-once.", s: "Fence covered by tests" },
  { f: "The control plane restarts", w: "REST and gRPC are unavailable. Nothing uncommitted was acknowledged. Leases may expire during the outage; recovery runs on start.", s: "Restart exercised in the M4 curl guide" },
  { f: "PostgreSQL is down", w: "Readiness fails, REST writes answer 503, claims pause, scheduler loops back off. State resumes from what was committed.", s: "A chaos test and a local alert drill; no reference host" },
  { f: "The live channel drops", w: "The console reconnects with backoff, shows that the data is not live and reconciles from a snapshot. If the channel never connects it polls instead. Live messages are hints, never data.", s: "Browser E2E on the live stack: drop, reconnect and polling fallback" },
  { f: "The Next.js server cannot reach or authenticate to Go", w: "The console shows an infrastructure error and does not ask the user to sign in again. Failed requests show a request ID.", s: "Browser E2E: unavailable state and the sign-in outcome. Not run against a real network partition" },
];

export const SOURCES = [
  "docs/architecture/overview.md",
  "docs/architecture/state-machine.md",
  "docs/architecture/adrs/0001-single-coordinator-postgres-authority.md",
  "docs/architecture/adrs/0002-state-machine-cancel-success-precedence.md",
  "docs/architecture/adrs/0003-leases-heartbeat-fencing-timing.md",
  "docs/architecture/adrs/0004-ids-idempotency-bounds-retention.md",
  "docs/architecture/adrs/0005-trust-boundaries.md",
  "docs/architecture/adrs/0006-bff-session-contract.md",
  "api/openapi.yaml",
  "packages/proto/clusterx/worker/v1/worker.proto",
  "apps/control-plane/internal/config/config.go",
];

/** Paired: what each choice buys and what that same choice costs (the previous lists, matched one to one). */
export const TRADEOFFS: { gain: string; cost: string }[] = [
  { gain: "One source of truth: no broker, no second queue that can disagree with the database.", cost: "Throughput is bounded by PostgreSQL write capacity. Measured once on a small development VM (about 115 to 280 jobs per second for 1 to 5 workers, see Reliability); not a capacity claim." },
  { gain: "Atomic claims: an attempt, a lease and a status change commit together or not at all.", cost: "Row-locking claims are not strict FIFO, and low priority can starve under sustained high priority load." },
  { gain: "Workers need no database access and open no inbound ports.", cost: "One coordinator means downtime when it restarts. This is not a high-availability design." },
  { gain: "Leases are judged on one clock, the database's, so worker clock drift does not matter.", cost: "Fencing protects the database record, not the outside world: a handler can run twice." },
  { gain: "No arbitrary code upload: handlers are trusted and precompiled.", cost: "A new handler means shipping a new worker build." },
];

export const LIMITS = [
  "Execution is at-least-once. A handler can run twice; make side effects idempotent.",
  "Fencing protects the authoritative database record. It cannot unrun a handler that already acted outside.",
  "There is one coordinator, so it is a single point of downtime.",
  "Priority scheduling on PostgreSQL has eligibility and fairness limits; it is not strict FIFO.",
  "Deadlines and cancellation are cooperative. The engine cannot kill a handler that ignores its context.",
  "Results and log tails are size-limited and expire, so old information disappears by design.",
  "The public demo is illustrative and isolated, not live telemetry.",
  "The throughput and recovery times on the Reliability page come from one arm64 development VM. Nothing is promised, and no objective is frozen.",
];

/** Boundaries in the cross-section: what crosses each and with which credential (CONNECTIONS rows; ADR-0005 items 1 to 4). */
export type Hop = "browser-next" | "next-rest" | "client-rest" | "worker-grpc" | "coord-db";
export const FLOWS: { id: string; label: string; hops: Hop[]; words: string[] }[] = [
  { id: "read", label: "Read", hops: ["browser-next", "next-rest", "coord-db"], words: ["The browser asks the Next.js server, with its session cookie.", "The Next.js server calls the REST API with a signed service assertion (60 s at most).", "The coordinator authorizes the call and reads PostgreSQL."] },
  { id: "submit", label: "Submit", hops: ["browser-next", "next-rest", "coord-db"], words: ["The browser sends the job to the Next.js server, with its session cookie and a CSRF token.", "The Next.js server calls the REST API with a signed service assertion.", "The coordinator commits the job and its admitted event in PostgreSQL, then answers. Nothing is acknowledged before commit."] },
  { id: "claim", label: "Claim", hops: ["worker-grpc", "coord-db"], words: ["A worker asks the coordinator for work over gRPC, with its worker credential.", "One transaction creates an attempt, increments the lease generation and marks the job running."] },
  { id: "renew", label: "Renew", hops: ["worker-grpc", "coord-db"], words: ["The worker renews its lease over gRPC, with its worker credential.", "The coordinator moves the lease end in PostgreSQL. A renewal adds no event."] },
  { id: "report", label: "Report", hops: ["worker-grpc", "coord-db"], words: ["The worker reports a result over gRPC, with its worker credential.", "The coordinator accepts it only for the current attempt, lease generation, worker incarnation and a valid credential, judged on the database clock."] },
  { id: "cancel", label: "Cancel", hops: ["browser-next", "next-rest", "coord-db", "worker-grpc"], words: ["An operator cancels from the console; the request goes through the Next.js server with a service assertion.", "For a running job the coordinator records cancel_requested and caps the lease at the cancel grace.", "The worker learns of it when it next renews or polls, and should stop."] },
];
