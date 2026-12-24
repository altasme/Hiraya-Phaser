# Security and release issues: severity, owner, required fix (ENG, for Director approval)

| # | Issue | Severity | Responsible | Required fix (summary) | Release gate / acceptance |
|---|---|---|---|---|---|
| 1 | Refresh token (30-day) in `localStorage` | High | Server (accounts/api) + DES (`services.ts`) + ENG (`api.ts`) | HttpOnly Secure SameSite=Strict cookie, access token in memory, CSRF check on refresh/logout | browser test: no token in web storage; cross-site refresh rejected |
| 2 | No CSP in the app itself; `connect-src ws: wss:` too broad | Medium (High with 1) | ENG (+ deploy owner) | CSP on every production response + meta fallback; narrow `connect-src` to `'self'` once Safari behaviour is verified | `e2e/csp_check.mjs` (exists, covers entry+world only); header check on deploy |
| 3 | Guest entry on by default, server accepts guest registration unconditionally | Medium | Server (accounts) + DES (client default) | server switch default OFF in production; client default off in production build | server test in production mode |
| 4 | Demo-tame button and call in the production UI | Low (server refuses in production) but a trust/misconfiguration risk | DES (UI), server already fail-closed | remove from production build; show only if server reports the capability | **release gate** (`tools/release_gate.ts`): fails on `/demo-tame` or "Demo tame" in dist |
| 5 | S-1 RNG streams in battle views | High (economy integrity; exploit not demonstrated) | Server (battle service), Director approval needed for server repo | blank `rng` in `view()`, `battle_state` and ended payloads | integration test: no `rng` key anywhere in REST/WS battle payloads |
| 6 | Sample-battle route (`?scene=battle`) and sample data in production bundle; rejected/unapproved Beast art in `dist` | Low (no server impact) / Director-level for art | DES (route), ART (art stripping: `keep-rejected-art-out`, cbdfcd6), ENG (gate) | gate the route behind `import.meta.env.DEV`; merge ART placeholder branch | **release gate** fails on route, sample data, `assets/beasts*` |

The release gate is wired into `npm run gate`, `tools/package_release.ts` (refuses to package) and CI. It FAILS on the current carry-over branch (6 violations: both Beast folders, sample route, sample data, demo-tame call and label). With ART's `cbdfcd6` merged it still fails on the 4 DES-owned violations (verified on a scratch merge). It turns green only when DES removes the sample route and demo-tame from production.

**Status of all six items: OPEN. Nothing below is implemented or resolved.** Passing tests do not prove these fixed. Items 1, 3 and 5 need changes in the server repo (Godot repo, currently untouched by order); items 2 and 4 are client/deploy changes. Facts below were read from the code at `21a3b26`/`7cd24bc` and the pinned backend `98c8b8d`.

| # | Issue | Real exposure (verified in code) | Severity (ENG assessment) |
|---|---|---|---|
| 1 | Refresh token in `localStorage` | `services.ts` saves it under `REFRESH_KEY`. Server refresh TTL is **30 days**, access TTL 15 min (`accounts/src/tokens.ts`). Any script that runs in the origin (XSS, a compromised dependency) can read a 30-day credential. Rotation + replay-revocation limit but do not remove the harm | High |
| 2 | No CSP in the app itself | `index.html` has none. CSP + security headers exist only in `tools/serve.ts` / `deploy/nginx.conf`, so a deployment that serves `dist/` any other way (and `vite preview`, used by the journey test) has none | Medium (High combined with 1) |
| 3 | Guest entry on by default | Client: `guest !== "0"`. **Server accepts `guest:true` registration unconditionally** (`accounts/src/service.ts`, `api/src/app.ts:77`; only rate limits: 20/h per address, 200/h global). Disabling it in the client alone does NOT close it | Medium (account/abuse surface, database growth) |
| 4 | "Demo tame" in the production UI | Server is fail-closed (`collection/src/demo_taming.ts`: refused with `NODE_ENV=production` or a non-listed environment name). Client shows the button regardless and ships the call (`UIScene.ts`, `api.demoTame`) | Low if the server is configured correctly, but a UI/trust and misconfiguration risk |
| 5 | S-1 RNG state in battle views | `BattleService.view()` (`battle/src/service.ts:309`) returns the whole `BattleState` including `rng` (every stream: damage, capture, AI). The setup view blanks it, the active view does not. A client that reads the stream state can predict capture rolls and damage variance and time capture throws. Exploit NOT demonstrated by ENG | High for economy integrity (captures) |

| 6 | Sample-battle route in the production bundle | `?scene=battle&demo=1` starts the Battle scene with sample data (`BootScene.ts`); present in `dist` (grep). No server impact | Low (production-readiness) |

## Remediation, owners, acceptance
### 1. Refresh token (server + client)
- Server: issue the refresh token as an `HttpOnly; Secure; SameSite=Strict; Path=/api/auth` cookie; `/auth/refresh` and `/auth/logout` read the cookie; reject refresh/logout without a same-origin `Origin` header or a custom header (CSRF defence); response body no longer returns the refresh token to browsers. Keep body tokens for non-browser clients behind an explicit flag if needed.
- Client (`services.ts`, DES-owned; `api.ts`, ENG-owned): keep the access token in memory only; `restore()` calls refresh with no stored value; remove `REFRESH_KEY`.
- Interim (client only, does not fix it): none that is honest. Shorter refresh TTL and an idle-revoke would reduce the window (server).
- Acceptance: browser test asserts `localStorage`/`sessionStorage` hold no token and `document.cookie` cannot see it; refresh without cookie fails; cross-site POST to `/auth/refresh` is rejected; replay still revokes the family; reload keeps the session.

### 2. CSP
- Deploy: production is served ONLY through `tools/serve.ts` or `deploy/nginx.conf` (both send the CSP). Add a release check that fetches the served `index.html` and fails if `Content-Security-Policy` is absent.
- App: add the same policy as a `<meta http-equiv>` fallback in the production `index.html` (without `frame-ancestors`, which meta ignores).
- Verify the policy against the integrated app: run the browser journey through `tools/serve.ts` (not `vite preview`) and fail on any CSP violation or console error. Today's policy keeps `style-src 'unsafe-inline'` (Phaser/DOM styles); removing it needs a nonce/hash plan and is a separate task. `e2e/csp_check.mjs` (added, also in CI) serves the production build through `tools/serve.ts` and passes for guest entry + world load (0 CSP violations, 0 console errors) on the integrated app; it does NOT cover battle/panels, and it does not put a CSP into `index.html` itself, so item 2 stays open.
- Acceptance: header present on `/`, `/app/*.js`; zero CSP violations in the 41-step journey.

### 3. Guest entry (server + client)
- Server: new env switch (e.g. `GUEST_ENTRY=1`), default OFF when `NODE_ENV=production`; when off, `guest:true` -> `403 guest_disabled`; schedule `server/db/prune_guests.ts`.
- Client: default `guest` off in production builds (`import.meta.env.PROD`), on only for dev/test or an explicit build flag; if the server says `guest_disabled`, show the login screen.
- Acceptance: production-mode stack rejects guest registration (server test); the production build shows no guest path; the journey keeps using the test/demo stack where it is on.

### 4. Demo tame
- Client: remove the button from production builds (`import.meta.env.DEV` or a build flag) and show it only if the server reports the capability; keep the server fail-closed rule.
- Acceptance: production-mode stack: button absent in UI, `POST /beasts/:id/demo-tame` refused (server config test exists; add a browser assertion).

### 5. S-1 (server repo)
- Server: `view()` returns `state` with `rng` blanked (the setup view already does); same for any ended/`BattleEnded` payload and realtime `battle_state`/`battle_events` messages; keep full state only in the database.
- Client: no code reads `rng` (grep clean), so no client change.
- Acceptance: integration test asserting no `rng` key (at any depth) in REST/WS battle payloads; the server's replay/determinism tests still pass.

## Order and approvals needed
1. Director decision on whether the server repo may be changed for items 1, 3, 5 (it is currently untouched by order). 2. ENG implements 2 and the client halves of 1, 3, 4 in a branch for DES review; server halves as a patch proposal for the server owner. 3. Each item is closed only by its acceptance test plus a manual security review, not by the general suite.

### 6. Sample-battle route (client, DES-owned)
Gate the route and `src/battle/demo.ts` behind `import.meta.env.DEV` so the production bundle contains neither. Acceptance: a release check greps `dist/app/*.js` for the sample view and the route and fails if found (ENG adds this gate once the fix is on the agreed path).
