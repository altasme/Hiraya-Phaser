# World art in the runtime: status on `recovery/vs1-integrated` @9e77859 (ART)

Evidence: real game build of that SHA (production build, real server stack), captured at 1920x1080 with software GL (`R1_four_areas_runtime.jpg` = plaza, forest, river/lake, Hollow; single views `R_*.jpg`). Captures show look and placement only; no performance claim. Level of proof: implemented + browser-captured. Not human-tested, not device-tested, not Director-accepted.

## The seven Tier 1 production sheets (7 credits, `af3d95e`)
| Sheet | In the runtime? | Detail |
|---|---|---|
| broadleaf | Yes | trees/shrubs in the art layer (681 `pl_*` uses across sheets) |
| blossom | Yes | pink blossom trees (visible plaza, forest, river) |
| conifers | Yes | cypress/spruce (spruce_L and oak_ancient not placed) |
| floor | Yes (terrain) | paving/ground tiles in the 528-tile terrain atlas |
| fences | Partly | fences and posts placed; fence_corner, fence_receding not placed |
| plaza | **No** | stall_teal, stall_orange, notice_board, cafe_cream, cafe_teal, planters: withheld, they are solid props and need Director-approved rectangles |
| medallion | **No** | medallion, inlay strip/corner/rosette/cobble edge: non-solid decals, not yet placed (ART next step, no collision involved) |
Totals: 57 sprites, 36 placed, 21 not (list in `docs/art/integration_bundle/INTEGRATION_MANIFEST.json` and the Tier 1 manifest). Sample pack (8 credits) and cave batch/corrections (9 credits) are in the runtime (1,243 `x_*` and 104 `cv_*` prop uses; cave gate, Hollow ring).

## Still placeholder on screen (per object)
| Where | Object | Status |
|---|---|---|
| Everywhere | Tamer figure (grey mannequin) and the NPC figures (green ranger etc.) | placeholder, no credit authorised |
| Plaza | no stalls, cafe, notice board, planters, centre medallion: the plaza is an empty paved square | art exists, not placed (see above) |
| River/lake | water tiles show visible repetition, blocky shoreline, no bridge | ground-tile placeholder quality; Phase 1 proofs exist, held for ENG tile budget |
| Eel Pool | gold ring marker with a flat teal disc | placeholder |
| Forest/river | grey-blue orbs on the river bank, signposts | placeholder markers |
| Hollow | floor and mushrooms are the corrected cave art; ring and gate are corrected art | not placeholder |
| Battle/UI | battle backgrounds, UI chrome | not covered by this check |
| Beasts | this SHA excludes Beast art (grey placeholder) until the Director approves; approved set is on `art/vs1-integration-bundle` @0449b09 |
