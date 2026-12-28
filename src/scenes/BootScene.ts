import { loadUiFonts } from '../ui/fonts';
import { FONTS } from '../ui/tokens';
import { initAudio } from '../audio/hooks';
import { CREATOR_TEST, preloadLayers } from '../world/looktex';
import { fromServer, type ServerAppearance } from '../world/appearance';
import Phaser from 'phaser';
import { TEST_TOOLS } from '../test_tools';
import { DEMO_EVENTS, DEMO_VIEW } from '../battle/demo';
import { services } from '../services';
import { toast } from '../ui/kit';
import { nameOf } from '../data/names';
import { SKIP_SIGN_IN } from '../test_tools';
import { TAMER_SHEET } from '../world/tamer';

const A = 'assets/';
const NPC = ['scout', 'angler', 'prospector', 'warden'];
const TOWN = ['flank', 'sidefringe', 'shadow', 'glow', 'base_graded', 'fringe', 'over', 'sign'];
const VFX = ['speck', 'leaf', 'spark', 'glow', 'dust'];

/** Loading screen + asset load for the world. Shows real progress; no placeholder art is substituted for missing files (a failed file is reported on screen). */
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload(): void {
    const { width, height } = this.scale;
    const cx = width / 2, cy = height / 2;
    this.add.rectangle(cx, cy, width * 2, height * 2, 0x0b1410);
    const title = this.add.text(cx, cy - 70, 'HIRAYA WILDLANDS', { fontFamily: FONTS.display, fontSize: '44px', color: '#e8dcb0', fontStyle: 'bold' }).setOrigin(0.5);
    title.setShadow(0, 3, '#000', 8, true, true);
    const sub = this.add.text(cx, cy - 22, 'Entering the wildlands…', { fontFamily: FONTS.display, fontSize: '18px', color: '#9fb58f' }).setOrigin(0.5);
    const bar = this.add.graphics();
    const frame = this.add.graphics();
    const w = Math.min(420, width * 0.7), x0 = cx - w / 2, y0 = cy + 20;
    frame.lineStyle(2, 0x5f7f55, 1).strokeRoundedRect(x0 - 3, y0 - 3, w + 6, 20, 8);
    const failed: string[] = [];
    this.load.on('progress', (p: number) => {
      const f = document.getElementById('boot-fill'), pc = document.getElementById('boot-pct'); if (f) f.style.width = Math.max(2, Math.round(p * 100)) + '%'; if (pc) pc.textContent = Math.round(p * 100) + '%';   // the page's loading screen shows the REAL load progress
      bar.clear().fillStyle(0xc9a94a, 1).fillRoundedRect(x0, y0, Math.max(6, w * p), 14, 6);
    });
    this.load.on('loaderror', (f: Phaser.Loader.File) => {
      failed.push(f.key); this.bootFailed = true;
      const m = document.getElementById('boot-msg'); if (m) m.textContent = `Missing asset: ${failed.join(', ')}`;
      sub.setText(`Missing asset: ${failed.join(', ')}`).setColor('#e07a5f');
    });
    this.load.on('complete', () => { if (failed.length === 0) sub.setText('Ready'); });

    const L = this.load;
    L.json('artlayer', A + 'data/world_ph__art_layer_v2.json');
    L.json('townmap', A + 'data/town_test_map.json');
    L.json('town_overrides', A + 'world/town/baked/town_overrides.json');
    L.image('terrain', A + 'world/placeholder/world_ph__terrain_atlas.png');
    for (const n of [1, 2]) L.image('terrain_' + n, A + `world/placeholder/world_ph__terrain_atlas_${n}.png`);
    L.image('overlays', A + 'world/placeholder/world_ph__overlay_atlas.png');
    L.image('props', A + 'world/placeholder/world_ph__props_atlas.png');
    L.spritesheet('tamer', A + TAMER_SHEET, { frameWidth: 96, frameHeight: 144 });   // redrawn Tamer for everyone; ?tamer=v4 loads the old sheet
    for (const n of NPC) L.image('npc_' + n, A + `world/placeholder/world_ph__npc_${n}.png`);
    for (const k of ['cave_gate_closed', 'cave_gate_open', 'footbridge', 'eel_pool', 'glimmer_hollow']) L.image('lm_' + k, A + `world/placeholder/world_ph__${k}.png`);
    L.image('town_ground', A + 'world/town/baked/town_ground_region.webp');
    for (const t of TOWN) L.image('town_' + t, A + `world/town/town_tamer_center__${t}.png`);
    L.image('lamp', A + 'world/town/town_lamp__on.png');
    L.image('lamp_shadow', A + 'world/town/town_lamp__shadow.png');
    L.image('edge_west', A + 'world/town/town_ground__edge_scatter_west.png');
    L.image('edge_east', A + 'world/town/town_ground__edge_scatter_east.png');
    const decals: Record<string, number> = { leaf: 6, twig: 4, moss: 5, stone: 8, tuft: 8 };
    for (const [kind, n] of Object.entries(decals)) {
      for (let i = 0; i < n; i++) L.image(`decal_${kind}_${String(i).padStart(2, '0')}`, A + `world/town/decals/town_decal__${kind}_${String(i).padStart(2, '0')}.png`);
    }
    for (const v of VFX) L.image('vfx_' + v, A + `vfx/textures/vfx_${v}.png`);
  }

  async create(): Promise<void> {
    await loadUiFonts();   // ?ui=test only
    initAudio();   // ?audio=test only: music player (starts on the first tap)
    const q = new URLSearchParams(location.search);
    if (TEST_TOOLS && q.get('scene') === 'battle') {      // sample data: test tools only (dev server / e2e build), never reachable in production
      // Presentation demo route (SAMPLE data, no server): ?scene=battle&demo=1 plays the sample event script. Used for ART captures only.
      this.dropLoading(); this.scene.start('Battle', { view: structuredClone(DEMO_VIEW), demo: q.get('demo') === '1' ? { events: structuredClone(DEMO_EVENTS), delay: Number(q.get('delay') ?? 1200) } : null });
      return;
    }
    const note = this.add.text(this.scale.width / 2, this.scale.height / 2 + 70, '', { fontFamily: FONTS.display, fontSize: '16px', color: '#e07a5f' }).setOrigin(0.5);
    try { await services.init(); } catch { note.setText("Can't load the game data. Reload to try again."); return; }
    // Test build with sign-in skipped: if the game server is restarting, wait and retry instead of falling back to the sign-in form (which would look like sign-in was turned back on).
    if (SKIP_SIGN_IN && q.get('guest') !== '0') {
      for (let shown = false; ;) {
        const up = await fetch(`${location.origin}/api/auth/config`, { cache: 'no-store' }).then((r) => r.ok, () => false);
        if (up) break;
        if (!shown) { note.setColor('#e8dcb0').setText('Server restarting, retrying...'); shown = true; }
        await new Promise((r) => setTimeout(r, 3000));
      }
      note.setText('');
    }
    const ge = this.game.events;
    const step = async (): Promise<void> => {
      this.scene.stop('UI');
      const me = await services.api.me();
      if (!me.ok) { this.openUi('login'); return; }
      if (!me.data!.tamer) { this.openUi('creation'); return; }
      services.myLook = CREATOR_TEST ? fromServer((me.data!.tamer as { appearance?: Partial<ServerAppearance> }).appearance) : undefined;
      if (CREATOR_TEST && services.myLook) await preloadLayers(services.myLook.gender, 1).catch(() => undefined);   // a failed load draws the plain sheet
      const beasts = await services.api.beasts();
      if (beasts.ok && beasts.data!.beasts.length === 0) { this.openUi('starter'); return; }
      try { await services.connectRealtime(); } catch { note.setText("Can't reach the game server. Reload to try again."); return; }
      const kit = services.kit; services.kit = [];
      this.dropLoading(); this.scene.start('World');
      if (kit.length) this.time.delayedCall(800, () => { const w = this.scene.get('World'); if (w) toast(w, `Starter kit: ${kit.map(i => `${i.qty} ${nameOf(i.itemId)}`).join(', ')}.`, 6000, 'ok'); });
    };
    ge.on('ui-done', (what: string) => { if (what === 'logout') { void this.entry(q); return; } void step(); });
    if (await services.restore()) { void step(); return; }
    await this.entry(q, step);
  }
  private bootFailed = false;
  /** Takes the page's loading screen away (fade) once the game has something real to show: a sign-in / creation / starter screen or the world. A failed asset keeps it up with its message. */
  private dropLoading(): void { const b = document.getElementById('boot'); if (!b || this.bootFailed) return; b.classList.add('gone'); setTimeout(() => b.remove(), 500); }
  private openUi(screen: string): void { this.dropLoading(); this.scene.launch('UI', { screen }); }
  private async entry(q: URLSearchParams, then?: () => Promise<void>): Promise<void> {
    // ?guest=1 enters with a throwaway guest account through the NORMAL public endpoints (test and demo builds); otherwise the login screen.
    if (q.get('guest') === '1') { const r = await services.guestEntry('beast_ph_01'); if (r === 'ready') { await (then ?? (async () => this.openUi('login')))(); return; } }
    // SKIP_SIGN_IN (labelled test build only): the plain URL enters as a new throwaway guest; a returning browser never gets here (its saved session is restored first); ?guest=0 keeps the sign-in screen.
    if (SKIP_SIGN_IN && q.get('guest') !== '0' && then && await services.guestSignIn()) { await then(); return; }
    this.openUi('login');
  }
}
