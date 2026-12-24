import Phaser from 'phaser';
import type { ArtLayer, MapFile, TownOverrides, PropFrame } from '../world/types';
import { Tamer, FRAME, type Dir } from '../world/tamer';

const T = 64;
const WATER_FPS = 5;
const BLOCKED = '#T~CG';                                  // DES collision letters (art layer collision_note)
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

export class WorldScene extends Phaser.Scene {
  private art!: ArtLayer;
  private rows: string[] = [];
  private tamer!: Tamer;
  private sprite!: Phaser.GameObjects.Image;
  private water: { img: Phaser.GameObjects.Image; idx: number }[] = [];
  private waterFrame = -1;
  private hud?: Phaser.GameObjects.Container;
  private tileScale = 1;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private touchDir: Dir | '' = '';

  constructor() { super('World'); }

  create(): void {
    this.art = this.cache.json.get('artlayer') as ArtLayer;
    this.rows = (this.cache.json.get('townmap') as MapFile).rows;
    const ov = this.cache.json.get('town_overrides') as TownOverrides;
    const [mw, mh] = this.art.size_tiles;
    const q = new URLSearchParams(location.search);
    const at = (q.get('at') ?? '45,53').split(',').map(Number);
    const gateOpen = q.get('gate') === 'open';
    const hideHud = q.get('hud') === '0';

    this.addFrames();
    this.buildGround(mw, mh);
    this.buildTownGround(ov);
    this.buildSorted(ov, gateOpen);

    this.tamer = new Tamer(at[0], at[1], (x, y) => this.walkable(x, y));
    this.sprite = this.add.image(0, 0, 'tamer', 0).setOrigin(FRAME.pivotX / FRAME.w, FRAME.pivotY / FRAME.h);

    this.buildAmbient();
    this.buildOverBand();
    this.cameras.main.setBounds(-T * 4, -T * 4, mw * T + T * 8, mh * T + T * 8);
    if (!hideHud) this.buildHud();
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as Record<string, Phaser.Input.Keyboard.Key>;
    this.scale.on('resize', () => this.fit());
    this.fit();
    this.time.addEvent({ delay: 1000 / WATER_FPS, loop: true, callback: () => this.stepWater() });
    // Test/QA hook (browser capture and automation): not used by the game.
    (window as unknown as { __hiraya: unknown }).__hiraya = {
      tamer: () => ({ x: this.tamer.cx, y: this.tamer.cy, facing: this.tamer.facing }),
      teleport: (x: number, y: number) => this.tamer.teleport(x, y),
      hold: (d: Dir | '') => { this.touchDir = d; },
      tile: () => this.tileScale * T,
    };
  }

  private letter(x: number, y: number): string { return this.rows[y]?.[x] ?? '#'; }
  private walkable(x: number, y: number): boolean { return !BLOCKED.includes(this.letter(x, y)); }

  private addFrames(): void {
    const terrain = this.textures.get('terrain'), over = this.textures.get('overlays'), props = this.textures.get('props');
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
        const idx = ground[y][x];
        if (idx < 4) { row.push(-1); const img = this.add.image(x * T, y * T, 'terrain', 't' + idx).setOrigin(0).setDepth(1); this.water.push({ img, idx }); }
        else row.push(idx);
      }
      data.push(row);
    }
    const map = this.make.tilemap({ data, tileWidth: T, tileHeight: T });
    const ts = map.addTilesetImage('terrain', 'terrain', T, T, 2, 4)!;
    map.createLayer(0, ts, 0, 0)!.setDepth(0);
    for (let n = 0; n < 3; n++) {
      const od: number[][] = [];
      for (let y = 0; y < mh; y++) { const r: number[] = []; for (let x = 0; x < mw; x++) r.push(this.art.overlays[`${x},${y}`]?.[n] ?? -1); od.push(r); }
      const om = this.make.tilemap({ data: od, tileWidth: T, tileHeight: T });
      const ots = om.addTilesetImage('overlays', 'overlays', T, T, 2, 4)!;
      om.createLayer(0, ots, 0, 0)!.setDepth(2);
    }
  }

  private buildTownGround(ov: TownOverrides): void {
    this.add.image(REGION.x * T, REGION.y * T, 'town_ground').setOrigin(0).setDepth(3).setDisplaySize(REGION.w * T, REGION.h * T);
    this.add.image(26 * T, 34 * T, 'edge_west').setOrigin(0).setDepth(3.1).setAlpha(0.85).setTint(0xebffe6);
    this.add.image(48 * T, 34 * T, 'edge_east').setOrigin(0).setDepth(3.1).setAlpha(0.85).setTint(0xebffe6);
    for (const d of ov.decals) {
      const key = 'decal_' + d.file.replace(/.*town_decal__/, '').replace('.png', '');
      if (this.textures.exists(key)) this.add.image(d.x, d.y, key).setDisplaySize(d.w, d.h).setDepth(3.2);
    }
    const lampTex = this.textures.get('lamp').getSourceImage();
    const sc = LAMP_TILES_TALL * T / lampTex.height;
    for (const [lx, ly] of LAMPS) {
      const st = this.textures.get('lamp_shadow').getSourceImage();
      this.add.image(lx * T - 50 * sc, ly * T - 26 * sc, 'lamp_shadow').setOrigin(0).setDisplaySize(st.width * sc, st.height * sc).setDepth(3.3);
    }
    for (const n of ['flank', 'sidefringe', 'shadow']) this.placeTown(n, 3.4);
  }

  private placeTown(layer: string, depth: number, tex = 'town_' + layer): Phaser.GameObjects.Image {
    const [ox, oy] = OFFSETS[layer === 'base_graded' ? 'base' : layer];
    const src = this.textures.get(tex).getSourceImage();
    return this.add.image(BASE_TOPLEFT.x + ox * K, BASE_TOPLEFT.y + oy * K, tex).setOrigin(0).setDisplaySize(src.width * K, src.height * K).setDepth(depth);
  }

  private buildSorted(ov: TownOverrides, gateOpen: boolean): void {
    const hidden = new Set(ov.hidden_props);
    const frames = this.art.props_atlas.frames as Record<string, PropFrame>;
    this.art.props.forEach((p, i) => {
      if (hidden.has(i)) return;
      const f = frames[p.id]; if (!f) return;
      this.add.image(p.x, p.y, 'props', p.id).setOrigin(f.anchor[0] / f.w, f.anchor[1] / f.h).setDepth(p.layer === 'decal' ? 3.5 : p.y);
    });
    for (const l of this.art.landmarks) {
      if (l.id === 'tamer_center') continue;                       // replaced by the painted Town v2 building
      if (l.id === 'cave_gate_closed' && gateOpen) continue;
      if (l.id === 'cave_gate_open' && !gateOpen) continue;
      this.add.image(l.x, l.y, 'lm_' + l.id).setOrigin(0).setDisplaySize(l.w, l.h).setDepth(l.layer === 'decal' ? 3.5 : (l.sort_y ?? l.y + l.h));
    }
    for (const c of this.art.characters) {
      if (c.id === 'player_placeholder') continue;
      const key = 'npc_' + c.id.replace('npc_', '');
      this.add.image((c.tile[0] + 0.5) * T, (c.tile[1] + 0.5) * T, key).setOrigin(NPC_FEET[0] / 96, NPC_FEET[1] / 128).setDepth((c.tile[1] + 0.5) * T);
    }
    // Painted Tamer Center (base, sign, fringe) and lamps, sorted with everything else.
    this.placeTown('base_graded', SORT_Y * T);
    this.placeTown('sign', SORT_Y * T + 0.5);
    this.placeTown('fringe', SORT_Y * T + 1);
    const lt = this.textures.get('lamp').getSourceImage();
    const sc = LAMP_TILES_TALL * T / lt.height;
    for (const [lx, ly] of LAMPS) this.add.image(lx * T, ly * T, 'lamp').setOrigin(LAMP_BASE[0] / lt.width, LAMP_BASE[1] / lt.height).setScale(sc).setDepth(ly * T);
  }

  private buildOverBand(): void {
    this.placeTown('glow', 100000).setBlendMode(Phaser.BlendModes.ADD);
    this.placeTown('over', 100001);
  }

  private buildAmbient(): void {
    for (const z of this.art.ambient_zones) {
      const key = 'vfx_' + z.texture.replace(/.*vfx_/, '').replace('.png', '');
      if (!this.textures.exists(key)) continue;
      const [x, y, w, h] = z.rect_tiles;
      const n = Math.max(4, Math.round(w * h * z.density_per_tile));
      const em = this.add.particles(0, 0, key, {
        emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(x * T, y * T, w * T, h * T), quantity: 1 } as Phaser.Types.GameObjects.Particles.ParticleEmitterRandomZoneConfig,
        lifespan: { min: 2500, max: 5000 }, frequency: 5000 / n, speedX: { min: -8, max: 8 }, speedY: { min: z.id.includes('leaves') ? 6 : -10, max: z.id.includes('leaves') ? 22 : 4 },
        scale: { start: z.id.includes('leaves') ? 0.28 : 0.14, end: 0.02 }, alpha: { start: 0.0, end: 0.0, ease: (t: number) => Math.sin(Math.PI * t) * 0.8 },
        tint: parseInt(z.tint.slice(1), 16), blendMode: z.id.includes('leaves') || z.id.includes('dust') ? 'NORMAL' : 'ADD', rotate: z.id.includes('leaves') ? { min: 0, max: 360 } : 0,
      });
      em.setDepth(99999);
    }
  }

  private buildHud(): void {
    const c = this.add.container(0, 0).setScrollFactor(0).setDepth(200000);
    this.hud = c;
    const label = this.add.text(12, 8, 'PLACEHOLDER WORLD (PH_ art) — Phaser build', { fontFamily: 'sans-serif', fontSize: '12px', color: '#fff' }).setAlpha(0.7).setShadow(0, 1, '#000', 3, true, true);
    c.add(label);
    // On-screen D-pad for touch (shown when a touch device is detected or on narrow screens).
    const mk = (dx: number, dy: number, d: Dir, glyph: string): Phaser.GameObjects.Container => {
      const bg = this.add.rectangle(0, 0, 64, 64, 0x10211a, 0.55).setStrokeStyle(2, 0xc9a94a, 0.6).setInteractive();
      const t = this.add.text(0, 0, glyph, { fontSize: '26px', color: '#e8dcb0' }).setOrigin(0.5);
      const b = this.add.container(dx, dy, [bg, t]);
      bg.on('pointerdown', () => { this.touchDir = d; bg.setFillStyle(0x2f5a3c, 0.7); });
      const up = () => { if (this.touchDir === d) this.touchDir = ''; bg.setFillStyle(0x10211a, 0.55); };
      bg.on('pointerup', up); bg.on('pointerout', up); bg.on('pointerupoutside', up);
      return b;
    };
    const pad = this.add.container(0, 0, [mk(0, -66, 'up', '▲'), mk(0, 66, 'down', '▼'), mk(-66, 0, 'left', '◀'), mk(66, 0, 'right', '▶')]).setName('dpad');
    c.add(pad);
    this.layoutHud();
  }

  private layoutHud(): void {
    if (!this.hud) return;
    const { width, height } = this.scale;
    const pad = this.hud.getByName('dpad') as Phaser.GameObjects.Container;
    const touch = this.sys.game.device.input.touch || width < 900;
    pad.setVisible(touch).setPosition(110, height - 120).setScale(Math.min(1.2, Math.max(0.8, height / 720)));
  }

  private fit(): void {
    const { height } = this.scale;
    const qz = Number(new URLSearchParams(location.search).get('tile'));   // QA only: ?tile=12 shows the whole region
    const tile = qz > 0 ? qz : Phaser.Math.Clamp(Math.round(height / 11.25), 40, 160);   // 64 px at 720 p, like the Godot client
    this.tileScale = tile / T;
    this.cameras.main.setZoom(this.tileScale);
    this.layoutHud();
  }

  private stepWater(): void {
    const f = Math.floor(this.time.now / 1000 * WATER_FPS) & 3;
    if (f === this.waterFrame) return;
    this.waterFrame = f;
    for (const w of this.water) w.img.setFrame('t' + ((w.idx + f) & 3));
  }

  update(time: number, delta: number): void {
    const k = this.keys;
    let d: Dir | '' = this.touchDir;
    if (!d) d = k.UP.isDown || k.W.isDown ? 'up' : k.DOWN.isDown || k.S.isDown ? 'down' : k.LEFT.isDown || k.A.isDown ? 'left' : k.RIGHT.isDown || k.D.isDown ? 'right' : '';
    this.tamer.held = d;
    this.tamer.update(time, delta);
    const px = (this.tamer.fx + 0.5) * T, py = (this.tamer.fy + 0.5) * T;
    this.sprite.setPosition(px, py).setFrame(this.tamer.frame(time)).setDepth(py);
    this.cameras.main.centerOn(px, py);
  }
}
