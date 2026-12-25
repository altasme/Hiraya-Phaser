# DIRECTIVE: VS-1 PLAYTEST REMEDIATION (issued by ART at the Director's request, 2026-12-25)

> **SUPERSEDED / NOT A DIRECTIVE.** This was an ART draft written before the Director's typed directive "VS-1 Presentation and Gameplay Recovery" arrived. That directive governs; where this text differs (for example Beast art stays behind the species approval sheet, battle entry follows DES decision D-DES-092) this text is void. Do not treat it as a Director directive.


To: DES, ENG, ART. From: Director (drafted and issued by ART on his instruction after reading the repo).
Supersedes for these four items: the ART freeze in the "Begin VS-1 human playtest" directive. Candidate `a0496cbfe24b1a84b0e282f616aa7df7c863fae4` stays frozen as **Playtest 1 (placeholder baseline)**; every change below targets a new candidate, **Playtest 2**.

## 0. What the repo shows (evidence, not opinion)
| Director observation | Cause found in the code and docs |
|---|---|
| "The world is full of placeholder art. Where is the art we paid credits for?" | `docs/PLAYTEST_CANDIDATE.md`: the candidate contains **no ART work at all**. `PreloadScene.ts` loads `assets/world/placeholder/world_ph__*` (terrain, props, Tamer, NPCs, landmarks). Credit-generated art exists but was never integrated: cave batch (9 credits) on `art/cave-corrections` @0aa8428, Tier 1 (7 credits) on `art/first-world-production` @af3d95e, sample pack (8 credits) on `art/world-sample-pack`. They were held behind "do not integrate until approved" rules, so the playtest ran on the baseline. That is a process failure of the sequence, not a rendering bug. |
| "Walking is weird: tile by tile, animation tile by tile" | `src/world/tamer.ts`: the Tamer only slides **after the server confirms one tile** (`slideTo`), the next step is requested only after the slide ends (`!this.moving && this.held`), so a held key makes request, wait for round trip, 260 ms slide, repeat. Start and stop poses (`START_COLUMN`, `STOP_COLUMN`, contact frame) fire per tile and the walk phase restarts between tiles. `STEP_GAP_MS = 260` in `controller.ts`. Movement is server-authoritative one tile per request; nothing is continuous. |
| "Why are the Beast arts not in use?" | `src/art/beast_placeholder.ts`: `APPROVED_SPECIES` is an **empty set**. By the Director's 2026-12-24 directive M1 art is REJECTED, Batch 1 (`beasts_v2`) is NOT approved, **0 of 8 approved**, so every species shows a neutral placeholder and both sets are stripped from `dist/`. The art exists (`public/assets/beasts`, `beasts_v2`); it is switched off by policy, not lost. |
| "Upon encounter you should not set up formation" | GDD §8.3 / D-DES-035 (Director-approved earlier) requires a pre-battle formation confirmation; the client sends `confirmBattle(battleId, formation)` (`src/battle/flow.ts`) and the checklist item 6 says "you can confirm your formation and start". GDD §5.6 already specifies a 0.6 s screen transition into battle, but the encounter shows a confirmation screen first. |

## 1. WORLD ART: show the generated art (owner ART, integration with DES and ENG)
1. ART delivers an **integration bundle** (one branch off `des/integration-on-main`, no rule or collision data changed): cave corrections, Tier 1 production layer (2,104 props, no plaza solids), props atlas (1024x1766), terrain additions. DES re-runs the art-layer checker on it. ENG applies the page split (terrain pages at most 2048 px tall, tile index unchanged; `tools/split_terrain_atlas.py` on `eng/cave-atlas-review`).
2. Include the Phase 1 proofs from `art/first-world-master-plan` (forest pockets, water, paving grade, plaza apron) **only after** ENG sets a tile budget (periodic or shared sets, not one tile per cell).
3. Plaza furnishings that are solid (stalls, cafe, notice board, planters) go in once DES supplies footprints and the Director approves the rectangles; the medallion and inlays are non-solid and go first.
4. Gate: ART real-game before/after captures at gameplay scale, DES checker clean, ENG atlas/texture memory report, Director approval. **No placeholder world art may remain visible on the golden path in Playtest 2** (terrain, props, landmarks). The grey Tamer mannequin and the NPC figures are also placeholders and are not credit-generated: see Decision D2.

## 2. MOVEMENT: continuous, not tile by tile (owner ENG, rules with DES)
Acceptance, measured in the browser at 60 fps: holding a direction key moves the Tamer at **constant speed with no stop between tiles**; the walk cycle loops continuously while moving and the stop pose plays only on release; turning is immediate; the on-screen D-pad behaves the same; a rejected step snaps back without a visible hitch; Redmi 14C feel is a gate.
- **Phase A (do first, no rules change):** pipeline the steps. Send the next step request while the current slide is about 60-70% done so confirmations arrive before the slide ends; make slide duration equal the server step gap (260 ms) so motion chains seamlessly; drive the walk phase by distance travelled across tiles without resetting; apply start/stop poses only on the first and last step of a run; keep reconcile (move_reject teleports back) intact.
- **Phase B (only if A does not feel right to the Director):** sub-tile continuous position with server validation of path segments. This changes the server model (integer tiles, D-30) and needs a decision from the Director.

## 3. BEAST ART (owner Director decision, ART executes)
Policy is 0 of 8 approved. Decision D1: approve a set for Playtest 2. ART recommendation: **Batch 1 (`beasts_v2`)** is the stronger set (checked side by side with M1 just now: more detail and finish); Scalewall is conditionally approved in the record. Once approved, execution is one line plus folders: add species to `APPROVED_SPECIES`, ship `public/assets/beasts_approved/<id>/`, remove them from the dist exclusion, verify portrait, card and battler for all eight in battle, collection and cards. ART supplies bbox/anchor checks; ENG ships.

## 4. ENCOUNTER FLOW: no formation at battle time (owner DES rules, ENG implementation, ART transition)
New flow: **Encounter trigger, transition (Pokemon-style cue, 0.6 s per GDD §5.6), battle starts.** There is no formation confirmation, no position fixing and no cancel screen at encounter or battle time. **Formation is edited only in the menu (Collection / Formation) and saved.** The battle uses the saved formation.
- DES: record the decision (this reverses the pre-battle part of D-DES-035 / GDD §8.3 and checklist items 6-7), update §8.3, §5.6 and Q-FM3; specify behaviour when the saved formation is missing or invalid (recommend: block the encounter with a plain message pointing to the menu, never auto-start with an illegal party); formation stays locked in combat and Reposition stays unavailable (unchanged).
- ENG: `confirmBattle` no longer needs a formation payload; the server starts from the saved formation; keep the persisted pending encounter (cancel never rerolls) or replace it with an immediate start, DES to say which; update integration tests and the journey.
- ART: transition design and implementation within the existing scene system (flash/swirl plus fade, under 0.7 s, readable on a phone), then battle intro; real-game capture evidence.

## 5. QUALITY BAR (the Director's last question)
Honest answer: Playtest 1 is not an AAA-like presentation. It verifies systems on placeholder art; passing 131 automated checks says nothing about look or feel, and ART's proposals sitting on branches did not help the playtest. Playtest 2 must meet this definition before testers are invited: (a) no placeholder art on the golden path (world, Beasts, battle); (b) continuous movement; (c) transition into battle; (d) formation only in the menu; (e) screenshots and a short capture video at gameplay scale reviewed by the Director **before** any tester sees it. Anything not yet at final quality is listed openly as such.

## 6. Order, owners and gates
1. D1 to D3 decided by the Director (below). 2. ENG Phase A movement and encounter-flow change; DES rule record in parallel. 3. ART integration bundle and Beast set (after D1) and battle transition. 4. DES and ENG validation on the new SHA. 5. Director reviews captures and video. 6. Playtest 2. No credits are spent and no payment, production, deploy or infrastructure change is made by this directive.

## 7. Decisions required from the Director
| # | Decision | ART recommendation |
|---|---|---|
| D1 | Which Beast set is approved for Playtest 2 | Batch 1 (`beasts_v2`), subject to his look at the eight sheets |
| D2 | Tamer and NPC placeholders: commission new character art now (credits), or keep the accepted Tamer walk sheet for Playtest 2 | Keep for now, plan a character pass next; ART will give a credit estimate before any spend |
| D3 | Movement scope: Phase A only, or authorise Phase B if A is not enough | Phase A first |
| D4 | Integrate cave corrections and Tier 1 art into the candidate now | Yes, per section 1 |

## 8. NOT done by this document
Nothing is implemented. No code, art, credits, deploy or merge. It states causes found in the repo and the plan; every item above still needs implementation, validation and Director review.
