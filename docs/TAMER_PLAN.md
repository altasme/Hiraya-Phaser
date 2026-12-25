# Tamer creation and Tamer art: plan (options APPROVED; art source open)

Status: by QA lead, 2026-12-25. The Director approved the choices and option counts in section 3 ("Approve the options"). Art source (section 5) is still open. Nothing here is built. Director's requirement: a fully customisable Tamer at the start (gender male/female, hair, eyes, nose, mouth, facial hair for male, clothes, pants, shoes), planned carefully before any NPC art.

## 1. What exists today
- The design (`documentation/design/ux/tamer_creation.md`, server repo) has 2 bodies, 6 skin tones, 3 hair styles, 6 hair colours, 2 outfits.
- The server stores `appearance` with five fields: `body_type, skin_tone, hair_style, hair_color, outfit`.
- The test build's creation screen asks for a name only.
- The walking sheet is one flat figure: 96x144 per frame, 4 directions x 16 frames. It cannot be customised.

## 2. One rule that shapes the art
In the world the Tamer's head is about 30 px wide. Nose and mouth cannot be told apart at that size. So each Tamer has two drawings:

| Drawing | Where seen | Shows |
|---|---|---|
| Portrait (large, front view) | creation screen, profile, battle | every choice |
| Walking sprite (small, 4 directions) | the world | body, skin, hair, facial hair, eye colour, clothes, pants, shoes |

## 3. Options at launch (proposed counts)
| Choice | Male | Female | On sprite |
|---|---|---|---|
| Skin tone (kept from design) | 6 | 6 | yes |
| Hair style | 4 | 4 | yes |
| Hair colour (kept from design) | 6 | 6 | yes |
| Eyes (shape) | 3 | 3 | portrait only |
| Eye colour (new, proposed) | 4 | 4 | yes |
| Nose | 3 | 3 | portrait only |
| Mouth | 3 | 3 | portrait only |
| Facial hair | none + 3 | not offered | yes |
| Clothes (top) | 3 | 3 | yes |
| Pants | 3 | 3 | yes |
| Shoes | 3 | 3 | yes |

Colours are tints of one drawing, so they add no drawing work. Appearance is cosmetic only: no stats.

## 4. How it is built
Stacked layers sharing one skeleton, back to front: hair back, body, shoes, pants, top, head features, facial hair, hair front.
- Every sprite layer follows the approved walk exactly (same 64 frames, same foot row, 96 px per cycle).
- Every portrait part sits on fixed anchor points, so any mix lines up.
- NPCs later reuse the same parts, so they match the Tamer at little extra cost.

Drawing count (corrected by ART's layer spec, `docs/art/tamer/TAMER_LAYER_SPEC.md` on branch `art/tamer-layer-spec` @3322f89): 31 male and 28 female sprite sheets, because limbs and sleeves need separate far/near pieces. The chosen layers are combined into one sheet per appearance in the client.

## 5. Art source (Director's choice)
| Option | Cost | Honest result |
|---|---|---|
| A. Drawn by script | free | consistent, flat; will not match the painted world |
| B. AI-generated parts | art credits | painted; keeping 64 walk frames aligned per layer is hard and unproven |
| C. Commissioned layered art | money, needs an artist | best match and quality |
| D. Mix: painted portraits, script-drawn sprite | credits, fewer | rich creation screen, simple walker |

ART's estimates (2026-12-25, 1 credit per image): B proof 20-30, full about 300; D proof 12-20, full about 100-130. GameLabStudio is reachable, but no balance endpoint was found; about 129 credits is an estimate (153 on 12-22 less 24 used since). Recommendation: free script-drawn working proof first, then a portrait test capped at 12 credits. No spend without approval.

## 6. Creation screen
Large preview with a turn button; tabs Body, Face, Hair, Outfit; Randomise; name; Create. Then the starter Beast pick as designed. Must work on a phone held sideways (820x360) with buttons of at least 48 px.

## 7. Steps, each approved before the next
1. Concept sheet: one male and one female, portrait and 4-direction sprite, in the chosen style.
2. Working slice: both genders with 2 options per choice, customised and walking in the test build.
3. Full option set.
4. NPC Tamers, from the same parts.

Engineering work in step 2: new appearance fields on the server (`eye_style, eye_color, nose_style, mouth_style, facial_hair, top, bottom, shoes` replacing `outfit`), layered drawing in the client, the creation screen, and defaults for accounts that already exist. This also carries into the D1 test.

## 8. Decisions needed
1. Art source (section 5).

Hair and clothes are separate per gender, as counted in section 3, unless the Director says otherwise.
