# Tamer creation: costed, staged plan (ART, 2026-12-27) — FREE document, 0 credits spent, nothing generated
Status: PROPOSAL. **No credit cap is approved.** A cap needs the Director's typed approval in the ART session. Supersedes the old 30-credit quote (it assumed cut pieces).

## 1. What the creator offers today (live `?creator=test`, code `src/ui/creator.ts`, `src/world/appearance.ts`)
| Tab | Visible now | Really changes the look? | Hidden / not drawn yet |
|---|---|---|---|
| Body | Gender (2), Skin tone (6) | skin tint only | none |
| Face | Eye colour (4) | tint only | **Eye style (3 planned): hidden. Facial hair (none + 3, male only): hidden** |
| Hair | Hair colour (6) | tint only | **Hair style (4 planned): hidden, only ONE hair shape exists per gender** |
| Outfit | Top / Pants / Shoes, 3 colours each | tint only | only ONE shape each; plan says 3 shapes each |
**Weakest:** the creator is a colour picker. There is one hairstyle, one eye shape, no beard and one garment shape per slot, so two Tamers of the same gender look like the same person in different paint. Hair style, facial hair and eye shape are the biggest visible gaps.

## 2. What GameLabStudio should paint, and what it should not
Per `TAMER_ART_GUIDE.md`: never a whole character; only PARTS, one part per image, with the approved head of that gender as the reference.
| Part | Paint with GameLabStudio? | Why |
|---|---|---|
| Bald base head (M, F) | YES, first | needed so hair/eyes/beards can be swapped; must match the approved head |
| Hair styles (4 per gender) | YES | biggest visible gain, sits on the head so alignment is inherited |
| Eye shapes (2 more per gender; style 1 = today's) | YES, after hair | small, high-contrast, easy to gate |
| Facial hair (3, male only) | YES, after eyes | follows the jaw of the reference |
| Tops / pants / shoes (2 more shapes each, M and F) | **NOT now. Script them (free)** | they bend with legs and arms across 8 walk frames x 4 directions; a painted garment cannot be trusted to stay aligned. Option: a later painted-trim/texture test, see stage 6 |

## 3. How every part stays aligned to the approved walking body
1. The approved male/female sheets are the template (96x144 frame, ground point x48 y128, rows from the guide section 3). Generated images are never used at their own scale or margins.
2. Each part is painted as three static views (front, true side, back) from the approved head as reference. Side views come out facing right and are mirrored into row 2 (faces left).
3. Views are scaled and placed by the template rows (eyes 26-32, chin 37-38, collar 38-47, side nose x36 etc.), keyed from magenta with despill.
4. The part is then put into EVERY frame with the same per-frame head transform that the approved head already uses (the landmark warp used for the female rebuild, `df2dc9c`; scripts `make_tamer_layers_v1.py`, `tamer_overlay_gate.py`, `tamer_facing_check.py`). So the part moves with the head by construction and does not need to be re-aligned per frame.
5. Parts become grey tintable layers (same additive palette system as today), so hair colour, eye colour and skin tone stay free recolours. Risk: painted colour richness flattens when greyed (checked in stage 2).
6. Gates before anything is accepted (guide section 8): image gate; placement within 1 px of the template at 96x144; facing check; eye gate by looking at all 4 directions, idle and 8 walk frames at 8x and 1x, male and female side by side; colour gate incl. darkest skin; game gate behind `?creator=test`. A ledger per call (prompt, reference, job id, credits, accepted/rejected and why).

## 4. Stages, costs and pass/fail (1 image = 1 credit as observed on every call so far; "expected" assumes 1.5 tries per accepted image)
| Stage | What | Images | Expected | CAP | Pass / fail check | If it fails |
|---|---|---|---|---|---|---|
| 0 | Free prep: magenta reference canvases from the approved heads, rerun overlay/facing gates on the current sheets | 0 | 0 | 0 | scripts run clean on the approved male and female | fix scripts, no spend |
| **1 (test)** | **Bald base head, male and female** (front/side/back each, 1 image per gender) | 2 | 3 | **4** | placed on the approved body: skull, ears, nose, jaw, chin, nape and collar within 1 px of the approved head; all 4 directions correct; looks like the SAME character | STOP, report, spend nothing more |
| 2 | One hair style per gender (hair only, hollow face) | 2 | 3 | **5** | gates above + reads at 1x + survives greying and 6 hair colours | STOP |
| 3 | Remaining hair styles (3 per gender) | 6 | 9 | **12** | per style: same gates | only the failing styles are retried |
| 4 | Eye shapes (2 more per gender) | 4 | 6 | **8** | eye gate, 4 directions | |
| 5 | Facial hair, male only (3) | 3 | 4.5 | **6** | follows the jaw, no neck/collar overlap | |
| 6 (optional, separate quote) | Painted garment trim/texture test, 1 top per gender | 2 | 3 | **4** | only if the Director wants painted clothes instead of scripted shapes | |
Totals: stages 1-5 expected about 25.5, hard cap 35; stage 1 alone is at most 4. Each stage is released by a typed approval or by the Director accepting the previous result; nothing is spent past a failed gate.
Free in parallel (ENG/ART, 0 credits): scripted shapes for tops, pants and shoes (3 each, M and F), wiring hidden rows when assets exist, bake to sheet at login.

## 5. Credit balance
The GameLabStudio API shows no balance endpoint I can read (`/v1/credits`, `/balance`, `/account`, `/me`, `/usage` all return 404). My own running estimate, NOT verified, is about 105 credits (about 109 before this stretch, minus 4 spent). Please have the Director check the real balance before approving.

## 6. Risks (honest)
- Parts prompts are UNTESTED: the tool has only produced whole characters so far. That is why stage 1 is a hard stop point.
- The bald head may drift from the approved head (face shape, outline weight); then the fallback is a free scripted hair-removal from the approved head (lower quality, no credits).
- Provider is slow today (jobs 10 min to 1.5 h); stages take hours each, not minutes.
- Hair that reaches the collar or hides the nape breaks the anatomy rules; the prompts keep hair above the collar line and the gates check it.
- Painted colour to grey layers can flatten; checked in stage 2 before more is spent.
