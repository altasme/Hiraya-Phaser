// Tamer Center interior (single-player room, test flag ?tcroom=1). Layout: DES interior_v2.json (blocked rects, door tiles, entrance, points; recovery at reception + fountain, the rest decor),
// art: ART T1 painted room (bg v3 fixed + 33 silhouettes: art/tamer-center-occluders-v2 @bd4eb4a): 2304x1280 = 36x20 tiles of 64 px, plus occluders drawn over the Tamer when its feet are above base. Pure data and rules, unit-tested.
// The room is CLIENT-ONLY: the server keeps the Tamer on the town door tile; nothing in the room changes game state. Collision follows DES' grid (art objects can be +-1 tile off; QA/ART overlay check).
export const TC_SIZE = { w: 36, h: 20 } as const, TC_TILE = 64;
export const TC_ENTRANCE = { x: 17, y: 17 } as const;
/** [x, y, w, h] in tiles; 1 = solid */
export const TC_BLOCKED: ReadonlyArray<readonly [number, number, number, number]> = [[0,0,36,1],[0,0,1,20],[35,0,1,20],[0,0,13,7],[4,5,6,2],[10,0,3,8],[13,0,10,9],[13,9,10,1],[22,0,2,9],[23,0,12,5],[24,5,5,4],[29,5,1,3],[30,5,5,6],[27,11,4,1],[34,10,1,6],[28,15,5,1],[23,15,2,1],[0,17,15,3],[21,17,15,3],[11,15,2,1],[1,6,3,3],[0,7,2,3],[3,9,3,1],[3,9,1,4],[4,10,3,2],[7,10,1,2],[8,6,1,3],[8,12,1,1],[1,12,2,1],[1,15,3,1],[4,15,5,1],[0,13,1,3],[0,16,4,1],[33,16,2,1]];
export const TC_DOORS: ReadonlyArray<readonly [number, number]> = [[15,18],[16,18],[17,18],[18,18],[19,18],[20,18]];
export interface TcPoint { id: string; x: number; y: number; kind: 'recover' | 'decor' | 'computer'; text: string }
export const TC_POINTS: readonly TcPoint[] = [
 {
  "id": "reception",
  "x": 18,
  "y": 9,
  "kind": "recover",
  "text": "Reception: rest here and your Beasts recover."
 },
 {
  "id": "healing_fountain",
  "x": 26,
  "y": 8,
  "kind": "recover",
  "text": "The fountain glows softly. Your Beasts will recover here."
 },
 {
  "id": "shop",
  "x": 32,
  "y": 10,
  "kind": "decor",
  "text": "The shop counter is closed for now. PH_ Come back later."
 },
 {
  "id": "terminal",
  "x": 8,
  "y": 8,
  "kind": "computer",
  "text": "The kiosk wakes. Your Beastiary is on its screen."
 },
 {
  "id": "crystal_case",
  "x": 6,
  "y": 15,
  "kind": "decor",
  "text": "Four crystals glow in the display case. PH_ Each one hums a different note."
 },
 {
  "id": "notice_board",
  "x": 30,
  "y": 15,
  "kind": "decor",
  "text": "The notice board shows a map of the Hiraya Wildlands. PH_"
 },
 {
  "id": "lounge",
  "x": 5,
  "y": 11,
  "kind": "decor",
  "text": "Soft seats and a low table. PH_ A good place to wait out a long journey."
 },
 {
  "id": "stairs",
  "x": 29,
  "y": 7,
  "kind": "decor",
  "text": "The stairs are closed. PH_"
 }
];
export interface TcOccluder { id: string; x: number; y: number; w: number; h: number; base: number }
export const TC_OCCLUDERS: readonly TcOccluder[] = [{"id":"banner_stand","x":1709,"y":351,"w":75,"h":189,"base":540},{"id":"bench_planter","x":1720,"y":649,"w":257,"h":126,"base":775},{"id":"bookshelf_ll","x":45,"y":846,"w":162,"h":151,"base":997},{"id":"bookshelf_ul","x":102,"y":399,"w":146,"h":182,"base":578},{"id":"crystal_case","x":277,"y":884,"w":266,"h":151,"base":1035},{"id":"fountain","x":1557,"y":353,"w":187,"h":189,"base":542},{"id":"kiosk","x":504,"y":397,"w":95,"h":137,"base":534},{"id":"lantern_bl_a","x":726,"y":890,"w":97,"h":154,"base":1050},{"id":"lantern_bl_b","x":839,"y":1040,"w":75,"h":122,"base":1160},{"id":"lantern_br_a","x":1489,"y":887,"w":92,"h":163,"base":1050},{"id":"lantern_br_b","x":1395,"y":1041,"w":77,"h":121,"base":1160},{"id":"lantern_pedestal_r","x":2181,"y":663,"w":69,"h":129,"base":792},{"id":"lounge_table","x":276,"y":629,"w":140,"h":132,"base":760},{"id":"notice_board","x":1784,"y":803,"w":336,"h":228,"base":1031},{"id":"plant_back_left","x":790,"y":8,"w":115,"h":276,"base":282},{"id":"plant_back_right","x":1417,"y":101,"w":97,"h":181,"base":280},{"id":"plant_counter_left","x":820,"y":432,"w":62,"h":118,"base":550},{"id":"plant_counter_right","x":1432,"y":432,"w":62,"h":118,"base":550},{"id":"plant_left_wall","x":23,"y":454,"w":97,"h":168,"base":622},{"id":"plant_right_upper","x":2091,"y":168,"w":120,"h":153,"base":321},{"id":"plant_right_wall","x":2192,"y":791,"w":82,"h":209,"base":1000},{"id":"plant_stairs","x":1714,"y":180,"w":82,"h":120,"base":300},{"id":"planter_bl","x":657,"y":966,"w":179,"h":192,"base":1156},{"id":"planter_br","x":1474,"y":965,"w":180,"h":195,"base":1158},{"id":"planter_lounge_left","x":78,"y":721,"w":96,"h":121,"base":842},{"id":"planter_lounge_right","x":503,"y":660,"w":93,"h":139,"base":799},{"id":"planter_lounge_top","x":244,"y":516,"w":100,"h":106,"base":622},{"id":"sofa_back","x":192,"y":621,"w":288,"h":39,"base":658},{"id":"sofa_left","x":183,"y":621,"w":67,"h":178,"base":799},{"id":"sofa_right","x":426,"y":628,"w":54,"h":170,"base":798},{"id":"stairs_rail_right","x":1929,"y":264,"w":121,"h":223,"base":487},{"id":"stall","x":1939,"y":333,"w":325,"h":391,"base":724},{"id":"stall_lantern_hang","x":1971,"y":448,"w":35,"h":61,"base":509}];

const blocked = new Set<number>(); const key = (x: number, y: number): number => y * 100 + x;
for (const [x, y, w, h] of TC_BLOCKED) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) blocked.add(key(i, j));
const doors = new Set<number>(TC_DOORS.map(([x, y]) => key(x, y)));
/** A tile the Tamer may stand on: inside the room, not solid. The door tiles are walkable (they are the way out). */
export const tcWalkable = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < TC_SIZE.w && y < TC_SIZE.h && (!blocked.has(key(x, y)) || doors.has(key(x, y)));
export const tcIsDoor = (x: number, y: number): boolean => doors.has(key(x, y));
/** Leaving: pressing down on the threshold tile (the last floor tile before the lintel and doors) takes the Tamer out, so the sprite is never drawn over the door frame. */
export const tcLeavesDown = (x: number, y: number): boolean => y === 17 && x >= 15 && x <= 20;
/** The interaction point within reach (Chebyshev 1 of its standing tile), nearest first. */
export function tcPointNear(x: number, y: number, reach = 1): TcPoint | null {
  let best: TcPoint | null = null, bd = 1e9;
  for (const p of TC_POINTS) { const d = Math.max(Math.abs(p.x - x), Math.abs(p.y - y)); if (d <= reach && d < bd) { best = p; bd = d; } }
  return best;
}
