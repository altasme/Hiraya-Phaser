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

---
# Update: keyed and fitted (free work, 0 credits)
QA directives: (1) trim the bob fringe to the brow line, (2) prepare the Director's approved female ponytail as an option and show both. Done as below.
Files: `layers/*.png` (hair only, RGBA, 1536x1024, same 3-view layout as the v6 heads, thirds 0-512 front / 512-1024 side / 1024-1536 back), `layers/head_*_v6.png` (accepted heads), `fit_preview_v1.png` (hair on v6 heads), `tile_size_check.png` (about 0.16 scale then 3x nearest, tile-size readability by eye).
Method: hair keyed from the raw sheets by colour (skin and background removed), holes filled, magenta fringe removed. Hair was generated on top of the same head positions, so it overlays the v6 heads without any shift (checked by eye; no pixel metric run).
- 01 male short crop, 02 male messy side-swept: fit the male v6 head, read at tile size.
- 03 female ponytail (NEW design, generated) and 03b the Director's APPROVED ponytail (cut from `stage1_bald_heads/ref_female_head.png`; `_grey` recoloured to neutral grey for tinting, `_colour_ref` original red-brown for comparison). Show both.
- 04 bob: fringe trimmed to the brow line with a scalloped, outlined cut edge (front and side). 
- 05 unisex long loose: fits the female v6 head. On the male head the face opening is wrong (pointed chin shape from the female sheet), so NOT ready for male; see below.
## Weak / NOT done
- NOT placed on the 96x144 tamer template, no walk-frame composites, no image/placement/facing/eye/colour gates, no `?creator=test` game check, nothing wired.
- 05 on male does not work as is (pointed face opening). Needs either a regeneration on the male head (new typed approval, 1-2 credits) or a hand redraw.
- 03b approved ponytail: grey recolour is darker/flatter than the other styles; side-view ear was recoloured with the hair and shows pale (fix by restoring the skin ear); a few frayed edge pixels. The cut line between hair and the v6 head was made by colour, so a faint outline may be missing at the nape in back view.
- 04 trim edge is a procedural scallop, not painted; small stray fragments near the front ears.
- 03 new ponytail extends above the head box; tile cropping not checked.
- Tint test (recolour to the 6 hair colours) not run.
