# DES review of backend S-1 / S-2 (ENG) and the VS-1 playtest build
Backend: https://github.com/altasme/Hiraya-Wildlands branch `eng/security-s1-s2` commit `7ddeb16` (base 98c8b8d, NOT merged into the backend `main`). Client: https://github.com/altasme/Hiraya-Phaser branch `des/integration-on-main`, merged ENG `eng/playtest-build` @956af7c. Reviewer: DES. Verdict: **ACCEPT for the closed playtest**; backend `main` merge still needs the Director.

## Read (diff 98c8b8d..7ddeb16, 10 files, 187 lines)
- S-1: `BattleService.view()` returns `state.rng = {}`; `setupView` already blanked it; the DB keeps the real streams; `legal` and `result` are computed from the real state. Battles are WebSocket-only (no REST battle route), so there is no other path.
- S-2: `resolveGuestRegistration`: off unless `GUEST_REGISTRATION=1` and `HIRAYA_ENV` in local/demo/test; refuses `NODE_ENV=production`, typos, unknown or missing environment (the server will not start). `createApp` defaults to off. 403 `guest_registration_disabled`, no account. `GET /auth/config` exposes only `{guestRegistration}`.
- Unchanged by it: email registration, rate limits, the demo-taming switch.

## Run by DES (this container, real Postgres)
| Check | Result |
|---|---|
| Backend typecheck on 7ddeb16 | clean |
| `battle_rng_not_exposed`, `guest_switch`, `battle`, `guest_register` backend tests | 23 pass |
| S-1 test with the fix removed (view returns the real state) | **2 tests fail** (red without the fix), restored afterwards |
| New client-side `tests/integration/guest_switch.test.ts` (own stack with the switch OFF, then ON) | 2 pass: config false, guest 403 and 0 accounts, email registration works, starter cannot be harvested (account stays tamed); ON: config true, guest 201 |
| New `e2e/playtest_build.mjs` on `dist-playtest` (two real stacks) | 9/9: labelled build; OFF: `?guest=1` falls back to the sign-in screen, no account, registration screen offered; ON: reaches the world, one account |
| Whole Phaser suite on the 7ddeb16 backend: tsc, build, gate, unit 153, integration 44 x3, layout, placement, CSP 5/5, journey 98/98 (includes new-player registration by hand, test-only demo taming, starter Harvest button disabled) | pass |
Not run by DES: the full backend suite (ENG reports 622 passed).

## Notes / conditions
1. The client pin `backend.lock` points at a commit that is only on a branch. Keep the branch alive until the backend `main` merge, or CI cannot fetch it.
2. Guest entry exists only through `?guest=1`; `guestMode` in `services.ts` is unused (ENG note). Harmless.
3. Two stack launchers remain (`scripts/stack.mjs` used by DES e2e, `tools/stack.ts` canonical). Not a defect; fold later.
4. The production release gate and `dist/` have no demo-tame; the labelled playtest build is separate (`npm run build:playtest`, `dist-playtest/`, gate rejects its label).
