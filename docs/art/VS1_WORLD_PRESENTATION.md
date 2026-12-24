# VS-1 world presentation pass (ART)
Repo `altasme/Hiraya-Phaser`, branch `art/vs1-world-fixes`, on top of DES `des/integration-on-main` 9d099fd (merged in). Client-only, no new art, no credits, battle baseline 7b18c81 untouched.

| Directive item | Change | File | Evidence |
|---|---|---|---|
| 2 Habitats identifiable | Large habitat banner fades in when the Tamer enters Forest / River and Lake / Cave, plus the small top label | `src/scenes/WorldScene.ts` | `captures/vs1_world/habitat_banner_*.jpg` |
| 3 Clean names | `PH_` placeholder prefix removed from the habitat label/banner and from "Talk:", "Investigate:" and "defeated" prompts (`plainName`). Names in the data files are unchanged (DES owns them); other screens still show them | `src/data/names.ts`, `WorldScene.ts` | prompts in `npc_marker_scout.jpg`, `eel_pool_ring.jpg` |
| 4 Collision alignment | 11 solid props (bushes, stump, log, crystal) were drawn on walkable tiles, so the Tamer walked through them; moved onto the adjacent blocked tile (10) or removed (1). New tile-by-tile tests: water/rock never walkable, roads/bridges/cave floor never blocked, map border is a wall, no solid prop on a walkable tile | `public/assets/data/world_ph__art_layer_v2.json`, `tests/unit/world_alignment.test.ts` | tests |
| 5 Clarity of gate, discovery points, NPCs, door | Bobbing gold "!" over every Tamer who can be talked to (gone when defeated); pulsing gold ring on the Tamer Center door tile and on every available discovery point. Procedural shapes, no new art | `WorldScene.ts` | `hub_door_ring`, `warden_gate_marker`, `eel_pool_ring`, `npc_marker_scout` |
| 8 Mobile | Same markers, banner and prompts checked at 844x390 with the D-pad | | `phone_*.jpg` |

## Tests
Unit 152/152 (new: 6 alignment tests, 8 reachability tests). DES e2e: journey 89/89, layout pass, placement pass. `tsc`: no errors in `src/`.

## Not done / not verified
- Dialogue and capture screens were not changed (DES UI); the audit found them readable. The formation Cancel overlap at 1280x720 is still open (DES).
- Cave and river have no dedicated battle backdrops (deferred, no art).
- The SE sand dead end remains (DES collision map).
- Software-rendered captures only: no performance claim; no real device test.

## Update: Eel Pool marker (Director's decision after 919e11b)
The ring was drawn on the single POI tile inside the pool art. It now surrounds the whole pool landmark, with a dark underlay so it reads on any ground (`captures/vs1_world/eel_pool_ring_fixed.jpg`, phone `phone_eel_pool_ring_fixed.jpg`). Other discovery points keep the tile ring. Checks: unit 152/152, journey 89/89, layout pass.
