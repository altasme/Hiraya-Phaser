# World NPC concepts v2 (FREE, 0 credits, not in game)
v2 follows DES briefs v2 (Hiraya-Wildlands claude/stoic-bohr-s18sby @3b8e6be): Warden is 35-50 (dark hair, no beard, tall gate staff with key-shaped head); Prospector is older (grey hair, grey moustache, round pack hump) but keeps the Director's yellow lamp helmet + pick; Scout gets neckerchief + route-map tube on the satchel strap; Angler is 45-60 (duller hair). Hand lamp from the DES brief is NOT drawn (helmet lamp kept per the Director's wording).
Weak point added in v2: the Tamer's face is young, so the older NPCs read older mainly by hair colour, moustache and props.
Four NPCs replacing world_ph__npc_*: Trail Scout, River Angler, Cave Prospector, Gate Warden (names PH_ working names).
Base = the current in-game neckless male Tamer layers (docs/art/tamer/live_hair_sideswept_v1/layers): same head size/position, collar, proportions, outline, shading. Varied only: skin tone, hair colour, tunic/pants/shoe colour (the Tamer layer tints) plus script-drawn hats, props, beard, brows, coat.
- `concept_all_4_npcs.png`, `concept_<id>.png`: each NPC front/side/back beside the male Tamer, same scale.
- `frames/npc_<id>_<front|side|back>_x2.png`: 192x288 frames (x2 sheet scale), transparent.
- `mocks/<id>_in_world_phone_844x396.png` (+ `_x2` nearest-neighbour enlargement): NPC (and the male Tamer) composited on the existing VS-1 world captures at about 1.4x camera zoom, scaled to a phone landscape frame.
- `zoom_checks/zoom3x_<id>.png`: all three views at 3x. `scripts/`: generator.
## Weak points / NOT done
- Standing poses only: no walk/idle animation, no right-facing side view (mirror the left), no run. Props are static.
- Hats/props are drawn flat-shaded with script polygons, so they are simpler than the painted Tamer head; moustache on the Warden reads as a flat band; Prospector pick head and Angler rod are thin at game size.
- Warden side view: the tall staff leans forward past the face, drawn as a diagonal.
- Mock backdrops: old placeholder figures were removed by patch/inpaint, so small smears remain near the gate in the Warden and Prospector mocks. Camera zoom 1.4 is estimated from the capture, not read from the game.
- Not browser/device tested; no data/atlas/manifest changes; nothing wired in. Paint pass not quoted (free scripted work only); Director approval needed before anything goes into the game.
