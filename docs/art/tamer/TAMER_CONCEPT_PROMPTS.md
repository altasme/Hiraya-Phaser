# Tamer concept prompts v2 (ART, 2026-12-26) — PROMPTS ONLY, nothing generated, 0 credits spent

**v2 change (Director, via QA): there is ONE character. What the player sees while customising is what walks in the game; there is no separate portrait art. Each concept is therefore the in-game character as a front / side / back TURNAROUND, full body, simple shapes that cut into rig parts and read at 96x144.**
Direction (Director via QA, replaces the rejected realistic portrait test c310ceb): an ORIGINAL creature-collector trainer look, not copied from any franchise: ~3.5-4 heads tall, large expressive eyes, eyebrows, tiny nose, clean cel-painted shading and a palette matching the approved Beast portraits, always clothed, shown full body.

**Gate: no call is made until the Director approves the credits in the ART session.** Proposed budget: 4 credits (2 per gender: 1 attempt + 1 retry; each call is ONE turnaround sheet with three views), well under the 1 held-back credit plus the remaining balance; one image per call, 1536x1024 landscape (three views side by side), plain flat magenta #FF00FF background (keyed locally, the API returns no alpha).

## Style reference (one image per call)
Approved Beast portrait(s) from `public/assets/beasts_approved/` (Batch 1): use ONE beast portrait as `images=` so line weight, shading and palette match. A second call per gender may add the first accepted Tamer as the reference to keep the pair consistent.

## Shared rules block (appended to both prompts)
`Style: hand-painted clean cel shading with a soft two-tone shadow, a confident dark-brown outline of even weight, saturated but not neon colours from the same warm-natural palette as the reference creature, readable at small size. ONE character turnaround sheet with THREE full-body views side by side on the same ground line, same size, same outfit and colours: front view (left), side view facing right (middle), back view (right), each in a neutral standing pose with arms slightly away from the body and legs slightly apart, both feet visible, all three whole inside the picture with equal margins. Construction for animation: simple, bold, separate shapes (head, torso, upper and lower arms, hands, upper and lower legs, boots, hair, tunic and trousers as clearly separable pieces), no overlapping complicated folds, no loose capes, no dangling straps or long hair that crosses limbs, clothing close to the body. Readable when shrunk to 96 by 144 pixels: strong silhouette, big shapes, eyes at least a few pixels wide. Proportions: about 3.5 to 4 heads tall, a large rounded head, large expressive eyes with highlights, clear eyebrows, a tiny simple nose, a small friendly mouth, simplified hands. Always fully clothed. An original design: do not copy any existing character, outfit, hat, logo or franchise. No text, no logo, no weapon, no creature in the picture, no ground shadow, no background scenery. Everything outside the figure is plain flat magenta #FF00FF.`

## Prompt A: male
`Concept art of an original young male creature-tamer for a tropical-forest fantasy world, full body. Short tousled dark-brown hair with a small swept fringe, warm medium-tan skin, bright amber-brown eyes, a cheerful confident smile. Outfit: a sleeveless teal explorer tunic with a cream collar and a rope belt, short khaki trousers with knee wraps, sturdy brown ankle boots, fingerless leather gloves, a small satchel strap across the chest. Natural, grounded materials (woven fibre, leather, cotton). ` + shared rules block.

## Prompt B: female
`Concept art of an original young female creature-tamer for a tropical-forest fantasy world, full body. Chestnut hair in a high ponytail with a side-swept fringe and a leaf-green hair tie, warm light-tan skin, large bright green eyes, a friendly smile. Outfit: a short coral-and-cream explorer jacket over a teal top, a short wrap skirt over fitted shorts, woven wrist bands, sturdy brown ankle boots, a small satchel on one hip. Natural, grounded materials (woven fibre, leather, cotton). ` + shared rules block.

## Free scale check (done, no credits)
`scale_check_head_ratio.png`: crude procedural figures at 3.5 / 3.75 / 4 heads beside the current flat Tamer, drawn on the real 96x144 frame (sole row 128), shown at 3x and 1x. Reading: at 1x the big-head figures keep a ~34 px head and ~7 px-wide eyes, so large eyes and eyebrows stay readable at world size, more than the current Tamer's ~25 px head with tiny dots. 3.75 heads (head ~33 px) is the proposed target. The mock is a proportion test only, NOT a design; walking legs shorter than now (legs ~ 1.2 heads) need the rig re-tuned (hip height, step length) when this is built.

## Retry prompt (only if the first attempt misses)
Add one sentence about the exact miss (proportions too tall: "make the head larger, about one quarter of total height"; too generic: "add a distinctive leaf-shaped clasp on the collar") and re-use the same reference.

## What happens after acceptance (not done, not approved)
Concept sheet (turnaround) to the Director; the same figure is the creation-screen preview AND the walking sprite; then the layered sprite and portrait would be re-planned in this style (cel-painted, so script-drawn sprite layers in the same flat palette could finally match); portrait parts would have to be redone in this style. Nothing from the rejected realistic test is reused.

NOT done: no generation, no spend, no Director approval of credits, no style approval.
