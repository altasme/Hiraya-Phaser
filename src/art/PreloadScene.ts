import Phaser from 'phaser';
import { loadBeasts, readBeastBoxes } from './beasts';

const A = 'assets/';
const NPC = ['scout', 'angler', 'prospector', 'warden'];
const TOWN = ['flank', 'sidefringe', 'shadow', 'glow', 'base_graded', 'fringe', 'over', 'sign'];
const VFX = ['speck', 'leaf', 'spark', 'glow', 'dust', 'burst', 'slash', 'ring', 'streak', 'shield', 'ringground'];

/** Loading screen + asset load for the world. Shows real progress; no placeholder art is substituted for missing files (a failed file is reported on screen). */
export class PreloadScene extends Phaser.Scene {
  constructor() { super('preload'); }

  preload(): void {
    const { width, height } = this.scale;
    const cx = width / 2, cy = height / 2;
    this.add.rectangle(cx, cy, width * 2, height * 2, 0x0b1410);
    const title = this.add.text(cx, cy - 70, 'HIRAYA WILDLANDS', { fontFamily: 'Georgia, serif', fontSize: '44px', color: '#e8dcb0', fontStyle: 'bold' }).setOrigin(0.5);
    title.setShadow(0, 3, '#000', 8, true, true);
    const sub = this.add.text(cx, cy - 22, 'Entering the wildlands…', { fontFamily: 'Georgia, serif', fontSize: '18px', color: '#9fb58f' }).setOrigin(0.5);
    const bar = this.add.graphics();
    const frame = this.add.graphics();
    const w = Math.min(420, width * 0.7), x0 = cx - w / 2, y0 = cy + 20;
    frame.lineStyle(2, 0x5f7f55, 1).strokeRoundedRect(x0 - 3, y0 - 3, w + 6, 20, 8);
    const failed: string[] = [];
    this.load.on('progress', (p: number) => {
      bar.clear().fillStyle(0xc9a94a, 1).fillRoundedRect(x0, y0, Math.max(6, w * p), 14, 6);
    });
    this.load.on('loaderror', (f: Phaser.Loader.File) => {
      failed.push(f.key);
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
    L.spritesheet('tamer', A + 'world/placeholder/world_ph__tamer_sheet_v4.png', { frameWidth: 96, frameHeight: 144 });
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
    L.image('bg_forest', A + 'environments/battle_bg__hab_forest_v0.png');
    L.image('bg_cave', A + 'environments/battle_bg__hab_cave_v0.png'); L.image('bg_river', A + 'environments/battle_bg__hab_river_lake_v0.png');
    L.image('logo', A + 'brand/hiraya__logo_cutout_v1.png');
    loadBeasts(this);
  }

  create(): void {
    readBeastBoxes(this);
    this.scene.start('boot');
  }
}
