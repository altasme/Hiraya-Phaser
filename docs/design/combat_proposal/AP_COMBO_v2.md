# Hiraya Wildlands: AP-driven card combos, v2 (proposed)

Status: PROPOSED. Nothing here is approved or built. Extends D-DES-097.
Based on the Director's "AP-Driven Card Combo System" proposal, checked against the battle engine (backend f957860).

## 1. Changes from v1
1. **Keep AP regeneration at +2.** v1's +1 works against its own goal (section 3).
2. **No action cap is needed.** "Each card once per turn" plus AP cost already limits a turn.
3. **The Wait button becomes "End Turn"** after the first card. No new button.
4. Rules added for Capsule, Switch, Flee, cooldowns, EXP, timers and saved battles.
5. Examples use real cards. "Tail Strike" and "Heavy Charge" do not exist.
6. Corrected baseline: +2 AP is live today, not merely proposed. Start is 2, plus regeneration on the first turn.

## 2. Rules
- On its turn a Beast may play cards one after another.
- A card must be unlocked, equipped, off cooldown, affordable, have a valid target, and not yet used this turn.
- AP is paid per card. Regeneration happens once, at the start of the turn. Unused AP carries over (max 6).
- The turn ends when the player presses End Turn, or by itself when no card is eligible.
- **Wait** (before any card) keeps its current meaning. After a card the same button reads **End Turn**.
- **Capsule, Switch and Flee** are allowed only as the first action and end the turn. This keeps capture as strong as today.
- **Cooldowns:** none of the cards used this turn counts down at that turn's end.
- **Statuses:** tick once per turn, never once per card.
- **Buff then attack** works: an effect applied by one card affects the next card in the same turn.
- **EXP:** participation counts turns acted, not cards played.
- **PvP timer:** 30 s per turn, not per card. On timeout, cards already played stand and the turn ends.
- **Saved battles:** a battle without a "cards used" list loads with an empty one.
- The server validates and resolves each card separately. Damage formula, elements, rarity and unlock levels are unchanged.
- AI uses the same rules.

## 3. Simulation evidence
Engine copy with the rule switched on; AI against AI; all 56 pairings of different species, 6 seeds. L12 1v1:

| Rule | Median rounds | Fights of 40+ rounds | Turns with 2+ cards | Specials per fight |
|---|---:|---:|---:|---:|
| Today (1 card, +2 AP) | 7 | 7% | 0% | 4.5 |
| v1 (combos, +1 AP) | 6 | 1% | 10% | 0.2 |
| v2 (combos, +2 AP) | 6 | 9% | 25% | 1.9 |

- **+1 AP:** income equals one basic attack per turn, so a combo needs turns spent saving. The 4 AP Special needs a Wait from the start, and three turns of saving after each use.
- **A two-card cap, or "Special used alone", changed almost nothing** at +2 AP, so both are left out.
- **Levels 1 to 4 have no combos:** a Beast has one card until level 5.
- **Longer fights at high level:** at L20, fights of 40+ rounds rise from 7% to 14% with +2 AP. Watch heals and guards.
- 3v3 at L12: median rounds 13 today, 15 with v2, 10 with v1.

Limits: the AI picks its best card each time and never saves AP or plans an order. Real players will use more Specials, more so under +1. These figures compare rules; they are not balance sign-off.

## 4. Real card examples
- Sprigdeer L12, 4 AP: Sprout Guard (2), Leaf Dart (1), Soft Bloom (1).
- Mudhorn L12, 4 AP: Ground Stomp (3), Horn Ram (1).
- Any Beast, 5 AP: basic attack (1), then Special (4).

## 5. Screen
- AP bar and cards update after every card. Used, cooling and unaffordable cards look different from each other.
- Cards already chosen for the battle screen apply: short effect line, press and hold for the full description.
- No damage numbers on cards.

## 6. Build order
1. Engine and server behind a test switch; unit tests for cooldown, status, EXP and timeout rules.
2. AI learns to save for a Special and to order buff before attack; rerun the simulation.
3. Client: End Turn and card states.
4. Director playtests on the test link before it becomes default.

## 7. Decisions needed
1. Allow several cards per turn? (recommended: yes, test it)
2. AP per turn: stay at +2 (recommended) or move to +1?
3. Capsule, Switch, Flee only as the first action? (recommended: yes)
