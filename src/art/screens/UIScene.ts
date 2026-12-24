import Phaser from 'phaser';
import { ACCENT } from '../battle/view';
import { COL, FONT, bar, button, field, heading, panel, text, toast, tooltip, u } from '../kit';
import { SAMPLE_BEASTS, STARTERS } from './data';

const ELEM_KEY: Record<string, string> = { Flora: 'elem_flora', Terra: 'elem_terra', Venom: 'elem_venom', Aqua: 'elem_aqua', Volt: 'elem_volt', Mecha: 'elem_mecha', Arcane: 'elem_arcane' };
export type ScreenName = 'login' | 'register' | 'creation' | 'starter' | 'collection' | 'formation' | 'tamercenter' | 'wallet' | 'harvest' | 'result' | 'dialogue' | 'quest' | 'hub';
export const SCREENS: ScreenName[] = ['login', 'register', 'creation', 'starter', 'collection', 'formation', 'tamercenter', 'wallet', 'harvest', 'result', 'dialogue', 'quest', 'hub'];

/** Visual UI screens (ART). Presentation only: callbacks (`on`) are where ENG's client/server adapter plugs in. Wording is the Godot client's, owned by ENG/DES. */
export class UIScene extends Phaser.Scene {
  private screenName: ScreenName = 'login';
  private root!: Phaser.GameObjects.Container;
  on: Record<string, (...a: unknown[]) => void> = {};
  private selected = 0;

  constructor() { super('UI'); }
  init(d: { screen?: ScreenName }): void { this.screenName = d.screen ?? 'login'; this.selected = 0; }

  preload(): void {
    for (let i = 1; i <= 8; i++) { const id = `beast_ph_0${i}`; if (!this.textures.exists(id + '_p')) this.load.image(id + '_p', `assets/beasts/${id}/${id}__portrait.png`); }
    if (!this.textures.exists('logo')) this.load.image('logo', 'assets/brand/hiraya__logo_cutout_v1.png');
    if (!this.textures.exists('bg_forest')) this.load.image('bg_forest', 'assets/environments/battle_bg__hab_forest_v0.png');
  }

  create(): void { this.scale.on('resize', () => this.build()); this.build(); }
  show(s: ScreenName): void { this.screenName = s; this.selected = 0; this.build(); }

  private build(): void {
    this.root?.destroy(true); this.children.list.filter(c => c instanceof Phaser.GameObjects.DOMElement).forEach(c => c.destroy());
    const { width: W, height: H } = this.scale, k = u(this);
    this.root = this.add.container(0, 0);
    const bg = this.add.image(W / 2, H / 2, 'bg_forest'); bg.setScale(Math.max(W / bg.width, H / bg.height));
    this.root.add([bg, this.add.rectangle(W / 2, H / 2, W, H, 0x050805, 0.55)]);
    (this as unknown as Record<string, (W: number, H: number, k: number) => void>)['s_' + this.screenName](W, H, k);
  }

  private card(w: number, h: number, title: string, k: number): Phaser.GameObjects.Container {
    const { width: W, height: H } = this.scale;
    const p = panel(this, w, h); p.setPosition(W / 2, H / 2);
    p.add(heading(this, 0, -h / 2 + 34 * k, title, 30 * k));
    this.root.add(p);
    return p;
  }
  private fieldRow(p: Phaser.GameObjects.Container, y: number, w: number, k: number, ph: string, pw = false): void {
    const { width: W, height: H } = this.scale;
    field(this, W / 2, H / 2 + y, w, 46 * k, ph, pw);
    void p;
  }

  // ---- account ----
  s_login(W: number, H: number, k: number): void {
    const logo = this.add.image(W / 2, H / 2 - 270 * k, 'logo').setScale(Math.min(0.22 * k, (H * 0.2) / this.textures.get('logo').getSourceImage().height * 1.0));
    this.root.add(logo);
    const w = Math.min(W * 0.92, 460 * k), h = 330 * k, p = this.card(w, h, 'Sign in', k);
    this.fieldRow(p, -36 * k, w - 60 * k, k, 'Email'); this.fieldRow(p, 24 * k, w - 60 * k, k, 'Password', true);
    p.add(button(this, 0, 92 * k, 'Sign in', w - 60 * k, 48 * k, () => toast(this, 'Wrong email or password.', 2400, 'error')));
    p.add(button(this, 0, 148 * k, 'New here? Create an account', w - 60 * k, 40 * k, () => this.show('register'), 'ghost'));
  }
  s_register(W: number, H: number, k: number): void {
    const w = Math.min(W * 0.92, 460 * k), h = 400 * k, p = this.card(w, h, 'Create account', k);
    this.fieldRow(p, -70 * k, w - 60 * k, k, 'Email'); this.fieldRow(p, -10 * k, w - 60 * k, k, 'Password', true); this.fieldRow(p, 50 * k, w - 60 * k, k, 'Repeat password', true);
    p.add(button(this, 0, 118 * k, 'Create account', w - 60 * k, 48 * k, () => this.show('creation')));
    p.add(button(this, 0, 172 * k, 'I already have an account', w - 60 * k, 40 * k, () => this.show('login'), 'ghost'));
  }
  s_creation(W: number, H: number, k: number): void {
    const w = Math.min(W * 0.95, 820 * k), h = Math.min(H * 0.92, 520 * k), p = this.card(w, h, 'Create your Tamer', k);
    this.fieldRow(p, -h / 2 + 100 * k, w * 0.5, k, 'Tamer name');
    const rows = ['Body type', 'Skin tone', 'Hair style', 'Hair colour', 'Starting outfit'];
    rows.forEach((r, i) => {
      const y = -h / 2 + 160 * k + i * 44 * k;
      p.add(text(this, -w / 2 + 40 * k, y - 10 * k, r, 17 * k, COL.dim));
      ['◀', 'Option 1', '▶'].forEach((s, j) => p.add(button(this, w * 0.05 + (j - 1) * 130 * k, y, s, j === 1 ? 140 * k : 46 * k, 36 * k, () => undefined, 'secondary')));
    });
    p.add(button(this, w * 0.2, h / 2 - 44 * k, 'Start adventure', 240 * k, 48 * k, () => this.show('starter')));
    p.add(button(this, -w * 0.28, h / 2 - 44 * k, 'Sign out', 140 * k, 40 * k, () => this.show('login'), 'ghost'));
  }
  s_starter(W: number, H: number, k: number): void {
    const w = Math.min(W * 0.96, 980 * k), h = Math.min(H * 0.9, 600 * k), p = this.card(w, h, 'Choose your first Beast', k);
    p.add(text(this, 0, -h / 2 + 70 * k, "You can't change the choice later.", 16 * k, COL.dim).setOrigin(0.5));
    const cw = (w - 100 * k) / 3;
    STARTERS.forEach((s, i) => {
      const x = (i - 1) * (cw + 16 * k), sel = i === this.selected, acc = ACCENT[ELEM_KEY[s.element]] ?? COL.gold;
      const cardBg = this.add.rectangle(x, -8 * k, cw, h * 0.64, sel ? 0x2d2216 : COL.panel2, 1).setStrokeStyle(sel ? 4 : 2, sel ? COL.goldHi : acc, sel ? 1 : 0.7).setInteractive({ useHandCursor: true });
      cardBg.on('pointerup', () => { this.selected = i; this.build(); });
      const portrait = this.add.image(x, -h * 0.14, s.id + '_p'); portrait.setScale(Math.min(cw * 0.8 / portrait.width, h * 0.3 / portrait.height));
      p.add([cardBg, portrait, text(this, x, h * 0.06, s.name, 22 * k, '#f0dca0', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0.5), text(this, x, h * 0.06 + 28 * k, s.element, 15 * k, '#' + acc.toString(16).padStart(6, '0')).setOrigin(0.5), text(this, x, h * 0.06 + 54 * k, s.blurb, 14 * k, COL.cream, { align: 'center', wordWrap: { width: cw - 20 * k } }).setOrigin(0.5, 0)]);
    });
    p.add(text(this, 0, h / 2 - 84 * k, 'Your first Beast is free.', 16 * k, COL.ok).setOrigin(0.5));
    p.add(button(this, 0, h / 2 - 40 * k, `Choose ${STARTERS[this.selected].name}`, 300 * k, 48 * k, () => toast(this, 'Your first Beast joined you.', 2000, 'ok')));
  }

  // ---- beasts ----
  s_collection(W: number, H: number, k: number): void {
    const w = Math.min(W * 0.97, 1100 * k), h = Math.min(H * 0.94, 640 * k), p = this.card(w, h, 'Your Beasts', k);
    const lw = w * 0.52, x0 = -w / 2 + 28 * k + lw / 2, rowH = 82 * k;
    SAMPLE_BEASTS.forEach((b, i) => {
      const y = -h / 2 + 96 * k + i * (rowH + 8 * k), sel = i === this.selected, acc = ACCENT[ELEM_KEY[b.element]] ?? COL.gold;
      const r = this.add.rectangle(x0, y, lw, rowH, sel ? 0x33261a : COL.panel2).setStrokeStyle(sel ? 3 : 1, sel ? COL.goldHi : 0x5a4d38).setInteractive({ useHandCursor: true });
      r.on('pointerup', () => { this.selected = i; this.build(); });
      const pt = this.add.image(x0 - lw / 2 + rowH / 2, y, b.id + '_p').setScale((rowH - 10 * k) / 512);
      const chip = this.add.rectangle(x0 - lw / 2 + 3, y, 6, rowH - 8, acc);
      p.add([r, chip, pt, text(this, x0 - lw / 2 + rowH + 10 * k, y - 28 * k, `${b.name}   L${b.level}   ${b.rarity}`, 19 * k, '#f6f0dc', { fontFamily: FONT, fontStyle: 'bold' }), text(this, x0 - lw / 2 + rowH + 10 * k, y + 4 * k, b.state, 14 * k, b.state === 'Damaged' ? '#f0c070' : COL.dim)]);
      p.add(bar(this, x0 - lw / 2 + rowH + 10 * k, y + 28 * k, lw - rowH - 30 * k, 8 * k, b.hp / b.hpMax, b.hp / b.hpMax > 0.5 ? 0x6fc25a : 0xd9b13b));
    });
    const b = SAMPLE_BEASTS[this.selected], dx = w / 2 - w * 0.22, acc = ACCENT[ELEM_KEY[b.element]] ?? COL.gold;
    const big = this.add.image(dx, -h / 2 + 150 * k, b.id + '_p'); big.setScale(Math.min(w * 0.34 / big.width, h * 0.3 / big.height));
    p.add([this.add.rectangle(dx, -h / 2 + 150 * k, w * 0.36, h * 0.32, COL.panel2).setStrokeStyle(2, acc), big]);
    p.add(text(this, dx, -h / 2 + 150 * k + h * 0.18 + 10 * k, `${b.name}  L${b.level}`, 24 * k, '#f0dca0', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0.5, 0));
    p.add(text(this, dx, -h / 2 + 150 * k + h * 0.18 + 44 * k, `${b.element} · ${b.rarity}\n${b.state}\n${b.stats}`, 14 * k, COL.cream, { align: 'center', wordWrap: { width: w * 0.36 }, lineSpacing: 4 }).setOrigin(0.5, 0));
    p.add(button(this, dx - 80 * k, h / 2 - 90 * k, 'Add to party', 150 * k, 42 * k, () => toast(this, 'Added to your party.', 1800, 'ok'), 'primary', !b.starter));
    p.add(button(this, dx + 80 * k, h / 2 - 90 * k, 'Harvest', 140 * k, 42 * k, () => this.show('harvest'), 'danger', !b.starter));
    if (b.starter) p.add(text(this, dx, h / 2 - 50 * k, 'Starter Beast: it can never be harvested.', 13 * k, COL.dim).setOrigin(0.5));
    p.add(button(this, w / 2 - 70 * k, -h / 2 + 34 * k, 'Close', 100 * k, 38 * k, () => this.show('hub'), 'secondary'));
  }
  s_formation(W: number, H: number, k: number): void {
    const w = Math.min(W * 0.96, 980 * k), h = Math.min(H * 0.92, 580 * k), p = this.card(w, h, 'Your formation', k);
    p.add(text(this, 0, -h / 2 + 68 * k, 'Positions cannot change once the battle starts.', 15 * k, COL.dim).setOrigin(0.5));
    const rows: ('Back' | 'Mid' | 'Front')[] = ['Back', 'Mid', 'Front'];
    const cellW = (w * 0.55) / 3 - 10 * k;
    rows.forEach((r, i) => {
      const x = -w * 0.2 + (i - 1) * (cellW + 12 * k), b = SAMPLE_BEASTS[i];
      p.add(this.add.rectangle(x, 0, cellW, h * 0.44, COL.panel2).setStrokeStyle(2, COL.gold, 0.8));
      p.add(text(this, x, -h * 0.22 - 22 * k, r, 16 * k, '#f0dca0', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0.5));
      const im = this.add.image(x, -4 * k, b.id + '_p'); im.setScale(Math.min((cellW - 16 * k) / im.width, h * 0.26 / im.height)); p.add(im);
      p.add(text(this, x, h * 0.14, `${b.name} L${b.level}`, 15 * k, COL.cream).setOrigin(0.5));
    });
    const ex = w * 0.33;
    p.add(this.add.rectangle(ex, -h * 0.02, w * 0.28, h * 0.62, 0x1d1510).setStrokeStyle(2, 0xe07a5f, 0.8));
    p.add(text(this, ex, -h * 0.3, 'Wild Beast ahead', 16 * k, '#f2b5a0', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0.5));
    const eb = this.add.image(ex, -h * 0.06, 'beast_ph_02_p'); eb.setScale(Math.min(w * 0.22 / eb.width, h * 0.34 / eb.height)); p.add(eb);
    p.add(text(this, ex, h * 0.18, 'Mudhorn · L6', 15 * k, COL.cream).setOrigin(0.5));
    p.add(text(this, ex, h * 0.24, 'The Beast will still be here.', 13 * k, COL.dim).setOrigin(0.5));
    p.add(button(this, w * 0.15, h / 2 - 44 * k, 'Start battle', 220 * k, 48 * k, () => this.on.start?.()));
    p.add(button(this, -w * 0.15, h / 2 - 44 * k, 'Cancel', 140 * k, 40 * k, () => this.show('hub'), 'secondary'));
  }
  s_tamercenter(W: number, H: number, k: number): void {
    const w = Math.min(W * 0.96, 900 * k), h = Math.min(H * 0.92, 560 * k), p = this.card(w, h, 'Tamer Center', k);
    p.add(button(this, 0, -h / 2 + 90 * k, 'Recover all', w - 80 * k, 44 * k, () => toast(this, 'Recovery started.', 1800, 'ok')));
    p.add(text(this, -w / 2 + 40 * k, -h / 2 + 128 * k, 'Recovery takes 00:30 for a damaged Beast and 02:00 for a fainted one.', 14 * k, COL.dim));
    SAMPLE_BEASTS.slice(0, 2).forEach((b, i) => {
      const y = -h / 2 + 190 * k + i * 74 * k;
      p.add(this.add.rectangle(0, y, w - 80 * k, 64 * k, COL.panel2).setStrokeStyle(1, 0x5a4d38));
      p.add(this.add.image(-w / 2 + 70 * k, y, b.id + '_p').setScale(54 * k / 512));
      p.add(text(this, -w / 2 + 110 * k, y - 20 * k, `${b.name}  L${b.level}   HP ${b.hp} / ${b.hpMax}`, 17 * k, '#f6f0dc', { fontFamily: FONT, fontStyle: 'bold' }));
      p.add(text(this, -w / 2 + 110 * k, y + 6 * k, i === 0 ? 'Damaged' : 'Recovering... 00:21', 14 * k, i === 0 ? '#f0c070' : COL.ok));
      p.add(button(this, w / 2 - 250 * k, y, 'Recover', 110 * k, 38 * k, () => undefined, 'secondary', i === 0));
      p.add(button(this, w / 2 - 120 * k, y, 'Use Healing Potion', 170 * k, 38 * k, () => undefined, 'secondary', i === 0));
    });
    p.add(text(this, -w / 2 + 40 * k, h / 2 - 90 * k, 'Healing Potions: 1\nBeast Candy: purchases are not available yet.', 14 * k, COL.dim, { lineSpacing: 4 }));
    p.add(button(this, w / 2 - 80 * k, h / 2 - 44 * k, 'Close', 110 * k, 40 * k, () => this.show('hub'), 'secondary'));
  }
  s_wallet(W: number, H: number, k: number): void {
    const w = Math.min(W * 0.92, 520 * k), h = 440 * k, p = this.card(w, h, 'Wallet', k);
    [['Gained in play', 'BC 1,250'], ['From harvesting', 'BE 0']].forEach((r, i) => {
      const y = -50 * k + i * 90 * k;
      p.add(this.add.rectangle(0, y, w - 60 * k, 72 * k, COL.panel2).setStrokeStyle(1, 0x5a4d38));
      p.add(text(this, -w / 2 + 50 * k, y - 22 * k, r[0], 14 * k, COL.dim)); p.add(text(this, -w / 2 + 50 * k, y - 2 * k, r[1], 28 * k, '#f0dca0', { fontFamily: FONT, fontStyle: 'bold' }));
    });
    p.add(text(this, 0, 130 * k, 'Reference values are not payouts.', 13 * k, COL.dim).setOrigin(0.5));
    p.add(button(this, 0, 170 * k, 'Withdraw – soon', w - 100 * k, 42 * k, () => undefined, 'secondary', false));
    p.add(text(this, 0, 200 * k, 'Withdrawals open later.', 12 * k, COL.dim).setOrigin(0.5));
  }
  s_harvest(W: number, H: number, k: number): void {
    const w = Math.min(W * 0.94, 560 * k), h = 440 * k, p = this.card(w, h, 'Harvest Stinkbloom?', k);
    p.add(text(this, 0, -80 * k, '⚠ Harvesting is PERMANENT.', 22 * k, '#f2a58f', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0.5));
    p.add(text(this, 0, -40 * k, '⚠ This Beast cannot be recovered, traded back or re-tamed.', 15 * k, COL.cream, { align: 'center', wordWrap: { width: w - 80 * k } }).setOrigin(0.5, 0));
    const ring = this.add.graphics(); ring.lineStyle(8 * k, 0x3a2d20).strokeCircle(0, 70 * k, 42 * k); ring.lineStyle(8 * k, 0xe0836a).beginPath().arc(0, 70 * k, 42 * k, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.1).strokePath(); p.add(ring);
    p.add(text(this, 0, 70 * k, '55%', 18 * k, '#f2b5a0', { fontStyle: 'bold' }).setOrigin(0.5));
    p.add(button(this, 0, 150 * k, 'Hold to harvest permanently', w - 100 * k, 48 * k, () => undefined, 'danger'));
    p.add(button(this, 0, 196 * k, 'Keep my Beast', 200 * k, 36 * k, () => this.show('collection'), 'ghost'));
  }

  // ---- play ----
  s_result(W: number, H: number, k: number): void {
    const w = Math.min(W * 0.92, 560 * k), h = 400 * k, p = this.card(w, h, 'Victory!', k);
    ['You defeated the wild Mudhorn.', 'Hoodfang gained 100 EXP.', 'Hoodfang reached Level 6!'].forEach((l, i) => p.add(text(this, 0, -70 * k + i * 36 * k, l, 19 * k, COL.cream).setOrigin(0.5)));
    p.add(text(this, 0, 70 * k, 'Next: Win more battles in the forest to grow stronger.', 15 * k, COL.dim, { align: 'center', wordWrap: { width: w - 60 * k } }).setOrigin(0.5));
    p.add(button(this, 0, 140 * k, 'Continue', 220 * k, 48 * k, () => this.show('hub')));
  }
  s_dialogue(W: number, H: number, k: number): void {
    const w = Math.min(W * 0.94, 900 * k), h = 190 * k;
    const p = panel(this, w, h); p.setPosition(W / 2, H - h / 2 - 28 * k); this.root.add(p);
    const nameTag = this.add.rectangle(-w / 2 + 130 * k, -h / 2, 220 * k, 38 * k, COL.panel2).setStrokeStyle(2, COL.gold);
    p.add([nameTag, text(this, -w / 2 + 130 * k, -h / 2, 'Trail Scout', 19 * k, '#f0dca0', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0.5)]);
    const por = this.add.image(-w / 2 + 90 * k, 0, 'beast_ph_03_p').setScale(0); p.add(por);
    p.add(text(this, -w / 2 + 40 * k, -h / 2 + 36 * k, 'Sample copy: DES owns NPC text. The box types out line by line,\nshows the speaker, and waits for a tap or key.', 20 * k, COL.cream, { wordWrap: { width: w - 80 * k }, lineSpacing: 6 }));
    p.add(button(this, w / 2 - 190 * k, h / 2 - 34 * k, 'Battle', 140 * k, 40 * k, () => undefined)); p.add(button(this, w / 2 - 60 * k, h / 2 - 34 * k, 'Not now', 110 * k, 40 * k, () => undefined, 'secondary'));
    p.add(text(this, w / 2 - 30 * k, h / 2 - 76 * k, '▼', 20 * k, '#f0c84a').setOrigin(0.5));
  }
  s_quest(W: number, H: number, k: number): void {
    const w = Math.min(W * 0.94, 560 * k), h = 380 * k, p = this.card(w, h, 'Discovery', k);
    [['Eel Pool', 'Found', true], ['Footbridge', 'Found', true], ['Glimmer Hollow', 'Beyond the Cave Gate', false]].forEach((r, i) => {
      const y = -70 * k + i * 62 * k;
      p.add(this.add.rectangle(0, y, w - 60 * k, 52 * k, COL.panel2).setStrokeStyle(1, 0x5a4d38));
      p.add(text(this, -w / 2 + 50 * k, y - 16 * k, String(r[0]), 18 * k, r[2] ? '#f0dca0' : COL.dim, { fontFamily: FONT, fontStyle: 'bold' })); p.add(text(this, -w / 2 + 50 * k, y + 6 * k, String(r[1]), 13 * k, COL.dim));
      p.add(text(this, w / 2 - 50 * k, y, r[2] ? '✓' : '•', 24 * k, r[2] ? COL.ok : COL.dim).setOrigin(0.5));
    });
    p.add(text(this, 0, 120 * k, 'Head to the forest north-west of town. Wild Beasts live there.', 15 * k, COL.cream, { align: 'center', wordWrap: { width: w - 80 * k } }).setOrigin(0.5, 0));
  }
  s_hub(W: number, H: number, k: number): void {
    const logo = this.add.image(W / 2, H * 0.22, 'logo'); logo.setScale(Math.min((H * 0.3) / logo.height, (W * 0.6) / logo.width)); this.root.add(logo);
    const labels: [string, ScreenName][] = [['Collection', 'collection'], ['Formation', 'formation'], ['Tamer Center', 'tamercenter'], ['Wallet', 'wallet'], ['Discovery', 'quest']];
    labels.forEach(([l, s], i) => this.root.add(button(this, W / 2, H * 0.46 + i * 58 * k, l, 320 * k, 46 * k, () => this.show(s), i === 0 ? 'primary' : 'secondary')));
    const tip = this.add.rectangle(W / 2 + 190 * k, H * 0.46, 30 * k, 30 * k, 0, 0).setInteractive();
    tip.on('pointerover', () => { const t = tooltip(this, W / 2 + 200 * k, H * 0.46, 'Recovery', 'Fainted Beasts recover at the Tamer Center.'); tip.once('pointerout', () => t.destroy()); });
    this.root.add(tip);
  }
}
