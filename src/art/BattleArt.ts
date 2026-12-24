import Phaser from 'phaser';
import { layoutBattle, slotAt, slotKey, type Bounds, type LayoutResult, type RowName, type SideName, type Slot } from './battle_layout';
import { ACCENT, EFFECT_MARK, STATUS_STYLE, type StatusId } from './battle_style';
import { beastBounds, beastKey } from './beasts';
import type { BattleModel, DUnit } from '../battle/model';
import type { BattleEvent } from '../net/protocol';
import { nameOf } from '../data/names';
import { services } from '../services';

const FONT = 'Georgia, "Times New Roman", serif';
const ROWS: RowName[] = ['front', 'mid', 'back'];
const PLATE = { w: 190, h: 62 };

interface UnitObj {
  uid: string; u: DUnit; root: Phaser.GameObjects.Container; img: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Ellipse;
  plate: Phaser.GameObjects.Container; frame: Phaser.GameObjects.Rectangle; hpFill: Phaser.GameObjects.Rectangle; hpText: Phaser.GameObjects.Text; badges: Phaser.GameObjects.Container;
  marker: Phaser.GameObjects.Triangle; ring: Phaser.GameObjects.Ellipse;
  shownHp: number; foot: Phaser.Math.Vector2; k: number; idle: Phaser.Tweens.Tween | null; down: boolean; slot: string;
}

/**
 * Battle presentation (ART), mounted inside DES's BattleScene. It draws what the BattleModel says (the server snapshot) and plays the server's events as animation.
 * It decides nothing and sends nothing. Beast motion is procedural tweens on the static battlers: no authored Beast animation exists in the approved assets.
 */
export class BattleArt {
  private bg?: Phaser.GameObjects.Image;
  private units = new Map<string, UnitObj>();
  private layoutRes: LayoutResult = { slots: {}, scale: 0, ok: false };
  private stageH = 0; private dockH = 0;
  private banner: Phaser.GameObjects.Text;
  private model: BattleModel | null = null;
  private targetable: Set<string> | null = null;
  private current = '';
  private lastActor = '';
  private lastCard = '';
  private onResize = (): void => { this.relayout(false); };

  constructor(private scene: Phaser.Scene, dockHeight: () => number) {
    this.dockFn = dockHeight;
    this.makeCapsule();
    this.banner = scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: '40px', color: '#f6e7b4', fontStyle: 'bold', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setDepth(9000).setAlpha(0);
    scene.scale.on('resize', this.onResize);
    this.bgImage();
  }
  private dockFn: () => number;
  destroy(): void { this.scene.scale.off('resize', this.onResize); }

  // ---- state ---------------------------------------------------------------------------------------------------------------------------------------
  /** Full (re)build from a model snapshot. */
  load(m: BattleModel): void {
    this.model = m;
    this.units.forEach((o) => { o.root.destroy(); o.plate.destroy(); o.idle?.stop(); }); this.units.clear();
    for (const [uid, u] of Object.entries(m.units)) this.addUnit(uid, u);
    this.relayout(true);
  }
  /** Follow the snapshot: HP, statuses, rows (units glide to a new slot), faint state, whose turn. */
  sync(m: BattleModel): void {
    this.model = m;
    for (const [uid, u] of Object.entries(m.units)) { const o = this.units.get(uid); if (o) o.u = u; }
    this.current = m.current;
    this.relayout(false);
    for (const o of this.units.values()) this.refresh(o, true);
  }
  setTargetable(uids: string[] | null): void { this.targetable = uids ? new Set(uids) : null; for (const o of this.units.values()) this.refresh(o, false); }
  unitAt(x: number, y: number): string | null {
    const k = slotAt(this.layoutRes, x, y); if (!k) return null;
    for (const o of this.units.values()) if (o.slot === k && this.visible(o)) return o.uid;
    return null;
  }
  /** For QA captures and tests. */
  debug(): { layout: LayoutResult; stageH: number } { return { layout: this.layoutRes, stageH: this.stageH }; }

  // ---- building --------------------------------------------------------------------------------------------------------------------------------------
  private bgImage(): void {
    // Only one battle backdrop exists as approved art (the Tier 0 forest stand-in). Cave and river backdrops are MISSING assets; the forest stand-in is shown for every habitat and is reported as such.
    if (this.scene.textures.exists('bg_forest')) this.bg = this.scene.add.image(0, 0, 'bg_forest').setDepth(0);
  }

  private makeCapsule(): void {
    if (this.scene.textures.exists('capsule')) return;
    // PLACEHOLDER for capture feedback: the Essence Capsule has no approved art yet (see MIGRATION_REPORT, asset request). Original upright vial shape, not a ball.
    const g = this.scene.add.graphics();
    g.fillStyle(0x0a1a16, 0.5).fillEllipse(32, 58, 26, 6);
    g.fillStyle(0xb98d2e).fillRoundedRect(22, 4, 20, 9, 3).fillRoundedRect(22, 51, 20, 9, 3);
    g.fillStyle(0x2fa3b8, 0.95).fillRoundedRect(20, 11, 24, 42, 10);
    g.fillStyle(0x8be6c8, 0.9).fillRoundedRect(24, 22, 16, 28, 7);
    g.fillStyle(0xd8fff0, 0.85).fillRoundedRect(24, 14, 5, 34, 3);
    g.lineStyle(2, 0x1c5560).strokeRoundedRect(20, 11, 24, 42, 10);
    g.fillStyle(0x5fa83a).fillTriangle(32, 30, 40, 38, 32, 44).fillTriangle(32, 30, 24, 38, 32, 44);
    g.generateTexture('capsule', 64, 64); g.destroy();
  }

  private addUnit(uid: string, u: DUnit): void {
    const sc = this.scene, key = beastKey(u.species);
    const root = sc.add.container(0, 0);
    // GROUNDED RULE (director 2026-12-24): every Beast stands on the battlefield, never flies/hovers/floats. Two shadows prove the contact: a soft wide one and a darker core right under the feet.
    const shadow = sc.add.ellipse(0, -2, 200, 36, 0x000000, 0.34);
    const contact = sc.add.ellipse(0, -2, 110, 18, 0x000000, 0.55); shadow.setData('contact', contact);
    const ring = sc.add.ellipse(0, -2, 220, 40).setStrokeStyle(4, 0xff6a6a, 0.95).setVisible(false);
    const img = sc.add.image(0, 0, key);
    const marker = sc.add.triangle(0, 0, 0, 0, 22, 0, 11, 18, 0xffe27a).setStrokeStyle(2, 0x3a2a08).setVisible(false);
    root.add([shadow, contact, ring, img, marker]);
    const accent = ACCENT[u.element] ?? 0x8a8a8a;
    const plate = sc.add.container(0, 0).setDepth(6000);
    const bgp = sc.add.rectangle(PLATE.w / 2, PLATE.h / 2, PLATE.w, PLATE.h, 0x120d0a, 0.86).setStrokeStyle(2, accent, 0.95);
    const frame = sc.add.rectangle(PLATE.w / 2, PLATE.h / 2, PLATE.w + 6, PLATE.h + 6).setStrokeStyle(3, 0xffe27a, 1).setVisible(false);
    const chip = sc.add.rectangle(5, PLATE.h / 2, 7, PLATE.h - 8, accent);
    const name = sc.add.text(16, 5, `${nameOf(u.species)}  Lv ${u.level}`, { fontFamily: FONT, fontSize: '15px', color: '#f6f0dc', fontStyle: 'bold' });
    const hpBack = sc.add.rectangle(16, 31, PLATE.w - 28, 10, 0x2b2420).setOrigin(0, 0.5);
    const hpFill = sc.add.rectangle(16, 31, PLATE.w - 28, 10, 0x6fc25a).setOrigin(0, 0.5);
    const hpText = sc.add.text(16, 39, '', { fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: '#d8d0b8' });
    const badges = sc.add.container(PLATE.w - 14, 49);
    plate.add([frame, bgp, chip, name, hpBack, hpFill, hpText, badges]);
    const o: UnitObj = { uid, u, root, img, shadow, plate, frame, hpFill, hpText, badges, marker, ring, shownHp: u.hp, foot: new Phaser.Math.Vector2(), k: 1, idle: null, down: u.fainted, slot: '' };
    this.units.set(uid, o);
  }

  private visible(o: UnitObj): boolean { const m = this.model!; return ROWS.some((r) => m.rows[o.u.side][r] === o.uid) && !o.u.fainted; }
  private rowOf(o: UnitObj): RowName | null { const m = this.model!; for (const r of ROWS) if (m.rows[o.u.side][r] === o.uid) return r; return null; }

  // ---- layout ----------------------------------------------------------------------------------------------------------------------------------------
  private relayout(snap: boolean): void {
    if (!this.model) return;
    const { width: W, height: H } = this.scene.scale;
    this.dockH = Math.min(this.dockFn(), Math.round(H * 0.4)); this.stageH = Math.max(120, H - this.dockH);
    if (this.bg) { const s = Math.max(W / this.bg.width, this.stageH / this.bg.height); this.bg.setScale(s).setPosition(W / 2, this.stageH - (this.bg.height * s) / 2 + (this.bg.height * s - this.stageH) * 0.12); }
    // Slot bounds = the largest visible Beast of that side that may stand in a row (so a replacement always fits).
    const bounds = { player: {}, enemy: {} } as Record<SideName, Record<RowName, Bounds>>;
    for (const side of ['player', 'enemy'] as const) {
      const bs = Object.values(this.model.units).filter((u) => u.side === side).map((u) => beastBounds(u.species));
      const b = bs.length ? { w: Math.max(...bs.map((x) => x.w)), h: Math.max(...bs.map((x) => x.h)) } : { w: 300, h: 300 };
      for (const r of ROWS) bounds[side][r] = b;
    }
    this.layoutRes = layoutBattle({ width: W, stageHeight: this.stageH, bounds });
    const ps = this.layoutRes.plateScale ?? 1;
    for (const o of this.units.values()) {
      const row = this.rowOf(o); const alive = !!row && !o.u.fainted;
      o.root.setVisible(alive || (o.down && o.root.alpha > 0)); o.plate.setVisible(alive);
      if (!row) continue;
      const slot = this.layoutRes.slots[slotKey(o.u.side, row)]; if (!slot) continue;
      this.place(o, slot, row, ps, snap);
    }
  }

  private place(o: UnitObj, slot: Slot, row: RowName, ps: number, snap: boolean): void {
    const b = beastBounds(o.u.species), tex = this.scene.textures.get(beastKey(o.u.species)).getSourceImage();
    const k = slot.scale;                                                        // includes the depth factor
    const flip = o.u.side === 'enemy';
    const bb = b.box;                                                              // alpha box [x1,y1,x2,y2] in native px
    // The visible box is centred on the foot point; the image origin is its bottom-centre.
    const cxNative = (bb[0] + bb[2]) / 2, oxNative = flip ? tex.width - cxNative : cxNative;
    o.img.setOrigin(oxNative / tex.width, bb[3] / tex.height).setFlipX(flip).setPosition(0, 0);
    o.k = k; o.slot = slotKey(o.u.side, row);
    // The Beast is centred on its slot, standing on the slot's foot line (a smaller Beast than the slot bounds stays inside its slot).
    const fx = slot.footX, fy = slot.footY;
    const apply = (): void => { o.img.setScale(k); const gw = Math.min(b.w, b.h * 1.15) * k; /* ground footprint: a wide wingspan or tail does not widen the shadow */ o.shadow.setSize(Math.max(40, gw * 0.9), Math.max(10, gw * 0.15)); (o.shadow.getData('contact') as Phaser.GameObjects.Ellipse).setSize(Math.max(24, gw * 0.5), Math.max(7, gw * 0.09)); o.ring.setSize(Math.max(50, b.w * k * 0.9), Math.max(14, b.w * k * 0.16)); o.marker.setPosition(0, -b.h * k - 40 * ps); };
    apply();
    if (snap || !o.root.visible || o.foot.lengthSq() === 0) o.root.setPosition(fx, fy); else this.scene.tweens.add({ targets: o.root, x: fx, y: fy, duration: 380, ease: 'Cubic.easeInOut' });
    o.foot.set(fx, fy);
    o.root.setDepth(fy);
    const pr = slot.plate;
    o.plate.setScale(ps).setPosition(pr.x, pr.y);
    o.idle?.stop();
    if (!o.down) o.idle = this.scene.tweens.add({ targets: o.img, scaleY: k * 1.022, scaleX: k * 0.992, duration: 950 + (row === 'mid' ? 140 : row === 'back' ? 260 : 0) + (o.u.side === 'enemy' ? 90 : 0), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  private refresh(o: UnitObj, tween: boolean): void {
    const u = o.u, r = Phaser.Math.Clamp(u.maxHp ? u.hp / u.maxHp : 0, 0, 1);
    const fill = r > 0.5 ? 0x6fc25a : r > 0.25 ? 0xd9b13b : 0xd2603a;
    o.hpFill.setFillStyle(fill);
    if (tween && o.shownHp !== u.hp) {
      const from = o.shownHp; o.shownHp = u.hp;
      this.scene.tweens.addCounter({ from, to: u.hp, duration: 380, onUpdate: (t) => { const v = t.getValue() ?? 0; o.hpFill.setScale(Phaser.Math.Clamp(u.maxHp ? v / u.maxHp : 0, 0, 1), 1); o.hpText.setText(`HP ${Math.round(v)} / ${u.maxHp}`); } });
    } else { o.shownHp = u.hp; o.hpFill.setScale(r, 1); o.hpText.setText(`HP ${u.hp} / ${u.maxHp}`); }
    o.badges.removeAll(true);
    let x = 0;
    const add = (shape: string, color: number, turns: string): void => { const b = this.badge(shape, color, turns); b.setPosition(x - 22, 0); o.badges.add(b); x -= 26; };
    if (u.defending) add('brace', 0xc9d6e0, '');
    for (const s of [...u.statuses].reverse()) { const st = STATUS_STYLE[s as StatusId]; if (st) add(st.shape, st.color, String(u.statusTurns[s] ?? '')); }
    const isCurrent = this.current === o.uid, isTarget = !!this.targetable?.has(o.uid);
    o.frame.setVisible(isCurrent || isTarget).setStrokeStyle(3, isTarget ? 0xff6a6a : 0xffe27a, 1);
    o.marker.setVisible(isCurrent && this.visible(o));
    o.ring.setVisible(isTarget && this.visible(o));
  }

  /** Compact status badge: distinct icon shape + remaining turns (colour is never the only cue). */
  private badge(shape: string, color: number, turns: string): Phaser.GameObjects.Container {
    const g = this.scene.add.graphics();
    g.fillStyle(0x120d0a, 0.9).fillRoundedRect(0, -9, 22, 18, 5).lineStyle(1.5, color, 1).strokeRoundedRect(0, -9, 22, 18, 5).fillStyle(color, 1);
    const cx = turns ? 7 : 11, cy = 0, P = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
    switch (shape) {
      case 'shield': g.fillPoints([P(cx - 4, cy - 5), P(cx + 4, cy - 5), P(cx + 4, cy + 1), P(cx, cy + 6), P(cx - 4, cy + 1)], true); break;
      case 'drop': g.fillCircle(cx, cy + 2, 3.5).fillTriangle(cx - 3.5, cy + 1, cx + 3.5, cy + 1, cx, cy - 6); break;
      case 'flame': g.fillTriangle(cx - 4, cy + 6, cx + 4, cy + 6, cx, cy - 6); break;
      case 'chevrons': g.fillTriangle(cx - 4, cy, cx + 4, cy, cx, cy - 5).fillTriangle(cx - 4, cy + 6, cx + 4, cy + 6, cx, cy + 1); break;
      case 'down': g.fillTriangle(cx - 4, cy - 4, cx + 4, cy - 4, cx, cy + 5); break;
      case 'star': { const pts: Phaser.Math.Vector2[] = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.2 : 5.2; const a = -Math.PI / 2 + (i * Math.PI) / 5; pts.push(P(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); } g.fillPoints(pts, true); break; }
      default: g.fillRect(cx - 4, cy - 4, 8, 8); break;
    }
    const kids: Phaser.GameObjects.GameObject[] = [g];
    if (turns) kids.push(this.scene.add.text(14, -7, turns, { fontFamily: 'system-ui, sans-serif', fontSize: '11px', color: '#f0e8d0', fontStyle: 'bold' }));
    return this.scene.add.container(0, 0, kids);
  }

  // ---- events ----------------------------------------------------------------------------------------------------------------------------------------
  private wait(ms: number): Promise<void> { return new Promise((r) => this.scene.time.delayedCall(ms, r)); }
  private tween(cfg: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> { return new Promise((r) => this.scene.tweens.add({ ...cfg, onComplete: () => r() })); }
  private U(uid: string): UnitObj | undefined { return this.units.get(uid); }
  private centre(o: UnitObj): { x: number; y: number } { const b = beastBounds(o.u.species); return { x: o.foot.x, y: o.foot.y - b.h * o.k * 0.5 }; }
  private cardElement(cardId: string): { element: string; category: string } { const c = services.data.cards[cardId]; return { element: c?.element ?? 'none', category: c?.category ?? 'standard' }; }

  /** Plays one server event. The model was already advanced by the caller (apply), so HP etc. are the new values. */
  async animate(e: BattleEvent): Promise<void> {
    const m = this.model!; this.current = m.current;
    switch (e.type) {
      case 'round_start': await this.showBanner(`Round ${e.round}`, 380); return;
      case 'turn_start': this.sync(m); return;
      case 'replacement': case 'switch': case 'reposition': this.sync(m); await this.wait(420); return;
      case 'card_used': return this.cardUsed(e.uid, e.cardId);
      case 'damage': return this.damage(e);
      case 'dot': { const o = this.U(e.uid); if (!o) return; const st = STATUS_STYLE[e.status as StatusId]; this.flash(o, st?.color ?? 0xffffff); this.number(o, `${e.damage}`, st ? '#' + st.color.toString(16).padStart(6, '0') : '#ffffff', 0.04); this.refresh(o, true); await this.wait(380); return; }
      case 'heal': { const o = this.U(e.uid); if (!o) return; const c = this.centre(o); this.sparkles(c.x, c.y, 0x7fe08a, 'vfx_speck'); this.number(o, `+${e.amount}`, '#8ff0a0', 0.048); this.refresh(o, true); await this.wait(450); return; }
      case 'status_applied': case 'status_expired': return this.statusPop(e.uid, e.status, e.type === 'status_applied');
      case 'defend': { const o = this.U(e.uid); if (!o) return; const c = this.centre(o); this.ring(c.x, o.foot.y, 0xc9d6e0, 1.1); this.refresh(o, false); await this.wait(350); return; }
      case 'faint': return this.defeat(e.uid);
      case 'capture_attempt': return this.capture(e.uid, e.target, e.success, 1 + (Math.abs(e.roll) % 3));
      case 'flee_attempt': await this.showBanner(e.success ? 'Got away!' : 'Could not get away', 500); return;
      case 'battle_end': return this.finish(e.result.outcome);
      default: return;
    }
  }

  private async cardUsed(uid: string, cardId: string): Promise<void> {
    const a = this.U(uid); if (!a) return; this.lastActor = uid; this.lastCard = cardId;
    const { element } = this.cardElement(cardId), col = ACCENT[element] ?? ACCENT.none!;
    const c = this.centre(a);
    await this.tween({ targets: a.img, scaleX: a.k * 1.06, scaleY: a.k * 0.92, duration: 130, ease: 'Sine.easeOut' });          // anticipation squash
    this.pop('vfx_glow', c.x, c.y, col, 1.6, 360);
    this.scene.tweens.add({ targets: a.img, scaleX: a.k, scaleY: a.k, duration: 100 });
    await this.wait(120);
  }

  private async damage(e: Extract<BattleEvent, { type: 'damage' }>): Promise<void> {
    const t = this.U(e.uid); if (!t) return;
    const strong = e.elementMod > 100, resisted = e.elementMod < 100;
    const actor = this.U(e.source) ?? this.U(this.lastActor);
    const card = this.cardElement(this.lastCard), col = ACCENT[card.element] ?? ACCENT.none!;
    if (actor && actor.u.side !== t.u.side) {                                                                                         // lunge toward the target
      const dx = (t.foot.x - actor.foot.x) * 0.5, dy = (t.foot.y - actor.foot.y) * 0.25;
      await this.tween({ targets: actor.root, x: actor.foot.x + dx, y: actor.foot.y + dy, duration: 160, ease: 'Cubic.easeIn' });
      this.scene.tweens.add({ targets: actor.root, x: actor.foot.x, y: actor.foot.y, duration: 280, delay: 140, ease: 'Cubic.easeOut' });
    }
    const c = this.centre(t);
    this.pop('vfx_burst', c.x, c.y, col, 1.7, 420);
    this.pop(card.element === 'elem_flora' ? 'vfx_leaf' : card.element === 'elem_volt' ? 'vfx_spark' : 'vfx_slash', c.x, c.y, col, 1.4, 360);
    this.scene.cameras.main.shake(strong ? 220 : 140, (strong ? 9 : 5) / this.scene.scale.height * 2);
    this.flash(t, 0xffffff);
    const dir = t.u.side === 'player' ? -1 : 1;
    this.scene.tweens.add({ targets: t.root, x: t.foot.x + dir * (strong ? 22 : 12), duration: 70, yoyo: true });
    const mark = (strong ? EFFECT_MARK[125] : resisted ? EFFECT_MARK[80] : '') + (e.guarded ? (strong || resisted ? ' · ' : '') + 'Guarded' : '') + (e.defending ? (strong || resisted || e.guarded ? ' · ' : '') + 'Defending' : '');
    this.number(t, String(e.amount), strong ? '#ffd24a' : resisted ? '#b9c4cc' : '#ffffff', strong ? 0.062 : resisted ? 0.042 : 0.052, mark);
    this.refresh(t, true);
    await this.wait(strong ? 520 : 420);
  }

  private async statusPop(uid: string, status: string, applied: boolean): Promise<void> {
    const o = this.U(uid); if (!o) return; const st = STATUS_STYLE[status as StatusId];
    this.refresh(o, false);
    const b = beastBounds(o.u.species);
    const tx = this.scene.add.text(o.foot.x, o.foot.y - b.h * o.k - 6, (applied ? '' : 'Cured: ') + (st?.label ?? status.replace('status_', '')), { fontFamily: FONT, fontSize: Math.round(this.scene.scale.height * 0.03) + 'px', color: '#' + (st?.color ?? 0xffffff).toString(16).padStart(6, '0'), fontStyle: 'bold', stroke: '#140a06', strokeThickness: 5 }).setOrigin(0.5).setDepth(8000);
    this.scene.tweens.add({ targets: tx, y: tx.y - 34, alpha: 0, duration: 900, delay: 250, onComplete: () => tx.destroy() });
    await this.wait(360);
  }

  private async defeat(uid: string): Promise<void> {
    const o = this.U(uid); if (!o) return; o.idle?.stop(); o.down = true;
    this.scene.cameras.main.shake(260, 10 / this.scene.scale.height * 2);
    o.plate.setVisible(false);
    this.scene.tweens.add({ targets: [o.shadow, o.shadow.getData('contact')], alpha: 0, duration: 650, delay: 250 });   // the shadow stays under the fallen Beast, then fades with it
    await this.tween({ targets: o.img, angle: o.u.side === 'player' ? -78 : 78, y: 8, alpha: 0, duration: 650, ease: 'Cubic.easeIn' });
    const c = this.centre(o); this.pop('vfx_dust', c.x, o.foot.y - 20, 0xd8cdb0, 1.6, 600);
    o.shadow.setAlpha(0); (o.shadow.getData('contact') as Phaser.GameObjects.Ellipse).setAlpha(0); o.root.setVisible(false); o.img.setAngle(0).setAlpha(1).setY(0);
  }

  private async capture(by: string, target: string, success: boolean, shakes: number): Promise<void> {
    const t = this.U(target); if (!t) return;
    const pl = this.U(by) ?? [...this.units.values()].find((x) => x.u.side === 'player' && this.visible(x)) ?? t;
    const pc = this.centre(pl), sc = this.scene.scale.height / 1000;
    const cap = this.scene.add.image(pc.x, pc.y, 'capsule').setDepth(8500).setScale(sc * 1.2);
    const tc = this.centre(t);
    await this.tween({ targets: cap, x: tc.x, y: { value: tc.y, ease: 'Sine.easeIn' }, angle: 540, duration: 650, ease: 'Sine.easeOut' });
    this.pop('vfx_burst', tc.x, tc.y, 0xfff0b0, 1.4, 300);
    await this.tween({ targets: t.img, scaleX: 0.02, scaleY: 0.02, alpha: 0, duration: 340, ease: 'Cubic.easeIn' });
    await this.tween({ targets: cap, y: t.foot.y - 20, duration: 300, ease: 'Bounce.easeOut' });
    for (let i = 0; i < shakes; i++) { await this.tween({ targets: cap, angle: { from: -22, to: 22 }, duration: 160, yoyo: true }); await this.wait(260); }
    if (success) { this.pop('vfx_glow', cap.x, cap.y, 0xffe48a, 2.4, 700); this.sparkles(cap.x, cap.y, 0xffe48a, 'vfx_spark'); await this.wait(400); await this.tween({ targets: cap, alpha: 0, duration: 300 }); cap.destroy(); }
    else { this.pop('vfx_burst', cap.x, cap.y, 0xd2603a, 1.3, 300); cap.destroy(); t.img.setScale(t.k).setAlpha(1); await this.wait(300); }
  }

  private async finish(outcome: string): Promise<void> {
    if (outcome === 'victory' || outcome === 'captured') {
      for (const o of this.units.values()) if (o.u.side === 'player' && this.visible(o)) { o.idle?.stop(); this.scene.tweens.add({ targets: o.img, scaleY: o.k * 1.07, scaleX: o.k * 0.97, duration: 260, yoyo: true, repeat: 2, ease: 'Sine.easeInOut' }); /* grounded triumph: stretch tall on the spot, feet never leave the ground */ const c = this.centre(o); this.sparkles(c.x, c.y, 0xf6dc8a, 'vfx_speck'); }
      this.pop('vfx_burst', this.scene.scale.width / 2, this.stageH * 0.4, 0xf6dc8a, 3, 900);
      await this.showBanner(outcome === 'captured' ? 'Captured!' : 'Victory!', 700);
    } else if (outcome === 'defeat') await this.showBanner('Defeat', 700);
    else if (outcome === 'draw') await this.showBanner('Stalemate', 700);
  }

  private async showBanner(text: string, hold: number): Promise<void> {
    const { width: W } = this.scene.scale;
    this.banner.setText(text).setPosition(W / 2, this.stageH * 0.2).setFontSize(Math.round(Math.max(24, this.scene.scale.height * 0.045))).setAlpha(0).setScale(0.8);
    await this.tween({ targets: this.banner, alpha: 1, scale: 1, duration: 200, ease: 'Back.easeOut' });
    await this.wait(hold);
    await this.tween({ targets: this.banner, alpha: 0, duration: 240 });
  }

  // ---- effects ---------------------------------------------------------------------------------------------------------------------------------------
  private flash(o: UnitObj, tint: number): void { o.img.setTintFill(tint); this.scene.time.delayedCall(90, () => o.img.clearTint()); }
  private pop(key: string, x: number, y: number, tint: number, scale: number, ms: number): void {
    if (!this.scene.textures.exists(key)) return;
    const s = this.scene.add.image(x, y, key).setDepth(7000).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setScale(scale * 0.4).setAlpha(0.95).setRotation(Phaser.Math.FloatBetween(-0.4, 0.4));
    this.scene.tweens.add({ targets: s, scale: scale * (this.scene.scale.height / 900), alpha: 0, duration: ms, ease: 'Cubic.easeOut', onComplete: () => s.destroy() });
  }
  private ring(x: number, y: number, tint: number, scale: number): void {
    if (!this.scene.textures.exists('vfx_ringground')) return;
    const s = this.scene.add.image(x, y, 'vfx_ringground').setDepth(90).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setScale(0.3 * scale).setAlpha(0.9);
    this.scene.tweens.add({ targets: s, scale: 1.3 * scale * (this.scene.scale.height / 1000), alpha: 0, duration: 500, ease: 'Cubic.easeOut', onComplete: () => s.destroy() });
  }
  private sparkles(x: number, y: number, tint: number, key: string): void {
    if (!this.scene.textures.exists(key)) return;
    for (let i = 0; i < 12; i++) {
      const s = this.scene.add.image(x + Phaser.Math.Between(-50, 50), y + Phaser.Math.Between(-20, 50), key).setDepth(7000).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setScale(Phaser.Math.FloatBetween(0.2, 0.5)).setAlpha(0);
      this.scene.tweens.add({ targets: s, y: s.y - Phaser.Math.Between(60, 130), alpha: { from: 0.9, to: 0 }, duration: Phaser.Math.Between(600, 1000), delay: i * 40, onComplete: () => s.destroy() });
    }
  }
  private number(o: UnitObj, text: string, color: string, rel: number, mark = ''): void {
    const b = beastBounds(o.u.species), x = o.foot.x, y = o.foot.y - b.h * o.k * 0.85, fs = Math.round(this.scene.scale.height * rel);
    const t = this.scene.add.text(x, y, text, { fontFamily: FONT, fontSize: fs + 'px', color, fontStyle: 'bold', stroke: '#1a0e08', strokeThickness: 7 }).setOrigin(0.5).setDepth(8000);
    const mk = mark ? this.scene.add.text(x, y + fs * 0.75, mark, { fontFamily: 'system-ui, sans-serif', fontSize: Math.round(fs * 0.34) + 'px', color, stroke: '#1a0e08', strokeThickness: 4 }).setOrigin(0.5).setDepth(8000) : null;
    this.scene.tweens.add({ targets: [t, ...(mk ? [mk] : [])], y: '-=' + fs * 1.1, alpha: { from: 1, to: 0 }, duration: 900, ease: 'Cubic.easeOut', delay: 150, onComplete: () => { t.destroy(); mk?.destroy(); } });
  }
}
