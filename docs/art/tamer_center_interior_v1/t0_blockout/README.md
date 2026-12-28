# Tamer Center interior T0 BLOCKOUT (free, 0 credits). Director: "Use recommended choices" (4 NPCs, stairs and extras = decor, layout per DES v2 b41155e, art painted properly from the concept).
NOT final art. This only lets ENG/QA wire and walk the room now.
## Files
- `bg_blockout_2304x1280.png`: concept x1.378, 36x20 tiles of 64 px, origin top-left. Figures removed by script.
- `occluders/*.png` + `t0_layout.json` (`occluders[]`: x,y,w,h in px, `base_y`): 6 plants, 4 lantern plinths, door lintel cut from the BG as rects; draw over the Tamer when the Tamer's feet y < base_y. Rects are PROPOSED (+-1 tile) and will be redone on the painted art.
- `t0_layout.json`: size, entrance (17,17), exit doors, the 4 NPC tiles (receptionist 18,8; healer 24,10; shopkeeper 33,7; seated visitor 4,11) from DES v2. Collision is DES's `interior_v2.json`; I add none.
- `t0_full_preview_with_test_tamers.png`: static render, our Tamer at game scale (not the running game).
## Known defects (honest)
- Scripted figure removal is crude: 8 smudges where figures stood (receptionist, shopkeeper, healer, cap attendant, lounge visitor, crystal viewer, board reader, player) and one rectangular patch beside the healer (x~1525-1600, y~540-595). Visible at game scale. Cannot be fixed by script (figures stand against furniture); the clean painted BG (T1) fixes all of it.
- NPC sprites are not included (cutouts from the concept were unusable): NPCs need T2 (Tamer-style painted heads on our body) or a PH_ marker meanwhile.
- Occluder test not run in the game; the walk-behind crop shows the pieces only.
## Proposed paid stages (each needs a typed Director approval in the ART session; none started)
T1 painted BG in 4 sections: expected 4 credits, cap 8. T2 four NPC head sheets: expected 4, cap 8. Total expected 8, hard cap 16.
