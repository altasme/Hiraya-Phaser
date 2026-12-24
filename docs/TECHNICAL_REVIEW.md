# ENG technical review of `eng/carryover-on-des-main`

Reviewed content: commit **7da1b96** (as requested) plus the later ENG-only commits listed in section 9; code state at the end of this review = **4c72fd8** (this document is committed after it and changes only docs). Baseline = DES `main` 7cd24bc. Nothing here is merged; `main` is untouched. ENG authored most of this branch, so section 2 is a **self-review**; the independent review is DES's.

Provenance tags used everywhere: **[ENG-ran]** I ran it in this session (commands and logs in `docs/evidence/eng/`), **[DES]** DES reported it to me and I did not re-run it, **[GH]** recorded by GitHub Actions.

## 1. Change set (vs 7cd24bc, excluding docs and screenshots)
`src/net/api.ts` (+9/-2 single-flight refresh), `vite.config.ts`, `package.json`/lock (+ws, pg, types; scripts), `tsconfig.json`, `.github/workflows/ci.yml`, `backend.lock`, `deploy/nginx.conf`, `tools/{serve,compress,fetch_backend,package_release,stack,release_gate}.ts`, `e2e/csp_check.mjs`, tests: `integration/{backend,security_scope,world_content}`, `unit/{net(+1),serve,release_gate}`. No gameplay, rules, controller, adapter or art file is changed.

## 2. Self-review findings
| # | File | Finding | Status |
|---|---|---|---|
| a | `tools/serve.ts` | **A malformed `%` escape (`/%E0%A4%A`) threw in `decodeURIComponent` and crashed the whole process (DoS).** Reproduced [ENG-ran]. | FIXED in 4c72fd8 + regression test |
| b | `tools/serve.ts` | WebSocket upgrade forwarded the client's own `x-forwarded-for` (spoofable); REST path overwrote it. | FIXED in 4c72fd8 |
| c | `tools/serve.ts` | CSP `connect-src ... ws: wss:` allows connections to any WebSocket host (exfiltration channel if XSS). Narrowing to `'self'` needs Safari verification. | OPEN, plan item 2 |
| d | `tools/serve.ts` | Reference server: no request/body timeouts or size limits on the proxy; use nginx for production. Static PNG cache is 1 day + stale-while-revalidate (art updates reach players within a day). | Documented |
| e | `tools/compress.ts` | Compresses only text types (.js .css .json .html .ttf .svg, >= 512 B): 64 files, 1,605,428 B -> 350,969 B brotli [ENG-ran]. Images are not recompressed. | OK |
| f | `tools/stack.ts` | 30 s health wait was too short under load (DES saw one failure). | FIXED 9e5da8d (60 s) |
| g | `tools/fetch_backend.ts` / tests | The tests need `.backend` as a REAL directory; a symlink makes the server answer 500 on register (observed). | Documented in evidence README |
| h | `vite.config.ts` | Does not by itself strip rejected art; see section 5. | Gate added |
| i | `package.json` | Production audit is clean [ENG-ran, GH]; whole-tree audit shows dev-only vitest/tinypool advisories (vitest 3). Bump to vitest 5.1.2 worked on ENG's earlier branch but is a shared-file change not made here. | OPEN (DES decision) |

## 3. Tests: who ran what
| Item | Result | By |
|---|---|---|
| typecheck, build (+compress) on 7da1b96 / 4c72fd8 | clean / ok | [ENG-ran] ; DES re-ran on 8e64237 [DES]; [GH] on runs 5, 6, 9 |
| unit | 76 (70 + 6 gate; +1 serve regression = 77 at 4c72fd8, see note) | [ENG-ran]; DES 70 on 8e64237 [DES] |
| `backend.test.ts` 4/4, `security_scope.test.ts` 6/6, `world_content.test.ts` 4/4 | pass | [ENG-ran] logs in evidence; **[DES] re-ran on 8e64237 with pinned backend 98c8b8d: same counts**; [GH] |
| full real-server integration suite | 42/42 x 8 consecutive runs | [ENG-ran]; [GH] runs 5, 6, 9 |
| `serve.test.ts` | 4/4 (5/5 with the new regression) | [ENG-ran]; [GH]; DES has NOT run it separately |
| browser journey | 41/41 on carry-over several times; **40/41 on GH runs 7 and 8** (canopy-fade step) | [ENG-ran], [GH] |
| CSP-through-serve check | 5/5 | [ENG-ran] (also in clean checkout); not run on GH yet |
| clean checkout (fresh clone, backend fetch, build, unit, audit, integration, journey, csp, release) | all exit 0 | [ENG-ran] at f910493 |
| scratch merge with ART cbdfcd6 (not pushed): tsc, unit 86, three ENG files 14/14, journey 41/41, CSP 5/5 | pass | [ENG-ran] |
| ART `art/grounded-battle` 3042dfc scratch: tsc clean, unit 81, `e2e/layout.mjs` 8/8 sizes, journey 41/41 | pass | [ENG-ran] |
| DES written review of serve/compress, of this report | **not received** | pending |
Note: the unit count at 4c72fd8 is 77 (76 + the serve regression test). A Postgres restart was needed once during my session (the server had stopped); that was environmental, not a test result.

## 4. Stalemate flake (progression.test.ts, "a wild fight nobody wins ends in a draw after round 40")
- Reproduction [ENG-ran]: 3 failures in 40 isolated runs (runs 9, 39, 40) with the assertion message instrumented locally (reverted, not committed); 0 failures in 8 consecutive full-suite runs. Earlier, one failure in a full run and one reported by DES [DES]. Rate about 7%; not load related.
- Exact failing assertion (run 39, `docs/evidence/eng/stalemate_FAIL_run39.log`): `AssertionError: {"round":39,"n":26,"enemy":[{"uid":"wild_1","speciesId":"beast_ph_05","level":7}],"units":[{"uid":"wild_1","sp":"beast_ph_05","lv":7,"hp":42,"max":42,...},{"sp":"beast_ph_01","lv":30,"hp":0,"max":84,"f":true}], ... "cnt":{"round_start":39,"turn_start":78,"defend":26,"card_used":39,"damage":39,"status_applied":13,"turn_skipped":13,"status_expired":13,"faint":1,"battle_end":1}} : expected 'defeat' to be 'draw'` at `tests/integration/progression.test.ts:169:484`. Run 9 had round 40, n 27, same 13 stuns; run 40 round 39, n 26, 13 stuns.
- Root cause: the test Beast (L30) has max HP 84 (the SQL `hp = 9999` is clamped); the Eel Pool Sparkeel L7 stuns it on 13 turns so it cannot defend on those turns; total damage reaches 84 around round 39-40, before the 40-round cap. The server's `defeat` and settlement are correct (DES agrees [DES]). Fix is in the test (DES; DES reports a retry loop and diagnostics on its own branch, not reviewed by ENG).

## 5. `vite.config.ts` reconciliation and rejected-asset control
- ONLY conflict between this branch and ART `cbdfcd6` is `vite.config.ts`. Resolution file: `docs/evidence/eng/vite.config.carryover+placeholder.resolved.ts` (ART's `keep-rejected-art-out` plugin + ENG's build block). Verified [ENG-ran] on a scratch merge: build output has NO `assets/beasts` or `assets/beasts_v2`; tsc clean; unit 86; journey 41/41.
- The plugin alone is not a guarantee (a config edit or a different build could drop it). Therefore `tools/release_gate.ts` (section 7 of the plan): fails on either folder, on Beast art found elsewhere in dist, on the sample-battle route/data, and on demo-tame. Unit-tested (6 tests). Results [ENG-ran]: carry-over alone = 6 violations; carry-over + ART placeholder = 4 violations (all DES-owned). Merge-order consequence: the gate goes green only after the placeholder merge AND DES removes the sample route and demo-tame.

## 6. ART grounded-battle (`art/grounded-battle` 3042dfc, on top of cbdfcd6) and backdrop/dock
Reviewed by reading the diff (`src/art/BattleArt.ts`, `src/battle/BattleScene.ts`, 31 lines of source) and running it [ENG-ran].
- Browser compatibility: only Phaser primitives already used elsewhere (ellipse, tweens, `setData/getData`); no new Web API, so no new compatibility risk beyond the existing Chromium-only evidence. Firefox/Safari still unverified.
- Responsive: shadow sizes come from the slot sprite size recomputed in `layout()` on every resize; footprint is capped (`min(w, h*1.15)`) so wide wings/tails do not widen the shadow. `e2e/layout.mjs`: cards at 8 viewport sizes, 0 overlaps, smallest card 74 px at 844x390 [ENG-ran].
- Runtime: grounded casts/triumphs now tween the sprite scale instead of lifting the container; contact shadow fades with the fallen Beast. Risks noted: (1) the "contact" ellipse is stored via `setData` and cast; if a code path adds a unit without it the defeat tween targets `undefined` (both current paths set it); (2) a window resize during the 3-yoyo triumph tween can leave scale at a stale value until the next layout; (3) the same grounded logic is duplicated in `BattleArt.ts` and `BattleScene.ts` (two renderers to keep in sync): ART/DES should keep one. Visual verdict of the flying bat (Glimmerbat) standing on the ground is an ART/Director judgement: the pre-change captures in `e2e/out/layout` show it hovering above its shadow; ENG did not re-capture the grounded branch visually.
- Backdrop: `bg_forest` is scaled to COVER the whole canvas (including under the dock), so on very wide or very short viewports the painted ground plane shifts relative to the slot foot lines; at 844x390 and 2400x1080 (captures) Beasts still read as standing on the clearing. Cave/river backdrops do not exist (nothing is substituted).
- Dock: 5 cards, no clipped text at the 8 sizes tested; short screens get a 40% dock. Dock audit hook `dockAudit()` is used by the layout test.

### 6b. ART `art/ground-placement` 7b18c81 (parent 45de375, then 3042dfc, cbdfcd6, main 7cd24bc) - supersedes the animation edits above
Diff 3042dfc..7b18c81 in `src` (about 60 lines: `src/art/battle_layout.ts`, `src/battle/BattleScene.ts`, one line in `BattleArt.ts`, `tests/unit/battle_layout.test.ts`) read in full [ENG-ran]. It REVERTS the lunge/cast/triumph animation edits (so section-6 risks 2 and 3 about animation no longer apply) and adds `fitBackdrop()` (backdrop fitted to the stage, horizon at 36% of the stage) plus a `groundTop` constraint that makes every foot point lie below the horizon; a second full-screen copy of the backdrop (`bgFill`, depth -1) sits behind it so the translucent dock bar shows backdrop, not black. Scratch worktree results [ENG-ran]: tsc clean; unit 118/118; `e2e/layout.mjs` 8/8 viewport sizes (smallest card 74 px at 844x390); journey 41/41; the art checks of the release gate pass (no `assets/beasts*` in dist). The gate's 4 other violations (sample route, sample data, demo-tame call and label) are DES-owned and present as before. Cost: one extra full-screen image (memory on the Redmi 14C to be measured). NOT done by ENG: visual judgement (my layout captures were lost when the scratch worktree was removed; ART's captures are in its branch), device test, Firefox/Safari. Remaining nits: `BattleArt.ts` is dead code on main (ART suggests DES drops it later); the contact shadow is cast through `setData` (style).

## 7. Security (reviewed separately): `docs/SECURITY_REMEDIATION_PLAN.md`
Six issues, severity, owner, fix and gate are tabled there. **All six are open.** Passing tests prove none of them fixed. Server-repo changes (items 1, 3, 5) need Director approval.

## 8. Performance and device validation
**NOT DONE and not possible from here: there is no Redmi 14C and no real GPU in this environment (headless Chromium with software GL only).** Nothing in this document is device or performance evidence. Required when the combined build exists: build the agreed commit with `npm run build` (gate green), serve through `tools/serve.ts`/nginx over LAN HTTPS, open on the Redmi 14C (Android Chrome, landscape), record: first-load time and bytes (current `dist` is about 39 MB before the placeholder strip), time to `world_state`, sustained FPS in world and in a 3v3 battle (ART's `tools/perf.mjs` / Chrome remote debugging), JS heap after 10 battles, thermal behaviour after 15 minutes, touch targets and D-pad, orientation change/resume, reconnect after airplane-mode toggle. RESIZE scaling renders full-DPR canvases; check fill-rate on the device.

## 9. Changes after 7da1b96 (all ENG-owned, none touches gameplay)
9e5da8d stack health wait 60 s; 23fdc5d report; dcf80cb release gate + tests; 13ce585 gate wired into package_release, CI, `npm run gate`; 4c72fd8 serve crash fix + x-forwarded-for.
**CI note:** with the gate wired in, CI on this branch will be RED until the sample route, demo-tame (DES) and rejected art stripping (ART merge) land: that is the gate working, not a regression.

## 10. Blockers and required changes
| To | Required |
|---|---|
| DES | written review of serve/compress/gate and this document; remove sample-battle route and demo-tame from production; fix the two flaky tests (stalemate HP margin; canopy-fade timing/delta-time); merge order carry-over then ART cbdfcd6 (+ grounded-battle on top) |
| ART | confirm texture interface (done); keep one grounded renderer; no edits to `vite.config.ts` without ENG |
| Director | approve server-repo work (items 1, 3, 5); decide Beast art source; approve merge only after DES written review and final diff verification |
| ENG | release gate follow-ups after merges; CSP in `index.html` fallback; device validation protocol when a build is ready |

## 11. DES integration branch `des/integration-on-main` ece78da (DES-owned; ENG scratch verification, nothing merged to main)
DES merged this carry-over (7084468) into its own branch; the release gate then caught `'/demo-tame'` still in the bundle via `ApiClient.demoTame`, which DES fixed with a `TEST_TOOLS` flag (`src/test_tools.ts`; true only in `vite dev` and the e2e build). ENG reviewed the 3-line `src/net/api.ts` change: when `TEST_TOOLS` is false it returns a typed `demo_taming_disabled` result and never calls the server, so the production bundle has neither the URL nor the call; refresh/call/send logic is untouched. [ENG-ran] in a scratch worktree (backend copied as a real directory): tsc clean; `npm run build` + `npm run gate` -> "release gate passed for dist"; unit 138/138; real-server integration 42/42; `e2e/csp_check.mjs` PASS (no CSP violations, no console errors). NOT run by ENG on ece78da: browser journey (DES reports 43/43), layout, placement; DES's reported numbers are [DES]. Residual risk: `TEST_TOOLS` also relies on `import.meta.env.DEV`/`VITE_TEST_TOOLS` never being set in a production build; the gate is the backstop. Whether this branch or carry-over-first is merged is the Director's decision.

## 12. Final integrated commit: readiness status (des/integration-on-main tip `ece78da`, unchanged at last `git ls-remote`)
**Technical integration readiness (what ENG verified):** build + `npm run gate` pass (no `assets/beasts*`, no sample route/data, no `/demo-tame` or "Demo tame" in `dist`); tsc clean; unit 138/138; real-server integration 42/42; CSP check pass (section 11). Not re-run by ENG at the tip: journey, layout, placement (DES-reported).
**Extra full-screen backdrop (`bgFill`)**: both backdrop images use the SAME Phaser texture key (`bg_forest`, 1920x1080 PNG, 2.0 MB file, ~7.9 MiB decoded RGBA, ~10.5 MiB with mipmaps), so there is **no second texture in GPU memory**; the cost is one additional full-screen quad per frame (overdraw/fill-rate) and one extra display object. Measured on a device: NOT DONE. Expected impact small, to be confirmed on the Redmi 14C with the frame-time protocol in section 8.
**Firefox and Safari: NOT verified.** Only Chromium (headless, software GL) is installed here; no Firefox/WebKit binaries and no way to run Safari. All browser evidence in this repo is Chromium-only. Needed: Firefox and Safari (macOS + iOS) runs of the journey, CSP check (`connect-src ws:` behaviour differs on Safari), WebSocket reconnect, canvas RESIZE scaling and font loading.
**NOT playable-demo acceptance.** Integration readiness is not VS-1 acceptance. Still required: a human-played end-to-end journey (guest/login to a won battle and a capture, reload persistence, reconnect), Redmi 14C physical testing, performance numbers, production-readiness review. Open blockers tracked separately: six security/release issues (plan), persistence/reconnect (server-side session survival verified in integration tests only), deployment (nginx/TLS, no production host chosen).
