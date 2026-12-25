# VS-1 web playtest: DES requirement audit and acceptance report (draft)
Repository https://github.com/altasme/Hiraya-Phaser · branch `des/integration-on-main` · client commit of the audited code: `4a8aca5fb7f9b4d21373ee1d034d7f49c60a6d54` (CI run 51602577884 green) · pinned backend `7ddeb1663f85f7aa8004f6a9cc2b5bda2d530bdb` (branch `eng/security-s1-s2` of altasme/Hiraya-Wildlands, not on its `main`). This file is committed on the same branch (its own commit is named in the DES end-of-session report).
**Status: audit only. No human has played this build. No Android test. No staging URL exists (ENG).  VS-1 is NOT accepted and DES does not declare it complete.**
Classes: **V** implemented and verified (what ran is named) · **U** implemented, not verified · **N** not implemented. "Automated" is headless Chromium against the real pinned server run by DES; it is never human or device proof.

## A. Content minimums (Directive §3)
| Requirement | Minimum | In data | Class | Evidence / gap |
|---|---|---|---|---|
| Playable region | 1 | `region_ph_01` 96x70 | V | server snapshot, walking, collision (integration + journey) |
| Habitats | 3 | forest, river/lake, cave | V | each yields a server-rolled encounter fought to a result (journey) |
| Beasts | 8 | 8 (Sprigdeer, Mudhorn, Hoodfang, Sailback, Sparkeel, Scalewall, Glimmerbat, Stinkbloom) | V data; U per species | all eight were met as enemies in the browser run; a fight played to its end **per species** is not asserted (see C) |
| Combat cards | 24 | 24 + the basic attack (25 files) | U | unlock/equip rules verified (integration, journey: equip/unequip stored by server); each card's effect was NOT individually exercised by DES |
| NPC Tamers | 3-4 incl. Warden | Scout, Angler, Prospector, Warden | V | Scout, Angler (won), Prospector (defeat), Warden (won, gate opens) in the journey |
| Discovery locations | 2 | Eel Pool, Glimmer Hollow | V | Investigate, fight, marked done (journey). First-visit BC bonus deferred by Director |
| Tamer Center | 1 | recovery, potion | V | times, potion, refused purchase, fainted list, Recover all start (journey). Recovery **completion** (2-minute timer) not run |

## B. Player abilities (Directive §3)
| Ability | Class | Evidence / gap |
|---|---|---|
| Register or enter through approved playtest flow | V | sign-up by hand x3 (journey); guest switch off/on (integration + playtest-build e2e). Staging flag value is ENG's |
| Exactly one free starter, server-side, once per account, never harvestable | V | all three starters by hand, DB row checked; harvest refused for starter (integration, journey, Collection shows "Starter Beast: can't be harvested"). "Once per account" second-claim refusal: integration test only |
| Enter and explore the region; move between habitats | V | walking, banners, habitat encounters (journey) |
| Wild encounters, battles, capture | V | encounter, win, capture result (journey) |
| Collection and Formation | V | open, select, equip, formation save/validation, layout at 5 screen sizes (journey, layout e2e) |
| Equip and use cards | V (equip) / U (every card) | see A |
| NPC Tamer battles, Warden | V | journey |
| Progression to Glimmer Hollow | V | gate refusal, Warden, gate opens, walk into cave, Hollow done (journey) |
| Warden gate needs three battle-ready Beasts | V (server) | enforced and integration-tested server side; journey proves refusal before the Warden is beaten |
| No extra starters, loaners or shortcuts | V | none in data; DEMO taming exists ONLY in the labelled test build and is excluded from `dist/` (release gate) |

## C. Directive §4 DES items
1. Audit against implementation: this document.
2. Remaining browser coverage: **done**: Angler, level-up, card equip, three starters, defeat, potion, taming purchase, harvest, second player. **Not done**: Scalewall, Stinkbloom and each remaining species as a named fight to a result; tamer cooldown rematch; recovery completion; final Sprigdeer-vs-Hoodfang guided fights beyond the first encounter.
3. Three starter paths: **V** (register, create, choose, server row, first guided encounter enemy and level).
4. Scalewall / Stinkbloom / Angler: Angler **V**; Scalewall and Stinkbloom **U** (met as enemies, not fought to the end by test).
5. Level-up and card equipping: **V** (L5 to L6 through a won fight; card toggled and stored).
6. Capture, Collection, Formation, NPC battles, Warden: **V**.
7. Known issues: Formation Cancel overlap **fixed and verified at 5 sizes** (earlier cycle). **SE sand dead end: changed, see D.**
8. Player-facing names: **V for world, Collection, starter screen (screen scan); U for battle, Formation, Tamer Center, dialogue** (covered by a guard on every drawn Text, not scanned).
9. Collision/interaction footprints vs artwork: **U**. Collision comes from DES region data (153 rectangles); ART's world pass kept every prop anchor and DES verified Tamer Center reach, markers and prompts, but no pixel-level comparison of every prop against the rectangles has been done. ART's later proposals (cave batch, composition pass) are NOT integrated and their footprints are NOT reviewed.
10. Human playtest checklist: `docs/HUMAN_PLAYTEST_CHECKLIST.md`. Acceptance report: this file; fill section F after human testing.

## D. SE sand dead end (found by map analysis of `region_ph_01`)
The pocket x73-87, y60-67 (120 walkable tiles) is reachable but belonged to no habitat: nothing happens there. Blocking it would put an invisible wall in a drawn path, so DES added it to `hab_river_lake` (rect `[73,60,15,8]`), a lake beach with river Beasts. Wildlands commit `2e3a2de6b0bd0f6d9ed41d89c2af320f7756ac1e` on branch `claude/stoic-bohr-s18sby` (data only). Verified by DES: data validator 39/39, DES content gate 98/0, server `data`, `overworld`, `core` 151 pass. **Now carried by ENG** as backend branch `eng/security-s1-s2-sand` @`6ad1fc15bdcc897ebec4544ef2543541baff0563` (= 7ddeb16 + this commit) and merged into the candidate with the client data synced (ENG branch `eng/pin-s1-s2-sand` @3627755). DES re-ran the full battery on the merged candidate against 6ad1fc1: tsc, build, gate, unit 155, integration 44, journey 129/129, layout, placement, CSP, playtest-build. Still not in the backend `main` (Director). Other findings from the same map: 435 walkable tiles are unreachable before the gate (the cave, by design); no other unreachable pocket outside the cave.

## D2. Director decisions of 2026-12-24 (finalization), status
- ENG `eng/vs1-finalization` @0385b1c: diff reviewed (a doc and one e2e script, no gameplay code) and merged `--no-ff`.
- HUD coordinates: hidden unless `vite dev` or `?debug=1` (`src/world/debug.ts`); position tracking unchanged; HUD box not drawn when empty. Tests: unit `tests/unit/debug_coords.test.ts`; journey steps "never shows raw tile coordinates after walking" and "?debug=1 still shows them".
- SE beach: ENG pin `6ad1fc1` merged; full battery re-run by DES on it (below). Both backend branches (`eng/security-s1-s2`, `eng/security-s1-s2-sand`) must stay alive.
- **Staging-configuration journey** (new, `npm run e2e:staging` = `e2e/staging_journey.mjs`): production client `dist/`, guest OFF, demo taming OFF. By hand: sign-in screen, guest refused (no account), register, create Tamer, choose Sprigdeer, server row, no demo-tame object, no `PH_`/coordinates, forest encounter, fight played with the real buttons to a server result (this run: defeat; a level-1 starter driven by a simple bot), reload keeps session and Beast state. 15/15 (DES run). It does NOT cover capture/taming (needs payments), NPC chain or cards.
- **Outcome scenarios, now verified (DES run, real server, pin 6ad1fc1):** `tests/integration/scenarios.test.ts` (5 tests, repeated 3x without flake): **Stinkbloom** (forest) and **Scalewall** (cave) wild fights played to the end: status `ended`, outcome victory with a strong party, exactly one settlement row per fight, a victory row stored (EXP gain depends on who fought and the level gap, so it is only checked not to decrease; the level-up is verified in the browser journey), client battle model never diverged; **tamer cooldown and rematch** (Angler): won fight sets `npc_state`, rematch refused at once, available again after the cooldown (FIXTURE: timestamp moved 25 h back, not a real 24 h wait), rematch counts as defeat 2, a **lost** fight (Cave Prospector) sets no cooldown and he stays available; **recovery completion**: fainted Beast into recovery, timer finishes (FIXTURE: finish time moved into the past, server completes on the next read), Beast healed to full, battle-ready, recovery row `done`; **staging taming path** (demo OFF, payments OFF): capsule capture stored untamed with a price, demo-tame refused, purchase refused `payments_disabled` with no purchase row, cannot join the party. Reproduce: `TEST_DATABASE_URL=... npx vitest run --project integration tests/integration/scenarios.test.ts`.
- **Individual card effects, now verified at engine level (DES run):** Wildlands `server/packages/data/test/real_cards.test.ts` (branch `claude/stoic-bohr-s18sby`, 26 tests): every real card (24 species cards + basic attack) is played in the real engine with the shipped numbers; checks AP cost, damage for power>0 and none for power 0, heal amount, each status applied to the right side (self/ally/enemy), and cooldown refusal. Mutation-checked (a changed card makes it fail). NOT covered: what each status does over later turns (stun skip, burn damage, slow order) beyond what the existing engine tests cover; cards used through the browser UI one by one.
- **ART world review:** `docs/reviews/ART_WORLD_REVIEW.md` (not approved yet: 1 blocking placement problem, 3 collision decisions).
- ART `art/cave-corrections` @0aa8428: positions reviewed against data only (see ART message reply); in-game verification, collision of every new prop, outer-rim check and walking-route verification NOT done; ENG texture review and Redmi 14C pending.

## D3. Evidence levels after the Director update of 2026-12-25 (read this before the tables)
- **Automated, real server (DES-run):** integration 53/53 (scenarios, cooldown/rematch, recovery, staging taming, beach habitat), unit 156, engine card test (Wildlands, 26). ENG-reported: clean-clone runs.
- **Browser-level, headless Chromium (DES-run):** journey 131/131 (one DES run on candidate content; ENG saw a test defect on an earlier version, fixed in 0e48ffd; repeatability is ENG's task), staging-configuration journey 15/15, layout, placement, CSP.
- **Human playtest: NONE. Redmi 14C: NONE. Live Cloudflare journey in a normal browser: NONE.** VS-1 is NOT accepted.
- Director ruling: Hollow ring front stones stay non-solid, no new collision rectangles.

## E. Not implemented / blocking external playtest (honest list)
- No HTTPS staging URL and no deployment (ENG; no paid infrastructure approved).
- No human desktop journey (Gate 2). No Android / Redmi 14C result (Gate 3).
- No gameplay recording; automated screenshots exist in `e2e/out/` only.
- Beast art is neutral "?" placeholders by Director policy; ART cave/composition/sample branches are not integrated.
- Mobile browser usability: ENG phone emulation 6/6 (ENG-reported, not run by DES); real device untested.

## F. Human test results (to fill)
Tester / date / commit / browser: ______  · Blockers: ______ · Majors: ______ · Minors: ______ · Verdict: ______
