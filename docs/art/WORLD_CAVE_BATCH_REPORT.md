# Cave production batch E1-E4: report (ART)
Repo `altasme/Hiraya-Phaser`, ART branch `art/cave-production`, **based on DES candidate `4a8aca5`** (not the older be56189). Assets, scripts and review renders only. **Nothing is integrated into the game branch**; no layout, collision, gameplay, `WorldScene.ts` or battle-baseline change. Files: `docs/art/world_cave/`.

## 1. Credits
**Authorised: 12 (hard cap). Consumed: 7** (7 jobs, each `credits_debited` 1, all completed first time, no retries). **5 credits unspent; nothing further generated.** E5-E10 and polish not started. Ledger with job ids and exact prompts: `cave_ledger.json`.
| Job | Id | Output |
|---|---|---|
| floor | 6d38dbbf-8a25-47ff-b091-5859658b5474 | `raw/floor_6d38db.png` |
| wall | 3c7eb4ac-2229-4c67-937f-81ee4c6b7b30 | `raw/wall_3c7eb4.png` |
| props (3 stalagmites, 2 pillars) | a507167c-856c-424a-a154-a03a74a3bcda | `raw/props_a50716.png` |
| crystal_blue | 31a9c5f2-9043-4b46-bb34-11213d8f6e75 | `raw/crystal_blue_31a9c5.png` |
| crystal_teal | 98a9453b-eb3d-426e-b0c1-4aee149ddff4 | `raw/crystal_teal_98a945.png` |
| crystal_violet | ad70575f-5bdb-4e88-b6d6-e9b889aee822 | `raw/crystal_violet_ad7057.png` |
| ring (dormant + awakened) | a70c3757-5d31-47a5-a169-fdbff9c06c4b | `raw/ring_a70c37.png` |

## 2. What was made
One shared "visual language" in every prompt (cool blue-violet stone, deep shadow, upper-left light, faint teal mineral veins, faceted painted planes) and the painted Tamer Center as style reference. Processed assets: `assets/` (manifest `manifest.json`).
- **E1 floor**: painted dark cracked bedrock with teal veins. Not used as a repeating tile (it repeated visibly in test). The build composes a **continuous, non-repeating floor** from random patches (variance-preserving blend) with a smooth light pool around the ring that darkens toward the gate, and cuts it into one unique tile per cave cell (429 tiles). No tile edges, so no square brightness steps. `assets/cave_floor_composed.png`.
- **Cave wall**: periodic 8x8-tile rock texture (Moisan periodic decomposition; seam difference 33 to 7) used for rock cells y<=29.
- **E2**: stalagmites tall / mid / cluster, pillars full / broken (`cave_stalagmite_*`, `cave_pillar_*`).
- **E3**: crystals blue / teal / **violet** in S, M, L and wall-embedded (flipped for left walls); native, violet is unmistakably purple (the first processing keyed violet away as magenta; fixed with a border-flood key).
- **E4**: ring shrine, dormant and awakened; the awakened one replaces `world_ph__glimmer_hollow.png` (same 320x256 canvas).

## 3. In-game review (real game renders at game scale, software-rendered scratch builds)
- `H1_hollow_current_vs_cave_batch.png`: discovery ring, floor, approach
- `H2_walls_crystals_gate.png`: west and east walls, crystals, gate approach
- `H3_hollow_whole_area.png`: the whole Hollow, current vs new
- `captures/before_*`, `captures/after_*`: full 1920x1080 frames
Built by `build_cave.py` (reproducible in seconds from the assets); props keep their anchors, 16 extra crystal clusters were added on blocked rim tiles, colour-banded blue (west) / teal (middle) / violet (east).

## 4. Honest assessment
Good: floor reads as natural dark bedrock with no repetition or steps; walls, stalagmites, pillars, crystals and ring clearly belong together and to the Tamer Center's painted finish; crystals now emerge from rock; the ring is a real focal point.
Weaknesses:
- Crystals stand on small integrated rock chunks (not loose pebbles) rather than rising straight out of the floor; the wall-embedded variants are the most natural.
- Pillars are generated but **not placed** (no pillar position exists in the layout; needs a DES decision). Stalagmites replaced the old ones one-to-one.
- The ring is a raised stone dais drawn as a flat decal (as the old ring was); the player draws over its standing stones. A sort-layer version needs ENG/DES.
- The floor is now very dark (light pool and gradient are adjustable numbers in `build_cave.py`); the glow mushrooms (not in this batch) look weak against it and the gate, boulders and wall rim next to the gate (E5) are still the old placeholders. The wall texture is applied only to rows y<=29, so a visible change line exists where the cave rock meets the forest border rock.
- Magenta fringe is faint on violet piece bottoms.

## 5. Coordination needed (nothing done yet)
- **ENG, atlas / texture memory:** the terrain atlas grows from 544x272 (about 0.6 MB GPU) to **544x4488 (about 9.8 MB GPU, 4.6 MB PNG)** because of the 429 unique floor tiles; props atlas 1024x680 to 1024x1026. 4488 px tall exceeds 4096; to be validated on the Redmi 14C. Cheaper alternatives if it fails: a smaller floor region, or one painted floor image (needs a WorldScene change).
- **DES:** same prop positions, but stalagmites and crystals are larger and wall-embedded; confirm collision footprints; decide pillar placement and the 16 added crystal clusters (they sit on blocked tiles); confirm the ring decal vs a sort-layer ring.
- Integration is data and atlas only, after approval and DES/ENG review.

## 6. Not done
No integration, no E5-E10, no polish, no real-device or performance test (software-rendered). 5 credits remain from the authorisation, unused.
