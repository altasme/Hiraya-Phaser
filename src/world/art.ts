// Draws the placeholder world (ART's art layer v2: ground, overlays, props, landmarks, NPCs) plus ART's painted Town v2 building, sign, lamps, glow and overhead band, as
// ENG's WorldArt + TownArt do in the Godot client. Presentation only: it reads no rules and is told every position by the server. Art files come from the pinned backend checkout.
// NOT PORTED (ART visual acceptance item, documented in docs/KNOWN_LIMITATIONS.md): the painted ground shader (road auto-tiling, paver/grass blend) and the edge scatter overlays; the placeholder ground is drawn instead.
import Phaser from "phaser";

export const T = 64;
export const WORLD_FILES: { key: string; url: string }[] = [
  { key: "terrain", url: "assets/world/placeholder/world_ph__terrain_atlas.png" }, { key: "overlay", url: "assets/world/placeholder/world_ph__overlay_atlas.png" }, { key: "props", url: "assets/world/placeholder/world_ph__props_atlas.png" },
  ...["scout", "angler", "prospector", "warden", "player"].map((n) => ({ key: `npc_${n}`, url: `assets/world/placeholder/world_ph__npc_${n}.png` })),
  ...["cave_gate_closed", "cave_gate_open", "footbridge", "eel_pool", "glimmer_hollow"].map((n) => ({ key: `lm_${n}`, url: `assets/world/placeholder/world_ph__${n}.png` })),
  ...["base_graded", "sign", "fringe", "flank", "sidefringe", "shadow", "glow", "over"].map((n) => ({ key: `tc_${n}`, url: `assets/world/town/town_tamer_center__${n}.png` })),
  { key: "lamp", url: "assets/world/town/town_lamp__on.png" }, { key: "lamp_shadow", url: "assets/world/town/town_lamp__shadow.png" },
];
const NPC_KEY: Record<string, string> = { npc_ph_01: "npc_scout", npc_ph_02: "npc_angler", npc_ph_03: "npc_prospector", npc_ph_04: "npc_warden" };

// ART's Town v2 placement (town_art.gd constants; tiles and sprite pixels)
const BASE_TOPLEFT = { x: 38.65, y: 41.3 }, SORT_Y = 50, SPRITE_PX_PER_TILE = 100.07, K = T / SPRITE_PX_PER_TILE;
const LAMPS = [{ x: 39, y: 52.6 }, { x: 52.3, y: 52.7 }, { x: 18, y: 45.55 }], LAMP_TILES_TALL = 3, LAMP_BASE_PX = { x: 61, y: 591 }, LAMP_SHADOW_OFFSET = { x: -50, y: -26 };
const OFF = { flank: [-60, 0], sidefringe: [-60, 0], shadow: [-90, 771], glow: [-90, 846], base: [0, 0], fringe: [0, 816], over: [0, 0] } as const;
const SIGN_OFFSET = [443, 541], PAVED = ".=eSsBWp", APRON = { x: 37, y: 48, w: 17, h: 8 }, REGION = { x: 10, y: 25, w: 60, h: 37 };
const CLEAR_MIN_H = 160, NPC_TILES = [[28, 51], [68, 55], [52, 30], [47, 26]], CLEAR_TILES = [[45, 24, 6, 4], [41, 48, 8, 5]];

export const TAMER_ROWS = { down: 0, up: 1, left: 2, right: 3 } as const;
export type Facing = keyof typeof TAMER_ROWS;
export const STEP_MS = 260, IDLE_FRAMES = 6, WALK_FRAMES = 8, STOP_COLUMN = 14, START_COLUMN = 15;
const GROUND_PX_PER_CYCLE = { down: 40, up: 40, left: 64, right: 64 } as const;   // distance-locked walk cycle (ART tamer_walk_v5_data.json via world_art.gd)

export interface WorldView {
  mapW: number; mapH: number; tamer: Tamer; update(timeMs: number): void; setNpcs(npcs: { id: string; x: number; y: number; facing: string; available: boolean }[]): void; setGateOpen(open: boolean): void;
  destroy(): void;
}
export interface Tamer { sprite: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Ellipse; place(x: number, y: number): void; stepTo(x: number, y: number, facing: Facing, now: number): void; setHeld(dir: Facing | "", now: number): void; frame(now: number): void; tile: { x: number; y: number }; px(): { x: number; y: number }; moving(): boolean }

export function buildWorld(scene: Phaser.Scene): WorldView {
  const art = scene.cache.json.get("art_layer") as any, townRows = (scene.cache.json.get("town_map") as { rows: string[] }).rows;
  const W = art.size_tiles[0] as number, H = art.size_tiles[1] as number;
  // ---- ground and overlays as tilemap layers (culled by the camera) ----
  const map = scene.make.tilemap({ data: art.ground as number[][], tileWidth: T, tileHeight: T });
  const gts = map.addTilesetImage("terrain", "terrain", T, T, 2, 4)!;
  const ground = map.createLayer(0, gts, 0, 0)!.setDepth(0);
  const ovData: number[][][] = [0, 1, 2].map(() => Array.from({ length: H }, () => new Array<number>(W).fill(-1)));
  for (const [k, list] of Object.entries<number[]>(art.overlays)) { const [x, y] = k.split(",").map(Number) as [number, number]; list.slice(0, 3).forEach((idx, i) => { ovData[i]![y]![x] = idx; }); }
  ovData.forEach((d, i) => { const m = scene.make.tilemap({ data: d, tileWidth: T, tileHeight: T }); const ts = m.addTilesetImage("overlay", "overlay", T, T, 2, 4)!; m.createLayer(0, ts, 0, 0)!.setDepth(1 + i * 0.1); });
  const waterCells: { x: number; y: number; base: number }[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = (art.ground as number[][])[y]![x]!; if (v < 4) waterCells.push({ x, y, base: v }); }

  // ---- props (y-sorted) ----
  const frames = art.props_atlas.frames as Record<string, { x: number; y: number; w: number; h: number; anchor: [number, number] }>;
  const tex = scene.textures.get("props");
  for (const [name, f] of Object.entries(frames)) if (!tex.has(name)) tex.add(name, 0, f.x, f.y, f.w, f.h);
  const letter = (x: number, y: number) => (y < 0 || y >= townRows.length || x < 0 || x >= townRows[y]!.length ? "#" : townRows[y]![x]!);
  const paved = (x: number, y: number) => letter(x, y) !== "C" && (PAVED.includes(letter(x, y)) || (x >= APRON.x && x < APRON.x + APRON.w && y >= APRON.y && y < APRON.y + APRON.h));
  const inRegion = (x: number, y: number) => x >= REGION.x && x < REGION.x + REGION.w && y >= REGION.y && y < REGION.y + REGION.h;
  const clear: Phaser.Geom.Rectangle[] = [];
  for (let y = REGION.y; y < REGION.y + REGION.h; y++) for (let x = REGION.x; x < REGION.x + REGION.w; x++) if (letter(x, y) === "=" || letter(x, y) === "e") clear.push(new Phaser.Geom.Rectangle(x * T + 10, y * T + 10, T - 20, T - 20));
  for (const [nx, ny] of NPC_TILES) clear.push(new Phaser.Geom.Rectangle((nx! - 0.9) * T, (ny! - 1.6) * T, 2.8 * T, 2.4 * T));
  for (const [cx, cy, cw, ch] of CLEAR_TILES) clear.push(new Phaser.Geom.Rectangle(cx! * T, cy! * T, cw! * T, ch! * T));
  const propVisible = (p: { id: string; x: number; y: number }): boolean => {   // town_art.gd prop_visible
    const tx = Math.floor(p.x / T), ty = Math.floor(p.y / T);
    if (!inRegion(tx, ty)) return true;
    if (letter(tx, ty) === "C" || paved(tx, ty) || paved(Math.floor((p.x - 26) / T), ty) || paved(Math.floor((p.x + 26) / T), ty)) return false;
    const f = frames[p.id]; if (f && f.h >= CLEAR_MIN_H) { const crown = new Phaser.Geom.Rectangle(p.x - 0.5 * f.w, p.y - 0.93 * f.h, f.w, 0.55 * f.h); for (const r of clear) if (Phaser.Geom.Intersects.RectangleToRectangle(crown, r) && p.y > r.y + 8) return false; }
    return true;
  };
  const owned: Phaser.GameObjects.GameObject[] = [];
  for (const p of art.props as { id: string; x: number; y: number; layer: string }[]) {
    const f = frames[p.id]; if (!f || !propVisible(p)) continue;
    const s = scene.add.image(p.x, p.y, "props", p.id).setOrigin(f.anchor[0] / f.w, f.anchor[1] / f.h).setDepth(p.layer === "decal" ? 2 : p.y); owned.push(s);
  }
  // ---- landmarks (the placeholder Tamer Center is replaced by ART's painted one) ----
  const gateClosed = scene.add.image(0, 0, "lm_cave_gate_closed"), gateOpen = scene.add.image(0, 0, "lm_cave_gate_open").setVisible(false);
  for (const lm of art.landmarks as any[]) {
    if (lm.id === "tamer_center") continue;
    const target = lm.id === "cave_gate_closed" ? gateClosed : lm.id === "cave_gate_open" ? gateOpen : scene.add.image(0, 0, `lm_${lm.id}`);
    target.setOrigin(0, 0).setPosition(lm.x, lm.y).setDepth(lm.sort_y ?? 2); if (lm.sort_y == null) owned.push(target);
  }
  // ---- ART Town v2 building, sign, lamps ----
  const topLeft = (o: readonly number[]) => ({ x: BASE_TOPLEFT.x * T + o[0]! * K, y: BASE_TOPLEFT.y * T + o[1]! * K });
  const piece = (key: string, o: readonly number[], depth: number, blend?: number) => { const p = topLeft(o); const im = scene.add.image(p.x, p.y, key).setOrigin(0, 0).setScale(K).setDepth(depth); if (blend !== undefined) im.setBlendMode(blend); return im; };
  piece("tc_flank", OFF.flank, 1.5); piece("tc_sidefringe", OFF.sidefringe, 1.5); piece("tc_shadow", OFF.shadow, 1.6);
  piece("tc_base_graded", OFF.base, SORT_Y * T); { const p = topLeft(SIGN_OFFSET); scene.add.image(p.x, p.y, "tc_sign").setOrigin(0, 0).setScale(K).setDepth(SORT_Y * T + 0.5); }
  piece("tc_fringe", OFF.fringe, SORT_Y * T + 1);
  const glow = piece("tc_glow", OFF.glow, 9000, Phaser.BlendModes.ADD).setAlpha(0.8); piece("tc_over", OFF.over, 9001);
  const lampImg = scene.textures.get("lamp").getSourceImage(); const lsc = (LAMP_TILES_TALL * T) / lampImg.height;
  for (const l of LAMPS) {
    scene.add.image(l.x * T + LAMP_SHADOW_OFFSET.x * lsc, l.y * T + LAMP_SHADOW_OFFSET.y * lsc, "lamp_shadow").setOrigin(0, 0).setScale(lsc).setDepth(1.7);
    scene.add.image(l.x * T - LAMP_BASE_PX.x * lsc, l.y * T - LAMP_BASE_PX.y * lsc, "lamp").setOrigin(0, 0).setScale(lsc).setDepth(l.y * T);
  }
  // ---- NPCs (positions and facing come from the server) ----
  const npcSprites = new Map<string, Phaser.GameObjects.Image>();
  for (const c of art.characters as { id: string; tile: [number, number] }[]) {
    const id = Object.entries(NPC_KEY).find(([, v]) => v === c.id)?.[0]; if (!id) continue;
    const im = scene.add.image(c.tile[0] * T + T / 2, c.tile[1] * T + T / 2 + 10, c.id).setOrigin(48 / 96, 122 / 128).setDepth(c.tile[1] * T + T / 2); npcSprites.set(id, im);
  }
  // ---- the Tamer ----
  const tamer = makeTamer(scene);
  // forest ambience is visual only (ART ambient_zones): a handful of drifting specks over the forest rectangle
  let lastWater = -1;
  return {
    mapW: W * T, mapH: H * T, tamer,
    update(now) {
      const f = Math.floor((now / 1000) * 5) & 3;
      if (f !== lastWater) { lastWater = f; for (const c of waterCells) ground.putTileAt((c.base + f) & 3, c.x, c.y); }
      glow.setAlpha(0.72 + 0.08 * Math.sin(now / 900)); tamer.frame(now);
    },
    setNpcs(list) { for (const n of list) { const s = npcSprites.get(n.id); if (s) { s.setPosition(n.x * T + T / 2, n.y * T + T / 2 + 10).setDepth(n.y * T + T / 2); s.setAlpha(n.available ? 1 : 0.7); } } },
    setGateOpen(open) { gateClosed.setVisible(!open); gateOpen.setVisible(open); },
    destroy() { owned.forEach((o) => o.destroy()); },
  };
}

function makeTamer(scene: Phaser.Scene): Tamer {
  const sprite = scene.add.sprite(0, 0, "tamer", 0).setOrigin(48 / 96, 128 / 144);
  const shadow = scene.add.ellipse(0, 0, 44, 14, 0x000000, 0.25).setDepth(0.9);
  let facing: Facing = "down", held: Facing | "" = "", from = { x: 0, y: 0 }, to = { x: 0, y: 0 }, t0 = -1e9, phase = 0, slideEnd = -1e9, stopped = -1e9, began = -1e9, lastPx = { x: 0, y: 0 }, moving = false;
  const tile = { x: 0, y: 0 };
  const px = () => { const t = Math.min(1, Math.max(0, (performance.now() - t0) / STEP_MS)); return { x: (from.x + (to.x - from.x) * t) * T + T / 2, y: (from.y + (to.y - from.y) * t) * T + T / 2 + 10 }; };
  const place = (x: number, y: number) => { tile.x = x; tile.y = y; from = { x, y }; to = { x, y }; t0 = -1e9; moving = false; draw(performance.now()); };
  function draw(now: number): void {
    const p = px(); const t = (now - t0) / STEP_MS; moving = t < 1;
    if (moving) { phase += Math.hypot(p.x - lastPx.x, p.y - lastPx.y) / GROUND_PX_PER_CYCLE[facing]; slideEnd = now; }
    lastPx = p;
    const walking = moving || (held !== "" && now - slideEnd <= 180);
    let col: number;
    if (walking) col = now - began < 60 && !moving ? START_COLUMN : IDLE_FRAMES + (Math.floor(phase * WALK_FRAMES + 1e-4) % WALK_FRAMES);
    else if (now - stopped < 50) col = IDLE_FRAMES + ((phase % 1) < 0.25 || (phase % 1) >= 0.75 ? 0 : 4);
    else if (now - stopped < 130) col = STOP_COLUMN;
    else { col = Math.floor((now / 1000) * 6) % IDLE_FRAMES; phase = 0; }
    sprite.setFrame(TAMER_ROWS[facing] * 16 + col); sprite.setPosition(Math.round(p.x), Math.round(p.y)).setDepth(p.y); shadow.setPosition(Math.round(p.x), Math.round(p.y) - 4);
  }
  return {
    sprite, shadow, tile, place, moving: () => moving, px, frame: draw,
    stepTo(x, y, f, now) { const cur = px(); from = { x: (cur.x - T / 2) / T, y: (cur.y - 10 - T / 2) / T }; to = { x, y }; tile.x = x; tile.y = y; facing = f; t0 = now; if (!moving) began = now; stopped = now + STEP_MS; draw(now); },
    setHeld(d, now) { if (d !== "" && d !== held) { facing = d; if (!moving) began = now; } if (d === "" && held !== "") stopped = now; held = d; draw(now); },
  };
}
