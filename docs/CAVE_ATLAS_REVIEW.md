# Glimmer Hollow cave: terrain atlas review (ENG)

Reviewed: ART `art/cave-corrections` @`0aa842869aa4bceb80326c4513daeb55206787c1` (altasme/Hiraya-Phaser). ENG scratch work only; nothing is integrated, nothing merged, DES/ART branches untouched. Status: **ENG recommends the page split below; ENG does not yet approve integration** (open conditions at the end).

## 1. Finding
ART's `docs/art/world_cave/build_cave.py` rewrites `world_ph__terrain_atlas.png` from 544x272 to **544x4488** (66 rows of 68 px: 429 unique floor tiles plus the wall set) and the props atlas from 1024x680 to 1024x1181 (overlay atlas unchanged, 1088x1360).
- ENG re-ran the script independently: same output, terrain atlas SHA-256 prefix `607afe90a74ac92d` (matches ART's statement), run time 7.5 s, seeded (`default_rng(11)`), no clock or platform input. Deterministic generation is therefore reproduced and must be kept.
- 4488 px is taller than 4096, the size many mobile GPUs and the WebGL baseline treat as the safe limit. This emulation GPU reports 8192, so it cannot show a failure; the Redmi 14C limit must be read on the device (`gl.getParameter(gl.MAX_TEXTURE_SIZE)`, Mali-G52 class is expected to report 8192 [VERIFY on device]). A texture above the device limit renders blank or black.

## 2. Proposed organisation: pages of 28 rows (no data change)
`python3 tools/split_terrain_atlas.py 28` (pure crop, no resampling, deterministic) turns the atlas into `world_ph__terrain_atlas.png` (544x1904, tiles 0-223, keeps the water frames t0-t31), `..._1.png` (544x1904, tiles 224-447) and `..._2.png` (544x680, tiles 448-527). Tile index stays `row*8+col` over the whole atlas, so **art-layer JSON, tile indices and collision data are untouched**. Client change (`docs/patches/cave_atlas_pages.patch`, 23 changed lines): the loaders also load `terrain_1`, `terrain_2`; `buildGround` draws one tile layer per page (page n shows tiles [224n, 224n+224)). This must be applied to both ground builders (`src/scenes/WorldScene.ts`, the one that is live today, and `src/art/WorldArt.ts`).
- Largest texture dimension of the whole world scene falls from 4488 to 3840 (the existing Town ground, which is already in the candidate); every terrain page is under 2048 px.
- A first attempt with one layer and several tilesets rendered the floor dark; separate layers per page is the version that works.

## 3. Measurements (ENG-run, Chromium software GL, desktop 1280x720; NOT Redmi 14C numbers)
| | single atlas (ART as delivered) | 3 pages |
|---|---|---|
| Terrain texture(s) | 544x4488 = 9.31 MiB | 544x1904 + 544x1904 + 544x680 = 9.31 MiB |
| All loaded textures in the World scene (computed w*h*4) | 102.7 MiB | 102.7 MiB |
| Tallest texture | 4488 | 2368 (Town ground, 3840 wide) |
| Navigation to World scene active | 7.5 s | 7.3-7.7 s (three runs) |
| Console/page errors | none | none |
| Pixels vs single atlas at 4 cave positions (gate approach, cave middle, hollow, west rim) | reference | terrain identical; the only differing pixels (0.28-0.40 %) are around the Tamer sprite (animation timing) |
GPU memory is the same either way (the split changes shape, not bytes). Largest textures overall: Town ground 34.7 MiB, edge_west and edge_east 9.6 MiB each (1408x1792), terrain 9.3 MiB, overlays 5.6 MiB, props atlas 4.6 MiB. ENG note for ART/DES: the two edge images alone are 19 MiB; check whether they can be smaller.
Not measured (cannot be here): real GPU memory, decode and upload time on a Redmi 14C, thermal behaviour, frame rate in the cave on the phone.

## 4. Open conditions before ENG approves integration
1. Apply the page split to the integrated tree and re-run unit, integration, the 129-step journey and the placement check (ENG will, once DES approves placement and collision).
2. Read `MAX_TEXTURE_SIZE` and observe the cave on the real Redmi 14C (Director condition 4); record Android/Chrome versions, frame rate and temperature.
3. Optional ART option if memory matters: fewer unique floor tiles (ART offered a lower tile count).
Reproduce: `e2e/cave_measure.mjs` (run with `MODE=mono|split`).
