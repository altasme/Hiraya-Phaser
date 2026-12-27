# World + battle HUD proposal v1 (ART, free mockups, 0 credits)

Raises the approved direction A "Lantern & Leaf" (QA, `claude/sleepy-johnson-94tfy2` docs/design/ui_v1) toward a shipped-product look. Static HTML rendered at 844x390 @2x; vector placeholder icons; not in the game. Beast art = `beasts_approved` only; battle positions = the agreed wide V (`vee.json`, unchanged). Only features the game has. Sample values (HP, level, quest text, time, 41% tame chance, "Strong" marker, Poison) are illustrative, **not tied to game data**.

Files: `hud_world.png`, `hud_battle.png`, `hud_icons.png`; source `hud.py` (needs QA's `docs/design/ui_v1` fonts, `vee.json`, beasts_approved, the world shot and the forest battle background beside it; the world shot had its old HUD inpainted out, so corners of the backdrop are smeared under the new HUD).

## What changed against direction A
- **Icon system**: 12 element discs (shape + colour, 40/22/14 px) so the element is never colour alone; UI glyph set (menu, talk, run, quest, flee, tame, end turn, bag, beasts, map, AP). Final art would be painted, same footprint.
- **World**: location plate with habitat icon; **party rail** with portrait, HP ring (green/amber), level, element chip, leader larger; **minimap** (round, N marker, player arrow, quest diamond) with clock; **quest tracker** (title, step, distance, progress notch); **analog stick** (d-pad stays as a setting, 112 px base, 52 px thumb); big **Talk** button (80 px); **Run (hold)** 60 px; Bag 44 px; menu 44 px. All targets 44 px+. Margins are 6-8 px; real phones need more (notch/gesture bar) and ENG must apply insets.
- **Battle**: plates with element chip, name, level, HP bar and numbers (player side only), active beast ring + marker; **turn-order strip** (6 portraits, current larger, green rim = ally, red rim = enemy); **Strong/Weak marker** and floating damage number; status tag (Poison 3) beside the plate; AP diamonds; command dock Flee | 5 skill cards with cost, element icon, effect | Tame with chance | End turn.

## Needs from other departments / open questions
- DES: do we show the tame chance, a clock and "Safe zone"? Are there 3 party slots in the world HUD? What are the real status effects and their icons? Is the minimap in scope for VS-1? None of this is verified in data; delete what the game does not have.
- ENG: analog stick vs d-pad, hold-to-run, press/scale animations, HP drain, turn order from the real queue, safe-area insets, 44 px targets verified on a device.
- Element names here follow `attack_table.json` ids (Pyro, Aqua, Terra, Volt, Aero, Cryo, Umbra, Lux, Arcane, Venom, Flora, Mecha), which differ from the sample labels in QA's mockup (Wind, Stone, Metal, Tide).

## Weak / not done
Lux and Mecha glyphs are both "spiky circle" at 14 px (distinguished by colour and inner shape; check on a device). Text at 8-9 px (HP numbers, level) is below a comfortable phone size: raise on device. No painted frames or icons (credit phase, needs a typed approval in the ART session). Not tested in Phaser, no portrait or desktop layouts, not Director-reviewed.

## Rev 2 (Director: approve HUD, capsule for Tame)
Tame glyph is now the game capsule (a tilted two-half pill, not a ball). Mecha is a hexagon nut and Lux a sun with a solid core, so they differ at 14 px. SVG paths for ENG: `icons.json` (24x24, stroke 2.4, mode f = fill, s = stroke) and `svg/*.svg` (white, one file per glyph). Still vector placeholders, not painted.
