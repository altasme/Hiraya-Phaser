# ENG evidence logs (2026-12-24)
Environment: Node 26.15.1, Postgres 16 on 127.0.0.1, Chromium 'pre-installed' (software GL), pinned backend `backend.lock` (98c8b8d) in `.backend/`.
Common env: `export TEST_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/postgres REQUIRE_DB=1 PGPASSWORD=postgres WILDLANDS_DIR=$PWD/.backend`
| File | Command | Result |
|---|---|---|
| integration_backend.log | `npx vitest run --project integration tests/integration/backend.test.ts --reporter=verbose` | 4/4 |
| integration_security_scope.log | same, `security_scope.test.ts` | 6/6 |
| integration_world_content.log | same, `world_content.test.ts` | 4/4 |
| unit_serve.log | `npx vitest run --project unit tests/unit/serve.test.ts --reporter=verbose` (after `npm run build`) | 4/4 |
| build.log, compress_result.json | `npm run build` (tsc + vite + `tools/compress.ts dist`) | ok; 64 text files 1,605,428 B -> brotli 350,969 B, gzip 433,940 B (PNG/WebP art is not recompressed) |
| fullsuite_8runs_summary.log | `npx vitest run --project integration` x8 | 8 x 42/42 |
| stalemate_isolated_40runs_summary.log, stalemate_FAIL_run{9,39,40}.log | `npx vitest run --project integration tests/integration/progression.test.ts -t "a wild fight nobody wins"` x40, assertion message instrumented locally (instrumentation reverted, not committed) | 37 pass, 3 fail (events, HP, status counts inside the logs) |
| clean_checkout_run.log | fresh `git clone` of the branch; npm ci; fetch_backend; data drift; typecheck; build; unit; audit; integration; journey; csp; release | all exit 0 |
| vite.config.carryover+placeholder.resolved.ts | proposed resolution of the ONLY conflict between this branch and ART `cbdfcd6` | tsc clean, 86 unit, 14/14 of the three ENG files, journey 41/41, CSP 5/5 on a scratch merge (not pushed) |
Note: a SYMLINKED `.backend` makes the real server answer 500 `internal` on register (observed in a scratch worktree); use a real directory (`npm run backend:fetch`).
