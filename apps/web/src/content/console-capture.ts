/**
 * Provenance of the console capture on the home page, row 6 (asset A-11, also the README screenshot A-12). The images are
 * art-directed crops of one real screenshot of `/app/jobs/[id]` from the local E2E stack: its own PostgreSQL 18 cluster,
 * the real control plane and real workers running the example handlers, signed in through the real OAuth flow against a
 * local mock. Regenerate with `CAPTURE_A11=1 CAPTURE_A11_OUT=<dir> pnpm exec playwright test --project=chromium
 * e2e/capture-a11.spec.ts`, then `python3 scripts/crop-a11.py <dir>/job-dossier-raw.png public/images/console`, and update
 * this record from `<dir>/record.json`.
 */
export const CONSOLE_CAPTURE = {
  crops: {
    wide: { file: "/images/console/job-dossier-16x10.webp", width: 1600, height: 1000 },
    medium: { file: "/images/console/job-dossier-4x3.webp", width: 1200, height: 900 },
    tall: { file: "/images/console/job-dossier-4x5.webp", width: 1000, height: 1250 },
  },
  route: "/app/jobs/[id]",
  job: "01a2374b-5a98-7792-a75d-26eb86169960",
  /** UTC; viewport 1440 x 900 at device scale 2, time zone UTC. */
  capturedAt: "2026-12-02T15:06:58Z",
  date: "2 December 2026",
  /** The tree the capture was taken from: this commit plus the uncommitted redesign changes in the working tree. */
  commit: "ce58972",
  commitNote: "with uncommitted redesign changes",
  seed: "One fail_n_times job with n 1 and max_attempts 3, submitted through the API; it failed once, was retried, and succeeded.",
} as const;
