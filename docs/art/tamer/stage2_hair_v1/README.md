# Tamer Stage 2: hair styles, RAW generations
Director typed "approve tamer creation Stage 2, cap 5 credits".
Spent: 5 credits (5 images, credits_debited 1 each, no retry). Cap 5 reached: NO retry credit left; any retry needs a new typed approval.
Styles (list confirmed by DES as PROPOSED): 1 male short crop, 2 male messy side-swept, 3 female ponytail, 4 female bob, 5 unisex long loose (DES: must be selectable for both bodies).
Method: Stage 1 heads (`free_fix_v3/fixed_{male,female}_v6.png`, on flat magenta) as reference + one prompt per style (`generate_prompt_template.sh`); 1536x1024 untouched. Styles 1-2 on the male heads, 3-5 on the female heads (5 will need placing on the male heads too).

## Checked (by eye, `contact_sheet.png`)
All five read clearly in front, side and back and share the painted style; neutral brown-grey base.

## Weak / NOT done
- NOT cut out, NOT placed on the template, no gates run, no tint test, not in the game. This is the raw art only.
- Backgrounds of 3, 4, 5 are glow halos, not flat magenta (need keying like Stage 1).
- Heads were re-drawn by the model: style 5 narrowed the female face to a pointed chin in the front view; 3-5 may not match the Stage 1 head outline exactly. Hair must be isolated and re-fitted onto the accepted heads by hand placement.
- Style 4 fringe covers the whole forehead to the nose line. Style 3 ponytail is much longer than the approved female look and is a NEW design, not the approved one.
- Long/ponytail readability at tile size in the 4 walk directions is untested.
- Back-ear join cleanup carried over from Stage 1 is not done yet.
