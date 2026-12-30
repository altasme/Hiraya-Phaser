# Six eye colours (ENG; Director typed "Yes" via QA)

Options (both bodies, `COUNTS.eyeColor` 4 -> 6): existing accounts keep options 1-4 exactly as before; 5 = amber (#B0681C) and 6 = grey (#6E7A86) are appended (ART round-1 tints).
- Male: 1 brown, 2 blue, 3 green, 4 violet, 5 amber, 6 grey. Female: 1 dark green (its default), 2 blue, 3 brown, 4 violet, 5 amber, 6 grey.
- Female option 3 was a second, lighter green (#328246); QA/Director (brown, amber, green, blue, grey, violet) -> it is now brown (#653214). Existing female accounts with eye colour 3 therefore change from light green to brown (testers only).
- The server stores the choice inside `outfit` (`..c5..`); no server change needed.

Male iris: ART's patched layers (art/tamer-options-v1 @2a4af87, round2/layers_male_iris_fix) are used ONLY for the iris pixels (~30 per frame: rest -> neutral dark, eyes layer -> grey iris). Their patched rest layer also contains a redrawn hair/brow outline (2,200+ other pixels per frame), which is not approved, so it is NOT taken.
`patch_iris.py` ports exactly those pixels to every male file the game loads: walk x2, walk 1x (affected 2x2 blocks), run 1x (columns 0-5, 14, 15 = walk; columns 6-13 located by matching the eye area), and the side-swept hair rest layers (hair2).
Not verified pixel-exact on run frames 6-13 side views (the iris there is 1-2 px); front run frames match the walk iris at a 0-2 px bob shift.
Checks: `e2e/eye_colours_check.mjs` (swatches fit 820x360, 844x390, 932x430, 720x1280, >= 44 px, tap sets the colour), unit tests (option colours for both bodies), contact sheets in this folder.
