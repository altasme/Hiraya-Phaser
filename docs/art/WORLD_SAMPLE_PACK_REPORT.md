# World sample pack: report (ART)
Repo `altasme/Hiraya-Phaser`, ART branch `art/world-sample-pack` (on `art/world-art-direction-v2`). **Samples only: nothing is integrated into the game, no layout, collision, `WorldScene.ts`, battle baseline, integration branch or `main` was touched.** All files are under `docs/art/world_samples/`.

## 1. Credits
**Authorised: 8. Consumed: 8** (8 jobs, each `credits_debited: 1`, all completed; no retries, no extra generations). The Director's later VS-1 finalization message ("no additional credits without approval") arrived while the last jobs were already submitted; the total never exceeded the authorised 8 and nothing further has been or will be generated. Ledger with job ids and the exact prompts: `docs/art/world_samples/ledger.json`. Real dashboard balance not confirmed by me; on record before this pack: 153, so about 145 by the ledger.

| Job | Key | Job id | Raw output |
|---|---|---|---|
| 1 | tree_family | 0c91e356-86ca-4c37-b4e7-b6b7f39c4d4d | `raw/tree_family_0c91e3.png` |
| 2 | rock_formation | 7e0e6379-5fb1-44b3-9940-0fa8a50a7e6c | `raw/rock_formation_7e0e63.png` |
| 3 | signpost | 252726f5-5521-406e-b32a-33fdacd0a534 | `raw/signpost_252726.png` |
| 4 | bench | bd4942ee-512b-49ff-8614-49399b7f9669 | `raw/bench_bd4942.png` |
| 5 | cave_floor | bc4d8d45-bcaa-47cf-9b96-6805fad086fe | `raw/cave_floor_bc4d8d.png` |
| 6 | crystal | 35a0a92e-5b7a-45e5-8488-2b86a519a08b | `raw/crystal_35a0a9.png` |
| 7 | vegetation | 3fdf081c-515c-4cb6-99d4-e85383ae070d | `raw/vegetation_3fdf08.png` |
| 8 | river_prop (habitat prop: River and Lake) | ea653125-10f2-4ec6-a19a-92c660c7d7ec | `raw/river_prop_ea6531.png` |

Method: every job used the painted Tamer Center (`town_tamer_center__base_graded.png` on magenta) as the **style reference image** and a shared style/camera/negative prompt, so the set is one library. Each job is a sheet (1536x1024), which is why 8 credits gave **32 usable pieces**. Processing afterwards cost no credits (`process.py`: chroma-key, cut, resize to in-game size; cave floor made seamless by a half-offset blend).

## 2. The assets (`docs/art/world_samples/assets/`, manifest `manifest.json`)
Game size = pixels at the 64 px tile; `__native.png` = as generated.
| Sample | Pieces (game px) |
|---|---|
| 1 Forest tree family | `wsp_tree_family__broad` 193x224, `__conifer` 108x256, `__slender` 95x192 |
| 2 Rock formation | `wsp_rock_formation__hero` 160x153 (mossy arch of three boulders), `__small_a` 56x50, `__small_b` 64x79 |
| 3 Signpost | `wsp_signpost__single` 51x96, `__double` 64x112 (blank boards, teal leaf-sprig emblem) |
| 4 Bench | `wsp_bench__plain`, `__cushion` 96x69 |
| 5 Cave floor | `wsp_cave_floor__tile512.png`, `__tile64.png` (seamless) |
| 6 Cave crystals | `wsp_crystal__blue`, `__teal`, `__violet` 86x112 |
| 7 Vegetation | fern_a/b, bush_flowering, moss, flowers x3, tuft x2, leaf x4 |
| 8 River props | reeds_a/b, lily_pads, stepping_stones, driftwood |

## 3. Previews (`docs/art/world_samples/previews/`)
- `07_beside_tamer_center.png`: the Tamer Center and the samples at the same pixel scale.
- `08_before_after_by_asset.png`: existing placeholder vs sample, 12 pairs, same scale (each asset individually against the existing art).
- `09_asset_collection.png`: the whole collection together.
- `10_inworld_before_after.png`: **real game renders**, current vs sample pack, at the plaza beside the Tamer Center, the forest clearing, the river bank and the Glimmer Hollow. Method: a scratch build with the samples placed into copies of the placeholder atlases at the **same frame rectangles, ids and anchors** (so it shows what drop-in replacement looks like), plus the existing dressing-mockup placements for benches and signposts. The scratch edits were reverted; none are committed to game files.
- `11_inworld_hub_full.png`: the plaza render at full size.

## 4. Assessment against the Tamer Center benchmark
| Asset | Verdict | Notes |
|---|---|---|
| Tree family | **Production quality** | Clear step up; three distinct silhouettes from one painted family; scale fits the existing 192x224 frame. Needs the teal-blossom and willow members (the current teal tree identity disappears) and more palette variety (the three read as one yellow-green family) |
| Rock formation | **Production quality** | Hero arch is a landmark piece; small rocks good. Needs a few more shapes for density |
| Signpost | **Production quality** | Reads well; emblem is the world "thread". Slightly small at in-game size; may be drawn 15% larger |
| Bench | **Production quality** | Matches the building's timber and iron |
| Vegetation sheet | **Production quality** | Ferns, flowering bush, flowers, tufts all consistent; leaves very small |
| River props (habitat prop) | **Production quality** | Reeds, lily pads, stones, driftwood consistent; lily pads sit on a water patch that must be cut to the lily only if used on live water |
| Luminous crystals | **Blue and teal: production quality. Violet: not acceptable** | The violet cluster came out grey-white with dark violet base; needs a redo (1 credit) |
| Cave floor tile | **Needs rework** | Painted well and tiles after seamless blending, but the scale pattern is visibly repetitive in a large room, it is lighter and softer than the current cave and loses the dark wall contrast; needs 3-4 variants and a darker value pass |
Overall: 7 of 8 sample assets meet the standard (6 fully, crystals 2 of 3 colours); 1 needs rework (cave floor). Consistent perspective and lighting held across all eight jobs; outlines are soft painted edges as in the building.

## 5. Revised credit estimate for the remaining VS-1 environmental assets
The sheet method changes the estimate: **0.25 credits per usable piece** (8 credits, 32 pieces, 7 of 8 sheets accepted first time) against my earlier assumption of 3-4 images per sprite. Sample of one, so I add a 30-40% margin for tiles and landmarks, which are harder.
| Remaining work | Sheets / images (est.) |
|---|---|
| Trees: teal-blossom and willow families, palette variants | 3-4 |
| Cave: 4 floor variants (darker), wall face and base, pillars, stalagmites, hanging crystals, violet crystal redo, glow mushrooms | 10-14 |
| Settlement: planters, barrels, crates, fences, banner posts, notice board, fountain | 4-6 |
| Landmarks: gate closed/open, Glimmer Hollow ring, Eel Pool, footbridge | 6-9 |
| River bank and ground transitions, grass/path tiles | 8-12 |
| Ground cover and rocks extras | 2-3 |
| **VS-1 essential remaining** | **about 33-48 credits** |
| Optional polish (landmark tree, waterfall, glow veins, ring stones, vines) | about 8-14 |
So VS-1 essentials about 35-50 credits and 45-65 with polish (previous estimate for the whole library was 245-330). By the ledger that is within about 145 remaining, but the real balance must be confirmed first, and tile-ability and landmarks remain the risk.

## 6. Not done / limits
- Samples are not integrated into the game; the in-world preview is a scratch build (software-rendered), and the preview swaps sprites into placeholder frames, so trees overlap more than a re-placement pass would allow. No performance claim, no real-device test.
- No collision or placement work; new solid props would need DES rectangles.
- Cave floor and violet crystal need rework. No further generation without approval (and the Director's finalization message asks ART to defer optional artwork).
- Atlas size and production build size impact are not measured (ENG check when integrating).
- Cost figures are estimates.
