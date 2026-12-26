# Tamer step 2: fresh credit QUOTE on the layered base (ART, 2026-12-26) — QUOTE ONLY, 0 credits spent, nothing generated
Base: the live Tamer (QA `walk_natural/redraw.py`) with the free layers in `docs/art/tamer/layers_v1/` (skin, hair, eyes, top, pants, shoes as recolourable layers, male and female). This REPLACES `TAMER_QUOTE_REDRAW_BASE.md`. **No credit may be spent without the Director's typed approval in the ART session.** Balance unverified (about 109 by my count).

## What is already free (done in layers_v1)
Colours: 6 skin, 6 hair, 4 eye colours (iris layer), 3 each for top, pants, shoes. Female head: cut for free from concept B (hair, ponytail, big green eyes). Script shape variants (tee, long trousers, low shoes) look acceptable at game size. Male hair style 1 and eye shape 1, female hair style 1 and eye shape 1 exist as masks of the painted heads.

## What still needs painting (credits), and why
Hair STYLES, eye SHAPES and male facial hair must be separate painted layers so they can be mixed. The current painted heads have hair and eyes baked in, so each gender first needs a **bald, eyeless base head** (front, side, back) to put the layers on. Each image holds one item in all its views (like the concept turnarounds, 1 credit per 1536x1024 image), made with the existing head as the reference so it lands aligned (this worked for 11 of 11 portrait parts and 5 of 5 walk pieces).
| Image | Male | Female | Views |
|---|---|---|---|
| Bald eyeless base head | 1 | 1 | F, S, B |
| Hair style (each, hair only on the base head) | styles 2-4: 3 | styles 2-4: 3 | F, S, B (+ ponytail/back piece for female) |
| Eye shape (each, eyes only) | shapes 2-3: 2 | shapes 2-3: 2 | F, S |
| Facial hair (each) | 3 | n/a | F, S |
Style 1 hair and shape 1 eyes are extracted for free from the current heads (masks already built).
- **SLICE (2 options per choice, as plan step 2):** male 1 base + 1 hair + 1 eyes + 1 facial hair = 4; female 1 base + 1 hair + 1 eyes = 3. **7 images, about 11 credits at 1.5 tries each, HARD CAP 14.** Stop after the two base heads if they do not align on the live body.
- **FULL SET (4 hair, 3 eyes, 3 facial hair):** male 1+3+2+3 = 9; female 1+3+2 = 6. **15 images, about 23 credits, HARD CAP 28** (includes the slice).
- Clothes are NOT in this quote: colours are free; the 3 shape options per top/pants/shoes can be script variants (free) or painted (not quoted, not recommended).

## Risks (honest)
- Making a bald, eyeless head with AI: it may keep eyes or invent hair lines. Mitigation: reference + gate after 2 images (about 3 credits).
- Hair-only layers on a transparent background (no alpha, keyed from magenta) may carry a skin-coloured fringe; the free key/despill code exists but is untested on hair-only art.
- Layer alignment between hair, eyes and base head in all 3 views is untested; ponytail hair needs a back piece drawn behind the body.
- Credit cost per try is 1 per image at 1024-1536 px; balance unverified.

## Not done
No generation, no bald heads, no hair/eye/beard art, no client wiring, no Director review of this quote.
