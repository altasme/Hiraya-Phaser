import { PORTRAITS_REQUESTED } from '../ui/beastart';
import Phaser from 'phaser';
import { FONTS } from '../ui/tokens';
import { UI_TEST } from '../ui/flag';
import { ACCENT } from '../battle/presentation';
import { glyph } from '../ui/glyphs';
import { TallGrass, type Avoid } from '../world/grass';
import { TEST_TOOLS } from '../test_tools';
import { iconify } from '../ui/icons';
import { Minimap } from '../ui/minimap';
import { CaveMist } from '../world/mist';
import { hasArt, portraitUrl } from '../art/beasts';
import { fadeStep } from '../world/fade';
import type { ArtLayer, MapFile, TownOverrides, PropFrame } from '../world/types';
import { battleMusic, footstep, sfx, worldMusic, worldResumed } from '../audio/hooks';
import { CREATOR_TEST, ensureLookTexture, preloadLayers } from '../world/looktex';
import { Tamer, FRAME, TAMER_USE_TEST, type Dir } from '../world/tamer';
import { playBattleTransition, type Transition } from '../battle/transition';
import { services } from '../services';
import { findPath, habitatAt } from '../world/region';
import { nearTamerCenter, TAMER_CENTER_ENTRANCE } from '../world/tamercenter';
import { PAINTED_NPC, placePaintedNpc } from '../art/npc_painted';
import { TC_ENTRANCE, TC_OCCLUDERS, TC_SIZE, tcIsDoor, tcLeavesDown, tcPointNear, tcWalkable, type TcPoint } from '../world/tcroom';
import { nameOf, plainName } from '../data/names';
import { errorText } from '../world/reasons';
import { str } from '../data/gamedata';
import { inferProgress, objectiveKey } from '../world/objective';
import { button as kitButton, text as kitText, u as uiScale, toast, COL } from '../ui/kit';

const T = 64;
/** The Tamer Center is a walkable single-player room (client-only; the server keeps the Tamer on the town door). DEFAULT ON in the test build (Director: release to all testers); ?tcroom=0 = the old Enter screen (rollback). */
const TC_ROOM: boolean = TEST_TOOLS && typeof location !== 'undefined' && new URLSearchParams(location.search).get('tcroom') !== '0';
const ROOM_TAMER_SCALE = 1.35;
const TC_BASE = (import.meta.env.BASE_URL ?? '/') + 'assets/world/tamercenter/';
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

export class WorldScene extends Phaser.Scene {
  private art!: ArtLayer;
  private rows: string[] = [];
  private tamer!: Tamer;
  private grass?: TallGrass[];
  private minimap?: Minimap;
  private mist?: CaveMist;
  private sprite!: Phaser.GameObjects.Image;
  private water: { img: Phaser.GameObjects.Image; idx: number }[] = [];
  private waterFrame = -1;
  private hud?: Phaser.GameObjects.Container;
  private tileScale = 1;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private touchDir: Dir | '' = ''; private runHeld = false;
  private pressOrder: Dir[] = [];   // keyboard directions in the order they were pressed (last = wins)
  private tapDir: Dir | '' = '';   // a very short tap still moves one step: remembered until the next frame reads it
  private route: Dir[] = [];
  private lastUpdateAt = -1;
  private gateClosed: Phaser.GameObjects.Image[] = [];
  private paintedNpcs: Array<{ update: (px: number, py: number) => void }> = [];
  private gateOpenImgs: Phaser.GameObjects.Image[] = [];
  private status!: Phaser.GameObjects.Text;
  private objectiveT!: Phaser.GameObjects.Text;
  private habitatT!: Phaser.GameObjects.Text;
  private habBanner!: Phaser.GameObjects.Text;
  private lastHab: string | null | undefined;
  private marks = new Map<string, Phaser.GameObjects.GameObject>();
  private nearbyBox?: Phaser.GameObjects.Container;
  private nearbyKey = '';
  private menuBtn?: Phaser.GameObjects.Container;
  private hudRoot!: Phaser.GameObjects.Container;
  private offs: Array<() => void> = [];
  panelOpen = false;

  constructor() { super('World'); }

  create(): void {
    this.art = this.cache.json.get('artlayer') as ArtLayer;
    this.rows = (this.cache.json.get('townmap') as MapFile).rows;
    const ov = this.cache.json.get('town_overrides') as TownOverrides;
    const [mw, mh] = this.art.size_tiles;
    const q = new URLSearchParams(location.search);
    const ctl = services.ctl;
    const hideHud = q.get('hud') === '0';
    this.panelOpen = false; this.marks.clear(); this.markers = []; this.lastHab = undefined;   // the scene object is reused: forget markers of the previous run

    this.addFrames();
    this.buildGround(mw, mh);
    this.buildTownGround(ov);
    this.buildSorted(ov, ctl.gateOpen());
        if (TEST_TOOLS && new URLSearchParams(location.search).get('mist') !== '0') { this.mist = new CaveMist(this); this.mist.start(); }   // ART cave low mist (Director-approved: default on in the test build, ?mist=0 = off)
    if (TEST_TOOLS && new URLSearchParams(location.search).get('grass') !== '0') { const avoid = (): Avoid => ({ npcs: ctl.npcs, pois: ctl.pois, extra: services.data.region.gates.map((g) => [g.rect[0], g.rect[1], g.rect[2], g.rect[3]] as [number, number, number, number]) }); this.grass = [new TallGrass(this, this.canopy, 'grass', avoid), new TallGrass(this, this.canopy, 'reeds', avoid)]; this.grass.forEach((g) => g.start()); }   // ART tall grass v3 + reeds v1 (Director-approved: default on in the test build, ?grass=0 = off)

    this.tamer = new Tamer(ctl.x, ctl.y, (d) => this.requestStep(d));
    this.sprite = this.add.image(0, 0, 'tamer', 0).setOrigin(FRAME.pivotX / FRAME.w, FRAME.pivotY / FRAME.h);
    if (CREATOR_TEST && services.myLook) this.sprite.setTexture(ensureLookTexture(this, services.myLook), 0);   // ?creator=test: draw the saved look
    this.walkKey = this.sprite.texture.key;
    if (CREATOR_TEST && services.myLook) { const lk = services.myLook; void preloadLayers(lk.gender, 1, 'run').then(() => { this.runKey = ensureLookTexture(this, lk, 1, 'run'); }, () => { /* no run sheet: keep the walk cycle */ }); }   // run v2: the run frames while Run is held

    this.buildAmbient();
    this.buildOverBand();
    this.cameras.main.setBounds(0, 0, mw * T, mh * T);   // exactly the map: no empty void shown past the rock border at the world edges
    this.buildLiveHud(hideHud);
    if (!hideHud) this.buildHud();
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE,M,ESC,SHIFT') as Record<string, Phaser.Input.Keyboard.Key>;
    this.attachLive();
    { const onR = (): void => this.fit(); this.scale.on('resize', onR); this.events.once('shutdown', () => this.scale.off('resize', onR)); }
    this.fit();
    this.time.addEvent({ delay: 1000 / WATER_FPS, loop: true, callback: () => this.stepWater() });
    // Test/QA hook: READ-ONLY views of what is drawn plus the controller (the server stays the only authority; nothing here moves the Tamer).
    (window as unknown as { __hiraya: unknown }).__hiraya = {
      scene: this, ctl, services,
      tamer: () => ({ x: this.tamer.cx, y: this.tamer.cy, facing: this.tamer.facing }),
      hold: (d: Dir | '') => { this.touchDir = d; },
      tile: () => this.tileScale * T,
      screen: () => ({ status: this.status.text, objective: this.objectiveT.text, nearby: this.nearbyKey, panelOpen: this.panelOpen, gateOpenShown: this.gateOpenImgs.some(g => g.visible), npcMarkers: this.markers.length }),
    };
  }
  private markers: Phaser.GameObjects.Text[] = [];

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
    // The atlas is split over pages of 28 rows (224 tiles) so no texture is taller than 2048 px. Tile index i = row*8+col over the WHOLE atlas, so the map data is unchanged:
    // page n draws the tiles [n*224, (n+1)*224) on its own layer (one tileset per layer, the plain Phaser path).
    for (let n = 0; n === 0 || this.textures.exists('terrain_' + n); n++) {
      const key = n === 0 ? 'terrain' : 'terrain_' + n, lo = n * 224;
      const pm = this.make.tilemap({ data: data.map(r => r.map(i => (i >= lo && i < lo + 224 ? i - lo : -1))), tileWidth: T, tileHeight: T });
      pm.createLayer(0, pm.addTilesetImage(key, key, T, T, 2, 4)!, 0, 0)!.setDepth(0);
    }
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

  /** Sorted scenery that can stand in front of the Tamer (tree canopies, building roofs): faded while it covers the Tamer or the next tile, so the player and the path stay visible. Art is not changed. */
  private canopy: Phaser.GameObjects.Image[] = [];
  /** Test hook: how many sorted images cover the Tamer or the next tile right now, and the highest alpha among them (must be low). */
  canopyState(): { covering: number; maxAlphaCovering: number } {
    const px = (this.tamer.rx + 0.5) * T, py = (this.tamer.ry + 0.5) * T; const r = new Phaser.Geom.Rectangle(px - T * 1.1, py - T * 1.9, T * 2.2, T * 2.6);
    const cov = this.canopy.filter(im => im.depth > py && im.visible && Phaser.Geom.Intersects.RectangleToRectangle(r, im.getBounds()));
    return { covering: cov.length, maxAlphaCovering: cov.length ? Math.max(...cov.map(i => i.alpha)) : 0 };
  }
  /** Fade speed is per unit of TIME (a quarter of the remaining gap per 16.7 ms), not per frame, so a slow phone or a software-GL runner fades as fast as a fast PC. `dt` is capped so a stall does not jump. */
  private fadeCanopies(px: number, py: number, dt = 16.7): void {
    const r = new Phaser.Geom.Rectangle(px - T * 1.1, py - T * 1.9, T * 2.2, T * 2.6);
    for (const im of this.canopy) {
      const covers = im.depth > py && im.visible && Phaser.Geom.Intersects.RectangleToRectangle(r, im.getBounds());
      im.setAlpha(fadeStep(im.alpha, covers ? 0.3 : 1, dt));
    }
  }

  private buildSorted(ov: TownOverrides, gateOpen: boolean): void {
    this.canopy = [];
    const hidden = new Set(ov.hidden_props);
    const frames = this.art.props_atlas.frames as Record<string, PropFrame>;
    this.art.props.forEach((p, i) => {
      if (hidden.has(i)) return;
      const f = frames[p.id]; if (!f) return;
      const pim = this.add.image(p.x, p.y, 'props', p.id).setOrigin(f.anchor[0] / f.w, f.anchor[1] / f.h).setDepth(p.layer === 'decal' ? 3.5 : p.y);
      if (p.layer !== 'decal') this.canopy.push(pim);
    });
    for (const l of this.art.landmarks) {
      if (l.id === 'tamer_center') continue;                       // replaced by the painted Town v2 building
      const im = this.add.image(l.x, l.y, 'lm_' + l.id).setOrigin(0).setDisplaySize(l.w, l.h).setDepth(l.layer === 'decal' ? 3.5 : (l.sort_y ?? l.y + l.h));
      if (l.layer !== 'decal' && !l.id.startsWith('cave_gate')) this.canopy.push(im);
      if (l.id === 'cave_gate_closed') { this.gateClosed.push(im); im.setVisible(!gateOpen); }
      if (l.id === 'cave_gate_open') { this.gateOpenImgs.push(im); im.setVisible(gateOpen); }
    }
    for (const c of this.art.characters) {
      if (c.id === 'player_placeholder') continue;
      const key = 'npc_' + c.id.replace('npc_', '');
      if (PAINTED_NPC[key] && this.textures.exists(key)) { this.paintedNpcs.push(placePaintedNpc(this, key, c.tile[0], c.tile[1], T)); continue; }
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

  /** Status line, objective strip (PROPOSED text only with ?proposed=1) and the menu button: fed by the server snapshot. */
  private buildLiveHud(hide: boolean): void {
    const shadow = { offsetX: 0, offsetY: 1, color: '#000', blur: 3, fill: true, stroke: true };
    // One container holds every fixed HUD object. The world camera zooms, and a zoom also scales fixed objects around the screen centre, so the container undoes it.
    this.hudRoot = this.add.container(0, 0).setScrollFactor(0).setDepth(200002);
    this.status = this.add.text(0, 0, '', { fontFamily: 'system-ui, sans-serif', color: '#f4ead0', backgroundColor: '#0b0806aa', padding: { x: 8, y: 4 } }).setShadow(shadow.offsetX, shadow.offsetY, shadow.color, shadow.blur, true, true);
    this.objectiveT = this.add.text(0, 0, '', { fontFamily: FONTS.display, color: UI_TEST ? '#f6f0dc' : '#f0dca0', backgroundColor: UI_TEST ? '#12363ccc' : '#0b0806aa', padding: { x: 8, y: 4 }, ...(UI_TEST ? { fontStyle: 'bold' } : {}) });
    this.habitatT = this.add.text(0, 0, '', { fontFamily: FONTS.display, color: UI_TEST ? '#f6f0dc' : '#e8f3c8', backgroundColor: UI_TEST ? '#12363ccc' : '#0b0806aa', padding: { x: 10, y: 4 }, ...(UI_TEST ? { fontStyle: 'bold' } : {}) }).setOrigin(0.5, 0);   // which habitat the Tamer stands in (wild encounters depend on it)
    const k = uiScale(this);
    this.menuBtn = kitButton(this, 0, 0, 'Menu', 110 * k, 40 * k, () => this.openUi('hub'), UI_TEST ? 'amber' : 'secondary').setName('menu');
    if (UI_TEST) iconify(this, this.menuBtn, 'menu', 40 * k);
    this.habBanner = this.add.text(0, 0, '', { fontFamily: FONTS.display, color: '#fff2c4', stroke: '#1a1208', strokeThickness: 6, fontStyle: 'bold' }).setOrigin(0.5).setAlpha(0).setVisible(false);
    this.hudRoot.add([this.status, this.objectiveT, this.habitatT, this.habBanner, this.menuBtn]);
    if (UI_TEST) { const ctl = services.ctl; this.minimap = new Minimap(this, services.data.region, () => ({ npcs: ctl.npcs, pois: ctl.pois, gateOpen: ctl.gateOpen() })); this.hudRoot.add(this.minimap.root); }
    if (hide) this.hudRoot.setVisible(false);
    this.fixHud();
  }

  private buildHud(): void {
    const c = this.add.container(0, 0); this.hudRoot.add(c);
    this.hud = c;

    // On-screen D-pad for touch (shown when a touch device is detected or on narrow screens).
    // The pad is ONE touch surface (Director: delay on the d-pad): the thumb can slide from one arrow to another and the direction follows it, with a small dead zone in the centre and a hit area wider than the drawn arrows.
    const arrows: Partial<Record<Dir, Phaser.GameObjects.Rectangle>> = {};
    const mk = (dx: number, dy: number, d: Dir, glyph: string): Phaser.GameObjects.Container => {
      const bg = this.add.rectangle(0, 0, 64, 64, UI_TEST ? 0x12363c : 0x10211a, UI_TEST ? 0.5 : 0.55).setStrokeStyle(2, UI_TEST ? 0x0a1c20 : 0xc9a94a, UI_TEST ? 0.9 : 0.6).setName('pad-' + d); arrows[d] = bg;
      const t = this.add.text(0, 0, glyph, { fontSize: '26px', color: '#e8dcb0' }).setOrigin(0.5);
      return this.add.container(dx, dy, [bg, t]);
    };
    const light = (on: Dir | ''): void => { for (const k of ['up', 'down', 'left', 'right'] as Dir[]) arrows[k]?.setFillStyle(k === on ? (UI_TEST ? 0x2fae66 : 0x2f5a3c) : (UI_TEST ? 0x12363c : 0x10211a), k === on ? 0.7 : (UI_TEST ? 0.5 : 0.55)); };
    const SZ = 236, DEAD = 22;
    const zone = this.add.rectangle(0, 0, SZ, SZ, 0xffffff, 0.001).setInteractive().setName('pad-zone');
    let held = false;
    const dirAt = (lx: number, ly: number): Dir | '' => { const x = lx - SZ / 2, y = ly - SZ / 2; if (Math.hypot(x, y) < DEAD) return ''; return Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down'); };
    const apply = (lx: number, ly: number, press: boolean): void => { const d = dirAt(lx, ly); if (d !== this.touchDir) { this.touchDir = d; if (d && press) this.tapDir = d; light(d); } };
    zone.on('pointerdown', (_p: Phaser.Input.Pointer, lx: number, ly: number) => { held = true; const d = dirAt(lx, ly); this.touchDir = d; if (d) this.tapDir = d; light(d); });
    zone.on('pointermove', (p: Phaser.Input.Pointer, lx: number, ly: number) => { if (held && p.isDown) apply(lx, ly, true); });
    const up = (): void => { held = false; this.touchDir = ''; light(''); };
    zone.on('pointerup', up); zone.on('pointerout', up); zone.on('pointerupoutside', up);
    const pad = this.add.container(0, 0, [zone, mk(0, -66, 'up', '▲'), mk(0, 66, 'down', '▼'), mk(-66, 0, 'left', '◀'), mk(66, 0, 'right', '▶')]).setName('dpad');
    c.add(pad);
    if (UI_TEST) {   // hold-to-run for the right thumb (direction A, amber disc); works together with the d-pad (two pointers)
      const run = this.add.container(0, 0).setName('run'), g = this.add.graphics(), R = 32;
      const draw = (on: boolean): void => { g.clear().fillStyle(0x000000, 0.35).fillCircle(2, 4, R).fillStyle(on ? 0xffd05a : 0xffb52e, 1).fillCircle(0, 0, R).lineStyle(3, 0x0a1c20, 1).strokeCircle(0, 0, R); };
      draw(false);
      const t = this.add.text(0, 0, 'Run', { fontFamily: FONTS.display, fontSize: '20px', fontStyle: 'bold', color: '#2a1a00' }).setOrigin(0.5);
      const hit = this.add.circle(0, 0, R + 6, 0xffffff, 0.001).setInteractive().setName('run-hit');
      const on = (): void => { this.runHeld = true; draw(true); }, off = (): void => { this.runHeld = false; draw(false); };
      hit.on('pointerdown', on); hit.on('pointerup', off); hit.on('pointerout', off); hit.on('pointerupoutside', off);
      run.add([g, t, hit]); c.add(run);
    }
    this.layoutPad();
  }

  private layoutPad(): void {
    if (!this.hud) return;
    const { width, height } = this.scale;
    const pad = this.hud.getByName('dpad') as Phaser.GameObjects.Container;
    const touch = this.sys.game.device.input.touch || width < 900;
    const kk = uiScale(this), ps = Math.max(Math.min(1.2, Math.max(0.8, height / 720)), Math.min(1.6, kk)), edge = 24 * Math.max(1, kk), ext = 98 * ps;   // tablets: bigger pad and Run, kept a thumb's width inside the screen edge
    pad.setVisible(touch).setPosition(Math.max(110, edge + ext), Math.min(height - 120, height - edge - ext)).setScale(ps);
    const rs = Math.max(Math.min(1.2, Math.max(0.9, height / 720)), Math.min(1.6, kk)); const run = this.hud.getByName('run') as Phaser.GameObjects.Container | null; run?.setVisible(touch).setPosition(width - Math.max(14, edge) - 38 * rs, height * 0.52).setScale(rs);
    this.fixHud();
  }

  private fit(): void {
    const { height } = this.scale;
    const qz = Number(new URLSearchParams(location.search).get('tile'));   // QA only: ?tile=12 shows the whole region
    const tile = qz > 0 ? qz : Phaser.Math.Clamp(Math.round(height / 11.25), 40, 160);   // 64 px at 720 p, like the Godot client
    this.tileScale = tile / T;
    this.cameras.main.setZoom(this.tileScale);
    const z = this.tileScale; this.hudRoot.setScale(1 / z).setPosition(this.scale.width / 2 * (1 - 1 / z), this.scale.height / 2 * (1 - 1 / z));
    this.layoutPad(); this.nearbyKey = ''; this.layoutHud();
  }

  private stepWater(): void {
    const f = Math.floor(this.time.now / 1000 * WATER_FPS) & 3;
    if (f === this.waterFrame) return;
    this.waterFrame = f;
    for (const w of this.water) w.img.setFrame('t' + ((w.idx + f) & 3));
  }

  // ---- live server connection ---------------------------------------------------------------------------------------------------------------------

  /** One step request (the server still checks every step in order against its own position). Returns the predicted target tile when the controller sent it. */
  /** QA/Director: from encounter_start until the battle is up (or the encounter is refused/left) the Tamer sends no steps, so walking on cannot expire the encounter. */
  private encLock = false;
  private requestStep(d: Dir): { x: number; y: number } | null {
    if (this.room) {   // inside the Tamer Center room: local grid only, the server is not asked
      if (this.panelOpen) return null;
      const dx = d === 'left' ? -1 : d === 'right' ? 1 : 0, dy = d === 'up' ? -1 : d === 'down' ? 1 : 0, ox = this.room.ox;
      if (d === 'down' && tcLeavesDown(this.tamer.cx - ox, this.tamer.cy)) { this.exitRoom(); return null; }   // QA/Director: leave from the threshold tile, before the Tamer could be drawn over the lintel and doors
      return tcWalkable(this.tamer.cx - ox + dx, this.tamer.cy + dy) ? { x: this.tamer.cx + dx, y: this.tamer.cy + dy } : null;
    }
    if (this.encLock) return null;
    if (this.panelOpen || services.ctl.locked) return null;
    return services.ctl.step(d) === 'sent' ? services.ctl.predicted() : null;
  }

  private attachLive(): void {
    const s = services, rt = s.rt, ctl = s.ctl, flow = s.flow;
    ctl.onChange = () => this.refreshHud();
    this.offs.push(
      rt.on('moveOk', () => { /* the Tamer is already walking to this tile (prediction); the controller keeps the server's position */ }),
      rt.on('moveReject', (_r, x, y) => { this.tamer.correct(x, y); this.route = []; }),
      rt.on('worldState', (w) => { if (this.room) this.leaveRoom(true); this.tamer.teleport(w.x, w.y); this.syncGate(); this.refreshHud(); }),
      rt.on('serverError', (c, _m, ref) => {
        if (['step', 'npc', 'poi'].includes(ref)) this.route = [];
        // Director: "as if nothing occurred". A step refused with in_battle while this client has no battle: the server still holds an encounter this client dropped. Clear it silently (resume, then cancel) instead of telling the player.
        if (c === 'in_battle' && ref === 'step' && flow.phase === 'idle' && !this.panelOpen && !this.dropped) { ctl.status = ''; this.dropped = true; this.time.delayedCall(4000, () => { this.dropped = false; }); rt.resume('resume'); this.refreshHud(); }
      }),
      rt.on('encounterStarted', () => { this.encLock = true; this.time.delayedCall(15000, () => { this.encLock = false; }); this.route = []; this.tamer.held = ''; this.tamer.clearQueue(); this.touchDir = ''; }),
      rt.on('reconnected', () => { rt.worldResume('world'); rt.resume('resume'); }),
      rt.on('closed', (c) => { if (c === 4001) toast(this, 'You signed in somewhere else.', 5000, 'error'); else { ctl.status = 'Connection lost. Reconnecting...'; this.refreshHud(); } }),
    );
    this.game.events.off('battle-abort', this.onBattleAbort); this.game.events.on('battle-abort', this.onBattleAbort); this.events.once('shutdown', () => this.game.events.off('battle-abort', this.onBattleAbort));
    flow.hooks = {
      onSetup: (v, src) => { if (this.dropped) { services.flow.cancel(); return; } this.panelOpen = true; services.ctl.locked = true; this.openEncounterSetup(v, src); },
      onActive: (v) => this.startBattle(v), onEvents: () => {}, onEnded: () => {},
      onLeft: (persisted) => {
        this.encLock = false;
        ctl.locked = false; this.panelOpen = false; this.waiting = persisted && !this.dropped; this.tr = null;
        if (this.dropped) { this.dropped = false; this.entryFailed = false; this.refreshHud(); return; }
        if (this.entryFailed) { this.entryFailed = false; this.refreshHud(); toast(this, "Your formation can't battle yet. Set it in the Party menu.", 4000, 'error'); this.time.delayedCall(300, () => this.openUi('formation')); return; }
        ctl.status = persisted ? 'The encounter is waiting. You can resume it.' : 'Cancelled.'; this.refreshHud();
      },
      onError: (c) => { if (this.tr || flow.phase === 'pending' || flow.phase === 'setup') { this.entryRefused(c); this.refreshHud(); return; } ctl.status = errorText(c); this.refreshHud(); },
    };
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: unknown[]) => {
      if (this.panelOpen || ctl.locked || over.length) return;
      const w = this.cameras.main.getWorldPoint(p.x, p.y); this.walkTo(Math.floor(w.x / T), Math.floor(w.y / T));
    });
    const ge = this.game.events;
    if (TAMER_USE_TEST) {   // losing focus or hiding the page (app switch, lock screen) must stop the walk even if the finger-up never arrives
      const release = (): void => { this.touchDir = ''; this.tapDir = ''; this.pressOrder = []; this.runHeld = false; };
      ge.on('blur', release); ge.on('hidden', release); this.events.once('shutdown', () => { ge.off('blur', release); ge.off('hidden', release); });
    }
    const fight = (formation?: Partial<Record<'front' | 'mid' | 'back', string>>): void => { this.scene.stop('UI'); flow.confirm(formation); };
    const notNow = (): void => { this.scene.stop('UI'); flow.cancel(); };
    const resultDone = (): void => this.endBattle();
    ge.on('ui-closed', this.onUiClosed, this); ge.on('ui-fight', fight); ge.on('ui-not-now', notNow); ge.on('ui-result-continue', resultDone);
    this.events.once('shutdown', () => { this.offs.forEach(o => o()); ge.off('ui-closed', this.onUiClosed, this); ge.off('ui-fight', fight); ge.off('ui-not-now', notNow); ge.off('ui-result-continue', resultDone); ctl.onChange = () => {}; });
    rt.worldResume('world'); rt.resume('resume');                // position, NPC state and any battle that is already running
    this.refreshHud(); this.syncGate();
  }
  waiting = false;
  private onUiClosed = (): void => { if (!services.ctl.locked) this.panelOpen = false; };

  private gateWas: boolean | undefined;
  private syncGate(): void { const open = services.ctl.gateOpen(); if (this.gateWas === false && open) sfx('gate_open'); this.gateWas = open; this.gateClosed.forEach(g => g.setVisible(!open)); this.gateOpenImgs.forEach(g => g.setVisible(open)); }

  walkTo(x: number, y: number): void {
    const ctl = services.ctl; const flags = new Set<string>(ctl.gateOpen() ? [services.data.region.gates[0]!.requires_flag] : []);
    const path = findPath(services.data.region, { x: ctl.x, y: ctl.y }, { x, y }, flags, ctl.occupied());
    if (!path) { ctl.status = "You can't go that way."; this.refreshHud(); return; }
    this.route = path;
  }

  openUi(screen: string, extra: Record<string, unknown> = {}): void {
    if (this.panelOpen || services.ctl.locked) return;
    this.panelOpen = true; this.tamer.held = ''; this.touchDir = ''; this.route = [];
    this.scene.launch('UI', { screen, overlay: true, ...extra });
  }

  /** The pre-battle screen (formation + opponent) is a UI screen; the server's setup view fills it. */
  private openEncounterSetup(v: import('../net/protocol').BattleView, src: string): void {
    if (v.phase === 'pending') { services.flow.open(); return; }          // the server shows the same encounter again whenever it is opened
    this.encNpc = v.setup?.npcId ?? ''; this.beastsBefore = {};
    if (this.encNpc) try { sessionStorage.setItem('hiraya.npc.' + v.id, this.encNpc); } catch { /* private mode: the name falls back to the battle's own data */ }   // a reload mid-battle forgets who the opponent was; the active battle view has no npcId, so keep it here (QA bug 3)
    this.restNotice = '';
    void services.api.beasts().then(r => {
      const list = r.data?.beasts ?? []; for (const b of list) this.beastsBefore[b.id] = b.level;
      // the server leaves out a fainted or unknown Beast of the saved formation and says so in the corrections: tell the player who sits out
      const names = (v.setup?.corrections ?? []).filter(c => !!c.was).map(c => list.find(b => b.id === c.was)?.nickname ?? list.find(b => b.id === c.was)?.name).filter((n): n is string => !!n);
      if (names.length) this.restNotice = `${names.join(' and ')} ${names.length > 1 ? 'are' : 'is'} resting.`;
    });
    // Encounter -> transition -> battle. No formation screen: positions are set in the menu only, the server uses the saved formation (battle_confirm without a formation).
    this.scene.stop('UI'); this.tr?.dispose();
    const ctl = services.ctl;
    this.tr = playBattleTransition(this, { kind: this.encNpc ? 'npc' : 'wild', habitat: habitatAt(services.data.region, ctl.x, ctl.y), ...(this.encNpc ? { banner: `${plainName(nameOf(this.encNpc))} challenges you!` } : {}) });
    sfx('encounter');   // ?audio=test only
    services.flow.confirm();
  }
  private dropped = false;
  private walkKey = ''; private runKey = ''; private walk2Key = ''; private statusShown = ''; private statusFade?: Phaser.Time.TimerEvent;
  private tr: Transition | null = null; private entryFailed = false; private restNotice = '';
  /** the server refused the battle while the transition ran (for example invalid_formation): cancel it safely, show why, and send the player to the formation menu */
  private entryRefused(code: string): void {
    this.encLock = false;
    const formation = code === 'invalid_formation';
    this.tr?.cancel(); this.tr = null; this.entryFailed = formation;
    // any refusal (encounter_expired, not_found, ...) resets locally at once: do not wait for a server answer that may never come, or the Tamer stays frozen
    const flow = services.flow; flow.phase = 'idle'; const id = flow.battleId; flow.battleId = ''; services.ctl.locked = false; this.panelOpen = false; this.waiting = false; this.tamer.held = ''; this.touchDir = ''; this.route = [];
    if (formation) { services.ctl.status = "Your formation can't battle yet. Set it in the Party menu."; toast(this, services.ctl.status, 4000, 'error'); this.entryFailed = false; this.time.delayedCall(300, () => this.openUi('formation')); }
    else { services.ctl.status = ''; this.dropped = true; this.time.delayedCall(3000, () => { this.dropped = false; }); }   // Director: an invalid or expired encounter is skipped as if nothing happened: no text, no toast, no Resume button
    this.scene.stop('UI'); services.rt?.worldResume?.('world');
    if (id) { try { services.rt?.cancelBattle?.(id, 'cancel'); } catch { /* best effort: the server may already have ended it */ } }
  }
  private encNpc = ''; private beastsBefore: Record<string, number> = {};
  private startBattle(v: import('../net/protocol').BattleView): void {
    this.encLock = false;
    this.waiting = false; this.scene.stop('UI'); this.panelOpen = true; this.tamer.held = ''; this.touchDir = '';
    if (!this.encNpc) { try { this.encNpc = v.setup?.npcId ?? sessionStorage.getItem('hiraya.npc.' + v.id) ?? ''; } catch { this.encNpc = v.setup?.npcId ?? ''; } }   // resumed after a reload: restore the opponent
    const runBattle = (): void => {
      battleMusic();   // ?audio=test only
      this.scene.sleep();
      this.scene.run('Battle', { live: { view: v, done: (end: import('../net/protocol').BattleView) => this.scene.launch('UI', { screen: 'result', overlay: true, npcId: this.encNpc || (end.setup?.npcId ?? ''), result: { view: end, beastsBefore: this.beastsBefore, npcName: (this.encNpc || end.setup?.npcId) ? nameOf(this.encNpc || end.setup?.npcId || '') : '' } }) } });
      const b = this.scene.get('Battle'); b.events.once(Phaser.Scenes.Events.CREATE, () => { b.cameras.main.fadeIn(300, 6, 17, 11); if (this.restNotice) { const m = this.restNotice; this.restNotice = ''; b.time.delayedCall(500, () => toast(b, m, 4500, 'info')); } });   // the iris opens into the battle
    };
    const tr = this.tr;
    if (tr) { this.tr = null; void tr.covered.then(() => { runBattle(); tr.dispose(); }); return; }       // encounter or NPC challenge: the transition already covers the screen
    this.cameras.main.fadeOut(180, 0, 0, 0);                                                         // a battle that was already running (reload): short fade
    this.cameras.main.once('camerafadeoutcomplete', runBattle);
  }
  private onBattleAbort = (code: string): void => { if (!this.scene.isSleeping()) return; this.endBattle(); services.ctl.status = ''; this.refreshHud(); };
  private endBattle(): void {
    this.encLock = false;
    worldResumed();   // ?audio=test only
    this.scene.stop('UI'); this.scene.stop('Battle'); this.scene.wake();
    this.cameras.main.fadeIn(200, 0, 0, 0);
    this.panelOpen = false; services.ctl.locked = false; services.flow.phase = 'idle'; services.flow.battleId = ''; this.encNpc = '';
    services.ctl.status = 'Battle over.'; services.rt.worldResume('world'); this.nearbyKey = ''; this.refreshHud();
  }

  private restToastAt = 0;
  private beastCache: import('../net/protocol').Beast[] = []; private beastAt = 0; private riverSeen = false;
  /** The objective strip needs the player's Beasts (progress). Read from the server at most every 4 s, then redraw the strip. */
  private refreshBeasts(): void {
    if (Date.now() - this.beastAt < 4000) return; this.beastAt = Date.now();
    void services.api.beasts().then((r) => { if (r.ok && r.data) { this.beastCache = r.data.beasts; this.layoutParty(); if (this.objectiveT?.active) this.setObjective(services.allowProposed ? str(services.data, objectiveKey({ beasts: this.beastCache, npcs: services.ctl.npcs, pois: services.ctl.pois, ...inferProgress(this.beastCache, services.ctl.npcs, services.ctl.pois), riverReached: this.riverSeen }), true) : ''); } });
  }

  /** The objective strip has a dark background and padding: with empty text it still drew a small black square at the top left of the HUD (QA A4). Hide it when there is no text. */
  private setObjective(text: string): void { this.objectiveT.setText(text).setVisible(!!text); }

  private refreshHud(): void {
    if (!this.status) return;
    const ctl = services.ctl; this.status.setText(ctl.status).setVisible(!!ctl.status).setAlpha(1);
    if (ctl.status !== this.statusShown) { this.statusShown = ctl.status; this.statusFade?.remove(); const s0 = ctl.status; if (s0 && /go that way|standing there|edge of the map/i.test(s0)) this.statusFade = this.time.delayedCall(1500, () => { if (ctl.status === s0) { this.tweens.add({ targets: this.status, alpha: 0, duration: 260, onComplete: () => { if (ctl.status === s0) { ctl.status = ''; this.statusShown = ''; this.status.setText('').setVisible(false).setAlpha(1); } } }); } }); }   // QA: a blocked-move message fades after about 1.5 s   // empty (the usual case for players) draws no dark box
    if (habitatAt(services.data.region, ctl.x, ctl.y) === 'hab_river_lake') this.riverSeen = true;
    this.refreshBeasts();
    const key = objectiveKey({ beasts: this.beastCache, npcs: ctl.npcs, pois: ctl.pois, ...inferProgress(this.beastCache, ctl.npcs, ctl.pois), riverReached: this.riverSeen });
    this.setObjective(services.allowProposed ? str(services.data, key, true) : '');
    this.syncGate();
    // No battle-ready Beast: the server starts no encounter, so say why (at most every 20 s, only inside an encounter zone and only once the Beast list is known). DES spec section 1.2.
    if (habitatAt(services.data.region, ctl.x, ctl.y) && this.beastCache.length > 0 && !this.beastCache.some((b) => b.ready) && Date.now() - this.restToastAt > 20000) { this.restToastAt = Date.now(); toast(this, 'Your Beasts need rest. Visit the Tamer Center.', 4000, 'error'); }
    const hab = habitatAt(services.data.region, ctl.x, ctl.y); this.habitatT.setText(hab ? plainName(nameOf(hab)) : '').setVisible(!!hab);
    worldMusic(hab);   // ?audio=test only
    if (hab !== this.lastHab) { const first = this.lastHab === undefined; this.lastHab = hab; if (hab && !first) this.announceHabitat(plainName(nameOf(hab))); if (!hab) this.hideBanner(); }
    this.syncMarks();
    const n = ctl.nearby(); const sig = JSON.stringify([n.npcs.map(o => [o.id, o.available]), n.pois.map(o => [o.id, o.available]), nearTamerCenter(ctl), this.waiting, this.panelOpen || ctl.locked, this.room ? this.roomPoint()?.id ?? '' : '']);
    if (sig === this.nearbyKey) return; this.nearbyKey = sig; this.layoutHud();
  }

  /** Fixed HUD objects: every descendant needs scroll factor 0, or its click area drifts with the camera (Phaser reads the child's own factor for hit tests). */
  private fixHud(): void { const walk = (o: Phaser.GameObjects.GameObject): void => { (o as unknown as Phaser.GameObjects.Components.ScrollFactor).setScrollFactor?.(0); if (o instanceof Phaser.GameObjects.Container) o.list.forEach(walk); }; walk(this.hudRoot); }

  /** ?ui=test (direction A): up to three round Beast chips (portrait, element-coloured ring, thin HP bar) under the top-left corner. Read-only; same server data the objective strip uses. */
  private partyBox?: Phaser.GameObjects.Container; private partySig = '';
  private layoutParty(): void {
    if (!UI_TEST || !this.hudRoot) return;
    const k = uiScale(this), list = this.beastCache.slice(0, 3), sig = JSON.stringify([list.map((b) => [b.id, b.hp, b.maxHp]), k, this.scale.width]);
    if (sig === this.partySig && this.partyBox?.active) return; this.partySig = sig;
    this.partyBox?.destroy(); const box = this.add.container(0, 0); this.hudRoot.add(box); this.partyBox = box;
    const r = Math.max(18, 22 * k), y = 10 * k + r;
    list.forEach((b, i) => {
      const x = 14 * k + r + i * (r * 2 + 8), col = ACCENT[b.element] ?? ACCENT.none, key = `${b.speciesId}_p`;
      const g = this.add.graphics(); g.fillStyle(0x12363c, 0.92).fillCircle(x, y, r).lineStyle(3, b.ready ? col : 0x6f8582, 1).strokeCircle(x, y, r); box.add(g);
      if (!this.textures.exists(key) && hasArt(b.speciesId)) { if (!this.load.isLoading() && !PORTRAITS_REQUESTED.has(b.speciesId)) { PORTRAITS_REQUESTED.add(b.speciesId); this.load.image(key, portraitUrl(b.speciesId)); this.load.once('complete', () => { this.partySig = ''; this.layoutParty(); }); this.load.start(); } else this.time.delayedCall(500, () => { this.partySig = ''; this.layoutParty(); }); }   // QA: while another load is running the portrait was never requested again (green type icon stayed): retry
      if (this.textures.exists(key)) { const im = this.add.image(x, y - 1, key); im.setScale((r * 1.5) / Math.max(im.width, im.height)); box.add(im); }
      else box.add(glyph(this, b.element, x, y - 1, r * 1.1, col));
      const w = r * 1.6, f = Phaser.Math.Clamp(b.hp / Math.max(1, b.maxHp), 0, 1);
      g.fillStyle(0x0a1c20, 1).fillRoundedRect(x - w / 2, y + r - 4, w, 6, 3).fillStyle(f > 0.5 ? 0x6fc25a : f > 0.25 ? 0xd9b13b : 0xd2603a, 1).fillRoundedRect(x - w / 2 + 1, y + r - 3, Math.max(0, (w - 2) * f), 4, 2);
    });
    this.fixHud();
  }

  private layoutHud(): void {
    const { width, height } = this.scale, k = uiScale(this), ctl = services.ctl;
    this.status?.setPosition(14 * k, UI_TEST ? 10 * k + 2 * Math.max(18, 22 * k) + 12 : 10 * k).setFontSize(Math.round(16 * k));   // direction A: the status line ("can't go that way") sits BELOW the party chips, never under them
    if (UI_TEST) this.objectiveT?.setOrigin(1, 0).setPosition(width - 14 * k, 34 * k + 10 + 24 * k).setFontSize(Math.round(15 * k)).setWordWrapWidth(width * 0.42).setAlign('right');   // direction A: quest card under the Menu button, right side
    else this.objectiveT?.setPosition(14 * k, 36 * k).setFontSize(Math.round(15 * k)).setWordWrapWidth(width * 0.55);
    this.layoutParty();
    this.habitatT?.setPosition(width / 2, 10 * k).setFontSize(Math.round(15 * k));
    this.habBanner?.setPosition(width / 2, height * 0.17).setFontSize(Math.round(34 * k));
    this.menuBtn?.setPosition(width - 70 * k, 34 * k + (UI_TEST ? 10 : 0));
    if (UI_TEST && this.minimap) { const r = Math.max(52, 56 * k), cx = width - 125 * k - 12 - r, cy = r + 16; this.minimap.layout(cx, cy, r); this.objectiveT?.setPosition(width - 14 * k, cy + r + 8); }   // ART HUD rev 2: round minimap left of the Menu button, the quest card below it   // direction A: clear of the test-build tag in the top-right corner
    this.nearbyBox?.destroy(); this.nearbyBox = undefined;
    if (this.panelOpen || ctl.locked) return;
    const box = this.add.container(0, 0); this.hudRoot.add(box); this.nearbyBox = box;
    if (this.room) {   // inside the room: only the interaction point in reach (the town's Talk / Investigate buttons do not apply here)
      const p = this.roomPoint(), bw = UI_TEST ? Math.min(300 * k + 40, width * 0.42) : Math.min(420 * k, width * 0.6), x = UI_TEST ? width - 14 * k - bw / 2 : width / 2;
      if (p) { const b = kitButton(this, x, height - (UI_TEST ? 40 : 44) * k, p.kind === 'recover' ? 'Recover your Beasts' : p.kind === 'computer' ? 'Use computer' : 'Look', bw, Math.max(44, 44 * k), () => this.usePoint(p), UI_TEST ? 'amber' : 'primary', true); b.setName('tc-point-' + p.id); box.add(b); }
      this.fixHud(); return;
    }
    const n = ctl.nearby(); let y = height - (UI_TEST ? 40 : 44) * k; const bw = UI_TEST ? Math.min(300 * k + 40, width * 0.42) : Math.min(420 * k, width * 0.6), x = UI_TEST ? width - 14 * k - bw / 2 : width / 2;   // direction A: the action buttons are amber and sit bottom-right, the d-pad is bottom-left
    const add = (label: string, id: string, enabled: boolean, fn: () => void): void => { const b = kitButton(this, x, y, label, bw, Math.max(44, 44 * k), fn, UI_TEST ? 'amber' : 'primary', enabled); b.setName(id); if (UI_TEST && /^npc-/.test(id)) iconify(this, b, 'talk', Math.max(44, 44 * k)); box.add(b); y -= 54 * k; };
    for (const o of n.npcs) { const beaten = !o.available && o.reason === 'done'; add(beaten ? `${plainName(nameOf(o.id))}: defeated` : `Talk: ${plainName(nameOf(o.id))}`, `npc-${o.id}`, !beaten, () => this.openUi('dialogue', { npcId: o.id })); }   // a Tamer that is done offers no more talking
    for (const o of n.pois) add(`Investigate: ${plainName(nameOf(o.id))}`, `poi-${o.id}`, o.available, () => { ctl.interactPoi(o.id); });
    if (nearTamerCenter(ctl)) add('Enter: Tamer Center', 'tamer-center', true, () => { if (TC_ROOM) this.enterRoom(); else this.openUi('tamercenter'); });
    if (this.waiting) add('Resume the waiting encounter', 'resume-encounter', true, () => { ctl.locked = true; this.waiting = false; services.rt.resume('resume'); });
    this.fixHud();
  }

  /** Brief, large habitat name when the Tamer walks into a new habitat (wild encounters depend on it). */
  private announceHabitat(name: string): void {
    this.tweens.killTweensOf(this.habBanner);
    this.habBanner.setText(name).setVisible(true).setAlpha(0).setScale(0.94);
    this.tweens.add({ targets: this.habBanner, alpha: 1, scale: 1, duration: 260, ease: 'Sine.easeOut', yoyo: false, onComplete: () => { this.tweens.add({ targets: this.habBanner, alpha: 0, delay: 1500, duration: 600, onComplete: () => this.habBanner.setVisible(false) }); } });
  }

  /** Leaving a habitat for town: the banner goes at once (no fading text left on screen). */
  private hideBanner(): void { this.tweens.killTweensOf(this.habBanner); this.habBanner.setAlpha(0).setVisible(false); }

  /** Gold "!" over every Tamer who can be talked to, and a pulsing ground ring at every available discovery point and at the Tamer Center door. Procedural shapes only, no new art. */
  private syncMarks(): void {
    const ctl = services.ctl; const want = new Set<string>(['tc']);
    for (const n of ctl.npcs) if (n.available) want.add('npc:' + n.id);
    for (const p of ctl.pois) if (p.available) want.add('poi:' + p.id);
    for (const [k, o] of [...this.marks]) if (!want.has(k)) { this.tweens.killTweensOf(o); o.destroy(); this.marks.delete(k); this.markers = this.markers.filter(m => m.active); }
    // Pulsing gold ring with a dark underlay so it reads on any ground. A discovery point drawn as a big landmark (Eel Pool) is ringed around the whole landmark, not the single tile hidden inside it.
    const ring = (tx: number, ty: number, lm?: { x: number; y: number; w: number; h: number }): Phaser.GameObjects.GameObject => {
      const cx = lm ? lm.x + lm.w / 2 : tx * T + T / 2, cy = lm ? lm.y + lm.h / 2 : ty * T + T * 0.62, w = lm ? lm.w + 28 : T * 0.95, h = lm ? lm.h + 22 : T * 0.42;
      const under = this.add.ellipse(0, 0, w, h).setStrokeStyle(9, 0x1a1208, 0.6), gold = this.add.ellipse(0, 0, w, h, 0xf4d36b, 0.1).setStrokeStyle(4, 0xf4d36b, 1);
      const c = this.add.container(cx, cy, [under, gold]).setDepth(lm ? lm.y + lm.h + 4 : ty * T + 2);
      this.tweens.add({ targets: c, alpha: { from: 0.55, to: 1 }, scaleX: { from: 0.97, to: 1.05 }, scaleY: { from: 0.97, to: 1.05 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); return c;
    };
    for (const k of want) {
      if (this.marks.has(k)) continue;
      if (k === 'tc') { this.marks.set(k, ring(TAMER_CENTER_ENTRANCE.x, TAMER_CENTER_ENTRANCE.y)); continue; }
      if (k.startsWith('poi:')) { const p = ctl.pois.find(o => 'poi:' + o.id === k)!; const lm = p.id === 'poi_ph_01' ? this.art.landmarks.find((l: { id: string }) => l.id === 'eel_pool') : undefined; this.marks.set(k, ring(p.x, p.y, lm)); continue; }
      const n = ctl.npcs.find(o => 'npc:' + o.id === k)!;
      const t = this.add.text(n.x * T + T / 2, n.y * T - T * 0.95 - (PAINTED_NPC['npc_' + ({ npc_ph_01: 'scout', npc_ph_02: 'angler', npc_ph_03: 'prospector', npc_ph_04: 'warden' } as Record<string, string>)[n.id]] ? 16 : 0), '!', { fontFamily: FONTS.display, fontSize: '40px', fontStyle: 'bold', color: '#ffe08a', stroke: '#3a2406', strokeThickness: 6 }).setOrigin(0.5, 1).setDepth(n.y * T + T);
      this.tweens.add({ targets: t, y: t.y - 9, duration: 640, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.marks.set(k, t); this.markers.push(t);
    }
  }

  // ---- Tamer Center room (?tcroom=1, client-only) -------------------------------------------------------------------------------------------------------
  private roomNear = '';
  private room?: { ox: number; objs: Phaser.GameObjects.GameObject[]; busy: boolean };
  private roomPoint(): TcPoint | null { return this.room ? tcPointNear(Math.round(this.tamer.rx) - this.room.ox, Math.round(this.tamer.ry)) : null; }
  private usePoint(p: TcPoint): void {
    if (p.kind === 'computer') { this.openUi('collection', { fromHub: true }); return; }   // Director/QA: the terminal opens the Beastiary; its Close returns to the menu, where Formation (party) is one tap away
    if (p.kind === 'recover') { this.openUi('tamercenter'); return; }   // reception and fountain: the existing recovery screen (same server calls as before)
    toast(this, p.text.replace(/PH_ ?/g, ''), 3200, 'info');
  }
  /** Draws the painted room to the right of the town map (the camera follows the Tamer, so the town is never seen) and moves the Tamer to its entrance. */
  private enterRoom(): void {
    if (this.room || this.panelOpen || services.ctl.locked || this.encLock) return;
    const ox = this.art.size_tiles[0] + 40, objs: Phaser.GameObjects.GameObject[] = [], room = { ox, objs, busy: true }; this.room = room;
    this.tamer.held = ''; this.tamer.clearQueue(); this.touchDir = ''; this.route = [];
    const all: Array<[string, string]> = [['tc_bg', TC_BASE + 'bg.webp']]; for (const o of TC_OCCLUDERS) all.push(['tc_' + o.id, TC_BASE + 'occ/' + o.id + '.png']);
    const need = all.filter(([k]) => !this.textures.exists(k));
    if (CREATOR_TEST && services.myLook && !this.walk2Key) { const lk = services.myLook; void preloadLayers(lk.gender, 2).then(() => { const k2 = ensureLookTexture(this, lk, 2); if (k2 !== 'tamer') this.walk2Key = k2; }, () => { /* no 2x sheet: the 1x one is scaled */ }); }
    const go = (): void => {
      if (this.room !== room) return;
      objs.push(this.add.image(ox * T, 0, 'tc_bg').setOrigin(0).setDepth(0));
      for (const o of TC_OCCLUDERS) if (this.textures.exists('tc_' + o.id)) objs.push(this.add.image(ox * T + o.x, o.y, 'tc_' + o.id).setOrigin(0).setDepth(o.base + 0.5));   // over the Tamer while its feet are above base_y
      this.cameras.main.setBounds(ox * T, 0, TC_SIZE.w * T, TC_SIZE.h * T);
      this.tamer.teleport(ox + TC_ENTRANCE.x, TC_ENTRANCE.y); this.tamer.facing = 'up';
      this.minimap?.root.setVisible(false); this.nearbyKey = ''; this.layoutHud(); room.busy = false;
      this.cameras.main.fadeIn(220, 0, 0, 0);
    };
    this.cameras.main.fadeOut(160, 0, 0, 0);
    this.time.delayedCall(180, () => { if (need.length === 0) { go(); return; } for (const [k, u] of need) this.load.image(k, u); this.load.once('complete', go); this.load.start(); });
  }
  private exitRoom(): void { const room = this.room; if (!room || room.busy || this.panelOpen) return; room.busy = true; this.tamer.held = ''; this.cameras.main.fadeOut(180, 0, 0, 0); this.time.delayedCall(200, () => { if (this.room === room) this.leaveRoom(); }); }
  /** Back to the town door tile the server still has the Tamer on. */
  private leaveRoom(silent = false): void {
    const room = this.room; if (!room) return;
    this.room = undefined; room.objs.forEach((o) => o.destroy());
    const a = this.art, ctl = services.ctl;
    this.cameras.main.setBounds(0, 0, a.size_tiles[0] * T, a.size_tiles[1] * T);
    this.tamer.clearQueue(); this.tamer.held = ''; this.tamer.teleport(ctl.x, ctl.y); this.tamer.facing = 'down'; this.sprite.setScale(1);
    this.minimap?.root.setVisible(true); this.nearbyKey = ''; this.layoutHud();
    if (!silent) this.cameras.main.fadeIn(220, 0, 0, 0);
  }

  interactFirst(): void {
    if (this.room) { const p = this.roomPoint(); if (p) this.usePoint(p); return; }
    const n = services.ctl.nearby(); const npc = n.npcs[0]; if (npc) { this.openUi('dialogue', { npcId: npc.id }); return; }
    const poi = n.pois.find(o => o.available); if (poi) { services.ctl.interactPoi(poi.id); return; }
    if (nearTamerCenter(services.ctl)) { if (TC_ROOM) this.enterRoom(); else this.openUi('tamercenter'); }
  }

  override update(time: number, delta: number): void {
    const k = this.keys;
    if (Phaser.Input.Keyboard.JustDown(k.E) || Phaser.Input.Keyboard.JustDown(k.SPACE)) { if (!this.panelOpen && !services.ctl.locked) this.interactFirst(); }
    if (Phaser.Input.Keyboard.JustDown(k.M)) this.openUi('hub');
    let d: Dir | '' = this.panelOpen ? '' : (this.touchDir || this.tapDir); this.tapDir = '';
    // 4-direction walking only (Director): with several keys down, the most recently pressed direction wins; releasing it returns to the one still held.
    const down: Record<Dir, boolean> = { up: k.UP.isDown || k.W.isDown, down: k.DOWN.isDown || k.S.isDown, left: k.LEFT.isDown || k.A.isDown, right: k.RIGHT.isDown || k.D.isDown };
    this.pressOrder = this.pressOrder.filter((x) => down[x]); for (const x of ['up', 'down', 'left', 'right'] as Dir[]) if (down[x] && !this.pressOrder.includes(x)) this.pressOrder.push(x);
    if (!d && !this.panelOpen) d = this.pressOrder[this.pressOrder.length - 1] ?? '';
    if (d) this.route = [];
    if (!d && this.route.length && !this.panelOpen) {
      if (this.tamer.queued < 2) { const r = services.ctl.step(this.route[0]!); if (r === 'sent') { this.tamer.enqueue(services.ctl.predicted()); this.route.shift(); } else if (r !== 'throttled' && r !== 'busy') this.route = []; }
      d = '';
    }
    this.tamer.held = d; this.tamer.running = !this.panelOpen && !services.ctl.locked && (this.runHeld || k.SHIFT.isDown);
    // Real elapsed time, not Phaser's smoothed delta (the smoothing averages frame times and made walking about 7 % slow when frames are long); capped so a stall does not teleport the Tamer.
    const realDt = this.lastUpdateAt < 0 ? delta : Math.min(100, Math.max(0, time - this.lastUpdateAt)); this.lastUpdateAt = time;
    const ph0 = this.tamer.walkPhase; this.tamer.update(time, realDt);
    if (this.tamer.movedNow && Math.floor(this.tamer.walkPhase * 2) !== Math.floor(ph0 * 2)) footstep();   // ?audio=test only: a step at phase 0 and 0.5
    const px = (this.tamer.rx + 0.5) * T, py = (this.tamer.ry + 0.5) * T;
    const inRoom = !!this.room, wantKey = this.tamer.running && this.runKey ? this.runKey : inRoom && this.walk2Key ? this.walk2Key : this.walkKey; if (this.walkKey && this.sprite.texture.key !== wantKey) this.sprite.setTexture(wantKey);
    this.sprite.setScale(!inRoom ? 1 : wantKey === this.walk2Key ? ROOM_TAMER_SCALE / 2 : ROOM_TAMER_SCALE);   // Director: the Tamer reads small in the room: 1.35x there only (the 2x sheet while walking so it stays sharp; the 1x run sheet scaled up), feet stay on the tile
    this.sprite.setPosition(px, py).setFrame(this.tamer.frame(time)).setDepth(py);
    for (const n of this.paintedNpcs) n.update(px, py);
    this.cameras.main.centerOn(px, py);
    if (this.room) {   // the room: no canopies, grass, mist or minimap; stepping onto a door tile leaves (after the fade)
      if (!this.room.busy && !this.panelOpen && tcIsDoor(this.tamer.cx - this.room.ox, this.tamer.cy) && !this.tamer.isMoving) { this.room.busy = true; this.cameras.main.fadeOut(180, 0, 0, 0); this.time.delayedCall(200, () => this.leaveRoom()); }
      const n = this.roomPoint()?.id ?? ''; if (n !== this.roomNear) { this.roomNear = n; this.nearbyKey = ''; this.layoutHud(); }
      return;
    }
    this.fadeCanopies(px, py, delta);
    this.grass?.forEach((g) => g.update(time, this.tamer));
    this.mist?.update(time, this.tamer, px, py);
    this.minimap?.update(Math.round(this.tamer.rx), Math.round(this.tamer.ry), this.tamer.facing, time);
  }
}
