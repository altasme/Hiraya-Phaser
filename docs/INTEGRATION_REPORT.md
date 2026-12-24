# Hiraya Wildlands Phaser client: consolidated integration report (DES)

Base: `21a3b26` (Phaser UI screens on live gameplay). Date: 2026-12-24. Proof levels are kept apart: **document / automated / Phaser client / human**. Nothing below is human-playtested and nothing is validated on the Redmi 14C.

## Directive note (conflict)
The directive contained two instructions about the UI. The first said to integrate ART's DOM panels; the second ("Director decision", addressed to DES) said Phaser UI screens are the selected architecture and the retired DOM panels must not return. I followed the second (specific to DES, and consistent with the stated base `21a3b26`). **Please confirm.** ENG should be told the same, since ART's branch keeps the DOM panels.

## Changes in this round (each with its regression test)
| # | Item | Change | Test |
|---|---|---|---|
| 1 | Battle card text clipping/overlap/scaling | Card rebuilt in bands (cost + power/kind header, full-width name row, description); each text shrinks to fit its band; short screens (<520 px high) get a taller dock | `e2e/layout.mjs`: 8 screen sizes (1280x720 to 2400x1080, 844x390, 932x430, portrait 720x1280): every text inside its card, no text-on-text overlap, no card over the stage, another card or off screen. Journey step checks the same on the live dock incl. action buttons |
| 2 | World visibility | Sorted scenery in front of the Tamer (canopies, roofs) fades while it covers the Tamer or the next tile; art files untouched | Journey: at 8 forest tiles scenery covering the Tamer is never opaque (5 tiles had cover, worst alpha 0.30); screenshot `06c_canopy_faded.png` |
| 3 | Collection / Taming vs fixtures | HP above maximum is labelled `TEST DATA` (Collection list, detail, Formation); HP bars clamp; Formation now shows HP/max; the demo taming button reads `Demo tame (test build)`; e2e no longer sets 9999 HP, uses each Beast's real maximum; captured Beasts are no longer level-edited | Unit `isTestData`; journey step "fixture Beast ... labelled TEST DATA" (`06b_test_data_flag.png`); taming screenshot now shows a natural L2 capture with the server price |
| 4 | Adapter vs real server | After every server battle frame the drawn battle must equal that frame (rows, names, levels, HP text), checked in the browser (6 checks, 0 misses in the run). Settlement: stored HP equals the final battle HP and EXP recipients gained progress | Journey steps; integration `presentation.test.ts` (3 tests) |
| 5 | Beast set | Default is M1 (`beasts`). Batch 1 (`beasts_v2`) only with `?beasts=v2` for ART comparison. No ART credit added | `battle_layout.test.ts` covers both sets (no overlap/clipping) |

## Test results (this commit)
Unit 65, real-server integration 28, `e2e/layout.mjs` 8 sizes, browser e2e `e2e/journey.mjs` 41 steps. All pass. Evidence: `e2e/out/*.png`, `e2e/out/layout/*.png`, `e2e/out/results.json`.

## Remaining blockers
**Functional**
* ENG/ART/DES integration lines diverge (ART DOM panels, ENG shell, DES canvas UI). Director must confirm the final base; ENG coordinates the merge.
* No human playtest, no Redmi 14C run, touch D-pad only simulated in Chromium. VS-1 readiness is NOT claimed.
* The Demo-tame button is visible in any build; the server refuses it when demo taming is off. A server-published flag would let the client hide it (needs ENG/server, not changed here).
* Round-40 draw is covered by integration tests, not reached in the browser; the stalemate integration test failed once in ~8 earlier runs (cause unknown).
* No quests or referral UI (no approved design/contract). Payments/withdrawal stay behind server flags.

**UI**
* Only the forest battle backdrop exists; capsule and Beast motion are procedural; no Tamer customisation art; no audio. Small phone cards (844x390) are about 74 px wide: text fits, but readability needs a real device check.
* The fade is a rectangle test on the scenery image, so a corner of a tree's box can fade slightly more than needed.

**World / ART coordination (Town v2 art not reopened)**
* At the forest edge the player walks a narrow grass strip with a flat grey cliff texture to the west (see `06c_canopy_faded.png`). Walkable paths are not marked in the art. ART should decide whether a path or edge treatment is wanted outside the Town v2 frame; nothing was drawn by DES.

**Gameplay**
* Balance is unvalidated by humans. Simulations and the 40-round cap are rule checks, not fun or balance proof.
* Fixture levels (the Scout and Warden fights use hand-raised levels in e2e) mean e2e cannot say anything about real difficulty curves.

## Integration branch `des/integration-on-main` (2026-12-24, base canonical `main` 7cd24bc)
Merge history (no force, no squash): 7cd24bc <- merge of ENG `eng/carryover-on-des-main` @23fdc5d (contains 7da1b96) <- merge of ART `art/ground-placement` @7b18c81 (contains cbdfcd6 placeholders, 3042dfc grounded battle, 45de375 placement) <- DES layer (this commit). The withdrawn `integration/phaser-unified` @98bb823 and `des/carryover-on-unified` @7e1d588 are NOT ancestors of this branch (checked with `git merge-base --is-ancestor`); nothing was copied from them. Only conflict: `vite.config.ts` (ENG build block + ART `keep-rejected-art-out`, merged by hand; the e2e build is redirected with `HIRAYA_OUT_DIR`).
DES layer: (1) portraits: `<species>_p` canvas "?" textures drawn by `UIScene` (the SVG data URL rendered black in Phaser); `<species>_b` battlers stay ART's; (2) `src/test_tools.ts`: the sample battle route and the Demo-tame button exist only in `vite dev` and in the e2e build (`VITE_TEST_TOOLS=1`, built into `dist-e2e/`); `dist/` from `npm run build` has neither (`tests/unit/production_build.test.ts`, release gate in `tools/package_release.ts`); (3) canopy fade per unit time + test; (4) stalemate/encounter test diagnostics; (5) serve.ts malformed-URL crash fix; (6) `e2e/placement.mjs` (all eight species in front/mid/back x 4 screens: feet on the ground plane, art bottom on foot point, visible shadow, backdrop covers the whole screen incl. beneath the dock bar), journey steps for `_b`/`_p` textures and no rejected-art request. See docs/reviews/ENG_CARRYOVER_REVIEW.md.

Update (same day): ENG added `tools/release_gate.ts` (+ its own serve.ts malformed-URL fix) on `eng/carryover-on-des-main` @7084468; merged into this branch (ENG's `serve.ts`/`package_release.ts` taken in the conflict, DES's equivalent edits dropped). ENG's gate then failed on the DES side: `ApiClient.demoTame` kept the `/demo-tame` URL in the production bundle. Fixed in `src/net/api.ts` (the call exists only when `TEST_TOOLS`); `npm run gate` passes on `dist/`. Final: unit 138, integration 42 (3 runs), journey 43/43, layout 8/8, placement pass, CSP 5/5, gate pass.
