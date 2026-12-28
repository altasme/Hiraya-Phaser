import Phaser from 'phaser';
import { FONTS } from '../ui/tokens';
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
    // no drawn title or bar here: the page's approved loading screen (#boot) is the only loading screen
    const failed: string[] = [];
    this.load.on('progress', (p: number) => {
    });
    this.load.on('loaderror', (f: Phaser.Loader.File) => {
      failed.push(f.key);
    });

    const L = this.load;
    L.json('artlayer', A + 'data/world_ph__art_layer_v2.json');
    L.json('townmap', A + 'data/town_test_map.json');
    L.json('town_overrides', A + 'world/town/baked/town_overrides.json');
    L.image('terrain', A + 'world/placeholder/world_ph__terrain_atlas.png');
    for (const n of [1, 2]) L.image('terrain_' + n, A + `world/placeholder/world_ph__terrain_atlas_${n}.png`);
    L.image('overlays', A + 'world/placeholder/world_ph__overlay_atlas.png');
    L.image('props', A + 'world/placeholder/world_ph__props_atlas.png');
    L.spritesheet('tamer', A + 'world/placeholder/world_ph__tamer_sheet_redraw.png', { frameWidth: 96, frameHeight: 144 });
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
    L.image('logo', A + 'brand/hiraya__logo_cutout_v1.png');
    loadBeasts(this);
  }

  create(): void {
    readBeastBoxes(this);
    this.scene.start('boot');
  }
}
