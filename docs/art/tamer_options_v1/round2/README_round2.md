# Tamer options round 2 (free, 0 credits). Built from already painted pixels, no script-drawn shapes.
- Hair: "painted swept-back" = the Warden's painted hair (docs/art/npc_world_v1/painted_others) moved onto the live neckless male head and recoloured with a luminance ramp (dark brown, black, auburn, blond). Front/side/back.
- Moustache: Prospector's painted moustache (front + side), recoloured, scaled 0.78/0.85.
- Stubble: Angler's painted stubble, FRONT ONLY (his side-view stubble extracted messy, dropped).
- Male iris: the orange iris was baked in the rest layer. layers_male_iris_fix/ holds a patched rest + eyes layer (iris now neutral dark in rest, grey in the tintable eye layer), so 6 colours read. Female eye colours untouched.
- Not done this round: clothes (sleeves/trousers/boots), female hair, goatee/beard, short-crop neck fix (crop dropped), walk/run frames. Only idle frames.
Weak points: front hairline is a straight horizontal edge; eyebrows are the original brow pixels pasted back (dark brown on black/blond hair); side: ear slightly clipped, small gap behind neck, tiny hair-top outline mismatch; hair is a recolour not a tintable grey layer yet; the Warden hair was generated art, not drawn on the Tamer head; moustache/stubble are recoloured and slightly hand-placed; not tested in game.

## Update (QA 325d3ec)
Orange speck in the lower iris removed (a bright orange pixel with R above my first threshold was left in the rest layer; mask re-run from the original layers, and a non-iris brown lash pixel that had turned into a green speck on the side view is restored). Hair, moustache and stubble in this folder are superseded: QA failed them, no further free attempts.
