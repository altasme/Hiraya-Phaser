# Stage 1 FEMALE free fix v2 (0 credits, hand placement per view). Replaces the failed automatic fix for the female (free_fix/fixed_female.png).
Director (via QA): "Continue with tamer creation female fix". Rule: no neck in front/back.
## Method
1. Cut each raw bald view (raw_female.png, glow halo removed): the skin colour (114,178,254) is the same flat colour in the raw heads and the approved head, so the head = skin-colour region (+ears, holes filled), neck pieces dropped, own 4 px outline ring. `seg.py`, `place.py`.
2. Placed BY HAND per view (uniform scale + shift, no distortion) against the approved female head `ref_female_head.png`: front scale 0.93 (ears outer span + ear-lobe bottom, chin), side scale 0.85 (ear centre 722,578, nose tip, jaw bottom), back scale 0.90 (ear span, nape). Params in `gate_female_v2.json`.
## Result: `fixed_female_v2.png` (1536x1024 RGBA, same layout as fixed_male.png: three views left to right, front / side facing RIGHT / back)
- Front: head ends at the chin, no neck, no collar. Back: ends at the nape, no neck. Side: no neck skin (neck piece excluded), jaw ends at the collar line.
- Skull sizes agree across views (about 190 px: 194 side, 185 back dome, 193 front dome).
## Gate (1:1 `overlay_1to1.png`, 6x `gate6x_*.png`; yellow = bald-head pixels outside the approved silhouette)
- Ears: front ear span and lobe bottom match the approved ears within about 2 px (1536 sheet), side ear outline matches within about 2 px, back ears within about 2 px.
- Chin / jaw: front chin about 4-5 px above the approved chin line, side jaw within 2 px, nose tip within 3 px.
- Dome inside the approved hair+head silhouette: pixels outside: front 222 (max 6.1 px deep, at the upper hair tufts), side 87 (5.7 px, nose/forehead edge), back 29 (3.7 px, left ear edge). 1536-sheet px; game px = x about 0.16, so max about 1.0 game px front, under 1 px elsewhere. The front overshoot sits under the hair, which will cover it.
## NOT done / weak
- Mine is an eyeball-and-metric gate; the project gate scripts (facing, eye, colour, `?creator=test` game gate) were not run; nothing is wired in the game. Front chin is 4-5 px short of the approved chin because the raw face is longer than the approved one (uniform scale cannot fix both ears and chin). The raw face has no eyes (Stage 4) and keeps the glossy highlight on the dome (hair will cover it).
- The male head is unchanged (passed the earlier free fix with weak back view).
- Stage 1 retry (2 credits left of cap 4) is NOT needed for the female if QA/Director accepts this placement.
