# DES written review of ENG's carry-over (`eng/carryover-on-des-main`)

Reviewed: `7da1b96` as named by the Director; the branch head is `23fdc5d` (adds only: a 60 s health wait in `tools/stack.ts`, two docs edits). Base: canonical `main` 7cd24bc. Reviewer: DES. Date 2026-12-24.
Proof levels: **document** (read) / **automated** (run by DES) / **Phaser client** (browser) / **human** (not done).

## Verdict
ACCEPT WITH CONDITIONS, merged only into the DES integration branch `des/integration-on-main`, never into `main`. Conditions are the open findings below.

## What I read and ran (independently, pinned backend 98c8b8d = Wildlands `main`, fetched with `tools/fetch_backend.ts`)
| Item | Level | Result |
|---|---|---|
| `src/net/api.ts` single-flight refresh (9 lines) | document + automated (`net.test.ts`, backend test "refreshes an expired session transparently") | correct; the refresh is shared by concurrent 401s, the retry uses the new token |
| `tests/integration/backend.test.ts` (4) | automated | pass. Drives the real server through the Phaser client's own `ApiClient`/`RealtimeClient` over a real WebSocket, including a cut socket and a teleport |
| `tests/integration/security_scope.test.ts` (6) | automated | pass. Forged tokens, refresh rotation + family revocation, WS auth-first, teleport/burst/foreign battle/foreign unit/stale seq, tenant isolation, close 4001. Real assertions, not mocks |
| `tests/integration/world_content.test.ts` (4) | automated | pass. Both non-forest habitats, all four NPCs, both discovery points |
| `tools/stack.ts`, `tools/fetch_backend.ts`, `backend.lock` | document + automated | pinned commit fetched and used; DES `main` of Wildlands is the same commit, so rules and data are the approved ones |
| `tools/serve.ts` (CSP, caching, proxies) | document + automated (`serve.test.ts`, `e2e/csp_check.mjs`) | CSP check passes in a real browser; **one defect found, see F-1** |
| `tools/compress.ts` (brotli q11 + gzip, skips <512 B) | automated (build: 62 files 1.60 MB -> 0.35 MB) | correct, deterministic |
| `tools/package_release.ts`, `deploy/nginx.conf`, `.github/workflows/ci.yml` | document (+ release run) | release tarball builds; CI has run on GitHub (runs 5-8 per ENG's report, I cannot see them). **Gate F-3 was missing** |
| Server authority (combat, movement, capture, taming, progression, settlement) | automated | the client sends commands only; DES adapter-vs-server checks run after every command/settlement in `tests/integration/presentation.test.ts`; ENG's tests show the server refusing teleports, bursts, foreign battles, stale seq |

## Findings
- **F-1 (security, FIXED in the integration branch):** `tools/serve.ts` called `decodeURIComponent` outside any try/catch. `GET /%E0%A4%A` threw an uncaught `URIError` and **killed the whole process** (one unauthenticated request = denial of service of the reference server). Fix: 400 response; test `serve.test.ts` "malformed %-escape" fails without the fix and passes with it. ENG owns the file: please accept or redo the fix.
- **F-2 (report accuracy):** ENG's report did not list that its production bundle still contained the sample-battle route/data (`?scene=battle`) and the **Demo tame** button. Both are now removed from production (see below). The server also refuses demo-tame when `NODE_ENV=production`; the client no longer shows it.
- **F-3 (release gate, FIXED):** ENG's own plan item "fail the release if `dist/assets/beasts*` exists" was not implemented. `tools/package_release.ts` now refuses to package if the rejected M1/Batch-1 folders, the demo-tame string or the sample strings are in `dist`. Verified both ways.
- **F-4 (open, ENG/Director):** guest entry is on by default; the refresh token is in `localStorage`; `index.html` has no CSP (only `serve.ts`/nginx send it); `style-src 'unsafe-inline'`; the server's battle view leaks RNG state (S-1, server repo). ENG's `SECURITY_REMEDIATION_PLAN.md` lists all five as open: accurate.
- **F-5 (claims check):** "70 unit / 42 integration / 41-41 journey" reproduced (70 unit before DES/ART additions). "Not VS-1 accepted" is the correct status. CI results cannot be verified by DES.

## Stalemate flake (DES-owned test), final analysis
ENG's cause is correct and more precise than my first note: the test sets the Beast to L30 with `hp = 9999`, but the max HP is 84; the wild Sparkeel's Shock Coil stuns, a stunned Beast cannot defend, and total damage reaches 84 one or two rounds before the 40-round cap, so the server correctly settles a **defeat**. DES also captured it (round 40, enemy beast_ph_05 L7, player hp 0/84, settlement `defeat`, stored HP 0, no client/server divergence). Not a server or client defect. The test now retries on fresh accounts (up to 8), accepts a non-draw only if the whole team is wiped AND the settlement says defeat AND adapter and server agree, fully asserts the first draw (cap at round 40, settlement draw, HP restored), and prints round/enemy/result/settlement on failure. **Design question for the Director** (not decided by DES): should a defend-only fight vs a stun-lock enemy be able to end in defeat before round 40? The rule as implemented says yes.

## Canopy-fade CI flake, final analysis
ENG's computation matches: fade used a per-frame factor (`0.25` per frame), so with ~5 frames in 900 ms alpha was 0.47 > 0.45. Fixed at the root: `src/world/fade.ts` fades per unit of TIME, `WorldScene` passes the frame delta; unit test `fade.test.ts` shows 60/30/15/5 fps all below 0.45 after 900 ms and agreeing within 0.05. The journey also polls (up to 6 s) instead of one fixed sleep. This also fixes the real behaviour (a slow phone no longer keeps the Tamer hidden longer).
