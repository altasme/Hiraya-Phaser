# Painted NPCs in the world (Scout npc_ph_01, Angler npc_ph_02, Prospector npc_ph_03, Warden npc_ph_04)
Director approved the painted Scout (art/npc-world-concepts-v1 c7e1a4d). Frames: `public/assets/world/npc/scout/scout_{front,side,back}_x2.png` (192x288, = the male Tamer's 96x144 frame at 2x, pivot 96,256).
- Drawn at 0.5 scale: the same on-screen size and feet line as the male Tamer; soft ellipse shadow under the feet; depth = feet line (sorts with trees, the Tamer, the Tamer Center).
- Standing pose only. Faces the Tamer within 3 tiles: front (default / Tamer below), back (Tamer above), side (left-facing frame) and its mirror when the Tamer is on the right. No right-facing frame exists, so the mirror is used (the satchel swaps sides: a known limit; ART can supply a right view).
- Dialogue portrait uses the front frame at the same height as before.
- The `!` marker is raised 16 px for the taller hat. Other NPCs keep their placeholders; the name stays PH_.
- Check: `node e2e/npc_painted_check.mjs --out <dir>` (21 steps, all four); screenshots at 844x390 in `painted_scout_in_game_844x390.jpg`.
- Angler / Prospector / Warden: art/npc-world-concepts-v1 7cf14f7, same rules (scale, feet line, shadow, depth, facing, dialogue, marker raised). Default view is the front for all; facing the Tamer within 3 tiles as for the Scout.
