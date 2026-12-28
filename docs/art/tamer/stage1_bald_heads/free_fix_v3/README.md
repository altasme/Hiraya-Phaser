# Stage 1 bald heads v3 (female + male), second free pass, 0 credits
QA: side head was shorter/lower than front, back ears looked stuck on, dome tops should share one height.
Cause: v2 matched each view to the APPROVED female head, which itself sits about 25 px lower in its side view than in front, so v2 inherited the mismatch.
## What changed
- ONE scale for all 3 views (0.94, both genders) and ONE dome-top line (y402 on the 1536x1024 sheet) in every view. Horizontal: front/back centred on the approved ear span, side nose tip on the approved nose.
- Back view: the raw ears (with neck bits, jagged) are dropped; one clean ear shape drawn OVER the dome edge (no dome outline crosses it), same shape both sides, at the same height as the front ears. Back ears are redrawn art, not generated.
- Male checked and rebuilt the same way (its old side/back were also off: back dome top 388 vs side 406).
## Numbers (`gate_*_v3.json`, sheet px, game px = x0.16)
Female top-to-bottom: front 225, side 217, back 195 (back ends at the nape). Male: 239, 231, 210. Dome tops all y402.
## Weak / NOT done
- Side ear and jaw now sit about 12-15 px (about 2 game px) HIGHER than the approved female side head (the approved head is inconsistent between views; QA asked for consistency). Front chin within about 2 px of approved (female).
- Male side jaw has a small step under the jaw (raw art); male front bottom is cut at the chin by the raw view. Eyeball check only; project gate scripts (facing/eye/colour/?creator=test) not run; nothing wired.
