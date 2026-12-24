# ENG reconciliation report: `integration/phaser-unified` vs the official base (DES `21a3b26`)

Status: ENG proposal for DES/Director review. Nothing here is merged into `main`. VS-1 is NOT accepted: human playtesting, Redmi 14C validation and production-readiness review are all still required.

## 0. Decision and state of the branches
- Official base: **DES `main` 21a3b26**. ENG's stand-alone client is not being developed further.
- `integration/phaser-unified` @ `98bb823` (already on origin) is **not** suitable as the canonical branch: it also contains ART `1a05fd0`, whose commit `d387382` makes the **rejected M1 Beast set the default** (`src/art/beasts.ts`). That contradicts the Director's decision. ENG asks that `98bb823` is not used as a base or merged. It will not be deleted without Director approval (irreversible action).
- Replacement for review: **`eng/carryover-on-des-main`** = exactly `21a3b26` + the ENG carry-over listed in section 1 (commit hash in the ENG hand-off message). It changes ONE `src/` file (`src/net/api.ts`) and keeps `src/art/*` (including the `beasts_v2` default) byte-identical to 21a3b26. DES must review it before anything reaches `main`.
- ART's later commits (`18b4aba`, `cc26b81`, `d387382`, `1a05fd0`) are NOT in this branch; ART should rebase on whatever DES/Director agree, minus the M1 default.

## 1. Carry over (architecture and networking)
| # | Change | Files | Shared with DES? | Evidence |
|---|---|---|---|---|
| 1 | **Single-flight token refresh** in `ApiClient`; a 401 retries with a token another request already refreshed. Without it, concurrent 401s each rotate the refresh token and the server revokes the session on replay. | `src/net/api.ts` (+9/-2 lines, public API unchanged) | YES: DES owns `services.ts` callers (`restore()`, `onTokens`); no caller changes needed | new unit test (`tests/unit/net.test.ts`), real-server test "refresh tokens rotate" |
| 2 | Real-server tests: backend contract, security scope (forged tokens, rotation/revocation, WS auth-first, teleport/burst/foreign battle/stale seq, tenant isolation, 4001 replace), world content (every NPC/POI) | `tests/integration/{backend,security_scope,world_content}.test.ts`, `tools/stack.ts` | additive | 41 integration tests pass on the DES client |
| 3 | Production build: Phaser chunk, hashed assets, brotli/gzip, no source maps | `vite.config.ts`, `tools/compress.ts` | `vite.config.ts` is shared: proxy block kept, build block added | build ok |
| 4 | Reference production server (CSP, caching, `/api` + `/ws` proxy), nginx sample, deterministic release package | `tools/serve.ts`, `deploy/`, `tools/package_release.ts` | additive | `tests/unit/serve.test.ts` |
| 5 | Pinned backend + fetch tool; CI workflow (typecheck, unit, data-drift vs pinned backend, build, audit, integration, browser journey, release artifact) | `backend.lock`, `tools/fetch_backend.ts`, `.github/workflows/ci.yml` | additive | **CI has never run on GitHub** (needs `BACKEND_TOKEN`) |
| 6 | Docs (architecture, testing, deployment, security, coverage, multiplayer audit) | `docs/*.md` | additive; ART/DES docs untouched | |
Not carried: all ENG scenes/UI, ENG world renderer, ENG e2e suite and perf tools (duplicates of DES/ART production screens).

## 2. Server-integration / security gaps in the selected base
1. **Refresh race (fixed by #1).** Severity: medium (random logouts on any screen issuing parallel requests).
2. **Guest entry is ON by default** (`services.ts`: `guest !== "0"`): the default build creates throwaway guest accounts. Needs a Director/server decision for production (server flag or build flag). Not changed.
3. **Refresh token in `localStorage`**: readable by any script in the origin. `index.html` carries no CSP; the CSP exists only in `tools/serve.ts`/nginx. Production must be served through one of those. A cookie-based session needs a server change.
4. **"Demo tame" button is in the production UI** (`UIScene.ts`). The server refuses it when `NODE_ENV=production`; the client should still hide it unless the server says it is available. Not changed (DES-owned).
5. **S-1 (server repo, open):** the battle `view` leaks RNG stream state to clients. Server fix, not client.
6. **Dev-dependency advisories:** `vitest@3`/`tinypool` (critical, test runner only, not shipped). ENG recommends bumping to `vitest@5.1.2` (worked on ENG's branch, all tests pass); it is a shared-file change (`package.json`) and is therefore NOT in the carry-over branch. CI audits production dependencies only until DES agrees.
7. Payments, monetisation and blockchain remain off; no BE/PHP rate or BC-taming assumption exists in the client.

8. **Flaky DES test:** `progression.test.ts` "a wild fight nobody wins ends in a draw after round 40" failed once in 4 runs (`expected 'defeat' to be 'draw'`, wild beast_ph_05 L7, round 40) and passed 3 reruns. Random encounter/foe, so the outcome may depend on the roll. DES to investigate (test or rule), ENG has not changed it.

## 2b. Stalemate flake: cause identified (2026-12-24)
Test: `tests/integration/progression.test.ts` "a wild fight nobody wins ends in a draw after round 40" (DES-owned).
- **Rate:** 3 failures in 40 isolated runs (7.5%), plus 1 failure in my first full-suite run and 1 reported by DES; 0 failures in 8 consecutive full-suite runs (42/42 each) and 3 isolated reruns. It is a probability, NOT load or shared-stack state: failures appear in isolation too.
- **Cause:** the test sets the player's Beast to L30 (`UPDATE beasts SET level = 30, hp = 9999`), whose max HP is only **84**, and fights the Eel Pool Sparkeel (L7) with defend-only. Sparkeel's Shock Coil applies `status_stun`; in all three captured failures exactly **13 turns were stunned**, a stunned Beast cannot defend, so it takes ~2x damage on those rounds. Total damage reached exactly 84 on round 39/40, one or two rounds before the 40-round cap, so the server correctly ended the battle as `defeat` (rule working as designed; the test's margin is about zero). Captured evidence (events, HP, status counts) came from instrumenting the assertion message (local only, reverted).
- **Not a client or server defect.** Fix belongs in the test (DES): give the test Beast real margin (a species/level with more HP or defence, or assert "draw or defeat-by-stun-lock only after round 38" explicitly), or seed the encounter if the server offers a test seed. ENG has NOT edited the DES test.
- **Design question for DES/Director:** the rule text implies a defend-only wild fight reaches a draw; a stun-lock can prevent that. Decide whether that is intended.

## 2c. Second flake found by GitHub CI: canopy-fade journey step
Run 7 of the CI (commit `8e64237`) failed one of 41 browser steps: "scenery covering the Tamer fades ... most opaque covering alpha 0.47" (limit 0.45); the same code passed in CI run 6 and in every local run (41/41 x4).
- **Cause (computed, matches the observed value):** `WorldScene.fadeCanopies` smooths alpha per FRAME (`alpha += (0.3 - alpha) * 0.25`), not per unit of time, and the journey samples after a fixed 900 ms sleep. After 5 frames alpha = 0.3 + 0.7 * 0.75^5 = 0.466 (observed 0.47). On a slow runner (software GL) only ~5 frames fit in 900 ms. At 9 frames it is 0.35 (passes).
- **Consequences:** (a) test fragility: poll until the alpha is below the limit (up to a few seconds) instead of a fixed sleep; (b) real behaviour: the fade speed depends on frame rate, so on a slow phone the Tamer stays partly hidden longer. A delta-time based smoothing fixes both. Both are DES-owned files (`e2e/journey.mjs`, `src/scenes/WorldScene.ts`); ENG has not edited them.

## 3. Shared systems that could conflict with DES's live gameplay adapter
| System | Risk | Rule proposed |
|---|---|---|
| `src/net/api.ts` | ENG edits while DES adds endpoints | DES adds endpoints; ENG owns `call/refresh/send`; both review the other's PR |
| `src/net/realtime.ts`, `protocol.ts` | wire-type change breaks `BattleFlow`/`live.ts` | change only with the real-server integration tests green |
| `services.ts` | single `api`/`rt` instance; `onTokens` persistence | DES owns; ENG only reviews |
| `vite.config.ts`, `package.json`, `tsconfig.json`, `index.html` | build/proxy/toolchain edits collide | ENG owns build; DES/ART ask via PR |
| `public/` (tracked art + data copy) | ART art vs DES data copy | ART owns `assets/`, DES `data/` (CI drift check) |
| Stack launchers `scripts/stack.mjs` (DES) and `tools/stack.ts` (ENG) | duplicate | merge later; both start the real server |

## 4. Release, persistence, reconnect, performance
- **Persistence:** DES journey step "after refresh" and ENG real-server test confirm position/state survive reload and re-login.
- **Reconnect:** DES `RealtimeClient` already has backoff 1/2/4/8/15 s, 4001/4003 final, battle/world resume and same-seq resend; the real-server test "dropped connection mid-battle resumes, identical command never applied twice" passes.
- **Release:** `public/assets` is not hashed (24+ MB of tracked art), so cache invalidation relies on `serve.ts` revalidation (`stale-while-revalidate` for PNG). First load is ~39 MB of dist; no load-time budget has been measured on the integrated build.
- **Performance:** nothing measured on real GPUs or on the Redmi 14C. Scale mode is RESIZE (100% x 100%), so large/high-DPR screens render more pixels than the old fixed FIT design. SwiftShader-only evidence. Needs the device gate.
- **Browsers:** only Chromium (headless, software GL). No Firefox/Safari/Windows evidence. No Android approval is claimed.
- **CI:** see section 6.

Re-based (merge, no force) onto DES main 7cd24bc: tsc clean, 70 unit (the serve test needs `npm run build` first), 42 integration, 41/41 journey. NOTE: 7cd24bc defaults the M1 Beast set, which the Director rejected; ENG did not change it (DES/ART/Director decision). Earlier verification on 21a3b26: typecheck clean, 69 unit, build ok, integration 40/41 on the first run (the flaky test above; 41/41 earlier on the same code in the other branch), browser journey 36/36, `npm audit --omit=dev` clean.

## 5. Merge plan, file ownership, test requirements
1. DES reviews `eng/carryover-on-des-main` (section 1). If accepted, DES (not ENG) merges it to `main` after the Director's go-ahead. ENG never pushes to `main`.
2. ART rebases its visual work on the agreed `main`, without the M1 default; the approved Beast set is decided by the Director.
3. One UI implementation: `main` currently has canvas screens (`UIScene`); the DOM-panel directive reported by ART is unresolved here and must be settled by DES/Director before ART restyles (no second UI path).
4. Required before merge: `npm run typecheck`, `npm test`, `npm run build`, `npm run test:integration`, `npm run e2e` (36 steps), `npm audit --omit=dev`; screenshots of battle wide-V and Town v2 unchanged.
5. Required before VS-1 acceptance (not done): human playtest, Redmi 14C validation, production-readiness review, CI run on GitHub.

## 6. GitHub CI: actual results (read from the GitHub API; CI runs automatically on every push; earlier statements that it "never ran" were wrong)
| Run | Commit | Result | Notes |
|---|---|---|---|
| 1, 2 | b5e5593 (ENG stand-alone client, retired) | failed | integration, then ENG e2e (retired suite) |
| 3 | 2942ed9 (ENG merge DES fd3fca8 + ART d5734e9) | failed | ENG e2e (retired suite) |
| 4 | 98bb823 (superseded, contains M1 default) | success | |
| 5 | 5d0bae7 carry-over on 21a3b26 | **success** | all steps incl. data drift, integration, journey, release package |
| 6 | 6b0920b carry-over on 7cd24bc | **success** | unit 5 files, integration 6 files, journey 41/41 |
| 7 | 8e64237 carry-over on 7cd24bc | **failure** | journey 40/41: canopy-fade timing flake (section 2c); typecheck, unit, build, audit, integration passed |
| 8 | f910493 (adds CSP check, flake analysis) | **failure** | journey 40/41, the SAME canopy-fade step (alpha 0.47) as run 7, so it recurs on the GitHub runner (2 of the last 4 runs); the CSP step after it did not run in CI (it passed locally and in the clean checkout) |
Runs that are red are reported as red; nothing was re-run to turn them green.

### Clean-checkout run (2026-12-24, commit f910493, fresh `git clone` of the pushed branch)
`npm ci`, backend fetch (pinned server via local source), backend `npm ci`, data drift check, typecheck, build (with compress), unit 70/70, `npm audit --omit=dev` 0, real-server integration 42/42, browser journey 41/41, CSP-through-serve check 5/5, release package: all exit 0. (The whole-tree `npm audit` still reports dev-only advisories in vitest 3/tinypool, see section 2.)

## 7. Verification provenance (who ran what)
Legend: **GH** = recorded by GitHub Actions (independent of both departments, read through the API); **DES** = reported to ENG in a cross-session message, ENG has not re-run it; **ENG** = run by ENG, logs in `docs/evidence/eng/`; **none** = nobody has verified.
| Claim | Verified by |
|---|---|
| `src/net/api.ts` single-flight change is correct and minimal; callers unchanged; `package.json`, `tsconfig.json`, `vite.config.ts` acceptable (no objection) | DES (code review, message of 03:38) |
| tsc clean, unit 70 (after build), DES integration 28, journey 41/41 on 8e64237 | DES (reported) and ENG (same numbers locally) |
| ENG's three integration files (backend 4, security_scope 6, world_content 4) pass | **ENG, GH and DES** (DES re-ran them on 8e64237 with pinned backend 98c8b8d: 4/4, 6/6, 4/4; DES message 04:54). Logs: `docs/evidence/eng/integration_*.log` |
| serve (4 tests) and compress tooling | **ENG + GH only.** DES did not run them. `unit_serve.log`, `compress_result.json` |
| DES re-ran tsc, build, unit 70 on 8e64237 (clean) | DES (reported) |
| `docs/RECONCILIATION_REPORT.md` content | DES reviewed an earlier version (written review not yet received by ENG); the version here is newer and **not yet reviewed by DES** |
| CI: run 5 and 6 green; runs 7 and 8 red (canopy-fade step) | GH |
| Stalemate cause (84 max HP, 13 stuns, cap at round 40), canopy-fade cause (per-frame smoothing) | **ENG only** (reproduced 3/40; fade is an arithmetic match, no fix tried). DES has been asked to confirm; DES reported 8/8 passes in isolation and could not reproduce |
| Clean checkout of the branch, all steps | ENG |
| Merge with ART `cbdfcd6` works (one conflict, resolved) | ENG only, scratch merge, not pushed |
| Security items 1-5 resolved | **none: all five are open** |
| VS-1, Redmi 14C, human playtest, production readiness | **none** |

## 8. Agreed-plan proposal (needs DES and ART sign-off, then Director approval; nothing here is merged)
Canonical baseline: DES `main` **7cd24bc**. Not to be used: `integration/phaser-unified` 98bb823 (withdrawn). No new integration branch is created by ENG.
| Branch | Commit | Role | Owner |
|---|---|---|---|
| `main` | 7cd24bc | baseline, untouched | DES merges, only after Director approval |
| `eng/carryover-on-des-main` | see hand-off message (docs-only changes since 8e64237 except `e2e/csp_check.mjs`, CI step) | candidate: single-flight refresh, ENG tests, build/serve/CI, docs | ENG authors; DES reviews and merges |
| `art/placeholder-on-des-main` | cbdfcd6 | neutral Beast placeholders default; M1 and v2 dev-only and stripped from `dist` (`keep-rejected-art-out` plugin) | ART authors; DES merges |
| `art/grounded-battle` (3042dfc), `art/phaser-migration` (2585b6b) | | ART visual work, outside this decision | ART |
Order: (1) DES sign-off on the carry-over (incl. my three test files, serve/compress, this report) -> Director approves -> DES merges to `main`. (2) DES merges `art/placeholder-on-des-main`; the only conflict is `vite.config.ts`, resolved in `docs/evidence/eng/vite.config.carryover+placeholder.resolved.ts` (both the plugin and ENG's build block). (3) After both: add a release gate (ENG) that fails `tools/package_release.ts` and CI if `dist/assets/beasts` or `dist/assets/beasts_v2` exists. (4) Fixes to the two DES flakes by DES. ART and DES agree the texture interface: keys `<species>_b` / `<species>_p`, `beastBounds`, `BEAST_SET` stay as in `src/art/beasts.ts`; ENG touches none of it.
Ownership: `src/net/*` single-flight logic, build, CI, deploy, release tooling: ENG. Gameplay/controller/flow/adapter/services/UIScene/tests/e2e: DES. `src/art/*`, `public/assets`: ART. Shared files (`vite.config.ts`, `package.json`, `tsconfig.json`, `index.html`): ENG edits, DES/ART review. Phaser canvas screens remain the single UI. Server authority unchanged.
Remaining checks before merge approval: DES written review of ENG files; full suite on the merged result (carry-over + placeholder) from a clean checkout; CI green on that commit (the canopy-fade step must be fixed or accepted as known-red by the Director); Director approval. Remaining after merge, still required: security remediation (docs/SECURITY_REMEDIATION_PLAN.md), human playtest, Redmi 14C validation, production-readiness review.

## 9. Additional finding (from DES, confirmed by ENG on 9e5da8d)
**Sample-battle route ships in production.** `src/scenes/BootScene.ts` starts the `Battle` scene with SAMPLE data for `?scene=battle[&demo=1]`; in the production bundle (`dist/app/index-*.js`) the route and its sample view are present (ENG grep). It is no server data and grants nothing, but a production route showing sample data contradicts DES's own rule "no sample data reachable in production routes". DES has a gate (`import.meta.env.DEV`) on `des/placeholder-on-main`; ENG has not reviewed that branch and it is not on the agreed path yet, so it is tracked as OPEN in docs/SECURITY_REMEDIATION_PLAN.md (item 6) and must be closed through the agreed branches. Demo-tame button in the production UI (plan item 4) was also confirmed by DES.
