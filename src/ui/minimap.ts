// Round minimap (ART HUD rev 2) drawn from the REAL region data: blocked rects, the three habitat zones, the cave gate, available NPCs and discovery points, the Tamer's arrow and an N marker.
// Nothing here is a rule or a copy of server state: it only reads the client's region copy and the controller's lists. No quest marker (the game has no quest coordinates to show).
import Phaser from 'phaser';
import type { RegionDef } from '../world/region';
import { FONTS } from './tokens';

const PX = 3, VIEW_TILES = 30, TEX = 168;   // base map: 3 px per tile; the window shows 30 tiles across; the view texture is 168 px (drawn at 2x of the ~84 px disc)
const COLORS: Record<string, string> = { town: '#b9a77c', hab_dense_forest: '#5f9a52', hab_river_lake: '#4d9db8', hab_cave: '#7a6c9a', blocked: '#1b2f34', gate: '#e8a317', npc: '#ffe08a', poi: '#ffffff' };
export interface MapDot { x: number; y: number; available: boolean }

export class Minimap {
  readonly root: Phaser.GameObjects.Container;
  private base: HTMLCanvasElement; private view: Phaser.Textures.CanvasTexture; private img: Phaser.GameObjects.Image; private ring: Phaser.GameObjects.Arc; private nTag: Phaser.GameObjects.Text;
  private last = ''; private lastAt = -1e9;
  constructor(private scene: Phaser.Scene, private region: RegionDef, private lists: () => { npcs: MapDot[]; pois: MapDot[]; gateOpen: boolean }) {
    const [w, h] = region.size; const cv = document.createElement('canvas'); cv.width = w * PX; cv.height = h * PX; this.base = cv; const ctx = cv.getContext('2d')!;
    ctx.fillStyle = COLORS['town']!; ctx.fillRect(0, 0, cv.width, cv.height);
    for (const z of region.habitat_zones) { ctx.fillStyle = COLORS[z.habitat] ?? COLORS['town']!; for (const [x, y, rw, rh] of z.rects) ctx.fillRect(x * PX, y * PX, rw * PX, rh * PX); }
    ctx.fillStyle = COLORS['blocked']!; for (const [x, y, rw, rh] of region.blocked) ctx.fillRect(x * PX, y * PX, rw * PX, rh * PX);
    if (scene.textures.exists('mm_view')) scene.textures.remove('mm_view');
    this.view = scene.textures.createCanvas('mm_view', TEX, TEX)!;
    this.img = scene.add.image(0, 0, 'mm_view');
    this.ring = scene.add.circle(0, 0, 40, 0x000000, 0).setStrokeStyle(4, 0xf2b441, 1);
    this.nTag = scene.add.text(0, 0, 'N', { fontFamily: FONTS.display, fontSize: '13px', fontStyle: 'bold', color: '#12363c', backgroundColor: '#f2b441', padding: { x: 4, y: 0 } }).setOrigin(0.5);
    this.root = scene.add.container(0, 0, [this.img, this.ring, this.nTag]);
  }
  /** Position and size on screen: centre (cx, cy), radius r px. */
  layout(cx: number, cy: number, r: number): void { this.root.setPosition(cx, cy); this.img.setDisplaySize(r * 2, r * 2); this.ring.setRadius(r); this.nTag.setPosition(0, -r + 2); }

  update(tx: number, ty: number, facing: string, now: number): void {
    const { npcs, pois, gateOpen } = this.lists(), key = `${tx},${ty},${facing},${gateOpen},${npcs.map((n) => +n.available).join('')}${pois.map((n) => +n.available).join('')}`;
    if (key === this.last && now - this.lastAt < 1000) return; this.last = key; this.lastAt = now;
    const ctx = this.view.getContext(), S = TEX, k = S / VIEW_TILES, [w, h] = this.region.size;
    ctx.save(); ctx.clearRect(0, 0, S, S); ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#10262b'; ctx.fillRect(0, 0, S, S); ctx.imageSmoothingEnabled = false;
    const x0 = tx + 0.5 - VIEW_TILES / 2, y0 = ty + 0.5 - VIEW_TILES / 2;   // window origin in tiles (may run past the map: that part stays dark)
    ctx.drawImage(this.base, x0 * PX, y0 * PX, VIEW_TILES * PX, VIEW_TILES * PX, 0, 0, S, S);
    const at = (x: number, y: number): [number, number] => [(x + 0.5 - x0) * k, (y + 0.5 - y0) * k];
    if (!gateOpen) { ctx.fillStyle = COLORS['gate']!; for (const g of this.region.gates) { const [gx, gy] = at(g.rect[0], g.rect[1]); ctx.fillRect(gx - k / 2, gy - k / 2, g.rect[2] * k, Math.max(3, g.rect[3] * k * 0.6)); } }
    const dot = (x: number, y: number, col: string, rad: number): void => { const [px, py] = at(x, y); ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#10262b'; ctx.stroke(); };
    for (const p of pois) if (p.available) dot(p.x, p.y, COLORS['poi']!, 6);
    for (const n of npcs) if (n.available) dot(n.x, n.y, COLORS['npc']!, 7);
    // the Tamer: a white arrow with a dark outline, pointing the way he faces
    const ang = facing === 'up' ? 0 : facing === 'right' ? Math.PI / 2 : facing === 'down' ? Math.PI : -Math.PI / 2, [cx, cy] = at(tx, ty);
    ctx.translate(cx, cy); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(9, 9); ctx.lineTo(0, 4); ctx.lineTo(-9, 9); ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#10262b'; ctx.stroke();
    ctx.restore(); this.view.refresh();
    void w; void h;
  }
  destroy(): void { this.root.destroy(); if (this.scene.textures.exists('mm_view')) this.scene.textures.remove('mm_view'); }
}
