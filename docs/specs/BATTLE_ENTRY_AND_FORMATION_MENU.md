# SPEC (DES): battle entry and the formation menu
Status: PROPOSED by DES for the Director's playtest-presentation reset (2026-12-25). Rules unchanged: no new rules, no economy change, no server change expected (ENG: `battle_confirm` without a formation already uses the saved one). Priority label: PROPOSED until the Director confirms.

## 1. Flow
Encounter or NPC challenge, then transition, then battle. Nothing the player must set up in between.
1. **Trigger** (server decides): wild encounter on a step, or "Challenge" on an NPC Tamer. Movement input is ignored from this moment.
2. **Pre-checks outside the fight** (client, before the transition starts; no dialog mid-encounter):
   - No Beast in the party is battle-ready: no wild encounter starts (server refuses, as today); the HUD shows the existing message "Your Beasts need rest. Visit the Tamer Center." For an NPC challenge the same message appears instead of the transition.
   - A saved formation that is invalid or incomplete (ENG finding: the server's `battle_confirm` without a formation returns `invalid_formation` and the encounter stays pending; the earlier DES text about silent server correction was wrong for this path): the client calls `battle_cancel` (wild encounter persists, NPC battle is discarded), removes the transition, and shows the existing "can't battle" message with an "Open formation" button to the menu. Walking stays possible. No battle starts with a formation the player did not see. Recorded as D-DES-092.
3. **Transition** (section 3), 0.8 s wild, 1.1 s NPC.
4. **Battle opens ready**: server status goes setup then active without any screen. The client calls `battle_open`, then `battle_confirm` with no formation, as soon as the transition covers the screen (so the load happens behind it). Result: first command prompt is on screen when the transition ends. If the server is slower than the transition, the transition holds on its last frame with the "Hiraya" loading mark, never shows the old setup screen, and times out after 8 s with the existing network error and a way back to the world.
5. **Flee/Cancel**: stays a battle command (existing). No "Not now" button before the fight.

Removed from the player's path: the "Check your formation, then press Fight" screen, the in-battle "positions cannot change" notice, and every Fight/Not now button on the formation screen. The server setup state stays internal.

## 2. Formation menu (the only place positions change)
- **Where:** Main menu > Party (the collection screen) > "Formation" button. Also reachable from the Tamer Center. Not reachable during a battle.
- **Model (unchanged):** three rows Front / Mid / Back, up to three Beasts in the field, up to three in reserve; drag or tap-select a Beast then a slot; "Save" writes the formation (`PUT formation`), "Cancel" discards. Existing rule errors keep their existing text.
- **Copy changes:**
  - Title: "Your formation".
  - Hint line replaces "Positions cannot change once the battle starts.": "Set your positions here. Battles start with this formation."
  - Slot label suffix "(changed by the server)" becomes "(adjusted)", shown until the player saves.
  - A Beast that is fainted or recovering shows its state and cannot be placed in the Front/Mid/Back rows (existing server rule; the message stays).
- **Persistence:** saved formation survives reload and logout (server stores it).
- **Acceptance:**
  - Journey: encounter, NPC challenge and Warden fight never show the confirmation screen; the battle is playable right after the transition.
  - Journey: save a new formation in the menu, start a battle, the battle's Beast positions equal the saved ones.
  - Journey: faint the front Beast, start another fight: server correction happens, log line shown, no blocking dialog.
  - Journey: all 8 existing formation tests at 5 screen sizes stay green, the "Fight / Not now" cases are removed, replaced by the above.
  - Layout test: formation screen has no overlap at the 5 sizes with the new hint text.
  - Human check: a new player can find the Formation menu without help (record the result).

## 3. Transition brief (original design; no franchise imitation)
Do not use a spiral, horizontal stripes, a flash-black-and-white sequence or a "VS" splash, which are the signature of existing creature-collection games.
- **Concept: "Canopy Iris".** Leaf-shaped petals of the world's own foliage and light close inwards from the screen edges to a circle around the Tamer, then the circle widens into the battle backdrop for the habitat (forest, river or cave).
- **Wild encounter (0.8 s):** 0.1 s camera shake and exclamation marker over the Tamer; 0.4 s petals close in the habitat's colours (green leaves forest, teal ripples river, violet crystal shards cave); 0.3 s opening into the battle with the wild Beast sliding in from the side.
- **NPC challenge (1.1 s):** same iris, with a banner "<Tamer name> challenges you!" for 0.4 s before the petals close; the Tamer sprite and the NPC face each other in the opening shot.
- **Accessibility:** a "reduce motion" setting replaces the iris and shake with a 0.3 s fade. The transition never flashes more than 3 times per second.
- **Art:** ART makes the petal/shard shapes only if ENG cannot build them from existing foliage sprites; **no credit is authorised for this** (no new generation); ENG may draw them procedurally as shapes.
- **Audio:** none exists yet; hook points only.

## 4. Division of work
- DES: this spec, copy, rule check, journey and test updates, audit re-run. 
- ENG: implement flow and transition, remove the setup/Fight screen and buttons, keep the protocol (`battle_open`, `battle_confirm` without formation, `battle_cancel` for flee).
- ART: no work unless a verified visual defect appears.
- Not decided: music/sound, exact timings after the first human look, per-habitat transition art beyond colour.
