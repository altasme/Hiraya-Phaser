# Battle placement: technical handoff for ENG and DES
Describes the approved baseline exactly as implemented at `art/ground-placement` tip `7b18c81` (frozen by the Director; wide-V stays; no redesign without a formal composition brief). Documentation only: this file changes no code and was added on its own branch `art/placement-handoff-notes`, one commit on top of `7b18c81`.
Code: `src/art/battle_layout.ts` (pure, tested), `src/battle/BattleScene.ts` (rendering). Tests: `tests/unit/battle_layout.test.ts`.

## 1. Inputs and ownership
- `layoutBattle({ width, stageHeight, bounds, plate?, groundTop? })` is a pure function. `stageHeight` = screen height minus the dock; the dock is never covered.
- `bounds[side][row]` = the largest VISIBLE (alpha-box) width and height, in native pixels, of any Beast that can stand in that row on that side, so a replacement always fits. Visible bounds come from `beastBounds(species)` (real art: `bbox.json`; placeholder: `placeholderBounds`, size classes S 330x340, M 430x400, L 500x470).
- Output: per `slotKey(side,row)` a `Slot { scale, footX, footY, sprite, plate }` plus one overall `scale` and `plateScale`.
- Layout is recomputed on resize and when units change; nothing in a scene hardcodes a position.

## 2. Placement rules (wide-V)
- Each team is a V in its own half. Front = apex, nearest the centre line (`centreGap = max(10, 2% width)` from the middle). Mid = upper wing (further away). Back = lower wing (nearer the camera).
- Apex foot y is the first of 0.80, 0.77, 0.74, 0.71, 0.68 of the stage that fits. Wing offset `dy` is the first of 0.26 ... 0.08 of the stage that fits: mid foot = apex - dy*S, back foot = apex + 0.55*dy*S (the stage has less room below). Wings go as far out as the margin allows, then are pulled in only as far as needed to avoid overlap.
- Guarantees (all unit-tested over 12 screens x 6 rosters x 3 art sets): no overlaps between sprites or nameplates, nothing outside the stage (margins: `max(6, 0.8% width)` sides, `max(6, 1.2% S)` top, `max(10, 2% S)` bottom), each team stays on its own half, apex nearer the centre than both wings, mid above apex above back.
- If the stage is too small the whole formation shrinks by one common factor (starts at `min(1.2, 0.5*S / tallest)` and steps down 3%), so relative species sizes stay true. Nameplates shrink separately, never below 0.45.

## 3. Scaling and perspective
- Slot scale = formation scale x row factor: mid 0.93, front 1.00, back 1.07. Farther up the screen = smaller, nearer = larger. Tests assert scale and foot y grow together (mid < front < back).
- Art size classes (asset spec): S 360 / M 420 / L 480 px visible height at 1080p; real art must keep its alpha box tight so the layout, not the file size, decides the on-screen size.

## 4. Foot point and ground contact
- The foot point `(footX, footY)` is the contract. In `addUnit` the image origin is set from the alpha box: x at the centre of the visible box, y at the BOTTOM of the visible box. So the lowest visible pixel stands exactly on `footY`, whatever the canvas padding. Enemy art is mirrored (`flipX`, origin x mirrored), so the same rule holds.
- Tests assert `sprite.y + sprite.h == footY` for every slot.
- Every foot must be on the ground plane: `footY >= groundTop + max(8, 4% of stage)`. `groundTop` is the backdrop horizon in stage pixels; layouts with a foot above it are rejected and the next candidate is tried.
- Art rule (grounded battlers, Director 2026-12-24): static battlers; no wing, tail or limb that implies hovering; lowest visible pixel is a contact point (feet, belly or coil).

## 5. Contact shadows
- Two ellipses inside each Beast's container, centred at the foot point (y -2): a soft wide shadow (black, alpha 0.36) and a darker core (alpha 0.55).
- Sized from the ground footprint `g = min(spriteW, 1.15 * spriteH)`: soft = 0.90 g x 0.15 g, core = 0.50 g x 0.09 g. A wide wingspan or tail does not make a wider shadow than the body.
- They follow the lunge because they are in the container. On defeat they stay under the fallen Beast and fade after 250 ms over 650 ms. Current values are the approved ones; no tuning is authorised.

## 6. Depth ordering
- Beast container depth = `100 + footY / 100`, so a Beast lower on screen (nearer) draws over one higher up. Nameplates live in the same container (placed above the sprite). Backdrop depth 0 (stage-fitted), 'bgFill' depth -1. Effects and the dock use depth above 100-ish ranges owned by DES; check any new layer against `100 + y/100` (max about 111 at 1080p).

## 7. Backdrop assumptions
- `fitBackdrop` fits the backdrop to the STAGE (cover) and slides it vertically so the horizon sits at 36% of the stage, clamped so the picture always covers the stage. It returns `scale, x, y, horizonY`; `horizonY` is passed to `layoutBattle` as `groundTop`.
- `BACKDROP_HORIZON = 0.47` is the horizon as a fraction of the picture height, MEASURED on `battle_bg__hab_forest_v0` (grass covers more than 50% of the row from 0.463). It is per backdrop. Each new backdrop (cave, river) needs its own measured value; move it into habitat data when they exist. A backdrop whose ground starts near the picture top or bottom may not satisfy the layout (ok=false): then the horizon-at (36%) or the formation margins must be revisited with ART.
- `bgFill`: a second copy of the same texture, fitted to the whole screen, sits behind so the 88% opaque dock bar shows backdrop, not black. It reuses the same texture (no extra GPU texture).
- Backdrop art must keep the ground readable and free of strong focal objects where Beasts stand.

## 8. Review checklist (use the same on every device)
1. Feet: each Beast's lowest pixel on its foot point, on grass, below the horizon.
2. Depth: mid above front above back; sizes grow downward; the nearer Beast overlaps the farther one correctly.
3. Shadows visible under all six, also on the darkest grass patches.
4. Nothing under the dock; dock shows backdrop through the bar; no black strip at any size (try 2400x1080 and 844x390 and a tall phone).
5. Run `npx vitest run --project unit`, DES `e2e/placement.mjs` and `e2e/layout.mjs`.
Known limits: only the forest backdrop exists; Beasts are grey placeholders (0 of 8 approved art); captures so far are software-rendered, no performance claim.
