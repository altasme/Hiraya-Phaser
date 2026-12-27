# Cave low mist (ART, free, 0 credits; Director: "Cave: Low mist"; town stays clear)
Static/animated mockup at phone scale (844x390 @2x), Tamer standing in it. NOT the running game, not wired, not Director-reviewed.
Files: `phone_cave_mist_f0.jpg`, `phone_cave_mist_f2.jpg` (two phases), `cave_mist_anim.gif` (4 frames), `phone_cave_nomist.jpg` (same view without mist), `close_cave_mist_knee.jpg` (3x crop of the Tamer's knees), `cave_mist_strip.png` (the seamless texture, 1024x640 RGBA), `mockmist.py` (generator).
How it works (spec for ENG):
- ONE seamless-in-x texture strip (`cave_mist_strip.png`, cool blue-grey 150/172/196, alpha only), scrolled slowly in x (about 6-10 px/s world) with a gentle sine y-wobble; a 4-frame loop is just 4 offsets of the same strip. No per-frame art.
- Drawn only over WALKABLE cave floor tiles (mask softened about 24 px at wall edges), and KNOCKED OUT wherever a rock/crystal/stalagmite/mushroom/wall prop sprite has pixels (alpha dilated ~3 px), so it is never over rocks, crystals, walls or NPC props.
- Knee read: a small soft mist veil sprite (ellipse about 116x60 px, alpha 0.6, pulsing) follows each walking character, drawn OVER the character's lower legs (about knee height), under the props.
- Colour is cool blue-grey with no glow tint beyond a faint blue lift, so it sits with the painted cave palette. No moss in this mockup.
Weak points: wisps are procedural noise (soft, not hand-painted); at phone scale the open-floor mist is subtle on purpose; the straight edge where baked town rows meet cave tiles shows in the lower part of the static render (render artefact of my static renderer, not of the mist); the knee veil is a code effect, not art; frame-to-frame animation judged only from a 4-frame GIF; not tested in Phaser; performance not measured.

## Rev 2 (Director: "Make it thicker")
Continuous base cover (alpha about 0.34 everywhere on walkable floor) plus drifting thicker banks up to about 0.95; mask now excludes baked/non-floor tiles and is softened 30 px, so no rectangles or straight band; knock-out under props unchanged; knee veil unchanged. Texture strip is regenerated (`cave_mist_strip.png`).

## Rev 3 (layer order)
Mist is drawn UNDER the Tamer, mushrooms and all props (order: ground, mist, props, Tamer, knee veil). Only the knee veil overlaps the lower legs and it stops above the knee, so face and torso are full colour. The props knock-out is no longer needed with this order.
