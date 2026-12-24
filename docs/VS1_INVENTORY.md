# VS-1 content and feature inventory (DES, 2026-12-24, updated after the browser journey is now 98 steps)
Repository https://github.com/altasme/hiraya-phaser, branch `des/integration-on-main` (candidate, NOT accepted, NOT merged). Rules and data come from the pinned server `98c8b8d` (Wildlands `main`), read from `.backend/data`. VS-1 scope = GDD v2 §2.2.
Status words: **DONE-VERIFIED** (DES ran an automated check that covers it, level named) / **BUILT-UNVERIFIED** (code and server rule exist, no DES check through the Phaser client) / **INCOMPLETE** (missing or placeholder). Nothing here is VS-1 acceptance: human playtest and Redmi 14C are still required.
Proof levels: S = real-server integration test (DES-run), B = browser journey in headless Chromium (DES-run), L = layout/placement e2e (DES-run), D = document only.

## Result of the validation cycle (all run by DES in this container; headless Chromium against the real pinned server; NOT human, NOT Redmi 14C)
`node e2e/journey.mjs`: **89/89 steps**. New in this cycle: new-player onboarding (sign up, Tamer name, starter choice), gate refusal and gate opening, Warden fight, walking through the gate into the cave, river and cave habitat encounters, Eel Pool, Glimmer Hollow, Tamer Center potion / buy-potion refusal / fainted list / Recover all, defeat, taming purchase (payments off, then on), sandbox payment confirmation, harvest by hold gesture.

**GitHub Actions on tip `9d099fd`: run 51567228042, SUCCESS, every step green, journey 89/89** (https://github.com/altasme/Hiraya-Phaser/actions/runs/51567228042). Earlier runs on `cf35931` and `ee32f6f` failed only because the journey's new-visitor and phone steps timed out on the slower CI machine (fixed by longer waits; no product defect).

## ART world fixes merged (art/vs1-world-fixes @288f9ad, merged into this branch, base not reset)
Reviewed by DES: Tamer Center entry from the world (entrance (45,50), reach 2; matches `tamer_center_demo_spec.md` TC-F4 / D-DES-078; the older draft tilemap marks (46,50), both inside reach), habitat label above the world, camera bounds = map, reachability unit tests. Priority in the world menu and on the interact key: NPC, then Investigate, then Tamer Center (no NPC or discovery point stands near the door). Browser-verified (journey 94/94): no Tamer Center prompt at the spawn tile, prompt at (45,51) with no competing button, the button opens the Tamer Center screen, the forest label shows in the forest and none in town. Label wording is "PH_Dense Forest", "PH_River and Lake", "PH_Cave": the PH_ prefix is the placeholder-name rule; final habitat names are a design/text decision. DES UI, battle placement (7b18c81) and CI fix (63fcb0a) are unchanged; layout, placement, CSP checks pass. Merge fix by DES: duplicate `habitatAt` import.

## ART world presentation pass merged (art/vs1-world-fixes @0895f4f = 919e11b + Eel Pool marker fix; merged into this branch, base not reset)
Reviewed by DES. Browser journey 98/98 (DES run): habitat entry banner and top label use plain names ("Dense Forest", "River and Lake"); Investigate and Talk prompts use plain names; gold "!" markers over available Tamers; pulsing ring at the Tamer Center door and at both discovery points. **Eel Pool marker: visible and not obscured** (ring around the whole pool, dark underlay; checked by object state and `e2e/out/22_poi_ph_01_near.png`). Collision: ART changed art props only; server collision data is untouched (layout, placement, 152 unit, 3x42 integration, CSP 5/5 pass).
**Naming finding (open, text decision):** only the overworld drops `PH_`. Battle, Collection, Formation, Tamer Center, dialogue and starter screens still show "PH_Sprigdeer", "PH_Cave Prospector". Consistent policy needed (one switch in `nameOf` would change all screens and the tests that assert PH_ names). Not changed without a decision.

## Playtest build, S-1 and S-2 (ENG changes reviewed by DES)
See `docs/reviews/S1_S2_REVIEW.md`. Backend pin is now `7ddeb16` (branch, not backend main). DES ran: S-1 test red without the fix, green with; guest switch OFF refuses guests (403, no account) and the client falls back to sign-in with a working registration screen; switch ON reaches the world; starter Beasts cannot be harvested (server refuses, button disabled); `dist-playtest` is labelled and carries demo taming; production `dist` still passes the gate. Whole suite on the new backend: journey 98/98, integration 44 x3, unit 153.

## Content counts against GDD §2.2
| Item | VS-1 target | In data | Status |
|---|---|---|---|
| Region | 1 | `region_ph_01` 96x70 | **DONE-VERIFIED** (S+B). The layout IS the DES tile design (`documentation/design/world/tilemap`, town v2: 96x70, 153-rectangle collision cover, Angler (68,55), POIs (86,40) and (48,3)). Only the data *comments* still say "ENG placeholder" (stale; fixing needs a Wildlands data commit, which needs approval). Browser walk: spawn, gate closed then open, cave entry, both POIs |
| Habitats | 3 | forest, river/lake, cave | **DONE-VERIFIED (B)**: each yields a server-rolled habitat encounter whose enemy belongs to that habitat, fought to a server result through the screens |
| Beast species | 8 | 01-08 | data DONE; every species draws as a neutral placeholder (L, B); seen as enemies in the browser: 01, 02, 03 (forest), 04 and 07 (river, cave), 05 (Eel Pool), 07 (Hollow). Not yet fought in the browser: 06, 08. **No approved art** (Director decision: acceptable for now) |
| Ability cards | ~24 | 25 | unlock/equip rules S; the live card dock shows the server's list (B). Per-card effects are server rules; DES has not tested each card through the client: **BUILT-UNVERIFIED** |
| NPC Tamers | 3-4 | Scout, Angler, Prospector, Warden | Scout, Warden (win), Prospector (defeat) fought in the browser; Angler only interaction at S |
| Discovery locations | 2 | Eel Pool, Glimmer Hollow | both **DONE-VERIFIED (B)**: Investigate, approved fight (Sparkeel L7, Glimmerbat L9), marked done by the server. First-visit BC bonus deferred (Director: pending confirmation it is mandatory) |
| Tamer Center | 1 | recovery, potion | **DONE-VERIFIED (B)**: times shown, Use Potion (hp 5 to 30 of 84), Buy Potion refused without BC ("Not enough BC."), fainted list, Recover all (server timers 119 s / 29 s) |

## The nine VS-1 systems
| System | Status | Evidence |
|---|---|---|
| 1 Tamer creation | **DONE-VERIFIED (B)** | by hand: sign-up, creation screen, Start adventure |
| 2 Overworld | **DONE-VERIFIED (B+S)** | steps, refusals, reconnect, refresh, touch pad, gate |
| 3 Habitat encounters | **DONE-VERIFIED (B)** all three habitats | |
| 4 Capture | **DONE-VERIFIED (B)** | |
| 5 Taming (sandbox PHP) | **DONE-VERIFIED (B)** | player-facing Tame with payments off (message, no charge) and on (purchase pending); the sandbox provider confirmation is called from the test (there is no pay screen yet: **INCOMPLETE** for real players, payments stay off by flag) |
| 6 Progression | S, partly B | EXP/levels/cards rules S; no browser test of a level-up screen or card equip |
| 7 Combat | **DONE-VERIFIED (B+S)** | victory, defeat, draw rule (S), reconnect |
| 8 Harvest | **DONE-VERIFIED (B)** | warning screen, hold gesture, server removes the Beast, BE credited once |
| 9 BC/BE ledgers | S, wallet screen B | |

## Starter selection and progression gates
Starter screen (3 starters, final choice, free) browser-verified for Mudhorn; Sprigdeer and Hoodfang paths are S only. Gates: cave gate closed until the Warden (B: refused, then open and walked through), Glimmer Hollow after the gate. Objective strip (PROPOSED text) now follows the server state (B).

## Fixed in this cycle
- Objective strip said "Head to the forest" after the Warden: now derived from Beasts and server state (ISSUE-1 closed, B).
- Defeated Warden still showed "Talk": now "PH_Gate Warden: defeated", disabled (ISSUE-2 closed, B).

## Remaining gaps (ordered)
1. Human desktop playtest and Redmi 14C validation (cannot be done here).
2. No approved Beast art (placeholders accepted for now).
3. No player-facing payment screen; the sandbox confirmation is test-driven.
4. Not browser-tested: level-up and card equipping screens, Scalewall and Stinkbloom fights, Sprigdeer/Hoodfang starter paths, the Angler fight, repeat-after-cooldown of Tamers, recovery completion (waits 2 min).
5. Stale "ENG placeholder" comments in region/POI data (Wildlands repo; needs approval).
6. ENG's security items; GitHub Actions result on the final tip (ENG/CI).

## Finalization update (DES, 2026-12-24, after Director's "VS-1 FINALIZATION")
Repository https://github.com/altasme/Hiraya-Phaser · branch `des/integration-on-main` · base `be56189` (CI run 51582646914 green). The commit that holds this section is stated in `documentation/handoff/design.md` of the Wildlands repo and in the end-of-session report.
- **PH_ removed from everything the player sees** (Director item 2): names are cleaned where they are loaded (`src/data/names.ts`, `str()`), and `src/display.ts` is a safety net on every Phaser Text. Internal ids and data files are untouched. Proof: unit `tests/unit/display.test.ts`; journey checks that no drawn text contains `PH_` in the world, Collection and each starter screen. Not screen-scanned: battle, Formation, Tamer Center (covered by the guard, not by a scan).
- **Journey is now 129 steps** (was 98), all passing in my local run on backend `7ddeb16`: River Angler fight and cooldown, level-up through a won fight with the result screen, Collection card equip/unequip (server stores it), all three starter paths by hand (Mudhorn, Sprigdeer, Hoodfang): register, create, starter screen, choose, server row, guided first fight enemy (Mudhorn gets Hoodfang L2; Sprigdeer gets Mudhorn L2; Hoodfang gets Sprigdeer L2), and all eight species met as enemies.
- Test-script lessons (no product defect): card rows are top-left anchored, so the helper aims inside them; a SQL level drop must also reset stored cards (a level-1 Beast cannot carry a higher-level card).
- Still NOT covered by the browser journey: Scalewall and Stinkbloom as named fights, tamer cooldown rematch timing, recovery completion (2-minute timer), Windows/Firefox/Safari, Redmi 14C. No human has played.
- Human playtest form: `docs/HUMAN_PLAYTEST_CHECKLIST.md`; build steps: `docs/PLAYTEST_SETUP.md`.
