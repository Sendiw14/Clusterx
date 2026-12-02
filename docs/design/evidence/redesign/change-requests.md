# Change requests (outside the web lane)

Status: specified at M1. These hold back R2 items; nothing in the interface claims them.

| ID | Planned feature | What it needs | Blocks |
| --- | --- | --- | --- |
| B1 | Worker logs and a fuller worker event feed (R2 section 8) | An API feed of worker events (CCR-05) | Worker detail beyond audit events |
| B2 | Job events on Activity (R2 section 8) | A cross-job event feed (CCR-06) | Activity job events |
| B3 | Topical alerts on Overview (R2 section 8) | Backend-defined alerts or an agreed rule (CCR-08; thresholds wait for pilot measurements, OD-06) | Overview alerts |
| B4 | OpenTelemetry traces and metrics (R2 section 3, NFR-OBS-01) | Backend work | Observability beyond the current metrics API |
| CR-R1 | Workers "Revoked" filter | An API filter on credential revocation (today `GET /workers` cannot filter revoked credentials, and filtering one page would miss some) | Workers filter set (W2) |
