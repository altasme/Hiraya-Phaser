# World NPC concepts v1 (FREE, 0 credits, not in game)
Four NPCs replacing world_ph__npc_*: Trail Scout, River Angler, Cave Prospector, Gate Warden (names PH_ working names).
Base = the current in-game neckless male Tamer layers (docs/art/tamer/live_hair_sideswept_v1/layers): same head size/position, collar, proportions, outline, shading. Varied only: skin tone, hair colour, tunic/pants/shoe colour (the Tamer layer tints) plus script-drawn hats, props, beard, brows, coat.
- `concept_all_4_npcs.png`, `concept_<id>.png`: each NPC front/side/back beside the male Tamer, same scale.
- `frames/npc_<id>_<front|side|back>_x2.png`: 192x288 frames (x2 sheet scale), transparent.
- `mocks/<id>_in_world_phone_844x396.png` (+ `_x2` nearest-neighbour enlargement): NPC (and the male Tamer) composited on the existing VS-1 world captures at about 1.4x camera zoom, scaled to a phone landscape frame.
- `zoom_checks/zoom3x_<id>.png`: all three views at 3x. `scripts/`: generator.
## Weak points / NOT done
- Standing poses only: no walk/idle animation, no right-facing side view (mirror the left), no run. Props are static.
- Hats/props are drawn flat-shaded with script polygons, so they are simpler than the painted Tamer head; moustache on the Warden reads as a flat band; Prospector pick head and Angler rod are thin at game size.
- The Warden staff is chest height (a full-height staff would cross the face in the side view).
- Mock backdrops: old placeholder figures were removed by patch/inpaint, so small smears remain near the gate in the Warden and Prospector mocks. Camera zoom 1.4 is estimated from the capture, not read from the game.
- Not browser/device tested; no data/atlas/manifest changes; nothing wired in. Paint pass not quoted (free scripted work only); Director approval needed before anything goes into the game.
