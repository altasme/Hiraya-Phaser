# Grounded Beast poses (director requirement, effective 2026-12-24)
Rule: all eight Beasts are grounded battlers. No Beast flies, hovers, floats or looks suspended, including Glimmerbat. Idle, attack, defend, hit and defeat keep ground contact. Identity of flying species is kept through wing position, posture and expression. Proper foot/body contact, consistent ground placement and visible contact shadows.
**Nothing generated, no credits spent. The revised pose direction below needs your approval before any generation.**

## 1. Phaser battle scene: implemented now (code, no art)
Branch `art/grounded-battle` (on top of `art/placeholder-on-des-main` cbdfcd6, which is on DES main 7cd24bc). Files: `src/battle/BattleScene.ts` (the live battle scene), `src/art/BattleArt.ts` (the ART renderer, same rules).
Audit of every motion in the battle scene and what changed:
| Motion | Before | Now |
|---|---|---|
| Idle | breathing scale around the feet | unchanged (feet fixed, grounded) |
| Attack (melee) | lunge slid forward and **lifted 12 px** | lunge slides along the ground plane toward the target (no lift); returns to the slot |
| Cast / support | whole Beast **rose 18 px** and came back | grounded: rears up on the spot (stretch tall, narrow), feet fixed |
| Defend | ground ring | unchanged (on the ground) |
| Hit | sideways jolt | unchanged (horizontal, grounded) |
| Defeat | topples around the feet, fades | unchanged pivot at the feet; the **shadow now stays** under the fallen Beast and fades with it |
| Victory | all Beasts **hopped 26 px, three times** | grounded triumph: stretch tall on the spot, three times; feet never leave the ground |
| Contact shadow | one soft ellipse (alpha 0.35), width from sprite width (a wingspan made a huge shadow) | two shadows: soft wide + darker contact core (alpha 0.55) under the feet; width from the ground footprint (`min(width, 1.15 x height)`), so wide wings or tails do not float the shadow away from the body |
Capsule throw arc is the capsule, not a Beast.
**Evidence:** `tsc` clean, unit 81/81, DES `e2e/journey.mjs` 41/41, `e2e/layout.mjs` pass at 8 sizes. A live frame sampler over a full real Tamer battle (1002 frames): lowest sprite offset above the root `0`, every unit's root offset from its ground point `0` at the end. Captures: `docs/art/captures/grounded/`.
Not verified: the *artwork* is placeholder grey blobs today, so "visible foot contact" on real Beast art cannot be judged until art exists.

## 2. Artwork impact: which existing concepts fail the rule
| Species | Existing selected concept | Grounded? |
|---|---|---|
| 01 Sprigdeer | standing deer on four legs | yes |
| 02 Mudhorn | standing buffalo | yes |
| 03 Hoodfang | reared cobra on a ground coil | yes (coil on the ground; keep the coil visibly flat on the ground) |
| 04 Sailback | crouching lizard | yes |
| 05 Sparkeel | S-curve eel **floating in the air** | **NO: needs a new grounded concept** |
| 06 Scalewall | standing mech (siege engine) | yes (pending the siege-vs-tortoise decision) |
| 07 Glimmerbat | **flying, wings spread, legs trailing** | **NO: needs a new grounded concept** |
| 08 Stinkbloom | stands on root legs | yes |
So the earlier "reuse existing concepts" path no longer covers two species.

## 3. Grounded pose direction per species (and animation references)
Common: lowest visible pixel of every Beast is body/feet/coil touching the ground line; the file has no painted shadow (the game draws it); side view facing right; same size classes (S 360, M 420, L 480 px high).
| Species | Grounded stance | idle | attack | defend | hit | defeat |
|---|---|---|---|---|---|---|
| 01 Sprigdeer | standing, weight on all four hooves | ears flick, crest sways, weight shift | quick head-butt step forward | braces, crest flattens | flinch back, ears down | folds legs and lies on its side |
| 02 Mudhorn | low wide stance | slow breathing, ear twitch | shoulder-charge slide | lowers head, plants feet | rocks back on heels | collapses to its knees then side |
| 03 Hoodfang | coiled flat on the ground, upper body reared from the coil (coil always touching) | hood sways, tongue flick | strike forward from the coil, base stays put | hood flares wide, head low | recoils into the coil | head drops to the ground, coil loosens |
| 04 Sailback | crouched, four feet and tail on the ground | sail ripples, tail sweeps | forward scuttle and tail whip | sail up as a shield | flattens low | rolls onto its side, sail folds |
| 05 Sparkeel | **new:** long body lying along the ground in a wide S or arch with the belly/length touching the ground (like a moray out of water); head raised a little, never off the ground line | ridge crackle, slow body ripple | lunges forward along the ground | coils tight, arcs around itself | recoils flat | goes still, crackle fades |
| 06 Scalewall | standing mechanical quadruped, feet planted | plates click, steam | tail swing, body planted | plates lock, lowers body | rocks, sparks | powers down, settles into the ground |
| 07 Glimmerbat | **new:** perched on the ground like a fruit bat: hind feet planted, wings half-spread and braced on the wrist thumbs like arms, crystal crest up, chest forward; wing points near but not carrying it | wings shift and shiver, crest glints, head turns | lunges forward on feet and thumbs, one wing sweeps | wings fold forward as a cloak | wings flare, body low | collapses with wings spread flat on the ground |
| 08 Stinkbloom | planted on root legs | bloom sways, haze puffs | root-legged step, bloom bobs forward | petals close up | petals shake, stalk bends | bloom droops to the ground |
Animation note: Phaser plays these as procedural motions on a static battler (idle scale, lunge slide, rear-up stretch, jolt, topple). The words above are the intended *read*; richer per-pose art (a second hit or attack frame) is not proposed.

## 4. New acceptance gate for artwork
Added to the standards in `BEAST_REPLACEMENT_PROPOSAL.md`: (a) lowest visible pixel is a contact point (feet, belly, coil), (b) no wing, tail or limb that implies hovering (wings may be raised but the body is supported), (c) checked in the real battle scene with the contact shadow at six resolutions, (d) the director sees the grounded pose of Glimmerbat and Sparkeel at concept stage before any final.

## 5. Revised credit estimate (estimates; 1 credit = 1 image measured; $0.08 per credit assumed)
| Item | first / expected / max |
|---|---|
| Glimmerbat new grounded concept round (4 concepts + 1 refine) | 5 / 8 / 12 |
| Sparkeel new grounded concept round | 5 / 8 / 12 |
| Other six, reuse existing concepts (path A) | 0 / 0 / 0 |
| Other six, reuse + polish (path A+) | 6 / 12 / 18 |
| **Total, hybrid with A** | **10 / 16 / 24** (about $0.80 / $1.28 / $1.92) |
| **Total, hybrid with A+** | **16 / 28 / 42** (about $1.28 / $2.24 / $3.36) |
| All eight new concept round (path B) | 40 / 64 / 96 |
Scalewall tortoise redo (only if chosen): +3 / +5 / +8. Ledger balance on record 153; ART confirms the real balance before any spend. No generation until you approve the pose direction and the credit cap.

## 6. Decisions for you
1. Approve (or amend) the grounded stances in section 3, especially Glimmerbat (perched, wings braced on thumbs) and Sparkeel (lying along the ground).
2. Credit path: hybrid A (10/16/24), hybrid A+ (16/28/42) or B (40/64/96), and the cap.
3. Scalewall: siege-engine mech or tortoise-like.
