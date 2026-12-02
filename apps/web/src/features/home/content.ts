/**
 * Home page copy that is data: the promise ledger, the five layers and the nine questions. Every ledger line links to
 * the doc section that backs it (content/docs/reliability.md "Guarantees" and "Non-guarantees", concepts, security, api).
 * The FAQ answers and layer evidence labels are carried over verbatim from the previous home page.
 */
export interface Line { text: string; href: string }

export const PROMISES: { group: string; lines: Line[] }[] = [
  { group: "Admission", lines: [
    { text: "A success response means the job is already committed in PostgreSQL.", href: "/docs/reliability#guarantees" },
    { text: "If the database is unavailable the answer is 503, never a premature success.", href: "/docs/reliability#guarantees" },
    { text: "A coordinator restart does not lose acknowledged work: it is already in PostgreSQL.", href: "/docs/reliability#guarantees" },
  ] },
  { group: "Execution", lines: [
    { text: "Each claim creates an attempt and starts its lease in one transaction.", href: "/docs/concepts#jobs-and-attempts" },
    { text: "Concurrent claimers never take the same job; a running job has one active attempt.", href: "/docs/reliability#guarantees" },
    { text: "A report from a stale attempt, lease generation, worker incarnation or revoked credential is refused and never changes the job.", href: "/docs/concepts#fencing" },
    { text: "The attempt budget (1 to 5, default 3) is never exceeded.", href: "/docs/reliability#retry-budgets" },
  ] },
  { group: "Inspection", lines: [
    { text: "Each job's events carry a version: the authoritative order of what happened to it.", href: "/docs/concepts#events" },
    { text: "Jobs, attempts, events and workers are read from the database over the REST API.", href: "/docs/api" },
    { text: "The browser never holds an API token: the console signs in through a server-side session.", href: "/docs/security#human-sign-in-built-m6" },
  ] },
];

export const NON_PROMISES: Line[] = [
  { text: "Exactly-once execution. A handler can run twice; fencing protects the record, not the outside world.", href: "/docs/reliability#non-guarantees" },
  { text: "Unrunning a handler. A worker that lost its lease may still be running and may already have acted.", href: "/docs/reliability#side-effect-caveats" },
  { text: "Killing a handler. A deadline or cancellation stops the engine from accepting a result, not a goroutine that ignores its context.", href: "/docs/reliability#non-guarantees" },
  { text: "High availability. There is one coordinator; while it restarts nothing is claimed or reported.", href: "/docs/reliability#non-guarantees" },
  { text: "Strict FIFO or fairness. Sustained high-priority load can starve low priority.", href: "/docs/reliability#non-guarantees" },
  { text: "Unlimited retention. Results, log tails and terminal jobs are size- and time-limited.", href: "/docs/reliability#non-guarantees" },
  { text: "Performance numbers. Throughput was measured once on a development setup; it is not a capacity claim.", href: "/docs/reliability#measured-numbers" },
];

export const LAYERS: { n: string; name: string; role: string; trust: string; evidence: string; boundary?: boolean }[] = [
  { n: "1", name: "Browser", role: "Console and public site over HTTPS. Holds no API or worker tokens.", trust: "Session cookie only", evidence: "Implemented, tested in Chromium" },
  { n: "2", name: "Next.js server", role: "Human sessions and the server-side proxy. Signs short-lived service assertions.", trust: "Trust boundary", evidence: "Implemented, tested against a mock GitHub", boundary: true },
  { n: "3", name: "Go coordinator", role: "REST, gRPC, scheduler and authorization on every call.", trust: "Enforces roles", evidence: "Implemented, tested" },
  { n: "4", name: "PostgreSQL", role: "The only authoritative store for jobs, attempts, leases and events.", trust: "Single source of truth", evidence: "Implemented, tested" },
  { n: "5", name: "Workers", role: "Trusted, precompiled handlers. Pull work, renew leases, report results.", trust: "Credential per worker", evidence: "Implemented, tested" },
];

export const FAQ: { id: string; q: string; a: string }[] = [
  { id: "q-exactly-once", q: "Is processing exactly-once?", a: "No. Execution is at-least-once. If a worker loses its lease while a handler is still running, the handler may run again on another worker. The database only records a result from the current attempt, so make external side effects idempotent." },
  { id: "q-cancellation", q: "Can the engine stop a handler that ignores cancellation?", a: "No. Deadlines and cancellation are cooperative: they stop the engine from accepting results, not a goroutine from running. Handlers should honor their context." },
  { id: "q-coordinator", q: "What if the coordinator goes down?", a: "There is one coordinator. While it is down, no new claims or reports happen; workers must not assume a lease still holds. Processing resumes from PostgreSQL when it returns. This is a single-coordinator design, not a high-availability one." },
  { id: "q-fifo", q: "Is job order strict FIFO?", a: "No. Eligible jobs are claimed by priority, due time and creation time, but concurrent claimers can see rows out of strict order." },
  { id: "q-fencing", q: "Does fencing stop a stale handler from running?", a: "No. Fencing protects what the database records. It cannot unrun a handler, so an outdated worker may still cause external side effects until it notices it lost its lease." },
  { id: "q-retention", q: "How long are results and logs kept?", a: "Results are limited to 128 KiB and are never truncated; larger ones fail the job. Attempt log tails are limited to 16 KiB and terminal jobs and history are removed by a retention pass: log tails after 7 days, terminal jobs after 30. Those are proposed values. The production example runs a pass every hour (shown in a local proof); the local Compose stack runs one only if you schedule its optional retention service." },
  { id: "q-starve", q: "Can low-priority jobs starve?", a: "Yes. Claiming is by priority, so sustained priority 9 load can keep priority 0 jobs waiting. It is monitored, not prevented, and fairness is not a promise." },
  { id: "q-speed", q: "How fast is it?", a: "Measured once on a developer VM (Apple M4 host, 4 vCPU Docker VM): about 115 to 280 jobs per second for one to five workers on a 1,000-job mix. That is not a capacity claim or a promise; no objective is frozen. See Reliability for the table and its limits." },
  { id: "q-demo", q: "Does the demo show real data?", a: "No. The public demo is seeded fixture data in your browser, with no connection to a running system. The real engine runs locally with Docker Compose." },
];
