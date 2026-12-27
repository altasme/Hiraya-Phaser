# World layout plan, response to QA world design report (2026-12-27)

Status: **PROPOSED mockup and plan only.** Nothing here is applied. No change to `region_ph_01.json`, no collision change, no new art, no credits. Source: QA `docs/qa/world_design_2026-12-27/QA_WORLD_DESIGN.md` (QA branch `claude/sleepy-johnson-94tfy2` 7d06b3a). Mockup: `docs/design/world_layout_plan_2026-12-27.jpg` is hand-drawn overlays on QA's `map.jpg` (96x70 tiles, 16.7 px per tile). It shows intent and rough position, it is NOT tile-accurate.

## Rules this plan keeps
- The three **habitat zones stay exactly as they are** (forest `[10,24,30,13]`, `[10,37,7,32]`; river `[60,24,28,13]` + four lower rects; cave `[33,0,30,24]`), so spawn-to-habitat distance stays at today's **29-32 steps**. Nothing moves closer or further.
- Frozen items stay: Hollow ring stones (47,4), (49,4) non-solid; corrected sign/bench placements; battle baseline `7b18c81`.
- **Any new or moved collision rectangle needs the Director's typed approval.** Items below are tagged `ART-only` (non-solid decals, no collision), `UI` or `COLLISION` (needs approval).
- Every `COLLISION` item is checked with `docs/reviews/art_layer_check.py` (reachability, key tiles) and the `step_equivalence` test before it can merge. Placeholder names stay `PH_`. No GameLabStudio credits without the Director's typed approval.

## Findings and proposals
| QA # | Proposal | Type | Owner | Checks |
|---|---|---|---|---|
| 2 Encounter cues | Mark every encounter area with a repeated, readable ground cue **inside the zone rectangles only**: tall-grass patches (forest), reeds with ripples (river banks), glow-moss and sparkle (cave). 3-6 clusters per zone (yellow boxes "2" on the mockup), denser toward the zone core so the edge reads. First time the Tamer steps into a zone, a one-line toast: "Wild Beasts live in tall grass." / "...by the water." / "...in the dark." (new copy, `PH_`, DES writes it). | decals `ART-only` + UI copy | ART + DES | decals non-solid: layer checker 0 key-tile covers, reachable count unchanged |
| 3 River | Replace three separate water rectangles with **one meandering channel**, 3-4 tiles wide, from the north wall (x~70, y 24) to the south wall (x~66, y 68), with sand/reed banks on both sides, and **three fords** (wooden bridge or shallow stones, walkable) at about (69,36), (73,47), (70,59) so the east bank stays reachable. Existing pond may stay as a side lake. | `COLLISION` (water cells change) + ART tiles | DES layout, ART tiles | needs Director approval; reachability: every walkable tile still connected, east bank reachable only via fords; zone rects unchanged |
| 4 Empty areas | (a) Bottom-right sand rectangle (about x 74-88, y 60-70): shore camp: driftwood, a boat, reeds, boulders, a small fire ring. (b) Far-left bare strip (x 10-16): wildflower drifts, a fence line, stump seats, a small orchard grove. Mostly non-solid; at most 3-4 small solid props per area. | `ART-only` plus optional small `COLLISION` | ART props, DES placement | each solid prop is listed with its tiles for approval |
| 5 Town | Give the plaza landmarks to navigate by: two cottages (PH_ homes) either side of the north plaza, a well or statue on the main axis, market stalls and a notice board near the Tamer Center. Keep the main path width and the Warden/gate approach clear. | `COLLISION` (building footprints) + ART | DES layout, ART sprites | footprints <= 5x4 tiles each; approval + reachability + step_equivalence |
| 6 Cave | Turn the flat floor into a **winding route** from the gate to the Hollow, with two glow pools, rock clusters that shape the route, and floor variation (two or three floor tiles, not one). Ring stones, gate (45,24) and Hollow trigger unchanged. | `COLLISION` (rock clusters) + ART floor | DES route, ART floor | route length from gate to Hollow within +-5 steps of today's; approval |
| 8 Paths | Reduce the web of jagged paths to **three clean main routes, 2 tiles wide**: spawn to the gate (north axis), spawn to the forest (west), spawn to the river (east), with side trails ending in a destination (bench, sign, view) instead of an unexplained paved patch. | `ART-only` (path decals/tiles) | ART + DES | non-solid; layer checker |

## Order (suggested to QA)
1. `ART-only` first: encounter cues (2), paths (8), empty-area decor (4). No approval needed beyond the standing ones, quick to verify.
2. Then the items needing the Director's approval: river (3), town landmarks (5), cave route (6). DES would deliver tile-accurate rectangles and a reachability report with each, applied only after the typed approval.

## Not done
- No tile-accurate layout, no region data edit, no art. This is a plan.
- Findings 1, 7 and 9 are ENG / ART items and not covered here.
- Nothing has been reviewed by the Director.
