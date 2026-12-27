# Tamer recolourable layers v1 (ART, 2026-12-26) — FREE, 0 credits, no generation
Base: QA's live Tamer `claude/sleepy-johnson-94tfy2` `redraw_test_qa/walk_natural/redraw.py` (copy, byte-for-byte, in `tools/art/redraw_base/redraw_walk_natural.py`). Walk, proportions and collar are untouched. Not put on any live link.

## ENG PACKAGE (use this): `eng/`
Per gender, at 96x144 and at 192x288 per frame (`_x2`, free: same renderer, downsampled by 2 instead of 4; for the creation screen's large view). All PNGs are the full 16x4 sheet, full-frame aligned, no anchors (pivot x = frame_w/2, y = frame_h*128/144), same column map as the live sheet (idle 0-5, walk 6-13, stop 14, start 15; rows down, up, left, right).
**Female bottom (rev 2, Director: fix the skirt):** the female pants slot is now ONE clean garment, delivered as two complete female sets, pick one: `eng/female_skirt/` (A-line skirt, single outline, bare legs below, no bloomers, no stepped edge) and `eng/female_shorts/` (plain fitted shorts, slimmer than the male's). Each folder holds the full female set (rest, 6 layers, manifests, 96x144 and `_x2`); the manifest has `"bottom": "skirt"|"shorts"`. The old skirt-over-bloomers female files are removed. Male files are unchanged. Back view: the cream collar line and collar flecks under the ponytail head are gone (removed in the script and cut from the head). Compare: `female_skirt_vs_shorts.png` (3 colour looks x 2 options, front/back/side, idle + walk frames), `female_skirt_vs_shorts_x2.png`. Default composite vs each option's own sheet: max 17 levels, mean 0.94 / 0.96 on opaque pixels; the skirt still hangs straight (does not swing with the legs) and its hem is a fixed line, so a long stride shows the legs through the opening only below the hem.
**FEMALE SIDE HEAD FIX (urgent, rev 3):** the female side head was reversed (face looked right while the body faces left in the `left` row). The concept side view faces right, so it is now mirrored; the nose tip is placed where the male's is, the ponytail trails behind, the jaw sits above the collar and the mouth is fully visible. Re-exported both female sets (skirt and shorts, 96x144 and `_x2`). Gate: `tools/art/tamer_facing_check.py <sheet> [scale]` (face side per frame in the left and right rows, belt-buckle side, head top/width and sole drift across the 16 frames). Result: male PASS, female shorts PASS, female skirt x2 PASS, female skirt x1 face side OK in all 32 side frames; its buckle metric reads 1.7 px the wrong side in right-row frame 10 only (left-row twin passes; the metric is noisy near 0, the belt line and satchel are gold too), checked by eye. The OLD female files (86a4270) failed the same gate in all 32 side frames. Visual: `facing_sheet_skirt.png`, `facing_sheet_shorts.png` (all 4 directions, idle + 8 walk frames, male left / female right in each pair). The `create-game-assets` skill is NOT installed in this ART session, so its gate was not run; this script and the sheets are my equivalent check.
Files per gender: `<gender>_rest[_x2].png`, `<gender>_<id>[_x2].png` for 6 layers, `<gender>_manifest[_x2].json`. Ids: `skin_ph_01`, `hair_ph_01`, `eyes_ph_01`, `top_ph_01`, `pants_ph_01`, `shoes_ph_01` (style/shape 01 = the current look; 02.. are the planned variants/painted layers, numbering as TAMER_PLAN section 3).
- Layers are **neutral grey** (R=G=B, 255 = brightest) for a multiply tint; `rest` holds what is not tintable and the sheet alpha. Each manifest layer has slot, id, file, draw_order, tintable, blend, gender, default_tint, gain, palette.
- Composite (all layers share the rest alpha): `out.rgb = clamp(rest.rgb + sum(layer.grey/255 * gain * tint.rgb))`, `out.a = rest.a`. The layers are **additive and order-independent** (draw_order is informational): compose ONCE per appearance (canvas ImageData or shader) and cache the sheet as the texture; do not stack with normal alpha-over. `gain` (1.0-2.0) is there so highlights are not clipped: it is part of the formula, not of the hex colours.
- **Tinted vs fixed:** skin, hair, eyes (iris), top, pants, shoes are TINTED. Gloves, belt, strap, collar, outlines, eye whites, mouth are FIXED (in `rest`).
- Palettes (manifest `palettes`): skin `#F4CEAC #EEBC92 #E29E6F #C4825A #966240 #68442E`; hair `#6B3F24 #2C2628 #803822 #BE5C28 #D6B060 #96969C`; eyes `#54280E #285AAA #328246 #6E46A0`; top `#296270 #A83E36 #3C7846`; pants `#9E7C54 #3E4660 #46464C`; shoes `#603929 #343A4A #966E46`. `default_tint` per layer is the exact colour of the current look (differs per gender, e.g. female skin #ED9E65, green iris).
- Reference code: Python `tools/art/tamer_layers_compose.py:compose_eng`, browser JS `tools/art/tamer_layers_compose.js` (also in `eng/`). **Browser-tested** in Chromium (Playwright): the JS output equals the Python output (max 4 levels, mean 0.12, alpha identical). Not tested inside Phaser.
- Accuracy at default tints vs the live sheet (opaque pixels): male mean 0.54 levels, 3999 of 186028 pixels differ by more than 4 (max 42); female mean 0.93, 11913 of 191115 (max 17). Cause: grey layers carry one value per pixel, so some painted hue shading is lost. Nothing clipped. Preview: `eng_preview.png`, `eng_preview_x2.png`.

## Additive-layer files (exact internal format, files below)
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
