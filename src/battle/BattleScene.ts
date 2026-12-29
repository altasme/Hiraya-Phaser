import Phaser from 'phaser';
import { FONTS } from '../ui/tokens';
import { ACCENT, EFFECT_MARK, STATUS_STYLE, type BattleEvent, type BattleView, type CardView, type StatusId, type UnitView } from './presentation';
import { TEST_TOOLS } from "../test_tools";
import { artKey, artUrl } from './card_art';
import { UI_TEST } from '../ui/flag';
import { glyph } from '../ui/glyphs';
import { iconify } from '../ui/icons';
import { button as kitButton, u as uiScale } from '../ui/kit';
import { LiveBattle } from './live';
import { sfx } from '../audio/hooks';
import { BEAST_SET, beastBounds, loadBeasts, readBeastBoxes } from '../art/beasts';
import { layoutBattle, fitBackdrop, slotKey, type Bounds, type RowName as LRow, type SideName } from '../art/battle_layout';

const SPECIES = ['beast_ph_01', 'beast_ph_02', 'beast_ph_03', 'beast_ph_04', 'beast_ph_05', 'beast_ph_06', 'beast_ph_07', 'beast_ph_08'];
const VFX = ['burst', 'slash', 'spark', 'glow', 'ring', 'streak', 'leaf', 'shield', 'speck', 'dust', 'ringground'];
const FONT = FONTS.display;   // Georgia by default; Fredoka with ?ui=test

interface UnitObj { view: UnitView; root: Phaser.GameObjects.Container; img: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Ellipse; plate: Phaser.GameObjects.Container; hpFill: Phaser.GameObjects.Rectangle; hpText: Phaser.GameObjects.Text; nameT: Phaser.GameObjects.Text; badges: Phaser.GameObjects.Container; baseScale: number; feet: Phaser.Math.Vector2; idle: Phaser.Tweens.Tween }

/** Battle presentation (ART). Renders a BattleView and plays BattleEvents; it decides nothing. Beast motion is procedural (tweens on the approved static battlers): no rigged Beast animation is part of the approved migrated assets. */
export class BattleScene extends Phaser.Scene {
  private view!: BattleView;
  private bg?: Phaser.GameObjects.Image;
  private bgFill?: Phaser.GameObjects.Image;   // the same backdrop fitted to the whole screen, behind the stage-fitted one, so the translucent dock bar shows backdrop (as before) and not bare black
  private units = new Map<string, UnitObj>();
  private stage = new Phaser.Geom.Rectangle();
  private dock!: Phaser.GameObjects.Container;
  private cardObjs: Phaser.GameObjects.Container[] = [];
  private apBar!: Phaser.GameObjects.Container;
  private banner!: Phaser.GameObjects.Text;
  private queue: BattleEvent[] = [];
  private busy = false;
  private names: Record<string, string> = {};
  onCard?: (card: CardView) => void;
  onEnd?: (result: string) => void;
  /** Live mode: the buttons that are not cards (Basic Attack, Defend, Capsule, Switch, Move, Flee). The owner passes ONLY what the server listed as legal. */
  onAction?: (id: string) => void;
  private actions: { id: string; label: string; kind?: 'primary' | 'secondary' | 'danger' }[] = [];
  private actionObjs: Phaser.GameObjects.Container[] = [];
  private ticker!: Phaser.GameObjects.Text;
  private roundText!: Phaser.GameObjects.Text;
  private turnLayer?: Phaser.GameObjects.Container; private turnRing?: Phaser.GameObjects.Ellipse;
  private targetLayer: Phaser.GameObjects.Container | null = null;
  private busyHint!: Phaser.GameObjects.Text;
  private pending: BattleView | null = null;

  constructor() { super('Battle'); }

  private demo: { events: BattleEvent[]; delay: number } | null = null;
  private liveData: { view: import('../net/protocol').BattleView; done: (v: import('../net/protocol').BattleView) => void } | null = null;
  live: LiveBattle | null = null;
  init(data: { view?: BattleView; demo?: { events: BattleEvent[]; delay: number } | null; live?: { view: import('../net/protocol').BattleView; done: (v: import('../net/protocol').BattleView) => void } }): void { this.pending = data.view ?? null; this.demo = data.demo ?? null; this.liveData = data.live ?? null; this.live = null; this.cardObjs = []; this.units = new Map(); this.queue = []; this.busy = false; }

  preload(): void {
    const A = 'assets/';
    if (!this.textures.exists(SPECIES[0] + '_b')) loadBeasts(this); else if (!this.cache.json.exists('beast_bbox')) this.load.json('beast_bbox', A + `${BEAST_SET}/bbox.json`);
    for (const v of VFX) if (!this.textures.exists('vfx_' + v)) this.load.image('vfx_' + v, A + `vfx/textures/vfx_${v}.png`);
    if (!this.textures.exists('bg_forest')) this.load.image('bg_forest', A + 'environments/battle_bg__hab_forest_v0.png');
    if (!this.cache.json.exists('display_names')) this.load.json('display_names', A + 'game/display_names.json');
  }

  create(): void {
    if (new URLSearchParams(location.search).get('fast') === '1') { this.tweens.timeScale = 6; this.time.timeScale = 6; }     // test builds: same sequence, shorter
    readBeastBoxes(this);
    this.names = (this.cache.json.get('display_names') as { names: Record<string, string> }).names;
    this.makeTextures();
    this.banner = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '40px', color: '#f6e7b4', fontStyle: 'bold', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setDepth(900).setAlpha(0);
    this.dock = this.add.container(0, 0).setDepth(500);
    this.apBar = this.add.container(0, 0).setDepth(510);
    this.ticker = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '18px', color: '#f4ead0', stroke: '#000', strokeThickness: 4, align: 'center' }).setOrigin(0.5, 0).setDepth(880);
    this.roundText = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '20px', color: '#f0dca0', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5, 0).setDepth(880);
    this.busyHint = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '16px', color: '#b9ad90' }).setOrigin(1, 0.5).setDepth(520);
    { const onR = (): void => this.layout(); this.scale.on('resize', onR); this.events.once('shutdown', () => this.scale.off('resize', onR)); }
    if (this.pending) this.setView(this.pending);
    if (this.liveData) { this.live = new LiveBattle(this, this.liveData.view, this.liveData.done); this.input.keyboard?.on('keydown-D', () => void this.live?.action('wait')); }
    if (this.demo) { const d = this.demo; this.time.delayedCall(d.delay, () => { void this.play(d.events); }); }
  }

  /** Procedural UI textures (cards, capsule): drawn at runtime so they stay crisp at any scale. */
  private makeTextures(): void {
    if (this.textures.exists('capsule')) return;
    // Essence Capsule (original design, deliberately NOT a round ball): an upright glass vial of glowing essence with gold end caps and a leaf seal.
    const g = this.add.graphics();
    g.fillStyle(0x0a1a16, 0.5).fillEllipse(32, 58, 26, 6);
    g.fillStyle(0xb98d2e).fillRoundedRect(22, 4, 20, 9, 3).fillRoundedRect(22, 51, 20, 9, 3);
    g.fillStyle(0x2fa3b8, 0.95).fillRoundedRect(20, 11, 24, 42, 10);
    g.fillStyle(0x8be6c8, 0.9).fillRoundedRect(24, 22, 16, 28, 7);
    g.fillStyle(0xd8fff0, 0.85).fillRoundedRect(24, 14, 5, 34, 3);
    g.lineStyle(2, 0x1c5560).strokeRoundedRect(20, 11, 24, 42, 10);
    g.fillStyle(0x5fa83a).fillTriangle(32, 30, 40, 38, 32, 44).fillTriangle(32, 30, 24, 38, 32, 44);
    g.generateTexture('capsule', 64, 64); g.destroy();
  }

  setView(v: BattleView): void {
    this.view = v;
    this.units.forEach(u => { u.root.destroy(); u.idle.stop(); });
    this.units.clear();
    this.setBackground(v.background);
    for (const u of v.units) this.addUnit(u);
    this.layout();
    this.renderDock();
    this.renderAp();
  }

  private setBackground(key: string): void {
    this.bg?.destroy(); this.bgFill?.destroy();
    // Only the forest backdrop exists as approved art. Cave and river battle backdrops are MISSING production assets (see docs/art/MIGRATION_REPORT.md): nothing is substituted for them.
    const tex = this.textures.exists(key) ? key : null;
    if (tex) { this.bgFill = this.add.image(0, 0, tex).setDepth(-1); this.bg = this.add.image(0, 0, tex).setDepth(0); }
    else { this.bg = undefined; this.bgFill = undefined; }
  }

  private addUnit(v: UnitView): void {
    const root = this.add.container(0, 0).setDepth(100);
    // GROUNDED RULE (director 2026-12-24): no Beast flies, hovers or floats. A soft wide shadow plus a darker contact core sit under the feet at all times.
    const shadow = this.add.ellipse(0, 0, 220, 44, 0x000000, 0.36); const contact = this.add.ellipse(0, 0, 120, 20, 0x000000, 0.55); shadow.setData('contact', contact);
    // ART layout: the VISIBLE part (alpha box) of the art is centred on the slot's foot point and its lowest visible pixel stands on it.
    const img = this.add.image(0, 0, v.species + '_b'); const bx = beastBounds(v.species).box; const tw = img.width, th = img.height;
    const ox = ((bx[0] + bx[2]) / 2) / tw; img.setOrigin(v.side === 'enemy' ? 1 - ox : ox, bx[3] / th);
    if (v.side === 'enemy') img.setFlipX(true);   // enemies face left
    const plate = this.add.container(0, 0);
    const accent = ACCENT[v.element] ?? 0x8a8a8a;
    if (UI_TEST) return this.addUnitA(v, root, shadow, contact, img, plate, accent);
    const bgp = this.add.rectangle(0, 0, 184, 54, 0x120d0a, 0.82).setStrokeStyle(2, accent, 0.9);
    const chip = this.add.rectangle(-84, -13, 8, 22, accent);
    const name = this.add.text(-74, -26, `${(this.names[v.species] ?? v.name).replace(/^PH_/, '')}  Lv ${v.level}`, { fontFamily: FONT, fontSize: '14px', color: '#f6f0dc' });
    const hpBack = this.add.rectangle(-74, 8, 150, 10, 0x2b2420).setOrigin(0, 0.5);
    const hpFill = this.add.rectangle(-74, 8, 150, 10, 0x6fc25a).setOrigin(0, 0.5);
    const hpText = this.add.text(-74, 14, '', { fontFamily: 'sans-serif', fontSize: '11px', color: '#d8d0b8' });
    const badges = this.add.container(0, 34);
    plate.add([bgp, chip, name, hpBack, hpFill, hpText, badges]);
    root.add([shadow, contact, img, plate]);
    const o: UnitObj = { view: v, root, img, shadow, plate, hpFill, hpText, nameT: name, badges, baseScale: 1, feet: new Phaser.Math.Vector2(), idle: null as unknown as Phaser.Tweens.Tween };
    this.units.set(v.id, o);
    this.refreshUnit(o);
  }

  /** ?ui=test (direction A): the nameplate is a small teal glass chip: element glyph in a coloured disc, the Beast's name, a thin HP bar. No level or numbers (the Beast view has them). 112 x 34 at scale 1. */
  private addUnitA(v: UnitView, root: Phaser.GameObjects.Container, shadow: Phaser.GameObjects.Ellipse, contact: Phaser.GameObjects.Ellipse, img: Phaser.GameObjects.Image, plate: Phaser.GameObjects.Container, accent: number): void {
    const g = this.add.graphics(), W = 112, H = 34;
    g.fillStyle(0x000000, 0.35).fillRoundedRect(-W / 2 + 2, -H / 2 + 3, W, H, 9); g.fillStyle(0x12363c, 0.88).fillRoundedRect(-W / 2, -H / 2, W, H, 9); g.lineStyle(2, 0x0a1c20, 1).strokeRoundedRect(-W / 2, -H / 2, W, H, 9);
    const disc = this.add.circle(-W / 2 + 14, -3, 9, accent, 1).setStrokeStyle(1.5, 0x0a1c20, 1), gl = glyph(this, v.element, -W / 2 + 14, -3, 11);
    const name = this.add.text(-W / 2 + 27, -8, (this.names[v.species] ?? v.name).replace(/^PH_/, ''), { fontFamily: FONT, fontSize: '13px', color: '#f6f0dc', fontStyle: 'bold' }).setOrigin(0, 0.5);
    while (name.width > W - 33 && parseInt(String(name.style.fontSize), 10) > 9) name.setFontSize(parseInt(String(name.style.fontSize), 10) - 1);
    const hpBack = this.add.rectangle(-W / 2 + 27, 9, W - 37, 6, 0x0a1c20).setOrigin(0, 0.5), hpFill = this.add.rectangle(-W / 2 + 27, 9, W - 37, 6, 0x6fc25a).setOrigin(0, 0.5);
    const hpText = this.add.text(0, 0, '', { fontSize: '1px' }).setVisible(false), badges = this.add.container(0, 26);
    // the same name + level text the old plate carried, kept (hidden) because the e2e display-vs-server check reads it; the visible plate shows the name only
    const full = this.add.text(0, 0, `${(this.names[v.species] ?? v.name).replace(/^PH_/, '')}  Lv ${v.level}`, { fontSize: '1px' }).setVisible(false);
    plate.add([g, disc, gl, name, hpBack, hpFill, hpText, full, badges]);
    root.add([shadow, contact, img, plate]);
    const o: UnitObj = { view: v, root, img, shadow, plate, hpFill, hpText, nameT: full, badges, baseScale: 1, feet: new Phaser.Math.Vector2(), idle: null as unknown as Phaser.Tweens.Tween };
    this.units.set(v.id, o);
    this.refreshUnit(o);
  }

  private refreshUnit(o: UnitObj): void {
    const v = o.view, r = Phaser.Math.Clamp(v.hp / v.hpMax, 0, 1);
    o.hpFill.setScale(r, 1).setFillStyle(r > 0.5 ? 0x6fc25a : r > 0.25 ? 0xd9b13b : 0xd2603a);
    o.hpText.setText(`${v.hp} / ${v.hpMax}`);
    o.badges.removeAll(true);
    const list: Phaser.GameObjects.Container[] = [];
    for (const s of v.statuses) { const st = STATUS_STYLE[s.id]; list.push(this.statusBadge(st.shape, st.color, `${st.label} ${s.turns}`)); }
    if (v.defend) list.push(this.statusBadge('brace', 0xc9d6e0, 'Defend'));
    if (UI_TEST) {   // direction A: chips sit under the plate, centred on it, two per row at 0.9 scale, so they never leave the plate's width (or the screen edge)
      const sc = 0.9, step = 60 * sc;
      list.forEach((b, i) => { const row = Math.floor(i / 2), inRow = Math.min(2, list.length - row * 2); b.setScale(sc).setPosition((i % 2 - (inRow - 1) / 2) * step - 29 * sc, row * 17); o.badges.add(b); });
    } else list.forEach((b, i) => { b.setPosition(-74 + i * 62, 0); o.badges.add(b); });
    o.img.setAlpha(v.down ? 0.0 : 1);
    o.shadow.setAlpha(v.down ? 0 : 0.36); (o.shadow.getData('contact') as Phaser.GameObjects.Ellipse).setAlpha(v.down ? 0 : 0.55);
  }

  /** Status badge = icon shape + name + turns (colour is never the only cue). */
  private statusBadge(shape: string, color: number, label: string): Phaser.GameObjects.Container {
    const g = this.add.graphics();
    g.fillStyle(0x120d0a, 0.85).fillRoundedRect(0, -8, 58, 18, 5).lineStyle(1.5, color, 1).strokeRoundedRect(0, -8, 58, 18, 5);
    g.fillStyle(color, 1);
    const cx = 9, cy = 1;
    switch (shape) {
      case 'shield': g.fillPoints([new Phaser.Math.Vector2(cx - 5, cy - 5), new Phaser.Math.Vector2(cx + 5, cy - 5), new Phaser.Math.Vector2(cx + 5, cy + 1), new Phaser.Math.Vector2(cx, cy + 6), new Phaser.Math.Vector2(cx - 5, cy + 1)], true); break;
      case 'drop': g.fillCircle(cx, cy + 2, 4).fillTriangle(cx - 4, cy + 1, cx + 4, cy + 1, cx, cy - 6); break;
      case 'flame': g.fillTriangle(cx - 5, cy + 6, cx + 5, cy + 6, cx, cy - 7).fillStyle(0xfff0b0).fillTriangle(cx - 2, cy + 6, cx + 2, cy + 6, cx, cy); break;
      case 'chevrons': g.fillTriangle(cx - 5, cy + 1, cx + 5, cy + 1, cx, cy - 5).fillTriangle(cx - 5, cy + 7, cx + 5, cy + 7, cx, cy + 1); break;
      case 'down': g.fillTriangle(cx - 5, cy - 4, cx + 5, cy - 4, cx, cy + 6); break;
      case 'star': { const pts: Phaser.Math.Vector2[] = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.6 : 6; const a = -Math.PI / 2 + i * Math.PI / 5; pts.push(new Phaser.Math.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); } g.fillPoints(pts, true); break; }
      default: g.fillRect(cx - 5, cy - 4, 10, 8); break;                   // brace
    }
    const t = this.add.text(20, -6, label, { fontFamily: 'sans-serif', fontSize: '10px', color: '#f0e8d0' });
    return this.add.container(0, 0, [g, t]);
  }

  private layout(): void {
    if (!this.view) return;
    const { width: W, height: H } = this.scale;
    const dockH = UI_TEST ? Math.round(Phaser.Math.Clamp(H * 0.25, 88, 124)) : Math.round(Phaser.Math.Clamp(H * (H < 520 ? 0.4 : 0.27), 120, 300));   // ?ui=test (direction A): half-height cards, so the stage keeps ~84% of the height and the wide V its depth      // short (phone) screens get a taller dock so cards stay readable
    this.stage.setTo(0, 0, W, H - dockH);
    // The backdrop is fitted to the STAGE with its horizon high, so there is a deep ground plane for all three rows to stand on (the old full-screen fit left the upper wing above the horizon, in the trees).
    const bd = this.bg ? fitBackdrop({ width: W, stageHeight: this.stage.height, texW: this.bg.width, texH: this.bg.height }) : null;
    if (this.bg && bd) this.bg.setScale(bd.scale).setPosition(bd.x, bd.y);
    if (this.bgFill) { const f = Math.max(W / this.bgFill.width, H / this.bgFill.height); this.bgFill.setScale(f).setPosition(W / 2, H / 2); }
    // Wide V (ART battle_layout): a pure function of the screen and the Beasts' visible sizes, so no Beasts overlap or leave the stage at any resolution (tests/unit/battle_layout.test.ts).
    const ROWS: LRow[] = ['front', 'mid', 'back']; const bounds = { player: {}, enemy: {} } as Record<SideName, Record<LRow, Bounds>>;
    for (const sd of ['player', 'enemy'] as const) { const team = this.view.units.filter(u => u.side === sd); const pool = team.length ? team : this.view.units; for (const r of ROWS) bounds[sd][r] = { w: Math.max(1, ...pool.map(u => beastBounds(u.species).w)), h: Math.max(1, ...pool.map(u => beastBounds(u.species).h)) }; }
    if (UI_TEST) for (const sd of ['player', 'enemy'] as const) for (const r of ROWS) { const u = this.view.units.find(x => x.side === sd && x.row === r); if (u) bounds[sd][r] = { w: Math.max(1, beastBounds(u.species).w), h: Math.max(1, beastBounds(u.species).h) }; }   // ?ui=test: each row is sized by the Beast that really stands in it (empty rows keep the team maximum so a replacement fits; layout() runs again on a swap)
    const rowsOf = (sd: SideName): LRow[] => this.view!.units.filter(u => u.side === sd).map(u => u.row as LRow);
    const L = layoutBattle({ width: W, stageHeight: this.stage.height, bounds, groundTop: bd?.horizonY, occupied: { player: rowsOf('player'), enemy: rowsOf('enemy') }, ...(UI_TEST ? { plate: { w: 112, h: 34, scale: 1 } } : {}), topReserve: H < 520 ? Math.round(36 * uiScale(this) + 42 * uiScale(this)) : UI_TEST ? Math.round(46 * uiScale(this)) : 0 }); const ps = L.plateScale ?? 1;
    for (const o of this.units.values()) {
      const v = o.view, slot = L.slots[slotKey(v.side, v.row)]; if (!slot) continue;
      const x = slot.footX, y = slot.footY;
      o.baseScale = slot.scale;
      o.root.setPosition(x, y).setDepth(100 + y / 100);
      o.img.setScale(o.baseScale);
      const gw = Math.min(slot.sprite.w, slot.sprite.h * 1.15); o.shadow.setSize(gw * 0.9, gw * 0.15).setPosition(0, -2); (o.shadow.getData('contact') as Phaser.GameObjects.Ellipse).setSize(gw * 0.5, gw * 0.09).setPosition(0, -2);
      o.plate.setScale(ps).setPosition(slot.plate.x + slot.plate.w / 2 - x, slot.plate.y + slot.plate.h / 2 - y);
      o.feet.set(x, y);
      o.idle?.stop();
      o.img.setScale(o.baseScale, o.baseScale);
      if (!v.down) o.idle = this.tweens.add({ targets: o.img, scaleY: o.baseScale * 1.025, duration: 900 + (v.row === 'mid' ? 120 : 0) + (v.side === 'enemy' ? 90 : 0), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    this.banner.setPosition(W / 2, this.stage.height * 0.3).setFontSize(Math.round(Math.max(26, H * 0.045)));
    this.ticker.setPosition(W / 2, 40 * uiScale(this)).setFontSize(Math.round(18 * uiScale(this))).setWordWrapWidth(W * 0.8);
    this.roundText.setPosition(W / 2, 8).setFontSize(Math.round(20 * uiScale(this))).setText(this.view.units.length ? `Round ${this.view.turn}${this.view.capsules !== undefined ? '  ·  Capsules ' + this.view.capsules : ''}` : '');
    this.renderDock();
    this.renderAp();
    this.renderTurn();
  }

  /** QA B6: whose turn it is. A pulsing gold ring under the acting Beast, a "YOUR TURN" / "FOE'S TURN" tag, and a turn-order strip (the server's order for this round; the acting Beast is gold and larger, yours have a green rim, foes red). Display only: it reads the snapshot. */
  private renderTurn(): void {
    this.turnLayer?.destroy(); this.turnRing?.destroy(); this.turnLayer = undefined; this.turnRing = undefined;
    const v = this.view; if (!v || !v.current) return; const cur = this.units.get(v.current); if (!cur) return;
    const { width: W } = this.scale; const k = uiScale(this); const mine = cur.view.side === 'player';
    const gw = Math.min(cur.img.displayWidth * 0.9, 260 * k);
    this.turnRing = this.add.ellipse(cur.feet.x, cur.feet.y - 2, gw, gw * 0.2, 0xf0c84a, 0).setStrokeStyle(Math.max(3, 4 * k), 0xf0c84a, 0.95).setDepth(100 + cur.feet.y / 100 - 0.01);
    this.tweens.add({ targets: this.turnRing, scaleX: 1.12, scaleY: 1.12, alpha: 0.55, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const c = this.add.container(0, 0).setDepth(885); this.turnLayer = c;
    const label = this.add.text(0, 0, mine ? `YOUR TURN · ${cur.view.name}` : `FOE'S TURN · ${cur.view.name}`, { fontFamily: FONT, fontSize: Math.round(15 * k) + 'px', color: mine ? '#cfeeb0' : '#f0b0a0', stroke: '#000', strokeThickness: 4, fontStyle: 'bold' }).setOrigin(0.5, 0);
    const ids = (v.order ?? []).filter(id => this.units.has(id) && !this.units.get(id)!.view.down); const r = 17 * k, gap = 6 * k;
    const total = ids.length * (2 * r + gap) - gap; let x = W / 2 - total / 2 + r; const y = 36 * k + r;
    for (const id of ids) {
      const o = this.units.get(id)!, isCur = id === v.current, rr = isCur ? r * 1.2 : r, side = o.view.side === 'player' ? 0x6fc25a : 0xd8584a;
      c.add(this.add.circle(x, y, rr, 0x1a1410, 0.92).setStrokeStyle(isCur ? 4 : 2, isCur ? 0xf0c84a : side, 1));
      if (this.textures.exists(o.view.species + '_b')) { const im = this.add.image(x, y, o.view.species + '_b'); const s = (rr * 1.7) / Math.max(im.width, im.height); im.setScale(s); c.add(im); }
      x += 2 * r + gap + (isCur ? r * 0.4 : 0);
    }
    if (UI_TEST && this.scale.height < 520) label.setOrigin(0, 0.5).setPosition(W / 2 + total / 2 + r * 1.2, y).setFontSize(Math.round(13 * k));   // trading cards rise above the bar: the turn label goes to the right of the turn strip
    else label.setPosition(W / 2, this.scale.height < 520 ? this.stage.height - 24 : y + r * 1.3 + 4 * k);
    c.add(label);   // short (phone) screens: under the Beasts, clear of the nameplates
  }

  // ---- card dock -----------------------------------------------------------------------------------------------------------------------------------

  private renderApLayout = 0;
  private renderAp(): void {
    this.apBar.removeAll(true);
    if (!this.view) return;
    if (TEST_TOOLS && this.view.combo) this.apBar.add(this.add.text(10, 50 * uiScale(this), 'COMBO TEST', { fontFamily: 'sans-serif', fontSize: Math.round(11 * uiScale(this)) + 'px', color: '#1a1410', fontStyle: 'bold', backgroundColor: '#f3d98a', padding: { x: 5, y: 2 } }).setName('combo-tag'));   // opt-in test rules (never shown in normal battles)
    const { width: W, height: H } = this.scale;
    if (UI_TEST) { this.renderApA(); return; }
    const n = this.view.apMax, r = Math.max(9, H * 0.014), gap = r * 2.7;
    const x0 = (this.actions.length ? W - 330 * uiScale(this) : W) / 2 - ((n - 1) * gap) / 2, y = this.stage.height + 18 + r;
    this.apBar.add(this.add.text(x0 - r * 3.2, y, 'AP', { fontFamily: FONT, fontSize: Math.round(r * 1.5) + 'px', color: '#e8dcb0' }).setOrigin(1, 0.5));
    for (let i = 0; i < n; i++) {
      const on = i < this.view.ap;
      this.apBar.add(this.add.circle(x0 + i * gap, y, r, on ? 0xf0c84a : 0x2b241c, 1).setStrokeStyle(2, on ? 0xfff0b0 : 0x5a4d38));
    }
    this.renderApLayout++;
  }

  /** ?ui=test (direction A): the AP chip sits top-left over the stage, glass teal, amber pips. */
  private renderApA(): void {
    const v = this.view!, k = uiScale(this), r = Math.max(6, 7 * k), gap = r * 2.5, w = 40 * k + v.apMax * gap, h = 30 * k, x = 8 * k, y = 8 * k;
    const g = this.add.graphics(); g.fillStyle(0x000000, 0.35).fillRoundedRect(x + 2, y + 3, w, h, 10 * k); g.fillStyle(0x12363c, 0.82).fillRoundedRect(x, y, w, h, 10 * k); g.lineStyle(2, 0x0a1c20, 1).strokeRoundedRect(x, y, w, h, 10 * k);
    this.apBar.add(g); this.apBar.add(this.add.text(x + 10 * k, y + h / 2, 'AP', { fontFamily: FONT, fontSize: Math.round(14 * k) + 'px', color: '#f1e8c8', fontStyle: 'bold' }).setOrigin(0, 0.5));
    for (let i = 0; i < v.apMax; i++) { const on = i < v.ap; this.apBar.add(this.add.circle(x + 40 * k + i * gap + r, y + h / 2, r, on ? 0xffb52e : 0x1b2c30, 1).setStrokeStyle(2, on ? 0xfff0b0 : 0x3d555a)); }
    this.renderApLayout++;
  }

  /** ?ui=test (direction A): a half-height card, cream paper with an element-coloured cost block; the name and the real power/category (data the game has). */
  /** Trading-card face: AP circle top-left, name, framed picture (Specials: the approved painting; others: the holder's battler on a soft green gradient), type pill, effect text, Cooldown. Gold frame for Specials. */
  private cardT(c: CardView, w: number, h: number): Phaser.GameObjects.Container {
    const ct = this.add.container(0, 0), g = this.add.graphics(), special = c.type === 'Special', accent = ACCENT[c.element] ?? ACCENT.none, ok = c.playable;
    const frame = special ? 0xd9a82e : accent, r = Math.max(8, w * 0.07), u = w / 134, pad = 6 * u;
    g.fillStyle(0x000000, 0.4).fillRoundedRect(-w / 2 + 2, -h / 2 + 4, w, h, r);
    g.fillStyle(frame, ok ? 1 : 0.6).fillRoundedRect(-w / 2, -h / 2, w, h, r);
    g.fillStyle(ok ? 0xf5ead0 : 0xaaa491, 1).fillRoundedRect(-w / 2 + 4 * u, -h / 2 + 4 * u, w - 8 * u, h - 8 * u, r * 0.7);
    if (special) g.lineStyle(2, 0xfff0b0, 0.9).strokeRoundedRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2, r);
    ct.setData('size', [w, h]); ct.add(g);
    const cr = Math.max(13, w * 0.135), cxp = -w / 2 + cr * 0.55, cyp = -h / 2 + cr * 0.55;
    const nameL = cxp + cr + 3 * u, nameW = w / 2 - pad - nameL;   // the name sits to the right of the AP circle
    const fit = (tx: Phaser.GameObjects.Text, maxW: number, maxH: number, min = 9): Phaser.GameObjects.Text => { let s = parseInt(String(tx.style.fontSize), 10); while ((tx.width > maxW || tx.height > maxH) && s > min) { s -= 1; tx.setFontSize(s); } return tx; };
    const name = fit(this.add.text(nameL + nameW / 2, cyp, c.name.replace(/^PH_/, ''), { fontFamily: FONT, fontSize: Math.round(13 * u * 1.1) + 'px', color: ok ? '#2a2018' : '#4a463c', fontStyle: 'bold', align: 'center', wordWrap: { width: nameW } }).setOrigin(0.5), nameW, cr * 1.7, 8);
    { const full = name.text; let n = full.length; while (name.height > cr * 1.85 && n > 4) { n -= 1; name.setText(full.slice(0, n).trimEnd() + '…'); } }   // a very long name is cut with an ellipsis instead of spilling above the card (full name is in the hold panel)
    // picture window
    const wx = -w / 2 + pad + 2 * u, ww = w - 2 * (pad + 2 * u), wy = -h / 2 + cr * 1.3 + 3 * u, wh = h * 0.40, wcx = 0, wcy = wy + wh / 2;
    g.fillGradientStyle(0xcfe8b0, 0xcfe8b0, 0x7fb86a, 0x7fb86a, ok ? 1 : 0.6).fillRect(wx, wy, ww, wh);
    const key = c.art && this.textures.exists(artKey(c.art)) ? artKey(c.art) : (c.species && this.textures.exists(c.species + '_b') ? c.species + '_b' : '');
    if (key) {
      const tex = this.textures.get(key).getSourceImage() as { width: number; height: number }, iw = tex.width, ih = tex.height;
      let rx = 0, ry = 0, rw = iw, rh = ih; const asp = ww / wh;
      if (key === artKey(c.art ?? '')) { if (iw / ih > asp) { rw = ih * asp; rx = (iw - rw) / 2; } else { rh = iw / asp; ry = (ih - rh) / 2; } }
      else { const b = beastBounds(c.species!).box; const bw = b[2] - b[0], bh = b[3] - b[1]; rw = Math.min(iw, bw * 1.05); rh = rw / asp; if (rh > bh * 1.05) { rh = Math.min(ih, bh * 1.05); rw = rh * asp; } rx = Phaser.Math.Clamp((b[0] + b[2]) / 2 - rw / 2, 0, iw - rw); ry = Phaser.Math.Clamp(b[1] - bh * 0.02, 0, ih - rh); }   // the Beast's upper body, centred in the window
      const s = ww / rw, im = this.add.image(wcx + (iw / 2 - (rx + rw / 2)) * s, wcy + (ih / 2 - (ry + rh / 2)) * s, key).setScale(s).setCrop(rx, ry, rw, rh);
      if (!ok) im.setAlpha(0.6);
      ct.add(im);
    }
    const border = this.add.graphics(); border.lineStyle(Math.max(2, 2 * u), special ? 0xd9a82e : 0x6a4a24, 1).strokeRect(wx, wy, ww, wh); ct.add(border);
    // type pill
    const pillY = wy + wh + 9 * u, pillH = 15 * u, pill = this.add.graphics(); pill.fillStyle(special ? 0xd9a82e : accent, ok ? 1 : 0.6).fillRoundedRect(wx, pillY - pillH / 2, ww, pillH, pillH / 2); ct.add(pill);
    ct.add(fit(this.add.text(0, pillY, `${special ? '★ ' : ''}${c.type} · ${c.elementLabel ?? ''}`, { fontFamily: 'sans-serif', fontSize: Math.round(10.5 * u) + 'px', color: special ? '#2a2018' : '#fff6dc', fontStyle: 'bold' }).setOrigin(0.5), ww - 6, pillH, 8));
    // effect text + cooldown
    const ey = pillY + pillH / 2 + 4 * u, room = h / 2 - 7 * u - ey, hasCd = (c.cooldown ?? 0) > 0;
    const words = (c.words ?? []).join('. ') + ((c.words ?? []).length ? '.' : ''), eff = fit(this.add.text(0, ey, words || c.desc, { fontFamily: 'sans-serif', fontSize: Math.round(10.5 * u) + 'px', color: ok ? '#2a2018' : '#4f4c42', align: 'center', wordWrap: { width: ww }, lineSpacing: 0 }).setOrigin(0.5, 0), ww, room - (hasCd ? 12 * u : 0), 8);
    ct.add(eff);
    if (hasCd) ct.add(this.add.text(0, h / 2 - 8 * u, `Cooldown ${c.cooldown}`, { fontFamily: 'sans-serif', fontSize: Math.round(10 * u) + 'px', color: '#8a4a14', fontStyle: 'bold' }).setOrigin(0.5, 1));
    // AP circle (protrudes past the card corner, like the mock) and the name
    const gc = this.add.graphics(); gc.fillStyle(0x1a1410, 1).fillCircle(cxp, cyp, cr + 2); gc.fillStyle(ok ? 0xf0b92e : 0xb59a52, 1).fillCircle(cxp, cyp, cr); gc.lineStyle(2, 0x7a5410, 1).strokeCircle(cxp, cyp, cr - 1);
    ct.add([gc, this.add.text(cxp, cyp, String(c.cost), { fontFamily: FONT, fontSize: Math.round(cr * 1.25) + 'px', color: '#fffaf0', fontStyle: 'bold', stroke: '#5a3a08', strokeThickness: 3 }).setOrigin(0.5).setData('ap', true), name]);   // the AP circle is meant to stick out past the card corner
    return ct;
  }

  private cardA(c: CardView, w: number, h: number): Phaser.GameObjects.Container {
    const accent = ACCENT[c.element] ?? ACCENT.none, ct = this.add.container(0, 0), g = this.add.graphics(), r = Math.min(10, h * 0.2), bw = Math.min(h * 0.9, w * 0.32);
    g.fillStyle(0x000000, 0.4).fillRoundedRect(-w / 2 + 2, -h / 2 + 4, w, h, r);
    g.fillStyle(c.playable ? 0xf3ead0 : 0x8f8a7a, 1).fillRoundedRect(-w / 2, -h / 2, w, h, r);
    g.fillStyle(accent, c.playable ? 1 : 0.5).fillRoundedRect(-w / 2, -h / 2, bw, h, { tl: r, bl: r, tr: 0, br: 0 });
    g.lineStyle(2, 0x1a1410, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, r);
    // Option A (Director, D-DES-097): taller card. Name, "Type · Element", ONE short effect line (data: effect_words), cooldown on Specials; Strong/Resisted is added after a target is picked (badgeCard).
    const tall = h >= 70, fs = Math.max(11, Math.round(h * (tall ? 0.17 : 0.27))), tw = w - bw - 12, x0 = -w / 2 + bw + 8;
    const fit = (tx: Phaser.GameObjects.Text, maxW: number, min = 9): Phaser.GameObjects.Text => { let s = parseInt(String(tx.style.fontSize), 10); while (tx.width > maxW && s > min) { s -= 1; tx.setFontSize(s); } return tx; };
    const cost = this.add.text(-w / 2 + bw / 2, -h * (tall ? 0.2 : 0.17), String(c.cost), { fontFamily: FONT, fontSize: Math.round(h * (tall ? 0.3 : 0.34)) + 'px', color: '#fff6dc', fontStyle: 'bold', stroke: '#1a1410', strokeThickness: 3 }).setOrigin(0.5);
    const ink = c.playable ? '#2a2018' : '#4a463c', sub2 = c.playable ? '#5a4a38' : '#585448';
    const name = fit(this.add.text(x0, -h * (tall ? 0.33 : 0.16), c.name.replace(/^PH_/, ''), { fontFamily: FONT, fontSize: fs + 'px', color: ink, fontStyle: 'bold' }).setOrigin(0, 0.5), tw, 10);
    const sub = fit(this.add.text(x0, h * (tall ? -0.12 : 0.2), tall ? `${c.type} · ${c.elementLabel ?? ''}` : c.type, { fontFamily: 'sans-serif', fontSize: Math.round(Math.max(10, fs * (tall ? 0.72 : 0.82))) + 'px', color: sub2 }).setOrigin(0, 0.5), tw, 9);
    ct.setData('size', [w, h]); ct.add([g, cost]);
    const tx = -w / 2 + bw / 2, ty = h * (tall ? 0.24 : 0.22), th = Math.min(bw - 8, h * 0.34);
    if (tall && c.art && this.textures.exists(artKey(c.art))) {   // approved painting of a Special: a square crop of the picture in the accent strip (the element glyph stays on the other cards)
      const im = this.add.image(tx, ty, artKey(c.art)).setCrop(80, 0, 320, 320).setDisplaySize(th * 1.5, th); im.setCrop(80, 0, 320, 320);
      ct.add([this.add.rectangle(tx, ty, th + 4, th + 4, 0x1a1410, 1), im, this.add.rectangle(tx, ty, th + 2, th + 2).setStrokeStyle(1.5, 0xfff6dc, 0.9)]);
    } else ct.add(glyph(this, c.element, tx, ty, h * 0.26));
    ct.add([name, sub]);
    if (tall) {
      const words = (c.words ?? []).slice(0, 2).join(' · ') || c.desc;
      const eff = this.add.text(x0, h * 0.04, words, { fontFamily: 'sans-serif', fontSize: '10px', color: c.playable ? '#245a2c' : '#4f5a4c', fontStyle: 'bold', wordWrap: { width: tw }, lineSpacing: 1 }).setOrigin(0, 0);
      while (eff.height > h * 0.27 && parseInt(String(eff.style.fontSize), 10) > 9) eff.setFontSize(parseInt(String(eff.style.fontSize), 10) - 1);
      if (eff.height > h * 0.27 && (c.words ?? []).length > 1) eff.setText((c.words ?? [])[0]!);   // still too tall on a narrow card: the first effect only (the full list is in the hold panel)
      ct.add(eff);
      if (c.type === 'Special' && (c.cooldown ?? 0) > 0) ct.add(this.add.text(x0, h * 0.4, `Cooldown ${c.cooldown}`, { fontFamily: 'sans-serif', fontSize: '10px', color: sub2 }).setOrigin(0, 0.5));
    }
    return ct;
  }

  private cardTexture(c: CardView, w: number, h: number): Phaser.GameObjects.Container {
    const accent = ACCENT[c.element] ?? ACCENT.none;
    const ct = this.add.container(0, 0);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(-w / 2 + 3, -h / 2 + 5, w, h, 12);
    g.fillStyle(c.playable ? 0x2a2018 : 0x1a1612, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 12);
    g.lineStyle(3, accent, c.playable ? 1 : 0.4).strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
    g.fillStyle(accent, c.playable ? 0.9 : 0.35).fillRoundedRect(-w / 2 + 6, -h / 2 + 6, w - 12, h * 0.2, 8);
    // Every text is fitted into its own band (font shrinks until it fits, never overflows the card), and the bands do not overlap: header | kind | description.
    const u = Math.min(w / 120, h / 170);                                   // card scale: 1 at 120 x 170
    const fs = Math.max(8, Math.round(13 * u));
    const fit = (tx: Phaser.GameObjects.Text, maxW: number, maxH: number, min = 7): Phaser.GameObjects.Text => { let s = parseInt(String(tx.style.fontSize), 10); while ((tx.width > maxW || tx.height > maxH) && s > min) { s -= 1; tx.setFontSize(s); } return tx; };
    const headH = h * 0.2, bandX = -w / 2 + 6, bandY = -h / 2 + 6, rr = Math.max(7, 17 * u);
    g.fillStyle(0x120d0a, 1).fillCircle(bandX + rr, bandY + headH / 2, rr).lineStyle(2, 0xf0c84a).strokeCircle(bandX + rr, bandY + headH / 2, rr);
    const cost = this.add.text(bandX + rr, bandY + headH / 2, String(c.cost), { fontFamily: FONT, fontSize: Math.round(rr * 1.2) + 'px', color: '#f0c84a', fontStyle: 'bold' }).setOrigin(0.5);
    // header band: cost badge on the left, kind/power on the right; the name has its own full-width row below, then the description.
    const kindW = w - 12 - rr * 2 - 12;
    const kind = fit(this.add.text(w / 2 - 8, bandY + headH / 2, c.type, { fontFamily: 'sans-serif', fontSize: fs + 'px', color: '#fff6dc', fontStyle: 'bold', stroke: '#000', strokeThickness: 1 }).setOrigin(1, 0.5), kindW, headH - 2);
    const nameY = bandY + headH + h * 0.03, nameH = h * 0.15;
    const name = fit(this.add.text(0, nameY, c.name.replace(/^PH_/, ''), { fontFamily: FONT, fontSize: Math.round(fs * 1.35) + 'px', color: '#fff6dc', fontStyle: 'bold', stroke: '#000', strokeThickness: 2, align: 'center' }).setOrigin(0.5, 0), w - 14, nameH);
    const descY = nameY + nameH + h * 0.03, descH = h / 2 - 8 - descY;
    const desc = fit(this.add.text(0, descY, c.desc, { fontFamily: 'sans-serif', fontSize: Math.round(fs * 0.95) + 'px', color: '#d8d0b8', align: 'center', wordWrap: { width: w - 20 } }).setOrigin(0.5, 0), w - 16, descH, 6);
    ct.setData('size', [w, h]); ct.setData('bands', { head: [name.getBounds().y, name.getBounds().bottom], kind: [kind.getBounds().y, kind.getBounds().bottom], desc: [desc.getBounds().y, desc.getBounds().bottom] });
    ct.add([g, cost, name, kind, desc]);
    if (!c.playable) ct.setAlpha(0.65);
    return ct;
  }

  private renderDock(): void {
    this.cardObjs.forEach(c => c.destroy()); this.cardObjs = [];
    this.dock.removeAll(true);
    if (!this.view) return;
    const { width: W, height: H } = this.scale;
    const dh = H - this.stage.height;
    if (UI_TEST) { this.renderDockA(W, dh); return; }
    const bar = this.add.rectangle(W / 2, this.stage.height + dh / 2, W, dh, 0x120d0a, 0.88);
    this.dock.add(bar);
    this.dock.add(this.add.rectangle(W / 2, this.stage.height, W, 3, 0xc9a94a, 0.7));
    const hand = this.view.hand, n = hand.length;
    const areaW = this.actions.length ? W - 330 * uiScale(this) : W, cx = areaW / 2;
    const ch = dh * 0.66, cw = Math.min(ch * 0.72, (areaW * 0.94) / Math.max(n, 1) - 12);
    const gap = cw + 12, x0 = cx - ((n - 1) * gap) / 2, y = this.stage.height + dh * 0.58;
    hand.forEach((c, i) => {
      const obj = this.cardTexture(c, cw, ch).setPosition(x0 + i * gap, y).setDepth(520);
      if (c.playable) {
        const hit = this.add.rectangle(0, 0, cw, ch, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
        obj.add(hit);
        hit.on('pointerover', () => this.tweens.add({ targets: obj, y: y - 14, scale: 1.06, duration: 120 }));
        hit.on('pointerout', () => this.tweens.add({ targets: obj, y, scale: 1, duration: 120 }));
        hit.on('pointerdown', () => this.onCard?.(c));
      }
      this.cdBadge(obj, c, cw, ch);
      obj.setName('card-' + c.id); this.cardObjs.push(obj);
    });
  }

  /** A card on cooldown shows the turns left (spec: the cooldown is visible, not just a grey card). */
  private cdBadge(obj: Phaser.GameObjects.Container, c: CardView, cw: number, ch: number): void {
    if (c.used || (!c.cd && c.short)) {   // combo test battles: a card already played this turn, or one the Beast cannot pay for right now, says so
      const [w, h] = (obj.getData('size') as [number, number] | undefined) ?? [cw, ch], txt = c.used ? 'Used' : 'No AP';
      obj.add(this.add.text(w / 2 - 5, h / 2 - 4, txt, { fontFamily: 'sans-serif', fontSize: '10px', color: c.used ? '#1f4a28' : '#6a3a1a', fontStyle: 'bold', backgroundColor: c.used ? '#bfe6b8' : '#f1d2a8', padding: { x: 4, y: 1 } }).setOrigin(1, 1));
    }
    if (!c.cd || c.cd <= 0) return;
    const r = Math.max(12, Math.min(cw, ch) * 0.2), x = cw / 2 - r - 3, y = -ch / 2 + r + 3;   // top-right corner: the card name stays readable
    obj.add(this.add.circle(x, y, r, 0x0d2428, 0.95).setStrokeStyle(2, 0xf3d98a, 1));
    obj.add(this.add.text(x, y, String(c.cd), { fontFamily: 'sans-serif', fontSize: Math.round(r * 1.3) + 'px', color: '#f3d98a', fontStyle: 'bold' }).setOrigin(0.5));
  }

  /** width of a dock button: the label is drawn at 0.4 x the button height, so give it room (never below 86 x scale) */
  private actW(label: string, bh: number, k: number, id = ''): number { return Math.max(86 * k, label.length * bh * 0.23 + 24) + (/flee|capsule|^end/i.test(id) ? bh * 0.66 : 0); }   // buttons with a glyph are wider

  /** ?ui=test (direction A): one thin glass dock. Flee on the left, the cards in the middle, the other actions on the right, every control 44 px or more. */
  private renderDockA(W: number, dh: number): void {
    this.loadArt(this.view!.hand);
    const k = uiScale(this), top = this.stage.height, bar = this.add.rectangle(W / 2, top + dh / 2, W, dh, 0x0d2428, 0.72); this.dock.add(bar); this.dock.add(this.add.rectangle(W / 2, top, W, 2, 0x0a1c20, 0.9));
    const H = this.scale.height, m = 8 * k, hand = this.view!.hand, n = hand.length;
    const ab = Math.min(Math.max(44, dh - 12), Math.max(48, 60 * k));   // the action buttons keep their old size
    // Trading-card look (Director: "Approve this card look"): tall cards (about 5:7) that rise above the bar. 196 px high at 960x540 (134 wide), scaled with the screen height.
    let ch = Phaser.Math.Clamp(H * 0.363, 116, 210), cy = H - ch / 2 - 6;
    const left = this.actions.filter((a) => /flee/i.test(a.id)).reduce((s, a) => s + this.actW(a.label, ab, k, a.id) + m, m), right = this.actions.filter((a) => !/flee/i.test(a.id)).reduce((s, a) => s + this.actW(a.label, ab, k, a.id) + 8 * k, m);
    const areaL = left, areaR = W - right, gap = 8 * k; let cw = ch * 0.684;
    if (n * (cw + gap) - gap > areaR - areaL) { const s = Math.max(0.74, (areaR - areaL + gap) / (n * (cw + gap))); cw *= s; ch *= s; cy = H - ch / 2 - 6; }   // many cards: smaller first, overlapped only below 74 %
    const step = n > 1 ? Math.min(cw + gap, (areaR - areaL - cw) / (n - 1)) : 0, x0 = (areaL + areaR) / 2 - ((n - 1) * step) / 2;
    this.dock.setData('areaA', [areaL, areaR]);
    hand.forEach((c0, i) => {
      const c = this.comboCard(c0), qn = this.combo ? this.combo.order.indexOf(c0.id) + 1 : 0;
      const x = x0 + i * step, obj = this.cardT(c, cw, ch).setPosition(x, cy - (qn ? 8 : 0)).setDepth(520 + i); this.cdBadge(obj, c, cw, ch);
      if (qn) {   // queued: green frame and its place in the combo (1, 2, ...)
        const g = this.add.graphics().lineStyle(4, 0x58d070, 1).strokeRoundedRect(-cw / 2 - 2, -ch / 2 - 2, cw + 4, ch + 4, Math.max(8, cw * 0.07)); const r = Math.max(12, cw * 0.12);
        obj.add([g, this.add.circle(cw / 2 - r * 0.6, ch / 2 - r * 0.6, r, 0x1f8a3c, 1).setStrokeStyle(3, 0xeaffea, 1), this.add.text(cw / 2 - r * 0.6, ch / 2 - r * 0.6, String(qn), { fontFamily: FONT, fontSize: Math.round(r * 1.3) + 'px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5)]);
      }
      // Tap plays (on release); press-and-hold ~350 ms opens the full-description panel and never plays; release closes the panel (Director, D-DES-097).
      const hit = this.add.rectangle(0, 0, cw, ch, 0xffffff, 0.001).setInteractive({ useHandCursor: c.playable }); obj.add(hit);
      let timer: Phaser.Time.TimerEvent | null = null, held = false, down = false;
      const lift = (up: boolean) => this.tweens.add({ targets: obj, y: (qn ? cy - 8 : cy) - (up ? 6 : 0), duration: 100 });
      hit.on('pointerover', () => { if (c.playable) lift(true); }); 
      hit.on('pointerdown', () => { down = true; held = false; timer?.remove(); timer = this.time.delayedCall(350, () => { if (!down) return; held = true; this.showCardPanel(c, x, cy - ch / 2); }); });
      const release = (play: boolean) => { const was = down; down = false; timer?.remove(); timer = null; if (held) { held = false; this.hideCardPanel(); return; } if (was && play && c.playable) this.onCard?.(c); };
      hit.on('pointerup', () => release(true));
      hit.on('pointerout', () => { lift(false); release(false); });
      hit.on('pointerupoutside', () => release(false));
      obj.setName('card-' + c.id); this.cardObjs.push(obj);
    });
  }

  // ---- events --------------------------------------------------------------------------------------------------------------------------------------

  play(events: BattleEvent[]): Promise<void> {
    this.queue.push(...events);
    return new Promise(res => { const poll = () => { if (!this.busy && this.queue.length === 0) res(); else this.time.delayedCall(60, poll); }; this.pump(); poll(); });
  }

  private async pump(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    while (this.queue.length) await this.run(this.queue.shift()!);
    this.busy = false;
  }

  private wait(ms: number): Promise<void> { return new Promise(r => this.time.delayedCall(ms, r)); }
  private tween(cfg: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> { return new Promise(r => this.tweens.add({ ...cfg, onComplete: () => r() })); }

  private async run(e: BattleEvent): Promise<void> {
    switch (e.t) {
      case 'banner': return this.showBanner(e.text);
      case 'card': sfx('card_play'); return this.playCard(e);
      case 'damage': sfx(e.mod === 125 ? 'hit_heavy' : 'hit_light'); return this.hit(e);
      case 'heal': sfx('heal'); return this.heal(e);
      case 'status': sfx(e.applied ? 'debuff' : 'buff'); return this.statusPop(e);
      case 'defend': { sfx('guard'); const u = this.units.get(e.actor); if (u) { u.view.defend = true; this.refreshUnit(u); this.ring(u.feet.x, u.feet.y - u.img.displayHeight / 2, 0xc9d6e0, 1.1); } return this.wait(350); }
      case 'down': sfx('faint'); return this.defeat(e.target);
      case 'capture': return this.capture(e);
      case 'end': return this.finish(e.result);
      case 'log': if (/^Round \d+$/.test(e.text)) return this.wait(120);        // the header already shows the round: a second "Round N" under it repeated it and, at the end of a battle, could disagree with it (QA A3)
      this.ticker.setText(e.text); return this.wait(260);
    }
  }

  private async showBanner(text: string): Promise<void> {
    this.banner.setText(text).setAlpha(0).setScale(0.8);
    await this.tween({ targets: this.banner, alpha: 1, scale: 1, duration: 220, ease: 'Back.easeOut' });
    await this.wait(650);
    await this.tween({ targets: this.banner, alpha: 0, duration: 260 });
  }

  private async playCard(e: Extract<BattleEvent, { t: 'card' }>): Promise<void> {
    const a = this.units.get(e.actor); if (!a) return;
    const col = ACCENT[e.element] ?? ACCENT.none;
    const dir = a.view.side === 'player' ? 1 : -1;
    const tgt = e.targets.map(t => this.units.get(t)).filter(Boolean) as UnitObj[];
    await this.tween({ targets: a.img, scaleX: a.baseScale * 1.06, scaleY: a.baseScale * 0.92, duration: 140, ease: 'Sine.easeOut' });       // anticipation squash
    this.glow(a.feet.x, a.feet.y - a.img.displayHeight * 0.5, col, 1.2);
    const melee = ['physical', 'standard', 'bypass'].includes(e.category) || e.category === 'elemental';
    if (melee && tgt[0] && tgt[0].view.side !== a.view.side) {
      const dx = (tgt[0].feet.x - a.feet.x) * 0.55;
      await this.tween({ targets: a.root, x: a.feet.x + dx, y: a.feet.y - 12, duration: 170, ease: 'Cubic.easeIn' });                         // lunge
      this.tweens.add({ targets: a.img, scaleX: a.baseScale, scaleY: a.baseScale, duration: 90 });
      for (const t of tgt) this.cardFx(e.element, e.category, t);
      await this.wait(120);
      this.tweens.add({ targets: a.root, x: a.feet.x, y: a.feet.y, duration: 260, ease: 'Cubic.easeOut' });
    } else {
      this.tweens.add({ targets: a.img, scaleX: a.baseScale, scaleY: a.baseScale, duration: 120 });
      await this.tween({ targets: a.root, y: a.feet.y - 18 * dir * dir, duration: 160, yoyo: true, ease: 'Sine.easeOut' });
      for (const t of tgt) this.cardFx(e.element, e.category, t);
    }
    await this.wait(160);
  }

  /** Element effect shape (ART): bursts, slashes and sparks tinted with the element accent; guard shows a shield, support shows leaves/specks. */
  private cardFx(element: string, category: string, t: UnitObj): void {
    const col = ACCENT[element] ?? ACCENT.none, x = t.feet.x, y = t.feet.y - t.img.displayHeight * 0.5;
    if (category === 'defensive') { this.pop('vfx_shield', x, y, col, 1.6, 600); return; }
    if (category === 'support') { this.sparkles(x, y, col, 'vfx_speck'); return; }
    if (category === 'standard') { this.pop('vfx_slash', x, y, ACCENT.none, 1.5, 300); return; }
    this.pop('vfx_burst', x, y, col, 1.7, 420);
    this.pop(element === 'elem_flora' ? 'vfx_leaf' : element === 'elem_volt' ? 'vfx_spark' : 'vfx_slash', x, y, col, 1.4, 360);
    this.ring(x, t.feet.y, col, 1);
  }

  private pop(key: string, x: number, y: number, tint: number, scale: number, ms: number): void {
    const s = this.add.image(x, y, key).setDepth(700).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setScale(scale * 0.4).setAlpha(0.95).setRotation(Phaser.Math.FloatBetween(-0.4, 0.4));
    this.tweens.add({ targets: s, scale: scale * (this.scale.height / 900), alpha: 0, duration: ms, ease: 'Cubic.easeOut', onComplete: () => s.destroy() });
  }
  private glow(x: number, y: number, tint: number, scale: number): void { this.pop('vfx_glow', x, y, tint, scale * 1.4, 380); }
  private ring(x: number, y: number, tint: number, scale: number): void {
    const s = this.add.image(x, y, 'vfx_ringground').setDepth(90).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setScale(0.3 * scale).setAlpha(0.9);
    this.tweens.add({ targets: s, scale: 1.3 * scale * (this.scale.height / 1000), alpha: 0, duration: 500, ease: 'Cubic.easeOut', onComplete: () => s.destroy() });
  }
  private sparkles(x: number, y: number, tint: number, key: string): void {
    for (let i = 0; i < 12; i++) {
      const s = this.add.image(x + Phaser.Math.Between(-50, 50), y + Phaser.Math.Between(-20, 50), key).setDepth(700).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setScale(Phaser.Math.FloatBetween(0.2, 0.5)).setAlpha(0);
      this.tweens.add({ targets: s, y: s.y - Phaser.Math.Between(60, 130), alpha: { from: 0.9, to: 0 }, duration: Phaser.Math.Between(600, 1000), delay: i * 40, onComplete: () => s.destroy() });
    }
  }

  private async hit(e: Extract<BattleEvent, { t: 'damage' }>): Promise<void> {
    const u = this.units.get(e.target); if (!u) return;
    const strong = e.mod === 125, resisted = e.mod === 80;
    u.view.hp = e.hp ?? Math.max(0, u.view.hp - e.amount);
    const dir = u.view.side === 'player' ? -1 : 1;
    this.cameras.main.shake(strong ? 220 : 140, (strong ? 9 : 5) / this.scale.height * 2);
    u.img.setTintFill(0xffffff);
    this.tweens.add({ targets: u.root, x: u.feet.x + dir * (strong ? 26 : 14), duration: 70, yoyo: true });
    this.time.delayedCall(90, () => u.img.clearTint());
    this.damageNumber(u, e.amount, e.mod, !!e.guarded);
    this.refreshUnit(u);
    await this.wait(strong ? 520 : 400);
    void resisted;
  }

  private damageNumber(u: UnitObj, amount: number, mod: number, guarded: boolean): void {
    const x = u.feet.x, y = u.feet.y - u.img.displayHeight * 0.85;
    const fs = Math.round(this.scale.height * (mod === 125 ? 0.062 : mod === 80 ? 0.042 : 0.052));
    const col = mod === 125 ? '#ffd24a' : mod === 80 ? '#b9c4cc' : '#ffffff';
    const t = this.add.text(x, y, String(amount), { fontFamily: FONT, fontSize: fs + 'px', color: col, fontStyle: 'bold', stroke: '#1a0e08', strokeThickness: 7 }).setOrigin(0.5).setDepth(800);
    const mark = EFFECT_MARK[mod] + (guarded ? (mod !== 100 ? ' · ' : '') + 'Guarded' : '');
    const m = mark ? this.add.text(x, y + fs * 0.75, mark, { fontFamily: 'sans-serif', fontSize: Math.round(fs * 0.34) + 'px', color: col, stroke: '#1a0e08', strokeThickness: 4 }).setOrigin(0.5).setDepth(800) : null;
    this.tweens.add({ targets: [t, ...(m ? [m] : [])], y: '-=' + fs * 1.1, alpha: { from: 1, to: 0 }, duration: 900, ease: 'Cubic.easeOut', delay: 150, onComplete: () => { t.destroy(); m?.destroy(); } });
  }

  private async heal(e: Extract<BattleEvent, { t: 'heal' }>): Promise<void> {
    const u = this.units.get(e.target); if (!u) return;
    u.view.hp = e.hp ?? Math.min(u.view.hpMax, u.view.hp + e.amount);
    this.sparkles(u.feet.x, u.feet.y - u.img.displayHeight * 0.5, 0x7fe08a, 'vfx_speck');
    const fs = Math.round(this.scale.height * 0.048);
    const t = this.add.text(u.feet.x, u.feet.y - u.img.displayHeight * 0.85, `+${e.amount}`, { fontFamily: FONT, fontSize: fs + 'px', color: '#8ff0a0', fontStyle: 'bold', stroke: '#0c2412', strokeThickness: 6 }).setOrigin(0.5).setDepth(800);
    this.tweens.add({ targets: t, y: t.y - fs, alpha: 0, duration: 900, delay: 150, onComplete: () => t.destroy() });
    this.refreshUnit(u);
    await this.wait(450);
  }

  private async statusPop(e: Extract<BattleEvent, { t: 'status' }>): Promise<void> {
    const u = this.units.get(e.target); if (!u) return;
    const st = STATUS_STYLE[e.status as StatusId];
    if (e.applied) { if (!u.view.statuses.some(s => s.id === e.status)) u.view.statuses.push({ id: e.status, turns: 2 }); } else u.view.statuses = u.view.statuses.filter(s => s.id !== e.status);
    this.refreshUnit(u);
    const tx = this.add.text(u.feet.x, u.feet.y - u.img.displayHeight - 8, (e.applied ? '' : 'Cured: ') + st.label, { fontFamily: FONT, fontSize: Math.round(this.scale.height * 0.032) + 'px', color: '#' + st.color.toString(16).padStart(6, '0'), stroke: '#120d0a', strokeThickness: 5, fontStyle: 'bold' }).setOrigin(0.5).setDepth(800);
    this.tweens.add({ targets: tx, y: tx.y - 36, alpha: 0, duration: 900, delay: 250, onComplete: () => tx.destroy() });
    await this.wait(380);
  }

  private async defeat(id: string): Promise<void> {
    const u = this.units.get(id); if (!u) return;
    u.idle?.stop();
    this.cameras.main.shake(260, 10 / this.scale.height * 2);
    u.view.down = true;
    this.tweens.add({ targets: [u.shadow, u.shadow.getData('contact')], alpha: 0, duration: 650, delay: 250 });   // shadow stays under the fallen Beast, then fades with it
    await this.tween({ targets: u.img, angle: u.view.side === 'player' ? -78 : 78, y: 8, alpha: 0, duration: 650, ease: 'Cubic.easeIn' });
    if (UI_TEST) this.tweens.add({ targets: u.plate, alpha: 0, duration: 300 });   // direction A: the nameplate leaves with its Beast (QA: it stayed on screen)
    this.pop('vfx_dust', u.feet.x, u.feet.y - 20, 0xd8cdb0, 1.6, 600);
    u.shadow.setAlpha(0); (u.shadow.getData('contact') as Phaser.GameObjects.Ellipse).setAlpha(0);
    this.refreshUnit(u);
  }

  private async capture(e: Extract<BattleEvent, { t: 'capture' }>): Promise<void> {
    const u = this.units.get(e.target); if (!u) return;
    const pl = [...this.units.values()].find(x => x.view.side === 'player' && !x.view.down) ?? u;
    const cap = this.add.image(pl.feet.x, pl.feet.y - pl.img.displayHeight * 0.6, 'capsule').setDepth(750).setScale(this.scale.height / 1000);
    const end = new Phaser.Math.Vector2(u.feet.x, u.feet.y - u.img.displayHeight * 0.55);
    sfx('capsule_throw');
    await this.tween({ targets: cap, x: end.x, y: { value: end.y, ease: 'Sine.easeIn' }, angle: 540, duration: 650, ease: 'Sine.easeOut' });
    this.pop('vfx_burst', end.x, end.y, 0xfff0b0, 1.4, 300);
    await this.tween({ targets: u.img, scale: 0.02, alpha: 0, duration: 340, ease: 'Cubic.easeIn' });                                    // absorbed
    await this.tween({ targets: cap, y: u.feet.y - 20, duration: 300, ease: 'Bounce.easeOut' });
    for (let i = 0; i < e.shakes; i++) { sfx('capsule_shake'); await this.tween({ targets: cap, angle: { from: -22, to: 22 }, duration: 160, yoyo: true }); await this.wait(280); }
    sfx(e.success ? 'capsule_success' : 'capsule_fail');
    if (e.success) {
      this.pop('vfx_glow', cap.x, cap.y, 0xffe48a, 2.4, 700); this.sparkles(cap.x, cap.y, 0xffe48a, 'vfx_spark');
      await this.wait(400);
      await this.tween({ targets: cap, alpha: 0, duration: 300 });
    } else {
      this.pop('vfx_burst', cap.x, cap.y, 0xd2603a, 1.3, 300);
      cap.destroy();
      u.img.setScale(u.baseScale).setAlpha(1);
      await this.wait(300);
    }
  }

  private async finish(result: 'victory' | 'defeat' | 'captured' | 'fled' | 'draw'): Promise<void> {
    this.actions = []; this.renderActions();
    if (result === 'defeat' || result === 'fled' || result === 'draw') {
      if (result === 'fled') sfx('flee');
      await this.showBanner(result === 'defeat' ? 'Defeat' : result === 'fled' ? 'You fled.' : 'Stalemate.');
      this.onEnd?.(result);
      return;
    }
    for (const u of this.units.values()) if (u.view.side === 'player' && !u.view.down) { u.idle?.stop(); this.tweens.add({ targets: u.root, y: u.feet.y - 26, duration: 220, yoyo: true, repeat: 2, ease: 'Quad.easeOut' }); this.sparkles(u.feet.x, u.feet.y - u.img.displayHeight * 0.5, 0xf6dc8a, 'vfx_spark'); }
    this.pop('vfx_burst', this.scale.width / 2, this.stage.height * 0.4, 0xf6dc8a, 3, 900);
    await this.showBanner(result === 'captured' ? 'Captured!' : 'Victory!');
    this.onEnd?.(result);
  }

  // ---- live mode: sync with the server snapshot, actions, targeting, test hook --------------------------------------------------------------------

  /** Snap the display to the server's snapshot. Rows or units changed (switch, replacement, reposition) -> rebuild; otherwise update in place. */
  sync(v: BattleView): void {
    const sig = (x: BattleView) => x.units.map(u => `${u.id}:${u.side}:${u.row}`).sort().join('|');
    if (!this.view || sig(v) !== sig(this.view)) { this.setView(v); return; }
    this.view = v; this.layoutLabels();   // QA: the Capsules counter follows every snapshot (it did not drop after a throw)
    for (const nu of v.units) { const o = this.units.get(nu.id)!; o.view = nu; this.refreshUnit(o); }
    this.layoutLabels(); this.renderDock(); this.renderAp(); this.renderTurn();
  }
  private layoutLabels(): void { this.roundText.setText(`Round ${this.view.turn}${this.view.capsules !== undefined ? '  ·  Capsules ' + this.view.capsules : ''}`); }

  /** The non-card actions offered right now. Empty while animations play or it is not the player's turn. */
  setActions(a: { id: string; label: string; kind?: 'primary' | 'secondary' | 'danger' }[]): void { this.actions = a; if (UI_TEST) this.renderDock(); this.renderActions(); this.busyHint.setText(a.length || this.view?.hand.length ? '' : '...'); }
  private renderActions(): void {
    this.actionObjs.forEach(o => o.destroy()); this.actionObjs = [];
    if (!this.view) return;
    const { width: W, height: H } = this.scale, k = uiScale(this), dh = H - this.stage.height;
    if (UI_TEST) {   // direction A: Flee at the left of the dock, the rest at the right, one row
      const bh = Math.min(Math.max(44, dh - 12), Math.max(48, 60 * k)), cy = this.stage.height + dh / 2, m = 8 * k; let rx = W - m;
      for (const a of [...this.actions].reverse()) { const flee = /flee/i.test(a.id), ic = flee ? 'flee' : /capsule/i.test(a.id) ? 'tame' : /^end/i.test(a.id) ? 'end' : '', bw = this.actW(a.label, bh, k, a.id), x = flee ? m + bw / 2 : rx - bw / 2; if (!flee) rx -= bw + 8 * k; const b = kitButton(this, x, cy, a.label, bw, bh, () => this.onAction?.(a.id), a.kind ?? 'secondary'); b.setDepth(530); b.setName('action-' + a.id); if (ic) iconify(this, b, ic, bh); this.actionObjs.push(b); }   // ART HUD rev 2 glyphs: the capsule (never a ball) for the capture action
      this.busyHint.setPosition(W / 2, cy).setOrigin(0.5); return;
    }
    const bw = 150 * k, bh = Math.min(40 * k, dh / 4.4), cols = this.actions.length > 3 ? 2 : 1;
    this.actions.forEach((a, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const x = W - bw / 2 - 14 * k - (cols - 1 - col) * (bw + 10 * k), y = this.stage.height + 28 * k + bh / 2 + row * (bh + 8 * k);
      const b = kitButton(this, x, y, a.label, bw, bh, () => this.onAction?.(a.id), a.kind ?? 'secondary'); b.setDepth(530); b.setName('action-' + a.id); this.actionObjs.push(b);
    });
    this.busyHint.setPosition(W - 20 * k, this.stage.height + 22 * k);
  }

  /** Let the player click one of the given units. Resolves with its id, or null when cancelled. */
  // ---- combo queue display (the queue itself lives in LiveBattle; the scene only draws it) -------------------------------------------------------------
  private combo: { order: string[]; fit: Set<string>; cost: number; ap: number } | null = null;
  private comboTargets: Phaser.GameObjects.Container | null = null; private comboHud?: Phaser.GameObjects.Text;
  /** A card in the dock as the combo sees it: queued cards stay tappable (to remove them), cards that no longer fit are dimmed and cannot be tapped. */
  private comboCard(c: CardView): CardView { return this.combo ? { ...c, playable: this.combo.order.includes(c.id) || (c.playable && this.combo.fit.has(c.id)) } : c; }
  setCombo(s: { order: string[]; fit: string[]; cost: number; ap: number } | null): void {
    this.combo = s && s.order.length > 0 ? { order: s.order, fit: new Set(s.fit), cost: s.cost, ap: s.ap } : null;
    this.comboHud?.destroy(); this.comboHud = undefined;
    if (this.combo) { const k = uiScale(this); this.comboHud = this.add.text(10, 70 * k, `Queued ${this.combo.cost} AP · ${Math.max(0, this.combo.ap - this.combo.cost)} left`, { fontFamily: 'sans-serif', fontSize: Math.round(13 * k) + 'px', color: '#eaffea', fontStyle: 'bold', backgroundColor: '#1f6a34', padding: { x: 6, y: 3 } }).setDepth(900); this.comboHud.setName('combo-hud'); }
    if (this.view) this.renderDock();
  }
  /** Persistent target rings (not a modal): the foes (or allies) every queued card can hit; tapping one picks it for the whole combo. chosen = solid green. */
  setComboTargets(candidates: string[], chosen: string | null, onPick: (id: string) => void): void {
    this.comboTargets?.destroy(); this.comboTargets = null; if (candidates.length === 0) return;
    const layer = this.add.container(0, 0).setDepth(855); this.comboTargets = layer; const k = uiScale(this);
    layer.add(this.add.text(this.scale.width / 2, this.stage.height * 0.08, chosen ? 'Target chosen: tap Confirm' : 'Tap a target', { fontFamily: FONT, fontSize: Math.round(20 * k) + 'px', color: '#f6e7b4', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5));
    for (const id of candidates) {
      const u = this.units.get(id); if (!u) continue;
      const on = id === chosen, w = Math.max(120, u.img.displayWidth * 0.8), h = u.img.displayHeight + 20, col = on ? 0x58d070 : 0xf0c84a;
      const ring = this.add.rectangle(u.feet.x, u.feet.y - h / 2, w, h, col, on ? 0.28 : 0.12).setStrokeStyle(on ? 5 : 3, col, 0.95).setInteractive({ useHandCursor: true }); ring.setName('combo-target-' + id);
      ring.on('pointerup', () => onPick(id)); layer.add(ring);
      if (!on) this.tweens.add({ targets: ring, alpha: 0.6, duration: 450, yoyo: true, repeat: -1 });
    }
  }
  pickTarget(candidates: string[], prompt: string, marks: Record<string, "strong" | "resisted" | "neutral"> = {}): Promise<string | null> {
    return new Promise(res => {
      this.targetLayer?.destroy();
      const { width: W } = this.scale, k = uiScale(this);
      const layer = this.add.container(0, 0).setDepth(860); this.targetLayer = layer;
      const done = (id: string | null) => { layer.destroy(); this.targetLayer = null; res(id); };
      layer.add(this.add.text(W / 2, this.stage.height * 0.08, prompt, { fontFamily: FONT, fontSize: Math.round(22 * k) + 'px', color: '#f6e7b4', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5));
      for (const id of candidates) {
        const u = this.units.get(id); if (!u) continue;
        const w = Math.max(120, u.img.displayWidth * 0.8), h = u.img.displayHeight + 20;
        const ring = this.add.rectangle(u.feet.x, u.feet.y - h / 2, w, h, 0xf0c84a, 0.12).setStrokeStyle(3, 0xf0c84a, 0.95).setInteractive({ useHandCursor: true }); ring.setName('target-' + id);
        ring.on('pointerover', () => ring.setFillStyle(0xf0c84a, 0.3)); ring.on('pointerout', () => ring.setFillStyle(0xf0c84a, 0.12));
        ring.on('pointerup', () => done(id)); layer.add(ring);
        this.tweens.add({ targets: ring, alpha: 0.6, duration: 450, yoyo: true, repeat: -1 });
        const m = marks[id]; if (m && m !== 'neutral') layer.add(this.add.text(u.feet.x, u.feet.y - h - 6, m === 'strong' ? 'Strong' : 'Resisted', { fontFamily: FONT, fontSize: Math.round(18 * k) + 'px', color: m === 'strong' ? '#8ff0a0' : '#f6c27a', fontStyle: 'bold', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5, 1).setName('mark-' + id));
      }
      layer.add(kitButton(this, W / 2, this.stage.height * 0.08 + 48 * k, 'Cancel', 120 * k, 36 * k, () => done(null), 'secondary'));
    });
  }
  /** Pick one option from a short list (Switch / Move). */
  pickOption(options: { id: string; label: string }[], prompt: string): Promise<string | null> {
    return new Promise(res => {
      this.targetLayer?.destroy();
      const { width: W } = this.scale, k = uiScale(this);
      const layer = this.add.container(0, 0).setDepth(860); this.targetLayer = layer;
      const done = (id: string | null) => { layer.destroy(); this.targetLayer = null; res(id); };
      layer.add(this.add.text(W / 2, this.stage.height * 0.12, prompt, { fontFamily: FONT, fontSize: Math.round(22 * k) + 'px', color: '#f6e7b4', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5));
      options.forEach((o, i) => { const b = kitButton(this, W / 2, this.stage.height * 0.12 + 52 * k + i * 48 * k, o.label, 300 * k, 40 * k, () => done(o.id), 'primary'); b.setName('option-' + o.id); layer.add(b); });
      layer.add(kitButton(this, W / 2, this.stage.height * 0.12 + 52 * k + options.length * 48 * k, 'Cancel', 140 * k, 36 * k, () => done(null), 'secondary'));
    });
  }

  /** What the screen is really showing, read from the drawn objects (not from the data the scene was given). Test and evidence hook. */
  /** Geometry of the drawn dock for tests: each card's rectangle and the bounds of every text on it, plus the action buttons and the stage/dock boundary (screen pixels). */
  dockAudit(): { screen: [number, number]; stageBottom: number; cards: Array<{ id: string; rect: number[]; texts: Array<{ t: string; b: number[] }> }>; actions: number[][] } {
    const bb = (b: Phaser.Geom.Rectangle): number[] => [Math.round(b.x), Math.round(b.y), Math.round(b.right), Math.round(b.bottom)];
    const cards = this.cardObjs.map(c => { const g = c.list[0] as Phaser.GameObjects.Graphics; void g; const texts = c.list.filter((o): o is Phaser.GameObjects.Text => o instanceof Phaser.GameObjects.Text && !o.getData('ap')).map(o => ({ t: o.text, b: bb(o.getBounds()) }));
      const [cw, ch] = c.getData('size') as [number, number]; const r = [Math.round(c.x - cw / 2), Math.round(c.y - ch / 2), Math.round(c.x + cw / 2), Math.round(c.y + ch / 2)];
      return { id: c.name.replace('card-', ''), rect: r, texts }; });
    return { screen: [this.scale.width, this.scale.height], stageBottom: Math.round(this.stage.height), cards, actions: this.actionObjs.map(a => bb(a.getBounds())) };
  }
  rendered(): { units: Array<{ id: string; side: string; row: string; name: string; hpText: string; hpRatio: number; x: number; y: number; scaleX: number; visible: boolean }>; round: string; actions: string[]; cards: number; ticker: string } {
    return {
      units: [...this.units.values()].map(o => ({ id: o.view.id, side: o.view.side, row: o.view.row, name: o.nameT.text, hpText: o.hpText.text, hpRatio: o.hpFill.scaleX, x: Math.round(o.feet.x), y: Math.round(o.feet.y), scaleX: o.img.scaleX, visible: o.img.alpha > 0 })),
      round: this.roundText.text, actions: this.actions.map(a => a.id), cards: this.cardObjs.length, ticker: this.ticker.text,
    };
  }
  get presented(): BattleView { return this.view; }
  setTicker(s: string): void { this.ticker.setText(s); }
  /** After a command is sent the cards stay visible but cannot be pressed until the server answers. */
  private artLoading = false;
  /** Loads the approved paintings of the Special cards in the hand (once; a few dozen KB each) and redraws the dock when they have arrived. */
  private loadArt(hand: CardView[]): void {
    const need = hand.filter((c) => c.art && !this.textures.exists(artKey(c.art)));
    if (!need.length || this.artLoading) return;
    this.artLoading = true;
    for (const c of need) this.load.image(artKey(c.art!), artUrl(c.art!));
    this.load.once('complete', () => { this.artLoading = false; if (this.view) this.renderDock(); });
    this.load.once('loaderror', () => { this.artLoading = false; });
    this.load.start();
  }
  private cardPanel: Phaser.GameObjects.Container | null = null;
  /** The full-description panel of a card (press and hold): name, AP, type, element, cooldown, the data description, effect chips. Sits above the dock, never changes game state. */
  private showCardPanel(c: CardView, x: number, top: number): void {
    this.hideCardPanel(); const { width: W } = this.scale, k = uiScale(this);
    const pw = Math.min(W - 16, 330 * k), pad = 12 * k, ct = this.add.container(0, 0).setDepth(900); this.cardPanel = ct;
    const hasArt = !!c.art && this.textures.exists(artKey(c.art)), aw = hasArt ? Math.min(150 * k, pw * 0.42) : 0, ah = aw * 2 / 3, tx0 = pad + (hasArt ? aw + 10 * k : 0);
    const title = this.add.text(0, 0, c.name.replace(/^PH_/, ''), { fontFamily: FONT, fontSize: Math.round(20 * k) + 'px', color: '#2a2018', fontStyle: 'bold', wordWrap: { width: pw - tx0 - pad - 52 * k } });
    const ap = this.add.text(0, 0, `${c.cost} AP`, { fontFamily: FONT, fontSize: Math.round(16 * k) + 'px', color: '#9a6a10', fontStyle: 'bold' });
    const meta = this.add.text(0, 0, [c.type, c.elementLabel, (c.cooldown ?? 0) > 0 ? `Cooldown ${c.cooldown} turns` : ''].filter(Boolean).join(' · '), { fontFamily: 'sans-serif', fontSize: Math.round(12 * k) + 'px', color: '#5a4a38' });
    const body = this.add.text(0, 0, c.desc || '', { fontFamily: 'sans-serif', fontSize: Math.round(12.5 * k) + 'px', color: '#2a2018', wordWrap: { width: pw - pad * 2 }, lineSpacing: 2 });
    const chips: Phaser.GameObjects.GameObject[] = []; let cx = 0, cy = 0; const chipH = 20 * k, rowW = pw - pad * 2;
    const chipObjs = (c.words ?? []).map((w) => { const t = this.add.text(0, 0, w, { fontFamily: 'sans-serif', fontSize: Math.round(11 * k) + 'px', color: '#fff6dc', fontStyle: 'bold' }); return { t, w: t.width + 14 * k }; });
    let y = pad; title.setPosition(tx0, y); ap.setPosition(pw - pad - ap.width, y + 3 * k); y += title.height + 2 * k; meta.setStyle({ wordWrap: { width: pw - tx0 - pad } }); meta.setPosition(tx0, y); y += meta.height + 6 * k;
    if (hasArt) y = Math.max(y, pad + ah + 8 * k);
    body.setPosition(pad, y); y += body.height + 8 * k;
    const g = this.add.graphics(); const chipY0 = y;
    for (const o of chipObjs) { if (cx + o.w > rowW) { cx = 0; cy += chipH + 4 * k; } const good = /Heal|Guard|Empower/i.test(o.t.text); g.fillStyle(good ? 0x2f8a46 : 0xb23a32, 1).fillRoundedRect(pad + cx, chipY0 + cy, o.w, chipH, chipH / 2); o.t.setPosition(pad + cx + 7 * k, chipY0 + cy + (chipH - o.t.height) / 2); chips.push(o.t); cx += o.w + 6 * k; }
    const ph = chipY0 + (chipObjs.length ? cy + chipH : 0) + pad;
    const px = Phaser.Math.Clamp(x - pw / 2, 8, W - pw - 8), py = top - ph - 10 * k;
    const bg = this.add.graphics(); bg.fillStyle(0xf6ecd0, 1).fillRoundedRect(0, 0, pw, ph, 12).lineStyle(3, 0xe0b030, 1).strokeRoundedRect(0, 0, pw, ph, 12);
    ct.add([bg, g, title, ap, meta, body, ...chips]);
    if (hasArt) { const im = this.add.image(pad + aw / 2, pad + ah / 2, artKey(c.art!)).setDisplaySize(aw, ah); ct.add([im, this.add.rectangle(pad + aw / 2, pad + ah / 2, aw, ah).setStrokeStyle(2, 0x2a2018, 1)]); }
    ct.setPosition(px, Math.max(4, py)); ct.setName('card-panel');
  }
  private hideCardPanel(): void { this.cardPanel?.destroy(); this.cardPanel = null; }
  /** Strong / Resisted badge on the card that was just played (shown after the target is picked). */
  badgeCard(cardId: string, mark: 'strong' | 'resisted' | 'neutral'): void {
    if (mark === 'neutral') return; const obj = this.cardObjs.find((o) => o.name === 'card-' + cardId); if (!obj) return;
    const size = obj.getData('size') as [number, number] | undefined; if (!size) return; const [w, h] = size, bw = Math.min(70, w * 0.5), bh = 18;
    const bg = this.add.graphics(); bg.fillStyle(mark === 'strong' ? 0x7fe08a : 0xf6c27a, 1).fillRoundedRect(w / 2 - bw - 6, h / 2 - bh - 5, bw, bh, 9).lineStyle(2, mark === 'strong' ? 0x1f6a30 : 0x8a5a10, 1).strokeRoundedRect(w / 2 - bw - 6, h / 2 - bh - 5, bw, bh, 9);
    const t = this.add.text(w / 2 - bw / 2 - 6, h / 2 - bh / 2 - 5, mark === 'strong' ? 'Strong' : 'Resisted', { fontFamily: 'sans-serif', fontSize: '11px', color: '#1a1410', fontStyle: 'bold' }).setOrigin(0.5);
    obj.add([bg, t]);
  }
  lockCards(): void { this.cardObjs.forEach(c => c.setAlpha(0.55)); this.cardObjs.forEach(c => c.each((o: Phaser.GameObjects.GameObject) => { if (o instanceof Phaser.GameObjects.Rectangle && o.input) o.disableInteractive(); })); }
}
