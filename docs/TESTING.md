# Testing

Everything below runs against the **real backend** (the pinned server, a throwaway PostgreSQL database, the real API and realtime processes). There are **no mocks of backend services**; the only injected doubles are in the two unit files that test the network layer's retry/refresh logic in isolation (`tests/http.test.ts`, `tests/realtime.test.ts`: fake transport/socket/timers, the real behaviour is covered again by the integration tests).

| Suite | Command | Files / tests | Last result (2026-12-24) |
|---|---|---|---|
| Typecheck (strict) | `npm run typecheck` | — | clean |
| Unit | `npm test` | 4 files / 20 tests: HTTP single-flight refresh, realtime reconnect + byte-identical resend, DES texts, objective ladder, result lines (incl. `draw`), formation model, config, command shapes, **reference server headers/caching/proxy/traversal** | 20 passed |
| Integration (real server, real WebSocket) | `npm run test:integration` | 3 files / 14 tests: accounts + persistence across a fresh login, bad credentials, transparent refresh, world resume + reconnect, movement validation, refresh rotation/reuse, forged tokens, unauthenticated socket, teleport/burst/foreign battle/foreign unit/stale seq, player isolation, session replacement, habitats (river/lake, cave), 4 NPCs, POIs | 14 passed |
| Browser E2E (production build + reference server + Chromium) | `npm run test:e2e` | 3 files / 9 tests: guest entry; walking + persisted position; wild encounter → pre-battle → battle → result; register → Tamer → starter → world; reload resume; sign-out/in; wrong password text; second browser replaces first; dropped socket reconnects; capture → demo tame → party → formation save (+stale refused) → Tamer Center; NPC battle; **mobile touch** | 9 passed |
| Dependency audit | `npm audit` | — | 0 vulnerabilities |
| Build reproducibility | build twice, `package_release.ts` | tarball SHA-256 | identical (`33f5d71a…c92d`) |

## Clean-clone verification
The pushed branch was cloned into an empty directory and rebuilt from scratch (`npm ci`, backend fetch at the pinned commit, `sync_assets`, `npm run check`, `test:integration`, `test:e2e`): build OK, 20 unit, 14 integration and 9 E2E tests passed (2026-12-24).

## Bugs the browser tests found (fixed)
* **Reconnect never fired in browsers**: `RealtimeClient` stored the unbound `setTimeout`, which throws "Illegal invocation" in a browser (works in Node). Found by the E2E "dropped connection" test; invisible to the Node-only tests.
* Battle commands were never answered because the "sending" flag blocked the response queue.
* Duplicate DOM forms after switching Login/Register (the DOM node outlived the scene children).
* Layout overlap of the battle log with unit labels at 1280×720.

## Running
```bash
export TEST_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/postgres   # a superuser URL; each suite creates and drops its own database
npm run backend:fetch && (cd .backend && npm ci) && node tools/sync_assets.ts && npm run build
npm run test:integration && npm run test:e2e
```
`PW_CHROMIUM` points Playwright at a specific Chromium binary (defaults to `/opt/pw-browsers/chromium` if present).

## Test shortcuts (declared)
Tests move the Tamer with SQL to a habitat (so the server's random encounter arrives in seconds) and heal Beasts with SQL between capture attempts. Gameplay itself (movement, encounters, battles, capture, taming, formation, recovery) always goes through the UI/API. Outcomes of random battles are not asserted beyond "the server produced a result"; the capture test loops until a capture happens (max 6 encounters).

## Not covered
Visual regression (screenshots are evidence, not assertions), Firefox/Safari, real devices, load testing, accessibility audit, long-session soak.
