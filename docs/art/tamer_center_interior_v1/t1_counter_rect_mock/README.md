# T1 reception counter: straight rectangle mock (FREE, 0 credits)
Base: approved T1 `bg_painted_2304x1280.png` (art/tamer-center-interior-v1 @ 1901d9a). Mock only; NOT wired into the game; needs Director approval.
- Counter is now a flat rectangle x864-1446, top surface y470-551, front panel y552-625 (same ~74 px front height as before, so a 1.35x Tamer can still reach the top).
- Sign, alcove, carpet runner and teal banner unchanged and aligned (banner gap x1093-1216 kept).
- Props (flowers, devices, monitor, papers) cut from the original painting and re-seated on the new top with a soft shadow.
- Only pixels in x864-1446, y466-625 changed.
Weak points: top surface is a flat synthesised cream with light noise (plainer than the painted original); lip/plinth rows are tiled from the centre segment; prop cut-outs are colour-segmented (slight halo possible); old collision/occluder rects for the counter are NOT updated (flag for DES/ENG; no new collision rects without Director approval).

## v2 (rework after QA fail of 258128c; FREE, 0 credits)
- Top now runs unbroken across the middle: the original teal runner is extended up to the back edge (hem at y476), so it drapes over the top and down the front.
- Top colour/lighting is regenerated from the original cream (local colour field + soft noise, front-lit gradient, back-edge shade) instead of a flat fill.
- Front lip, wood planks and plinth are remapped from the original centre slices (real materials), straightened; end bevels, softer outline, floor shadow added.
- Props are kept as original pixels (non-cream pixels inside prop polygons) so no halos; book no longer chopped.
- Back-corner pedestal boxes keep their original pixels and now stand on the new top.
Weak points: top is smoother than the painted original (no cracks/veins); runner band over the top is long and plain; seam of mirrored plank slices visible once on the left (x~955); small wedge left of the left plant (x866-888,y466-476) is a flat floor fill; plank rows slightly repetitive; no collision/occluder update; not in game.
