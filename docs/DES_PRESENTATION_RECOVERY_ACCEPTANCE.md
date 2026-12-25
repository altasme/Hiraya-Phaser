# DES: acceptance tests and verification duties for "VS-1 Presentation and Gameplay Recovery" (Director, 2026-12-25)
Authority: the Director's typed directive. Scope: existing VS-1 only. No new map, systems, credits, or change to the frozen battle baseline `7b18c81` (wide-V). Beast policy `docs/art/BEAST_PLACEHOLDER_POLICY.md` is NOT overridden: Beast art goes live only after the Director approves a species sheet. The current build is **not** the representative playtest; invitations stay suspended. VS-1 not accepted.

## A. Battle flow (DES owns). Spec: `docs/specs/BATTLE_ENTRY_AND_FORMATION_MENU.md` (@ff6a806)
Journey/integration tests DES will add once ENG delivers the flow. They are not added to the suite before then, because they would fail CI.
| # | Test | Level |
|---|---|---|
| B1 | Wild encounter: after the trigger the world pauses, a transition plays, the battle is playable; the confirmation/setup screen never appears (assert no `formation` screen opened during entry) | browser |
| B2 | NPC challenge (Scout, Angler, Prospector, Warden): same as B1, banner shows the Tamer's name | browser |
| B3 | Saved formation respected: set Front/Mid/Back in the menu, save, fight; the battle's positions equal the saved ones | browser + server state |
| B4 | Menu changes persist: save, reload page, reopen the menu: same positions; reload during a battle resumes it without resetting the formation | browser |
| B5 | Invalid or incomplete saved formation (fainted Beast placed, fewer than three Beasts, one Beast only): no battle starts, the client cancels safely (wild encounter persists, NPC battle discarded), the "can't battle" message shows with an "Open formation" button, the player can walk and fix it in the menu, then the next fight starts; with no ready Beast the same message shows (D-DES-092) | browser + integration |
| B6 | Cancel/flee still works from the battle; transition does not trap the player if the server is slow (8 s timeout returns to the world) | browser, with delayed server |
| B7 | Battle rules unchanged: existing 49 integration tests and journey steps stay green, wide-V layout test unchanged | automated |
| B8 | Transition honours reduce-motion and shows no more than 3 flashes per second | unit/browser |
Formation menu tests: the existing 5-screen-size layout test is kept; the pre-fight "Fight / Not now" cases are replaced by B3 to B5.

## B. Movement: DES owns the world rules and collision check
Server authority stays. Rules the continuous model MUST keep (DES will test; ENG/ART implement):
- M1 The client never ends a frame inside a blocked rect, a closed gate rect, an NPC tile, or outside the 96x70 region. Collision is checked against the same data as the server (155 rects plus gate flag).
- M2 Diagonal movement: speed vector is normalized (no faster diagonals). Sliding along walls is allowed; corner clipping into a blocked rect is not.
- M3 Server reconciliation: a position the server refuses is corrected by easing back, never a teleport through geometry; a gap above a set limit snaps with no animation (spawn, resync).
- M4 Encounters and interactions: an encounter or NPC/POI interaction stops movement on the server position, then the transition runs; interaction prompts still use the tile the Tamer stands in.
- M5 Gate: the Warden gate rect stays closed until `flag_ph_warden_defeated`; continuous movement cannot cross it by speed or lag.
- M6 Rate: the server's limits (teleport refusal 15 tiles, burst limit) remain; any change to them is a rule change that needs the Director's approval. The step rate/speed value must be proposed in writing.
DES tests (when ENG delivers): property test that random held-direction paths never enter blocked geometry on the client or the server; walls/corners/gate/NPC cases; latency simulation (0, 100, 300, 800 ms, 5% loss, a dropped connection and resume); frame-rate simulation (30, 60, 144 fps) gives the same distance per second within 5%; recorded video of a held-key walk with no rest at tile centres; Redmi 14C touch D-pad on the device (not emulation).

## C. World art: DES verifies placement and collision before ART integrates
For each integrated layer DES runs `docs/reviews/art_layer_check.py` on the committed file and compares with the runtime. Required: 0 sprites over NPC/POI/door/spawn tiles; walkable routes unchanged (1,777 tiles before the gate, none lost); solid props only on blocked tiles; ring stones non-solid (Director); no new collision rectangles without Director approval; pillar coordinates and gate corridor unchanged; plaza stalls/cafe/notice board only with Director-approved rectangles (the directive lists them as part of the north star: ART/DES prepare a rectangle proposal for approval, nothing is added silently). Runtime captures at normal gameplay scale are required evidence; screenshots alone are not acceptance.

## D. Beast art: DES checks
Per species: battler/portrait/card present at every use (battle, wild encounter, collection, detail, cards, formation, capture); alpha bounds and size class match `src/art/battle_layout.ts` tests; no overlaps at the layout sizes; wide-V and `7b18c81` untouched. DES layout test runs with the real bounds.

## E. Gates (Director's table)
World art, movement, Beast art, battle flow, formation, integration, device: each needs the evidence in the directive. DES reports only what it ran, and keeps separate: implemented, automated, browser, human, device, accepted.
