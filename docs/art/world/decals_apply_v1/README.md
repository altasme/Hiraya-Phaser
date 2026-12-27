# Decal placement applied (ART, free, 0 credits)
Applies DES `docs/design/decal_placement_v1.json` (16 tall_grass, 9 glow_moss) with `tools/art/apply_decals.py`. Each cluster's scale/flip is baked into its own frame (`wd_*`), appended to `world_ph__props_atlas.png` (1024x1544 -> 1024x1935). 25 `layer:'decal'` props (flat, depth 3.5, under the Tamer) are added to `world_ph__art_layer_v2.json`. Region and collision are untouched. Base scale is 0.55 for grass and 0.75 for moss, times the spec scale. The script is rerunnable on a clean checkout of the two files.

Checks: `docs/reviews/art_layer_check.py` gives the same result before and after: 2 solid-looking props on walkable tiles (the two frozen ring stones), 0 sprites over key tiles, reachable 1777 -> 1777, no key tile lost.

Pictures: `forest_before_after.jpg` and `cave_before_after.jpg` (top = before, bottom = after). They are a STATIC PIL render of ground, overlays and props from the layer file. They are NOT the running game: no backend was available here, so the journey was NOT run. The cave picture shows only the dark floor rows y3-9. Lower cave rows use baked ground that I did not render.
