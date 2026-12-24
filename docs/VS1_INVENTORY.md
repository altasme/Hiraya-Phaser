# VS-1 content and feature inventory (DES, 2026-12-24)
Repository https://github.com/altasme/hiraya-phaser, branch `des/integration-on-main` (candidate, NOT accepted, NOT merged). Rules and data come from the pinned server `98c8b8d` (Wildlands `main`), read from `.backend/data`. VS-1 scope = GDD v2 §2.2.
Status words: **DONE-VERIFIED** (DES ran an automated check that covers it, level named) / **BUILT-UNVERIFIED** (code and server rule exist, no DES check through the Phaser client) / **INCOMPLETE** (missing or placeholder). Nothing here is VS-1 acceptance: human playtest and Redmi 14C are still required.
Proof levels: S = real-server integration test (DES-run), B = browser journey in headless Chromium (DES-run), L = layout/placement e2e (DES-run), D = document only.

## Content counts against GDD §2.2
| Item | VS-1 target | In data | Status |
|---|---|---|---|
| Region | 1 | `region_ph_01` (96x70) | **INCOMPLETE as final**: walkable and server-checked (S, B: spawn 48,51, 4 NPCs, 2 POIs, collisions, gate) but the layout is an ENG PLACEHOLDER (KI-ENG-021); DES owns the real layout |
| Habitats | 3 | `hab_dense_forest` (L2-7), `hab_river_lake` (L3-8), `hab_cave` (L5-12) | forest **DONE-VERIFIED** (S+B); river/lake and cave **DONE-VERIFIED at S only** (each yields a server-rolled encounter with its own species), never entered in the browser; cave is behind the Warden gate |
| Beast species | 8 | 01 Sprigdeer (flora), 02 Mudhorn (terra), 03 Hoodfang (venom), 04 Sailback (aqua), 05 Sparkeel (volt), 06 Scalewall (mecha), 07 Glimmerbat (arcane, cave only), 08 Stinkbloom (flora) | data **DONE**; all 8 draw as neutral placeholders in battle and in every UI list (L, B); **no approved art** (INCOMPLETE, Director decision). Glimmerbat has never been fought through the client |
| Ability cards | ~24 | 25 | data present; unlock by level and equip rules **S**; the live card dock shows the server's list (B). Per-card effects are server rules; DES did not re-test each card in the client: **BUILT-UNVERIFIED** |
| Statuses | n/a | burn, empower, guard, poison, slow, stun | stun-lock behaviour observed in S (stalemate analysis); others BUILT-UNVERIFIED in the client |
| NPC Tamers | 3-4 incl. 1 regional challenger | Trail Scout (28,51), River Angler (68,55), Cave Prospector (52,30), Gate Warden (47,26) | all four answer interact correctly (S); **Scout fight and Warden fight DONE-VERIFIED in the browser (B, 50/50 journey)**: the Warden win sets the server flag, the world snapshot shows the Warden done and the client draws the cave gate open; Angler and Prospector never fought through the client |
| Discovery locations | 2 | Eel Pool (86,40), Glimmer Hollow (48,3) | Eel Pool wild fight **S**; Glimmer Hollow only "locked until Warden" refusal tested (S). First-visit BC bonus has **no amount, not implemented**. Positions are ENG PLACEHOLDERS |
| Tamer Center | 1 | recovery (120 s rest), healing potion 30%/500 BC | server rules **S**; the screen shows server times, Beasts, inventory (B); healing from the UI not clicked in B |

## The nine VS-1 systems (GDD §2.2 order)
| System | Status | Evidence / gap |
|---|---|---|
| 1 Tamer creation | server **S**; UI creation screen exists | the journey enters by the guest path (public endpoints), so the **creation and starter-choice screens are not browser-tested**: BUILT-UNVERIFIED |
| 2 Overworld exploration | **DONE-VERIFIED** S+B | server-confirmed steps, refusals, persistence across reconnect and refresh, touch D-pad, canopy fade |
| 3 Habitat encounters | forest **S+B**; other two **S** | guided first fight (species/level by starter) and the L2-3 early band **S** |
| 4 Capture | **DONE-VERIFIED** S+B | server roll, stored untamed with a taming price |
| 5 Taming (sandbox PHP) | demo switch **S+B (test builds only)**; paid sandbox flow **S** | the player-facing "Tame" purchase button path is **not clicked in a browser**; no live money; payments stay behind server flags: BUILT-UNVERIFIED in the client |
| 6 Progression | **S**: EXP curve 20+6L², level cap, card unlocks, EXP split, level-up | B: EXP recipients gained progress |
| 7 Tactical combat | **DONE-VERIFIED** S+B | screen equals server snapshot at every step; settlement equals stored state; reconnect mid-battle idempotent; 40-round draw rule (S, with the stun-lock caveat); defeat flow **S only** (no browser run of the defeat screen) |
| 8 Harvesting | **S** (paid taming then harvest, replay changes nothing); starter cannot be harvested (B) | harvest of a tamed Beast not clicked in a browser |
| 9 BC/BE ledgers | **S** (append-only, credited once) | wallet screen shows server values (B) |

## Progression gates
Cave gate closed until the Warden is defeated (S: refused before, open after). Scout/Angler/Prospector rematch after 24 h; Warden once. Capsule/potion kit from the server. All gate rules are server-side; the client only shows them.

## Gaps that stop a handed-over playtest (ordered)
1. No approved Beast art (every Beast is a grey placeholder).
2. Region layout and POI positions are ENG placeholders (DES to author the real layout).
3. Browser coverage missing for: Tamer creation and starter choice, river/lake and cave habitats, walking through the opened gate into the cave and Glimmer Hollow, Eel Pool, defeat screen, Tamer Center actions, Tame purchase, harvest. All of these work at server level.
4. First-visit BC discovery bonus: no amount decided (Director/DES decision).
5. Human desktop playtest and Redmi 14C validation (cannot be done in this container).

## Issues found while validating (reproduce with `node e2e/journey.mjs`, screenshots in `e2e/out/`)
- **ISSUE-1 (UX, open):** after the Warden is beaten and the cave gate is open, the objective line still reads "Head to the forest north-west of town. Wild Beasts live there." (see `e2e/out/13b_gate_open.png`). The objective text does not follow progression. Owner DES.
- **ISSUE-2 (UX, open):** the defeated Warden still shows the "Talk: PH_Gate Warden" prompt in the same screenshot. Owner DES; check what the server answers (`done`) and what the dialogue says.
