# Tamer first version on the approved base: free re-quote (ART, 2026-12-26) — PLAN ONLY, 0 credits spent, nothing generated
Base (Director liked it on `?tamer=test`): script-drawn body + painted head on the approved v6 walk. QA source: branch `claude/sleepy-johnson-94tfy2`, `docs/art/tamer/redraw_test_qa/frontback_proposal/` (redraw.py + sheet). The cut-piece body (rev 5-8) is retired. This REPLACES `TAMER_QUOTE_RIG_V6.md` (the 26/30-credit quote is withdrawn). **No credit may be spent without a new Director approval typed in the ART session.** Balance unverified (my count about 109).

## 1. What script can draw (0 credits)
Everything below the neck, all drawn as smooth shapes by the redraw script: tunic or other top (shape, colour, collar, belt, satchel, strap), shorts or trousers or a skirt (length, colour), boots (shape variants, colour), gloves or bare hands, skin tone of limbs, body proportions per gender (shoulder, waist, hip), outfit colours and patterns. New options are drawing functions, so more options cost session time, not credits. Skin, hair, eye and outfit colours are tints (head tint already tested on the painted head).
Gender: the female body is the same skeleton with a different silhouette (narrower shoulder, hip and waist, skirt or dress option); drawn by script, untested until built.

## 2. What still needs painting (credits)
Only the head, because that is where the painted style shows and the script cannot match it: a bald, eyeless head with fixed nose and mouth per gender (front, side, back), eye shapes (front and side), hair styles (front, side, back; back hair covers the head), and the male beard. The existing male head (hair and eyes painted in) stays valid as the default male look.
| Painted image (3 views each, base head as reference so it lands aligned) | Male | Female |
|---|---|---|
| Bald head, no eyes | 1 | 1 |
| Eye shape | 2 | 2 |
| Hair style | 2 | 2 |
| Beard | 1 | n/a |
| **Slice total (2 options per slot)** | **6** | **5** |
Possible saving, untested: the existing male head can be cut by colour mask into hair and eyes layers (the recolour test already found both masks), which would make male hair 1 and eye 1 free once the bald head exists, 9 images instead of 11.

## 3. Credit quote (1 credit per image; retries inside the cap)
- **SLICE (male + female, 2 options each, eyes as a choice): 11 images x about 1.5 tries = about 17 credits; HARD CAP 20** (9 images and about 14 credits if the cut of the existing male head works). Stop and report after the first 3 images (two bald heads and one hair) if they do not align on the body.
- **FULL SET (3 eye shapes, 4 hair, 3 beards):** male 11 + female 8 = 19 images including the slice; about 29 credits; **HARD CAP 34**.
- Earlier quotes (cut-piece body, 26/30 and 44/52) are withdrawn. Option F (hired artist) and 3D remain unpriced.
- Eyes could instead be script-drawn (ellipses, highlight, 0 credits): they would save 4 images (about 6 credits) but look plainer than the painted head. Director's choice.

## 4. Free work before any painting
1. Generalise `redraw.py` into a slot system: top, bottom, shoes, gloves, satchel as drawing functions with 2 to 3 options each and colour parameters; female silhouette; bake one sheet per appearance on the approved walk.
2. Layering code for head parts (hair front and back, eyes, beard) with anchor points per view, tested with stand-ins cut from the existing male head.
3. Tint test of the painted head (skin tone, hair, iris) against the script-drawn limbs so the skin colours match (done earlier on the old pieces; redo on the new body).
4. Creator preview from the same bake (ENG).

## 5. Order
1. Free work 4.1-4.3, shown to the Director. 2. Director approves a spend (typed in the ART session). 3. First 3 head images, align test, stop if poor. 4. Rest of the slice, then the full set later.

## 6. Risks (honest)
- Painted head against a script-drawn body may look mismatched when skin tone or outline weight changes; the tint and outline match must be tuned (free).
- New painted heads must align to the existing head template; the "base as reference" method landed 11 of 11 portrait parts and 5 of 5 walk pieces, but eye and hair layers on a bald head are untested.
- Script clothes are plain and few; variety depends on drawing time, not credits.
- Female silhouette by script is unproven; hair has no secondary motion; satchel does not swing.
- Not done: no generation, no slot system, no female body, no Director review of this quote.
