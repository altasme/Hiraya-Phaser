# Tamer slot system v1 on the approved base (ART, 2026-12-26) — FREE work, 0 credits, no generation
Base: QA `claude/sleepy-johnson-94tfy2` @a57158e `redraw_test_qa/frontback_proposal/redraw.py` (kept byte-for-byte in `tools/art/redraw_base/`). Driver: `tools/art/tamer_slots_v1.py` (+ `tamer_slots_v1_apps.json`). It patches the base's drawing functions by exact string replacement, so the walk, rig and default look are untouched.
Run: `python3 tools/art/tamer_slots_v1.py <W> <OUT>` (W = checkout holding the walk_test_qa `make_tamer_skinned_v6.py`, `make_tamer_walk_v6.py`, `docs/art/tamer/male_walk_test/pieces`). 8 looks bake in about 3.5 min.

## Verified (automated, pixel level only)
- `sheets/m_default.png` is **byte-identical** to QA's approved `redraw_sheet.png` (pixel diff bbox = None, 1536x576).
- All 8 sheets have the same top rows [2,2,4,4] and sole rows [131,130,129,129] as the approved sheet (no frame drifts).
- Not browser-tested, not device-tested, not shown to the Director, not wired to the game.

## What works
1. **Slots (script):** skin 6 tones (limbs + painted head tint), hair colour 5, eye colour 4, tops 2 (tunic / short-sleeve tee), bottoms 2 (shorts / trousers for male; shorts / skirt for female), shoes 2 (boots / low shoes with white band), gender m/f.
2. **Female body (script):** same skeleton, narrower shoulders (x0.86), slightly wider hips block, skirt option. Same walk.
3. **Head layering (stand-ins):** the painted male head is split by colour mask into bald head + hair layer + eye layer, recoloured, and recomposited. Stand-in hair style 2 = script-drawn ponytail (side/back) and two side locks (front).
4. **Skin match:** the painted head is tinted by target / default skin colour, so the head-to-limb relation of the approved look is preserved.
Files: `compare.png` (8 looks x front/back/side idle + walk frame), `slots_walk.gif` (4 looks, 4 views), `sheets/*.png` (16 x 4 grid, same layout as the live sheet), `apps.json`.

## Rev 2 (QA review of 32d7489): fixes, free
1. Side-view shoulder cap now takes the top's colour (was teal on red and pink tops).
2. Female by script: long hair mass visible in all 4 views (side locks front, full panel back, panel behind the neck in side), waist taper on the tunic (waist x0.80), skirt flared to a visible A-line (front 18.5 px half-width at the hem), hem 15 px below the hip. Female no longer uses the ponytail stand-in.
3. Dark skin (luminance sum < 400): light cuff line on gloves and boots.
Default male re-checked: byte-identical to the approved sheet; all 8 sheets same top/sole rows.

## What looks weak (honest)
- Rev 2: the female hair is a flat panel drawn over the body (reads as long hair, not styled); the waist taper is subtle under the belt; the front side locks are stiff; the cuff lines on dark skin are thin at game size.
- **Female is barely different**: same head, same torso, shoulders only slightly narrower; the skirt is a thin band. Reads as "boy with a skirt" until a painted female head exists.
- **Ponytail stand-in is crude**: the front-view locks look like small pigtails, the back tail is a blob with a red dot, the side tail is small. It proves the layering, not a hair style.
- **Eye shape stand-in was tried and removed**: eye positions cannot be found reliably on the baked head, so style 2 produced smudges. Eye SHAPE stays a painted slot. Eye COLOUR works (blue, green, violet look fine at game size).
- **Darkest skin (s6)** limbs blend into the brown gloves and boots; boots and gloves need a lighter or different colour on dark skin.
- **Light skin (s1)** limbs read slightly cream next to the tinted head.
- Tee sleeve in side view is a flat blob; no clothing detail. Satchel does not swing, hair has no secondary motion.
- The bald head is a stand-in (flat skin fill where hair and eyes were): hairline and brow edges are rough. A painted bald head would be cleaner.
- Only the 2 tops / 2 bottoms / 2 shoes asked for; no accessories, no beard.

## NOT done
No painted female head, no eye shape or beard art, no new hair styles beyond the stand-in, no creator UI, no game wiring, no Director review, no spend (credits: 0, balance unverified, about 109 by my count).
