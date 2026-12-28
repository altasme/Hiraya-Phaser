# Stage 1 bald heads v3 (female + male), second free pass, 0 credits
QA: side head was shorter/lower than front, back ears looked stuck on, dome tops should share one height.
Cause: v2 matched each view to the APPROVED female head, which itself sits about 25 px lower in its side view than in front, so v2 inherited the mismatch.
## What changed
- ONE scale for all 3 views (0.94, both genders) and ONE dome-top line (y402 on the 1536x1024 sheet) in every view. Horizontal: front/back centred on the approved ear span, side nose tip on the approved nose.
- Back view (revised after QA: the first flat 'pill' ears failed): the ear is traced from the placed FRONT ear's outer contour (same shape, same outline weight), mirrored for the other side, filled flat with an inner rim line as seen from behind, and drawn BEHIND the skull (tucked 6 px, no seam). `ears_close.png` = close-up of back vs front ears, both genders.
- Male checked and rebuilt the same way (its old side/back were also off: back dome top 388 vs side 406).
## Numbers (`gate_*_v3.json`, sheet px, game px = x0.16)
Female top-to-bottom: front 225, side 217, back 195 (back ends at the nape). Male: 239, 231, 210. Dome tops all y402.
## Weak / NOT done
- Back ears sit about 40-50 px higher than the front ears (lowest row where the skull is still near its widest, so they can tuck behind it); lower they would hang in the air under the narrowing skull. Ears are redrawn art (traced), not generated.
- Side ear and jaw now sit about 12-15 px (about 2 game px) HIGHER than the approved female side head (the approved head is inconsistent between views; QA asked for consistency). Front chin within about 2 px of approved (female).
- Male side jaw has a small step under the jaw (raw art); male front bottom is cut at the chin by the raw view. Eyeball check only; project gate scripts (facing/eye/colour/?creator=test) not run; nothing wired.

## v4 (QA: v3b back ears still failed, 40-50 px above the front ears, read as stubs)
`fixed_female_v4.png`, `fixed_male_v4.png` (use these; v3 files kept for history). The BACK view is now built from the placed FRONT head itself (`backfromfront.py`): same silhouette, same ears at the same height and outline weight, nose and mouth erased to skin, ear gaps filled and inner-ear detail flattened into a plain back-of-ear shape. Back height = front height (female 225, male 239); dome top still y402 in all views. `ears_close_v4.png` = back (left) vs front (right) close-up, female top, male bottom.
Weak: faint vertical smudges remain where the ears join the skull (male more than female); back view is the front silhouette (chin line and jaw width are the front's, there is no separate nape shape); eyeball gate only; nothing wired.

## v5 (QA: v4 right-ear notch/hole on the female; skull outline lost at the ear join)
`fixed_female_v5.png`, `fixed_male_v5.png` (use these). `joinfix.py` on the v4 back view: holes/notches filled (female right ear), leftover shading smudges in the ear-join band flattened, and one continuous skull outline drawn across each ear join (same colour and weight as the dome outline). `ears_close_v5.png` = back vs front close-up.
Weak: the join line is a straight-ish drawn line (male: it runs slightly long at the bottom, a small tick where the jaw turns in); faint residue of shading remains near the male joins; eyeball gate only; nothing wired.

## v6 (Director via QA: "use the method used for the male to fix the female"; QA: male back jaw notches)
`fixed_female_v6.png`, `fixed_male_v6.png` (use these). `female_vs_male_v6.png` = front/side/back close-ups, female left, male right.
- FEMALE front ears built the male way (`femalefront_v6.py`): the male front ear (solid, inner-ear shading, continuous outline) is transplanted, recoloured to the female skin and outline colour, and aligned to her skull edge; no see-through gaps. Her face shape and dome line are unchanged. The female back is rebuilt from that fixed front (`backfromfront.py` + `joinfix.py`), side unchanged.
- MALE back (`malejaw.py`): the two stepped jaw notches are gone: the skull outline is one smooth polynomial curve dome to chin, ears tucked behind it, ear lobes closed with an outline.
Weak: transplanted ear outline is slightly thinner/different in places; female right front ear has a flat-ish bottom edge; faint seam where the transplanted ear meets the skull; male back ear-bottom closure is a drawn short line; back views remain redrawn from front; eyeball gate only; nothing wired.
