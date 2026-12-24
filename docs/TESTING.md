# Testing and CI evidence

| Layer | Command | What it proves | Last local result (integration/phaser-unified) |
|---|---|---|---|
| Typecheck | `npm run typecheck` | whole tree incl. tests and tools | clean |
| Unit | `npm test` | rules modules, models, world controller, net client (incl. single-flight refresh), serve/CSP | 68 passed |
| Integration (real server) | `npm run test:integration` (needs Postgres `TEST_DATABASE_URL`, `WILDLANDS_DIR`) | register/login/persistence, token refresh+rotation+revocation, realtime auth/reconnect, server validation of moves and commands, tenant isolation, every NPC/POI, battles, capture, taming, harvest, EXP, Warden, gate, recovery | 41 passed (6 files) |
| Browser journey | `npm run e2e` | production build in Chromium vs the real stack, 36 steps: login, world, steps, hub, wallet, Tamer Center, collection, formation, battle, result, NPC, capture, taming, refresh persistence, phone D-pad; reads server frames, DB rows and what the screen draws | 36/36 |
| Build | `npm run build` | tsc + vite + brotli/gzip | ok |
| Audit | `npm audit --audit-level=high` | | 0 vulnerabilities |
| Release | `node tools/package_release.ts` | deterministic tarball + SHA256SUMS + RELEASE.json | ok |

Backend: `backend.lock` pins the server commit (`node tools/fetch_backend.ts`; `BACKEND_REF`/`BACKEND_URL` may point at a local clone). Payments stay disabled; sandbox payments exist only inside throwaway test databases.
**CI**: `.github/workflows/ci.yml` runs all of the above plus game-data drift and the release artifact. It runs on GitHub on every push; results per run are in docs/RECONCILIATION_REPORT.md section 6. Two known timing flakes (stalemate test, canopy-fade step) are explained there; a red run is not hidden or retried silently.
Not covered: real devices (Redmi 14C gate is separate and OPEN), Firefox/Safari, GPU performance, load testing, Windows.
