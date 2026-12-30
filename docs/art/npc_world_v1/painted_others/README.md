# World NPCs PAINTED: River Angler, Cave Prospector, Gate Warden (PH_ placeholders)
Director typed in the ART session: "approve painted Angler, Prospector and Warden, cap 18 credits". Credits spent: 13 of cap 18 (9 first-pass images + 4 side-view regenerations after QA notes on 5c9dc3c: angler side x2, warden side x2); 5 unused. Scout pilot was 3 more (earlier approval).
Brief: DES npc_tamer_character_briefs_v2 (ages ~50 / ~62 / ~42); Director: each NPC has its own identity on the male Tamer base, not recolours.
Method: input = the script draft of each NPC at 3x on a flat background (gen_input_ref/); one GameLabStudio image per view (gen_raw/); the painted figure replaces the whole sprite (no composite seams). Background keyed with flood fill, downscaled 3x -> 192x288 frame (scripts/npcpaint.py). Same framing as the Scout frames (feet ~y257).
Hand fixes: prospector back view scaled 0.968 about the feet so the helmet finial fits the frame; angler rod line redrawn from rod tip to bobber (side/front) because the thin line was lost; angler side hat: stray hair tuft removed and the hat outline patched.
Files: <name>_painted_sheet.png (Tamer vs NPC front/side/back, same scale), frames/ (192x288 transparent), mocks/ (844x390 + x2 on the live phone captures phone_gate.jpg / phone_scout_marker.jpg of recovery/vs1-integrated; placeholder figures removed by patch-copy; NPC and male Tamer at the live scale ~0.56 zoom), gen_raw/, gen_input_ref/, scripts/.
## Fix round (QA on 5c9dc3c)
- Angler side regenerated twice: cream rolled sleeve now matches front/back; the second pass used a ref with the stray hair tuft above the hat erased, so the hat crown is clean. Fishing line from rod tip to bobber redrawn by hand (the thin line is lost in keying). Ghost line left of the rod in the back view removed. Rod butt on the front creel inpainted so the rod ends behind the glove.
- Warden side regenerated twice: cream sleeve; the ref (gen_input_ref/warden3_ref_side.png, npcs_w3.py) has the staff upright and the arm reaching forward to grip it, so the staff is upright, held in the glove, and clear of the face. Previous side outputs kept in gen_raw/superseded_v1/ (first) and not kept (the intermediate floating-staff pass).
## Weak points / NOT done
- Style gap: painted NPCs have richer shading and texture than the flat-shaded in-game male Tamer; they read as a different finish level at 4x, less so at phone size. Needs a Director decision.
- Standing poses only; no walk/idle/run; per-frame animation plan not quoted.
- Faces/heads are generated, not the Tamer head pixels (identity requested), so proportions are close but not identical to the Tamer.
- Warden side now has a stand collar (front has a V neck) and the arm reaches forward to the staff; Prospector side: pick shaft passes through the glove.
- Mocks: faint 1px grey residue on the gate door at x~392; the "Talk: PH_Gate Warden" UI label in the capture is left in the Prospector mock; the Angler mock uses a town-path capture, not a river.
- Not tested in game; nothing wired in; needs Director approval before any use. Names are display text only; data stays PH_.
