# World design QA, 2026-12-27 (live build dc6a506)

Method: whole-region capture (`?tile=12/24`, `map.jpg`), blocked tiles overlaid (`collision_overlay.jpg`), reachability computed from `region_ph_01.json`, and a short guest walk near the plaza at 844x390 (`walk_phone.jpg`).
Not covered: a walk of every area, encounters, a real phone. The region data is labelled "ENG PLACEHOLDER LAYOUT"; DES owns the real layout.

## Works
- Tree, flower and Tamer Center art is strong; canopies fade near the Tamer.
- All 2212 walkable tiles are connected (no sealed pockets). Collision follows trees, water and building.
- Nearest forest / river encounter tiles are 29-32 steps from spawn (about 15 s walking).

## Findings
| # | Severity | Finding | Owner |
|---|---|---|---|
| 1 | P1 bug | "can't go that way" message is drawn under the new party portrait, so it cannot be read | ENG |
| 2 | P1 | Encounter areas have no visual cue (no tall grass or marker): players cannot tell where wild Beasts are | DES + ART |
| 3 | P1 | River habitat is three hard rectangles of water with no banks or flow; it does not read as a river | DES + ART |
| 4 | P1 | Large empty flat sand rectangle, bottom right; bare grass strip on the far left | DES |
| 5 | P2 | Town is one building: empty north plaza, no homes, shop or landmarks to navigate by | DES |
| 6 | P2 | Cave is a flat dark floor with evenly sprinkled crystals: the weakest area | DES + ART |
| 7 | P2 | The rock border is one repeating tile covering about half the region, with straight edges | ART |
| 8 | P2 | Paths are jagged and some end in paved patches that lead nowhere | DES |
| 9 | P2 | NPCs look like placeholders beside the painted world, and can sit under the d-pad | ART + ENG |
