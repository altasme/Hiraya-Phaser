# Tamer recolourable layers v1 (ART, 2026-12-26) — FREE, 0 credits, no generation
Base: QA's live Tamer `claude/sleepy-johnson-94tfy2` `redraw_test_qa/walk_natural/redraw.py` (copy, byte-for-byte, in `tools/art/redraw_base/redraw_walk_natural.py`). Walk, proportions and collar are untouched. Not put on any live link.

## Files (same 16 x 4 grid, 96 x 144 per frame, as the live sheet)
`male/` and `female/`: `rest.png` (everything not tintable + the sheet alpha), `layer_skin|hair|eyes|top|pants|shoes.png` (each slot's share of the final pixel at its default colour), `layers.json` (default colours), `default_sheet.png` (the composite at defaults).
Composite: `rgb = rest + sum(layer_s * new_s / default_s)` per channel, clamp 0..255, alpha = `rest.alpha`. Reference code: `tools/art/tamer_layers_compose.py` (also holds the 6 skin / 6 hair / 4 eye / 3+3+3 colour palettes). Builder: `tools/art/tamer_layers_v1.py <W> <OUT> [male|female]` (about 3 min per gender).
Method: each slot colour is scaled to 25% in one extra render of the real renderer; the difference is the slot's share (the renderer is linear in colour). Head hair, skin and iris are measured the same way from colour masks of the painted head.

## Verified (automated, pixel level)
- Male default composite == the layers builder's default sheet == QA's live `walk_natural` sheet: pixel diff None (also saved as `male/qa_live_sheet_walk_natural.png`).
- Female default composite == its default sheet: diff None.
- Top rows male [2,2,7,7], female [1,2,6,6]; sole rows [131,130,129,129] both. No frame drifts.
- Side view: checked in `layers_tint.png` (7 columns: front, back, side idle; front, back, side, side-walk): no neck skin gap, collar intact in every colour look.
- Not browser-tested, not device-tested, not Director-reviewed.

## Previews
`layers_tint.png` (5 male + 5 female looks incl. darkest/lightest skin and all colour slots), `layers_walk.gif` (4 looks, 4 views), `variants.png` (row 1 live, then top2, pants2, shoes2, all three).

## (2) Female base
Cut for FREE from the approved concept B female (`art/tamer-concept-prompts` `tamer_f_turn_b.png`): head only (front, side, back), magenta keyed and despilled, scaled to the male head size, aligned at chin and face front; side head uses the concept's ponytail. Body = same skeleton and walk, script: shoulders x0.88, waist taper x0.80, A-line skirt (the pants slot). Female has its own default colours (skin (237,158,101), hair (120,53,26), green iris).

## (3) Script shape variants (preview only)
`variants/`: top2 short-sleeve tee with round neck, pants2 long trousers, shoes2 low shoes with a white band, and all three. At game size they read right (tee sleeve, trouser leg and low shoe are clear in front, back, side and walk). A variant changes geometry, so each one needs its OWN layer set (`VARIANT=top2 python3 tamer_layers_v1.py ...`, about 3 min each); they cannot be mixed from the default set. Not generated as layer sets yet.

## What looks weak (honest)
- Female hair is one painted piece (ponytail included): hair colour works, but a different hair style needs the painted layers in the quote.
- Hair and iris masks are colour thresholds: fine at 1x; at 3x+ (creation screen) a few outline pixels around hair take the hair tint and iris tint is tinted multiplicatively (a blue iris from brown looks greyer than painted blue).
- Darkest skin (s6): the face loses some contrast; boots/gloves are not tinted so they sit close to s6 limbs. Palest skin looks cream next to the unrecoloured collar.
- Female top row is 1 px higher than male (ponytail top); sprite fits the frame.
- Female face scale matched by eye (head height), not measured.
- Edge pixels with very low alpha were shrunk to keep the default composite exact; no visible effect at 1x.
## NOT done
No painted layers (bald head, hair styles, eye shapes, facial hair): see `../TAMER_QUOTE_LAYERED_BASE.md`. No variant layer sets, no client wiring, no creator UI. No spend (balance unverified).
