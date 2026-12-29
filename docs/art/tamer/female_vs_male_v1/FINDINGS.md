# Female Tamer vs male basis (live recovery/vs1-integrated 6695ec2, x2 layers) - ART findings, attempt 1 (NOT integrable)
Free, 0 credits. Attempt scripts: `scripts/ffix.py`. Attempt renders: `attempt1_*.png` (evidence of what does NOT work yet).
Measured facts
- Left == flip(right) on every female layer and every column (0 px diff), so side fixes can be done once on the right-facing row and mirrored.
- Female and male share the body (shirt/arms), but the female rest layer differs from the male's by ~10-15% of the torso pixels and her skin layer differs; hair layer below row 85 is identical (empty).
- The female head sits ~3 px HIGHER than the male's relative to the shared body: her jaw ends at row ~82 (x2), the male collar top (front) is at row ~85-87. Her old collar is the taller tab that fills this 3-4 px gap, which is why it reads as a tall flat rectangle.
Fault list (QA) and result of the automatic attempt
1. Back view flat block: the female hair layer has a flat mid-grey semicircle (rows ~50-77) with no strands and no outline against the collar, plus bright specks by both ears (hair layer px >225 and tiny skin-layer bits). Attempt: re-texture from the upper strands + outline row + speck fill: texture amplitude too weak, outline/speck steps leave dark dots near the ears. NOT acceptable yet.
2. Side collar: transplanting the male's collar (same frame, same coordinates) works for the collar itself, but because her jaw is ~3 px higher, a 3-4 px gap opens between jaw/nape and the collar (background shows through; skin column fill only partly works). Closing it needs either (a) extending her jaw/nape down 3 px (a neck/nape redraw = hand work or a repaint), or (b) lowering her whole head 3 px (changes face position; needs Director OK). NOT acceptable yet.
3. Sideburn strand: shortening it below the ear-lobe row (rows 75-82) with per-row skin fill works mechanically but leaves a hard-edged cut; needs a hand-tapered end. Partial.
What can be fixed free vs what needs credits
- Free (hand-pixel work, no model): speck removal, sideburn taper, back-hair outline + strand texture. Needs more iteration; I can continue on QA's word.
- Needs a decision: the 3 px head/collar offset (a) jaw/nape extension (hand redraw, free but laborious, neck-line look) or (b) lowering her head 3 px (Director).
- Credits (only if wanted): model repaint of the female head-neck-collar join on the live female views, e.g. approval line to type: "approve tamer female collar fit: 4 views, cap 2 credits". Not requested by me yet; no spend.
