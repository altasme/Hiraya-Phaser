# VS-1 closed playtest: setup
Repository: https://github.com/altasme/Hiraya-Phaser . **Status: technical setup only. VS-1 is NOT accepted; no human playtest and no device test has happened.** Linux only was exercised (Node 26, PostgreSQL 16). Windows and Android were not. What differs from production: `docs/CONFIGURATIONS.md`.

## 1. Requirements
Node >= 26 (tools run `.ts` directly), PostgreSQL 16 with a superuser, `psql`, git, a read-only token for `altasme/Hiraya-Wildlands` if that repository is private. No paid service.

## 2. Build (once per commit)
```bash
git clone https://github.com/altasme/Hiraya-Phaser.git && cd Hiraya-Phaser
git checkout <commit the Director names>
npm ci
BACKEND_TOKEN=<token> node tools/fetch_backend.ts      # checks out the commit pinned in backend.lock into .backend/ (a real directory, not a symlink)
npm --prefix .backend ci
npm run build:playtest                                  # labelled VS-1 TEST BUILD in dist-playtest/ (demo taming UI on); production `npm run build` is separate
```

## 3. Run (one terminal)
```bash
export TEST_DATABASE_URL=postgres://postgres:<password>@127.0.0.1:5432/postgres WILDLANDS_DIR=$PWD/.backend
npm run playtest        # throwaway database + API + realtime + the test build on http://127.0.0.1:8080/  (PORT=... to change); Ctrl+C stops everything and drops the database
```
Open `http://127.0.0.1:8080/` for the login/register screen, or `http://127.0.0.1:8080/?guest=1` for a throwaway guest account. The page shows "VS-1 TEST BUILD" in the corner. To let another device on the same network play, put HTTPS in front of port 8080 (free certificate or tunnel); plain HTTP works only on localhost for secure-context features.

## 4. What testers get
Login/register and guest entry; the full VS-1 journey as implemented by DES (see DES's VS-1 inventory for what is implemented, unverified or missing); **demo taming** (server `DEMO_TAMING=1`, test environment only: no purchase, no ledger entry, no reward); grey placeholder Beasts (no M1 or Batch 1 art in the build); no payments, no withdrawals. Data is throwaway.

## 5. Known limits to tell testers
Chromium-only evidence (Firefox/Safari untested); no device result (Redmi 14C pending); performance unmeasured; refresh token stored in the browser (S-3 deferred); progress is lost when `npm run playtest` stops; this is not a production deployment.

## 6. Start/stop with preserved logs (ENG, human playtest)
```bash
export TEST_DATABASE_URL=postgres://postgres:<password>@127.0.0.1:5432/postgres   # WILDLANDS_DIR defaults to ./.backend, PORT to 8080
sh tools/playtest_start.sh   # background launcher; prints client commit, backend pin, build tree hash, URL, log folder; waits until ready
sh tools/playtest_stop.sh    # SIGTERM (drops the throwaway database); logs stay in playtest-logs/<UTC start time>/ (launcher.log, api.log, realtime.log, identifiers.txt)
```
The server listens on 127.0.0.1 only: a tester must run it on their own machine (or the machine they sit at). Never expose this configuration to the internet: guest registration and demo taming are ON.
