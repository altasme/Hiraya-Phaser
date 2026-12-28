# Tamer Center interior: walkable spec (DES, 2026-12-28) — PROPOSED, DRAFT v1

Source: the Director's concept `docs/design/tamer_center/interior_concept.webp` (altasme/Hiraya-Phaser `claude/sleepy-johnson-94tfy2` @becc4d4, 1672×941) and his typed request "It must be walkable by tamers".
Data: `interior_v1.json`; generator and checker: `tools/world_plan/tamer_center_interior.py`. Nothing here is implemented. Names are placeholders (`PH_`/`npc_tc_*`).

> **STATUS: APPROVED (2026-12-28).** The Director typed "Use recommended choices" (relayed by QA): reception and healing fountain open the current recovery screen; terminal, crystal case, lounge are decor only; stairs are decor, no upper floor; **4 NPCs** (receptionist, healer, shopkeeper, one visitor; the other 3 of the 7 listed are dropped); painted properly from the concept (art credits still need typed approval in the ART session, not given); testers see each other inside (needs ENG: a second map shared by players); defeat respawns **outside** the door at (45,51); layout v2 (b41155e) approved. **Shop counter:** the existing Tamer Center screen (`s_tamercenter`, `src/ui/UIScene.ts` 411–439) already carries the Healing Potion purchase (BC, "Buy Potion", "Use Potion") and shows Essence Capsules, but no Essence Capsule or Beast Candy purchase. So the shop counter opens that same screen (existing feature, no new item or price); Candy and capsule selling are not added. The relayed approval was not typed in the DES session; it authorises this spec and ENG/ART planning only. Implementation, server model (a second region shared by players) and NPC dialogue are not started.

> **v2 (2026-12-28) supersedes the 26 × 15 grid below.** ART measured the concept at ×1.378 so that a floor tile is one tile and an NPC is Tamer height (`art/tamer-center-interior-v1` @452b61d): **36 × 20 tiles of 64 px (2304 × 1280 px)**. Data: `interior_v2.json`; script `tools/world_plan/tamer_center_interior_v2.py`. Entrance tile **(17,17)**; exit doors tiles x15–20, y18–19 (ART). **182 walkable tiles, all reachable from the entrance; with the 4 free-standing NPCs solid, 178 reachable and all 8 interaction points reachable.** Object rects named by ART are used as given (counter x13–23, fountain x24–28 talk row y9, shop x30–35 talk row y11, notice board x28–33 read row y16, crystal case x4–9 view row y16, lounge x3–8 y10–13, stairs x27–32 y2–8, upper door x31–33 y1–2 = scenery, blocked); the rest are DES's conversion, ±1 tile, and 20 enclosed floor tiles behind furniture were filled solid. Interaction tiles in v2: reception (18,11), fountain (26,9), shop (32,11), terminal (9,10), crystal case (6,16), notice board (30,16), lounge (9,13); stairs: no interaction. NPC tiles in v2: receptionist (18,8) and shopkeeper (33,7) behind counters, loungers (4,11), cap attendant (10,9), healer (24,10), curator (10,14), reader (31,17). Sections 2–7 below still apply except for the v1 tile numbers.

## 0. This is NEW scope (needs the Director)
Today the Tamer Center is the **exterior only** (building footprint x39–51, y42–49 blocked, door tile (45,50)) and its services are one **menu screen** (`tamercenter`: recover Beasts, per `documentation/design/ux/tamer_center_demo_spec.md` §1 "exterior only, no interior map", D-DES-078). A walkable interior needs a new map, a door transition and server support for a second map. DES specifies it; building it is a Director decision (question 1).

## 1. Grid and collision
- **26 × 15 tiles of 64 px** = 1664 × 960 px (the concept is ~64.3 px per tile, so the art fits one tile grid). 4-direction movement, same rule as the town.
- **110 walkable tiles**, all connected to the entrance (checked: 0 unreachable; with the 4 free-standing NPCs counted as solid, 106 reachable and every interaction point still reachable). Draft solid rectangles are in `interior_v1.json` (`blocked_rects`, each named after the concept object it stands for). ART must align the final tile art; collision never ahead of art (D-DES-094).
- Rows 7–12 and columns 6–24 are the open hall; row 7 is the walkway in front of the counters.

```
##########################
##########################
##########################
#################..#######   E entrance, N NPC on a free tile, P interaction tile
#################.########
###...###########.########
###...#N.########N##.P####
#.....P.....P.....P...####
#######............#######
######P................P.#
######..............####.#
######N.##......###.####.#
#...P...###....####..PN...
###########.E..###########
##########################
```
(Run the script for the current map: the nooks beside the fountain were filled after this sketch.)

## 2. Entrance and exit
- **In:** Interact at the town door tile (45,50) (existing reach rule, `src/world/tamercenter.ts`) → short fade → the Tamer appears at interior tile **(12,13)**, facing north. Town position stays (45,51) while inside.
- **Out:** walking south from any door tile **(11..14, 13)** (4 tiles, the double door in the concept) → fade → town tile (45,51), facing south. The defeat return point (CR-19) stays the Tamer Center: respawn inside at (12,13) or outside at (45,51) — recommend outside (no change to the existing flow).
- No battles, wild encounters or habitat zones inside. Battles and encounter rolls are refused in the interior (same reason codes as a refused interaction).

## 3. Interaction points (stand on the tile, press Interact facing the object)
| Id | Stand tile | Concept object | Maps to |
|---|---|---|---|
| reception | (12,7) | reception counter | **EXISTING**: the Tamer Center screen (Recover Beasts, free, real time; return point after defeat) |
| healing_fountain | (18,7) | glowing fountain with a cross banner | **NEW object.** Recommend: it opens the same recovery screen (no new rule). Alternative: decor. |
| shop | (23,9) | shop counter with awning | **EXISTING if** the Tamer Center screen already carries the shop (Essence Capsule, Healing Potion 500 BC; items/prices CLIENT-APPROVED). To verify with ENG; PHP purchases stay behind server flags. |
| terminal | (6,7) | blue kiosk | **NEW.** Recommend decor, or open the existing Collection screen. |
| crystal_case | (4,12) | display case with 4 crystals | **NEW**, decor plus a flavour line; no mechanic. |
| notice_board | (21,12) | notice board and world map | **EXISTING if** mapped to the Quests/objectives screen; the map itself is decor. To confirm. |
| lounge | (6,9) | sofas and table | **NEW**, decor plus the seated NPC's line; no rest mechanic. |
| stairs | (21,6) | staircase to an upper door | **NEW and out of scope**: there is no second floor. Blocked, decor only (door marked "Staff only"). |

## 4. NPC placement (all non-fighting, interact-only; names `PH_`; **7 NEW NPCs, flagged**)
`npc_tc_reception` (12,5) behind the counter; `npc_tc_healer` (17,6) next to the fountain; `npc_tc_shopkeeper` (23,6) behind the shop counter; `npc_tc_guide` (7,6) next to the terminal; `npc_tc_loungers` (2,8) seated on the sofa; `npc_tc_curator` (6,11) by the crystal case; `npc_tc_reader` (22,12) at the notice board. Tiles (7,6), (17,6), (22,12), (6,11) are free tiles, so those NPCs block movement (the check above counts them solid). NPC dialogue needs new text and cultural-integrity review (DESIGN.md §4); none written.

## 5. Phone camera framing
The room is 1664×960 px. At the town's zoom a phone landscape view (844×390) shows only about 13 × 6 tiles, so the whole room cannot be seen at once. Recommend: follow camera, clamped to the room bounds, with the same tile size as the town (no new art scale); on 844×390 consider a zoom of 0.8 so the counter walkway (row 7) and the door (row 13) are never both off-screen at the start. **Not tested** on any device; ENG/ART to try 844×390 and 820×360.

## 6. Open questions for the Director (recommendations)
1. **Is the walkable interior in scope now?** It is new work (map, art split, server support). Recommend: yes only after the current VS-1 fixes are accepted; otherwise keep the menu.
2. **Server model.** Recommend a second small region (`region_tc_01`, no zones, one door link) using the existing movement rule, so movement stays server-authoritative. A client-only room is cheaper but breaks "the client only renders". ENG owns the decision and the pin bump; not yet asked.
3. **Fountain, terminal, crystal case, lounge:** decor only (recommended) or real functions (any real function is a new feature).
4. **Stairs/upper floor:** decor, blocked (recommended).
5. **New NPCs:** approve the 7 above, or fewer (recommend 4: reception, healer, shopkeeper, one lounger).
6. **Art:** the concept is a single image; it must be split into tiles and props (ART). Painted art needs credits (typed approval in the ART session; not given). Recommend reusing the concept as the background image with a collision layer (no per-tile art) if the Director wants it fast.
7. **Defeat return:** respawn outside the door (recommended) or inside.

## 7. Not done
No client or server work, no art split, no NPC dialogue, no tests on a device, no check that the existing Tamer Center screen contains the shop. The grid is a draft traced by eye from the concept, ±1 tile.
