# VS-1 web playtest: ENG release record, staging runbook, rollback (ENG)

Status: **PREPARED, NOT DEPLOYED.** No HTTPS staging URL exists yet because no hosting has been approved (section 5). Nothing here has been merged into `main`.

## 1. Build record (what ENG verified)
| Item | Value |
|---|---|
| Client repo | https://github.com/altasme/Hiraya-Phaser |
| Candidate branch | `des/integration-on-main` |
| Commit fully verified from a clean clone | `4a8aca5fb7f9b4d21373ee1d034d7f49c60a6d54` (GitHub CI run 51602577884: success) |
| Branch tip when this was written | `60f9329` (docs-only audit commit from DES, CI run 51619974468 was still in progress); ENG repeats the clean-clone run on the FINAL tip before hand-off |
| Backend repo / pin | https://github.com/altasme/Hiraya-Wildlands branch `eng/security-s1-s2`, commit `6ad1fc15bdcc897ebec4544ef2543541baff0563` (branch `eng/security-s1-s2-sand` = S-1, S-2 plus DES data commit 2e3a2de "SE beach joins hab_river_lake"; not merged into backend `main`; keep both backend branches while the pin points at them). Earlier pin 7ddeb16 = S-1/S-2 only |
| Clean-clone results on 4a8aca5 | npm ci, backend ci, no data drift, typecheck, build, unit 155/155, production audit clean, release gate pass, integration 44/44, browser journey 129/129, CSP 5/5, release package (tarballSha256 `eab87e3d66cc756c7fd92bebf75275174572504f4c72ff263502bce2af0ac345`), playtest-variant build: all exit 0 |
| Reproducibility | two consecutive builds of the same commit give identical file-tree hashes (checked on be56189: production `aea5c15c22514dcf`, playtest `4bbdf74eebee6701`) |
| Build timestamp | each `RELEASE.json` from `node tools/package_release.ts release` carries commit, tarball hash and manifest hash; archive it with the tarball |

## 2. Two different configurations: do not mix them
| | `npm run playtest` (internal) | `npm run staging` (external testers) |
|---|---|---|
| Client | `dist-playtest`, labelled "VS-1 TEST BUILD", test tools on | `dist` (production build, release gate passes) |
| Demo taming | ON (isolated test environment only) | OFF; `POST /demo-tame` answers 404; also absent from the bundle |
| Guest registration (S-2) | ON | OFF (`GET /auth/config` says false; guest register answers 403); testers use the normal sign-up screen |
| Database | throwaway, deleted on stop | persistent, you create it; migrations applied idempotently |
| Secrets | built-in test values | none built in; `ACCESS_TOKEN_SECRET` and `DATABASE_URL` required; a random webhook secret is generated per start |
| Payments, withdrawals, referral, blockchain | off | off (backend flags default off; no client UI) |
The director's new directive says demo-tame shortcuts must be excluded from the playtest release: external testers therefore use **`staging`**. The labelled build stays internal.

## 3. Staging runbook (one machine you already have; Node >= 26, PostgreSQL 16)
```bash
git clone https://github.com/altasme/Hiraya-Phaser.git && cd Hiraya-Phaser
git checkout <final candidate commit>
npm ci && npm run backend:fetch && npm --prefix .backend ci   # backend comes from backend.lock (7ddeb16)
npm run build && npm run gate                                  # production client; the gate must pass
createdb hiraya_staging                                        # persistent database, owner user of your choice
export DATABASE_URL=postgres://<owner>:<pw>@127.0.0.1:5432/hiraya_staging
export ACCESS_TOKEN_SECRET=$(head -c 48 /dev/urandom | base64 | tr -d '/+=\n' | head -c 48)   # keep it; changing it logs everyone out
npm run staging                                                # migrates, starts API, realtime and the web server on 127.0.0.1:8080
```
Then give testers HTTPS in front of `127.0.0.1:8080` (a free TLS tunnel such as a Cloudflare quick tunnel, or Caddy with Let's Encrypt on a machine with a public name). Env: `PORT` (web, 8080), `API_PORT` (3000), `WS_PORT` (3001), `TRUST_PROXY` (default 1: behind one proxy), `DIST`, `STAGING_ALLOW_REMOTE_DB=1` only for a remote database. Binding is 127.0.0.1 only. Nothing reads `.env` files; never commit secrets.
Back up with `pg_dump hiraya_staging` before each deployment.

**Verified here (ENG):** on a clean clone, `npm run staging` against a fresh persistent database: 22 migrations applied; `/auth/config` = `{"guestRegistration":false}`; guest register = 403; normal register = 200 with tokens; `/demo-tame` = 404; page title "Hiraya Wildlands"; in a real browser `?guest=1` falls back to the Sign in / Create an account screen; stop and start again: the same account logs in (persistence across restart); stop leaves no orphan API or realtime process. **Not verified:** a real HTTPS tunnel, many concurrent testers, a remote database, a complete tester journey on this exact launcher (the 129-step journey runs on the test-tools build against the throwaway stack).

## 4. Rollback
1. Client: stop `npm run staging`, `git checkout <previous commit>`, `npm ci && npm run build && npm run staging`. The client/server contract is pinned; a client rollback needs no data migration.
2. Backend: `backend.lock` names the commit; roll it back with the client commit. Migrations are forward-only: before any deployment that adds one, take `pg_dump` and restore it to roll back the data.
3. Emergency stop: stop the process (or the tunnel); the database is untouched.

## 5. Infrastructure proposal (no spending without Director approval)
| Option | Cost | Notes |
|---|---|---|
| A. Run `npm run staging` on a machine you already own + free HTTPS tunnel | 0 | URL only while the machine is on; fine for the first testers; tunnel URL may change |
| B. Small VPS (Node + Postgres + Caddy) | recurring monthly fee, ENG will quote before any step [VERIFY current provider prices] | stable URL, always on; needs approval |
| C. Free-tier managed hosts | free tiers change and often exclude always-on Node plus WebSockets [VERIFY] | not recommended without checking limits |
ENG recommendation: A for the first external testers, B only if the Director approves the recurring cost. ENG has provisioned nothing.

## 6. Asset and memory review (computed from `dist`, not measured on a device)
`dist` is 18.4 MB raw (about 0.3 MB brotli for text assets; images are already compressed). Largest GPU textures: Town ground 3840x2368 = 34.7 MiB RGBA (the largest single texture; fits the 4096 limit), forest battle background 1920x1080 = 7.9 MiB, Tamer Center base 1371x871 = 4.6 MiB, logo 1774x887 = 6.0 MiB. Rough GPU total for the world scene is about 50-60 MiB before mipmaps; acceptable for an 8 GB device but **must be measured on the Redmi 14C** (Gate 3).

## 7. Gate status (ENG's part)
| Gate | Status |
|---|---|
| 1 Automated validation | Passed on 4a8aca5 (section 1). Dev-only npm advisories (vitest/tinypool) remain; CI audits production dependencies |
| 2 Human desktop playtest | NOT DONE |
| 3 Android (Redmi 14C 8 GB) | NOT DONE. Only an emulation exists (`docs/VS1_ENG_FINALIZATION.md` on `eng/vs1-finalization`) |
| 4 Director acceptance | NOT DONE |
Missing from the requested package: HTTPS staging URL, full gameplay recording, evidence screenshots for the human journey (DES/ART capture), Firefox/Safari checks, load test, reconnect behaviour on a real mobile network.
Gameplay requirement status belongs to DES: `docs/VS1_ACCEPTANCE_AUDIT.md` on `des/integration-on-main` (ENG has not verified its claims).
