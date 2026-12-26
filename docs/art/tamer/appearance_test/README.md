# Free appearance test on the approved walk (ART, 2026-12-26, 0 credits)
QA: "FREE work only: layered rig, recolour test, female on the same rig with stand-ins. The approved male walk (@4607740) must not change in motion."
`tools/art/tamer_appearance_v1.py` recolours or mixes the existing MALE painted piece sheets and then runs the approved walk script UNCHANGED (`tools/art/make_tamer_skinned_v6.py` = QA's walk_test_qa version, AMP=3 STILL=1). Result files: `contact_appearances.png` (front, back, side frame per appearance), `appearances_walk.gif` (back and side walking, 11 appearances), `sheets/*.png` (one 16x4 sheet each).
## Verified (automated, pixel level)
- The default appearance sheet is BYTE-IDENTICAL to `walk_test_qa/tamer_m_skinned_v6_sheet.png`.
- Opaque silhouettes of all 11 sheets are pixel-identical to it (0 differing pixels): recolouring cannot change the motion.
## What the test proves
- Skin tone (6 tones) by RGB scaling of the skin mask on head, torso, arms and the shin band of the legs: works, shading kept. Hair colour (6), eye colour (4, iris mask found as the dark saturated pixels around the white of the eye) work on the existing head.
- Slot mixing: top, pants (shorts band) and shoes (boot band) recoloured independently on one sheet: top1+pants2+shoes2 and top2+pants2+shoes2 render correctly on the rig. This is the colour/tint part of the slot system; separate painted options per slot are the same mechanism with different piece images.
## Limits, said plainly
- The "female" appearances (`f_standin_*`) are the MALE painted figure recoloured (skin, hair, tunic, shorts, boots). They prove the same skeleton and bake can drive a second appearance, NOT a female design: no female silhouette, hair or clothes exist yet, and the female painted parts are what the quote asks credits for.
- A true LAYERED rig (separate hair, eyes and facial-hair overlays on a bald head) was NOT built: the existing head has hair and eyes painted in, so there is nothing honest to layer yet. It needs the bald/eyeless head and hair images from the quote (credits). What exists is the piece-sheet level slot swap above, which the layered version will extend with overlay anchors.
- Dark skin tones: the brown mittens and skin arms become close in value (mitten outline still separates them); light skin looks pale on the unlit side; the far-leg shading is the walk's own.
- Eye colour is barely visible at world size, as expected. Hair recolour keeps the painted highlights but blond and grey clip some shading.
- Not tested in the browser, on a device, or with ENG's bake.
