# Three server-side security changes: proposal for Director approval (NOT implemented)
Repo for the changes: the server in `altasme/Hiraya-Wildlands` (pinned by `backend.lock`). Nothing below is implemented, and nothing in either repository has been changed for it. Each change would be made on its own branch of the server repo, reviewed by DES, and pinned by a new `backend.lock` commit only after approval. Scope check: no gameplay values, ledgers, economy or append-only triggers are touched.

## S-1. RNG state in battle views (severity High as an integrity risk; exploit not demonstrated)
- Today: `BattleService.view()` (`server/packages/battle/src/service.ts`) returns the whole `BattleState`, including the named RNG streams; only the setup view blanks `rng`. A client that sees the streams could predict later draws (card order, AI choices, crits).
- Proposed behaviour: every view and WebSocket battle payload sent to a client carries `rng: {}` (as the setup view already does). Server-side state in the database keeps the real streams.
- Impact: client does not read `rng` (DES adapter and ENG tests use only visible fields; to be confirmed by grep and the suite). No rule or data change; replay/determinism tests unaffected because they use the server state. Effort: small (one function + one test).
- Acceptance: integration test walks a whole battle over REST and WS and fails if any payload contains an `rng` key at any depth; existing 42 integration tests and the core determinism tests stay green.
- Risk: low. Rollback: revert one commit.

## S-2. Guest entry (severity Medium)
- Today: client defaults `guest !== "0"`; the server accepts `guest: true` registration unconditionally (throwaway `guest.hiraya.test` accounts; rate limits 20/h per address, 200/h global).
- Proposed behaviour: server environment switch `ALLOW_GUEST_REGISTRATION`, default OFF when `NODE_ENV=production`, ON in dev/test so every existing test and the playtest build keep working. Client: guest button shown only when the server reports it enabled (`/api/config`-style flag) or when the build is a test build; otherwise the normal register/login screen.
- Impact: external VS-1 playtesters need either accounts or the switch ON for the playtest server; this is a deliberate choice (see decision below). Test stacks unchanged.
- Decision needed: for the external playtest, guests ON (lowest friction, throwaway accounts, rate-limited) or OFF (normal registration only)?
- Acceptance: production-mode server test rejects `guest:true` by default and accepts it when the switch is set; browser test shows the guest button only when enabled.
- Risk: low to medium (a misconfigured switch blocks guest entry, not data).

## S-3. Refresh token in `localStorage` (severity High if any XSS exists)
- Today: the 30-day refresh token is stored in `localStorage` by `src/services.ts`; any script injected into the page can read it. Mitigation already present: strict CSP when served through `tools/serve.ts`/nginx, no `unsafe-eval`, no inline script.
- Proposed behaviour: the server sets the refresh token as an `HttpOnly; Secure; SameSite=Strict; Path=/api/auth` cookie on login/register/refresh and clears it on logout; `/api/auth/refresh` reads the cookie, requires a custom header (`X-Requested-With`) and an allowed `Origin`, and returns only a new access token (kept in memory by the client). Rotation and replay revocation stay as today.
- Impact: the largest of the three. Changes the auth API contract (refresh without a body token), client `services.ts` + `api.ts`, the realtime auth message (still access token), and the integration tests that rotate tokens by body. Requires HTTPS in production (Secure cookie) and, on LAN playtests over plain HTTP, a dev exception. A page reload has to refresh on boot to get a new access token.
- Effort: medium; touches the server repo, `src/net/api.ts` (ENG), `src/services.ts` (DES).
- Acceptance: browser test shows nothing token-like in `localStorage`/`sessionStorage`; refresh works after reload; a cross-origin refresh request is rejected; replay of an old refresh still revokes the family; all existing security_scope tests adapted and green.
- Risk: medium (auth regression is playtest-blocking). Option to defer: keep localStorage for the closed VS-1 playtest behind the CSP, and do S-3 before any public release. ENG recommendation: S-1 and S-2 now, S-3 after VS-1 playtest start unless the playtest is public.

## What ENG asks the Director to decide
1. Approve S-1 now (yes/no).
2. Approve S-2 and choose guests ON or OFF for the external playtest server.
3. Approve S-3 now, or defer until before any public release.
Nothing is implemented until each is answered.
