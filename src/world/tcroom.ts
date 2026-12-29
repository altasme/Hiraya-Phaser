// Tamer Center interior (single-player room, test flag ?tcroom=1). Layout: DES interior_v2.json (blocked rects, door tiles, entrance, points; recovery at reception + fountain, the rest decor),
// art: ART T1 painted room (art/tamer-center-interior-v1 @1901d9a): 2304x1280 = 36x20 tiles of 64 px, plus occluders drawn over the Tamer when its feet are above base. Pure data and rules, unit-tested.
// The room is CLIENT-ONLY: the server keeps the Tamer on the town door tile; nothing in the room changes game state. Collision follows DES' grid (art objects can be +-1 tile off; QA/ART overlay check).
export const TC_SIZE = { w: 36, h: 20 } as const, TC_TILE = 64;
export const TC_ENTRANCE = { x: 17, y: 17 } as const;
/** [x, y, w, h] in tiles; 1 = solid */
export const TC_BLOCKED: ReadonlyArray<readonly [number, number, number, number]> = [[0,0,36,1],[0,0,1,20],[35,0,1,20],[0,0,13,7],[4,5,6,2],[10,0,3,8],[13,0,10,9],[13,9,10,1],[22,0,2,9],[23,0,12,5],[24,5,5,4],[29,5,1,3],[30,5,5,6],[27,10,4,2],[34,10,1,6],[28,13,5,3],[23,14,2,2],[23,16,3,2],[22,16,1,2],[0,17,15,3],[21,17,15,3],[13,16,1,2],[10,15,3,3],[11,14,2,1],[1,6,3,3],[0,7,2,3],[4,8,2,2],[3,9,3,1],[3,9,1,4],[4,10,3,2],[7,10,1,2],[8,6,1,3],[8,10,1,3],[1,11,2,2],[0,13,4,3],[4,14,5,2],[0,16,4,1],[33,16,2,1]];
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
export const TC_OCCLUDERS: readonly TcOccluder[] = [{"id": "plant_left_wall", "x": 0, "y": 448, "w": 128, "h": 192, "base": 640}, {"id": "plant_back_left", "x": 768, "y": 0, "w": 128, "h": 256, "base": 256}, {"id": "plant_back_right", "x": 1408, "y": 64, "w": 192, "h": 192, "base": 256}, {"id": "plant_bottom_left", "x": 640, "y": 960, "w": 192, "h": 192, "base": 1152}, {"id": "plant_bottom_right", "x": 1472, "y": 960, "w": 192, "h": 192, "base": 1152}, {"id": "plant_right_wall", "x": 2176, "y": 768, "w": 128, "h": 256, "base": 1024}, {"id": "lantern_bl_a", "x": 768, "y": 896, "w": 128, "h": 128, "base": 1024}, {"id": "lantern_br_a", "x": 1408, "y": 896, "w": 128, "h": 128, "base": 1024}, {"id": "lantern_bl_b", "x": 832, "y": 1024, "w": 128, "h": 128, "base": 1152}, {"id": "lantern_br_b", "x": 1408, "y": 1024, "w": 128, "h": 128, "base": 1152}, {"id": "door_lintel", "x": 960, "y": 1088, "w": 384, "h": 64, "base": 1152}];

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
