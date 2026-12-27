// Reference compositor for the Tamer layer package (ART). Same formula as tamer_layers_compose.py:compose_eng.
//   out.rgb = clamp(rest.rgb + sum(layer.grey / 255 * layer.gain * tint.rgb)), out.a = rest.a      (layers are additive, order-independent)
// Usage (browser, same-origin or CORS-enabled images):
//   const man = await (await fetch(base + "male_manifest.json")).json();
//   const canvas = await composeTamer(base, man, { skin: "#C4825A", hair: "#2C2628", top: "#A83E36" });   // missing slots use default_tint
//   // canvas is one sheet for this appearance: cache it (e.g. as a Phaser texture) per appearance; do not recompose per frame.
function hex(c) { c = c.replace("#", ""); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); }
async function load(url) { const im = new Image(); im.src = url; await im.decode(); return im; }
function pixels(im) { const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height); }
export async function composeTamer(base, man, tints = {}) {
  const rest = pixels(await load(base + man.rest.file)); const out = new ImageData(new Uint8ClampedArray(rest.data), rest.width, rest.height); const o = out.data;
  for (const L of man.layers) {
    const g = pixels(await load(base + L.file)).data; const t = hex(tints[L.slot] || L.default_tint); const k = L.gain / 255;
    for (let i = 0; i < o.length; i += 4) { const v = g[i] * k; o[i] += v * t[0]; o[i + 1] += v * t[1]; o[i + 2] += v * t[2]; }   // Uint8ClampedArray clamps and rounds
  }
  const c = document.createElement("canvas"); c.width = rest.width; c.height = rest.height; c.getContext("2d").putImageData(out, 0, 0); return c;
}
