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
Unit 89, real-server integration 42, `e2e/layout.mjs` 8 sizes, browser e2e `e2e/journey.mjs` 41 steps. All pass. Evidence: `e2e/out/*.png`, `e2e/out/layout/*.png`, `e2e/out/results.json`.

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

## Carry-over on the canonical base (2026-12-24, branch `des/carryover-on-unified`)
Base `98bb823` (ENG `integration/phaser-unified`; its `src/net/api.ts` is byte-identical to ENG's `5d0bae7`, so the single-flight token refresh is already there). Brought over: DES `7cd24bc` (merge, no conflicts except generated e2e screenshots and `beasts.ts`), ART's placeholder policy files taken verbatim from `81730ee` (`src/art/beast_placeholder.ts`, `src/art/beasts.ts`, its `battle_layout.test.ts`) plus ART's `keep-rejected-art-out` build plugin merged into ENG's `vite.config.ts`.
* Production and default builds draw neutral grey "?" silhouettes (battle, Collection, Formation, starter choice). M1 and Batch 1 load only in `vite dev` with `?beasts=m1|v2`; `dist/` contains neither folder (unit test + journey step).
* The sample-data battle route (`?scene=battle`) is now development-only; the layout check runs on the dev server. The sample strings are absent from the production bundle (unit test).
* Placeholder portraits are canvas textures (an SVG data URL rendered as a black square in Phaser).

### Stalemate / full-suite failures: findings
My first diagnostic version was itself broken (eager `created_at` query), which made the test fail 6 of 6 runs: not a real signal. After fixing it, over 8 full-suite runs three DIFFERENT failures appeared, each captured:
1. **Stalemate "defeat" (real, explained).** `{"round":40,"result":{"outcome":"defeat"},"enemy":[beast_ph_05 L7],"player":beast_ph_01 L30 hp 0/84 fainted,"settlement":"defeat","storedBeastHp":"0","diverged":0}`. A stored 9999 HP is clamped to the real maximum (84), the enemy is random, and a defend-only Beast can be worn down by round 40. That is a legitimate server DEFEAT (settlement and stored HP agree, no client/server divergence), so the test premise was wrong, not the server. Test now retries on fresh accounts (up to 8), requires every non-draw to be a real wipe with a matching settlement, and asserts the full draw rules on the first draw.
2. **"no encounter in 120 steps"** (capture test, 1 of 8 before the fix). Under load refused steps counted as steps. The helper now counts only accepted steps (up to 150) and, if it still fails, prints the last steps, habitat, stored position and pity counters. In 16 later full runs it did not recur, so a second cause is NOT ruled out.
3. **ENG's `security_scope` stack "not healthy: /health"** (1 of 8): a 30 s health wait under load. ENG's file; not changed by DES.

### Rebased on the canonical DES baseline (branch `des/placeholder-on-main`, base `7cd24bc`)
The director withdrew `integration/phaser-unified` (98bb823) and named DES `main` 7cd24bc as the baseline, so the carry-over above was redone on 7cd24bc: ART's placeholder files from `81730ee` (verbatim), `keep-rejected-art-out` build plugin (in this base's `vite.config.ts`), dev-only sample route, canvas "?" portraits, production-build test, stalemate/encounter test fixes. Animations: DES's first grounded-pose attempt (changed lunge/defeat/victory) was REVERTED after the director's correction (static battlers stay, no animation changes). Battlefield placement (feet on the ground plane, depth scale, contact shadows) belongs to ART's layout (`art/ground-placement` @ 45de375); DES does not carry a competing implementation. DES adds only an independent check, `e2e/placement.mjs` (all eight species in front/mid/back, 4 screen sizes: feet on the ground plane, art bottom on the foot point, a visible shadow under the feet), to run against whichever branch becomes canonical. Art files untouched, no credits spent.
