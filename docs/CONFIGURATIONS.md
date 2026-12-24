# Production configuration vs VS-1 playtest configuration
Director decision 2026-12-24. Repository: https://github.com/altasme/Hiraya-Phaser (client) and https://github.com/altasme/Hiraya-Wildlands (server, pinned by `backend.lock`). Nothing is deployed publicly, no payments are live, no real-money withdrawal exists, no paid infrastructure is used.

| | **Production** (release candidate) | **VS-1 playtest** (closed test, one machine or LAN) |
|---|---|---|
| Client build | `npm run build` -> `dist/` | `npm run build:playtest` -> `dist-playtest/` (labelled "VS-1 TEST BUILD", tab title and corner tag) |
| Built with | `VITE_TEST_TOOLS` unset (TEST_TOOLS false) | `VITE_TEST_TOOLS=1` (TEST_TOOLS true) |
| Demo-tame button and `/demo-tame` call | **absent** (compiled out) | present |
| Sample-data battle route (`?scene=battle`) | **absent** | present |
| Rejected M1 / unapproved Batch 1 Beast art | stripped from the output | stripped from the output (same Vite plugin); grey placeholders only |
| Release gate (`npm run gate`, `tools/package_release.ts`, CI) | must pass; looks only at `dist/` | **fails by design** (it contains test tools); never packaged, never released |
| Server `NODE_ENV` / `HIRAYA_ENV` | `production` / unset or `production` | `demo` / `demo` (isolated throwaway database, dropped when the stack stops) |
| `DEMO_TAMING` (server) | refused: the server will not start with it when `NODE_ENV=production` | `1` (server controls it; no purchase, ledger entry or reward) |
| `GUEST_REGISTRATION` (server, S-2) | off; `=1` refused in production and in any environment other than local/demo/test | `1` (guest entry via `?guest=1`; throwaway `guest.hiraya.test` accounts, rate-limited) |
| RNG state in battle views (S-1) | blanked (server change, both configs) | blanked |
| Refresh token | `localStorage` (S-3 deferred until before any public release) | same |
| Payments / withdrawals / referrals | off (feature flags the Director controls) | off; sandbox provider exists only in the throwaway test stack |
| Served by | `tools/serve.ts` or nginx (`deploy/nginx.conf`) behind HTTPS | `npm run playtest` (serve.ts with the production CSP, plain HTTP on localhost; put HTTPS in front for other devices) |
| Data | real | throwaway; deleted on stop |

Backend dependency: the client pin is `backend.lock`. S-1 and S-2 live on branch `eng/security-s1-s2` of the backend repository (commit `7ddeb16`), **not merged into the backend's main**; the pin points at that commit until DES has reviewed it and the Director approves the backend merge.

## Canonical stack launcher
**`tools/stack.ts` is the canonical launcher** (`node tools/stack.ts`; library `startStack()`; used by `npm run playtest` and all new tests). `scripts/stack.mjs` (DES) is the older duplicate; DES's browser journey, CSP check and `tests/integration/harness.ts` still import it, so it stays until DES migrates them. Both set the same switches (`DEMO_TAMING`, `GUEST_REGISTRATION`). `npm run stack` currently runs the old one; do not use it for new work.
