# VS-1 playtest build: setup (verified from a clean clone of `des/integration-on-main` @ `63fcb0a`)
Repository: https://github.com/altasme/Hiraya-Phaser . Status: **technical setup only; VS-1 is not accepted, no human playtest has happened, no device test has happened.** Everything below ran from a fresh `git clone` in this ENG session (Linux, Node 26, PostgreSQL 16, local copy of the pinned backend). It was NOT run on Windows or Android.

## 1. Requirements
Node >= 26 (the tools run `.ts` directly), PostgreSQL 16 with a superuser, `psql`, git. A read-only token for `altasme/Hiraya-Wildlands` (the pinned backend, `backend.lock`) if that repository is private. No paid service.

## 2. Build
```bash
git clone https://github.com/altasme/Hiraya-Phaser.git && cd Hiraya-Phaser
git checkout 63fcb0aadd977114c86ab42034dd43e7bd579340   # candidate tip; replace with the commit the Director names
npm ci
BACKEND_URL=https://github.com/altasme/Hiraya-Wildlands.git BACKEND_TOKEN=<token> node tools/fetch_backend.ts   # checks out the commit in backend.lock into .backend/
npm --prefix .backend ci
npm run build && npm run gate      # production build, then the release gate (must print "release gate passed")
```
`.backend` must be a real directory, not a symlink (a symlink makes the server fail on register).

## 3. Run (two terminals; local, HTTP, one machine)
```bash
export TEST_DATABASE_URL=postgres://postgres:<password>@127.0.0.1:5432/postgres WILDLANDS_DIR=$PWD/.backend
node tools/stack.ts          # starts API + realtime on a THROWAWAY database; prints HIRAYA_API_URL and HIRAYA_WS_URL
# second terminal, using the two ports printed above (realtime port = API port + 1):
PORT=8080 API_ORIGIN=http://127.0.0.1:<apiPort> WS_ORIGIN=http://127.0.0.1:<wsPort> node tools/serve.ts
```
Open `http://127.0.0.1:8080/`. Verified: `/` returns 200, `/healthz` returns `{"ok":true}`, and a guest registration through `/api` works. The stack runs in demo mode (`HIRAYA_ENV=demo`) and its database is dropped when the stack stops; it is for test builds only, never for production. To let other people on the same network play, serve over HTTPS (a free certificate or tunnel in front of `serve.ts`); plain HTTP on a LAN works for a closed test but the future cookie-based session change (S-3, not approved) would need HTTPS.

## 4. What testers get and what they do not
- Login/register screen; guest entry is currently ON by default (decision S-2 pending). Guest accounts are throwaway.
- The production build contains NO sample-battle route and NO "Demo tame" button (the release gate enforces this). **Decision needed from the Director/DES:** VS-1 scope lists demo taming for the playtest. If testers must have it, ENG/DES have to produce a separately named playtest build (`VITE_TEST_TOOLS=1`, output kept out of `dist/`, not run through the gate, server demo taming enabled in the stack) and label it "test build". Until decided, no playtester can use demo taming.
- Beast art is the grey placeholder set; M1 and Batch 1 art are not in the build.

## 5. Automated checks that back this build (all exit 0 in a clean clone at 63fcb0a)
npm ci, backend fetch, backend ci, typecheck, production build, release gate, unit tests, `npm audit --omit=dev` (0 vulnerabilities), real-server integration suite, browser journey 50/50, CSP check, release packaging (tarball sha256 59d5d559887920dc59cc1654ad19981ba81830601a95b38c50b24d6678dafa05, 357 files). GitHub Actions run (all steps green): https://github.com/altasme/Hiraya-Phaser/actions/runs/51559602551

## 6. Known limits to tell testers
Chromium-only evidence (Firefox/Safari untested); no Redmi 14C or other device result; performance unmeasured; refresh token is stored in the browser (S-3 open); two stack launchers exist (`tools/stack.ts` and `scripts/stack.mjs`), use `tools/stack.ts`; `docs/DEPLOYMENT.md` still says CI has not run on GitHub (outdated, CI has run).
