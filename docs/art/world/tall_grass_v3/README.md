# Tall grass v3 + cave moss v2 (ART, script-drawn, original, free, 0 credits). MOCKUP ONLY, not wired in
Answers QA's review of 12d162a (grass) and the Director's "moss not natural". Nothing from any other game was used.

## Grass v3 (`grass3.py`, `cells/`)
- Chunky tufts (6-8 fanning blades each, clear V shapes), strong dark base -> light tips, tufts in offset rows (every other row shifted half a tuft).
- Cells 64 x 148 px, 3 sway frames per file (192 px wide). Tile = bottom 64 px (top at y=84). `world_decal__tallgrass3_v{0,1}_m{mask}_{back,front}.png`.
- Irregular patches: `mask` bits N=1, E=2, S=4, W=8 mean "that side has NO grass neighbour"; 16 masks give tapered, ragged edges and corners (blades shorten and thin out toward a missing side). Choose variant v by tile ROW parity (y % 2) so wrapped tufts line up across tiles. Seamless left-right.
- FRONT layer: three dense rows of tufts, 46-66 px tall, drawn over the Tamer when his feet are in that tile row or above (feet at tile centre): covers shins and feet up to about knee. BACK layer: waist-high tufts (56-84 px), flat behind the Tamer.
- Mockups (static render of the real forest ground, phone scale 844x390 @2x): `phone3_inside.jpg`, `phone3_edge.jpg`, `phone3_corner.jpg`. Holes in the old static renderer (black) are filled with plain forest grass.

## Cave moss v2 (`moss2.py`, `moss_cells/`)
- `edge_0..4` (132 x 46): grows out of a wall or rock-base line at the TOP edge of the image, tendrils of varied length fanning down; rotate 90 / -90 for left / right walls. `patch_0..4` and `crack_0..2` are drawn but NOT used in the mockup (loose floor patches looked wrong).
- Muted deep green/teal, soft edges, a few faint glow specks. Flat non-solid decals.
- Mockups: `phone_cave_moss2_left.jpg`, `phone_cave_moss2_right.jpg`: moss only along cave walls and at stalagmite/crystal bases (12 rock-base + 14 wall pieces, my own placement for the mockup, NOT DES's spec).

## Weak / not done
- Static renders, not the running game; tamer shown idle frame 0 only. Not in any layer file; not Director-reviewed.
- Grass: blades are smooth vectors, not painted; top/bottom patch edges rely on the tapering; sway loop is 3 frames only; no step rustle.
- Moss: still reads a little like a mottled pattern up close; no moss on the many small rocks painted into the cave floor texture (I only know props and walls); the lower cave rows are not rendered; placement needs DES (a rule: wall-adjacent walkable tiles + stalagmite/crystal anchors).
- The ring-stone art shows a box in the old static renderer, so those two props are left out of the moss mockups.

## Rev 2 (Director: "only covers until the knee")
Cells are now 64 x 204 px (tile top at y=140). FRONT tufts 82-106 px tall: the Tamer is covered up to the neck, shoulders and head show (`phone3_inside.jpg`). BACK tufts 104-138 px. Height fixed only: the look is still smooth vector blades, not the painted style; the painted quote is `../WORLD_PAINTED_QUOTE_GRASS_REEDS_MOSS.md`.

## Layer rule (Director): grass and reeds are ALWAYS under trees, bushes and props
Mockups now draw ground -> grass back -> Tamer -> grass front -> trees/bushes/props, so a tree trunk or canopy is never covered by grass. Plain y-sort is not enough for this (grass tips reach up over a trunk base when the tree is behind the patch). PROPOSAL for ENG: draw the grass front layer with a tree-occlusion mask (render the tree/bush sprites to a mask and erase the grass where they are, or give the grass a fixed depth band below all tree sprites and let the Tamer be drawn above it), then test a Tamer standing next to a trunk.

## Rev 3: tapered base
Same bottom-edge fix as the reeds (irregular faded base where a side has no neighbour, tapered roots). Close crop: `close_bottom_grass.jpg`. Otherwise unchanged.

## Rev 4: pointed roots + ground tufts (replaces rev 3 blur fade)
Same change as the reeds. Close crop: `close_bottom_grass.jpg`.

## Rev 5: pointed strokes + painted ground tufts
Rev 4 had a bug (the root taper was never applied, so blades ended in blunt rectangles). Fixed: every blade and cattail stem now tapers to a point at its root, root depths vary. The ground row is built from the game painted tuft props (`x_tuft_a/b`, tinted, pink dirt rim and orange seed tips removed), 5 per tile with jittered position, size and flip. The scripts read the props atlas from the worktree path `rw/`; they are generators, the committed cells are the output.
