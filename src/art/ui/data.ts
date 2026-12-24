// Sample data for UI presentation (ART). Real values arrive from the server through ENG's client adapter; strings are the wording already shipped in the Godot client (ENG/DES owned).
export const SAMPLE_BEASTS = [
  { id: 'beast_ph_03', name: 'Hoodfang', level: 5, rarity: 'Common', element: 'Venom', hp: 16, hpMax: 40, state: 'Damaged', stats: 'EXP 66 / 66 · AP max 6 · Attack 8 · Defense 11 · Speed 7', starter: true, cards: 3 },
  { id: 'beast_ph_08', name: 'Stinkbloom', level: 2, rarity: 'Rare', element: 'Flora', hp: 66, hpMax: 66, state: 'Captured - can\'t battle yet', stats: 'EXP 0 / 44 · AP max 6 · Attack 8 · Defense 11 · Speed 7', starter: false, cards: 1 },
  { id: 'beast_ph_01', name: 'Sprigdeer', level: 2, rarity: 'Common', element: 'Flora', hp: 44, hpMax: 44, state: 'Captured - can\'t battle yet', stats: 'EXP 0 / 44 · AP max 6 · Attack 10 · Defense 9 · Speed 10', starter: false, cards: 1 },
];
export const STARTERS = [
  { id: 'beast_ph_01', name: 'Sprigdeer', element: 'Flora', blurb: 'Quick and light on its feet.' },
  { id: 'beast_ph_02', name: 'Mudhorn', element: 'Terra', blurb: 'Sturdy and hard to knock down.' },
  { id: 'beast_ph_03', name: 'Hoodfang', element: 'Venom', blurb: 'Poisons what it bites.' },
];
export const ITEMS = [{ id: 'item_essence_capsule', name: 'Essence Capsule', qty: 3, desc: 'Used to capture a weakened wild Beast.' }, { id: 'item_healing_potion', name: 'Healing Potion', qty: 1, desc: 'Restores a Beast\'s HP.' }, { id: 'item_beast_candy', name: 'Beast Candy', qty: 0, desc: 'Purchases are not available yet.' }];
