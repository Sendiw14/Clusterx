/** The new-job draft (ADR-0006 section 6): per-tab sessionStorage, cleared on submit success and on sign-out. */
export const JOB_DRAFT_KEY = "clusterx:new-job-draft";

export function clearJobDraft() {
  try { sessionStorage.removeItem(JOB_DRAFT_KEY); } catch { /* storage unavailable: nothing was saved */ }
}
