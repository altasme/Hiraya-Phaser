import type { BattleEvent, BattleView, CardView, UnitView } from '../../src/art/battle/view';
// Presentation demo ONLY (sample data to drive the scene in a browser until ENG's server adapter exists). It is not game logic and its numbers are not rules.
const u = (id: string, side: 'player' | 'enemy', row: 'front' | 'mid' | 'back', species: string, name: string, element: string, hp: number, hpMax: number, level = 5): UnitView => ({ id, side, row, species, name, level, element, hp, hpMax, statuses: [] });
export const DEMO_VIEW: BattleView = {
  units: [
    u('p1', 'player', 'front', 'beast_ph_01', 'Sprigdeer', 'elem_flora', 40, 44, 5), u('p2', 'player', 'mid', 'beast_ph_03', 'Hoodfang', 'elem_venom', 36, 36, 5), u('p3', 'player', 'back', 'beast_ph_07', 'Glimmerbat', 'elem_arcane', 40, 40, 5),
    u('e1', 'enemy', 'front', 'beast_ph_02', 'Mudhorn', 'elem_terra', 56, 56, 6), u('e2', 'enemy', 'mid', 'beast_ph_06', 'Scalewall', 'elem_mecha', 52, 52, 6), u('e3', 'enemy', 'back', 'beast_ph_04', 'Sailback', 'elem_aqua', 40, 40, 6),
  ],
  hand: [
    { id: 'card_leaf_dart', name: 'Leaf Dart', element: 'elem_flora', category: 'elemental', cost: 1, power: 8, desc: 'Flora attack on the priority target.', playable: true },
    { id: 'card_fang_strike', name: 'Fang Strike', element: 'elem_venom', category: 'elemental', cost: 2, power: 8, desc: 'Venom bite that applies Poison.', playable: true },
    { id: 'card_iron_guard', name: 'Iron Guard', element: 'elem_mecha', category: 'defensive', cost: 2, power: 0, desc: 'Guard all allies.', playable: true },
    { id: 'card_bloom_haze', name: 'Bloom Haze', element: 'elem_flora', category: 'support', cost: 3, power: 0, desc: 'Heal all allies 8%.', playable: false },
    { id: 'card_basic_attack', name: 'Basic Attack', element: 'none', category: 'standard', cost: 0, power: 6, desc: 'A plain strike.', playable: true },
  ] as CardView[],
  ap: 5, apMax: 6, turn: 1, background: 'bg_forest',
};
export const DEMO_EVENTS: BattleEvent[] = [
  { t: 'banner', text: 'Turn 1' },
  { t: 'card', actor: 'p1', card: 'card_leaf_dart', targets: ['e1'], element: 'elem_flora', category: 'elemental' },
  { t: 'damage', target: 'e1', amount: 6, mod: 80 },
  { t: 'card', actor: 'p2', card: 'card_fang_strike', targets: ['e3'], element: 'elem_venom', category: 'elemental' },
  { t: 'damage', target: 'e3', amount: 14, mod: 125 },
  { t: 'status', target: 'e3', status: 'status_poison', applied: true },
  { t: 'card', actor: 'e1', card: 'card_horn_ram', targets: ['p1'], element: 'elem_terra', category: 'elemental' },
  { t: 'damage', target: 'p1', amount: 24, mod: 125, guarded: false },
  { t: 'card', actor: 'p3', card: 'card_rune_boon', targets: ['p1'], element: 'elem_arcane', category: 'support' },
  { t: 'heal', target: 'p1', amount: 8 },
  { t: 'defend', actor: 'p2' },
  { t: 'down', target: 'e3' },
  { t: 'capture', target: 'e2', shakes: 3, success: true },
  { t: 'end', result: 'captured' },
];
