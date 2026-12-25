# Generated-asset recovery and integration audit (ART, 2026-12-25)

Directive: VS-1 Presentation and Gameplay Recovery, section 1. Bundle branch: `art/vs1-integration-bundle`, based on `des/integration-on-main` @b0b342b. No credits spent. No new art. Plaza furnishings, Phase 1 procedural proofs and every Beast asset are deliberately NOT in this bundle (reasons below).

## 1. Where the credits went and what happened to each batch
| Source branch | Credits | Jobs | Contents | Real generated art? | In the playtest candidate a0496cb | In this bundle |
|---|---|---|---|---|---|---|
| `art/world-sample-pack` (d94cb3f) | 8 | tree_family, rock_formation, signpost, bench, cave_floor, crystal, vegetation, river_prop | 32 cut sprites (`world_samples/manifest.json`) | yes | **no** | yes, as the source of 1,243 prop uses (`x_*` frames: recolours/flips of the sample trees, rocks, ferns, flowers, reeds, signs, benches) |
| `art/cave-production` (124af0f) then `art/cave-corrections` (0aa8428) | 9 (3 unspent) | floor, wall, props, crystal x3, ring, gate, boulders | 30 cut sprites + corrected floor/wall/ring/gate | yes | **no** | yes (`cv_*`, 104 uses, corrected cave floor and wall tiles in the terrain atlas, gate open/closed, ring landmark) |
| `art/first-world-production` (af3d95e) | 7 (2 retries unspent) | plaza, medallion, fences, broadleaf, blossom, conifers, floor | 57 cut sprites (`world_production/manifest.json`) | yes | **no** | 36 of 57 are in the shipped layer (`pl_*`, 681 uses): all trees, willows, rocks, logs, stumps, ferns, flowers, fences, walls. 21 are not (plaza stalls, cafe, notice board, planters, medallion and inlays: held for collision rectangles and placement approval) |
| `art/world-art-direction-v2`, `art/world-composition-pass`, `art/world-art-proposal`, `art/vs1-world-fixes` | 0 | n/a | boards, captures, recolour/shadow scripts, reference-fit | **no (mockups, previews, scripts)** | no | their data outputs (recolours, shadows) are produced by `build_composition.py`; the reference-crop stand-ins (`STANDINS=1`) are NOT used |
Totals: 24 credits spent (8 + 9 + 7). Unspent and untouched: 3 cave credits, 2 Tier 1 retry credits.

## 2. Separation of real assets from everything else
- **Real generated art:** raw sheets under `world_samples/raw`, `world_cave/raw`, `world_production/raw`; processed sprites in the matching `assets/` folders with `__native` masters.
- **Derived (free) from real art:** recolours, flips, shadows and fits by `build_composition.py` (`x_*`). These are real art plus a documented transform.
- **Not production art:** `reference/reference_town.jpg` and its grid-cleaned copy (style guidance only), reference-crop stand-ins, all `captures/`, `previews/`, boards, `scratch` renders.
- **Procedural, not commissioned:** Phase 1 proofs (water, forest pockets, paving grade): excluded until ENG sets a tile budget.

## 3. Usability
Usable now: every sprite counted above as integrated. Needing correction or a decision: (a) plaza furnishings, medallion and inlays, which need DES-approved rectangles (solid props on walkable tiles) before placement; (b) oak and conifer canopies keep a yellow-green highlight (painted light), left as is; (c) pink flowers are absent from the set (yellow stand-in).

## 4. Runtime integration manifest
`integration_bundle/INTEGRATION_MANIFEST.json` lists every runtime file changed against the candidate with its hash (props atlas 1024x1544, terrain atlas now 3 pages of at most 1904 px, art layer with 2,104 props and 92 frames, cave gate open/closed, Hollow ring landmark) plus the source commits. Page split is ENG's patch (`eng/cave-atlas-review` @3dd406c) applied unchanged: tile indices are untouched, so map data and collision are unchanged.

## 5. Evidence
Actual game build of this branch (not a scratch preview), 1920x1080: `integration_bundle/BA1_plaza_forest_river.jpg`, `BA2_forest_gate_hollow.jpg` (before = DES candidate captures, after = this branch). Checks: DES checker previously run on this exact layer (2,104 props, 0 key-tile covers, 0 lost tiles, only the two ring stones on walkable tiles, DES accepted placement for integration review). Unit tests 156/156 on this branch. `tsc --noEmit`: 11 errors, all missing `ws`/`pg`/`.backend` modules in this scratch worktree's shared node_modules; the same 11 appear without my changes. Not run by ART: real-server integration, browser journey, release gate, device checks.

## 6. Remaining placeholders and why
| Placeholder | Why it is still there |
|---|---|
| ~~All 8 Beasts~~ now real art | Batch 1 approved 2026-12-25 and integrated (section 7). Remaining corrections: card backgrounds, 4 portrait crops |
| Tamer (grey mannequin sheet `world_ph__tamer_sheet_v3.png`) and the four NPC figures | Never commissioned beyond the accepted walk-cycle behaviour; needs a character art decision (credits) |
| Plaza stalls, cafe, notice board, planters, medallion | Produced; withheld until DES rectangles and Director approval |
| Water, shoreline, bridge, Eel Pool landmark (original tiles) | Items 8-9 and Phase 2/3 not authorised; Phase 1 water proof held for ENG tile budget |
| Forest rock pockets (cave-wall texture) | Same Phase 1 hold |
| Tamer Center building and lamp posts | Pre-existing approved art, unchanged |
| Warden court and SE yard paving (sparse) | Dressing not authorised/placed |
| Battle backgrounds, UI chrome | Out of scope of this audit (frozen battle baseline) |

## 7. Beast art (Director approved Batch 1 on 2026-12-25: "The latest batch of beasts are the ones approved")
**Integrated in this branch:** `beasts_v2` moved to `public/assets/beasts_approved/`, `APPROVED_SPECIES` = all 8, tests updated (156/156), release gate passes on a fresh `dist`, only `assets/beasts_approved` ships (24 images). Runtime evidence from the 131-step real-server browser journey on this branch (131/131 passed): `integration_bundle/runtime_beasts/` (battle with the wide-V, collection, starter choice, party list, capture). Original audit text follows.

Inventory and approval sheets for all 8 species, battler/portrait/card for both the rejected M1 set and the unapproved Batch 1 (v2) set, with sizes and alpha bounds: `docs/art/beast_approval/BEAST_APPROVAL_SHEET_1.jpg`, `_2.jpg`, `beast_asset_facts.json`. ART observations for the Director's species-by-species decision: Batch 1 battlers are the more aggressive and exaggerated (closer to "battle-ready"); Scalewall v2 is a different design (siege-engine machine) from M1 (tortoise); Batch 1 cards use inconsistent backgrounds (green meadow, sunset, dark studio) and need one unified background; Batch 1 portraits of Sprigdeer, Hoodfang, Sailback and Scalewall have awkward crops or soft edges and need correction; Stinkbloom, Mudhorn, Glimmerbat, Sparkeel portraits are usable. Nothing is integrated into the runtime until each species is approved.
