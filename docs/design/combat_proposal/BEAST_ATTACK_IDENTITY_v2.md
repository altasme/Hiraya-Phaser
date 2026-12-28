# Hiraya Wildlands: Beast Attack Identity and Card Progression (v2)

Status: **PROPOSED, not approved. Do not build from this file.**
Revises the Director's DES proposal of 2026-12-28. Checked against the GDD §8, `combat_rules.md`,
`cards.md` and `data/` on `claude/stoic-bohr-s18sby`. **[CHANGE]** marks where v2 departs from the draft.

## 1. Goal
Every Beast species fights differently. Element decides what its attacks do, level decides what it has
unlocked, rarity decides how distinctive it is. Each species has one signature Special Move.

## 2. What exists today
| Topic | Game today | The draft asks | Effect |
|---|---|---|---|
| Free actions | Basic Attack (0 AP) and Defend (0 AP), both in the GDD | Neither | GDD §8.6, CR-06, CR-12 and the battle screen change |
| Cards | 24 (3 per species, levels 1 / 5 / 12), up to 4 equipped | 8 per species, choices at 8 / 15 / 20 / 25 | 64 cards for 8 species |
| Card face | Shows "Power 14" | Never numbers | UI change |
| Categories | standard, elemental, bypass, defensive, support | Physical, Skill, Defence, Special | Every card is re-tagged |
| Damage | `floor(power × ATK / DEF)`, element, variance | Keep | No change |
| Level | Already raises ATK and DEF | Also scales attacks | Risk of counting level twice |
| Rarity | Already raises base stats (+0 / +5 / +10 %) | Also scales attacks | Risk of counting rarity twice |

## 3. Card types
| Type | What it is |
|---|---|
| **Physical** | Claws, bites, rams, tails. Cheap and dependable. |
| **Skill** | Elemental attacks, statuses, **healing and buffs**. |
| **Defence** | Guarding and barriers. |
| **Special** | The species' signature. One per species. |

**[CHANGE]** The draft listed defensive techniques under Skill and under Defence; they are Defence only.
Healing and buffs had no category; they are Skill.

## 4. No free attack, and no dead turns
AP today: 2 at battle start, +2 at the start of each of the Beast's turns (so 4 on turn one), maximum 6.

Removing Basic Attack and Defend causes two problems the draft does not cover:
1. A Beast could have no legal card (cooldown, or too little AP).
2. If a card must be played every turn, AP never builds up and a 5 AP signature move is rarely reachable.

**[CHANGE]**
- Add **Wait** (0 AP): the Beast does nothing and keeps its AP. It deals no damage and gives no protection,
  so it is not a free attack or a free defence.
- Every species' Level 1 Physical costs at most 2 AP and has no cooldown.
- A Beast must always have at least one such attack equipped.

## 5. Progression
Four slots: **Physical · Skill · Flex · Special**.

| Level | Unlock | Tamer decision |
|---:|---|---|
| 1 | Physical A | Equipped automatically |
| 5 | Skill A | Equipped automatically |
| 8 | Physical B **or** Defence A | Choose one (permanent). It goes in Flex |
| 12 | Special Move | Equipped in the Special slot |
| 15 | Skill B | Keep Skill A or swap |
| 20 | Physical C | Keep the current Physical or swap |
| 25 | Defence B | Keep, or replace any card except the Special |

- **[CHANGE]** Every unlocked card stays in the Beast's card library and can be swapped back outside battle.
  Nothing is lost by saying yes or no.
- **[CHANGE]** A pending choice never blocks play. It waits on the Beast's page with a "New card" badge.
- **[CHANGE]** Level 20 is unambiguous if the Beast has two Physical cards: the Tamer picks which to replace.
- Wild Beasts and NPC Tamers use a fixed default loadout for their level, so fights are predictable to test.
- A Beast that joins at a high level gets all the earlier choices at once, with defaults pre-selected.

## 6. Level, element, rarity
- **Level:** unlocks cards. **[CHANGE]** No extra damage curve: ATK growth already makes hits stronger.
- **Element:** the existing 12-element table decides effectiveness; the element also sets each species'
  favourite effects and its visual effects.
- **Rarity:** **[CHANGE]** affects identity (richer effects, extra twist on the Special, grander animation),
  **not** damage multipliers. Rarity is bought with money in this game; extra damage on top of its stat
  bonus would be pay-to-win, especially in PvP.

| Element | Favoured behaviour |
|---|---|
| Pyro | Burn, area damage |
| Aqua | Slow, steady pressure |
| Terra | Guard, hits the whole formation |
| Volt | Stun, speed |
| Aero | Reaches the back row |
| Cryo | Slow, control |
| Umbra | Targets any enemy |
| Lux | Heals and boosts |
| Arcane | Targets any enemy, team buffs |
| Venom | Poison |
| Flora | Healing, roots |
| Mecha | Team defence |

## 7. Signature moves (draft names, to be approved)
| Species | Rarity | Signature | Target | Effect |
|---|---|---|---|---|
| Sprigdeer (Flora) | Common | Verdant Tempest | All enemies | Leaf storm, then a small heal to the team |
| Mudhorn (Terra) | Common | Seismic Ruin | All enemies | Rupture; Mudhorn gains Guard |
| Hoodfang (Venom) | Common | Venomous Eclipse | Any enemy | Heavy strike with Poison |
| Sailback (Aqua) | Common | Breaker Crest | All enemies | Wave that Slows |
| Sparkeel (Volt) | Rare | Stormcoil | Priority | Heavy discharge with Stun |
| Scalewall (Mecha) | Rare | Bastion Protocol | Own team | Guard for all, Empower on Scalewall |
| Stinkbloom (Flora) | Rare | Miasma Bloom | All enemies | Poisonous spores, heals Stinkbloom |
| Glimmerbat (Arcane) | Epic | Starfall Sigil | Any enemy | Heavy strike, then Empower the team |

All use existing statuses and target types, except that Stinkbloom's Miasma Bloom and Sprigdeer's
Verdant Tempest hit enemies **and** help allies in one card. The engine must be checked for that.
Signature moves cost 5 AP, with a cooldown (proposed; values TBD).

## 8. What the card shows
Name, artwork, type, element, AP cost, one or two sentences on what it does, and cooldown.
**Never** damage numbers, ranges, predictions, coefficients or rarity multipliers.

**[CHANGE]** Show effect words ("Hits all enemies", "Poisons") and, when a target is picked,
**Strong** or **Resisted**. Without this, players cannot choose well once numbers are gone.

> **SEISMIC RUIN** · Special · Terra · 5 AP
> Mudhorn drives its horns into the earth. The rupture tears through every enemy and leaves Mudhorn braced.
> *Hits all enemies · Guard*

## 9. Data and engineering
- Extend the existing `data/cards/*.json` and `data/beasts/*.json`; no parallel schema. New fields:
  `type`, `species_id`, unlock choice group, narrative text, artwork id.
- The server owns unlocks, choices, the equipped loadout and all damage. The client receives no power values.
- Existing Beasts need a migration: current cards map into the new slots and no owned Beast loses a card.
- New species must be addable by data alone.

## 10. Delivery order
The level curve needs about 3,300 EXP for level 12, roughly 33 wins against level-5 wild Beasts with one
Beast. Level 25 needs about 30,000. A client demo will not reach these without a test tool.

| Step | Content | New cards to make |
|---|---|---|
| 1 | Hide numbers, new card face, types | 0 |
| 2 | Wait replaces Basic Attack and Defend | 0 |
| 3 | 8 signature moves at level 12, plus a "set Beast level" test tool | 8 |
| 4 | Level 8 choice and card library | up to 16 |
| 5 | Levels 15, 20, 25 | up to 24 |

The new total is 64 cards. The existing 24 fill 24 of them, leaving **40 new cards with artwork**
(fewer if an existing level-12 card grows into that species' signature).

## 11. Decisions needed
1. Remove Basic Attack **and** Defend, with Wait in their place? (Recommended: yes.)
2. Rarity changes identity only, not damage? (Recommended: yes.)
3. Level 8 choice permanent? (Recommended: yes.)
4. Signature at level 12, or level 10 so players see it sooner (about 19 wins instead of 33)?
   (Recommended: 10.)
5. After a hit, keep the floating damage number? (Recommended: yes; only cards stay numberless.)

## 12. Acceptance criteria
- Each species has its own signature move and its own card list.
- Unlocks and choices happen at 1, 5, 8, 12, 15, 20, 25; nothing is replaced without the Tamer's choice.
- Loadouts persist between battles and follow the Beast.
- No card face shows a number other than AP cost and cooldown.
- No Beast can reach a turn with no legal action.
- The damage formula is unchanged.
- Player, wild and NPC Beasts use the same rules.
