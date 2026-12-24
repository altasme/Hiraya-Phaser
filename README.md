# Hiraya Wildlands: Phaser client

Phaser 3.90 + TypeScript + Vite. **One application** (DES gameplay + ART visuals + ENG build/CI/deploy). Presentation only: every rule outcome comes from the server in the Godot repo (`server/packages/core`, pinned in `backend.lock`).

```bash
npm ci
node tools/fetch_backend.ts            # pinned server -> .backend (needs BACKEND_URL / BACKEND_TOKEN or a local clone, see docs/TESTING.md)
npm run stack                          # throwaway Postgres DB + API + realtime on free ports
npm run dev                            # http://localhost:5173 (proxies /api and /ws)
npm run check                          # typecheck + unit tests + production build
npm run test:integration               # real server stack, no mocks (needs Postgres: TEST_DATABASE_URL)
npm run e2e                            # production build in Chromium against the real stack (36 steps)
npm run serve                          # production-style static server (CSP, caching, /api and /ws proxy)
```

Read first: `docs/INTEGRATION_ART_DES.md` (who owns what, shared interfaces), `docs/ARCHITECTURE.md`, `docs/TESTING.md`, `docs/KNOWN_LIMITATIONS.md`, `docs/DECISIONS.md`.
Department docs: `MIGRATION.md` (DES), `docs/art/` (ART). QA flags and ART tools (`tools/shot.mjs`, `record.mjs`, `perf.mjs`, `live*.mjs`) are described in `docs/art/MIGRATION_REPORT.md`.
