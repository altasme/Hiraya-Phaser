# Alignment fixes on the approved walk (rev 5; ART, 2026-12-26; 0 credits)
Director on the recolour sheet: "See what's not aligned? That should be fixed on or before we spend credits." QA faults fixed in `tools/art/make_tamer_skinned_v6.py` (drawing only; joints, timing, foot rows and head path untouched). Baseline = `docs/art/tamer/walk_test_qa/` (approved, left as it was).
Files: `tamer_m_skinned_v6_rev5_sheet.png`, `before_after_top_before_bottom_after.png` (3x; top row before, bottom row after; cells: front idle, front walk, back idle, back walk, side idle, three side strides), `walk_before_top_after_bottom.gif`.
1. Front/back idle legs differ in shade: far-leg shading now off when both feet are level (decided from the rig's feet) and only 7 percent otherwise (was 20 percent).
2. Front/back arms like pegs: shoulder moved 2.2 px in and 0.5 px down; the upper arm is drawn BEHIND the tunic, forearm and mitten stay in front, so the arm comes out of the armhole.
3. Side view tunic ahead of the hips: torso moved 1.7 px back over the pelvis (collar follows).
4. Side stride shorts: each shorts leg now covers 88 percent of its thigh (max 17 px, was 62 percent, max 13.5), so the thigh leaves the shorts at the hip.
5. Boots: tilt on a lifted foot capped at 35 degrees; planted boots unchanged (flat).
## Verified
Sole rows 126/127 in all 64 frames; head rows 0-30 pixel-identical to the approved sheet in all 64 frames; legs region (rows 100+) differs by at most 24 px per frame (longer shorts and the boot-tilt cap only); appearance test regenerated on the new script.
## Not fixed / limits
- The dark shape in each tunic armhole (front/back) is the painted armhole inside the tunic piece; it reads as an armhole but QA may call it a notch: removing it needs repainted tunic art.
- Mittens meet the forearm by overlap, not a painted wrist; satchel still does not swing.
- Not tested in browser or on a device; not Director-judged.
