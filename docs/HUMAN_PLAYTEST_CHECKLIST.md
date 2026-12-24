# VS-1 human desktop playtest: checklist and report form
Repository https://github.com/altasme/Hiraya-Phaser · branch `des/integration-on-main` · build the commit the Director names (see `docs/PLAYTEST_SETUP.md`: `npm run build:playtest`, then `npm run playtest`, open http://127.0.0.1:8080/). Owner: DES. Status: **form only, no human has played yet; VS-1 is NOT accepted.** Automated tests (journey, integration, CI) are not a substitute for this.

Tester: ______  Date: ______  Commit: ______  Machine/browser/screen: ______  Time spent: ______
Mark each line PASS / FAIL / UNCLEAR; write what you saw for every FAIL or UNCLEAR (what you pressed, what happened, what you expected). Screenshots help. Do not skip lines: "I could not do this" is a FAIL.

**Two configurations.** (1) *Staging* (`npm run staging`, ENG: production client, guest and demo taming OFF, normal sign-up): this is what external testers get; run the whole list on it. (2) *Local test build* (`npm run playtest`, labelled VS-1 TEST BUILD, demo taming ON): only for DES/ENG. In staging there is NO demo tame: item 11 then reads "the Tame button says payments are not switched on (or starts the sandbox purchase if the Director enabled it); the captured Beast stays captured, not tamed", and items 12-13 about a tamed Beast cannot be fully played; write that down, do not mark it PASS. Starter Beasts are always tamed.

## A. Start and first minutes (no help from the developer)
1. Open the page. It shows the sign-in screen and a corner tag "VS-1 TEST BUILD". [ ]
2. Create an account (email + password), name your Tamer, pick a starter. You understood that the choice is final and the first Beast is free. [ ]
3. You know what to do next without being told (read the line at the top of the world). [ ]
4. Moving: arrow keys/WASD move one tile; walls, water and buildings stop you. Nothing feels laggy. [ ]
5. Names on screen read like a game (no "PH_" anywhere). [ ]

## B. Wild fights and Beasts
6. Walk into the forest: a fight offer appears; you see the enemy species and level; you can confirm your formation and start. [ ]
7. Your three Beasts stand in the wide-V formation, feet on the ground, readable; the card hand at the bottom is readable. [ ]
8. Play a whole fight with cards, Basic attack, Defend. Win. The result screen says what you got. [ ]
9. Lose a fight on purpose (e.g. challenge the Cave Prospector early). The defeat screen is clear; nothing is lost but time. [ ]
10. Capture: weaken a wild Beast, throw an Essence Capsule. Captured Beast appears in Collection as untamed with a price. [ ]
11. Test-build taming (local test build only; in staging see the note above): "Demo tame (test build)" tames it. (The real "Tame" button must say payments are not switched on.) [ ]
12. Collection: open a Beast, see level/HP/cards; equip and unequip a card; add a tamed Beast to the party; Formation: move Beasts between Back/Mid/Front and Reserve; Save. [ ]
13. Your starter Beast cannot be harvested (button disabled, note shown). A bought/captured-and-tamed Beast can, behind a hold-to-confirm screen. [ ]

## C. World and progress
14. Habitat names appear when you enter forest / river / cave. [ ]
15. Trail Scout (west of town): talk, fight, win. Marker "!" disappears after. [ ]
16. River Angler (over the bridge): fight and win. [ ]
17. Eel Pool (east bank): ring marker is clearly visible; Investigate; win the fight. [ ]
18. Gate Warden (north road): fight and win; the line at the top changes to "The gate is open"; the Warden now shows "defeated". [ ]
19. Walk through the cave gate; Cave Prospector; Glimmer Hollow: Investigate; win. End line says you found it. [ ]
20. Tamer Center: walk to the door and press Enter (or Menu): recover fainted Beasts (takes about 2 minutes), use a Healing Potion. [ ]
21. Close the tab, reopen: you are signed in at the same place with the same Beasts. (Progress is lost only when the test server is stopped.) [ ]

## D. Feel (answer in your own words)
- Did you ever not know what to do? Where?
- What was confusing, ugly, too small, too slow?
- Did any fight feel unfair or boring?
- Anything that crashed, froze or looked broken?
- Would you keep playing? Why/why not?

## E. Severity guide for the report
BLOCKER = cannot finish the journey or loses progress; MAJOR = wrong result or confusing enough to stop a new player; MINOR = cosmetic or wording. DES triages every FAIL into `docs/VS1_INVENTORY.md` (Issues) and fixes or hands it to ART or ENG.

## F. What is NOT covered here
Redmi 14C and other phones (ENG device validation: touch controls, readability, performance, heat); real payments, withdrawals and referral (off by flag); public deployment; final Beast art (grey placeholders).
