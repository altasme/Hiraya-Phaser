# Tamer WALK TEST plan: one male, one outfit, variant C, painted to concept B (ART, 2026-12-26) — PLAN ONLY, 0 credits spent
Scope (Director via QA): ONE male Tamer, one outfit, walk variant C (72 px/cycle, hip 34.5, leg bones 18.5 + 18.5, 32 px stance travel per half cycle), 4 directions, painted to concept B (`docs/art/tamer/concept_turnaround_b/tamer_m_turn_b.png`). No other parts until the Director approves the walk. **HARD CAP 8 credits, all calls and retries included; stop at 8 whatever the state.** Replaces the 42-credit slice for now. No call until the Director's approval is typed in the ART session.

## 1. Images needed (fit in 8)
Reference for every call: concept B male sheet (style and identity). Output 1536x1024 (three views side by side), flat magenta background, keyed locally. Each call is logged with its cost in `ledger.json`.
| # | Image | Why | Credits |
|---|---|---|---|
| 1 | Rig-friendly base turnaround: same boy and outfit as concept B, but standing straight, arms hanging down slightly away from the body (not an A-pose), legs parallel and straight, simplified (no knee bandages or wristbands, mitten hands, plain boots), the three views on ONE ground line at the same scale, side view a true profile; satchel kept small on the hip | master reference and cut source, fixes the view-alignment problem of concept B | 1 |
| 2 | HEAD sheet: head + hair + neck stub, 3 views (front, side, back), eyes included, placed exactly where the head is in image 1 | head is the biggest, most expressive part and must stay one rigid piece | 1 |
| 3 | TORSO sheet: tunic torso + collar + belt + satchel strap, no arms, no head, no legs, 3 views in place | rigid middle piece | 1 |
| 4 | ARMS sheet: both arms detached (shoulder to mitten, glove), straight down, 3 views | swing pieces | 1 |
| 5 | LEGS sheet: both legs detached (shorts leg to boot), straight, 3 views, side view in profile | walking pieces, shorts hide the thigh top | 1 |
| Spare | up to 3 retries for the worst piece | | 3 |
| **Total** | **5 planned + 3 spare = 8 (cap)** | | **8** |
If a retry round fails after the spare is gone: stop and report; no further spend. Fallback with 0 extra credits: cut pieces directly from image 1 and concept B with script-defined cut lines (hidden areas filled by script).

## 2. Why this should work, and where it can fail
- The portrait test showed that a feature generated with the base image as the reference lands on the same place (11 of 11). Pieces here are bigger and detached, which is untested: the model may move or resize a piece, or paint a piece differently from the base.
- Cuts: pieces overlap at the shoulder, neck and hip; the rig hides the joins with the tunic collar, belt and short trouser tops; arms may need a script-made round cap hidden under the tunic.
- Posing by script: pieces rotate (arms +-13 degrees, legs by IK); painted shading is baked, so rotation is small.
- Fail modes: pieces mis-scaled between sheets (registration by script at anchor points), baked shadows on one piece, unclean edges (use the same keying as the portrait test).

## 3. After the images (free, 0 credits)
Cut list, cutter, puppet rig using variant C numbers, bake into 16 x 4 sheet of 96x144 frames (pivot 48,128, sole row 128), GIFs in 4 directions at 39 ms per frame (72 px per cycle at 230 px/s), contact sheet, short-leg check. Delivery to QA: sheet + GIFs + ledger + README.

## 4. Pass criteria (QA) and how I will report each
feet planted as well as the live walk (slide per half cycle <= 4 px, same as variant C test); arms swing opposite to legs; no gaps or overlaps at neck, hips, knees; side view reads as walking, not crouching (pants softening the knee bend tried first). Honest report of any failure; no claim of success without GIFs and a measured foot slide.

## 5. Not done
No generation, no rig puppet code, no approval, balance unverified (est. ~114 left).
