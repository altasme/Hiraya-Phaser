# Decal check on the real game (DES, 2026-12-27)
Branch tested: ART `art/world-decals-apply-v1` bb99e1d merged onto recovery 0551244, in a scratch branch (not published). Playtest build, real server stack, guest teleported to placement anchors, 1280x720.
- Automated: tsc clean, unit 225/225, build + gate pass, journey 143/143, ART's layer checker reported identical before/after (0 key-tile covers, 1777 reachable gate-closed).
- Forest (`01_forest_a.png`, `02_forest_b.png`): the tall-grass cluster is small and similar to the ground's own tufts: **the encounter cue does not stand out**. Recommend scale about 1.8-2.2x and denser clusters (or a taller, darker grass), before publishing.
- Cave (`04_cave_a.png`, `05_cave_b.png`): teal glow-moss clusters read clearly as a cue against the dark floor; glow is weak but acceptable.
- Not checked: gate-open walkable count (2,212), human review, phone sizes, Director review.

## Rev 2 (art/world-decals-apply-v1 dac7f31, grass base scale 1.1)
Forest tall grass now clearly larger than the ground tufts (rev2_01_forest_a.png, rev2_02_forest_b.png): reads as a cue. Cave moss unchanged (rev2_04_cave_a.png). On a scratch merge with recovery: tsc clean, unit 225/225, build + gate pass, journey 143/143. Not yet published to the world; waiting for QA go-ahead.
