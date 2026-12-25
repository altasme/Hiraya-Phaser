# DIRECTIVE: VS-1 playtest remediation (issued by DES on the Director's findings of 2026-12-25)

**SUPERSEDED by the Director's typed directive "VS-1 PRESENTATION AND GAMEPLAY RECOVERY" (2026-12-25); see `docs/DES_PRESENTATION_RECOVERY_ACCEPTANCE.md`. In particular the Beast-art assumption in order 2 below is WITHDRAWN: the Director requires the policy in `docs/art/BEAST_PLACEHOLDER_POLICY.md` not to be silently overridden; ART submits a species-by-species approval sheet first.**

(Original status: DRAFT DIRECTIVE from DES, based on the Director's message and a read of the repo. It overrides the playtest freeze for the items below only.) The Director corrects or confirms it. **Playtest invitations are suspended until items 1 to 4 pass a DES check and a human look.** VS-1 is not accepted.

## What the repo shows (facts, from the code on `des/integration-on-main`)
1. **World art.** The client loads `public/assets/world/placeholder/world_ph__{terrain,overlay,props}_atlas.png` (`src/art/PreloadScene.ts:38-43`). Everything ART generated afterwards with credits sits on unmerged branches and is not in the build: `art/cave-corrections`, `art/cave-production`, `art/first-world-polish-v2`, `art/first-world-production` (Tier 1, 7 credits), `art/first-world-master-plan`. I reviewed their layer files for placement only; none was integrated. Reason: the earlier rule "no ART integration until DES/ENG review, Redmi 14C and Director approval", then the playtest freeze.
2. **Beast art.** `src/art/beast_placeholder.ts`: `APPROVED_SPECIES` is an empty set, so every Beast is a grey "?" placeholder in production and test builds. The credit-made sets exist in the repo (`public/assets/beasts`, M1 rejected; `public/assets/beasts_v2`, Batch 1 with battler, card and portrait for all 8 species) but the build strips them (`keep-rejected-art-out` plugin in `vite.config.ts`). Reason: the Director's 2026-12-24 directive "M1 rejected, Batch 1 not approved, nothing approved".
3. **Walking.** One step is sent, the Tamer waits for the server's confirmation, then glides one tile; `STEP_GAP_MS = 260` (`src/world/controller.ts:9`, `step()` returns `busy` while a step is in flight). The animation phase follows distance (`src/art/tamer.ts`), but because motion arrives in separate tile hops the walk looks like stop-go. This is how DES built it, to keep the server authoritative.
4. **Battle entry.** The server flow is `battle_open` then a confirmation screen "Check your formation, then press Fight" (`src/ui/UIScene.ts` `s_formation`, `src/battle/flow.ts confirm()`), then battle. The Director's requirement removes that screen.

## Orders

### 1. Show the generated art (ART proposes, DES + ENG integrate, Director approves the look)
- ART delivers ONE integration branch based on the current candidate containing the best existing generated world art: Tier 1 production layer and atlases, cave corrections, whichever polish v2 parts are already produced. **No new credits.** Placeholders that remain must be listed per object.
- DES checks collision and reachability on the committed layer with `docs/reviews/art_layer_check.py` (already: 0 key tiles covered, 0 reachable tiles lost, ring stones non-solid per Director). ENG checks atlas memory and the Redmi 14C. Plaza stalls/cafe/notice board stay out until the Director approves rectangles.
- Acceptance: a tester sees the produced art, not placeholder tiles, in the forest, river, town and cave.

### 2. Use the Beast art (Director decision needed on one point; DES assumption below)
- **Assumption (the Director's message "why are the beast arts not in use"):** the 2026-12-24 hold is lifted for `beasts_v2` Batch 1 for the playtest. `beasts` (M1) stays rejected. If the Director wants a different set, say so.
- ENG/ART: add the 8 species to `APPROVED_SPECIES`, move files to `public/assets/beasts_approved/`, stop stripping them from production and playtest builds, and show portraits and cards in collection, party, battle, capture and Tamer Center. Every species must show art everywhere; a grey "?" anywhere is a defect.
- Acceptance: DES layout tests (no sprite or nameplate overlap) pass with real bounds, then human look.

### 3. Continuous walking and a smooth walk animation (ENG owns the movement code, DES owns the rule check)
- The Tamer moves continuously while a direction is held: no stop between tiles, no waiting for each confirmation before the next move. Walk animation phase follows distance, with start, stride and stop frames, and facing changes without a hitch.
- Server stays authoritative. Required design (ENG to confirm, DES to review): the client predicts movement, sends tile steps ahead within the server's step rate (4 per second today, so speed is about 4 tiles per second, to be tuned and agreed), interpolates the sprite smoothly through queued steps, and on a rejection or resync it eases back to the server tile. Collision, gate, NPC tiles and encounter triggers still decided by the server; an encounter stops movement and starts the transition.
- If continuous speed needs a higher server step rate, that is a rule change: ENG proposes the number, the Director approves, nothing is changed silently. NPCs and camera follow smoothly (no snapping).
- Acceptance: automated test that sprite position changes every frame while a key is held and never rests at a tile centre between steps; a recorded video; human check on desktop and Redmi 14C touch.

### 4. Battle entry: transition, then battle. No formation setup at encounter.
- Flow becomes: step triggers encounter or NPC challenge, then a short battle transition effect (screen flash/swirl or wipe, camera, music cue if audio exists), then the battle opens ready to play.
- The "Check your formation" confirmation screen no longer appears. The client confirms automatically using the player's saved party and formation (`battle_confirm` sent by the client, no UI).
- Positions and party order are set ONLY outside battle, in the menu (formation screen reachable from the main menu / collection). The server already stores the formation; the in-battle positioning and the pre-battle formation screen are removed from the player's path.
- Guards, to keep the server rules honest: if the saved formation is invalid (a fainted or missing Beast), the client does not open a dialog mid-encounter; it shows the existing "can't battle" message before the encounter with a link to the menu, or the server's correction is applied automatically and shown in the battle. ENG/DES agree this single rule in writing. Cancel/flee stays available in battle.
- Acceptance: browser journey asserts the confirmation screen never appears and the battle arrives after the transition; formation edits in the menu change the next battle.

### 5. Quality bar
The Director's challenge is correct: placeholder art, stop-go movement and a setup step before every fight are not a shipping-quality creature-collection experience. Each department lists, per item, what is missing against that bar in its handoff. DES adds a "feel" section to the human checklist: movement, transition, battle readability, art completeness.

## Departments
- **ART:** order 1 and 2 art handoff; no new credits; deliver one integration branch; screenshots of every changed area.
- **ENG:** orders 2 (build), 3, 4 client implementation, atlas memory, Redmi 14C; the sheer protocol point in 4 (auto confirm) and the rate question in 3.
- **DES:** rule check of 3 and 4, collision and layout checks, updated journey and tests, updated candidate record. DES does not merge anything not yet reviewed, never to `main`.
- **All:** no production deployment, payments or infrastructure spending; one candidate SHA at a time; reports with branch, commit, backend pin, tests, screenshots or video, open issues.

## Not decided here
Final look of every Beast, music/audio, whether the speed of walking changes the game rules, release date. The Director decides.
