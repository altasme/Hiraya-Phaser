# ART credit proposal: missing visual assets (PROPOSAL ONLY: no credits spent, none authorised)

Director correction 3: submit the exact missing-asset inventory, specs, whether an approved asset exists, production method and estimated credit cost first.

Rate basis: the only measured rate on record is **1 credit per generated image** (`documentation/art/environment_proof_scope_v2.md` in the Godot repo, H-ART-0106). Balance on record: 153 (last recorded; reconcile with the director's own account before any spend). Everything below is an **estimate**, not a quote.

| # | Missing asset | Approved asset exists? | Needed for | Specification (PROPOSED) | Production method | Estimated credits (first attempt / expected / max) |
|---|---|---|---|---|---|---|
| 1 | **Cave battle backdrop** | No. Only a forest stand-in (`battle_bg__hab_forest_v0.png`, Tier 0 per D-ART-060) is used for every habitat today. | Wild/NPC battles from the Cave Prospector area, Glimmer Hollow | 1920x1080 PNG, no baked text; horizon/detail in the upper 55%; lower third calm and low-contrast (luma std <= ~33, as the forest Tier 0) because the formation and dock sit there; light from upper left; palette sits with the v2 Beasts (cool crystal accent, warm lantern accent); the V formation safe zones (`src/art/battle_layout.ts`) must stay readable | Generate from the director-approved style (same pipeline as the forest backdrop), 1 image + upscale/sharpen and lower-third calming (procedural, 0 credits), composite check with all 8 Beasts in the V | 1 / 2 / 3 |
| 2 | **River battle backdrop** | No (same stand-in) | River Angler area, Eel Pool | identical to #1 (water-edge composition, calm lower third) | same | 1 / 2 / 3 |
| 3 | **Essence Capsule artwork** | No. A procedural vial drawn in code (`BattleArt`) is used only for the capture animation. The inventory icon/world pickup do not exist. | Capture animation, inventory/HUD icon, shop/Tamer Center | Capsule sprite 256x256 transparent, three states (closed, open/charging, locked/sealed) as 3 frames or 1 sheet; icon 128x128; same lighting as Beasts; no franchise-like sphere/ball design (originality rule: a vial/essence-capsule form) | 1 hero capsule design (generate), derive the states and icon procedurally from it (recolour/glow/crack overlay, 0 credits), animate in Phaser (0 credits) | 2 / 4 / 6 |
| 4 | Habitat-specific props (optional, only if the director wants more than backdrops) | forest set exists | variety | not proposed here | not proposed | not estimated |
| 5 | Tamer customisation art (hair/body/skin layers) | No | character creation | sheet-compatible layers 4x4 walk | separate proposal | not estimated here |
| 6 | Authored Beast animation | No | polish | frames or rig per Beast | separate proposal (large) | not estimated here |

**Total requested for items 1-3: 4 credits first attempt, about 8 expected, 12 maximum.** ART reports each image as it is spent and stops at the maximum without a passed gate.

Acceptance: sizes/formats by script, lower-third detail check, all eight Beasts readable at Front/Mid/Back in the V on the backdrop (contact sheet), capsule states readable at 64 px, director visual approval, ENG/DES import check. Until approved, the forest stand-in stays and every habitat shows it (this is reported as a limitation, not hidden).

**Decision needed:** authorise items 1-3 (up to 12 credits), authorise a subset, or hold.
