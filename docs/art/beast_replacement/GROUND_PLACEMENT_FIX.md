# Battle ground placement (director correction 2026-12-24)

**Supersedes `GROUNDED_POSE_DIRECTION.md`.** Static battlers stay. No walking poses, no new animation, no concept redesign, no art credits. The earlier idea of re-posing Glimmerbat and Sparkeel and its 16/28/42 credit estimate are **withdrawn**. The animation edits I had made (lunge, cast, victory) are **reverted** on this branch.

Criterion: every Beast looks like it belongs on the battlefield, in every formation position.

## Root cause (measured)
On DES main the backdrop was fitted to the whole screen, so the grass started at 47% of the screen height, which is 64% of the stage (the screen above the dock). The upper wing of the V stood at 54% of the stage: **above the horizon, in the bushes and tree line**. A Beast in that slot looked like it floated or hung in the trees. The apex and the lower wing were on grass.

## Fix
| File | Change |
|---|---|
| `src/art/battle_layout.ts` | new pure `fitBackdrop()` fits the backdrop to the **stage** and slides it so the horizon is at 36% of the stage (504 px of ground at 1080p instead of 280 px). `BACKDROP_HORIZON = 0.47` measured on the forest backdrop. `layoutBattle` takes `groundTop` and rejects any layout with a foot point above the horizon plus 4% of the stage. |
| `src/battle/BattleScene.ts` | uses `fitBackdrop` and passes the horizon to the layout. Contact shadows: a soft wide ellipse plus a darker core under the feet, sized from the ground footprint (`min(width, 1.15 x height)`). The shadow stays under a defeated Beast and fades with it. |
| `tests/unit/battle_layout.test.ts` | +37 tests: all eight species, three rows, both sides, 12 screens, 3 art sets. |

Unchanged and already right: the lowest visible pixel of the battler stands on the foot point; depth sort by foot y; perspective (upper wing 0.93, apex 1.0, lower wing 1.07), which the tests now check grows with foot y.
`src/art/BattleArt.ts` (my older renderer) is dead code on DES main and carries only the shadow change from the previous commit.

## Evidence
- `tsc` clean; unit 118/118; DES `e2e/journey.mjs` 41/41; `e2e/layout.mjs` passes at 8 sizes; production build ok.
- Per screen, the unit tests assert: backdrop covers the stage; every foot point is below the horizon; sprite bottom equals foot point; upper wing < apex < lower wing in both foot y and scale; nothing leaves the stage.
- Live captures (software render) in `docs/art/captures/ground_placement/`. `all_positions_sheet_1920.jpg` is 8 shots in which each of the eight species stands in front, mid and back. Also 1920x1080, 1280x720, 844x390. Species were swapped into the live battle by script (`setView`), so HP text reads `undefined` in those shots; that is a script artifact.

## Not done
- Beast art is still the grey placeholder (0 of 8 approved); foot contact of real artwork cannot be judged yet.
- Only the forest backdrop exists; `BACKDROP_HORIZON` must be re-measured per backdrop (move to habitat data when more exist).
- The backdrop no longer shows under the dock bar (dark dock colour instead). Cosmetic; DES owns the dock.
- Software-rendered captures only; no performance claim.

---
# Handoff addendum (after director review 2026-12-24: "approved in principle")
Static battlers stay; this is ground placement, perspective, scale and contact shadows only. No art generated, no credits spent.

## 1. Backdrop disappearing under the dock bar: investigated and fixed
Cause: the backdrop is now fitted to the stage (screen above the dock) and ends at about 856 px at 1080p. Below it the canvas is bare black, and DES's dock bar is 88% opaque, so the dock turned plain dark instead of showing the backdrop through it (as it did before my change).
Fix (`src/battle/BattleScene.ts`): a second copy of the backdrop, fitted to the whole screen as DES had it, sits behind (depth -1) the stage-fitted one. The stage looks as in the approved captures; the dock looks as before. The seam is covered by the dock's gold top line. Verified in the gameplay captures below.

## 2. Final captures from normal gameplay (no species swapping)
Real battles started through the UI (guest account, NPC challenge, Fight). Only the player's roster was set in the database so all eight species appear in the player's front, mid and back slots. Files are in `docs/art/captures/ground_placement/gameplay/`:
| Roster (front / mid / back) | Captures |
|---|---|
| A: Sprigdeer / Mudhorn / Hoodfang | 1920x1080, 1280x720, 844x390, at the start and after two real attacks |
| B: Sailback / Sparkeel / Scalewall | 1920x1080 start and mid |
| C: Stinkbloom / Glimmerbat / Sprigdeer | 1920x1080 start and mid |
Enemy side in these runs: the NPC's own team. Foot positions were logged per run: the mid row is always above the front row, the back row below, all below the horizon. Software render only; the Beasts are grey placeholders. The earlier species-swap sheet (`all_positions_sheet_1920.jpg`) is supplementary only.

## 3. Compatibility with the canonical base
- Canonical base DES `main` is still `7cd24bc62ffd9527def4d10ab7e8f5fa0a4d693b` (fetched just before this commit).
- Merge check: `git merge-tree --write-tree origin/main art/ground-placement` returned a clean tree, no conflicts.
- Checks on the branch: `tsc` clean, unit 118/118, DES `e2e/journey.mjs` 41/41, `e2e/layout.mjs` pass, production build has no `assets/beasts*`.
- DES's own integration confirmation is still PENDING (requested by message). Not merged anywhere. Do not treat as merged.
- ENG's scratch merge of `cbdfcd6` with its carry-over conflicted only in `vite.config.ts`; this chain does not touch that file after `cbdfcd6`.
- `e2e/out/*` screenshots are regenerated by DES's e2e; this commit restores them to main's versions so the diff is code and docs only.

## 4. Exact commits and dependency chain (merge in this order)
`main 7cd24bc` (DES, canonical) <- `cbdfcd6` (placeholders, `art/placeholder-on-des-main`) <- `3042dfc` (shadows and proposal docs, `art/grounded-battle`) <- `45de375` (ground placement) <- the tip of `art/ground-placement` (dock backdrop fix and this addendum). `git log --oneline origin/main..origin/art/ground-placement` lists them.
`art/phaser-migration` (older DOM-panel line) is NOT part of this chain and must not be merged.
Files touched by the chain: `src/art/beast_placeholder.ts`, `src/art/beasts.ts`, `vite.config.ts`, `src/art/battle_layout.ts`, `src/battle/BattleScene.ts`, `src/art/BattleArt.ts` (dead code on main; shadow only), `tests/unit/battle_layout.test.ts`, docs and captures.

## Not done
No DES confirmation yet; no performance measurement; placeholders only; the horizon constant is per backdrop and only the forest backdrop exists.
