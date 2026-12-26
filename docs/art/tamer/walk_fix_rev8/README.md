# Detail fixes on the approved walk (rev 8; ART, 2026-12-26; 0 credits)
QA on rev 7 (b9a7c8e): legs, arm continuity and boot placement better; four details left. Changes in `tools/art/make_tamer_skinned_v6.py`; joints, timing, head and sole positions unchanged.
1. Front/back mittens: the wrist (centroid of the top of the painted mitten) is centred on the forearm axis, no step at the wrist.
2. Side stride knee: the squared skin end at the bent knee is hidden by a rounded skin disc (radius 4.4 px, colour taken from the top of the shin piece, drawn on the joint of both legs). Faint colour difference between disc and limb remains.
3. Side shorts: a single hip patch (interior fill of the shorts piece, no outline) is laid over the overlap of the two shorts legs, so the diagonal seam between them is gone; the hem lines of the legs remain.
4. Front/back boots: still symmetric; front boots get a rounded toe cap (lighter ellipse with outline) and rounded bottom corners, back boots get a heel seam and heel cup arc.
Files: `detail_6x_top_rev7_bottom_rev8.png` (cell order: front idle, front walk, back idle, back walk, side idle, three side strides, one more), `walk_4dir_rev7_top_rev8_bottom.gif`, `tamer_m_skinned_v6_rev8_sheet.png`. Appearance test regenerated.
Verified: head rows identical to the approved walk_test_qa sheet in all 64 frames; sole row 127 in all frames.
Limits: toe cap and heel seam are script-drawn, not painted; the knee disc has no outline; the shorts hip patch is flat; satchel does not swing; not browser or device tested; not Director-judged.
