# B2: cave and river battle backdrops (ART, 2026-12-25) — INTERIM, rev 2 (built from approved painted art)
**Rev 2** (after QA hold on 0a2f87e): backdrops are now colour-graded crops of the APPROVED painted forest backdrop plus painted world props (crystals, boulders, reeds, lilies), with a procedural rock ceiling and water band. Generator `tools/art/make_battle_backdrops_v2.py` (v1 generator kept for history). Still NOT newly painted art.

(rev 1 text below)
- New: `public/assets/environments/battle_bg__hab_cave_v0.png`, `battle_bg__hab_river_lake_v0.png` (1920x1080, horizon at 0.47 like the forest backdrop). Generator `tools/art/make_battle_backdrops_v1.py` (zero credits; gradients, noise, silhouettes, glows).
- Wiring: `backgroundFor(habitat)` in `src/battle/adapter.ts` (hab_cave -> bg_cave, hab_river_lake -> bg_river, anything else -> forest); `WorldScene` passes the Tamer's habitat to the Battle scene; `LiveBattle` keeps it for every view update; textures preloaded in `BattleScene` and `art/PreloadScene`.
- Evidence: `runtime_21_hab_cave_result.jpg`, `runtime_21_hab_river_lake_result.jpg` (real-server journey: each habitat battle shows its own backdrop); `backdrops_overview.jpg`.
## Not done / honest limits
- NOT painted art: flat procedural look next to the painted forest backdrop. Painted cave and river backdrops need commissioned art (2 images = credits, the Director's decision).
- Reconnect/resume restores the backdrop only when the habitat is passed again (live battle from the world scene is covered; a resumed battle without the world scene falls back to forest).
- Not human-reviewed or device-tested.
