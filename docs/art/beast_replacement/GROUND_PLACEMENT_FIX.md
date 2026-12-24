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
