# ART migration report: Godot to Phaser (Hiraya Wildlands)

Branch `art/phaser-migration`. Author: ART session. The Godot repo was **not modified** (read-only source; one baking step ran on a scratch copy).
Everything below states what exists, how it was checked, and what is NOT done. "Verified" means rendered in a real browser (Chromium, **software WebGL**), see `docs/art/captures/` and `docs/art/recordings/`.
Software-rendered captures prove layout and look only. **No performance claim is made from them.**

## 1. Visual migration inventory

| Area | Status | Evidence |
|---|---|---|
| Town v2 world (ground, 3 overlay layers, water, props, landmarks, NPCs, lamps, building glow, decals, ambient FX) | Implemented, browser-verified, matches the frozen Godot baseline (not changed or redesigned) | `captures/world_*` |
| Tamer sheet v3 (idle/walk/stop/start, 4 directions), keyboard + touch D-pad | Implemented, browser-verified | `recordings/world_walk.*`, `captures/responsive/world_*` |
| Region overview, east river and Eel Pool, Cave Gate closed and open states | Implemented, browser-verified | `world_overview`, `world_river_east`, `world_gate_open`, `world_cave_gate` |
| Battle scene (backdrop, 6 Beasts, name plates, HP, status badges, card dock, AP pips, banners) | Implemented, browser-verified | `captures/responsive/battle_*` |
| Battle animation (card anticipation and lunge, element FX, hit flash and knockback, camera shake, damage numbers with Strong/Resisted/Guarded marks, heal, status, defend, defeat, capture, victory) | Implemented as procedural tweens; playback verified in a recording | `recordings/battle_demo.*` |
| UI screens: login, register, Tamer creation, starter choice, collection and Beast detail, formation, Tamer Center, wallet, harvest warning, result, NPC dialogue, discovery list, hub | Implemented as visual screens with sample data; browser-verified | `captures/ui/*` |
| UI kit: panels, buttons, DOM text fields, bars, toast notification, tooltip | Implemented | `src/ui/kit.ts` |
| Loading screen (progress bar, missing-asset message) | Implemented | BootScene |
| Responsive layouts (1280x720, 1640x720 phone, 1920x1080, 2400x1080, portrait 720x1280 with rotate prompt) | Checked by capture; see section 6 | `captures/responsive/*` |

## 2. Environments and scenes

Phaser scenes: `Boot` (loader), `World` (region_ph_01 including the town, north cave gate apron, east river and Eel Pool), `Battle`, `UI` (all menu screens, selected with `?scene=ui&screen=NAME`).
Only one region exists in the approved data (`region_ph_01`, 96x70). Habitat zones (forest, cave, river) are parts of that map. There is no separate scene for them.
Query flags for QA: `?at=x,y`, `?gate=open`, `?hud=0`, `?tile=N` (zoom override), `?scene=battle[&demo=1&delay=ms]`, `?scene=ui&screen=...`.

## 3. Asset migration and optimisation

`tools/migrate_assets.py` copies the runtime art and data from the Godot repo into `public/assets` (skips `.import`, `.uid`, `_candidates`, `_pipeline`) and writes `public/assets/INVENTORY.json` (186 files, 24.48 MB: beasts 10.3, world 8.7, brand 3.2, environments 2.0, client-data 0.13, vfx 0.08, fonts 0.01 MB).
- Images are the already lossless-optimised PNGs (identical pixels to the Godot art; no recolouring, resizing or redesign).
- **Godot-specific dependency found and converted (technically necessary):** the town ground used a Godot shader (`town_ground_world.gdshader`) that cannot run in Phaser. The result was baked once, in Godot, from a scratch copy, at 64 px per tile into `world/town/baked/town_ground_region.webp` (3840x2368, lossy q95, 3.6 MB; lossless was 9.6 MB). Region feathering and water masks are in its alpha. Decal positions and hidden-prop indices came from Godot's seeded RNG and could not be reproduced, so they were dumped to `town_overrides.json`.
- Not converted: Beast rigs (Godot candidates, not approved), `.tscn` files, shaders other than the ground.
- Deletions: **none.** `assets/_pipeline/*` and other unreferenced Godot-only files were left out of the copy, not deleted anywhere. Nothing was removed from the Godot repo.
- Build output (`dist`): 29.5 MB total; JS 1.24 MB (332 KB gzip). Largest files: baked ground 3.6 MB, battle backdrop 1.96 MB, Tamer Center base 1.5 MB, Beast card PNGs about 0.75 MB each (not loaded by the current screens).
- Loading checked in the production build with `vite build` + `vite preview`: no failed requests in any captured scene.
- Not done: texture compression, atlas packing of Beast art, lazy loading by scene (all textures currently load in Boot; about 17 MB for the world view, 25-29 MB when battle/UI textures are included).

## 4. Animation implementation

- Tamer: spritesheet frames, state machine ported from Godot (idle 6 fps, walk phase by distance, stop/start poses).
- Water: 5 fps frame cycling. Ambient particles: fireflies, leaves, sparkle, motes, dust from the art-layer zones.
- Beasts: **procedural motion only** (breathing idle, lunge, flash, shake, topple, hop). There are no approved rigged Beast animation assets, only static battler/card/portrait PNGs. This is a real limitation, see section 8.

## 5. UI implementation inventory

Implemented visually (sample data, no server): login, register, Tamer creation, starter choice, collection and Beast detail, formation with enemy preview, Tamer Center, wallet, harvest warning, battle result, NPC dialogue box, discovery list, hub, toast, tooltip. Strings are the Godot client's shipped wording.
**Not wired:** no network, no account, no state. Buttons mostly do nothing or switch screens. Tamer creation options are placeholders ("Option 1"), because the layered Tamer customisation art is not in the repo. Inventory has no screen yet (`ITEMS` sample data exists but is unused). Beast card full view, party management drag-and-drop, quest log beyond the list, settings and notification centre are not built.

## 6. Responsive verification

Captured at 1280x720, 1640x720 (20:9 phone landscape), 1920x1080, 2400x1080. World zoom is derived from height; battle layout from stage height; UI scales by `min(h/720, w/1100)`. At 720x1280 portrait the game shows a "rotate to landscape" overlay (CSS) and the underlying layout is crowded (battle plates overlap), so portrait is **not supported**.
Touch: D-pad appears with `TOUCH=1` capture settings (hasTouch). Multi-touch behaviour on a real device was **not tested**.

## 7. Performance findings

Measured with `tools/perf.mjs`, software WebGL (SwiftShader): world 129 requests / 17.4 MB, battle 25.3 MB, UI 28.7 MB, JS heap 14-21 MB, load-and-settle 1.3-2.5 s on localhost. Frame rate in software rendering (7-14 fps) is **meaningless** for real devices. Real-GPU and Android measurements are NOT done and need a device (ENG owns profiling).

## 8. Known visual limitations

1. Beast motion is procedural, not authored animation.
2. Cave and river battle backdrops do not exist in the repo; the forest backdrop is the only one, and nothing was substituted.
3. Essence Capsule art does not exist. A procedural capsule (glass vial, original shape) is drawn for the capture animation only and is a placeholder.
4. Tamer customisation art (body, hair, outfits) is missing, so creation shows no preview.
5. The enemy back row overlaps heavily (same constants as Godot).
6. Card illustrations (`card.png`) are not used; battle cards are procedural.
7. Ground is lossy WebP (q95), a documented conversion.
8. Texts use system fonts (Georgia/system-ui), not the shipped font file, for the UI.
9. Portrait is not supported.
10. Battle demo data is a presentation script, not game logic.

## 9. Blockers needing director intervention

- Approval and budget (ART credits) for the missing production art in limitation 2, 3 and 4.
- Decision whether authored Beast animation (rigs) is wanted, which needs art credits.
- Real-GPU and Android device testing (needs a device).
- ENG/DES interface sign-off: the `BattleView`/`BattleEvent` types in `src/battle/model.ts` are the proposed rendering interface and have not been reviewed.
