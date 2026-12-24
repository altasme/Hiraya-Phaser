# Hiraya Wildlands – Phaser client

Browser client (desktop + mobile browsers) for **Hiraya Wildlands**, migrated from the Godot client. Phaser 4 + TypeScript + Vite. It talks to the **existing** Hiraya Wildlands server (REST API + realtime WebSocket + PostgreSQL); no game rule lives here.

* **Rules, data and art are not copied.** `backend.lock` pins the exact Hiraya Wildlands commit; `tools/fetch_backend.ts` checks it out (sparse) into the gitignored `.backend/`; `tools/sync_assets.ts` copies the art/data the browser needs into the gitignored `public/`. One source of truth, no duplicate authority.
* **Server-authoritative.** The client sends commands and renders what the server answers: movement is one request at a time and never predicted; battles render the server's snapshot; capture/rewards/formation/recovery are server results.
* **Payments, referral payouts, withdrawals, harvest and any blockchain feature are not implemented in the client** and stay behind the server's feature flags (all off).

## Quick start
```bash
npm ci
BACKEND_REF=main node tools/fetch_backend.ts            # needs read access to altasme/Hiraya-Wildlands (BACKEND_TOKEN for a private repo)
(cd .backend && npm ci)
node tools/sync_assets.ts
npm run check                                           # typecheck + unit tests + production build
TEST_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/postgres npm run test:integration
TEST_DATABASE_URL=... npm run test:e2e                  # real backend + production build + Chromium
npm run stack                                           # throwaway real backend (prints API/WS URLs)
npm run dev                                             # Vite dev server (set ?api=...&ws=... to point at a stack)
```
Documents: [ARCHITECTURE](docs/ARCHITECTURE.md) · [DEPLOYMENT](docs/DEPLOYMENT.md) · [TESTING](docs/TESTING.md) · [SECURITY](docs/SECURITY.md) · [MULTIPLAYER_AUDIT](docs/MULTIPLAYER_AUDIT.md) · [PERFORMANCE](docs/PERFORMANCE.md) · [BROWSER_COMPATIBILITY](docs/BROWSER_COMPATIBILITY.md) · [INTEGRATION (ART/DES)](docs/INTEGRATION_ART_DES.md) · [KNOWN_LIMITATIONS](docs/KNOWN_LIMITATIONS.md) · [DECISIONS](docs/DECISIONS.md) · [Coverage matrix](docs/COVERAGE.md)
