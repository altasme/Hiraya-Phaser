# Tamer PORTRAIT TEST (ART, 2026-12-26) — 11 of 12 credits spent (11 calls, 0 rejected, 1 credit held back)
Director-approved cap: 12 credits including retries. Ledger of every call (job id, size, credits, prompt): `ledger.json`. Key never printed (proxy-injected).

## Result
- **Transparency:** the API does NOT return an alpha channel (it returned flat magenta #FF00FF in an RGBA file with alpha 255, even with `transparent_bg=true`). The magenta is flat and clean, so it is **keyed locally** (`tools/art/portrait_test/key.py`: alpha from magenta-ness, un-mix of the magenta from soft edges, clamp of residual spill in a 3 px edge band). Parts separate cleanly.
- **Alignment:** every part after the base was generated with the **base image as the reference** ("same canvas, same head size, same position, ONLY the eyes ..."). All five parts landed on the base without any manual shifting, both genders (1024x1280 canvases, identical coordinates). See `portrait_stack_steps.png` (top row male: base, +eyes, +nose, +mouth, +hair, +beard; bottom row female: base .. +hair).
- **Style:** painted, soft shading, dark-brown outline; consistent across parts. Same ref image as the beasts (`beast_style_ref_v2.png`) was used for the two base parts.
- **Cost:** 1 credit per 1024x1280 image. Per gender so far: base, eyes, nose, mouth, hair (+ beard male) = 5-6 calls with zero retries.

## Parts (`parts/`, keyed RGBA 1024x1280)
male: base, eyes, nose, mouth, hair, beard. female: base, eyes, nose, mouth, hair.

## Honest problems
- Only ONE option per part: no variants (eye shapes, hair styles, ...) were made, so the 2-option test of the plan is not done; each extra option is about 1 credit.
- Hair is one piece, not split into hair_back / hair_front (the female wavy hair covers the shoulders; it would need a back piece to sit behind the neck): not done.
- Colour tints: parts are painted in one colour (brown hair, brown eyes). Tinting a painted part by multiply works for hair and skin but has not been tested here; skin tint on the base would also tint nothing else only if lips/eyes stay separate layers (they do).
- Edge quality: a faint purple speckle remains on some hair/beard edges; the nose bridge fades softly (no outline) so the nose edge is soft; the eyes' lash lines are slightly desaturated by the spill clamp. All fixable by a second key pass.
- The nose/mouth/eyes were drawn by the model for THIS face; a part from the male set on the female base would not fit (parts are per-gender sets).
- Not wired into the game; the creation screen is not built; not Director-reviewed. Portrait art only; the walking sprite remains the script-drawn flat proof.
