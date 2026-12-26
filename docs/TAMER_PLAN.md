# Tamer creation and Tamer art: plan (options APPROVED; art source open)

Status: by QA lead, 2026-12-25. The Director approved the choices and option counts in section 3 ("Approve the options"). Art source (section 5) is still open. Nothing here is built. Director's requirement: a fully customisable Tamer at the start (gender male/female, hair, eyes, nose, mouth, facial hair for male, clothes, pants, shoes), planned carefully before any NPC art.

## 1. What exists today
- The design (`documentation/design/ux/tamer_creation.md`, server repo) has 2 bodies, 6 skin tones, 3 hair styles, 6 hair colours, 2 outfits.
- The server stores `appearance` with five fields: `body_type, skin_tone, hair_style, hair_color, outfit`.
- The test build's creation screen asks for a name only.
- The walking sheet is one flat figure: 96x144 per frame, 4 directions x 16 frames. It cannot be customised.

## 2. One rule that shapes the art: what you create is what you play
Director, 2026-12-26: "what the tamer looks like during the customization is what till look like in game." So there is ONE character, not a separate portrait and walking figure. This replaces the earlier two-drawing idea.

- The creation screen shows the in-game character itself, enlarged, standing or walking, turnable to all directions.
- It is drawn at high resolution and scaled down in the world, so the enlarged view stays sharp.
- Proportions are chosen for the game: about 3.5-4 heads tall with a large head and large eyes, so face choices can be seen.
- Head parts need front, side and back drawings (right is the mirrored left). The head only bobs while walking, so these are not redrawn per frame.
- Nose and mouth are NOT choices (Director, 2026-12-26: "Keep eyes, drop nose and mouth"); each base face has a fixed, simple nose and mouth.

**Walk for the new Tamer** (Director, 2026-12-26, choosing "C: faster legs"): 72 px of ground per step cycle with short bent legs; walking speed unchanged (`docs/art/recovery/tamer_chibi_rig_test/C_bent_pace72` on `art/tamer-chibi-rig-test`).

**Walk gate before any other parts** (Director, 2026-12-26: "Test one walking character first, capped at 8 credits"): one male, one outfit, walking in the test build. Pass: feet planted as well as the live walk; arms swing opposite legs; no gaps or overlaps at neck, hips, knees; side view reads as walking, not crouching; Director accepts it on a phone. If it fails, no further painting; reconsider a hired animator or 3D-rendered sprites.

**Walk gate PASSED** (Director, 2026-12-26: "That should be all fine"). Approved walk: the live v6 skeleton (96 px/cycle, longer legs; replaces walk C and the short legs) skinned with concept B; front/back with level shoulders, small arm swing (3 px) and a 1 px bob. Source: `docs/art/tamer/walk_test_qa/`.

## 3. Options at launch (proposed counts)
| Choice | Male | Female | Visible at world size |
|---|---|---|---|
| Skin tone (kept from design) | 6 | 6 | yes |
| Hair style | 4 | 4 | yes |
| Hair colour (kept from design) | 6 | 6 | yes |
| Eyes (shape) | 3 | 3 | barely (clear on creation screen) |
| Eye colour (new, proposed) | 4 | 4 | yes |
| Facial hair | none + 3 | not offered | yes |
| Clothes (top) | 3 | 3 | yes |
| Pants | 3 | 3 | yes |
| Shoes | 3 | 3 | yes |

Colours are tints of one drawing, so they add no drawing work. Appearance is cosmetic only: no stats.

## 4. How it is built
Stacked layers of the one character, sharing one skeleton, back to front: hair back, body, shoes, pants, top, head features, facial hair, hair front.
- Every sprite layer follows the approved walk exactly (same 64 frames, same foot row, 96 px per cycle).
- Every head part sits on fixed anchor points in each direction, so any mix lines up.
- NPCs later reuse the same parts, so they match the Tamer at little extra cost.

Drawing count (corrected by ART's layer spec, `docs/art/tamer/TAMER_LAYER_SPEC.md` on branch `art/tamer-layer-spec` @3322f89): 31 male and 28 female sprite sheets, because limbs and sleeves need separate far/near pieces. The chosen layers are combined into one sheet per appearance in the client.

## 5. Art source
| Option | Cost | Honest result |
|---|---|---|
| A. Drawn by script | free | consistent but flat; will not match the painted Beasts |
| B. AI-painted parts, placed by the walk rig | art credits | painted look; head parts in 3 views; body and clothes as separate limb pieces. Limb pieces are untested |
| C. Commissioned layered art | money, needs an artist | best match and quality |

Recommendation: B, proven first with one character (concept, then one set of parts walking) before any full set. AI-painting each walk frame is not proposed. Earlier credit estimates were for the two-drawing plan and no longer apply; ART to re-estimate after the concept. No spend without approval.

## 6. Creation screen
The character itself, large, with a turn button; tabs Body, Face, Hair, Outfit; Randomise; name; Create. Then the starter Beast pick as designed. Must work on a phone held sideways (820x360) with buttons of at least 48 px.

## 7. Steps, each approved before the next
1. Concept: one male and one female full-body character, front, side and back, shown large and at world size.
2. Working slice: both genders with 2 options per choice, customised and walking in the test build.
3. Full option set.
4. NPC Tamers, from the same parts.

Engineering work in step 2: new appearance fields on the server (`eye_style, eye_color, facial_hair, top, bottom, shoes` replacing `outfit`), layered drawing in the client, the creation screen, and defaults for accounts that already exist. This also carries into the D1 test.

## 8. Decisions needed
1. Art source and budget for step 2 (section 5), after ART's quote.

Step 1 is DONE: the Director approved concept B ("Approve concept B", 2026-12-26): `docs/art/tamer/concept_turnaround_b/` on branch `art/tamer-concept-prompts` @920eb1e. About 3 heads tall (supersedes the 3.5-4 target).

Hair and clothes are separate per gender, as counted in section 3, unless the Director says otherwise.

## Tamer base approved on the test link (2026-12-26)
Director, after trying it on `?tamer=test`: "Tested it. I like it". Base = script-drawn body + painted head, new walk (`docs/art/tamer/redraw_test_qa/frontback_proposal/`). Supersedes the cut-piece skin and the "walk gate" sheet above. No credit spend approved; the 30-credit quote needs redoing.
