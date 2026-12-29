# Tamer creation Stage 2 (HAIR parts), PREPARED, nothing generated. Needs a NEW typed Director approval in the ART session.
Proposed line: **"approve tamer creation Stage 2, cap 5 credits"**. Expected cost 5 (one image per hair part, no retry slack; a failed part needs a one-sentence retry and a higher cap, so cap 6 gives one retry).
## Scope (PROPOSED, to confirm with DES)
Hair PARTS only (never a whole character), on the Stage 1 bald heads (male `free_fix/fixed_male.png`, female `free_fix_v2/fixed_female_v2.png`): 5 images = 5 hair styles, each with front/side/back on one sheet, flat magenta background, no neck, no face features, base colour mid-brown grey so the tint layer can recolour it.
## Rules carried over
Front/back end at the hairline and nape, side zero neck; generated side views face RIGHT; place by hand per view (scale + shift) against the Stage 1 head; gates at 1:1 and 6x; scripts `free_fix_v2/seg.py/place.py` reused (the hair is cut by colour-key against the magenta background, not by skin colour). Image gate, placement within 1 px game scale, facing check, colour gate, game gate behind `?creator=test`. One retry per image, one sentence naming the miss.
## Free work done now
This plan and the placement/gate tooling. Not done: prompts per style (need DES style list), gate scripts, game gate.

## Update 2026-12-29 (Director typed "Approve the heads" = Stage 1 heads accepted, v6 6d6ed39; NOT a credit approval)
- Hair is built on `free_fix_v3/fixed_female_v6.png` and `fixed_male_v6.png` (dome-top line y402, scale 0.94, same ears front/back).
- Carried into Stage 2 prep (free): small back-ear join cleanup (faint seams where the ears meet the skull, male ear-bottom closure line, female right front ear flat bottom). The hair covers the dome and most of the back ear tops, so it is fixed with the hair layer on top where possible.
- Open: the 5 hair styles (asked DES to confirm; 5 images = 5 styles, so a split across male and female is needed). Credit line still needed in the ART session: "approve tamer creation Stage 2, cap 5 credits".
