# Beast artwork audit (ART, Phaser repo)

Director correction 2: "Audit the Beast models used in Phaser; verify the turtle-like armored Beast (Scalewall); use the latest approved production artwork."

## Finding
The first Phaser build showed the **M1 approved masters** (`public/assets/beasts/`). They are byte-identical to the production Beast files in the Godot repo (`client/assets/beasts/*`, D-ART-019 / D-ART-061). That set is the one the Godot battle used. Its Scalewall is the tortoise-like armoured master (D-ART-019 accepted its tortoise-like read).

The director later selected eight newer designs (D-ART-052/053/054/058; Scalewall = "Candidate A + Face 2 / Siege Engine", conditionally approved D-ART-057). ART produced them as **Batch 1** (`battler_v2 / portrait_v2 / card_v2`, 8 Beasts x 3 files). They exist in the Godot repo only as `client/assets/_candidates/` ("produced, not imported, not reviewed, not device-verified"). No recorded decision promotes Batch 1 over M1. So the "turtle" the director saw was the older M1 master, and the newer design was never wired in.

## Decision (reversible, needs confirmation)
Default Beast set in Phaser is now **Batch 1 (v2)**, because it is the director-selected design direction. `?beasts=m1` loads the M1 masters instead. Same filenames, same species ids, one switch (`src/art/beasts.ts`). **Open question for the director/DES: is Batch 1 approved as the gameplay set?** If not, flip the default; nothing else changes.

Visual comparison (top row M1, bottom row v2): `captures/integration/beast_m1_vs_v2.png`. v2 Scalewall is a steampunk siege-engine mech (not a tortoise); the other seven are refined versions of the M1 designs.

## Identity mapping (verified against DES data `public/data/species`, `display_names.json`)
| Species id | Name (placeholder) | Element | Size | Battler file used (v2) | Size px / alpha box | M1 size px |
|---|---|---|---|---|---|---|
| beast_ph_01 | PH_Sprigdeer | flora | S | `beasts_v2/beast_ph_01/battler.png` | 317x376 / 8..309 x 8..368 | 369x376 |
| beast_ph_02 | PH_Mudhorn | terra | M | `.../beast_ph_02/battler.png` | 539x436 | 582x436 |
| beast_ph_03 | PH_Hoodfang | venom | M | `.../beast_ph_03/battler.png` | 323x436 | 321x436 |
| beast_ph_04 | PH_Sailback | aqua | S | `.../beast_ph_04/battler.png` | 533x376 | 718x376 |
| beast_ph_05 | PH_Sparkeel | volt | M | `.../beast_ph_05/battler.png` | 566x436 | 509x436 |
| beast_ph_06 | PH_Scalewall | mecha | M | `.../beast_ph_06/battler.png` | 602x436 | 668x436 |
| beast_ph_07 | PH_Glimmerbat | arcane | L | `.../beast_ph_07/battler.png` | 672x496 | 693x496 |
| beast_ph_08 | PH_Stinkbloom | flora | L | `.../beast_ph_08/battler.png` | 365x496 | 337x496 |

The renderer keys every sprite by the server's `species` id (`beastKey(species)`), so the image can never disagree with the Beast identity the server sends. Portraits in the DOM panels use `portrait_v2`. Real alpha bounding boxes (`bbox.json`) drive the battle layout, so differing silhouettes cannot clip.

## Not done / caveats
- Batch 1 is not formally promoted; v2 is a default pending confirmation.
- No Beast animation beyond procedural idle/lunge/knockback/faint (authored animation is not produced).
- Card art (`card_v2`) is copied but not yet shown (DES's card dock is text tiles).
