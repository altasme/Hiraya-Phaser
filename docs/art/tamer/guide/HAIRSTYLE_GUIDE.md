# Tamer hairstyle guide (for Hiraya - Art)

Owner: QA lead. Version 1, 2026-12-31. Written at the Director's request ("formulate a well done and comprehensive guide in creating hairstyles to reduce the error of art when creating"), from the failures of the top-knot test (v1 to v10) and the free option rounds.

Read with `TAMER_ART_GUIDE.md` (anatomy). **For hair, this file wins.** The live art in the game is the truth; where words here and the live art differ, the live art wins.

This guide approves no credits.

![The quality bar: the live side-swept hair](hair_reference.png)

## 1. The eight hard rules
Break one and the style is rejected.

1. **No neck in the front or back view** (Director: "I think it's best if we dont generate the neck in the front and back view"). Side view: collar directly under the jaw, no skin gap.
2. **The face, ears, jaw and collar are the live ones.** A hairstyle changes hair only. Same head size, same seat, same eye and ear rows.
3. **As detailed as the live side-swept.** Separate strand clumps with highlights and darker grooves. A smooth one-colour dome is a fail.
4. **One haircut in all views.** Same fringe, same length, same volume, same tie position in front, side and back.
5. **Hair grows from the head.** It follows the skull, has a hairline, and flows into any tie, braid or tail. Nothing may look like a hat or a ball stuck on top.
6. **No see-through pixels** between hair, face, ear and collar.
7. **No pasted rectangles:** no stair steps at the hairline, no straight vertical or horizontal cut, no second ear or eyebrow outline.
8. **Fits the frame in every animation frame without squashing** (section 3).

## 2. What not to do (all real rejections)
![Rejected versions](hair_rejects.png)

| What happened | Cause | Do instead |
|---|---|---|
| Helmet or cap, flat beard | Shapes drawn by script | Hair shapes are painted. Scripts only place, clean and tint |
| Hair from an NPC left gaps and stair steps | Cut from a different head | Paint on the Tamer's own head |
| Bare neck, floating ears, gaps | Hair pixels alone were moved onto the head | Paint with the live head as reference; keep the hair's own edge around the ear and nape |
| Square fringe, ghost ear, speckles | Patching a bad composite again and again | After **one** failed cleanup, repaint the view or change approach |
| Views looked like different haircuts | One paid image per view | All views in **one** image |
| Knot cut off, then squashed | Taller than the frame | Design to the height budget before painting |
| Knot looked like a ball or a loose tuft | Added with no tie or strand flow | Visible tie band at the base, strands running into it |
| Eyebrow merged into the fringe | Fringe painted down over the brow | Leave the brow clear, or cover it cleanly in every view |

## 3. Size budget (male, measured on the live layers, 192 x 288 frames; halve for 96 x 144)
| Item | Value |
|---|---|
| Live hair, front idle | x 64 to 127, rows 14 to 79 |
| Live hair, back idle | x 66 to 127, rows 15 to 79 |
| Live hair, side idle (faces left) | x 65 to 127, rows 20 to 87 |
| Current outline top, front idle (cowlick tuft included) | row 11 to 12; side about row 18 |
| Highest the current figure reaches in any walk frame | front 12, back 13, side 18 (run, 1x: front and back 6, side 9) |
| **Highest any new hair pixel may go** | row 2 in the worst frame (1x: row 1) |

So a new style can rise **about 9 px (at 192 x 288) above the current front hair** (more in the side view, but all views must match), about 5 px at 1x run frames. Tall buns, high ponytails and spikes do not fit: draw them low or small. Width: stay within about 4 px of the live hair each side.

Female: front hair x 56 to 129, rows 10 to 80; figure top reaches row 8 (front). Same ceiling applies, so there is even less room.

## 4. Choosing a style (before spending anything)
A style must be recognisable at game size (about 32 px wide head). Differences must be in the **outline** or in large light and dark areas.

| Works well | Risky | Avoid |
|---|---|---|
| Short crop, spiky fringe, centre part, bob, low ponytail, low tail or nape tie | Long loose hair (covers collar and satchel strap; needs walk motion) | Tall buns, mohawks, thin braids, single strands, beads or 1 px details |

For each style, write one line first: fringe, sides and ears, nape, tie, what makes the outline different. Get the Director's yes on the idea when it is a new kind of style.

## 5. Production steps (free unless marked)
1. **Reference sheet:** the live head, front, side and back, side by side on flat magenta `#FF00FF`, enlarged, in the same facing the output must have. Check which way the side faces; mirror if the generator flips it.
2. **Paint (credits, only with the Director's typed approval in the ART session):** ONE image containing all three views. Attach the reference sheet. One style per call.
3. **Register** each view to the live head by the eyes (within 1 px at 192 x 288).
4. **Take the painted hair with its own edge** around the hairline, ears and nape. Keep the live face, ears, jaw and collar. Close gaps with hair, never with a flat skin patch.
5. **Clean once.** Specks, stray outline, shade match to the front view. If it still fails, stop patching and repaint.
6. **Gate the idle views** (section 7). Show QA. **No animation work before the Director keeps the style.**
7. **Make the game layers** (section 6), all frames.
8. **Gate the animation**, then Engineering wires it behind a test option.

### Prompt skeleton
```
Using the attached reference exactly (same three heads, same size, position, angle, face,
ears, collar, outline weight, palette and painted shading), repaint ONLY the hair as
<STYLE: fringe, sides, nape, tie>.
Front (left), side profile (middle), back (right): the SAME haircut in all three.
Hair painted in separate strand clumps with highlights and darker grooves, the same
level of detail as the reference hair, flowing from the hairline into the tie.
No higher than <N> above the current hair. No neck in front or back. No hat, no accessory,
no text. Background stays plain flat magenta #FF00FF.
```
A retry changes one sentence that names the exact miss. After two failed images, stop and report.

## 6. What the game needs (only after the style is kept)
The game builds a Tamer from a fixed layer plus tintable grey layers. A new style ships like `tamer_layers/hair2/`:

| File | Content |
|---|---|
| `male_hair_ph_01.png` | hair only, neutral grey (the game tints it to the 6 hair colours) |
| `male_rest.png` | everything not tinted, including outlines and alpha, with no old hair left |
| `male_skin_ph_01.png` | skin grey layer matching the new hairline |

For **each** of: walk 1x (`tamer_layers`, 96 x 144), walk 2x (`_x2`, 192 x 288) and run 1x (`tamer_layers_run`). Sheet: 16 columns x 4 rows (front, back, left, right); idle 0-5, walk 6-13, stop 14, start 15. Body, eyes and clothes layers stay shared. The hair moves with the head bob in every frame: place it by the head of that frame, not one fixed position.

A recoloured picture that is not a grey layer cannot be tinted and is not a finished style.

Untested risks (ART): the skin layer under a new hairline has no painted skin where the old hair was (take it from the bald head, or mark it not done); only rigid hair can follow the head bob, so styles whose hair must swing while walking are not possible this way.

## 7. Gates (all must pass before QA shows the Director)
Look at every view at **8x beside the live side-swept**, then at 1x.

- [ ] Reads as a new style at 1x, without labels
- [ ] Strand detail and highlights match the live hair
- [ ] Same haircut front, side and back
- [ ] Face, jaw and collar rows identical to live (zero pixel diff there). Around the ear and nape only the painted hair edge may differ; check it by eye
- [ ] No neck front or back; no skin gap at the side collar
- [ ] No background showing through; no straight cuts or stair steps
- [ ] One ear outline, one brow outline, no specks
- [ ] Ties and knots sit on the head with hair flowing into them
- [ ] Top row 2 or lower in every frame; nothing squashed
- [ ] After tinting: all 6 hair colours, including black and blond, on the lightest and darkest skin
- [ ] All 4 directions, idle and every walk and run frame

If any box is unticked, it is **not passed**. Say which one; do not call it "much better".

## 8. Report format
Commit, credits used and left, a sheet with the new style **directly under the live hair** (front, side, back), the pixel diff outside the hair, and a plain list of what is weak or untested.

## 9. Credits
Plan 1 image for the three views plus 1 retry per style: **about 2 credits per style for idle art**. This is an estimate, and it has not yet produced a passing full repaint. Animation frames should be placed from the approved idle painting at no credit cost; that step is **untested** for a painted style, so prove it on one style before buying more.

## 10. When a full repaint is not working
The safe fallback, used for top-knot v10, is to keep an approved live style pixel for pixel and add one small element (tie, short tail, clip). It cannot fail on the face, but it reads as a variation, not a new haircut. Say so when proposing it.
