# Live backend switch: runbook note (ENG)

The test-link Worker decides where /api and /ws go from the R2 object `backend_mode` (`relay`, `container` = US, `container-asia` = Asia).

- Warm Worker instances answer from memory and refresh the object in the background (30 s). Cold instances never wait for R2 (the bucket is in North America; a wait there caused 1 s+ first-request spikes): they use the colo cache entry, else the Worker variable `BACKEND_MODE_DEFAULT`, and refresh in the background.
- **When you change `backend_mode` in R2 you MUST change `BACKEND_MODE_DEFAULT` in the Worker config and redeploy the Worker in the same step**, otherwise a cold instance can briefly answer with the old mode (up to ~30 s after its first request).
- Rollback to US: put `backend_mode` = `container` AND set `BACKEND_MODE_DEFAULT` = `container`, deploy the Worker. The Worker is Worker-only (container apps report "no changes").
- API responses carry `Server-Timing: edge;dur=<ms>;desc=<entry colo>, upstream;dur=<Worker->DO->container ms>`; the test label shows it as `rtt N (CGY up 312)`.
- The Worker source and wrangler config are kept outside git (they hold account-specific values); this note is the record.
