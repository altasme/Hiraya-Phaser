# World environment integration pass: composition mockups and production plan (ART)
Proposal only. **No credits spent, nothing generated, nothing integrated.** Base: DES candidate `be56189`. Layout, prop anchor positions, collision, gameplay and `WorldScene.ts` are unchanged; the frozen battle baseline is untouched.

## 1. What the mockups are (and are not)
All proposed renders are real game renders of a **scratch build** made by `docs/art/world_composition/build_composition.py`. It reads the current art layer and **keeps every prop at its exact position**, then only (a) swaps the sprite from the approved sample pack, (b) uses free recolours/flips of that pack, (c) adds decals and a few supplements. `art_layer_proposed.json` is the resulting data. The script needs the sample-pack assets from branch `art/world-sample-pack` (d94cb3f) checked out into `docs/art/`. Software-rendered (SwiftShader): no performance claim.
Boards (all in `docs/art/world_composition/`):
- `A_current_vs_proposed_plaza_forest.png`: plaza, forest path, forest clearing
- `B_current_vs_proposed_river_gate.png`: river bank, Warden gate
- `C_current_vs_proposed_hollow.png`: Hollow floor and discovery ring
- `D_world_overview_current_vs_proposed.png`: all four areas connected, whole map
- `captures/before_*.png`, `captures/after_*.png`: the individual 1920x1080 frames

## 2. What changed per area (retain / replace / supplement)
| Area | Retained | Replaced | Supplemented |
|---|---|---|---|
| Plaza | Tamer Center, lamps, paving, all prop positions | the round placeholder trees at the plaza edge become the bright sun-green broad and slender sample trees; bush/rock placeholders | 2 benches and a double signpost on paver edges, off the walking line (DES to give them collision or keep them decorative) |
| Dense Forest | tree positions (layout owner DES) | 3 placeholder trees become 10 tree variants (3 silhouettes x sun / dark forest / teal / moss palettes) chosen by depth: slender and small near routes, tall and dark in the interior, teal pockets; bushes and rocks | about 14% of crowded interior trees become a flowering bush or hero rock (cluster break-up); ferns and moss at tree bases (decals); flower drifts in the clearing |
| River and Lake | water, banks, Eel Pool | reeds, lily pads, logs, rocks | teal and moss trees and willow-green slender trees along the bank (different from the forest); stepping stones, driftwood, framing reeds only at the water edge |
| Glimmer Hollow | layout, ring, glow mushrooms | cave floor tiles become 4 darker variants, darker with distance from the ring; stalagmite stand-ins; crystals with their colours separated | crystal clusters grow out of the wall line, banded blue / teal / violet |

Tree counts are about the same as now (plaza 85 to 83, forest 211 to 206, river 109 to 104) so **density is not raised**; the change is variety and depth. Props overall 1199 to 1328 (mostly decals).

## 3. Your five points, answered honestly
1. **Tree palette.** Done as a free recolour of the three sample trees: sun green, deep forest green, teal, moss; broad / conifer / slender; small, medium and large. The variants read as distinct in boards A, B and D. Weak spot: recolours share one leaf pattern, so a native teal-blossom tree and willow would be better (asset E6).
2. **Cave floor.** *Not solved.* The recolour gives darker variants and a darkness gradient away from the ring, but the result **shows square brightness steps between tiles and has lost the detail** of the current floor (board C). The generated floor is too flat to carry a dark cave. This is a real gap: it needs a purpose-made set (E1), generated with matched edges.
3. **Violet crystal.** Fixed for the mockup by shifting the blue crystal to violet; violet now reads clearly against blue and teal. Production version should be a native violet without the baked grey base (E3).
4. **Scale and density.** Checked against the 96x128 player and 64 px tile: broad trees 224 px, large conifers 300 px, slender 150-196, crystals 84-150, benches 96x69. Trees keep the original anchors, so trunk footprints and collision stay where they are. Two things need DES: the large conifers are about 30% taller than the old trees and overlap the plaza approach (players fade through via the existing canopy fade; confirm), and stepping stones on the river bank sit near the walking line (decals, not solid).
5. **Cohesion.** Same painted source as the building (style reference), same lighting direction; recolours stay inside the sample palette. Still visibly brighter and more yellow-green than the Tamer Center and the current terrain; a global grade (about -8% saturation, warmer shadow) would close this and is proposed as a free post-process (ENG).

## 4. Asset gaps that genuinely prevent the look
Everything else uses the existing sample pack. Costs use the measured rate of **1 credit per sheet of about 4 pieces**, plus 25% for retries. Real balance unconfirmed (ledger says about 145).

### Essential: finish the VS-1 playable world
| ID | Asset | Habitat | In-game size | Purpose | Deco / solid | Credits |
|---|---|---|---|---|---|---|
| E1 | Cave floor set: 4 dark variants with matched edges, plus rim transition tiles | Glimmer Hollow | 64 px tiles | natural, non-repeating dark floor | floor | 3-4 |
| E2 | Cave wall face and base, 3 stalagmite shapes, 2 pillars | Cave, gate corridor | 96x128, 64x96 | real rock rim, replaces stand-ins | solid | 2-3 |
| E3 | Crystals with no baked base: blue, teal, native violet; S/M/L; wall-embedded variant | Cave | 84-150 px tall | colour identity, emerge from terrain | solid | 2-3 |
| E4 | Discovery ring centrepiece: stone ring with glow | Hollow | 192x128 | focal point of the area | decorative | 1-2 |
| E5 | Warden gate, closed and open | Forest/cave border | 192x128 | clear gate state | solid | 2 |
| E6 | Native teal-blossom tree, willow, dark forest broad and pine, fallen log, stump, mushroom cluster | Forest, River | 150-300 px | real tree identities, supporting details | trees solid, rest decor | 3 |
| E7 | Shore edge: grass to water transition tiles, footbridge | River and Lake | 64 px tiles, 192x96 | natural water edges | floor / decorative | 3-4 |
| E8 | Ground transitions: paver to grass, path edges, dirt path | Plaza to forest, all | 64 px tiles | soft plaza-to-forest transition | floor | 3 |
| E9 | Plaza dressing: planters, barrels, crates, notice board, fence | Plaza | 56-96 px | organized, lived-in plaza | planters/crates solid | 2 |
| E10 | Eel Pool landmark (pool with rim and reeds) | River | 160x112 | landmark | solid | 1-2 |
**Essential total: 22-27 credits, about 30-34 with retries.** (Earlier estimate 33-48.)

### Improvements to existing assets
| ID | Item | Credits |
|---|---|---|
| I1 | Enlarge signposts and benches about 15% | 0 (reprocess) |
| I2 | Global colour grade toward the Tamer Center | 0 (ENG, post-process) |
| I3 | Soft ground shadow under trees, rocks and props, matching the building's shadow | 0 (decals) or 1 (painted set) |
| I4 | Replace the recoloured trees by native ones | covered by E6 |
| I5 | Glow mushrooms painted at sample quality | 1 |
| I6 | Moss / leaf-litter ground decals | 1 |
**Total 0-3 credits.**

### Optional environmental polish (deferred, not requested)
| ID | Asset | Habitat | Credits |
|---|---|---|---|
| P1 | Landmark old tree at the forest heart | Forest | 1-2 |
| P2 | Cave glow veins, hanging vines, underground stream | Cave | 3 |
| P3 | Ruined stone markers around the gate | Forest/cave | 2 |
| P4 | Ambient sprites: fireflies, drifting leaves, light shafts | all | 2 |
| P5 | Flowering meadow patches and lakeside bloom set | Forest, River | 2 |
**Total about 10-12 credits.**

**Whole plan about 40-50 credits.** Recommended first authorization if you approve: **E1, E3, E2, E4** (the cave, which is the weakest area, about 9-12 credits), judged on one more preview before anything else.

## 5. Coordination
- **DES:** same positions, but sprites change size; confirm collision footprints for the large conifers, plaza benches and signposts, and the stepping-stone placement. No layout change proposed.
- **ENG:** atlas grows from 1024x680 to 1024x1902 (about 2.8x pixels) in this mockup; check texture memory and the Redmi 14C. Terrain atlas change is within the existing slots.
- Integration would be one ART branch, data and atlas only, after DES/ENG approval.

## 6. Not done
- No generation. The cave floor is not solved. Recolours are stand-ins. No real-device or performance test. Mockups are software-rendered scratch builds. No DES review yet. Cost figures are estimates from one pack.
