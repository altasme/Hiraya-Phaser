# Deployment

**No paid hosting, infrastructure or recurring service is selected or required by this repository** (director rule). Everything below runs on a machine you already have. The director decides where it runs.

## What gets deployed
1. **The existing backend** (unchanged): API (`server/apps/api`, port 3000), realtime (`server/apps/realtime`, port 3001), PostgreSQL 16 with the migrations in `server/db/`. Deployment of the backend is owned by the Hiraya Wildlands repository's documentation; this client only needs the two endpoints.
2. **The static client**: `dist/` from `npm run build` (index.html + hashed JS/CSS in `app/` + art in `assets/` + JSON in `data/`, with `.br`/`.gz` copies).
3. **A same-origin reverse proxy** mapping `/api/*` → API (prefix stripped) and `/ws` → realtime (WebSocket upgrade). `tools/serve.ts` is the tested reference; `deploy/nginx.conf` mirrors it (not executed in the build session).

## Build (reproducible)
```bash
npm ci
BACKEND_URL=https://github.com/altasme/Hiraya-Wildlands.git BACKEND_TOKEN=<read-only token if private> node tools/fetch_backend.ts   # checks out the commit in backend.lock
node scripts/sync_data.mjs         # only when the pinned backend changes: refreshes the tracked public/data (art in public/assets is tracked)
npm run build                  # tsc --noEmit, vite build, brotli/gzip copies
node tools/package_release.ts release   # deterministic tar.gz + SHA256SUMS + RELEASE.json
```
Two consecutive builds of the same commit produced the identical tarball hash (see TESTING.md).

## Run the reference server
```bash
PORT=8080 API_ORIGIN=http://127.0.0.1:3000 WS_ORIGIN=http://127.0.0.1:3001 node tools/serve.ts      # Node >= 26 (runs .ts directly)
```
Put TLS in front of it (Caddy/nginx with a free Let's Encrypt certificate, or a tunnel). Browsers then open `https://<host>/`.

## Page configuration
Default: same origin (`/api`, `/ws`). To point at other hosts before the bundle loads: `window.HIRAYA_CONFIG = { api: "https://api.example/", ws: "wss://rt.example/ws", guest: false }` (add a `<script src>` file before the bundle if you host the API elsewhere, and extend the CSP `connect-src`). Query overrides for testers: `?api=…&ws=…&guest=1&debug=1`.

## Release checklist
1. `backend.lock` points at the backend commit you are deploying; integration tests green against it.
2. `npm run check` + integration + E2E green; `RELEASE.json` archived with the tarball.
3. Backend flags: payments/harvest/referral payouts stay **off** until the director enables them (this client has no UI for them anyway).
4. `guest` is `false` on any public build; `debug` unset.
5. Cache: `index.html` and `data/` revalidate, `app/*` immutable. After a release only `index.html` and changed hashed files are re-downloaded.
6. Rollback: redeploy the previous tarball (hashes in `SHA256SUMS`); the server contract is pinned, so a client rollback never needs a data migration.

## CI/CD
`.github/workflows/ci.yml` (typecheck, unit, build, audit, integration, E2E, release artifact). **It has not been executed on GitHub yet**; it needs one secret, `BACKEND_TOKEN` (read-only access to the Hiraya Wildlands repository). There is deliberately no auto-deploy job: deployment target = director decision.

## Diagnostics
`GET /healthz` (reference server); backend `/health` on both services; client log ring buffer `window.__hirayaLog()` (copy into bug reports); the "Reconnecting…" banner shows realtime state.
