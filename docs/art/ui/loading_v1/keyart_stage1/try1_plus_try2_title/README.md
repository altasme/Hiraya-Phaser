# Try 1 art + try 2 emblem title (free, 0 credits)
Director preferred the previous (try 1) loading screen; QA asked for try 1's art with try 2's emblem title cut out and composited. No generation was run.
- `desktop_1920x1080.png`: try 1 art (`../keyart_try1_raw_no_title.png`) with the title placed top centre-right (x 680-1100 in the 1536 art), clear of Sprigdeer's face and leaf crown, over the mountain peak.
- `phone_844x390_2x.png`: art shown whole down to y=806 (both Tamers' feet visible) at 360 px high, side bars are a blurred copy of the art; title 250 px wide placed right of Sprigdeer's crown; loading bar below.
- `title_cutout_from_try2.png`: 575x208 RGBA cut-out by colour mask (green / dark teal plate, cream letters, convex hull limit).
- `compose.py`: HTML composer (needs the art and cut-out beside it).
WEAK: cut-out is a colour mask, a few pale sky-coloured fringe pixels remain on the leaf tips and bottom corners, resolution is ~575 px wide (title is an upscaled try 2 crop, soft at 1920 wide); title overlaps the mountain peak; phone has side bars instead of full-bleed (full-bleed would cut either the title or the feet); static render, not wired, not in Phaser.
