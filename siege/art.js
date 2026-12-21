// Loads siege/art.bin: building and scenery models from Quaternius's
// "Ultimate Fantasy RTS" pack (CC0, quaternius.com), packed as flat shaded meshes.
import * as THREE from '../kingdom/lib/three.module.min.js';

export async function loadArt(url) {
  const buf = await (await fetch(url)).arrayBuffer();
  const hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), base = 4 + hl;
  const mats = new Map(), out = {};
  const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b].map(v => +v.toFixed(4)); }; // sRGB hex to linear
  const mat = c => { const k = c.join(); let m = mats.get(k); if (!m) { m = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, flatShading: true }); m.color.setRGB(c[0], c[1], c[2]); mats.set(k, m); } return m; };
  for (const e of head) {
    const geos = e.p.map(p => {
      const q = new Int16Array(buf, base + p.po, p.v * 3), pos = new Float32Array(p.v * 3);
      for (let i = 0; i < pos.length; i++) { const a = i % 3; pos[i] = e.lo[a] + (q[i] + 32768) / 65535 * (e.hi[a] - e.lo[a]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setIndex(new THREE.BufferAttribute(p.w === 4 ? new Uint32Array(buf.slice(base + p.io, base + p.io + p.i * 4)) : new Uint16Array(buf, base + p.io, p.i), 1));
      return [g, p.c];
    });
    out[e.n] = { lo: e.lo, hi: e.hi, make() { const g = new THREE.Group(); for (const [geo, c] of geos) g.add(new THREE.Mesh(geo, mat(c))); return g; }, recolor(map) { const g = new THREE.Group(); for (const [geo, c] of geos) { const h = map(c); g.add(new THREE.Mesh(geo, h ? mat(hex(h)) : mat(c))); } return g; } };
  }
  return out;
}
