# Tamer anatomy and art guide (for Hiraya - Art, GameLabStudio work)

Owner: QA lead. Version 1, 2026-12-27. The male Tamer is accepted and the female is approved by the Director (art `df2dc9c`, skirt). **Those two sheets are the truth. Where words here and the sheets differ, the sheets win.**

Director, 2026-12-27: "Follow the anatomy and positioning, we wont spend credits until this is perfected."

A generator cannot be trusted to be right. This guide makes sure nothing wrong is **accepted**: every output passes the gates in section 8 or it is rejected.

## 0. Before any generation
1. No call without the Director's typed approval in the ART session, with a credit cap. This guide approves nothing.
2. Never generate a whole character again. The body, walk and proportions are finished. Generate only the missing **parts** (bald eyeless base heads, hair styles, eye shapes, male facial hair).
3. Run the free steps first (section 7). Stop if they fail.

## 1. Reference plates
- `male_plate.png`: the male, 4 directions, 8x, with row lines. This is the template.
- `female_plate.png`: the approved female, same grid.
- `male_female_heads.png`: side by side at 2x sheets.

## 2. Frame and sheet
| Item | Value |
|---|---|
| Frame | 96 x 144 px (creation screen: 192 x 288, same layout) |
| Sheet | 16 columns x 4 rows. Idle 0-5, walk 6-13, stop 14, start 15 |
| Rows | 0 front (down), 1 back (up), 2 **faces LEFT**, 3 faces RIGHT (mirror of row 2) |
| Ground point | x 48, y 128. Soles end at row 127 (front/back), 126 (side) |

## 3. Male template measurements (px at 96x144, measured on the approved sheet; about +/-1)
**Front / back**
| Feature | Rows | Columns |
|---|---|---|
| Hair top | 6 | hair spans about x 30-66 |
| Brows | about 22-25 | |
| Eyes | 26-32 | two eyes, level, mirrored about x 48 |
| Ears | front about 25-33, back about 29-34 | both visible, same row |
| Mouth | about 35 | centred |
| Chin | about 37-38 | |
| Collar | front: white V, 38 to 47, neck skin inside the V. Back: two white tabs, 38-39, neck patch between | about x 40-56 |
| Shoulders | tunic starts 38 | x 34-60 |
| Belt | about 65-67 | |
| Gloves | about 60-73 | outer edge x 27-68 |
| Tunic hem | 76 | |
| Shorts | to about 95 | |
| Boots | about 111-127 | |

**Side (facing left)**
| Feature | Rows | Columns |
|---|---|---|
| Hair top | 11 | hair back reaches about x 65 |
| Eye | 31-36 | one eye |
| Ear | 33-39 | |
| Nose tip | about 36 | frontmost point of the face, about x 36 |
| Chin | about 41 | |
| Collar | 42-47, directly under the jaw | about x 40-54 |
| Torso | tunic 44-75 | about x 40-55 |
| Soles | 126 | |

The side head sits about 4-5 rows lower than the front head. That is how the approved male is built. Do not "correct" one view without the other.

Head (hair top to chin) is about 32-33 px of a 121 px figure.

## 4. Anatomy rules
1. **One skeleton.** Female = male torso, shoulders, arms, hands, collar and legs. No narrower waist or shoulders.
2. **What may differ:** face details, hair, lashes, eye shape, the skirt (or shorts). Facial hair is male only.
3. **Head size and seat are fixed.** Skull top, eye row, ear row, chin and nape match the template. Hair adds volume up and back only; it never pushes the head down or covers the collar.
4. **Neck:** no drawn neck in the front or back view (Director, 2026-12-27). Side: collar touches the jaw, no skin gap. No skin ring around the nape. For hairstyles follow `HAIRSTYLE_GUIDE.md`.
5. **Face direction equals body direction.** Belt buckle, nose and toes point the same way; the ponytail and satchel trail behind.
6. **Posture:** head balanced over the hips. No forward head, no hunched back.
7. **Mouth and chin are always clear of the collar.**
8. **Hands stay clean.** No garment line may cross or stick out below a glove.
9. Arms touch the torso as on the male; no background holes between them.

## 5. Style
Hand-painted clean cel shading, soft two-tone shadow, even dark-brown outline, warm natural colours, light from the same side as the existing heads. Large eyes with highlights, clear brows, tiny nose, small mouth. Original designs only. No text, logo, weapon, creature, ground shadow or scenery. Always fully clothed.

## 6. GameLabStudio method
**One image = one part in its views.** 1536x1024, plain flat magenta `#FF00FF` background (there is no alpha; we key it). **Always attach the approved head of that gender as the reference image.** A text-only request will drift.

**Generated side views face RIGHT. The sheet's row 2 faces LEFT. Mirror the side view when placing it.** Missing this produced the reversed female head.

**Views do not come out aligned** (size and ground line differ by a few percent). Scale and place each view by the template rows in section 3, never by the image's own margins.

### Prompt skeleton
```
Using the attached reference head exactly (same head size, same face position, same angle,
same line weight, shading and palette), paint ONLY: <THE ONE PART>.
THREE views side by side, same size, on one baseline: front (left), TRUE side profile
exactly 90 degrees facing right (middle), back (right).
<part description: shape, length, where it starts and ends relative to brows, ears, nape>
Hair and parts stay above the collar line. Simple bold shapes that read at 32 px wide.
Hand-painted clean cel shading, soft two-tone shadow, even dark-brown outline.
Original design. No text, no logo, no background detail, no ground shadow.
Everything that is not <THE PART> is plain flat magenta #FF00FF.
```
| Part | Add to the prompt | Views |
|---|---|---|
| Bald base head | "completely bald, no hair, no eyebrows, no eyes: smooth skin where they were; keep ears, nose, mouth, jaw" | F, S, B |
| Hair style | "hair only, hollow where the face is; no face, no ears, no neck" | F, S, B (long hair also a back piece) |
| Eye shape | "eyes and brows only, no face outline" | F, S |
| Facial hair | "beard or moustache only, follows the reference jaw" | F, S |

Do not ask for more than one part, more than one style, or a full character in one call. Retry once with **one** sentence naming the exact miss. If the retry also fails, stop and report; do not keep spending.

## 7. Order of work
1. Free: overlay the current head on a magenta canvas at the template size as the reference.
2. Male and female bald heads only (2 images). Gate them. **Stop here if either fails.**
3. One hair style for one gender. Key, place, gate. Only then the rest.
4. Eyes, then facial hair.
5. Keep a ledger per call: prompt, reference, job id, credits, accepted or rejected and why.

## 8. Gates (all must pass)
**Image gate, before keying:** right number of views; side view is a true profile; only the requested part; matches the reference's size and angle; no extra features; after keying, no pink/magenta fringe on the dark outlines (despill).

Parts prompts in section 6 are **untested**: the tool has only been asked for whole characters. That is why the first two bald heads are a stop point.

Scripts do not cover: nape skin ring, mouth clear of collar, lines crossing gloves, arm holes, posture, fringe, darkest skin. Side walk-column numbers are noisy (swinging arm). Judge all of these by eye.

**Placement gate, after compositing on the body** (`tools/art/tamer_overlay_gate.py`, `tools/art/tamer_facing_check.py`):
- eyes, ears, chin, nape, collar within 1 px of the template at 96x144;
- face direction correct in all side frames;
- every difference over 1 px is listed, not hidden.

**Eye gate, by a person or by looking yourself, never only by script:** all 4 directions, idle and all 8 walk frames, at 8x and at 1x, male and female side by side. Ask for each direction: which way is the face pointing and which way the body? Where is the neck? Is the collar whole? Is anything crossing the hands? Does it still read as the same character?

**Colour gate:** every tint in the palettes, including the darkest skin (the face must still read); no magenta fringe; no stray pixels.

**Game gate:** wired behind `?creator=test`, seen on the creation screen and in the world.

Then QA checks, then the Director approves. Nothing reaches the default link before that.

## 9. Mistakes already made (reject on sight)
| Mistake | Check |
|---|---|
| Side head facing opposite to the body | buckle, nose and toes agree |
| Bare or painted-on neck stub at the side | collar touches jaw |
| Head low: chin in tunic, collar hidden | chin row, collar rows |
| Head forward, hunched back | head over hips |
| One variant smaller than the others | hair top and sole rows equal |
| Missing back collar, skin ring at nape | compare back view with male |
| Feet on different baselines | soles 126-127 |
| Narrower female body with holes beside arms | shoulder and glove columns |
| Garment lines through the hands | look at both gloves |
| Portrait art in a different style from the walker | one character only |
| Checking only one view and calling it done | all directions, every time |

## 10. Report format for every delivery
Commit, credits spent (from the ledger), side-by-side sheet (4 directions), 50% overlay, gate output, and a plain list of what still differs or was not tested.
