# Security review (Phaser client + its use of the existing backend)

Scope: this repository, the production build, the reference server, and the client/server trust boundary as exercised against the pinned backend. Method: code review, automated tests (`tests/integration/security_scope.test.ts`, `tests/serve.test.ts`), `npm audit`, header/CSP checks in a real browser.

## Findings
| ID | Severity | Finding | Status |
|---|---|---|---|
| **S-1** | **Medium** (server; Godot repo owns the fix) | The realtime service sends the **full battle `state` including `rng`** (the state of the `combat`, `capture`, `encounter`, `ai`, `loot` streams) in every `battle_state`/`battle_events` view (`server/packages/battle/src/service.ts` `view()`; observed on the wire). A modified client can predict capture rolls, damage variance and AI choices and time actions accordingly. It cannot forge results (the server re-computes everything), so server-authority holds, but it is an information leak and unacceptable for PvP/ranking. The Phaser client ignores `rng`. | **OPEN – needs a one-line server change** (strip `rng` from the view; keep it in the DB). Not changed here: the Godot repository is out of scope of this order. |
| S-2 | Low | Refresh token is stored in `localStorage` (survives reload). XSS would expose it. Mitigations: strict CSP (`script-src 'self'`, no inline/eval, verified in a real browser), no third-party scripts, single runtime dependency (Phaser), tokens never logged, refresh rotation + reuse detection on the server (tested). Alternative (httpOnly cookie) needs a server change. | Accepted, documented |
| S-3 | Info | Guest entry (`?guest=1` / `HIRAYA_CONFIG.guest`) creates throwaway accounts through the public endpoints with `*@guest.hiraya.test` emails. It is **off by default**; enable it only on playtest builds. | By design (D-ENG-064 in the Godot repo) |
| S-4 | Info | `?debug=1` exposes `window.__hiraya`/`__game` (test hooks). Harmless to the server (everything is re-validated) but should not be advertised; the production page config never sets it. | Accepted |
| S-5 | Info | Demo taming (`/beasts/:id/demo-tame`) is a server switch (`DEMO_TAMING=1` with `HIRAYA_ENV` local/demo/test; the server refuses to start with it in production). The client only shows the button when `GET /beasts` says `demoTaming:true`. | By design |

## Verified controls
* **Server authority** (tests): teleports (15 tiles) refused; 12-step burst → ≤5 accepted; another account cannot open/confirm/cancel/command your battle (`not_found`); command with an enemy uid → `not_your_turn`; wrong seq → `stale_command`; invented target never acted on.
* **Sessions**: forged/missing access token → 401 on every protected route; refresh rotation: reuse of an old refresh token → 401 and the whole session family is revoked (the client therefore refreshes single-flight); unauthenticated socket closed (4003); second connection replaces the first (4001, final, no reconnect loop).
* **Transport**: same-origin `/api` and `/ws`, so one TLS certificate and no CORS; the reference server sets CSP, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, COOP same-origin, a restrictive Permissions-Policy; path traversal refused; only GET/HEAD on static files.
* **Dependencies**: `npm audit` → 0 vulnerabilities; runtime dependency: `phaser` only.
* **Secrets**: none in the repository. `BACKEND_TOKEN` (CI only) is read from the environment, written into the clone URL for the fetch only, and removed afterwards.
* **Money/payments**: not implemented in the client; server flags remain off. No blockchain code.

## Not covered / recommended before a public launch
Rate limiting and abuse protection for `/auth/*` at the edge (not verified in the server here; a proxy-level limit is cheap), TLS and HSTS at the edge, CSP report endpoint, a penetration test, and a decision on S-2.
