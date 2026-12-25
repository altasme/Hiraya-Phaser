# B1 interim figures (ART, 2026-12-25): Tamer sheet v4 colour pass + 5 NPC images v2
PROCEDURAL, zero credits, NOT painted art. Same ids, same sizes, same anchors (Tamer 96x144 pivot 48,128; NPC 96x128 feet 48,122), so no code change.
- Tamer: grey mannequin -> coloured character (skin, hair, teal tunic, trousers, boots, pack, face with eyes in down/side views). Motion, soles (row 128) and cadence (96 px/cycle) unchanged from walk v6 rev 2. Generator: `tools/art/make_tamer_walk_v6.py`.
- NPCs (`world_ph__npc_{player,angler,prospector,scout,warden}.png`): re-drawn in the same style (outline, face, boots, role props: rod, hard hat + pickaxe, scout hat + satchel, warden helm + robe + staff). `player` (other Tamers) = the Tamer idle front frame. Generator: `tools/art/make_npc_figures_v2.py` (`TAMER_SHEET=<v6 sheet> OUT=<dir> python3 ...`).
- Runtime: `runtime_10_npc_nearby.jpg` (Trail Scout + Tamer), `runtime_10b_warden_nearby.jpg` (Gate Warden, Prospector + Tamer), from the real-server journey build.
## Not done / honest limits
- Painted Tamer and painted NPCs (the B1 target "painted") need commissioned art = credits = the Director's decision. These are a clean flat-colour interim, in a different style from the painted world props.
- NPCs are single static images (no idle animation, no walking NPCs); no NPC facing variants.
- Idle/stop stand 3 px taller than the walk mean (QA's note: kept small).
