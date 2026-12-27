# Painted tall grass, reeds and cave moss: firm credit QUOTE (ART, 2026-12-27). QUOTE ONLY: 0 credits spent, nothing generated.
Supersedes the grass/moss lines of `WORLD_PAINTED_QUOTE.md`. Director direction (relayed by QA): shoulder-high grass, reeds in the river area, moss that belongs to the rock, all in the painted style of the game's trees/bushes/grass tufts; no more vector scripts.
Cost model as before: 1 credit per image (1024-1536 px), about 1.5 tries per kept image, HARD CAP 2 tries per image. Balance unverified (my estimate about 109).

How each is made: each image is a sheet of painted pieces on a flat key colour, in the existing painted palette and lighting (reference = approved town decals and tree/bush art). I cut the pieces out, tile them into 64 px-wide cells with rows, edge and corner pieces, and make the 3 sway frames by code warps (free). The painted look comes from the images only.

| Item | Images | Expected credits | Hard cap |
|---|---|---|---|
| Tall grass, shoulder high: (1) FRONT tuft sheet, dense and opaque, about 100 px tall pieces, 6-8 tuft variants; (2) BACK tuft sheet, taller, 6-8 variants; (3) EDGE/CORNER sheet, shorter tapering tufts | 3 | 4.5 | 6 |
| Reeds, shoulder high, a few cattail heads, muted olive/tan: same 3 sheets | 3 | 4.5 | 6 |
| Cave moss: (1) wall-edge and rock-base creeping moss strips and corner pieces; (2) clumps, crack moss and a few glow-spot variants | 2 | 3 | 4 |
| **Total** | **8** | **12** | **16** |

Stop rules: I show the FIRST image of each item to QA/Director before making the others. If the first one does not match the painted style, that item stops, spend for it is capped at its cap, and the rest is not started. Failed tries count against the cap. Unspent credits stay unspent.

What QA should show the Director: this table, the free grass v3 / moss v2 mockups as "what free gave" (`docs/art/world/tall_grass_v3/`, not approved), and the line "approve painted grass, reeds, moss: 8 images, cap 16 credits" (or per item). The approval must be TYPED IN THE ART SESSION; a relay does not unlock spending.

Not covered: wiring and depth sorting (ENG), placement spec (DES), a ring of grass at river fords (collision is DES's and needs its own approval), any change to the shoulder-height rule after generation (a taller/shorter pass would be a new image).
