# Hiraya Wildlands VS-1: First Playable World Visual Design Proposal (ART)
Status: PROPOSAL for Director approval. **No production started, no credits spent, nothing generated.** Repo `altasme/Hiraya-Phaser`, branch `art/world-art-proposal`, built on `art/vs1-world-fixes` (which contains DES `des/integration-on-main` 9d099fd). Boards are in `docs/art/world_proposal/`. Battle baseline `7b18c81` untouched.

## 0. The finding in one paragraph
The world has two art styles. The **Tamer Center, its lamps and banners are painted** (warm light, wood, stone, layered shading). **Everything else in the map is flat, outlined vector placeholder art** (`world_ph__*`, status "PLACEHOLDER (PH_), procedural, 0 credits; replace images, keep ids, sizes, anchors"). The gap is visible the moment the Tamer stands at the door (`00_baseline_tamer_center_2560x1200.png`). Layout, scale, anchors, depth sorting, collision and ambient effects already work. So the proposal is **not a new style and not a new engine path**: it is to bring every prop and tile up to the Tamer Center's painted treatment, as **drop-in replacements with the same ids, sizes and anchors**, plus a small set of new props. Nothing in `WorldScene.ts` has to change for the replacement.

## 1. Audit (what exists, measured from the build)
| Area | Facts (source) |
|---|---|
| Map | 96x70 tiles at 64 px; ~60% of the area is one rock tile (border and cave mass); art layer `public/assets/data/world_ph__art_layer_v2.json` |
| Props | 1,200 placed from 37 sprites; 412 are trees; 239 rocks/stalagmites; 170 tufts; 7 settlement props exist and were placed **0 times** (barrel, bench, crate, fence, lantern_post, planter, signpost) |
| Trees | `tree_a/b/c` are **one silhouette** (round double crown) in three recolours, 192x224; one willow (7 uses). 34% of all props are one shape |
| Ground | 8 classes x 4 variants (64 px) in `world_ph__terrain_atlas.png`; 316 overlay cells (edge feathering) in `world_ph__overlay_atlas.png`; the plaza uses the painted Town v2 ground |
| Landmarks | Tamer Center (painted, layered `town_tamer_center__*`), cave gate closed/open, footbridge, Eel Pool, Glimmer Hollow (all placeholder style) |
| Characters | player and NPCs 96x128, feet anchor (48,122) at tile centre |
| Light / depth | y-sort by anchor; canopy fade; contact shadows baked in props; ambient zones: fireflies, leaves, water sparkle, cave motes, hub dust |
| Palettes | measured in `docs/art/world_proposal/palette_extracted.json` and shown on board 01 |

What is good and stays: layout and routes, tile size, anchors, y-sorting, canopy fade, ambient effects, the three-habitat colour split, the painted Tamer Center, the approved painted lamps and banners, all existing ids.

## 2. Direction (summary; full board: `01_world_art_direction_board.png`)
- **One light, upper-left, warm.** Soft contact shadow under every standing object.
- **Painted look from the Tamer Center:** thin same-hue darker edge (no pure black outline), 2-3 tone shading, texture only on the ground.
- **Warm anchor, cool habitats:** plaza warm; forest living greens with warm highlights; river teal, sand and reed green; cave violet-grey with one cool glow family (blue/teal/violet). The teal banner colour appears in every habitat as the thread.
- **Scale:** player 96x128; lamp ~0.9 player; benches/signs 56-96 px; trees 1.75x player; no standing prop on the path tile itself.
- **Contrast:** ground mid-value and desaturated, objects carry saturation, paths are the lightest value (readable at 844x390).
- **Density:** about one hero object per 8x6 open tiles; clearings and encounter areas stay open.

## 3. Habitat identities
- **Dense Forest** (lush, inviting): three tree silhouettes (tall, broad, slender) instead of one; root and fern skirts so trees sit in the ground; stump/log rings mark clearings; mushroom and flower drifts; dappled-light overlay.
- **River and Lake** (fresh, open): wet-sand to grass transition (the sand is a hard-edged slab now), clumped reeds, willows on the bank, driftwood, stepping stones, depth and ripple on the Eel Pool.
- **Cave / Glimmer Hollow** (mysterious, magical): 3-4 floor variants with vein and crack overlays, wall faces with a lit top edge so rock reads as wall, pillars and hanging crystals, glow veins leading toward the Hollow; same light direction as the world, cool fill from glows.
- **Tamer Center surroundings:** darker paver inlay around the entrance, exit paths worn into the plaza, banner posts at the three exits, notice board, a plaza centrepiece.

## 4. Asset and Prop Inventory
| Category | Existing assets (audit) | Proposed additions | Replacement needed? |
|---|---|---|---|
| Trees | 4 sprites (a/b/c same silhouette, willow); 419 placed | 3 new silhouettes (conifer 192x256, broad 224x192, young 128x192), root skirt, fern cluster; repaint the 4 | **Yes** (style and variety) |
| Vegetation | bush_a, bush_berry, tuft, 4 flower sets, leaves, lily | fern clusters, moss patches, bank grass clumps | **Yes** (repaint, same ids) |
| Ground tiles | 8 classes x 4 variants, 316 overlays | cave floor 4 variants + veins, wet-sand transition, wall-base shading | **Yes** (cave and river first); plaza ground stays |
| Rocks | rock_a/b/small, pebbles, puddle (239 incl. stalagmites) | driftwood, stepping stones, cave pillar | **Yes** (repaint) |
| Water props | reeds_a/b, lily, Eel Pool decal, footbridge | reed clumps, floating leaves, pool ripple | Eel Pool and footbridge **yes**; reeds yes |
| Cave props | 3 crystals, 3 stalagmites, glow mushroom, gate open/closed, Hollow | hanging crystal cluster, cave pillar, glow veins | **Yes** (repaint); gate and Hollow yes |
| Architecture | painted Tamer Center, painted lamp and banner | banner posts for exits, notice board, fountain/centrepiece | **No** for the building; additions only |
| Environmental details | barrel, bench, crate, fence, planter, signpost, lantern_post (0 uses); stump, log, mushrooms | none needed beyond the above; **place the 7 unused props now** | **Yes** (repaint to match); place now |

## 5. Boards and mockups (all real captures, no new art)
| Deliverable | File |
|---|---|
| 1 World Art Direction Board | `docs/art/world_proposal/01_world_art_direction_board.png` |
| 2 Environment Concept Boards (forest, river, cave and Hollow, Tamer Center) | `02a..02d_concept_board_*.png` |
| 3 Inventory | section 4 above |
| 4 Asset Sheet (existing library + proposed new) and scale reference | `03_asset_sheet.png`, `04_scale_reference.png` |
| 5 Dressing mockups in the real map (hub, forest path, clearing, Eel Pool, cave gate, Hollow) | `05a..05f_mockup_*.png`; placement data `world_ph__art_layer_v2__dressing_mockup.json` (59 props, not wired into the game) |
| 6 Production plan | section 6 |

**Honest limits of these boards.** I cannot show concept paintings of the proposed new or repainted art without generating images, which needs credits. The boards therefore show (a) the real current game, (b) the proposed layout and dressing using *existing* props, and (c) written, dimensioned specs for what changes. The mockups also prove the point of section 0: the existing flat benches, lamp, signpost and crates look cheaper next to the painted building, so placing them is only worth it together with the repaint. In the mockups the placeholder lamp at the cave gate should be the approved painted lamp (`town_lamp__on.png`), which exists.

## 6. Production plan (needs approval; nothing started)
| Item | Quantity | Size / format | Reuse | Notes |
|---|---|---|---|---|
| Repaint of existing props, same ids/anchors | 37 sprites | as listed (e.g. tree 192x224, anchor 96,206), PNG packed into `world_ph__props_atlas.png` | all reusable | drop-in, no code change |
| New props | 12 (3 trees, root skirt, fern, driftwood, stepping stones, cave pillar, hanging crystal, notice board, fountain, banner post) | 48x128 to 224x192 | reusable | new ids need entries in the art layer (ART-owned) |
| Terrain | 8 classes x 4 variants = 32 tiles + cave floor extra 4 + wet-sand/wall-base overlays | 64 px, 68 px pitch atlas | tile atlas | overlays regenerated by script from the new tiles |
| Landmarks | repaint 4 (gate closed/open, Eel Pool, footbridge, Hollow = 5 files) | existing sizes | unique | Tamer Center kept |
| Re-placement pass | 1,200 props re-dressed: tree-family mix, clearings, settlement set | art layer JSON | n/a | collision stays DES-owned |

**Sequence:** (1) Cave floor, wall and Hollow set (biggest style gap, smallest scope); (2) tree family; (3) river bank set and Eel Pool; (4) settlement props and Tamer Center surroundings; (5) remaining repaints and the full re-placement pass. Each step is shippable on its own because ids and anchors do not change.

**Integration needs:** none for repaint (same ids, sizes and anchors). New ids: ART edits the art layer. New solid props: DES adds collision rectangles (list per step). ENG: none, apart from the asset budget check (production build size) and `release-gate` art checks.

**Effort and cost (estimate, not a quote).** Credits measured earlier: 1 credit per image (about $0.08); last ledger entry 153, current balance unknown to me. For about 55 sprites plus about 40 tiles and overlays at 3-5 attempts each, I expect roughly 250-450 images, so roughly 250-450 credits (about $20-36). Time: 4-6 working sessions for steps 1-5, one per step. **Zero-credit option:** a scripted pass over the existing sprites (shading gradient, softer outline colour, contact shadow, palette alignment) is free and quick (1-2 sessions) but will not reach the painted look; I would recommend it only as a stop-gap.

## 7. Decisions needed
1. Approve the direction (bring all world art to the painted Tamer Center treatment, drop-in, same ids)? 
2. Approve the production scope and sequence above, or only step 1 (cave) as a pilot?
3. Credits: approve a ceiling (suggest a pilot of the cave set first), or choose the zero-credit stop-gap.
4. DES: approve placing the 7 unused settlement props and the new collision rectangles they need.

## 8. Not done / not verified
- No production, no generation, no credits. Concept paintings of new assets do not exist yet.
- The mockups are software-rendered captures of a scratch build; the mockup placement is not wired into the game and its collision is not updated.
- Cost and time figures are estimates. Real-device and performance behaviour of larger atlases is not tested.
