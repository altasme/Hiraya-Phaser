# VS-1 external playtest on Cloudflare (ENG)

Status: **edge deployed, game server NOT yet connected, deployed environment NOT yet tested.** No test result in this file may be read as "the deployed game works" until section 7 says so.

## 1. Architecture (no VPS, no paid service, backend not rewritten)
```
Browser --HTTPS--> Cloudflare Worker "hiraya-vs1-playtest" (workers.dev URL, free certificate)
                     |- page, JS, art, data  <- R2 bucket (versioned build folders, pointer object "current")
                     |- /api/*  and  /ws      -> Durable Object "Relay" --one outbound WebSocket--> relay agent
                                                                                          |
                          game server machine (this ENG container): tools/serve.ts (127.0.0.1:8080) -> API :3000, realtime :3001, PostgreSQL
```
- Frontend and API share ONE origin (no CORS, one certificate); the CSP is the one the production gate expects (`connect-src 'self' ws: wss:`).
- The game server needs no inbound port: the agent (`deploy/cloudflare/agent.mjs`, the hardened agent of the Godot-era staging relay, only forwards `/api` and `/ws`) opens the connection. Cloudflare Tunnel (`cloudflared`) was considered and works too but needs a named hostname on a zone; the relay needs none and was already approved by the Director for staging on 2026-12-22 (D-ENG-064).
- Rejected: Workers rewrite of the Node backend (not allowed), Cloudflare Containers (not available without a paid Workers plan [VERIFY current plan rules]), D1 (no migration without approval), Pages (needs the same proxying; its direct upload and Workers Static Assets upload both use a one-off JWT that the credential proxy overwrites, so R2 is used for files).
- Database: PostgreSQL 16 on the game server machine, database `hiraya_vs1`, **persistent while that machine lives**; backups go to R2 (section 5). A container that is reclaimed loses the local disk: restore from the newest backup (RPO = backup interval).

## 2. Cloudflare resources created (all new, names `hiraya-vs1-*`; nothing existing was modified)
| Resource | Name | Purpose |
|---|---|---|
| Worker + SQLite Durable Object `Relay` | `hiraya-vs1-playtest` | edge, relay |
| R2 bucket | `hiraya-vs1-assets` | build folders `b<10 hex>/`, `current` pointer, `backups/` |
| Worker secret | `RELAY_KEY` | authenticates the agent (never in the repo; the Worker refuses the agent connection when it is unset) |
| workers.dev URL | `https://hiraya-vs1-playtest.<account subdomain>.workers.dev` | tester URL (Preview URLs disabled) |
Cost: Workers Free + R2 Free allowances (Workers 100,000 requests/day; each relayed API call and each WebSocket connect counts, static files come from R2 through the Worker and count too; R2 10 GB, 1M writes/month) [VERIFY current limits before a larger test]. Estimated monthly cost for a closed playtest: 0. Durable Object duration while sockets are open is the number to watch.

## 3. API token permissions (least privilege)
The session's token is stored as a network secret for `api.cloudflare.com` and is never visible to the code. Needed: Account > Workers Scripts: Edit; Workers R2 Storage: Edit; Account Settings: Read. Not needed: Pages, DNS, Zone, Tunnel, D1, Containers. ENG observed the session token is broader than that (it can also list Pages, zones, tunnels, D1, containers); the Director may want a dedicated token with only the three permissions above, saved separately for staging.

## 4. Deploy and rollback
```bash
npm ci && npm run backend:fetch && npm --prefix .backend ci
npm run build && sh deploy/cloudflare/build_assets.sh        # runs the release gate first; copies dist without .br/.gz into dist-cf/
export CLOUDFLARE_ACCOUNT_ID=<account id>                     # not committed; the API token comes from the proxy or CLOUDFLARE_API_TOKEN
(cd deploy/cloudflare && npx wrangler@4 deploy)               # Worker + Durable Object (first time: create the bucket `wrangler r2 bucket create hiraya-vs1-assets` and `wrangler secret put RELAY_KEY`)
sh deploy/cloudflare/publish.sh                               # uploads b<hash>/ then switches `current` LAST
```
Server side (any machine that can reach Postgres): `DATABASE_URL=... ACCESS_TOKEN_SECRET=... TRUST_FORWARDED=1 npm run staging`, then `RELAY_URL=wss://<worker host>/__relay/connect RELAY_KEY=... NODE_USE_ENV_PROXY=1 node deploy/cloudflare/agent.mjs` (the last variable only where outbound traffic must pass a proxy).
**Rollback (client):** `sh deploy/cloudflare/publish.sh --switch <older build id>` (seconds; old builds stay in R2). **Rollback (server):** check out the previous client commit/pin and restart `npm run staging`; database: restore a dump (section 5). **Stop everything:** stop the agent (the Worker then answers 503 `staging_offline`; the page still loads).
Caching: `index.html` and every non-hashed file revalidate (`no-cache` + ETag); only `/app/<name>-<hash>.js|css` is immutable. A new build is therefore never hidden behind a cached old one.

## 5. Database backup and recovery
`sh deploy/cloudflare/backup.sh dump` (custom-format pg_dump, compressed, local copy plus R2 `backups/<UTC timestamp>.dump`); schedule it every 15 minutes while testers are active (`while true; do sh deploy/cloudflare/backup.sh dump; sleep 900; done`). Recovery: create an empty database, `sh deploy/cloudflare/backup.sh fetch <name>` then `RESTORE_URL=<empty db url> sh deploy/cloudflare/backup.sh restore <file>`, point `DATABASE_URL` at it, start `npm run staging` (migrations are idempotent). The role `hiraya_app` (created by migration 0004) must exist in the cluster before a restore into a brand-new cluster.
Verified here (ENG): dump of a staging database and restore into an empty database on a fresh name: 1 account and all 22 migrations present. NOT verified: the R2 upload and download legs of the script, a restore on a different machine, the 15-minute loop.

## 6. Release configuration of the playtest
Production client build only (release gate passes on `dist`; demo-tame, sample battle route and test label are absent), guest registration OFF (`GUEST_REGISTRATION=0`, 403), demo taming OFF, backend pin `backend.lock` (6ad1fc1 on the ENG branch `eng/pin-s1-s2-sand`: S-1, S-2, SE beach), payments/withdrawals/referral/blockchain off (no client UI, backend flags default off), HTTPS everywhere (workers.dev certificate), no admin endpoint exposed (the Worker forwards only `/api/*` and `/ws`; the agent refuses anything else).

## 7. Deployed-environment test results
Edge checks done (ENG): the Worker answered; every request to `/` before a build was published returned 503 "no build published" (expected); after `publish.sh` build `bed5c33d390` is live. **Not yet done:** certificate check, asset loading from the live URL, relay agent connection, registration/login, guest rejection, starter grant, battle and settlement, capture and persistence, reconnect, restart persistence, the browser journey against the live URL, concurrency and resource checks. See the latest ENG report for what has been run since.
