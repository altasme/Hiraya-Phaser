# Signature-move card art PILOT: 2 moves (Director typed "approve card art pilot: 2 moves, cap 4 credits"). Spent: 2 credits (2 images, credits_debited 1 each, no retry). 2 of the cap 4 unused.
Moves chosen: Verdant Tempest (Sprigdeer, Flora, all enemies + heal team) and Seismic Ruin (Mudhorn, Terra, all enemies + Guard), the two most different elements/looks of the 8 in BEAST_ATTACK_IDENTITY_v2 (unapproved doc; names, effects and 4 AP / cooldown 2 are PROPOSED values).
Method: the approved beast battler PNG (beasts_approved/beast_ph_01 = Sprigdeer, beast_ph_02 = Mudhorn) as the reference image + a one-paragraph prompt (landscape card illustration, no text/frame/UI, creature kept exactly as designed, the move happening). Provider output 1536x1024, used untouched.
## Files
- `verdant_tempest_1536x1024.png`, `seismic_ruin_1536x1024.png`: the illustrations.
- `card_faces_pilot.png`: static mock of the expanded card face (art window, cost, Special tag, name, type/element/species, description, effect chips, cooldown) in the live cream/Fredoka/Nunito style; `face.html` regenerates it.
## Checked (by eye)
Both creatures match the approved designs (leaf crest and tail, moss-and-rock back with stone horns); no text, numbers, frames or people; the move reads at a glance (leaf storm + motes; rock-splitting shockwave).
## Weak points / NOT done
- Style gap: these are lush, semi-realistic painted scenes, more detailed and more saturated than the flat painted battle backdrop and the cream UI cards; fine as card art, but QA/Director should judge the match. Backgrounds are generic forest/meadow, not our world's biomes.
- Verdant Tempest shows the storm but the HEAL is only a few motes; Seismic Ruin does not show Guard. An overlay icon (scripted) can carry heal/guard.
- Illustration is 3:2; the live dock cards have no art window (only the expanded/long-press view would), so the art appears only if the Director chooses a design that shows it (option B panel or a card-detail screen). Not wired into the game.
- Other 6 moves not made. Full set (6 more): expected 6, cap 12, needs a new approval.

## Update (Director: "Use this card art style" = the pilot style approved, NOT credits)
Seismic Ruin description reworded so it cannot read as the enemy being braced: old "...tears through every enemy and leaves it braced." -> new "Mudhorn drives its horns into the earth. The rupture tears through every enemy while Mudhorn stays braced." (mock only; the real text is DES data, flagged to DES). Remaining 6 moves still wait for a typed credit approval.
