# Tamer layer, anchor and credit spec (ART, 2026-12-25) — PLAN ONLY, nothing generated, no credits spent

Answers QA's request on `docs/TAMER_PLAN.md` (claude/sleepy-johnson-94tfy2). Source of the numbers below: the walk generator `tools/art/make_tamer_walk_v6.py` (the rig the approved walk was made with) and `docs/art/recovery/tamer_walk_v6/`.

## 1. Corrections to the plan (feasibility)
1. **"64 frames" is right but only 48 are unique:** 4 directions x 16 columns (idle 0-5, walk 6-13, stop 14, start 15); `right` is `left` mirrored, so artists draw down, up, left = 48 frames; the sheet stores all 64.
2. **Layers are not one image per layer.** In walking, the near arm and near leg go in front of the torso and the far ones behind it, and the order flips between side, front and back views. So clothes and skin need separate **far-limb / body / near-limb** pieces. Real count per gender (sprite sheets, each 64 frames): body+head skin 1, eyes 1, hair 4 styles x 2 (back, front) = 8, tops 3 x 3 (far sleeve, torso, near sleeve) = 9, pants 3 x 2 = 6, shoes 3 x 2 = 6, facial hair 3 (male only), pack/shadow shared. **Male 31, female 28 sprite sheets = 59 sheets, 3,776 frames (2,832 unique).** The plan's "about 17 layers" is the layer *slots*; the drawing count is larger.
3. **Memory:** one full sheet is 1536x576 = 3.5 MB on the GPU. Never load 59 of them. Bake the chosen layers into ONE sheet per distinct appearance at login (Phaser RenderTexture), cache by appearance hash. About 3.5 MB per distinct visible player; ENG should cap visible distinct appearances (suggest 24 = 85 MB; fewer on the Redmi 14C, still to be tested).
4. **Colours as tints:** art is drawn in neutral light-grey shading and tinted at bake time (multiply) for hair (6), skin (6), eye colour (4). Skin needs a small separate "keep" pass (lips, nails, blush) so tint does not wash them. Cost: zero extra drawings.
5. **Portrait vs sprite:** agree with QA's rule (head ~30 px wide in the world). Portrait parts are separate art and cannot be derived from the sprite.
6. **Schema:** the server stores 5 appearance fields; the new set (`eye_style, eye_color, nose_style, mouth_style, facial_hair, top, bottom, shoes` plus `hair_style/hair_color/skin_tone/body_type`) must be an ENG/DES change. Art IDs below are the string IDs to use.

## 2. Skeleton (shared by every layer; pixel values from the generator, frame 96x144, origin top-left)
Pivot / sole line: **(48, 128)**; every sole bottom is on row 128 in all 64 frames. Standing hip height above the sole line 57 px, walking mean 54 (bob 1.4 px, two per cycle).

| Joint | Front/back view | Side view | Notes |
|---|---|---|---|
| hip (L/R) | x = 48 +- 6, y = 128 - hipH | x = 48 -/+ 0.5 | hipH 57 idle, 54 +- 1.4 walk |
| knee | IK: bones 26.5 + 26.5 | same | |
| ankle/sole | x = 48 +- 7.5, sole y = 128 | stance foot moves +-21 px per half cycle | 96 px of ground per cycle |
| shoulder (L/R) | x = 48 +- 14.5, y = hipY - 34 + 3 | x = 48 | torso 25 px wide, 34 tall |
| elbow / hand | upper arm 15, forearm 13 | same | swing +-13 deg side, x2.4 foreshortened front/back |
| neck / head centre | neck at shoulder y - 5; head centre = shoulder y - 15 | + lean 2 px forward | head ellipse 25 x 26 (radius 12.5 x 13) |
| pack | behind torso | behind torso | shared, not customisable |

A rig export (`tamer_rig_v1.json`: every joint, every frame, 64 frames) is the first deliverable of the working slice (step 2), generated from the same script, so every layer is placed against exact joints instead of by eye.

## 3. Layer order (back to front)
Sprite, per direction (side view shown; front/back swap near/far as listed in the rig file):
`shadow(shared) · hair_back · pack(shared) · far_arm_skin · far_sleeve · far_pants · far_shoe · body_skin(head, neck, torso skin, legs skin) · torso_top · pants_waist · near_pants · near_shoe · eyes · facial_hair · hair_front · near_arm_skin · near_sleeve`.
Down: `hair_back · pack · far_leg set · body · torso_top · eyes · facial_hair · hair_front · near_leg set · both arms`. Up: hair is front-most over the head; no eyes or facial hair layer.

Portrait (512 x 640 canvas, front view, bust to waist), back to front: `hair_back · neck/shoulders (body) · top · head_base · ears · eyes(L,R) · brows · nose · mouth · facial_hair · hair_front`.
Portrait anchors (fraction of canvas, authored to a fixed face template so any mix lines up): head centre (256, 250), eye L (206, 262) eye R (306, 262) +-3 px tolerance, brow +- 40 px above eyes, nose tip (256, 318), mouth centre (256, 372), hairline top (256, 120), chin (256, 440), shoulder line y = 470.

## 4. IDs and file names
`public/assets/tamer/<gender>/` with gender `m` or `f`:
- sprite sheet: `tamer_<g>_<layer>_<option>.png` (1536 x 576, same grid as `world_ph__tamer_sheet_v4.png`), layers `body, eyes, hair_back, hair_front, top_far, top_torso, top_near, pants_far, pants_near, shoes_far, shoes_near, beard`; options `h1..h4` (hair), `t1..t3`, `p1..p3`, `s1..s3`, `b1..b3`.
- portrait part: `tamer_<g>_portrait_<part>_<option>.png` (512 x 640), parts `body, hair_back, hair_front, ears, eyes, brows, nose, mouth, beard, top`; options `e1..e3`, `n1..n3`, `m1..m3`.
- tints in data, not files: `tamer_palettes.json` (skin_tone 1-6, hair_color 1-6, eye_color 1-4).
- rig: `tamer_rig_v1.json`; baked cache key: `tamer_<hash of appearance>`.
Placeholders keep the `PH_` rule until art is approved.

## 5. Credit cost per art source
GameLabStudio price observed in the ledgers: **1 credit per generated image** (1024-1536 px). **Retries/rejections are part of the cost: my track record this month is about 1.5 to 2 images per accepted one.** I did NOT find a balance endpoint on `api.gamelabstudio.co` (see section 6), so the balance is unverified; the only figure is the server repo's note of 153 unused on 2026-12-22 minus the 24 credits I spent since (about 129, an estimate).

| Source | One male + one female proof (portrait + 4-direction sprite) | Full approved set | Notes |
|---|---|---|---|
| A. Script-drawn (existing rig) | **0 credits**, about 1 session each for the proof | **0 credits**, 2-3 sessions | perfect alignment; flat style like the interim Tamer; will not match the painted world |
| B. AI, all parts | about **20-30** (4 concept images each incl. retries) | about **300** (about 150 part images x 2 retries) | does NOT fit a 129 balance |
| C. Commissioned artist | 0 credits, money | money | best match; outside what ART can spend |
| D. AI portraits only + script-drawn sprite | about **12-20** | about **100-130** (portrait parts: 3 eyes, 3 nose, 3 mouth, 4 hair, 3 top, beard, body, each gender, x ~2 retries) | borderline against 129 |

## 6. Is GameLabStudio reachable? (read-only checks only)
- `api.gamelabstudio.co` answers from this session (HTTPS 404 JSON on unknown paths). A GET of one of my earlier jobs (`/v1/jobs/<id>`, read-only) returned status 200 with its artifact list: **the proxy authorises the key.**
- **No balance endpoint found**: `/v1/balance, credits, account, me, user, usage, billing, wallet, models, health` all 404; no OpenAPI document. Job responses carry only `credits_debited` per job. So I cannot read the balance from here; the Director has to read it in the GameLabStudio dashboard. No generation call, no spend, no key printed.

## 7. Confidence that generated layers will line up
- Per-frame generation of 64 aligned frames per layer (option B as the plan describes it): **very low (< 10%)**. Image generators do not keep a body, a fold or a foot position identical across frames, and layers cannot be generated "alone" in the same pose without matting.
- **Puppet method** (my recommendation for any painted source): generate each part ONCE in a neutral pose (front, back, side), cut to transparency, then let my rig place, bend and rotate the parts per frame (alignment is then exact because the rig is the existing approved walk). Confidence the placement lines up: **high (about 80%)**; confidence the generated parts are cleanly separable (clean alpha, no baked shadows, matching scale): **medium-low (about 40%)** until the proof; transparent output of this API is unverified (KI-ART-002). That uncertainty is the reason to prove one male + one female first.
- Script-drawn (A): 100% alignment, style risk only.

## 8. Recommendation
Prove with **0-credit script drawing** first (A): one male + one female with 2 options per choice, running in the test build (QA's step 2), because it settles the rig, layer order, baking and memory questions with no spend. Then spend a small, capped number of credits (suggest 12, never more without approval) on **painted portrait concepts only (D)**. Do not start B.

NOT done: no art drawn, no rig export, no engineering. Decisions that stay the Director's: art source, any spend, and whether hair and clothes are per gender.
