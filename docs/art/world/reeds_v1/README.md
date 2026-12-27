# River reeds v1 (ART, script-drawn, original, free, 0 credits). MOCKUP ONLY, not wired in
Same pipeline and rules as the approved grass (`../tall_grass_v3/`, commit 812baaf): cells 64 x 204 px (tile top y=140), 3 sway frames per file, 16 neighbour masks (N=1,E=2,S=4,W=8 = side has no reed neighbour) for ragged edges and corners, variant v by tile ROW parity, FRONT layer 82-106 px (covers the Tamer to the neck), BACK layer 104-138 px, ALWAYS drawn under trees, bushes and props (see the grass README for the ENG occlusion note).
Differences from grass: thinner, longer upright blades in muted olive/tan (dark olive base, olive-green middle, pale straw tips), 8-11 blades per tuft, a FEW cattail stalks (about 4.5% of back tufts, 2% of front, front ones capped at 108 px) with brown heads.
Files: `cells/world_decal__reeds3_v{0,1}_m{00..15}_{back,front}.png`; mockups at the west bank of the river (tiles x62-66, y29-33, real river ground and props, phone scale 844x390 @2x): `phone_reeds_inside.jpg`, `phone_reeds_edge.jpg`, `phone_reeds_corner.jpg`.
Weak / not done: static renders, idle frame only; smooth vector look like the grass (painted version needs credits, see the quote); the game already has painted orange cattail clump props on the east bank, mine are paler and thinner, so they sit a little differently from those; no reed ripples or bank pieces; not in any layer file; not Director-reviewed.

## Rev 3: tapered base (Director: reed bottom looked flat and square)
Where a side has no neighbour (mask bit S=4) the bottom of the patch now fades out in an irregular periodic profile (so tiles stay seamless) and the blades taper at the root, so the base blends into the ground instead of ending in flat dark stems. Close crop: `close_bottom_reeds.jpg`. Reeds v1 is the chosen look; `../reeds_v2/` is DROPPED (do not use; its clumps float on pale rims).

## Rev 4: pointed roots + ground tufts (replaces rev 3 blur fade)
Blur fade removed. Root tips are pointed and end at varied depths (up to about 35 px spread per blade), and a row of small low tufts overlaps the base on open south edges. Close crop: `close_bottom_reeds.jpg`.

## Rev 5: pointed strokes + painted ground tufts
Rev 4 had a bug (the root taper was never applied, so blades ended in blunt rectangles). Fixed: every blade and cattail stem now tapers to a point at its root, root depths vary. The ground row is built from the game painted tuft props (`x_tuft_a/b`, tinted, pink dirt rim and orange seed tips removed), 5 per tile with jittered position, size and flip. The scripts read the props atlas from the worktree path `rw/`; they are generators, the committed cells are the output.
