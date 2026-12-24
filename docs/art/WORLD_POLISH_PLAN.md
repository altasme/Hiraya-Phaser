# First World Polish: art direction, inventory, budget and roadmap (ART)
Branch `art/first-world-polish-plan`, from DES candidate `c4423e4` (tip verified) plus `art/cave-corrections` @0aa8428. **Planning and review renders only. No credits spent (cave batch stays 9 of 12, 3 unspent, not authorised for other work). Nothing integrated; no layout, collision, `WorldScene.ts`, main or battle-baseline change.** Files: `docs/art/world_polish/`. Boards are software-rendered scratch builds of the real Phaser game at normal gameplay scale (1920x1080); no performance claim.

## 1. Art direction (one world)
- **Reference:** the Tamer Center: painted, warm key light from the upper left, soft violet-blue ground shadows, saturated but harmonised greens, gold accents. Every habitat is a *mood shift of that language*, never a new style.
- **Plaza (hearth):** warm stone, amber lamp light, teal banners as the brand colour, planters and benches framing open space. Warmest, most open area.
- **Forest (layered):** three canopy bands: tall conifer spikes (silhouette variety), broad leafy trees (mass), flowering understory and ferns (ground). Clearings are deliberate rooms; paths are lit corridors.
- **River (open, fresh):** cooler greens, cattails, lilies, willow drapes, pale stones; the open sky reads against the dense forest. Eel Pool is the focal point with a clear shoreline.
- **Hollow (mystery):** dark bedrock floor, teal veins, blue/teal/violet crystal families, glowing mushrooms, carved ring and Warden gate. Coolest and darkest; the only place with strong emissive colour.
- **Colour script (west to east, south to north):** warm gold (plaza) -> deep green (forest) -> cool aqua (river) -> indigo and emissive (Hollow). Habitat transitions are the places where two palettes overlap (reeds into grass, moss onto rock).
- **Shared rules for every family:** three-quarter view, light from the upper left, 1 px dark-teal outline softened by painted shading, bottom-centre anchors on the foot line, soft elliptical ground shadow, canopy props fade only when covering the player, never use white or pure black.

## 2. Evidence (current vs proposed, real game)
`world_polish/P1..P5` (jpg): plaza, forest, river, Hollow, and the whole region. Left = current game, right = proposed composition. What the proposal changes **without any new credit**: all 1,199 vector placeholder props are replaced by 1,116 approved sample/cave sprites (83 placeholder props remain, see inventory) using free recolours, flips and scale variants; soft ground shadows under trees, bushes and rocks; one warm colour grade across sample sprites; lamps with banners and extra ground cover in the plaza; stepping stones moved to the lake edge; the corrected Hollow. Same prop positions, so collision and layout are unchanged.
- Asset sheets: `S1_tree_families`, `S2_ground_cover_rocks`, `S3_water_shore_town`, `S4_cave_family`. Inventory: `ASSET_INVENTORY.md` (every prop id, size, source, count now vs proposed).
- Placement and density maps: `M1_density_maps.png` (trees, understory, rocks and crystals; blocked tiles darkened). Walking corridors and keep-outs: `M2_corridors_keepouts.png` (green = open corridor, keep tall props out; amber = narrow route edge, low props only; red = Warden gate).

## 3. Honest assessment of the proposal renders
Works: plaza and Hollow now read as one painted world; forest has real silhouette variety; river has a clear aquatic identity; the Hollow is a destination.
**Not yet good enough (this is what credits would fix):**
1. Forest trees are recolours of three sample silhouettes: from a distance the repetition shows, and everything is yellow-green. Needs genuinely different species (dark conifer, birch, flowering, dead/mossy).
2. River terrain still uses the old flat water and bank tiles (visible tile grid in water, straight shoreline edges); only props are improved.
3. Plaza has lamps and planters but no landmark besides the building; needs a centrepiece and notice board.
4. Blocked rock pockets inside the southern forest now show dark cave wall texture, which reads as holes next to the bright forest; they need a mossy forest-rock variant.
5. The Hollow floor is dark enough that crystal glow is the only light: needs ambient glow pools and moss to avoid a flat dark field.
6. No pillars are placed yet (DES-approved positions exist), no bridges beyond the existing wooden decks.

## 4. Production plan and credit estimates (NOT authorised, proposal only)
Cost basis: observed 1 credit per generated sheet (sample pack 8 sheets = 8 credits, cave 9 sheets = 9 credits). Estimates, not quotes. "Reuse" = existing artwork that already covers part of it.

**Tier 1: essential completion (9 credits)**
| # | Family | Habitat | Expected output | Credits | Impact | Reusability | Reuse |
|---|---|---|---|---|---|---|---|
| 1 | Forest species A: dark spruce, birch, dead/mossy tree, 2 sizes | forest | 1 sheet, ~8 sprites | 1 | High: removes the repetition | whole map | recolour sample trees for variants |
| 2 | Forest species B: flowering tree, tall slender, large oak | forest/plaza | 1 sheet | 1 | High | whole map | sample oak |
| 3 | Ground cover: ferns, flower patches, mushroom clusters, clover | forest/river | 1 sheet, ~12 | 1 | High (floor life) | whole map | sample tufts/flowers |
| 4 | Logs, stumps, roots, mossy forest rocks (incl. replacement for dark rock pockets) | forest | 1 sheet | 1 | Medium-high | forest, cave edge | sample rocks |
| 5 | River shore tileset: bank strip, wet sand, pebbles, inner/outer corners | river | 1 tile sheet + processing | 1 | High: fixes straight edges | all water | none |
| 6 | River water: flowing and still tiles, lily/foam overlays | river/lake | 1 sheet | 1 | High: fixes tile grid in water | all water | sample lilies |
| 7 | Willow family and riverside trees | river | 1 sheet | 1 | Medium-high | river | sample willow |
| 8 | Town landmarks: centrepiece fountain/shrine, notice board, planters, market stall | plaza | 1 sheet | 1 | High: plaza focal point | town | existing lamps/bench |
| 9 | Hollow: 4 pillars, stalagmite set, glow moss, ambient glow decals | Hollow | 1 sheet (+ the 3 unspent cave credits if authorised) | 1 | High | Hollow | cave sheets |

**Tier 2: major improvements (6 credits)**: Eel Pool hero landmark and stepping-stone bridge (1); plaza paving variants and transition tiles (path edge, cobble to grass) (1); forest clearing set pieces (fairy ring, hollow log, shrine) (1); riverside driftwood, rocks, reed variants (1); cave-mouth forest-to-rock transition piece with roots and moss (1); Hollow second crystal cluster set and wall overlays (1).
**Tier 3: optional polish (5 credits)**: seasonal leaf and petal particles, butterfly/firefly sprites, plaza flags and decorations, small signs and fences, additional landmark variants.
**Total ask if all tiers approved: about 20 credits.** Recommended first approval: **Tier 1 items 1 to 8 = 8 credits** (item 9 can use the 3 unspent cave credits only if the director designates them). Director chooses; nothing is spent until a budget is approved.

## 5. Technical integration requirements (for DES and ENG, not done)
- **ENG, textures:** terrain atlas now 544x4488 (floor needs 429 unique tiles, ~9.8 MB) and props atlas 1024x2433 in this proposal (current 1024x680, cave corrections 1024x1181). Both exceed 4096 on one axis (terrain) or approach it. ENG to choose organisation: split into multiple atlases per habitat (load Hollow atlas on entry), cap at 2048x2048 pages, use compressed texture formats where available, and measure real memory and load time on Redmi 14C. ART can regenerate with fewer unique floor tiles or lower-resolution props if asked.
- **Determinism:** `build_cave.py` and `build_composition.py` use seeded streams only; terrain atlas hash `607afe90a74ac92d...` is identical across builds. Keep this property when ENG restructures the atlas.
- **DES, collision:** pillars at (39,13), (56,13), (44,24), (51,24) are approved by DES for positions; new props keep old anchors on blocked rock. Prop footprints for the new families need rectangles only where a prop sits on a walkable tile (decals and shadows are non-solid). Keep corridors in `M2` clear of tall sprites.
- **Depth and fade:** all trees and tall props use bottom-centre anchors at depth = foot y; shadows and ground cover are `decal` layer; canopy fade stays as is.
- **Data only:** everything here is art-layer data (`world_ph__art_layer_v2.json`) plus atlases. No `WorldScene.ts` change is required except terrain atlas naming for water frames if the river tileset is replaced (ENG).

## 6. Performance considerations
Prop count rises from 1,199 to 2,110 entries, but the 911 added entries are mostly ground shadows and ground cover (decal layer, non-solid); ENG should confirm sprite count and draw calls on the Redmi 14C and may cull decals outside the camera. Canopy fade checks scale with tree count. Larger sprites cost GPU memory more than count does: Tier 1 sheets should be generated at the same sprite resolution as the samples, not larger. No claim is made from SwiftShader captures.

## 7. Phased roadmap
1. **Now (no credits):** DES and ENG review this plan; ENG decides atlas organisation; DES confirms keep-outs and shadow decals.
2. **Phase A (director approves Tier 1 budget):** items 1 to 4 (forest and cover), review in game, then 5 to 7 (river), then 8 and 9.
3. **Phase B:** integrate approved assets on an ART branch after DES placement and ENG texture approval; before/after captures in the real game; automated checks.
4. **Phase C:** Tier 2 on separate approval; real-device visual and performance check on Redmi 14C.
5. **Phase D:** Tier 3 only if time allows.

## 8. Not done
No credits spent; no new generated art; nothing integrated; no collision or layout change; no real-device or performance measurement; river terrain tiles, plaza centrepiece, native species and pillars are not yet produced; the 83 remaining placeholder props are listed in the inventory; boards are single-resolution software renders.
