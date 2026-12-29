import Phaser from 'phaser';
import { FONTS } from '../ui/tokens';
import type { ArtLayer, TownOverrides, PropFrame } from './types';
import { TamerAnim, FRAME, type Dir } from './tamer';

const T = 64;
const WATER_FPS = 5;
// Town v2 constants, ported 1:1 from the approved Godot TownArt (frozen baseline).
const K = T / 100.07;                                      // the Tamer Center sprite's native px per tile
const BASE_TOPLEFT = new Phaser.Math.Vector2(38.65 * T, 41.3 * T);
const SORT_Y = 50.0;
const OFFSETS: Record<string, [number, number]> = { flank: [-60, 0], sidefringe: [-60, 0], shadow: [-90, 771], glow: [-90, 846], base: [0, 0], fringe: [0, 816], over: [0, 0], sign: [443, 541] };
const LAMPS: [number, number][] = [[39.0, 52.6], [52.3, 52.7], [18.0, 45.55]];
const LAMP_BASE: [number, number] = [61, 591];
const LAMP_TILES_TALL = 3;
const REGION = { x: 10, y: 25, w: 60, h: 37 };
const NPC_FEET: [number, number] = [48, 122];

/** Town v2 / region_ph_01 renderer (ART), mounted inside DES's WorldScene. It draws what the server says (positions, gate, availability) and decides nothing. */
export class WorldArt {
  private art!: ArtLayer;
  private tamerAnim = new TamerAnim();
  private sprite!: Phaser.GameObjects.Image;
  private water: { img: Phaser.GameObjects.Image; idx: number }[] = [];
  private waterFrame = -1;
  tileScale = 1;
  private gateImgs: { closed: Phaser.GameObjects.Image[]; open: Phaser.GameObjects.Image[] } = { closed: [], open: [] };
  private npcSprites = new Map<string, Phaser.GameObjects.Image>();
  private markers = new Map<string, Phaser.GameObjects.Text>();

  constructor(private sc: Phaser.Scene, opts: { gateOpen: boolean }) {
    this.art = sc.cache.json.get('artlayer') as ArtLayer;
    const ov = sc.cache.json.get('town_overrides') as TownOverrides;
    const [mw, mh] = this.art.size_tiles;
    this.addFrames();
    this.buildGround(mw, mh);
    this.buildTownGround(ov);
    this.buildSorted(ov);
    this.sprite = sc.add.image(0, 0, 'tamer', 0).setOrigin(FRAME.pivotX / FRAME.w, FRAME.pivotY / FRAME.h);
    this.buildAmbient();
    this.buildOverBand();
    sc.cameras.main.setBounds(-T * 4, -T * 4, mw * T + T * 8, mh * T + T * 8);
    { const onR = (): void => this.fit(); sc.scale.on('resize', onR); sc.events.once('shutdown', () => sc.scale.off('resize', onR)); }
    this.fit();
    sc.time.addEvent({ delay: 1000 / WATER_FPS, loop: true, callback: () => this.stepWater() });
    this.setGate(opts.gateOpen);
  }

  private addFrames(): void {
    const terrain = this.sc.textures.get('terrain'), over = this.sc.textures.get('overlays'), props = this.sc.textures.get('props');
    const cell = (i: number, cols: number): [number, number] => [(i % cols) * 68 + 2, Math.floor(i / cols) * 68 + 2];
    for (let i = 0; i < 32; i++) { const [x, y] = cell(i, 8); terrain.add('t' + i, 0, x, y, 64, 64); }
    for (let i = 0; i < 316; i++) { const [x, y] = cell(i, 16); over.add('o' + i, 0, x, y, 64, 64); }
    for (const [id, f] of Object.entries(this.art.props_atlas.frames)) props.add(id, 0, f.x, f.y, f.w, f.h);
  }

  /** Placeholder world ground: tile layer (non-water), animated water images, three overlay tile layers. Depths: 0 ground, 1 water, 2 overlays, 3 painted Town v2 ground. */
  private buildGround(mw: number, mh: number): void {
    const ground = this.art.ground;
    const data: number[][] = [];
    for (let y = 0; y < mh; y++) {
      const row: number[] = [];
      for (let x = 0; x < mw; x++) {
        const idx = ground[y]![x]!;
        if (idx < 4) { row.push(-1); const img = this.sc.add.image(x * T, y * T, 'terrain', 't' + idx).setOrigin(0).setDepth(1); this.water.push({ img, idx }); }
        else row.push(idx);
      }
      data.push(row);
    }
    // The cave floor needs 66 tile rows: the atlas is split over pages of 28 rows (224 tiles) so no texture is taller than 2048 px. Tile index i = row*8+col over the WHOLE atlas, so the map data is unchanged:
    // page n draws the tiles [n*224, (n+1)*224) on its own layer (one tileset per layer, the plain Phaser path).
    for (let n = 0; n === 0 || this.sc.textures.exists('terrain_' + n); n++) {
      const key = n === 0 ? 'terrain' : 'terrain_' + n, lo = n * 224;
      const pageData = data.map(r => r.map(i => (i >= lo && i < lo + 224 ? i - lo : -1)));
      const pm = this.sc.make.tilemap({ data: pageData, tileWidth: T, tileHeight: T });
      pm.createLayer(0, pm.addTilesetImage(key, key, T, T, 2, 4)!, 0, 0)!.setDepth(0);
    }
    for (let n = 0; n < 3; n++) {
      const od: number[][] = [];
      for (let y = 0; y < mh; y++) { const r: number[] = []; for (let x = 0; x < mw; x++) r.push(this.art.overlays[`${x},${y}`]?.[n] ?? -1); od.push(r); }
      const om = this.sc.make.tilemap({ data: od, tileWidth: T, tileHeight: T });
      const ots = om.addTilesetImage('overlays', 'overlays', T, T, 2, 4)!;
      om.createLayer(0, ots, 0, 0)!.setDepth(2);
    }
  }

  private buildTownGround(ov: TownOverrides): void {
    this.sc.add.image(REGION.x * T, REGION.y * T, 'town_ground').setOrigin(0).setDepth(3).setDisplaySize(REGION.w * T, REGION.h * T);
    this.sc.add.image(26 * T, 34 * T, 'edge_west').setOrigin(0).setDepth(3.1).setAlpha(0.85).setTint(0xebffe6);
    this.sc.add.image(48 * T, 34 * T, 'edge_east').setOrigin(0).setDepth(3.1).setAlpha(0.85).setTint(0xebffe6);
    for (const d of ov.decals) {
      const key = 'decal_' + d.file.replace(/.*town_decal__/, '').replace('.png', '');
      if (this.sc.textures.exists(key)) this.sc.add.image(d.x, d.y, key).setDisplaySize(d.w, d.h).setDepth(3.2);
    }
    const lampTex = this.sc.textures.get('lamp').getSourceImage();
    const sc = LAMP_TILES_TALL * T / lampTex.height;
    for (const [lx, ly] of LAMPS) {
      const st = this.sc.textures.get('lamp_shadow').getSourceImage();
      this.sc.add.image(lx * T - 50 * sc, ly * T - 26 * sc, 'lamp_shadow').setOrigin(0).setDisplaySize(st.width * sc, st.height * sc).setDepth(3.3);
    }
    for (const n of ['flank', 'sidefringe', 'shadow']) this.placeTown(n, 3.4);
  }

  private placeTown(layer: string, depth: number, tex = 'town_' + layer): Phaser.GameObjects.Image {
    const [ox, oy] = OFFSETS[layer === 'base_graded' ? 'base' : layer]!;
    const src = this.sc.textures.get(tex).getSourceImage();
    return this.sc.add.image(BASE_TOPLEFT.x + ox * K, BASE_TOPLEFT.y + oy * K, tex).setOrigin(0).setDisplaySize(src.width * K, src.height * K).setDepth(depth);
  }

  private buildSorted(ov: TownOverrides): void {
    const hidden = new Set(ov.hidden_props);
    const frames = this.art.props_atlas.frames as Record<string, PropFrame>;
    this.art.props.forEach((p, i) => {
      if (hidden.has(i)) return;
      const f = frames[p.id]; if (!f) return;
      this.sc.add.image(p.x, p.y, 'props', p.id).setOrigin(f.anchor[0] / f.w, f.anchor[1] / f.h).setDepth(p.layer === 'decal' ? 3.5 : p.y);
    });
    for (const l of this.art.landmarks) {
      if (l.id === 'tamer_center') continue;                       // replaced by the painted Town v2 building
      const img = this.sc.add.image(l.x, l.y, 'lm_' + l.id).setOrigin(0).setDisplaySize(l.w, l.h).setDepth(l.layer === 'decal' ? 3.5 : (l.sort_y ?? l.y + l.h));
      if (l.id === 'cave_gate_closed') this.gateImgs.closed.push(img);
      if (l.id === 'cave_gate_open') this.gateImgs.open.push(img);
    }
    for (const c of this.art.characters) {
      if (c.id === 'player_placeholder') continue;
      const key = 'npc_' + c.id.replace('npc_', '');
      this.sc.add.image((c.tile[0] + 0.5) * T, (c.tile[1] + 0.5) * T, key).setOrigin(NPC_FEET[0] / 96, NPC_FEET[1] / 128).setDepth((c.tile[1] + 0.5) * T);
    }
    // Painted Tamer Center (base, sign, fringe) and lamps, sorted with everything else.
    this.placeTown('base_graded', SORT_Y * T);
    this.placeTown('sign', SORT_Y * T + 0.5);
    this.placeTown('fringe', SORT_Y * T + 1);
    const lt = this.sc.textures.get('lamp').getSourceImage();
    const sc = LAMP_TILES_TALL * T / lt.height;
    for (const [lx, ly] of LAMPS) this.sc.add.image(lx * T, ly * T, 'lamp').setOrigin(LAMP_BASE[0] / lt.width, LAMP_BASE[1] / lt.height).setScale(sc).setDepth(ly * T);
  }

  private buildOverBand(): void {
    this.placeTown('glow', 100000).setBlendMode(Phaser.BlendModes.ADD);
    this.placeTown('over', 100001);
  }

  private buildAmbient(): void {
    for (const z of this.art.ambient_zones) {
      const key = 'vfx_' + z.texture.replace(/.*vfx_/, '').replace('.png', '');
      if (!this.sc.textures.exists(key)) continue;
      const [x, y, w, h] = z.rect_tiles;
      const n = Math.max(4, Math.round(w * h * z.density_per_tile));
      const em = this.sc.add.particles(0, 0, key, {
        emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(x * T, y * T, w * T, h * T), quantity: 1 } as Phaser.Types.GameObjects.Particles.ParticleEmitterRandomZoneConfig,
        lifespan: { min: 2500, max: 5000 }, frequency: 5000 / n, speedX: { min: -8, max: 8 }, speedY: { min: z.id.includes('leaves') ? 6 : -10, max: z.id.includes('leaves') ? 22 : 4 },
        scale: { start: z.id.includes('leaves') ? 0.28 : 0.14, end: 0.02 }, alpha: { start: 0.0, end: 0.0, ease: (t: number) => Math.sin(Math.PI * t) * 0.8 },
        tint: parseInt(z.tint.slice(1), 16), blendMode: z.id.includes('leaves') || z.id.includes('dust') ? 'NORMAL' : 'ADD', rotate: z.id.includes('leaves') ? { min: 0, max: 360 } : 0,
      });
      em.setDepth(99999);
    }
  }

  private fit(): void {
    const { height } = this.sc.scale;
    const qz = Number(new URLSearchParams(location.search).get('tile'));   // QA only: ?tile=12 shows the whole region
    const tile = qz > 0 ? qz : Phaser.Math.Clamp(Math.round(height / 11.25), 40, 160);   // 64 px at 720 p, like the Godot client
    this.tileScale = tile / T;
    this.sc.cameras.main.setZoom(this.tileScale);
  }

  private stepWater(): void {
    const f = Math.floor(this.sc.time.now / 1000 * WATER_FPS) & 3;
    if (f === this.waterFrame) return;
    this.waterFrame = f;
    for (const w of this.water) w.img.setFrame('t' + ((w.idx + f) & 3));
  }

  /** Per-frame: place the Tamer (float tile coordinates, e.g. mid-glide) and animate. `held` = a direction key is down. */
  update(time: number, delta: number, fx: number, fy: number, held: boolean): void {
    this.tamerAnim.update(time, delta, fx, fy, held);
    const px = (fx + 0.5) * T, py = (fy + 0.5) * T;
    this.sprite.setPosition(px, py).setFrame(this.tamerAnim.frame(time)).setDepth(py);
  }
  face(dir: Dir): void { this.tamerAnim.facing = dir; }
  get facing(): Dir { return this.tamerAnim.facing; }

  setGate(open: boolean): void { for (const i of this.gateImgs.closed) i.setVisible(!open); for (const i of this.gateImgs.open) i.setVisible(open); }

  /** Server availability drives a small gold marker above NPCs and discovery points that can be used right now. */
  syncActors(npcs: { id: string; x: number; y: number; available: boolean }[], pois: { id: string; x: number; y: number; available: boolean }[]): void {
    const live = new Set<string>(); const isNpc = new Set(npcs.map((n) => n.id));
    for (const o of [...npcs, ...pois]) {
      live.add(o.id);
      let m = this.markers.get(o.id);
      if (!m) { m = this.sc.add.text(0, 0, '!', { fontFamily: FONTS.display, fontSize: '30px', color: '#ffe27a', fontStyle: 'bold', stroke: '#2a1a06', strokeThickness: 5 }).setOrigin(0.5, 1); this.markers.set(o.id, m); this.sc.tweens.add({ targets: m, y: '-=6', yoyo: true, repeat: -1, duration: 700, ease: 'Sine.easeInOut' }); }
      m.setPosition((o.x + 0.5) * T, isNpc.has(o.id) ? (o.y + 0.5) * T - 134 : (o.y + 0.2) * T).setDepth(99998).setVisible(o.available);
    }
    for (const [id, m] of this.markers) if (!live.has(id)) { m.destroy(); this.markers.delete(id); }
  }
}
