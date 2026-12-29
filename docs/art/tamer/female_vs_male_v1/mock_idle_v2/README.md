# Female Tamer mock v2 (idle) - for Director approval, NOT for integration
Free, 0 credits. Basis: live female x2 layers on recovery/vs1-integrated 6695ec2. QA option (b): whole head lowered, male collar fit, no neck.
Views (5x composed, male | live female | new): `female_idle_front_5x.png`, `female_idle_back_5x.png`, `female_idle_side_5x.png` (left view = exact mirror, diff 0).
What changed (idle col 0, x2)
- Side: hair, ponytail, face, ears, eyes, head outline moved down 2 px together (no pixel redraw of the face; measured chin 82 -> 84 = male chin row). Collar, shirt edge, shoulder outline copied from the male same-frame pixels (region = collar bbox only). Nape gap under the ponytail filled with nape hair + 1 px outline row. Sideburn strand tapered to a point below the ear (skin fill). Pure-black pixels: live 326 -> 206 (rows <= 100 only).
- Back: ear-top skin bumps (the bright specks) removed; 5 hand-placed strand lines + male high-pass texture on the flat lower hair block; outline row where hair meets collar. 310 px changed (rows 52-76).
- Front: identical to live (0 px changed); head/chin already match the male there.
Weak points (honest)
- Side nape wedge and strand taper are rule-based, readable at 5x but not hand-painted; faint skin banding near the jaw/ear remains; jaw is ~1 px less deep than the male's.
- Back strands are straight-ish lines, hair block still reads simpler than the male's.
- Only idle col 0 viewed. `layers_x2/` was run over all 16 columns but walk/run/stop frames NOT reviewed, x1 walk and run sheets NOT done; do not integrate.
- Not loaded in the game.
