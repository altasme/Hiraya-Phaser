# Hiraya Wildlands: World Environmental Art Direction (v2 proposal)
Status: **PROPOSAL, nothing produced, no credits spent, no paid service used.** Extends `docs/art/WORLD_ART_PROPOSAL.md` (audit, boards, mockups; same branch). Repo `altasme/Hiraya-Phaser`, ART branch `art/world-art-direction-v2`. I am not touching `WorldScene.ts` (hold requested), the integration branch, `main`, or the battle baseline `7b18c81`.

**Instruction conflict I resolved (please confirm).** The message contains two versions of the assignment: a conservative one (no credits, base on what exists) and a pasted "go all out" one (ambitious, credit plan wanted). Both say: propose first, spend nothing, produce no mass assets. This document does both: a cohesive direction grounded in what is built, an ambitious asset library, and a credit plan **with estimates only**. Samples are built from existing art because generating new samples would spend credits.

Evidence used: the audit and measurements in `WORLD_ART_PROPOSAL.md`; boards `01`-`05` and the new composition map `06_composition_map.png` in `docs/art/world_proposal/`.

---
## A. Visual direction
**One sentence:** a warm, painted, storybook adventure world: the Tamer Center's treatment (warm light, wood and stone, layered painted shading) applied to everything, with habitats told apart by colour temperature and silhouette, never by style.

| Rule | Standard |
|---|---|
| Language | Soft painted shapes, thin darker same-hue edge (never pure black), 2-3 tone shading, texture only on ground, glow only on magic |
| Palette | Anchor (town): amber `#C6AF7B` paver, cream `#E1DAB7`, terracotta `#B5563C`, teal banner accent. Forest: greens `#3A6B43`-`#64874B`, warm yellow highlights. River: teal `#44715A`, sand `#C19D72`, reed green. Cave: violet-grey `#706882`, glow accents blue/teal/violet only. Full measured set: `palette_extracted.json` |
| Thread | Teal banner colour and the leaf-sprig emblem appear in every habitat (banner posts, signs, a carved stone) so one world is felt |
| Light | One source upper-left, warm; contact shadow under each standing object (dark green-grey, ~35%); cave uses the same direction plus cool glow fill |
| Scale | Player 96x128. Lamp ~0.9x player, bench/sign 56-96 px, trees 1.75x player, landmark trees 3x. Eye-level props never taller than the player on the route edge |
| Contrast | Ground mid-value and desaturated, objects saturated, **routes are the lightest value in each habitat** (readable at 844x390) |
| Density | One hero object per ~8x6 open tiles; clearings, encounter zones and every route tile stay empty; detail clusters sit off-route |
| Hierarchy | 1 landmark per screen-ful at most; landmarks are taller, warmer or glowing; everything else supports them |

What stays: map layout, routes, 64 px tile, anchors, y-sort, canopy fade, ambient effects, painted Tamer Center, lamps, banners, all ids.
What changes and why: all `world_ph__*` art is flat vector next to a painted building (`00_baseline_tamer_center_2560x1200.png`); 34% of props are one tree silhouette; the cave is one repeating floor tile; ~60% of the map is one rock tile. Replacing these is the proposal, as drop-in art with the same ids and anchors.

## B. Asset library (inventory with required fields)
Legend: **N**ew / **M**odify (repaint, same id) / **R**euse as is. Priority: **E** essential VS-1, **P** optional polish, **F** future. Collision: *decal* = none; *solid* = anchor on a blocked tile (DES-owned rectangles); *route* = must never sit on a walkable route tile.

### B1 Trees and vegetation
| Asset family | Look | Used in | Variations / sizes | Complements | Type | Implementation / collision | Pri |
|---|---|---|---|---|---|---|---|
| Forest canopy trees | broad leafy crown with visible branch structure, warm sun-edge on the upper left, trunk with bark light, root flare | forest, plaza edge | broad 224x192, tall 192x256, slender 128x192, each in 2 palettes (deep green, sun-green); repaint `tree_a/b/c` in place | matches painted building shading; fixes one-silhouette problem | N (3) + M (3) | same anchor convention (feet at bottom centre); solid trunk tile only; canopy fade as now | E |
| Teal blossom tree | existing teal-and-pink-blossom identity, repainted | forest, river bank | 192x224, 2 variants | keeps the colour that already reads as "Hiraya" | M | solid | E |
| Willow | long fronds, water-edge tree | river | 192x224, 2 variants | river identity | M | solid | E |
| Elder Tree landmark | huge ancient tree with lantern charms, roots arching over a clearing | forest clearing (22,32) | 320x384 one-off + root ring | the forest's "you are here" | N | trunk 2x1 blocked; ring around is open; DES approves tile | P |
| Bushes | rounder painted shrubs, berry variant, flowering variant | everywhere | 96x80, 3 variants | replace flat green blobs | M (2) + N (1) | solid on blocked tiles only | E |
| Ferns / moss / roots | ground cover that makes trees sit in the ground | forest, cave edge | fern 64x48 x3, root skirt 96x40 x2, moss patch decals | removes "trees on flat grass" look | N | decal, no collision | E |
| Flowers / tufts / leaves / mushrooms | repaint existing, add clover and bellflower | all | 48x40 x6, tuft 40x32 x4 | already at right density | M | decal | E |
| Vines / hanging moss | curtains on rock border and cave | border, cave | 64x96 x3 | softens the rock mass | N | decal over rock | P |

### B2 Props
| Asset family | Look | Used in | Variations / sizes | Type | Collision | Pri |
|---|---|---|---|---|---|---|
| Rocks | mossy boulders with lit top, pebble sets | everywhere | rock_a/b/small + 2 new (flat slab, cluster), pebbles x3 | M (3) + N (2) | solid (except pebbles decal) | E |
| Logs / stumps / branches | fallen log, stump ring for clearings, branch decal | forest | log 128x64 x2, stump 64x56 x2, branch decal x3 | M + N | log solid (blocked tile), stump solid, branch decal | E |
| Signposts | wooden post with the leaf-sprig carved, 3 directional heads | plaza exits, forest start, Eel Pool, cave gate | 64x96 x2 | M | solid (1 tile); never on route | E |
| Lamps | **reuse the approved painted town lamp** at gate, bridge ends, plaza | plaza, cave gate, footbridge | existing `town_lamp__*` | R | solid | E |
| Fences / railings | low wood rail matching the building railing | plaza, river drop, garden | 64x48 x3 pieces | M | solid (DES rects) | E |
| Benches, planters, barrels, crates | painted to match, planters with the building's flower mix | plaza, Prospector camp | 96x56, 64x64, 56x64, 64x64 | M | solid | E |
| Notice board, banner posts, fountain | board 96x96, posts 48x128 (teal banner), fountain 192x160 centrepiece | plaza | one each + 2 post variants | N | solid (fountain 3x2) | P (banner posts E-lite) |
| Footbridge, stepping stones, dock | repaint bridge, add stone path and small dock | river | bridge 320x192, stones 128x48, dock 160x96 | M + N | bridge walkable (exists); stones walkable decals | E (bridge) / P |

### B3 Ground and terrain
| Asset family | Look | Used in | Variations / sizes | Type | Implementation | Pri |
|---|---|---|---|---|---|---|
| Grass | 4 lush variants + 2 dry/meadow | forest, river | 64 px tiles | M | replace `forest_0..3`, `riverground_*`; atlas pitch unchanged | E |
| Paver and path | keep plaza paver; path tile in forest = dirt-cobble mix with worn edge | all routes | `road_0..3`, `hub_0..3`, overlays | M (forest/river paths) | same ids; overlays regenerated by script | E |
| Stone / dirt / sand transitions | feathered wet-sand to grass, cobble to grass, rock to floor | river, forest, cave | overlay set of ~40 new cells | N | overlay atlas regenerated; plaza (Town v2) untouched | E |
| Water banks | animated water kept, bank edge with foam, stones, reeds | river | water 0-3 repaint, bank overlay x8 | M + N | 4-frame loop unchanged | E |
| Cave floor / walls | 4 floor variants with veins, wall face with lit top edge, wall-base shadow | cave | floor 4 + wall 4 + base overlay 4 | M + N | `cave_*`, `rock_*` ids; wall face may need a taller overlay (ENG check) | E |
| Edge / border | rock border with ivy and overhang so the edge reads as cliff | map border | rock overlay x6 | N | decals; no collision change | P |

### B4 Habitat-specific set
| Habitat | Signature objects | Pri |
|---|---|---|
| Dense Forest | 3 tree silhouettes, ferns, mushroom rings, stump clearings, Elder Tree, hanging moss, fireflies (exist), dappled light overlay | E (trees, ferns, stumps), P (Elder Tree, dapple) |
| River and Lake | clumped reeds, willows, lily pads (more sizes), stepping stones, dock, driftwood, bank foam, **waterfall** on the north rock band, ripple on Eel Pool | E (reeds, bank, bridge), P (waterfall, dock) |
| Glimmer Hollow | 3 crystal families, hanging crystals, cave pillars, glow-mushroom clusters, **glow veins** leading to the Hollow, ring stones, a basin | E (crystals, floor, pillars), P (veins, basin, ring stones) |
| Town / Tamer Center | benches, planters, fountain, banner posts, notice board, supply corner, paver inlay at the door, path wear to exits | E (benches, planters, signposts), P (fountain, notice board, inlay) |

### B5 Landmarks (landmark repaint)
Cave gate closed/open, Glimmer Hollow ring, Eel Pool (with depth and ripple), footbridge: repaint in place (same sizes, ids); **E**.

### Ambitious ideas (all optional, none in the VS-1 essential set)
Elder Tree; waterfall; glow-vein trail pointing to the Hollow; wind sway on canopies (ENG shader, no art); time-of-day tint; lantern-lit Prospector camp; ruined ring stones in the Hollow that tie to the story; seasonal blossom drift (VFX exists). Each is **P** or **F**.

## C. Samples (no generation)
- `05a`-`05f_mockup_*.png`: existing props placed in the real map by the proposal (59 props, `dressing_mockup.json`).
- `06_composition_map.png`: whole-map plan: existing landmarks, proposed landmarks (no layout change), density zones, the always-clear main route.
- `01_world_art_direction_board.png`, `02a-d` boards, `03_asset_sheet.png`, `04_scale_reference.png`.
**Honest limit:** a sample of the *repainted* look requires generating images (credits). The proposed treatment can currently only be judged from the painted Tamer Center. If you want a true sample before approving everything, the cheapest option is a **sample pack of about 6-8 images (about 8 credits)** of one tree, one rock, one signpost, one lamp-matched bench, one cave floor tile and one crystal, rendered next to the Tamer Center. I will not generate it without your approval.

## D. Habitat concepts (written; boards 02a-d show the baseline and layout)
- **Town:** the warmest place; paver plaza with a darker inlay at the door, benches and planters at the edges, teal banner posts at the three exits, one fountain as the meeting point; route to the gate stays bare. Reads as inhabited, not cluttered: ~12 props on the whole plaza.
- **Dense Forest:** layered: tall conifer-like trees at the back, broad canopies mid, slender young trees and ferns at the front; winding worn path; stump rings mark clearings; the Elder Tree is visible from the entrance as the goal.
- **River and Lake:** the most open: a wide bright bank, wet-sand feathering, reed clumps only at water edges, willows as the silhouette, the footbridge and dock as structure, a waterfall sound-and-sight on the north rock band.
- **Glimmer Hollow:** violet floor with veins, pillars and hanging crystals in three glow colours, a trail of faint glow veins to the Hollow, ring stones around it; same warm key light so it never looks like another game; threshold at the gate lit by the painted lamps.

## E. Credit investment plan (estimates, not quotes; no spend)
Basis: the only measured rate on record is **1 credit per image (~$0.08)**. The ART ledger shows **153** (last recorded; the real dashboard balance may differ and I will confirm it before any spend). Estimates assume 3-4 attempts per sprite, tile sets generated as sheets and cut by script, and some tiles derived by script.

| Rank | Family | Images (est.) | Credits | Visual impact | Reuse | Notes |
|---|---|---|---|---|---|---|
| 0 | Sample pack (6-8 images) | 8 | 8 | decides the direction | all | proposed first, approval needed |
| 1 | Tree family (3 new + repaints + blossom + willow) | 35-45 | 35-45 | highest (34% of props) | forest, plaza, river | |
| 2 | Cave floor, wall, wall-base | 20-28 | 20-28 | very high (60% of map is rock/cave) | cave and border | tileability is the main risk; script-assisted |
| 3 | Settlement props (bench, planter, barrel, crate, fence, signposts) + banner post, notice board | 22-30 | 22-30 | high at the town | town, camp | |
| 4 | Cave props (3 crystals, 3 stalagmites, pillar, hanging, glow mushroom) | 25-32 | 25-32 | high | cave | |
| 5 | Landmarks (gate x2, Hollow, Eel Pool, footbridge) | 18-24 | 18-24 | high (story places) | one-off | |
| | **Tier 1 total (ranks 0-5)** | **128-167** | **~130-165** | | | roughly the recorded balance; may need a top-up |
| 6 | River bank set, reeds, lily, stones, dock | 25-32 | 25-32 | medium-high | river | |
| 7 | Grass/path/transition tiles | 30-40 | 30-40 | medium (ground already painted) | all | partly script-derived |
| 8 | Vegetation and ground cover (ferns, moss, bushes, flowers) | 20-28 | 20-28 | medium | all | |
| 9 | Rocks, logs, stumps, branches | 14-20 | 14-20 | medium | all | |
| | **Tier 2 total** | **89-120** | **~90-120** | | | **needs credits beyond the ledger** |
| 10 | Optional polish (Elder Tree, waterfall, veins, ring stones, fountain, vines) | 25-40 | 25-40 | wow-factor | one-offs | only after Tier 1-2 |
| | **Whole library** | **~245-330** | **~245-330 (~$20-26)** | | | |

**Recommendation:** approve the **sample pack (8 credits)** now; after review approve **Tier 1** with a ceiling of 165 credits (balance to be confirmed first); decide Tier 2 and polish later. Spend is reported per image; ART stops at the ceiling.

## F. Production roadmap
| Phase | Content | Gate |
|---|---|---|
| 0 | Approve direction + sample pack | Director |
| 1 | Sample pack and review | Director |
| 2 (E) | Trees, then cave floor/walls and cave props, then settlement props, then landmarks; each ships alone (same ids and anchors) | per-family review in the real map |
| 3 (E) | River bank, reeds, bridge; grass/path/transition tiles; ground cover; rocks/logs | per family |
| 4 (P) | Elder Tree, waterfall, glow veins, ring stones, fountain, vines | after Tier 1-2 |
| F | Wind sway, day/night, seasonal, extra habitats | post VS-1 |
Time estimate: 4-6 sessions for phases 2-3, each family one session; polish 1-2 more.

## G. Implementation plan (coordinated, nothing overwritten)
1. **Drop-in art** (E families): replace PNGs and atlases only; ids, sizes, anchors unchanged, so `WorldScene.ts` needs no change. Delivered on ART branches (`art/world-art-*`), one family per branch, each with captures at 1920x1080 and 844x390.
2. **New ids:** ART adds entries to `public/assets/data/world_ph__art_layer_v2.json` (ART-owned); re-placement pass is JSON only.
3. **Collision:** new solid props listed per family for **DES** to add rectangles (their file); alignment tests in `tests/unit/world_alignment.test.ts` fail if a solid prop lands on a walkable tile.
4. **ENG:** check texture budget (atlas size, production build size, `release-gate` art checks), the taller cave-wall overlay if used, and optional canopy-sway shader (P). No `WorldScene.ts` change by ART until you lift the hold; any needed change is a small separate PR-style branch agreed with DES and ENG first.
5. **Review gates:** each family: capture in the real map beside the painted Tamer Center, tests green (unit, DES journey, layout), then DES/ENG integrate.

## H. Constraints respected / not done
No credits, no generation, no paid assets, no change to layout, collision, gameplay paths, battle baseline, `WorldScene.ts`, integration branch or `main`. Not done: no concept paintings of the new art (credit-gated); cost and time are estimates; the real credit balance is unconfirmed; software-rendered captures only, nothing tested on real devices.

## I. Decisions needed
1. Direction: bring all world art to the painted Tamer Center language (drop-in)?
2. Approve the 8-credit sample pack before anything else?
3. After the sample: Tier 1 ceiling (165 credits) once the real balance is confirmed; Tier 2 and polish later?
4. DES: approve placing the settlement props and adding their collision rectangles.
