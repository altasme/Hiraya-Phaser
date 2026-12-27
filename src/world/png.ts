// Minimal PNG reader for the Tamer layer sheets (8-bit RGBA, no interlace), keeping the straight (un-premultiplied) RGB that a canvas would damage on partly transparent edge pixels.
export interface Rgba { width: number; height: number; data: Uint8Array }
async function inflate(bytes: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream('deflate'), w = ds.writable.getWriter(); void w.write(bytes as unknown as BufferSource).then(() => w.close());
  return new Uint8Array(await new Response(ds.readable).arrayBuffer());
}
export async function decodePng(buf: Uint8Array): Promise<Rgba> {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), width = dv.getUint32(16), height = dv.getUint32(20);
  if (buf[24] !== 8 || buf[25] !== 6 || buf[28] !== 0) throw new Error('unsupported png (need 8-bit RGBA, not interlaced)');
  const parts: Uint8Array[] = []; let total = 0;
  for (let o = 8; o < buf.length;) { const len = dv.getUint32(o), type = String.fromCharCode(buf[o + 4]!, buf[o + 5]!, buf[o + 6]!, buf[o + 7]!); if (type === 'IDAT') { parts.push(buf.subarray(o + 8, o + 8 + len)); total += len; } o += 12 + len; }
  const z = new Uint8Array(total); let at = 0; for (const p of parts) { z.set(p, at); at += p.length; }
  const raw = await inflate(z), bpp = 4, stride = width * bpp, out = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)]!, src = y * (stride + 1) + 1, dst = y * stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? out[dst + i - bpp]! : 0, b = y ? out[dst - stride + i]! : 0, c = i >= bpp && y ? out[dst - stride + i - bpp]! : 0; let v = raw[src + i]!;
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1; else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[dst + i] = v & 255;
    }
  }
  return { width, height, data: out };
}
