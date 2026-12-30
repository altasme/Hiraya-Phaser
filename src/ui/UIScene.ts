import { TEST_TOOLS } from '../test_tools';
import { hasArt, portraitUrl, loadBeasts, readBeastBoxes, BEAST_SET } from '../art/beasts';
import { recipientBeast } from './result_recipient';
import Phaser from 'phaser';
import { ACCENT } from '../battle/presentation';
import { COL, FONT, bar, beginFields, button, clearFields, endFields, field, heading, panel, text, toast, tooltip, u } from './kit';
import { PALETTE, TEXT } from './tokens';
import { services } from '../services';
import { UI_TEST } from './flag';
import { iconify, uiIcon } from './icons';
import { bodyArt, glow, elementChip, statBar, PORTRAITS_REQUESTED } from './beastart';
import { AUDIO_TEST, audioOn, battleResult, sfx, menuMusic, setVolumes, volumes } from '../audio/hooks';
import { CREATOR_TEST, preloadLayers } from '../world/looktex';
import { buildCreator } from './creator';
import { nameOf, prettyId } from '../data/names';
import { str } from '../data/gamedata';
import { errorText } from '../world/reasons';
import { objectiveKey } from '../world/objective';
import { FormationModel } from '../collection/formation_model';
import { newIdemKey } from '../net/api';
import type { ApiResult, Beast, BattleResult, BattleView, RecoveryCenter, RowName, Wallet } from '../net/protocol';

// UI screens: ART's look (kit.ts, layouts) driven by LIVE server data. Every value on these screens was read from the server when the screen opened (or re-read after an action);
// the scene keeps no game state of its own beyond the selection. Buttons only send commands; the server decides.
export type ScreenName = 'login' | 'register' | 'creation' | 'starter' | 'collection' | 'formation' | 'tamercenter' | 'wallet' | 'harvest' | 'result' | 'dialogue' | 'quest' | 'hub';
export const SCREENS: ScreenName[] = ['login', 'register', 'creation', 'starter', 'collection', 'formation', 'tamercenter', 'wallet', 'harvest', 'result', 'dialogue', 'quest', 'hub'];

interface Init { screen?: ScreenName; overlay?: boolean; npcId?: string; setup?: BattleView; source?: string; result?: ResultData; beastId?: string; fromHub?: boolean }
export interface ResultData { view: BattleView; beastsBefore: Record<string, number>; npcName?: string }

/** Starter one-liners are ART's/Godot's shipped wording (not server data). */
/** Starter descriptions (Director copy, 2026-12-25): personality, identity, fantasy. No combat statistics on the starter screen. */
const BLURB: Record<string, string> = {
  beast_ph_01: 'A swift woodland spirit with a keen sense for the wild. Its graceful movements and untamed nature make it a loyal companion on the journey ahead.',
  beast_ph_02: 'A steadfast beast shaped by the strength of the earth. Patient and powerful, it stands firm when the wilderness tests its limits.',
  beast_ph_03: 'A cunning predator that moves quietly through the undergrowth. Its venomous nature makes it a creature best approached with respect.',
};
const rarityText = (r: string): string => r.charAt(0).toUpperCase() + r.slice(1);
const elemText = (e: string): string => { const n = nameOf(e); return n === e ? prettyId(e.replace('elem_', '')) : n; };
const accentOf = (e: string): number => ACCENT[e] ?? COL.gold;
import { isTestData } from '../collection/anomaly';
const stateText = (b: Beast): string => isTestData(b) ? 'TEST DATA - HP above maximum' : b.state === 'captured' ? "Captured - can't battle yet" : b.recovering ? 'Resting' : b.hp <= 0 ? 'Fainted' : b.hp < b.maxHp ? 'Damaged' : b.state === 'tamed' ? 'Ready' : b.state;
const fail = (r: ApiResult<unknown>): string => { const t = errorText(r.code); return t === 'That did not work. Try again.' && r.message ? r.message : t; };

export class UIScene extends Phaser.Scene {
  private screenName: ScreenName = 'login';
  private root!: Phaser.GameObjects.Container;
  private overlay = false;
  private init0: Init = {};
  private selected = '';
  private building = 0;
  private statusMsg = '';
  private statusObj?: Phaser.GameObjects.Text;
  private timers: Phaser.Time.TimerEvent[] = [];
  // live data of the open screen
  private beasts: Beast[] = [];
  private fm?: FormationModel; private fm0?: FormationModel; private fcorr = false;
  private maxHp = new Map<string, number>();
  private odd(b: { id: string; hp: number }): boolean { const m = this.maxHp.get(b.id); return m !== undefined && isTestData({ hp: b.hp, maxHp: m }); }
  private center?: RecoveryCenter; private wallet?: Wallet; private starters: Array<{ speciesId: string; rarity: string; element: string; maxHp: number; apMax: number }> = [];
  private harvestPv?: { eligible: boolean; reason: string | null; level: number; beMicro: number | null; phpReferenceCentavos: number | null; next: { levelsRemaining: number } | null };
  private resultLines: string[] = []; private resultTitle = '';
  private resultCards: Array<{ speciesId: string; level: number; exp: number; expToNext: number | null; gained: number; up: boolean; fainted: boolean }> = [];

  constructor() { super('UI'); }
  init(d: Init): void { this.init0 = d; this.screenName = d.screen ?? 'login'; this.overlay = d.overlay ?? false; this.selected = d.beastId ?? ''; this.statusMsg = ''; this.fm = undefined; }

  preload(): void {
    for (let i = 1; i <= 8; i++) { const id = `beast_ph_0${i}`; if (hasArt(id) && !this.textures.exists(id + '_p') && !PORTRAITS_REQUESTED.has(id)) { PORTRAITS_REQUESTED.add(id); this.load.image(id + '_p', portraitUrl(id)); } }   // a restarted UI scene must not queue a portrait whose first load is still in flight ("Texture key already in use")
    if (!this.textures.exists('beast_ph_01_b')) loadBeasts(this); else if (!this.cache.json.exists('beast_bbox')) this.load.json('beast_bbox', `assets/${BEAST_SET}/bbox.json`);   // full-body battler art for the menu screens (the battle loads the same files)
    if (!this.textures.exists('logo')) this.load.image('logo', 'assets/brand/hiraya__logo_cutout_v1.png');
    if (!this.textures.exists('bg_forest')) this.load.image('bg_forest', 'assets/environments/battle_bg__hab_forest_v0.png');
  }

  /** Species without approved artwork get a neutral grey silhouette with a "?" as their `<species>_p` portrait (no Beast design is implied). Drawn on a canvas: an SVG data URL renders as a black square in Phaser. */
  private makePlaceholderPortraits(): void {
    for (let i = 1; i <= 8; i++) { const id = `beast_ph_0${i}`, key = id + '_p'; if (this.textures.exists(key) || (hasArt(id) && PORTRAITS_REQUESTED.has(id))) continue; /* art species: its portrait is queued by a load (here or in the world scene), a canvas now would collide with it */ const S = 256; const tex = this.textures.createCanvas(key, S, S)!; const g = tex.getContext();
      const bg = g.createRadialGradient(S * 0.5, S * 0.4, 10, S * 0.5, S * 0.5, S * 0.7); bg.addColorStop(0, '#4a5560'); bg.addColorStop(1, '#1c2228'); g.fillStyle = bg; g.fillRect(0, 0, S, S);
      g.fillStyle = '#6b7681'; g.strokeStyle = '#20262c'; g.lineWidth = 5; g.beginPath(); g.ellipse(S * 0.5, S * 0.74, S * 0.34, S * 0.2, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.beginPath(); g.ellipse(S * 0.5, S * 0.42, S * 0.2, S * 0.2, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#d5dbe0'; g.font = `700 ${Math.round(S * 0.26)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', S * 0.5, S * 0.43); tex.refresh(); }
  }

  create(): void {
    this.makePlaceholderPortraits();
    readBeastBoxes(this);
    const onResize = (): void => this.build();   // keep the handler: off('resize') without a function removes EVERY resize listener (the world, the battle, the art), so after the first closed panel the game stopped re-laying out on rotation (QA phone bug)
    this.scale.on('resize', onResize, this);
    this.events.once('shutdown', () => { clearFields(this); this.scale.off('resize', onResize, this); this.timers.forEach(t => t.remove()); });
    this.input.keyboard?.on('keydown-ESC', () => { if (this.overlay && !this.init0.setup && this.screenName !== 'result') this.close(); });
    (window as unknown as { __hirayaUI?: unknown }).__hirayaUI = { scene: this, toast: (m: string, k: "info" | "ok" | "error") => toast(this, m, 3000, k), screen: () => this.screenName, status: () => this.statusMsg, texts: () => this.texts(), overlay: () => this.overlay };
    void this.show(this.screenName);
  }

  /** Every string currently drawn on this screen (evidence hook for tests: what the player can read). */
  texts(): string[] { const out: string[] = []; const walk = (c: Phaser.GameObjects.GameObject): void => { if (c instanceof Phaser.GameObjects.Text) out.push(c.text); else if (c instanceof Phaser.GameObjects.Container) c.list.forEach(walk); }; if (this.root) walk(this.root); return out; }

  close(): void {
    this.timers.forEach(t => t.remove()); this.timers = []; clearFields(this);
    if (this.overlay) { this.game.events.emit('ui-closed'); this.scene.stop(); } else this.game.events.emit('ui-done', this.screenName);
  }
  private say(msg: string, kind: 'info' | 'ok' | 'error' = 'info'): void { this.statusMsg = msg; this.statusObj?.setText(msg).setColor(kind === 'error' ? COL.danger : kind === 'ok' ? COL.ok : COL.dim); }

  /** Load the live data a screen needs, then draw it. A newer call cancels an older one. */
  async show(s: ScreenName): Promise<void> {
    if (s === 'creation') this.data.remove('creatorState');   // a fresh visit starts from the defaults; a resize rebuild (build()) keeps the choices
    if (s === 'collection') this.colPage = -1;   // open on the page of the selected Beast
    if (s === 'login' || s === 'register' || s === 'creation' || s === 'starter') menuMusic();   // ?audio=test only
    const ticket = ++this.building; if (this.screenName !== s) this.say('');   // QA: a toast from one screen ("Already in your party.") must not stay on into the next
    this.screenName = s; this.timers.forEach(t => t.remove()); this.timers = [];
    const api = services.api;
    try {
      if (s === 'collection' || s === 'harvest') { const r = await api.beasts(); this.beasts = r.ok ? r.data!.beasts : []; if (!this.selected || !this.beasts.some(b => b.id === this.selected)) this.selected = this.beasts[0]?.id ?? ''; }
      if (s === 'harvest') { const b = this.beasts.find(x => x.id === this.selected); if (b) { const r = await api.harvestPreview(b.id); this.harvestPv = (r.data as { preview?: UIScene['harvestPv'] } | null)?.preview; } }
      if (s === 'formation') {
        const rb = await api.beasts(); this.maxHp = new Map((rb.ok ? rb.data!.beasts : []).map(x => [x.id, x.maxHp]));   // the formation endpoint has no maximum HP: read it from the collection so test data can be flagged
        const r = await api.formation();
        if (r.ok) { const f = r.data!.formation; this.fm = FormationModel.create(f.beasts, f.positions, f.reserve, f.version); this.fcorr = f.corrections.length > 0; for (const c of f.corrections) this.fm.highlighted[c.position] = true; }
        const su = this.init0.setup?.setup;
        if (su && this.fm) { this.fm = FormationModel.create([...this.fm.beasts.values()], su.formation.positions, su.formation.reserve, this.fm.version); this.fcorr = su.corrections.length > 0; for (const c of su.corrections) this.fm.highlighted[c.position] = true; }
        this.fm0 = this.fm?.clone(); this.selected = '';
      }
      if (s === 'creation' && CREATOR_TEST) { await preloadLayers('male', 2); void preloadLayers('female', 2).catch(() => undefined); }   // ART's layer files, only on ?creator=test
      if (s === 'tamercenter') { const r = await api.recoveryCenter(); this.center = r.ok ? r.data!.center : undefined; }
      if (s === 'wallet') { const r = await api.wallet(); this.wallet = r.ok ? r.data!.wallet : undefined; }
      if (s === 'starter') { const r = await api.starters(); this.starters = r.ok ? r.data!.starters.filter(x => services.data.species[x.speciesId]?.starter) : []; if (!this.selected || !this.starters.some(x => x.speciesId === this.selected)) this.selected = this.starters[0]?.speciesId ?? ''; }
      if (s === 'result') await this.prepareResult();
    } catch { this.say(errorText('network'), 'error'); }
    if (ticket !== this.building) return;
    this.build();
    if (s === 'tamercenter') this.timers.push(this.time.addEvent({ delay: 2000, loop: true, callback: () => { if (this.screenName === 'tamercenter') void this.refreshCenter(); } }));
  }
  private async refreshCenter(): Promise<void> { const r = await services.api.recoveryCenter(); if (r.ok && this.screenName === 'tamercenter') { this.center = r.data!.center; this.build(); } }

  private build(): void {
    this.root?.destroy(true); beginFields(this, this.screenName);   // text inputs are kept across a rebuild (a keyboard opening resizes the window): see kit.ts field()
    const { width: W, height: H } = this.scale, k = u(this);
    this.root = this.add.container(0, 0);
    if (this.overlay) this.root.add(this.add.rectangle(W / 2, H / 2, W, H, 0x050805, 0.72).setInteractive());      // swallows clicks: nothing behind the screen can be pressed
    else { const bg = this.add.image(W / 2, H / 2, 'bg_forest'); bg.setScale(Math.max(W / bg.width, H / bg.height)); this.root.add([bg, this.add.rectangle(W / 2, H / 2, W, H, 0x050805, 0.55)]); }
    this.statusObj = undefined;
    (this as unknown as Record<string, (W: number, H: number, k: number) => void>)['s_' + this.screenName](W, H, k);
    endFields(this);
    if (this.statusMsg) (this.statusObj as Phaser.GameObjects.Text | undefined)?.setText(this.statusMsg);
  }

  private card(w: number, h: number, title: string, k: number): Phaser.GameObjects.Container {
    const { width: W, height: H } = this.scale;
    const p = panel(this, w, h); p.setPosition(W / 2, H / 2);
    p.add(heading(this, 0, -h / 2 + 34 * k, title, 30 * k));
    this.statusObj = text(this, 0, h / 2 - Math.max(12, 14 * k), this.statusMsg, Math.max(12, 14 * k), COL.dim, { align: 'center', wordWrap: { width: w - 40 * k } }).setOrigin(0.5, 1); p.add(this.statusObj);
    this.root.add(p);
    if (UI_TEST && this.animFor !== this.screenName) { this.animFor = this.screenName; p.setAlpha(0).setScale(0.96); this.tweens.add({ targets: p, alpha: 1, scaleX: 1, scaleY: 1, duration: 150, ease: 'Sine.easeOut' }); }   // short transition when a NEW screen opens (not on a refresh of the same one)
    return p;
  }
  private animFor = '';
  private fieldRow(y: number, w: number, k: number, ph: string, pw = false, value = '', dx = 0): { value: () => string; setError: (on: boolean) => void } {
    const { width: W, height: H } = this.scale; return field(this, W / 2 + dx, H / 2 + y, w, 46 * k, ph, pw, value);
  }
  /** Login / register backdrop (ART): the forest scene under a dark vignette, warm light shafts and slow drifting motes, so the sign-in feels like the edge of the world, not a form on a flat page. */
  private atmosphere(W: number, H: number, k: number): void {
    const g = this.add.graphics();
    // vignette: four dark bands with soft inner edges
    for (let i = 0; i < 6; i++) { const a = 0.13 - i * 0.02, t = (i + 1) * 0.045; g.fillStyle(0x050805, a);
      g.fillRect(0, 0, W * t, H); g.fillRect(W * (1 - t), 0, W * t, H); g.fillRect(0, 0, W, H * t); g.fillRect(0, H * (1 - t), W, H * t); }
    // light shafts from the upper left, additive and faint
    const shafts = [0.18, 0.34, 0.5].map((x, i) => this.add.rectangle(W * x, H * 0.35, 90 * k * (1 + i * 0.5), H * 1.5, 0xffe9a8, 0.05 + i * 0.01).setAngle(-24).setBlendMode(Phaser.BlendModes.ADD));
    this.tweens.add({ targets: shafts, alpha: { from: 0.55, to: 1 }, duration: 5200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const motes: Phaser.GameObjects.Arc[] = []; const rng = (n: number) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < 26; i++) { const m = this.add.circle(rng(i + 1) * W, rng(i + 50) * H, (1 + rng(i + 99) * 2.2) * k, 0xffe9a8, 0.25 + rng(i + 7) * 0.4).setBlendMode(Phaser.BlendModes.ADD); motes.push(m);
      this.tweens.add({ targets: m, y: m.y - (40 + rng(i + 13) * 60) * k, x: m.x + (rng(i + 3) - 0.5) * 50 * k, alpha: { from: m.alpha, to: 0.05 }, duration: 5000 + rng(i + 21) * 5000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: rng(i + 31) * 3000 }); }
    this.root.add([g, ...shafts, ...motes]);
  }
  private busyBtn(btn: Phaser.GameObjects.Container, on: boolean): void { btn.setAlpha(on ? 0.55 : 1); }
  private closeBtn(p: Phaser.GameObjects.Container, w: number, h: number, k: number, label = 'Close', fn: () => void = () => this.close()): void { p.add(button(this, w / 2 - 70 * k, -h / 2 + 34 * k, label, 100 * k, 38 * k, fn, 'secondary').setName('close')); }
  private back(): void { if (this.overlay && (this.init0.screen === 'hub' || this.init0.fromHub)) void this.show('hub'); else this.close(); }

  // ---- account ------------------------------------------------------------------------------------------------------------------------------------------------
  s_login(W: number, H: number, k: number): void {
    this.authScreen(W, H, k, 'login');
  }
  s_register(W: number, H: number, k: number): void {
    this.authScreen(W, H, k, 'register');
  }
  /** Shared login / register layout (ART design): atmosphere, large logo with a gold glow, a token-styled panel with labelled fields, a primary action, a quiet secondary action and honest states.
   *  States: idle, loading ("Signing in..." and the button dims, repeat clicks ignored), error (red message and red field border), success (green message, then the game opens). */
  private authScreen(W: number, H: number, k: number, mode: 'login' | 'register'): void {
    const reg = mode === 'register', side = H < 560 && W / H > 1.55;               // short landscape (phones): logo on the left, form on the right
    this.atmosphere(W, H, k);
    const pw0 = Math.min(W * 0.92, 460 * k), w = side ? Math.min(W * 0.46, 430 * k) : pw0, pitch = (side ? 68 : 76) * k, h = (reg ? 468 : 446) * k - (side ? (reg ? 3 : 2) * 8 * k : 0), dx = side ? W * 0.24 : 0;
    const panelTop = H / 2 - h / 2, logoH = Math.max(40, Math.min(H * 0.2, panelTop - 24 * k));
    const lx = side ? W * 0.27 : W / 2, ly = side ? H / 2 - 20 * k : panelTop - logoH / 2 - 10 * k;
    const logo = this.add.image(lx, ly, 'logo'); logo.setScale(Math.min(side ? (W * 0.36) / logo.width : logoH / logo.height, (W * 0.8) / logo.width));
    if (!this.textures.exists('hw_glow')) { const t = this.textures.createCanvas('hw_glow', 256, 256)!, c = t.getContext(), gr = c.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, 'rgba(240,200,74,0.55)'); gr.addColorStop(0.5, 'rgba(240,200,74,0.18)'); gr.addColorStop(1, 'rgba(240,200,74,0)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256); t.refresh(); }
    const glow = this.add.image(lx, ly, 'hw_glow').setDisplaySize(logo.displayWidth * 1.5, logo.displayHeight * 2.1).setAlpha(0.8).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: { from: 0.6, to: 1 }, scaleX: { from: glow.scaleX * 0.96, to: glow.scaleX * 1.04 }, duration: 3600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.root.add([glow, logo]);
    if (side) this.root.add(text(this, lx, ly + logo.displayHeight / 2 + 12 * k, 'Where the wild remembers you.', 15 * k, TEXT.teal, { fontFamily: FONT, fontStyle: 'italic' }).setOrigin(0.5));
    const p = this.card(w, h, reg ? 'Create account' : 'Sign in', k); p.x += dx;
    this.statusObj?.setPosition(0, h / 2 - 16 * k);
    const fw = w - 60 * k, lab = (y: number, s: string) => p.add(text(this, -fw / 2, y, s, 11 * k, TEXT.dim, { fontStyle: 'bold' }).setOrigin(0, 0.5).setLetterSpacing(1.5));
    p.add(text(this, 0, -h / 2 + 66 * k, reg ? 'Begin your journey, Tamer.' : 'Welcome back, Tamer.', 14 * k, TEXT.dim, { fontFamily: FONT, fontStyle: 'italic' }).setOrigin(0.5));
    const top = -h / 2 + 100 * k; let y = top;
    lab(y, 'EMAIL'); const em = this.fieldRow(y + 28 * k, fw, k, 'Email', false, '', dx); y += pitch;
    lab(y, 'PASSWORD'); const pw = this.fieldRow(y + 28 * k, fw, k, 'Password', true, '', dx); y += pitch;
    let pw2: ReturnType<typeof this.fieldRow> | undefined;
    if (reg) { lab(y, 'REPEAT PASSWORD'); pw2 = this.fieldRow(y + 28 * k, fw, k, 'Repeat password', true, '', dx); y += pitch; }
    else { const fg = text(this, fw / 2, y - 8 * k, 'Forgot password?', 12 * k, TEXT.dim, { fontStyle: 'italic' }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true }); fg.setName('forgot-password');
      fg.on('pointerover', () => fg.setColor(TEXT.heading)).on('pointerout', () => fg.setColor(TEXT.dim)); fg.on('pointerup', () => this.say('Password reset is not available in this test build.', 'info')); p.add(fg); y += 20 * k; }
    let busy = false;
    const act = async (): Promise<void> => {
      if (busy) return; em.setError(false); pw.setError(false); pw2?.setError(false);
      if (!em.value().trim()) { em.setError(true); this.say('Enter your email address.', 'error'); return; }
      if (!pw.value()) { pw.setError(true); this.say('Enter your password.', 'error'); return; }
      if (pw2 && pw.value() !== pw2.value()) { pw2.setError(true); this.say("The two passwords don't match.", 'error'); return; }
      busy = true; this.busyBtn(main, true); this.say(reg ? 'Creating your account...' : 'Signing in...', 'info');
      const r = reg ? await services.api.register(em.value(), pw.value()) : await services.api.login(em.value(), pw.value());
      if (r.ok) { this.say(reg ? 'Account created. Welcome!' : 'Welcome back!', 'ok'); this.statusMsg = ''; this.game.events.emit('ui-done', mode); return; }
      busy = false; this.busyBtn(main, false); em.setError(true); pw.setError(true); this.say(r.message || fail(r), 'error');
    };
    const main = button(this, 0, y + 14 * k, reg ? 'Create account' : 'Sign in', fw, 48 * k, () => void act(), 'primary').setName(reg ? 'register' : 'login'); p.add(main); y += 62 * k;
    p.add(this.add.rectangle(0, y + 8 * k, fw, 1, PALETTE.gold, 0.35)); y += 34 * k;
    p.add(button(this, 0, y + 2 * k, reg ? 'I already have an account' : 'New here? Create an account', fw, 40 * k, () => void this.show(reg ? 'login' : 'register'), 'ghost'));
  }
  s_creation(W: number, H: number, k: number): void {
    if (CREATOR_TEST) {   // ?creator=test only: the new creation screen (look editor); the default screen below is unchanged
      buildCreator(this, this.root, {
        say: (m, kind) => this.say(m, kind), nameAvailable: async (n) => { const a = await services.api.nameAvailable(n); return !(a.ok && !a.data!.available); },
        create: async (n, ap) => { const r = await services.api.createTamer(n, { ...ap }); if (r.ok) { this.statusMsg = ''; this.game.events.emit('ui-done', 'creation'); return { ok: true as const }; } return { ok: false as const, message: r.message || fail(r), ...(r.status === 401 ? { expired: true } : {}) }; },
        signOut: () => { void services.api.logout().then(() => this.game.events.emit('ui-done', 'logout')); },
      });
      return;
    }
    const w = Math.min(W * 0.95, 640 * k), h = Math.min(H * 0.8, 380 * k), p = this.card(w, h, 'Create your Tamer', k);
    const name = this.fieldRow(-30 * k, w * 0.6, k, 'Tamer name');
    p.add(text(this, 0, 20 * k, 'Pick a name other Tamers will see.', 15 * k, COL.dim).setOrigin(0.5));
    p.add(button(this, w * 0.2, h / 2 - 60 * k, 'Start adventure', 240 * k, 48 * k, async () => {
      const n = name.value().trim(); const a = await services.api.nameAvailable(n); if (a.ok && !a.data!.available) { this.say('That name is taken.', 'error'); return; }
      const r = await services.api.createTamer(n, { body_type: 'body_ph_01', skin_tone: 'skin_ph_01', hair_style: 'hair_ph_01', hair_color: 'color_ph_01', outfit: 'outfit_ph_01' });
      if (r.ok) { this.statusMsg = ''; this.game.events.emit('ui-done', 'creation'); } else this.say(r.message || fail(r), 'error');
    }).setName('create-tamer'));
    p.add(button(this, -w * 0.28, h / 2 - 60 * k, 'Sign out', 140 * k, 40 * k, async () => { await services.api.logout(); this.game.events.emit('ui-done', 'logout'); }, 'ghost'));
  }
  s_starter(W: number, H: number, k: number): void {
    // ART screen audit v1 (Director "Approve"): three tall cards, full-body art, name, element chip with shape icon, three real stat bars (base HP / ATK / SPD from the species data), amber CTA 44+ high
    const w = Math.min(W * 0.96, 980 * k), h = Math.min(H * 0.92, 600 * k), p = this.card(w, h, str(services.data, 'ui.starter.title', true) || 'Choose your first Beast', k);
    p.add(text(this, 0, -h / 2 + 62 * k, `${str(services.data, 'ui.starter.cant_change', true) || "You can't change this choice later."} ${str(services.data, 'ui.starter.subtitle', true) || 'Your first Beast is free.'}`, 14 * k, COL.dim).setOrigin(0.5));
    if (!this.starters.length) { p.add(text(this, 0, 0, str(services.data, 'ui.starter.not_configured', true) || 'Starter Beasts are not available yet.', 18 * k, COL.cream).setOrigin(0.5)); return; }
    const all = Object.values(services.data.species), mx = (f: (s: typeof all[number]) => number): number => Math.max(1, ...all.map(f));
    const maxHp = mx((s) => s.base.hp), maxAtk = mx((s) => s.base.atk), maxSpd = mx((s) => s.base.spd);
    const gap = 14 * k, cw = (w - 56 * k - gap * (this.starters.length - 1)) / this.starters.length, btnH = Math.max(46, 48 * k), top = -h / 2 + 84 * k, ch = h / 2 - 20 * k - btnH - 12 * k - top;
    this.starters.forEach((s, i) => {
      const x = (i - (this.starters.length - 1) / 2) * (cw + gap), sel = s.speciesId === this.selected, acc = accentOf(s.element), cy = top + ch / 2, sp = services.data.species[s.speciesId];
      const cardBg = this.add.rectangle(x, cy, cw, ch, sel ? 0x1c4a4d : 0x15393d, 1).setStrokeStyle(sel ? 4 : 2, sel ? 0xf2b441 : 0x2b5a5e, 1).setInteractive({ useHandCursor: true }); cardBg.setName('starter-' + s.speciesId);
      cardBg.on('pointerup', () => { this.selected = s.speciesId; this.build(); });
      const artH = ch * 0.44, artY = top + 10 * k + artH / 2;
      p.add([cardBg, ...glow(this, x, artY, cw * 0.9, artH * 1.05, acc, sel ? 0.5 : 0.3), bodyArt(this, s.speciesId, x, artY, cw - 24 * k, artH)]);
      let y = top + 10 * k + artH + 14 * k;
      p.add(text(this, x, y, nameOf(s.speciesId), 20 * k, sel ? '#f6f0dc' : '#e6dcc0', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0.5)); y += 24 * k;
      p.add(elementChip(this, x, y, s.element, elemText(s.element), acc, k)); y += 24 * k;
      const bw = cw - 28 * k, bx = x - bw / 2, step = Math.max(17, 19 * k);
      if (sp) [['HP', sp.base.hp, sp.base.hp / maxHp, 0x6fc25a], ['ATK', sp.base.atk, sp.base.atk / maxAtk, 0xf2b441], ['SPD', sp.base.spd, sp.base.spd / maxSpd, 0x45b6d8]].forEach((r, n) => p.add(statBar(this, bx, y + n * step, bw, r[0] as string, r[1] as number, r[2] as number, r[3] as number, k)));
    });
    const chosen = this.selected;
    p.add(button(this, 0, h / 2 - 20 * k - btnH / 2, `Choose ${nameOf(chosen)}`, Math.min(w - 60 * k, 420 * k), btnH, async () => {
      const r = await services.api.claimStarter(chosen); if (!r.ok) { this.say(fail(r), 'error'); return; }
      if (r.data?.kit) services.kit = r.data.kit; this.statusMsg = ''; this.game.events.emit('ui-done', 'starter');
    }, 'amber').setName('choose-starter'));
  }

  // ---- beasts ---------------------------------------------------------------------------------------------------------------------------------------------------
  s_collection(W: number, H: number, k: number): void {
    const w = Math.min(W * 0.97, 1100 * k), h = Math.min(H * 0.94, 640 * k), p = this.card(w, h, 'Beastiary', k);
    const lw = w * 0.4, x0 = -w / 2 + 28 * k + lw / 2, rowH = Math.max(58, 62 * k), maxRows = Math.max(2, Math.floor((h - 150 * k - (TEST_TOOLS ? 46 : 0)) / (rowH + 6 * k)));
    this.closeBtn(p, w, h, k, 'Close', () => this.back());
    if (!this.beasts.length) { p.add(text(this, 0, 0, 'No Beasts yet.', 20 * k, COL.dim).setOrigin(0.5)); return; }
    const idx = Math.max(0, this.beasts.findIndex(b => b.id === this.selected)), bPages = Math.max(1, Math.ceil(this.beasts.length / maxRows)); if (this.colPage < 0 || this.colPage >= bPages) this.colPage = Math.floor(idx / maxRows); const first = this.colPage * maxRows;
    this.beasts.slice(first, first + maxRows).forEach((b, i) => {
      const y = -h / 2 + 90 * k + i * (rowH + 6 * k), sel = b.id === this.selected, acc = accentOf(b.element);
      const r = this.add.rectangle(x0, y, lw, rowH, sel ? 0x33261a : COL.panel2).setStrokeStyle(sel ? 3 : 1, sel ? COL.goldHi : 0x5a4d38).setInteractive({ useHandCursor: true }); r.setName('beast-' + b.id);
      r.on('pointerup', () => { this.selected = b.id; this.build(); });
      const pt = this.add.image(x0 - lw / 2 + rowH / 2, y, b.speciesId + '_p'); pt.setScale((rowH - 10 * k) / Math.max(pt.width, pt.height));
      const chip = this.add.rectangle(x0 - lw / 2 + 3, y, 6, rowH - 8, acc);
      p.add([r, chip, pt, text(this, x0 - lw / 2 + rowH + 10 * k, y - 26 * k, `${nameOf(b.speciesId)}   L${b.level}   ${rarityText(b.rarity)}`, 18 * k, '#f6f0dc', { fontFamily: FONT, fontStyle: 'bold' }), text(this, x0 - lw / 2 + rowH + 10 * k, y - 2 * k, `${stateText(b)} · HP ${b.hp}/${b.maxHp}`, 14 * k, b.hp < b.maxHp ? '#f0c070' : COL.dim)]);
      p.add(bar(this, x0 - lw / 2 + rowH + 10 * k, y + 22 * k, lw - rowH - 30 * k, 8 * k, b.maxHp ? Math.min(1, b.hp / b.maxHp) : 0, b.hp / b.maxHp > 0.5 ? 0x6fc25a : 0xd9b13b));
    });
    const cap = Number(services.data.params['collection_cap'] ?? 40);
    const cnt = text(this, -w / 2 + 28 * k + 150 * k, -h / 2 + 34 * k, `${this.beasts.length} / ${cap}`, 13 * k, '#12363c', { fontFamily: FONT, fontStyle: 'bold', backgroundColor: '#f2b441', padding: { x: 9, y: 3 } }).setOrigin(0, 0.5); p.add(cnt);
    this.pagerBtn(p, cnt.x + cnt.width + 10 * k, -h / 2 + 34 * k, this.colPage, bPages, k, (n) => { this.colPage = n; });   // ART: count badge next to the title
    const b = this.beasts.find(x => x.id === this.selected); if (!b) return;
    if (TEST_TOOLS && b.state === 'tamed') {   // test builds only (D-DES-097): reach the level-10 signature quickly. Bottom of the LEFT column (free on short screens); the server refuses it unless its own switch is on, and the Beast can never be harvested afterwards.
      const lv = [5, 10, 12, 20, 30], lh = Math.max(30, Math.max(44, 44 * k) * 0.68), row = h / 2 - 22 * k - lh / 2 - 6, lx = x0 - lw / 2;
      const lbl = text(this, lx, row, 'Set level (test)', Math.max(10, 11 * k), COL.dim).setOrigin(0, 0.5); p.add(lbl);
      const lblW = lbl.width + 8, cw = Math.max(26, Math.min(54 * k, (lw - lblW - 16 * k) / 5));
      lv.forEach((n, i) => p.add(button(this, lx + lblW + cw * (i + 0.5) + 4 * k * i, row, String(n), cw, lh, async () => { const r = await services.api.testLevel(b.id, n); if (r.ok) { toast(this, `Level ${n}. This Beast can no longer be harvested.`, 2600, 'info'); await this.show('collection'); } else this.say(r.code === 'test_tools_disabled' ? 'Not available on this server.' : fail(r), 'error'); }, 'secondary').setName('test-level-' + n)));
    }
    const acc = accentOf(b.element), aTop = -h / 2 + 76 * k, aBot = h / 2 - 22 * k, colW = w * 0.3, dx = w / 2 - 26 * k - colW / 2, aw = w * 0.2, ax = dx - colW / 2 - 12 * k - aw / 2, sp = services.data.species[b.speciesId];
    // full-body art on an element glow (ART audit rule 5)
    p.add([this.add.rectangle(ax, (aTop + aBot) / 2, aw, aBot - aTop, 0x0e2a2e, 1).setStrokeStyle(2, 0x2b5a5e, 1), ...glow(this, ax, (aTop + aBot) / 2, aw * 0.9, (aBot - aTop) * 0.55, acc, 0.45), bodyArt(this, b.speciesId, ax, (aTop + aBot) / 2, aw - 16 * k, aBot - aTop - 16 * k)]);
    let y = aTop + 8 * k;
    const nm = text(this, dx - colW / 2, y, nameOf(b.speciesId), 20 * k, '#f6f0dc', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0, 0); p.add(nm);
    p.add(text(this, dx - colW / 2 + nm.width + 8 * k, y + 3 * k, `L${b.level}`, 13 * k, '#12363c', { fontFamily: FONT, fontStyle: 'bold', backgroundColor: '#f6f0dc', padding: { x: 6, y: 2 } }).setOrigin(0, 0)); y += nm.height + 6 * k;
    const chip1 = elementChip(this, 0, y + 11 * k, b.element, elemText(b.element), acc, k); chip1.x = dx - colW / 2 + chip1.getBounds().width / 2; p.add(chip1);
    p.add(text(this, chip1.x + chip1.getBounds().width / 2 + 16 * k, y + 11 * k, `${rarityText(b.rarity)} · ${stateText(b)}`, 13 * k, b.hp < b.maxHp ? '#f0c070' : COL.dim).setOrigin(0, 0.5).setName('beast-detail')); y += 38 * k;
    const bw2 = colW, st = Math.max(17, 18 * k), mxs = (f: (s: NonNullable<typeof sp>) => number): number => Math.max(1, ...Object.values(services.data.species).map(f));
    const rows: Array<[string, string, number, number]> = [['HP', `${b.hp}/${b.maxHp}`, b.maxHp ? b.hp / b.maxHp : 0, 0x6fc25a], ['ATK', String(b.atk), b.atk / mxs((s) => s.base.atk * 2), 0xe0654f], ['DEF', String(b.def), b.def / mxs((s) => s.base.def * 2), 0x45b6d8], ['SPD', String(b.spd), b.spd / mxs((s) => s.base.spd * 2), 0x4fbf8a]];
    if (b.expToNext != null) rows.push(['EXP', `${b.exp}/${b.expToNext}`, b.expToNext ? b.exp / b.expToNext : 0, 0xa782e0]);
    rows.forEach((r, n) => { const parts = statBar(this, dx - colW / 2, y + n * st, bw2, r[0], 0, r[2], r[3], k, 54 * k); (parts[3] as Phaser.GameObjects.Text).setText(r[1]); p.add(parts); }); y += rows.length * st + 4 * k;
    const slots = Number(services.data.params['card_slots'] ?? 4);
    const eq = new Set(b.equippedCards.length ? b.equippedCards : b.unlockedCards.slice(0, slots));
    const cardsHdr = text(this, dx - colW / 2, y, `Cards (${eq.size}/${slots} equipped)`, 13 * k, '#f0dca0', { fontStyle: 'bold' }).setOrigin(0, 0); p.add(cardsHdr); const cardsHdrY = y; y += 17 * k;
    const bh0 = Math.max(44, 44 * k), lvH = Math.max(30, bh0 * 0.68);
    // bottom-up priority on short screens: buttons, then at least two card lines, then the test level row, then the starter note
    const isTamed = b.state === 'tamed', btnTop0 = h / 2 - 34 * k - bh0, avail = btnTop0 - 8 * k - y, needCards = 2 * Math.max(16, 16 * k) + 2;
    const useTest = false; let useNote = isTamed && b.obtainedVia === 'starter';
    if (avail - (useTest ? lvH + 4 * k : 0) - (useNote ? 20 * k : 0) < needCards) useNote = false;
    const reserve = isTamed ? 8 * k + (useTest ? lvH + 4 * k : 0) + (useNote ? 20 * k : 0) : 34 * k;
    const yMax = h / 2 - 34 * k - bh0 - reserve;   // never run into the level row, the note and the buttons below (short screens)
    const allCards = sp?.cards ?? [], perPage = Math.max(1, Math.floor((yMax - y) / Math.max(16, 16 * k))), cPages = Math.max(1, Math.ceil(allCards.length / perPage)); if (this.cardPage >= cPages) this.cardPage = 0;
    this.pagerBtn(p, cardsHdr.x + cardsHdr.width + 8 * k, cardsHdrY + 8 * k, this.cardPage, cPages, k, (n) => { this.cardPage = n; }, 56);
    for (const c of allCards.slice(this.cardPage * perPage, this.cardPage * perPage + perPage)) {
      if (y + 16 * k > yMax + 16 * k) break;
      const locked = !b.unlockedCards.includes(c.id); const cd = services.data.cards[c.id]; const on = eq.has(c.id);
      const label = `${locked ? '[locked]' : on ? '[x]' : '[ ]'} ${nameOf(c.id)} · ${cd?.cost ?? '?'} AP${locked ? ` · Lv ${c.unlock_level}` : ''}`;
      const t = text(this, dx - colW / 2, y, label, 13 * k, locked ? COL.dim : COL.cream).setOrigin(0, 0).setName('card-' + c.id);
      if (!locked && b.state === 'tamed') t.setInteractive({ useHandCursor: true }).on('pointerup', async () => {
        const next = new Set(eq); if (next.has(c.id)) next.delete(c.id); else next.add(c.id);
        if (next.size > slots) { this.say(`A Beast carries up to ${slots} cards.`, 'error'); return; }
        const r = await services.api.equipCards(b.id, [...next]); if (r.ok) { this.say('Saved.', 'ok'); await this.show('collection'); } else this.say(fail(r), 'error');
      });
      p.add(t); y += Math.max(16 * k, t.height + 2);
    }
    const bh = Math.max(44, 44 * k), bw = (colW - 8 * k) / 2, by = h / 2 - 22 * k - bh / 2 - 12 * k;   // 44 px targets, 8 px gap (ART audit rule 3)
    if (b.state === 'captured') {
      const price = b.tamingPriceCentavos; p.add(text(this, dx, by - bh / 2 - 14 * k, price ? `Taming price: ₱${(price / 100).toFixed(2)} (set by the server)` : 'Tame it to bring it into your party.', 13 * k, COL.dim).setOrigin(0.5));
      p.add(button(this, dx - bw / 2 - 4 * k, by, 'Tame', bw, bh, async () => { const r = await services.api.createPurchase('sku_tame', b.id, newIdemKey()); this.say(r.ok ? 'Purchase started. Complete the payment to finish taming.' : r.code === 'payments_disabled' ? 'Payments are not switched on yet.' : fail(r), r.ok ? 'ok' : 'error'); }, 'primary').setName('tame-purchase'));
      if (TEST_TOOLS) p.add(button(this, dx + bw / 2 + 4 * k, by, 'Demo tame', bw, bh, async () => { const r = await services.api.demoTame(b.id); if (r.ok) { toast(this, 'Tamed.', 1800, 'ok'); await this.show('collection'); } else this.say(r.code === 'demo_taming_disabled' ? 'Not available in this build.' : fail(r), 'error'); }, 'secondary').setName('demo-tame'));
    } else if (b.state === 'tamed') {
      p.add(button(this, dx - bw / 2 - 4 * k, by, 'Add to party', bw, bh, async () => { const r = await services.api.addToParty(b.id); this.say(r.ok ? (r.data!.added ? 'Added to your party.' : 'Already in your party.') : fail(r), r.ok ? 'ok' : 'error'); }, 'primary').setName('add-party'));
      const starter = b.obtainedVia === 'starter';
      p.add(button(this, dx + bw / 2 + 4 * k, by, 'Harvest', bw, bh, () => { this.selected = b.id; void this.show('harvest'); }, 'danger', !starter).setName('harvest'));
      if (starter && useNote) p.add(text(this, dx, by - bh / 2 - 6 * k - (useTest ? lvH + 4 * k : 0) - 9 * k, str(services.data, 'ui.beast.starter_badge', true) || "Starter Beast: can't be harvested.", 13 * k, COL.dim).setOrigin(0.5));
    }
  }

  s_formation(W: number, H: number, k: number): void {
    const confirm = !!this.init0.setup, s = this.init0.setup?.setup;
    const w = Math.min(W * 0.96, 1020 * k), h = Math.min(H * 0.94, 620 * k), p = this.card(w, h, confirm ? (s?.npcId ? `Challenge: ${nameOf(s.npcId)}` : 'A wild Beast appeared!') : 'Your formation', k);
    const m = this.fm; if (!m) { p.add(text(this, 0, 0, errorText('network'), 18 * k, COL.danger).setOrigin(0.5)); this.closeBtn(p, w, h, k, 'Close', () => this.back()); return; }
    if (!confirm) { this.formationMenu(p, w, h, k, m); return; }
    p.add(text(this, -w * (confirm ? 0.1 : 0), -h / 2 + 66 * k, confirm ? 'Check your formation, then press Fight.' : 'Set your positions here. Battles start with this formation.', 15 * k, COL.dim).setOrigin(0.5));
    const sel = this.selected; const rowsX: Array<'Back' | 'Mid' | 'Front'> = ['Back', 'Mid', 'Front'];
    const areaW = w * (confirm ? 0.62 : 0.9), cellW = areaW / 3 - 10 * k, cx0 = confirm ? -w * 0.17 : 0;
    rowsX.forEach((label, i) => {
      const pos = label.toLowerCase() as RowName, x = cx0 + (i - 1) * (cellW + 12 * k), id = m.positions[pos], b = id ? m.beasts.get(id) : undefined;
      const bg = this.add.rectangle(x, -h * 0.12, cellW, h * 0.34, COL.panel2).setStrokeStyle(id && id === sel ? 4 : 2, id && id === sel ? COL.goldHi : COL.gold, 0.9).setInteractive({ useHandCursor: true }); bg.setName('slot-' + pos);
      bg.on('pointerup', () => { if (sel && sel !== id) { const e = m.assign(sel, pos); this.say(e ? errorText(e, { speciesName: nameOf(m.beasts.get(sel)?.speciesId ?? '') }) : '', 'error'); this.selected = e ? sel : ''; } else this.selected = id === sel ? '' : id; this.build(); });
      p.add([bg, text(this, x, -h * 0.12 - h * 0.17 - 14 * k, label + (m.highlighted[pos] ? ' (changed by the server)' : ''), 15 * k, '#f0dca0', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0.5)]);
      if (b) { p.add([...glow(this, x, -h * 0.15, cellW * 0.9, h * 0.2, accentOf(services.data.species[b.speciesId]?.element ?? ''), 0.35), bodyArt(this, b.speciesId, x, -h * 0.15, cellW - 16 * k, h * 0.2)]); p.add(text(this, x, -h * 0.12 + h * 0.1, `${nameOf(b.speciesId)} L${b.level}\nHP ${b.hp}/${this.maxHp.get(b.id) ?? '?'}${this.odd(b) ? '\nTEST DATA' : ''}`, 13 * k, this.odd(b) ? COL.danger : COL.cream, { align: 'center' }).setOrigin(0.5, 0)); }
      else p.add([text(this, x, -h * 0.15, '+', 40 * k, '#45b6d8', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0.5), text(this, x, -h * 0.12 + h * 0.08, '(empty)\nTap to place a Beast', 13 * k, COL.dim, { align: 'center' }).setOrigin(0.5)]);
    });
    const pool = [...m.reserve, ...m.unassigned()]; const py = h * 0.2; const chipW = Math.min(150 * k, (areaW - 20 * k) / Math.max(Math.min(pool.length, 8), 1) - 8 * k);
    p.add(text(this, cx0 - areaW / 2, py - 24 * k, `Reserve (${m.reserve.length}/3) and Beastiary`, 13 * k, COL.dim));
    const pPages = Math.max(1, Math.ceil(pool.length / 8)); if (this.fmPage >= pPages) this.fmPage = 0;
    this.pagerBtn(p, cx0 + areaW / 2 - Math.max(60, 76 * k), py - 24 * k, this.fmPage, pPages, k, (n) => { this.fmPage = n; });
    pool.slice(this.fmPage * 8, this.fmPage * 8 + 8).forEach((id, i) => {
      const b = m.beasts.get(id)!; const x = cx0 - areaW / 2 + chipW / 2 + i * (chipW + 8 * k), inRes = m.reserve.includes(id);
      const chip = this.add.rectangle(x, py + 22 * k, chipW, 56 * k, id === sel ? 0x33261a : COL.panel2).setStrokeStyle(id === sel ? 3 : 1, id === sel ? COL.goldHi : inRes ? COL.gold : 0x5a4d38).setInteractive({ useHandCursor: true }); chip.setName('pool-' + id);
      chip.on('pointerup', () => { this.selected = id === sel ? '' : id; this.build(); });
      p.add([chip, text(this, x, py + 8 * k, `${nameOf(b.speciesId)} L${b.level}`, 12 * k, b.ready ? COL.cream : COL.dim).setOrigin(0.5), text(this, x, py + 28 * k, b.ready ? (this.odd(b) ? 'TEST DATA' : `HP ${b.hp}/${this.maxHp.get(b.id) ?? '?'}${inRes ? ' · reserve' : ''}`) : 'cannot fight', 11 * k, b.ready ? COL.dim : COL.danger).setOrigin(0.5)]);
    });
    // The Beast-moving buttons sit in their own row ABOVE the Save/Cancel (and Fight/Not now) row: the old fixed 0.36h put them under Cancel at 1280x720 (and on narrow screens). Regression: e2e/journey.mjs (formation audit at 5 sizes).
    const by = Math.min(h * 0.36, h / 2 - 121 * k);
    p.add(button(this, cx0 - areaW * 0.3, by, 'To reserve', 130 * k, Math.max(44, 44 * k), () => { if (!sel) return; const e = m.toReserve(sel); this.say(e ? errorText(e) : '', 'error'); this.build(); }, 'secondary', !!sel).setName('to-reserve'));
    p.add(button(this, cx0 - areaW * 0.3 + 140 * k, by, 'Remove', 110 * k, Math.max(44, 44 * k), () => { if (!sel) return; const e = m.remove(sel); this.say(e ? errorText(e) : '', 'error'); this.selected = ''; this.build(); }, 'secondary', !!sel).setName('remove'));
    if (confirm && s) {
      const ex = w * 0.33; const enemy = this.add.container(0, 0); enemy.setName('enemy-side'); p.add(enemy);
      enemy.add(this.add.rectangle(ex, -h * 0.02, w * 0.28, h * 0.62, 0x1d1510).setStrokeStyle(2, 0xe07a5f, 0.8));
      enemy.add(text(this, ex, -h * 0.3, s.npcId ? 'Opponent' : 'Wild Beast ahead', 16 * k, '#f2b5a0', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0.5));
      s.enemy.slice(0, 3).forEach((e, i) => { const im = this.add.image(ex - (s.enemy.length - 1) * 40 * k + i * 80 * k, -h * 0.12, e.speciesId + '_p'); im.setScale(Math.min(w * 0.08 / im.width, h * 0.2 / im.height)); enemy.add(im); enemy.add(text(this, im.x, -h * 0.04, `${nameOf(e.speciesId)}\nL${e.level}`, 13 * k, COL.cream, { align: 'center' }).setOrigin(0.5, 0)); });
      enemy.add(text(this, ex, h * 0.17, s.npcId ? '' : 'The Beast will still be here.', 13 * k, COL.dim).setOrigin(0.5));
      if (this.fcorr) enemy.add(text(this, ex, h * 0.24, 'Some positions were changed: a Beast was fainted or resting.', 12 * k, COL.danger, { align: 'center', wordWrap: { width: w * 0.26 } }).setOrigin(0.5));
      p.add(button(this, w * 0.15, h / 2 - 64 * k, 'Fight', 220 * k, 48 * k, () => { const custom = this.fm0 && m.differsFrom(this.fm0); this.game.events.emit('ui-fight', custom ? m.toConfirmFormation() : undefined); }, 'primary').setName('fight'));
      p.add(button(this, -w * 0.30, h / 2 - 40 * k, 'Not now', 140 * k, 40 * k, () => { this.game.events.emit('ui-not-now'); }, 'secondary').setName('not-now'));
    } else {
      p.add(button(this, w * 0.15, h / 2 - 64 * k, 'Save', 200 * k, Math.max(44, 46 * k), async () => {
        const pl = m.toPayload(); const r = await services.api.saveFormation(pl.positions, pl.reserve, m.version);
        if (r.ok) { toast(this, 'Formation saved.', 1800, 'ok'); this.back(); } else { this.say(errorText(r.code), 'error'); if (r.code === 'version_conflict') await this.show('formation'); }
      }, 'amber').setName('save'));
      p.add(button(this, -w * 0.15, h / 2 - 64 * k, 'Cancel', 140 * k, Math.max(44, 40 * k), () => this.back(), 'secondary').setName('cancel'));
    }
  }

  private fmPage = 0;
  private colPage = -1; private cardPage = 0; private tcPage = 0;   // list pages: a list longer than the screen is paged, never silently cut (QA: "3 Beasts, only 1 or 2 shown")
  /** A page button ("1/2 ›") that cycles the pages of a list that does not fit; nothing is drawn when everything fits. */
  private pagerBtn(p: Phaser.GameObjects.Container, x: number, y: number, page: number, pages: number, k: number, set: (n: number) => void, wide = 76): void {
    if (pages <= 1) return;
    const bw = Math.max(60, wide * k), bh = Math.max(32, 30 * k);
    p.add(button(this, x + bw / 2, y, `${page + 1}/${pages} ›`, bw, bh, () => { set((page + 1) % pages); this.build(); }, 'ghost').setName('pager'));
  }
  /** ART screen audit v1 (m_formation2): three slot cards on the left, the reserve list and the Beast-moving buttons on the right, Cancel / Save in their own bottom row. */
  private formationMenu(p: Phaser.GameObjects.Container, w: number, h: number, k: number, m: NonNullable<UIScene['fm']>): void {
    const sel = this.selected, bh = Math.max(44, 44 * k), pad = 28 * k, top = -h / 2 + 96 * k, bottomRow = h / 2 - 34 * k - bh / 2, bot = bottomRow - bh / 2 - 12 * k, ch = Math.max(120, bot - top);
    p.add(text(this, 0, -h / 2 + 66 * k, 'Set positions. Battles start with this formation.', 14 * k, COL.dim).setOrigin(0.5));
    const LW = w * 0.56, gap = 10 * k, cw = (LW - 2 * gap) / 3, lx = -w / 2 + pad;
    (['Back', 'Mid', 'Front'] as const).forEach((label, i) => {
      const pos = label.toLowerCase() as RowName, x = lx + cw / 2 + i * (cw + gap), id = m.positions[pos], b = id ? m.beasts.get(id) : undefined, on = !!id && id === sel, cy = top + ch / 2;
      const bg = this.add.rectangle(x, cy, cw, ch, 0x0f2a2f, 1).setStrokeStyle(on ? 4 : 2, on ? COL.goldHi : b ? 0x2b5a5e : 0x3d6f73, 1).setInteractive({ useHandCursor: true }); bg.setName('slot-' + pos);
      bg.on('pointerup', () => { if (sel && sel !== id) { const e = m.assign(sel, pos); this.say(e ? errorText(e, { speciesName: nameOf(m.beasts.get(sel)?.speciesId ?? '') }) : '', 'error'); this.selected = e ? sel : ''; } else this.selected = id === sel ? '' : id; this.build(); });
      p.add([bg, text(this, x, top + 14 * k, label + (m.highlighted[pos] ? ' *' : ''), 12 * k, '#12363c', { fontFamily: FONT, fontStyle: 'bold', backgroundColor: '#f2b441', padding: { x: 8, y: 2 } }).setOrigin(0.5)]);
      if (b) {
        const ay = top + 28 * k + (ch - 28 * k - 40 * k) / 2;
        p.add([...glow(this, x, ay, cw * 0.9, ch * 0.3, accentOf(services.data.species[b.speciesId]?.element ?? ''), 0.35), bodyArt(this, b.speciesId, x, ay, cw - 14 * k, ch - 28 * k - 44 * k)]);
        p.add(text(this, x, top + ch - 6 * k, `${nameOf(b.speciesId)}\nL${b.level} · HP ${b.hp}/${this.maxHp.get(b.id) ?? '?'}${this.odd(b) ? ' TEST DATA' : ''}`, 12 * k, this.odd(b) ? COL.danger : COL.cream, { align: 'center', fontStyle: 'bold' }).setOrigin(0.5, 1));
      } else p.add([text(this, x, cy - 24 * k, '+', 34 * k, '#45b6d8', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0.5), text(this, x, cy + 16 * k, 'Tap to place\na Beast', 12 * k, COL.dim, { align: 'center' }).setOrigin(0.5)]);
    });
    const rx = lx + LW + 18 * k, rw = w / 2 - pad - rx, pool = [...m.reserve, ...m.unassigned()], rowH = 44 * k, rowsTop = top + 26 * k, btnY = top + ch - bh / 2;
    p.add(text(this, rx, top + 2 * k, `Reserve (${m.reserve.length}/3)`, 15 * k, '#f6f0dc', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0, 0));
    const cap = Math.max(1, Math.floor((btnY - bh / 2 - 8 * k - rowsTop) / (rowH + 6 * k))), pages = Math.max(1, Math.ceil(pool.length / cap)); this.fmPage = Math.min(this.fmPage, pages - 1);
    pool.slice(this.fmPage * cap, this.fmPage * cap + cap).forEach((id, i) => {
      const b = m.beasts.get(id)!, inRes = m.reserve.includes(id), y = rowsTop + rowH / 2 + i * (rowH + 6 * k);
      const chip = this.add.rectangle(rx + rw / 2, y, rw, rowH, id === sel ? 0x33261a : 0x0f2a2f).setStrokeStyle(id === sel ? 3 : 1, id === sel ? COL.goldHi : inRes ? COL.gold : 0x2b5a5e).setInteractive({ useHandCursor: true }); chip.setName('pool-' + id);
      chip.on('pointerup', () => { this.selected = id === sel ? '' : id; this.build(); });
      p.add([chip, this.add.image(rx + 6 * k + rowH * 0.45, y, b.speciesId + '_p').setScale((rowH - 8 * k) / 512), text(this, rx + rowH + 10 * k, y - 8 * k, `${nameOf(b.speciesId)} L${b.level}`, 13 * k, b.ready ? COL.cream : COL.dim, { fontStyle: 'bold' }).setOrigin(0, 0.5), text(this, rx + rowH + 10 * k, y + 9 * k, b.ready ? (this.odd(b) ? 'TEST DATA' : `HP ${b.hp}/${this.maxHp.get(b.id) ?? '?'}${inRes ? ' · reserve' : ''}`) : 'cannot fight', 12 * k, b.ready ? COL.dim : COL.danger).setOrigin(0, 0.5)]);
    });
    if (!pool.length) p.add(text(this, rx, rowsTop + 6 * k, 'No other Beasts yet.', 13 * k, COL.dim));
    if (pages > 1) p.add(button(this, rx + rw - 40 * k, top + 12 * k, `${this.fmPage + 1}/${pages} ›`, 80 * k, 30 * k, () => { this.fmPage = (this.fmPage + 1) % pages; this.build(); }, 'ghost').setName('pool-page'));
    const bw = (rw - 8 * k) / 2;
    p.add(button(this, rx + bw / 2, btnY, 'To reserve', bw, bh, () => { if (!sel) return; const e = m.toReserve(sel); this.say(e ? errorText(e) : '', 'error'); this.build(); }, 'primary', !!sel).setName('to-reserve'));
    p.add(button(this, rx + bw + 8 * k + bw / 2, btnY, 'Remove', bw, bh, () => { if (!sel) return; const e = m.remove(sel); this.say(e ? errorText(e) : '', 'error'); this.selected = ''; this.build(); }, 'secondary', !!sel).setName('remove'));
    p.add(button(this, -110 * k, bottomRow, 'Cancel', 190 * k, bh, () => this.back(), 'secondary').setName('cancel'));
    p.add(button(this, 110 * k, bottomRow, 'Save', 210 * k, bh, async () => {
      const pl = m.toPayload(); const r = await services.api.saveFormation(pl.positions, pl.reserve, m.version);
      if (r.ok) { toast(this, 'Formation saved.', 1800, 'ok'); this.back(); } else { this.say(errorText(r.code), 'error'); if (r.code === 'version_conflict') await this.show('formation'); }
    }, 'amber').setName('save'));
  }

  s_tamercenter(W: number, H: number, k: number): void {
    const w = Math.min(W * 0.96, 900 * k), h = Math.min(H * 0.94, 600 * k), p = this.card(w, h, 'Tamer Center', k), c = this.center;
    this.closeBtn(p, w, h, k, 'Close', () => this.back());
    if (!c) { p.add(text(this, 0, 0, errorText('network'), 18 * k, COL.danger).setOrigin(0.5)); return; }
    const short = h < 420, bh = Math.max(44, 44 * k), rowH = short ? 52 : Math.max(60, 62 * k), pitch = rowH + (short ? 4 : 8 * k);   // short screens: compact rows and one inventory line, so more Beasts fit per page. ART audit: 44 px targets with an 8 px gap, no overlapping buttons, 12 px+ text
    p.add(button(this, 0, -h / 2 + 76 * k + bh / 2, 'Recover all', w - 60 * k, bh, async () => { const r = await services.api.startRecovery([], true); this.say(r.ok ? 'Recovery started.' : fail(r), r.ok ? 'ok' : 'error'); await this.show('tamercenter'); }, 'amber').setName('rest-all'));
    const fmt = (s: number): string => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    p.add(text(this, -w / 2 + 30 * k, -h / 2 + 76 * k + bh + 8 * k, `Recovery takes ${fmt(c.times.damagedSeconds)} for a damaged Beast and ${fmt(c.times.faintedSeconds)} for a fainted one. It is free.`, 13 * k, COL.dim).setName('recovery-times'));
    const top0 = -h / 2 + 76 * k + bh + 34 * k, rows = Math.max(1, Math.floor((h / 2 - (short ? 72 : 100 * k + 18) - top0) / pitch));
    const potion = c.items.find(i2 => i2.itemId === 'item_healing_potion');
    const tcPages = Math.max(1, Math.ceil(c.beasts.length / rows)); if (this.tcPage >= tcPages) this.tcPage = 0;
    this.pagerBtn(p, -w / 2 + 28 * k, -h / 2 + 34 * k, this.tcPage, tcPages, k, (n) => { this.tcPage = n; });
    c.beasts.slice(this.tcPage * rows, this.tcPage * rows + rows).forEach((b, i) => {
      const y = top0 + rowH / 2 + i * pitch, need = b.hp < b.maxHp, busy = b.state === 'recovering', left = -w / 2 + 30 * k, right = w / 2 - 48 * k, bw1 = 96 * k, bw2 = 138 * k;   // 12 px padding inside the row
      p.add(this.add.rectangle(0, y, w - 60 * k, rowH, 0x12363c).setStrokeStyle(1, 0x2b5a5e));
      p.add(this.add.image(left + 8 * k + rowH * 0.4, y, b.speciesId + '_p').setScale((rowH - 12 * k) / 512));
      const tx = left + rowH + 10 * k, nm = text(this, tx, y - rowH / 2 + 7 * k, nameOf(b.speciesId), 16 * k, '#f6f0dc', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0, 0); p.add(nm);
      p.add(text(this, tx + nm.width + 8 * k, y - rowH / 2 + 10 * k, `L${b.level}`, 12 * k, '#12363c', { fontFamily: FONT, fontStyle: 'bold', backgroundColor: '#f6f0dc', padding: { x: 5, y: 1 } }).setOrigin(0, 0));
      const st = busy ? `Recovering... ${fmt(b.secondsLeft ?? 0)}` : b.hp <= 0 ? 'Fainted' : need ? 'Damaged' : 'Healthy', stCol = busy ? COL.ok : need ? '#f0c070' : COL.dim, btnX = right - bw2 - 14 * k - bw1 / 2;
      const barW = btnX - bw1 / 2 - 14 * k - tx - 70 * k;
      p.add(bar(this, tx, y + rowH / 2 - 14 * k, Math.max(60, barW), 9 * k, b.maxHp ? Math.min(1, b.hp / b.maxHp) : 0, b.hp / b.maxHp > 0.5 ? 0x6fc25a : 0xd9b13b));
      p.add(text(this, tx + Math.max(60, barW) + 8 * k, y + rowH / 2 - 14 * k, `${b.hp} / ${b.maxHp}`, 13 * k, '#f6f0dc', { fontStyle: 'bold' }).setOrigin(0, 0.5));
      p.add(text(this, btnX - bw1 / 2 - 12 * k, y - rowH / 2 + 8 * k, st, Math.max(12, 13 * k), stCol).setOrigin(1, 0));
      p.add(button(this, btnX, y, 'Recover', bw1, bh, async () => { const r = await services.api.startRecovery([b.beastId]); this.say(r.ok ? 'Recovery started.' : fail(r), r.ok ? 'ok' : 'error'); await this.show('tamercenter'); }, 'primary', need && !busy).setName('rest-' + b.beastId));
      p.add(button(this, right - bw2 / 2, y, `Use Potion (${potion?.qty ?? 0})`, bw2, bh, async () => { const r = await services.api.useItem(b.beastId, 'item_healing_potion'); this.say(r.ok ? 'Used.' : fail(r), r.ok ? 'ok' : 'error'); await this.show('tamercenter'); }, 'secondary', need && !busy && (potion?.qty ?? 0) > 0).setName('use-potion-' + b.beastId));
    });
    const caps = c.items.find(i2 => i2.itemId === 'item_essence_capsule'), pot = c.items.find(i2 => i2.itemId === 'item_healing_potion'), candy = c.items.find(i2 => i2.itemId === 'item_beast_candy');
    p.add(text(this, -w / 2 + 40 * k, short ? h / 2 - 66 : h / 2 - 96 * k - 14, short ? `BC ${c.bc} · Essence Capsules: ${caps?.qty ?? 0} · Healing Potions: ${pot?.qty ?? 0}${candy && candy.qty > 0 ? ` · Beast Candy: ${candy.qty}` : ''}` : `BC ${c.bc}\nEssence Capsules: ${caps?.qty ?? 0} · Healing Potions: ${pot?.qty ?? 0}${candy && candy.qty > 0 ? ` · Beast Candy: ${candy.qty}` : '\nBeast Candy: purchases are not available yet.'}`, short ? 13 : 14 * k, COL.dim, { lineSpacing: 4 }).setName('inventory'));
    if (pot?.priceBc) p.add(button(this, w / 2 - 190 * k, short ? h / 2 - 52 : h / 2 - 70 * k, `Buy Potion (${pot.priceBc} BC)`, 220 * k, 40 * k, async () => { const r = await services.api.buyHealingPotion(newIdemKey()); this.say(r.ok ? 'Bought.' : r.code === 'not_enough_bc' ? 'Not enough BC.' : fail(r), r.ok ? 'ok' : 'error'); await this.show('tamercenter'); }, 'primary').setName('buy-potion'));
  }

  s_wallet(W: number, H: number, k: number): void {
    // ART screen audit v1 (Director "Approve"): two currency cards side by side with a coin badge, big number, the last activity inside the card; one footer line and a disabled amber Withdraw
    const w = Math.min(W * 0.94, 760 * k), h = Math.min(H * 0.9, 420 * k), p = this.card(w, h, 'Wallet', k), wl = this.wallet;
    this.closeBtn(p, w, h, k, 'Close', () => this.back());
    if (!wl) { p.add(text(this, 0, 0, errorText('network'), 18 * k, COL.danger).setOrigin(0.5)); return; }
    const num = (n: number): string => n.toLocaleString('en-US');
    const cards: Array<{ code: string; title: string; value: string; name: string; col: number; list: unknown[]; scale: number }> = [
      { code: 'BC', title: 'Gained in play', value: `BC ${num(wl.bc)}`, name: 'wallet-bc', col: 0xf2b441, list: wl.bcActivity, scale: 1 },
      { code: 'BE', title: 'From harvesting', value: `BE ${wl.be.availableMicro / 1e6}${wl.be.holdMicro ? ` (+${wl.be.holdMicro / 1e6} on hold)` : ''}`, name: 'wallet-be', col: 0x7ad7f0, list: wl.beActivity, scale: 1e6 }];
    const gap = 14 * k, cw = (w - 56 * k - gap) / 2, ch = Math.min(h - 190 * k, 200 * k), top = -h / 2 + 76 * k;
    cards.forEach((c, i) => {
      const x = -w / 2 + 28 * k + cw / 2 + i * (cw + gap), l = x - cw / 2 + 18 * k;
      p.add(this.add.rectangle(x, top + ch / 2, cw, ch, 0x0f2a2f, 1).setStrokeStyle(2, 0x2b5a5e, 1));
      p.add(this.add.circle(l + 15 * k, top + 26 * k, 15 * k, c.col).setStrokeStyle(2, 0x0e2327)); p.add(text(this, l + 15 * k, top + 26 * k, c.code, 13 * k, '#0e2327', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0.5));
      p.add(text(this, l + 38 * k, top + 26 * k, c.title, 15 * k, '#f6f0dc', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0, 0.5));
      p.add(text(this, l, top + 48 * k, c.value, 30 * k, '#f0dca0', { fontFamily: FONT, fontStyle: 'bold' }).setName(c.name));
      const items = (c.list as Array<{ amount: number; reason: string }>).slice(0, 3);
      if (!items.length) p.add(text(this, l, top + 96 * k, 'No activity yet.', 13 * k, COL.dim));
      items.forEach((a, n) => p.add(text(this, l, top + 94 * k + n * 18 * k, `${a.amount > 0 ? '+' : ''}${a.amount / c.scale}  ${prettyId(a.reason)}`, 13 * k, a.amount < 0 ? '#f0a58f' : COL.ok)));
    });
    const bh = Math.max(44, 44 * k);
    p.add(text(this, -w / 2 + 28 * k, h / 2 - 28 * k - bh / 2 - 6 * k, 'Reference values are not payouts. Withdrawals open later.', 13 * k, COL.dim).setOrigin(0, 0.5));
    p.add(button(this, w / 2 - 28 * k - 100 * k, h / 2 - 22 * k - bh / 2 - 0, 'Withdraw – soon', 200 * k, bh, () => undefined, 'amber', false));
  }

  s_harvest(W: number, H: number, k: number): void {
    const b = this.beasts.find(x => x.id === this.selected), pv = this.harvestPv;
    const w = Math.min(W * 0.94, 720 * k), h = Math.min(H * 0.94, 420 * k), p = this.card(w, h, `Harvest ${b ? nameOf(b.speciesId) : ''}?`, k);
    if (!b || !pv) { p.add(text(this, 0, 0, errorText('network'), 18 * k, COL.danger).setOrigin(0.5)); p.add(button(this, 0, 120 * k, 'Back', 160 * k, 40 * k, () => void this.show('collection'), 'secondary')); return; }
    if (!pv.eligible) {
      const why = pv.reason === 'starter' ? str(services.data, 'ui.reason.starter_not_harvestable', true) || "Your starter Beast can't be harvested." : pv.reason === 'demo_tamed' ? 'A Beast tamed in this test build can never be harvested.' : pv.reason === 'too_low' ? `It reaches a harvest level in ${pv.next?.levelsRemaining ?? '?'} levels.` : 'Not available.';
      p.add(text(this, 0, -30 * k, why, 18 * k, COL.cream, { align: 'center', wordWrap: { width: w - 80 * k } }).setOrigin(0.5)); p.add(button(this, 0, 90 * k, 'Keep my Beast', 220 * k, 42 * k, () => void this.show('collection'), 'secondary')); return;
    }
    // ART screen audit rev 3 (m_harvest): coral-edged dialog, full-body art on the left, the permanent warning and the server's BE amount on the right, Keep it (ghost) and the coral hold-to-harvest button both 44+ px. The 2 s hold is kept (safer than a tap; Harvest is never a default action).
    const be = (pv.beMicro ?? 0) / 1e6, bh = Math.max(44, 46 * k), pad = 28 * k, aw = w * 0.3, rx = -w / 2 + pad + aw + 20 * k, rw = w / 2 - pad - rx, top = -h / 2 + 76 * k, by = h / 2 - 24 * k - bh / 2, sp = services.data.species[b.speciesId], acc = accentOf(sp?.element ?? '');
    p.add(this.add.rectangle(0, 0, w, h).setStrokeStyle(4, 0xe0654f, 1).setFillStyle(0, 0));
    p.add([this.add.rectangle(-w / 2 + pad + aw / 2, (top + by - bh / 2 - 12 * k) / 2, aw, by - bh / 2 - 12 * k - top, 0x0e2a2e, 1).setStrokeStyle(2, 0x2b5a5e, 1), ...glow(this, -w / 2 + pad + aw / 2, (top + by - bh / 2 - 12 * k) / 2, aw * 0.9, (by - top) * 0.4, acc, 0.4), bodyArt(this, b.speciesId, -w / 2 + pad + aw / 2, (top + by - bh / 2 - 12 * k) / 2, aw - 16 * k, by - bh / 2 - 12 * k - top - 16 * k)]);
    p.add(text(this, rx, top, 'Harvesting is PERMANENT.', 19 * k, '#f2a58f', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0, 0));
    p.add(text(this, rx, top + 30 * k, `${nameOf(b.speciesId)} (Lv ${pv.level}) leaves your Beastiary for good: it cannot be recovered, traded back or re-tamed.\nYou receive ${be} BE${pv.phpReferenceCentavos ? ` (about ₱${(pv.phpReferenceCentavos / 100).toFixed(2)}, reference only)` : ''}.`, 14 * k, COL.cream, { wordWrap: { width: rw }, lineSpacing: 4 }).setOrigin(0, 0));
    const ring = this.add.graphics(); p.add(ring); const rad = 17 * k, cy = by - bh / 2 - 12 * k - rad - 2 * k, cxr = rx + rad + 4 * k; const lab = text(this, cxr + rad + 10 * k, cy, 'Press and hold the red button for 2 seconds.', 13 * k, '#f2b5a0', { fontStyle: 'bold' }).setOrigin(0, 0.5); p.add(lab);
    const draw = (f: number): void => { ring.clear().lineStyle(6 * k, 0x3a2d20).strokeCircle(cxr, cy, rad); if (f > 0) ring.lineStyle(6 * k, 0xe0836a).beginPath().arc(cxr, cy, rad, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f).strokePath(); lab.setText(f > 0 ? `${Math.round(f * 100)}%` : 'Press and hold the red button for 2 seconds.'); }; draw(0);
    const key = newIdemKey(); let t0 = 0, holding = false, done = false;
    const kw = rw * 0.38, hw = rw - kw - 10 * k;
    const hold = button(this, rx + kw + 10 * k + hw / 2, by, 'Hold to harvest', hw, bh, () => undefined, 'danger'); hold.setName('harvest-hold'); p.add(hold);
    const hit = hold.list[hold.list.length - 1] as Phaser.GameObjects.Rectangle;
    const stop = (): void => { holding = false; if (!done) draw(0); };
    hit.on('pointerdown', () => { holding = true; t0 = this.time.now; }); hit.on('pointerup', stop); hit.on('pointerout', stop);
    this.timers.push(this.time.addEvent({ delay: 30, loop: true, callback: async () => {
      if (!holding || done) return; const f = Math.min(1, (this.time.now - t0) / 2000); draw(f);
      if (f >= 1) { done = true; const r = await services.api.harvest(b.id, key, pv.beMicro ?? 0); if (r.ok) { toast(this, 'Harvested.', 2200, 'ok'); this.selected = ''; await this.show('collection'); } else { this.say(r.code === 'reward_changed' ? 'The Beast changed. Open it again.' : fail(r), 'error'); done = false; draw(0); holding = false; } }
    } }));
    p.add(button(this, rx + kw / 2, by, 'Keep it', kw, bh, () => void this.show('collection'), 'ghost').setName('harvest-cancel'));
  }

  // ---- play ------------------------------------------------------------------------------------------------------------------------------------------------------
  private async prepareResult(): Promise<void> {
    const rd = this.init0.result; if (!rd) return; const v = rd.view, r = v.result as BattleResult; const lines: string[] = [];
    battleResult(r.outcome);   // ?audio=test only: victory / defeat sting
    const d = services.data; const beasts = (await services.api.beasts()).data?.beasts ?? []; const mine = (uid: string): Beast | undefined => recipientBeast(beasts, v.state.units, uid);
    const npcName = rd.npcName ?? '';
    switch (r.outcome) {
      case 'victory': this.resultTitle = 'Victory!'; lines.push(v.state.kind === 'npc' ? str(d, 'ui.result.npc_win', true, { npc_name: npcName }) || `You defeated ${npcName}!` : 'You won the battle.'); break;
      case 'defeat': this.resultTitle = 'Defeat'; lines.push(v.state.kind === 'npc' ? str(d, 'ui.result.npc_loss', true, { npc_name: npcName }) || `${npcName} wins this time. Train and try again.` : 'All your Beasts have fainted.', 'Fainted Beasts recover at the Tamer Center. It is free.'); break;
      case 'fled': this.resultTitle = 'You fled.'; lines.push('You got away safely. No EXP earned.'); break;
      case 'captured': this.resultTitle = 'Captured!'; break;
      case 'draw': this.resultTitle = 'Stalemate.'; lines.push('The fight was a stalemate. No EXP earned.'); break;
    }
    const gainOf = (id: string): number => r.rewards?.shares?.find((x) => x.uid === id)?.exp ?? r.rewards?.expEach ?? 0;   // D-DES-095: the server's exact share per Beast (older results: the equal share)
    if (r.rewards && r.rewards.totalExp > 0) for (const id of r.rewards.recipients) { const b = mine(id); if (b && gainOf(id) > 0) lines.push(`${nameOf(b.speciesId)} gained ${gainOf(id)} EXP.`); }
    for (const b of beasts) { const was = rd.beastsBefore[b.id]; if (was !== undefined && b.level > was) lines.push(`${nameOf(b.speciesId)} reached Level ${b.level}.`); sfx('levelup'); }
    if (r.outcome === 'captured' && r.captured) lines.push(`Captured ${nameOf(r.captured.speciesId)}! It must be tamed before it can join a battle.`);
    if (r.outcome === 'victory' && v.state.kind === 'npc' && this.init0.npcId === 'npc_ph_04') lines.push(str(d, 'ui.result.gate_opened', true) || 'The Cave Gate is open.');
    this.resultLines = lines.filter(Boolean);
    // ART rev 3 (m_result / m_defeat): one card per party Beast, real data only (EXP gained from the server's result, level-up from the before/after levels)
    this.resultCards = [];
    const party = (v.state.party?.player ?? []).map((uid) => mine(uid)).filter((b): b is Beast => !!b);
    if (r.outcome === 'victory' && r.rewards && r.rewards.totalExp > 0) for (const id of r.rewards.recipients) { const b = mine(id); if (b) this.resultCards.push({ speciesId: b.speciesId, level: b.level, exp: b.exp, expToNext: b.expToNext ?? null, gained: gainOf(id), up: rd.beastsBefore[b.id] !== undefined && b.level > rd.beastsBefore[b.id]!, fainted: !!v.state.units[id]?.fainted });  }
    else if (r.outcome === 'defeat') for (const b of party.slice(0, 3)) this.resultCards.push({ speciesId: b.speciesId, level: b.level, exp: b.exp, expToNext: b.expToNext ?? null, gained: 0, up: false, fainted: true });
  }
  s_result(W: number, H: number, k: number): void {
    const cards = this.resultCards.slice(0, 3), defeat = this.resultTitle === 'Defeat';
    if (!cards.length) {   // fled, captured, stalemate, or no EXP: the plain panel
      const w = Math.min(W * 0.92, 600 * k), h = Math.min(H * 0.9, 120 * k + 36 * k * Math.max(3, this.resultLines.length) + 100 * k), p = this.card(w, h, this.resultTitle, k);
      this.resultLines.forEach((l, i) => p.add(text(this, 0, -h / 2 + 100 * k + i * 34 * k, l, 18 * k, COL.cream, { align: 'center', wordWrap: { width: w - 60 * k } }).setOrigin(0.5).setName('result-line')));
      p.add(button(this, 0, h / 2 - 70 * k, 'Continue', 220 * k, 48 * k, () => { this.game.events.emit('ui-result-continue'); }, 'primary').setName('continue'));
      return;
    }
    // ART screen audit rev 3: VICTORY / Defeat title, one card per Beast (full-body art, name + level, EXP bar), Continue
    this.root.add(this.add.rectangle(W / 2, H / 2, W, H, 0x050805, 0.9).setInteractive());
    const bh = Math.max(44, 44 * k), titleY = 34 * k + 6, subY = titleY + 30 * k, top = subY + 40 * k, cb = H - 16 * k - bh / 2, bot = cb - bh / 2 - 14 * k, ch = Math.max(120, bot - top);
    const gap = 12 * k, cw = Math.min(250 * k, (W - 48 * k - 2 * gap) / 3), x0 = W / 2 - ((cards.length - 1) * (cw + gap)) / 2;
    this.root.add(text(this, W / 2, titleY, defeat ? 'Defeat' : 'Victory!', (defeat ? 30 : 36) * k, defeat ? '#f0907a' : '#ffc542', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0.5));
    this.root.add(text(this, W / 2, subY, defeat ? this.resultLines.join(' ') : this.resultLines[0] ?? '', 13 * k, COL.dim, { align: 'center', wordWrap: { width: W - 60 * k } }).setOrigin(0.5).setName('result-line'));
    cards.forEach((c, i) => {
      const x = x0 + i * (cw + gap), cy = top + ch / 2, sp = services.data.species[c.speciesId], acc = accentOf(sp?.element ?? '');
      const bg = this.add.rectangle(x, cy, cw, ch, defeat ? 0x13211f : 0x0f2a2f, 0.96).setStrokeStyle(2, defeat ? 0x3a4a48 : 0x2b5a5e, 1);
      const art = bodyArt(this, c.speciesId, x, top + (ch - 62 * k) / 2 + 8 * k, cw - 20 * k, ch - 78 * k); if (c.fainted) art.setTint(0x55524f).setAlpha(0.85);
      this.root.add([bg, ...(c.fainted ? [] : glow(this, x, top + (ch - 62 * k) / 2 + 8 * k, cw * 0.8, ch * 0.4, acc, 0.4)), art]);
      const nm = text(this, 0, top + ch - 50 * k, nameOf(c.speciesId), 16 * k, '#f6f0dc', { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0, 0.5), lv = text(this, 0, top + ch - 50 * k, `L${c.level}`, 12 * k, '#12363c', { fontFamily: FONT, fontStyle: 'bold', backgroundColor: '#f6f0dc', padding: { x: 5, y: 1 } }).setOrigin(0, 0.5);
      const tw = nm.width + 8 * k + lv.width; nm.x = x - tw / 2; lv.x = nm.x + nm.width + 8 * k; this.root.add([nm, lv]);
      if (c.fainted) { this.root.add(text(this, x, top + ch - 22 * k, 'Fainted', 13 * k, '#f0907a', { fontStyle: 'bold' }).setOrigin(0.5)); return; }
      const bx = x - cw / 2 + 12 * k, bw = cw - 24 * k, by = top + ch - 28 * k, ratio = c.expToNext ? Math.min(1, c.exp / c.expToNext) : 1;
      this.root.add(this.add.rectangle(bx, by, bw, Math.max(8, 9 * k), 0x0b1c20, 1).setOrigin(0, 0.5));
      const fill = this.add.rectangle(bx, by, 2, Math.max(8, 9 * k), 0xa782e0, 1).setOrigin(0, 0.5); this.root.add(fill); this.tweens.add({ targets: fill, width: Math.max(3, bw * ratio), duration: 300, ease: 'Sine.easeOut' });
      this.root.add([text(this, bx, by + 14 * k, 'EXP', 12 * k, '#a9c4c4', { fontStyle: 'bold' }).setOrigin(0, 0.5), text(this, bx + bw, by + 14 * k, `+${c.gained}`, 13 * k, '#c9b2f0', { fontStyle: 'bold' }).setOrigin(1, 0.5).setName('result-exp')]);
      if (c.up) this.root.add(text(this, x - cw / 2 + 18 * k, top + 2 * k, 'LEVEL UP!', 12 * k, '#12363c', { fontFamily: FONT, fontStyle: 'bold', backgroundColor: '#f2b441', padding: { x: 8, y: 3 } }).setOrigin(0, 0.5).setAngle(-6).setName('level-up'));
    });
    this.root.add(button(this, W / 2, cb, 'Continue', Math.min(320 * k, W * 0.5), bh, () => { this.game.events.emit('ui-result-continue'); }, 'amber').setName('continue'));
  }
  s_dialogue(W: number, H: number, k: number): void {
    // ART screen audit v1 (Director "Approve"): the NPC stands out of the box on the left (the game's own NPC sprite, enlarged: no portrait art exists yet), amber speaker tab, 16 px+ text, 44 px choices stacked on the right
    const ctl = services.ctl; const npc = ctl.npcs.find(n => n.id === this.init0.npcId); const w = Math.min(W * 0.96, 900 * k), h = Math.max(150, 150 * k);
    this.root.add(this.add.rectangle(W / 2, H / 2, W, H, 0x050805, 0.0).setInteractive());
    const p = panel(this, w, h); p.setPosition(W / 2, H - h / 2 - 14 * k); this.root.add(p);
    const id = this.init0.npcId ?? '', bh = Math.max(44, 44 * k), tx = -w / 2 + 150 * k;
    const ch = npc ? (this.cache.json.get('artlayer')?.characters as Array<{ id: string; tile: [number, number] }> | undefined)?.find((c) => c.tile[0] === npc.x && c.tile[1] === npc.y) : undefined, key = ch ? 'npc_' + ch.id.replace('npc_', '') : '';
    if (key && this.textures.exists(key)) { const big = this.textures.get(key).getSourceImage().height > 200, sc = big ? (h * 1.2 * 144 / 128) / 288 : (h * 1.2) / 128; p.add(this.add.image(-w / 2 + 70 * k, big ? h / 2 - 8 * k : h / 2 + 4, key).setOrigin(0.5, big ? 276 / 288 : 1).setScale(sc)); }   // painted NPCs are 192x288 frames (Tamer frame at 2x, feet at y 256, the Warden's staff tip to y 271): the art's lowest pixel sits 8 px inside the panel so feet and staff are never cut at the screen edge
    const nm = text(this, tx, -h / 2, nameOf(id), 16 * k, '#12363c', { fontFamily: FONT, fontStyle: 'bold', backgroundColor: '#f2b441', padding: { x: 12, y: 5 } }).setOrigin(0, 0.5); p.add(nm);
    const line = !npc ? errorText('unknown_npc') : !npc.available ? ctl.npcWhy(npc) : (str(services.data, `npc.${id}.challenge`, services.allowProposed) || 'Do you want to battle this Tamer?');
    const role = str(services.data, `npc.${id}.role`, services.allowProposed), bw = Math.min(190 * k, w * 0.26);
    p.add(text(this, tx, -h / 2 + 24 * k, (role ? role + '\n' : '') + line, 17 * k, COL.cream, { wordWrap: { width: w - 150 * k - bw - 40 * k }, lineSpacing: 5 }).setName('dialogue-line'));
    p.add(button(this, w / 2 - 20 * k - bw / 2, -bh / 2 - 4 * k, 'Battle', bw, bh, () => { this.game.events.emit('ui-closed'); this.scene.stop(); ctl.interactNpc(id); }, 'amber', !!npc?.available).setName('dialogue-battle'));
    p.add(button(this, w / 2 - 20 * k - bw / 2, bh / 2 + 8 * k, 'Not now', bw, bh, () => this.close(), 'secondary').setName('dialogue-close'));
  }
  s_quest(W: number, H: number, k: number): void {
    // ART screen audit rev 3 (m_discovery): Journal with ONE tab (Discovery; no Quests tab because the game has no quest data), rows >= 58 px with a map tile, title, sub-line and a status chip. Real data only (ctl.pois).
    const ctl = services.ctl; const w = Math.min(W * 0.94, 700 * k), h = Math.min(H * 0.94, 420 * k), p = this.card(w, h, 'Journal', k);
    this.closeBtn(p, w, h, k, 'Close', () => this.back());
    const tabH = Math.max(40, 40 * k), tabW = 120 * k; p.add(button(this, -w / 2 + 28 * k + tabW / 2, -h / 2 + 22 * k + tabH / 2 - 6 * k, 'Discovery', tabW, tabH, () => undefined, 'primary').setName('tab-discovery'));
    const rowH = Math.max(58, 58 * k), gap = 8 * k, top = -h / 2 + 22 * k + tabH + 16 * k, rw = w - 56 * k;
    ctl.pois.forEach((o, i) => {
      const y = top + rowH / 2 + i * (rowH + gap), found = !o.available && o.reason === 'done', locked = !found && !o.available;
      if (y + rowH / 2 > h / 2 - 70 * k) return;
      p.add(this.add.rectangle(0, y, rw, rowH, 0x0f262b, 1).setStrokeStyle(2, 0x2b5a5e, 1));
      const ts = rowH - 16 * k; p.add(this.add.rectangle(-rw / 2 + 10 * k + ts / 2, y, ts, ts, found ? 0x2fae5f : 0x6f8f90, 1)); p.add(uiIcon(this, 'map', -rw / 2 + 10 * k + ts / 2, y, ts * 0.62));
      const tx = -rw / 2 + 10 * k + ts + 14 * k;
      p.add(text(this, tx, y - 11 * k, nameOf(o.id), 17 * k, found ? '#f0dca0' : COL.cream, { fontFamily: FONT, fontStyle: 'bold' }).setOrigin(0, 0.5));
      const sub = found ? 'Found.' : o.available ? 'Not found yet. Keep exploring.' : o.reason === 'locked' ? 'Not discoverable yet.' : o.reason ? errorText(o.reason, { ...(o.retryAtMs !== undefined ? { retryAtMs: o.retryAtMs } : {}), nowMs: ctl.serverTimeMs }) : '';
      p.add(text(this, tx, y + 11 * k, sub, 13 * k, COL.dim, { wordWrap: { width: rw - ts - 150 * k } }).setOrigin(0, 0.5));
      const lab = found ? 'Found' : locked ? 'Locked' : 'Hidden', cw = 84 * k, ch = 28 * k;
      p.add(this.add.rectangle(rw / 2 - 12 * k - cw / 2, y, cw, ch, found ? 0x2fae5f : 0x6f8f90, 1).setStrokeStyle(0)); p.add(text(this, rw / 2 - 12 * k - cw / 2, y, lab, 13 * k, found ? '#04210f' : '#0b1b1e', { fontStyle: 'bold' }).setOrigin(0.5));
    });
    p.add(text(this, 0, h / 2 - 38 * k, ctl.gateOpen() ? (str(services.data, 'world.landmark.cave_gate.open', true) || 'The gate stands open.') : (str(services.data, 'world.landmark.cave_gate.closed', true) || 'The gate is shut.'), 14 * k, COL.cream, { align: 'center', wordWrap: { width: w - 80 * k } }).setOrigin(0.5, 0.5));
    if (services.allowProposed) p.add(text(this, 0, h / 2 - 16 * k, str(services.data, objectiveKey({ beasts: this.beasts, npcs: ctl.npcs, pois: ctl.pois }), true), 13 * k, '#f0dca0', { align: 'center', wordWrap: { width: w - 80 * k } }).setOrigin(0.5, 0.5));
  }
  /** ?ui=test (direction A): the menu is a side rail over the world: one column of 44 px+ buttons on the right, the sound controls at its foot. */
  private s_hubRail(W: number, H: number, k: number): void {
    const railW = Math.min(W * 0.5, Math.max(300, 300 * k)), cx = W - railW / 2, items: [string, ScreenName][] = [['Beastiary', 'collection'], ['Formation', 'formation'], ['Tamer Center', 'tamercenter'], ['Wallet', 'wallet'], ['Discovery', 'quest']];
    const sound = AUDIO_TEST && audioOn(), main = items.length + 1, sRow = sound ? 56 : 0, pitch = Math.min((k > 1.05 ? 68 : 60) * k + 4, (H - 28 - sRow) / main), bh = Math.max(44, pitch - 8), bw = railW - 32, y0 = 20 + pitch / 2;   // the sound row keeps 48 px buttons (QA touch rule)   // top 14 px stay clear for the test-build tag
    const g = this.add.graphics(); g.fillStyle(0x0d2428, 0.9).fillRect(W - railW, 0, railW, H); g.fillStyle(0x0a1c20, 1).fillRect(W - railW - 3, 0, 3, H); this.root.add(g);
    items.forEach(([l, s], i) => { const b = button(this, cx, y0 + i * pitch, l, bw, bh, () => void this.show(s), i === 0 ? 'primary' : 'secondary'); b.setName('hub-' + s); iconify(this, b, ({ collection: 'beasts', formation: 'up', tamercenter: 'ap', wallet: 'bag', quest: 'map' } as Record<string, string>)[s] ?? 'menu', bh); this.root.add(b); });   // ART rail: icon + label
    this.root.add(button(this, cx, y0 + items.length * pitch, 'Back to the world', bw, bh, () => this.close(), 'amber').setName('hub-close'));
    if (sound) {
      const v = volumes()!, by = 20 + main * pitch + 28, sw = 104, sq = 48, pct = Math.round(v.music * 100), redraw = (): void => { void this.show('hub'); };
      const x0 = W - railW + 16;
      this.root.add(button(this, x0 + sw / 2, by, v.muted ? 'Sound: Off' : 'Sound: On', sw, 48, () => { setVolumes({ muted: !v.muted }); redraw(); }, v.muted ? 'ghost' : 'secondary').setName('hub-sound'));
      this.root.add(button(this, x0 + sw + 8 + sq / 2, by, '-', sq, 48, () => { setVolumes({ music: Math.max(0, Math.round((v.music - 0.1) * 10) / 10) }); redraw(); }, 'ghost').setName('hub-vol-down'));
      this.root.add(text(this, x0 + sw + 8 + sq + 6 + 24, by, `${pct}%`, 16, COL.cream).setOrigin(0.5));
      this.root.add(button(this, x0 + sw + 8 + sq + 6 + 48 + sq / 2, by, '+', sq, 48, () => { setVolumes({ music: Math.min(1, Math.round((v.music + 0.1) * 10) / 10) }); redraw(); }, 'ghost').setName('hub-vol-up'));
    }
  }
  s_hub(W: number, H: number, k: number): void {
    if (UI_TEST) { this.s_hubRail(W, H, k); return; }
    const logo = this.add.image(W / 2, H * 0.2, 'logo'); logo.setScale(Math.min((H * 0.26) / logo.height, (W * 0.6) / logo.width)); this.root.add(logo);
    const labels: [string, ScreenName][] = [['Beastiary', 'collection'], ['Formation', 'formation'], ['Tamer Center', 'tamercenter'], ['Wallet', 'wallet'], ['Discovery', 'quest']];
    labels.forEach(([l, s], i) => { const b = button(this, W / 2, H * 0.42 + i * 58 * k, l, 320 * k, 46 * k, () => void this.show(s), i === 0 ? 'primary' : 'secondary'); b.setName('hub-' + s); this.root.add(b); });
    this.root.add(button(this, W / 2, H * 0.42 + labels.length * 58 * k + 10 * k, 'Back to the world', 320 * k, 44 * k, () => this.close(), 'ghost').setName('hub-close'));
    const tip = this.add.rectangle(W / 2 + 190 * k, H * 0.42 + 2 * 58 * k, 30 * k, 30 * k, 0, 0).setInteractive();
    tip.on('pointerover', () => { const t = tooltip(this, W / 2 + 200 * k, H * 0.42 + 2 * 58 * k, 'Recovery', 'Fainted Beasts recover at the Tamer Center.'); tip.once('pointerout', () => t.destroy()); });
    this.root.add(tip);
    if (AUDIO_TEST && audioOn()) {   // ?audio=test only: mute and music volume, saved on this device (key M also mutes)
      const v = volumes()!, by = H * 0.42 + labels.length * 58 * k + 10 * k + 62 * k, bh = Math.max(48, 44 * k), bw = Math.max(48, 56 * k), pct = Math.round(v.music * 100);
      const redraw = (): void => { void this.show('hub'); };
      this.root.add(button(this, W / 2 - 150 * k, by, v.muted ? 'Sound: Off' : 'Sound: On', 150 * k, bh, () => { setVolumes({ muted: !v.muted }); redraw(); }, v.muted ? 'ghost' : 'secondary').setName('hub-sound'));
      this.root.add(button(this, W / 2 + 10 * k, by, '-', bw, bh, () => { setVolumes({ music: Math.max(0, Math.round((v.music - 0.1) * 10) / 10) }); redraw(); }, 'ghost').setName('hub-vol-down'));
      this.root.add(text(this, W / 2 + 10 * k + bw / 2 + 36 * k, by, `${pct}%`, 18 * k, COL.cream).setOrigin(0.5));
      this.root.add(button(this, W / 2 + 10 * k + bw + 72 * k, by, '+', bw, bh, () => { setVolumes({ music: Math.min(1, Math.round((v.music + 0.1) * 10) / 10) }); redraw(); }, 'ghost').setName('hub-vol-up'));
    }
  }
}
