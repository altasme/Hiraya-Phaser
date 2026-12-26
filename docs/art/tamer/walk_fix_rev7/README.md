# Feet alignment on the approved walk (rev 7, includes the rev 6 arm fix; ART, 2026-12-26; 0 credits)
Director: "Feet aint aligned". QA at 8x: (a) side shin entered the boot through its side; (b) front/back boots were profile shapes with toes pointing outward; (c) side idle far boot peeked out. Changes in `tools/art/make_tamer_skinned_v6.py`; joints, timing, head and ankle/sole positions unchanged.
a. The shin now ENDS at the boot opening: the boot hangs from its opening centre (measured from the painted boot top, not the bounding box), rotates about it, and the sole stays on the pivot line (sole row 127 in all 64 frames).
b. Front/back boots: the straighter half of each painted boot is kept and mirrored, so boots are symmetric and centred under each shin (no duck feet).
c. Side idle: the stance offset of the two feet is 1.3 px instead of 3 px, so the far boot is tucked behind the near one (idle only; walk frames untouched).
Files: `feet_8x_top_rev6_before_bottom_rev7_after.png` (cell order: front idle, front walk, front walk b, back idle, back walk, side idle, side stride x3), `walk_4dir_rev6_top_rev7_bottom.gif`, `tamer_m_skinned_v6_rev7_sheet.png`. Appearance test regenerated.
Verified: head rows identical to the approved sheet in all 64 frames; sole row 127 everywhere.
Limits: symmetric boots are a mirrored half (they lose the painted toe shape in front/back; the front boot is a plain rounded boot); the boot opening has no painted lip where the shin enters; satchel does not swing; not browser or device tested; not Director-judged.
