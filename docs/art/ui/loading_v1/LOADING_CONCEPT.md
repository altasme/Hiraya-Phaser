# Loading screen concept + free mockup + painted key-art quote (ART, 2026-12-27). 0 credits spent, nothing generated.
Director brief (via QA): a better loading screen at the start; high-quality art that shows Hiraya Wildlands as a fun, competitive, Pokemon-like, AAA game. Original designs only.

## Concept (layout)
Face-off composition, symmetrical and readable at a glance:
- LEFT: male Tamer facing right with the flora Beast (Sprigdeer) behind him, green rim glow. RIGHT: female Tamer facing left with the venom Beast (Hoodfang) behind her, purple rim glow. Warm amber light burst and a diagonal energy slash between them (the "match about to begin" read).
- TOP CENTRE: the game logo. BOTTOM CENTRE: loading bar (leaf-cut corner shape, green-to-amber fill, label left, percent right) and ONE tip line under it. Rest of the screen is the forest battle background with a dark vignette.
- Phone landscape (844 x 390): logo 250 px wide, Tamers 150 px, Beasts about 220 px, bar 360 px wide, tip one short line (11 px minimum), bottom 40 px reserved for the bar and tip (keep clear of the safe area). Desktop (1920 x 1080): logo 700 px wide, bar 940 px, same layout.
- Behaviour (for ENG, not built): bar fills with real load progress; tip rotates every 4 s; Beasts breathe/bob slightly, light slash pulses; first load shows the full screen, later loads can skip to a shorter version.
- Tip copy samples (new copy, DES to approve): "Wild Beasts hide in the tall grass." / "Reeds by the river hide Beasts too." / "Heal at the Tamer Center before a hard fight." / "Glow moss in the cave marks Beast territory."

## Free mockup (built from existing art only)
`loading_phone.png` (844x390 @2x) and `loading_desktop.png` (1920x1080), made by `loading.py` from: the approved logo cutout, the forest battle background, the approved Beast battler art (Sprigdeer, Hoodfang), the Tamer turnaround concepts (side views keyed from magenta), HUD fonts/colours.
What the free version cannot do: the Tamers are standing turnaround poses (not dynamic), the Beasts are upscaled from about 320-440 px tall art (soft at 1080p), the logo cutout has a ragged dark edge from its source, no new lighting that wraps the characters, no foreground depth. It reads as a clean layout, not as AAA key art. Not Director-reviewed. Not wired in.

## Firm credit quote for painted key art
Cost model: 1 credit per image, tries as shown, hard caps below. Balance unverified (my estimate about 109). References: the Tamer turnarounds and approved Beast art; designs must not drift (gate after the first image of each item).
| Tier | Images | Expected credits | Hard cap |
|---|---|---|---|
| A (recommended): (1) painted background plate, wide forest clearing with light burst and foreground depth, no characters, 1 image; (2) male Tamer dynamic hero pose (throwing a capsule / ready stance), (3) female Tamer dynamic hero pose; I composite them with the existing Beast art, logo, bar | 3 | 6.5 | 10 |
| B (adds on A): (4) Sprigdeer and (5) Hoodfang dynamic hero poses repainted at high resolution so Beasts match the new Tamers | 2 | 4 | 6 |
| Total A + B | 5 | 10.5 | 16 |
| Alternative C (not recommended): one single painted key-art image with all four characters | 1 | 3 | 5 |
Why not C: four characters in one image makes drift from our approved designs likely and cannot be fixed per character; A/B keep each character separate and controllable, and the phone and desktop crops are made by code for free.
Stop rule: after the first image of each item I show it before making more; a miss ends that item at its cap. Approval must be TYPED IN THE ART SESSION (a relay does not unlock spending). Not included: wiring the screen (ENG), tip copy (DES), loading animation, audio.
