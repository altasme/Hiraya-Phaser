# Beast Batch 1, per-species runtime evidence (ART) on `recovery/vs1-integrated` @aae83be

Director confirmed "Confirmed, Batch 1" (all eight species). Build of this exact tip with the test-tools flag (battle sample route only, same Beast pipeline as production), 1920x1080, software GL: look and placement only, no performance claim. Proof level: implemented + browser-captured; not human-tested or device-tested.

| File | Shows |
|---|---|
| `battle_set1.jpg` | real Battle scene, Sprigdeer, Stinkbloom, Glimmerbat vs Mudhorn, Sailback, Scalewall |
| `battle_set2.jpg` | Hoodfang, Sparkeel, Sprigdeer vs Stinkbloom, Scalewall, Glimmerbat |
| `battle_set3.jpg` | Mudhorn, Sailback, Sparkeel vs Hoodfang, Sprigdeer, Stinkbloom |
| `PER_SPECIES_ASSETS.jpg` | portrait, card and battler file of every species as shipped |
Every species appears in battle in at least one set; wide-V layout code unchanged (byte-identical to 7b18c81 per DES). Collection, card and capture screens with real art: `docs/art/integration_bundle/runtime_beasts/` on `art/vs1-integration-bundle` (Sprigdeer, Mudhorn, Hoodfang shown; the other five appear in battle only so far).
Known issues (unchanged): inconsistent card backgrounds; awkward portrait crops for Sprigdeer, Hoodfang, Sailback, Scalewall; Hoodfang list thumbnail cropped.
