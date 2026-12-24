"""Splits the terrain atlas into pages of at most ROWS tile rows (default 28 rows = 1904 px, under 2048). Pure crop: deterministic, no resampling, no randomness.
Page 0 keeps the file name (water frames t0..t31 stay in it); pages 1.. are world_ph__terrain_atlas_<n>.png. Tile index i is still row*8+col over the WHOLE atlas, so no map data changes:
page n holds tiles [n*ROWS*8, (n+1)*ROWS*8) and is added to the tilemap with firstgid n*ROWS*8.
Run from the repo root on the full atlas (output of docs/art/world_cave/build_cave.py)."""
import hashlib, sys
from PIL import Image
ROWS = int(sys.argv[1]) if len(sys.argv) > 1 else 28
P = 'public/assets/world/placeholder/'
full = Image.open(P + 'world_ph__terrain_atlas.png').convert('RGBA'); PITCH = 68
rows = full.height // PITCH; assert full.height % PITCH == 0 and full.width == 8 * PITCH
for n in range((rows + ROWS - 1) // ROWS):
    r0, r1 = n * ROWS, min(rows, (n + 1) * ROWS)
    page = full.crop((0, r0 * PITCH, full.width, r1 * PITCH))
    name = 'world_ph__terrain_atlas.png' if n == 0 else f'world_ph__terrain_atlas_{n}.png'
    page.save(P + name, optimize=False)
    print(name, page.size, 'tiles', r0 * 8, '-', r1 * 8 - 1, hashlib.sha256(open(P + name, 'rb').read()).hexdigest()[:16])
