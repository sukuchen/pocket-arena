// Pocket Kingdom 3D models: units and buildings built from simple solids, shared by the 3D view.
import * as THREE from './lib/three.module.min.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';
// ---------- materials and shapes ----------
const MC = new Map();
function mat(c, rough = 0.8, metal = 0, emis) {
  const k = c + '|' + rough + '|' + metal + '|' + (emis || ''); let m = MC.get(k); if (m) return m;
  m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
  if (emis) { m.emissive = new THREE.Color(emis); m.emissiveIntensity = 1.2; }
  MC.set(k, m); return m;
}
const STEEL = () => mat('#c2c9d3', 0.32, 0.85), GOLD = () => mat('#e2b04a', 0.3, 0.9), WOOD = () => mat('#8a5e34', 0.85), DWOOD = () => mat('#5e3e22', 0.9);
const STONE = () => mat('#cfc8b8', 0.95), DSTONE = () => mat('#9d968a', 0.95), SKIN = () => mat('#e2ad86', 0.7), LEATHER = () => mat('#6e4a2c', 0.75), BOOT = () => mat('#2c2018', 0.7);
function add(p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (s) o.scale.set(...s); p.add(o); return o;
}
const G = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  cyl: (rt, rb, h, n = 14, ...a) => new THREE.CylinderGeometry(rt, rb, h, n, ...a),
  cap: (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10),
  sph: (r, ws = 16, hs = 12, ...a) => new THREE.SphereGeometry(r, ws, hs, ...a),
  cone: (r, h, n = 12) => new THREE.ConeGeometry(r, h, n),
};
function limb(p, len, r, m, x, y, z, rx = 0, rz = 0) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, 0, rz); add(g, G.cap(r, len), m, 0, -len / 2, 0); p.add(g); return g; }

// a person built from simple solids, about 1.8 tall, facing +z
function person(o) {
  const g = new THREE.Group(), body = mat(o.body, o.bodyRough ?? 0.8, o.bodyMetal ?? 0), pants = mat(o.pants || '#4a3b2c');
  const legY = o.seated ? 1.05 : 0.95;
  if (o.seated) { limb(g, 0.42, 0.085, pants, 0.17, legY, 0, -1.25, 0.25); limb(g, 0.42, 0.085, pants, -0.17, legY, 0, -1.25, -0.25); }
  else if (!o.robe) {
    for (const s of [-1, 1]) { limb(g, 0.62, 0.085, pants, 0.1 * s, legY, 0, 0, 0); add(g, G.box(0.15, 0.14, 0.27), BOOT(), 0.1 * s, 0.07, 0.04); add(g, G.cyl(0.095, 0.1, 0.22), BOOT(), 0.1 * s, 0.22, 0); }
  }
  if (o.robe) add(g, G.cyl(0.21, 0.34, 1.05, 18), mat(o.robe, 0.85), 0, 0.53, 0);
  add(g, G.cyl(0.215, 0.17, 0.62, 16), body, 0, 1.12, 0);
  add(g, G.cyl(0.19, 0.19, 0.07, 16), LEATHER(), 0, 0.84, 0); add(g, G.box(0.07, 0.06, 0.02), GOLD(), 0, 0.84, 0.19);
  for (const s of [-1, 1]) add(g, G.sph(0.1), o.pauldron ? STEEL() : body, 0.25 * s, 1.38, 0);
  const sleeve = mat(o.sleeve || o.body, 0.8, o.bodyMetal ?? 0);
  const armR = limb(g, 0.48, 0.068, sleeve, -0.27, 1.38, 0, o.armR?.[0] ?? 0.1, o.armR?.[1] ?? -0.12);
  const armL = limb(g, 0.48, 0.068, sleeve, 0.27, 1.38, 0, o.armL?.[0] ?? 0.1, o.armL?.[1] ?? 0.12);
  add(armR, G.sph(0.065), SKIN(), 0, -0.6, 0); add(armL, G.sph(0.065), SKIN(), 0, -0.6, 0);
  add(g, G.cyl(0.065, 0.075, 0.12), SKIN(), 0, 1.48, 0);
  const head = new THREE.Group(); head.position.set(0, 1.62, 0); g.add(head);
  add(head, G.sph(0.14, 20, 16), SKIN(), 0, 0, 0, 0, 0, 0, [1, 1.1, 1]);
  add(head, G.sph(0.018, 8, 6), mat('#1a1210', 0.3), 0.05, 0.02, 0.125); add(head, G.sph(0.018, 8, 6), mat('#1a1210', 0.3), -0.05, 0.02, 0.125);
  add(head, G.cone(0.025, 0.06, 6), SKIN(), 0, -0.02, 0.145, 1.57, 0, 0);
  if (o.hair) add(head, G.sph(0.148, 16, 12, ), mat(o.hair, 0.9), 0, 0.035, -0.02, 0, 0, 0, [1, 0.9, 1]);
  if (o.beard) add(head, G.sph(0.11, 12, 10), mat(o.beard, 0.95), 0, -0.09, 0.06, 0, 0, 0, [1, 0.9, 0.8]);
  g.userData = { head, armR, armL };
  return g;
}
function kiteShield(col) {
  const s = new THREE.Shape(); s.moveTo(-0.2, 0.25); s.lineTo(0.2, 0.25); s.lineTo(0.2, 0.02); s.lineTo(0, -0.32); s.lineTo(-0.2, 0.02); s.closePath();
  const g = new THREE.Group();
  add(g, new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.015, bevelSegments: 2 }), mat(col, 0.55, 0.1));
  add(g, G.box(0.05, 0.42, 0.02), mat('#f2efe6', 0.6), 0, -0.02, 0.065); add(g, G.box(0.3, 0.05, 0.02), mat('#f2efe6', 0.6), 0, 0.1, 0.065);
  add(g, G.sph(0.04), STEEL(), 0, 0.06, 0.07);
  return g;
}
function sword(p, x, y, z, rx = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.x = rx; p.add(g);
  add(g, G.box(0.05, 0.75, 0.012), mat('#e6ebf1', 0.18, 1), 0, 0.42, 0); add(g, G.box(0.22, 0.035, 0.04), GOLD(), 0, 0.04, 0);
  add(g, G.cyl(0.02, 0.02, 0.14), LEATHER(), 0, -0.04, 0); add(g, G.sph(0.03), GOLD(), 0, -0.12, 0); return g;
}
function flagPole(p, col, x, y, z, h = 0.9, s = 1) {
  add(p, G.cyl(0.012 * s, 0.012 * s, h, 6), DWOOD(), x, y + h / 2, z);
  const f = add(p, G.box(0.28 * s, 0.17 * s, 0.01), mat(col, 0.7), x + 0.14 * s, y + h - 0.1 * s, z); f.userData.flag = true; return f;
}

const UNITS = {
  soldier(col) {
    const g = person({ body: '#8f98a6', bodyRough: 0.45, bodyMetal: 0.7, pauldron: true, armR: [-0.9, -0.15], beard: '#5a3d26' });
    add(g, G.box(0.3, 0.55, 0.03), mat(col, 0.75), 0, 1.04, 0.19); add(g, G.box(0.3, 0.55, 0.03), mat(col, 0.75), 0, 1.04, -0.19);
    add(g, G.box(0.06, 0.4, 0.01), mat('#f2efe6', 0.7), 0, 1.08, 0.21);
    add(g.userData.head, G.sph(0.16, 18, 10, 0, 6.3, 0, 1.6), STEEL(), 0, 0.02, 0); add(g.userData.head, G.box(0.03, 0.14, 0.03), STEEL(), 0, -0.02, 0.15);
    const sh = kiteShield(col); sh.position.set(0.36, 1.0, 0.12); sh.rotation.y = 0.5; g.add(sh);
    sword(g.userData.armR, 0, -0.6, 0.02, 1.55);
    return g;
  },
  archer(col) {
    const g = person({ body: '#6e4a2c', sleeve: '#3d6a40', pants: '#4b5a37', armL: [-1.45, 0.1], armR: [-1.35, -0.45] });
    add(g, G.box(0.06, 0.7, 0.03), mat(col, 0.7), 0, 1.12, 0.19, 0, 0, 0.55);
    add(g, G.box(0.46, 1.0, 0.03), mat('#2f5a35', 0.9), 0, 0.98, -0.22, 0.08);
    add(g.userData.head, G.sph(0.17, 16, 12, 0, 6.3, 0, 1.9), mat('#355f3a', 0.9), 0, 0.02, -0.02);
    const q = add(g, G.cyl(0.07, 0.06, 0.5), LEATHER(), -0.12, 1.2, -0.25, 0.3, 0, 0.35);
    for (let i = 0; i < 3; i++) add(q, G.cone(0.03, 0.08, 4), mat(i === 1 ? col : '#f2efe6', 0.8), -0.03 + i * 0.03, 0.3, 0);
    const bow = new THREE.Group(); bow.position.set(0, -0.62, 0.02); bow.rotation.set(1.45, 0, 0); g.userData.armL.add(bow);
    add(bow, new THREE.TorusGeometry(0.5, 0.018, 6, 28, 2.4), mat('#7a5230', 0.6), -0.4, 0, 0, 0, 0, -1.2);
    return g;
  },
  scout(col) {
    const g = person({ body: '#3f8f4f', pants: '#8a7350', hair: '#9a5a2a', armR: [-2.3, 0.1] });
    add(g, G.box(0.1, 0.6, 0.03), mat(col, 0.7), 0, 1.12, 0.19);
    add(g.userData.head, G.cone(0.17, 0.2, 14), mat(col, 0.75), 0, 0.15, 0, -0.25);
    add(g.userData.head, G.cyl(0.21, 0.21, 0.02, 18), mat(col, 0.75), 0, 0.07, 0.02, -0.15);
    add(g.userData.head, G.box(0.02, 0.26, 0.01), mat('#f4f1e8', 0.8), -0.12, 0.2, -0.08, 0.4, 0, 0.5);
    add(g.userData.armR, G.cyl(0.035, 0.05, 0.36, 10), mat('#c9962e', 0.3, 0.9), 0, -0.68, 0.04, 0, 0, 0);
    add(g, G.box(0.46, 0.9, 0.03), mat(col, 0.85), 0, 1.0, -0.22, 0.08);
    return g;
  },
  medic(col) {
    const g = person({ body: '#f1eee6', robe: '#ece8de', hair: '#6a4a2e', armR: [-0.2, -0.15] });
    add(g, G.box(0.06, 0.55, 0.02), mat(col, 0.7), -0.07, 1.1, 0.19); add(g, G.box(0.06, 0.55, 0.02), mat(col, 0.7), 0.07, 1.1, 0.19);
    add(g, G.box(0.06, 0.18, 0.02), mat('#d83434', 0.6), 0, 1.2, 0.21); add(g, G.box(0.18, 0.06, 0.02), mat('#d83434', 0.6), 0, 1.2, 0.21);
    add(g, G.cyl(0.345, 0.345, 0.06, 18), mat(col, 0.7), 0, 0.05, 0);
    add(g, G.box(0.16, 0.18, 0.09), LEATHER(), 0.28, 0.85, 0.02);
    add(g.userData.armR, G.cyl(0.022, 0.022, 1.6, 8), WOOD(), 0, -0.6, 0.05, 0.2);
    add(g.userData.armR, G.sph(0.07), mat('#8fd0ff', 0.2, 0, '#3aa0ff'), 0, 0.17, 0.2);
    return g;
  },
  king(col) {
    const g = person({ body: col, pants: '#3a2a4a', hair: '#8c8c8c', beard: '#bdb7ae', armR: [-0.6, -0.15] });
    add(g, G.box(0.06, 0.6, 0.02), GOLD(), 0, 1.1, 0.2);
    add(g, G.box(0.56, 1.4, 0.04), mat('#5e2479', 0.85), 0, 0.78, -0.22, 0.06);
    add(g, G.cyl(0.29, 0.29, 0.12, 20), mat('#f4f1ea', 0.95), 0, 1.42, 0);
    const cr = new THREE.Group(); cr.position.set(0, 0.17, 0); g.userData.head.add(cr);
    add(cr, G.cyl(0.13, 0.12, 0.09, 18, 1, true), GOLD());
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; add(cr, G.cone(0.03, 0.09, 6), GOLD(), Math.cos(a) * 0.12, 0.08, Math.sin(a) * 0.12); }
    add(cr, G.sph(0.03), mat('#e5484d', 0.2, 0.2), 0, 0, 0.13);
    const sc = add(g.userData.armR, G.cyl(0.025, 0.025, 0.8, 8), GOLD(), 0, -0.6, 0.1, 0.4);
    add(sc, G.sph(0.07), GOLD(), 0, 0.42, 0); add(sc, G.sph(0.035), mat('#e5484d', 0.2), 0, 0.5, 0);
    return g;
  },
  bandit() {
    const g = person({ body: '#4d4034', sleeve: '#3a3530', pants: '#2e2a26', armR: [-0.7, -0.2] });
    add(g, G.box(0.5, 1.05, 0.03), mat('#26262c', 0.95), 0, 0.95, -0.22, 0.08);
    add(g.userData.head, G.sph(0.17, 16, 12, 0, 6.3, 0, 1.9), mat('#1d1d22', 0.95), 0, 0.02, -0.02);
    add(g.userData.head, G.box(0.24, 0.1, 0.05), mat('#1d1d22', 0.95), 0, -0.06, 0.12);
    const d = add(g.userData.armR, new THREE.TorusGeometry(0.2, 0.018, 6, 12, 1.2), mat('#dfe5ec', 0.2, 1), 0.12, -0.75, 0.05, 0, 1.57, 0);
    return g;
  },
  knight(col) {
    const g = new THREE.Group(), hc = mat('#7a4c2a', 0.7), hd = mat('#3a2414', 0.8);
    add(g, G.cap(0.27, 0.75), hc, 0, 1.0, 0, 1.57);
    for (const [x, z] of [[0.16, 0.42], [-0.16, 0.42], [0.16, -0.42], [-0.16, -0.42]]) { add(g, G.cyl(0.055, 0.045, 0.8, 8), hc, x, 0.42, z); add(g, G.cyl(0.06, 0.07, 0.08, 8), hd, x, 0.04, z); }
    add(g, G.cap(0.13, 0.4), hc, 0, 1.35, 0.6, 0.65); add(g, G.box(0.18, 0.2, 0.42), hc, 0, 1.6, 0.82, 0.45);
    add(g, G.box(0.04, 0.32, 0.3), hd, 0, 1.45, 0.56, 0.65);
    for (const s of [-1, 1]) add(g, G.cone(0.03, 0.1, 6), hc, 0.06 * s, 1.76, 0.68);
    add(g, G.cap(0.05, 0.4), hd, 0, 0.95, -0.72, -0.5);
    add(g, G.box(0.6, 0.38, 1.0), mat(col, 0.8), 0, 0.98, 0); add(g, G.box(0.62, 0.05, 1.02), GOLD(), 0, 0.8, 0);
    add(g, G.box(0.03, 0.22, 0.06), mat('#f2efe6', 0.7), 0.31, 1.0, 0); add(g, G.box(0.03, 0.06, 0.2), mat('#f2efe6', 0.7), 0.31, 1.03, 0);
    const r = person({ body: '#a9b2be', bodyRough: 0.35, bodyMetal: 0.85, pants: '#a9b2be', pauldron: true, seated: true, armR: [-0.5, -0.1], armL: [-0.3, 0.2] });
    r.position.set(0, 0.25, -0.05); g.add(r);
    add(r, G.box(0.32, 0.5, 0.03), mat(col, 0.75), 0, 1.05, 0.19);
    add(r.userData.head, G.cyl(0.16, 0.16, 0.32, 16), STEEL(), 0, 0.03, 0); add(r.userData.head, G.box(0.2, 0.025, 0.02), mat('#111', 0.5), 0, 0.03, 0.16);
    add(r.userData.head, G.cone(0.08, 0.35, 8), mat(col, 0.8), 0, 0.3, -0.1, -0.7);
    const sh = kiteShield(col); sh.position.set(0.38, 1.05, 0.08); sh.rotation.y = 0.6; sh.scale.setScalar(0.85); r.add(sh);
    const l = add(r.userData.armR, G.cyl(0.03, 0.045, 2.2, 8), WOOD(), 0, -0.6, 0.4, 1.0);
    add(l, G.cone(0.05, 0.22, 8), STEEL(), 0, 1.2, 0); add(l, G.box(0.01, 0.12, 0.22), mat(col, 0.7), 0, 0.95, 0.12);
    return g;
  },
  spear(col) {
    const g = person({ body: '#7f6a4e', sleeve: '#8f98a6', pants: '#4a3b2c', armR: [-0.35, -0.12], beard: '#3d2a1a' });
    add(g, G.box(0.3, 0.55, 0.03), mat(col, 0.75), 0, 1.04, 0.19);
    add(g, G.box(0.42, 0.04, 0.035), mat('#f2efe6', 0.7), 0, 1.16, 0.2, 0, 0, 0.6);
    add(g.userData.head, G.cone(0.17, 0.22, 14), STEEL(), 0, 0.12, 0); add(g.userData.head, G.cyl(0.2, 0.2, 0.025, 16), STEEL(), 0, 0.04, 0);
    const sp = add(g.userData.armR, G.cyl(0.022, 0.026, 2.3, 8), WOOD(), 0, -0.6, 0.06, 0.05);
    add(sp, G.cone(0.055, 0.26, 6), STEEL(), 0, 1.25, 0); add(sp, G.box(0.1, 0.12, 0.01), mat(col, 0.7), 0, 1.0, 0.04);
    const sh = new THREE.Group(); sh.position.set(0.34, 1.0, 0.14); sh.rotation.set(0, 0.5, 0); g.add(sh);
    add(sh, G.cyl(0.24, 0.24, 0.04, 20), mat(col, 0.6, 0.1), 0, 0, 0, 1.57); add(sh, G.cyl(0.25, 0.25, 0.03, 20, 1, true), GOLD(), 0, 0, 0, 1.57); add(sh, G.sph(0.05), STEEL(), 0, 0, 0.03);
    return g;
  },
  crossbow(col) {
    const g = person({ body: '#5b4a36', bodyRough: 0.7, sleeve: '#6e7682', bodyMetal: 0.2, pants: '#3e3a33', pauldron: true, armL: [-1.35, 0.15], armR: [-1.3, -0.3] });
    add(g, G.box(0.28, 0.5, 0.03), mat(col, 0.75), 0, 1.06, 0.19);
    add(g.userData.head, G.sph(0.16, 18, 10, 0, 6.3, 0, 1.6), STEEL(), 0, 0.02, 0); add(g.userData.head, G.cyl(0.24, 0.24, 0.02, 18), STEEL(), 0, 0.03, 0);
    const cb = new THREE.Group(); cb.position.set(0, 1.28, 0.42); g.add(cb);
    add(cb, G.box(0.06, 0.06, 0.6), DWOOD(), 0, 0, 0); add(cb, new THREE.TorusGeometry(0.26, 0.016, 6, 20, 2.2), STEEL(), 0, 0, 0.22, 1.57, 0, 0.47);
    add(cb, G.box(0.02, 0.02, 0.5), mat('#e6e6e6', 0.6), 0, 0.04, 0.02); add(cb, G.cone(0.02, 0.06, 4), STEEL(), 0, 0.04, 0.3, 1.57);
    add(g, G.box(0.12, 0.3, 0.1), LEATHER(), 0.2, 0.85, -0.12);
    return g;
  },
  ballista(col) {
    const g = new THREE.Group();
    add(g, G.box(0.7, 0.1, 1.1), WOOD(), 0, 0.3, 0);
    for (const [x, z] of [[0.42, 0.38], [-0.42, 0.38], [0.42, -0.38], [-0.42, -0.38]]) { add(g, G.cyl(0.22, 0.22, 0.07, 16), DWOOD(), x, 0.22, z, 0, 0, 1.57); add(g, G.cyl(0.06, 0.06, 0.09, 8), STEEL(), x, 0.22, z, 0, 0, 1.57); }
    add(g, G.cyl(0.08, 0.1, 0.4, 10), DWOOD(), 0, 0.55, 0);
    const top = new THREE.Group(); top.position.set(0, 0.78, 0); top.rotation.x = -0.18; g.add(top);
    add(top, G.box(0.12, 0.1, 1.3), WOOD(), 0, 0, 0.05);
    for (const s of [-1, 1]) { add(top, G.box(0.62, 0.07, 0.07), DWOOD(), 0.33 * s, 0.02, 0.42, 0, -0.35 * s); add(top, G.cyl(0.05, 0.05, 0.16, 8), STEEL(), 0.08 * s, 0.02, 0.42); }
    add(top, G.box(0.01, 0.01, 0.9), mat('#e8e2d0', 0.8), 0.32, 0.05, 0.1, 0, 0.36); add(top, G.box(0.01, 0.01, 0.9), mat('#e8e2d0', 0.8), -0.32, 0.05, 0.1, 0, -0.36);
    add(top, G.cyl(0.018, 0.018, 1.3, 6), mat('#6b4a2a', 0.7), 0, 0.09, 0.15, 1.57); add(top, G.cone(0.045, 0.16, 6), STEEL(), 0, 0.09, 0.86, 1.57);
    flagPole(g, col, -0.3, 0.35, -0.45, 1.0);
    return g;
  },
  catapult(col) {
    const g = new THREE.Group();
    add(g, G.box(0.8, 0.12, 1.3), WOOD(), 0, 0.32, 0); add(g, G.box(0.08, 0.12, 1.3), DWOOD(), 0.36, 0.42, 0); add(g, G.box(0.08, 0.12, 1.3), DWOOD(), -0.36, 0.42, 0);
    for (const [x, z] of [[0.46, 0.45], [-0.46, 0.45], [0.46, -0.45], [-0.46, -0.45]]) { add(g, G.cyl(0.26, 0.26, 0.08, 16), DWOOD(), x, 0.26, z, 0, 0, 1.57); add(g, G.cyl(0.07, 0.07, 0.1, 8), STEEL(), x, 0.26, z, 0, 0, 1.57); }
    for (const s of [-1, 1]) add(g, G.box(0.08, 0.75, 0.08), WOOD(), 0.3 * s, 0.75, 0.1, -0.25);
    add(g, G.cyl(0.05, 0.05, 0.7, 8), STEEL(), 0, 1.05, 0.0, 0, 0, 1.57);
    const arm = new THREE.Group(); arm.position.set(0, 1.0, 0); arm.rotation.x = 0.9; g.add(arm);
    add(arm, G.box(0.1, 0.1, 1.4), WOOD(), 0, 0, -0.3); add(arm, G.cyl(0.17, 0.12, 0.12, 12), DWOOD(), 0, 0.06, -1.0); add(arm, G.sph(0.13, 12, 10), mat('#8d8a84', 0.95), 0, 0.17, -1.0);
    add(g, G.cyl(0.13, 0.13, 0.22, 12), mat('#d8c79c', 0.95), 0, 0.5, 0.45, 0, 0, 1.57);
    flagPole(g, col, -0.38, 0.4, 0.55, 1.1);
    return g;
  },
};

function bake(src) {
  src.updateMatrixWorld(true); const by = new Map();
  src.traverse(o => { if (!o.isMesh) return; let gg = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); gg.applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(gg.attributes)) if (!['position', 'normal', 'uv'].includes(k)) gg.deleteAttribute(k);
    const flag = !!o.userData.flag; const key = o.material.uuid + (flag ? 'f' : ''); if (!by.has(key)) by.set(key, { m: o.material, g: [], flag }); by.get(key).g.push(gg); });
  const out = new THREE.Group();
  for (const { m, g, flag } of by.values()) { const me = new THREE.Mesh(mergeGeometries(g, false), m); me.castShadow = true; me.receiveShadow = true; if (flag) me.userData.flag = true; out.add(me); }
  return out;
}

function house(p, x, z, w, h, d, wall, roofCol, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  add(g, G.box(w, h, d), mat(wall, 0.9), 0, h / 2, 0);
  const r = add(g, G.cone(Math.max(w, d) * 0.78, h * 0.75, 4), mat(roofCol, 0.75), 0, h + h * 0.375, 0, 0, Math.PI / 4); r.scale.set(w / Math.max(w, d) * 1.05, 1, d / Math.max(w, d) * 1.05);
  add(g, G.box(w * 0.22, h * 0.45, 0.02), DWOOD(), 0, h * 0.22, d / 2 + 0.005); return g;
}
const BUILD = {
  castle(c, lv = 1) { const g = new THREE.Group();
    if (lv >= 2) { // an outer curtain wall with corner towers
      const R = 0.62;
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; add(g, G.box(1.08, 0.24, 0.1), DSTONE(), Math.sin(a) * R, 0.12, Math.cos(a) * R, 0, a);
        for (let m = -2; m <= 2; m++) add(g, G.box(0.1, 0.07, 0.1), DSTONE(), Math.sin(a) * R + Math.cos(a) * m * 0.22, 0.27, Math.cos(a) * R - Math.sin(a) * m * 0.22, 0, a); }
      for (const [x, z] of [[R, R], [-R, R], [R, -R], [-R, -R]]) { add(g, G.cyl(0.11, 0.12, 0.46, 12), STONE(), x, 0.23, z); add(g, G.cone(0.15, 0.24, 12), mat(c, 0.7), x, 0.58, z); }
      add(g, G.box(0.24, 0.3, 0.14), STONE(), 0, 0.15, R + 0.02); add(g, G.box(0.13, 0.18, 0.02), DWOOD(), 0, 0.09, R + 0.1);
    }
    if (lv >= 3) { // a tall keep tower and banners
      add(g, G.cyl(0.14, 0.16, 0.9, 14), STONE(), 0.12, 1.05, -0.1); add(g, G.cyl(0.18, 0.18, 0.06, 14), DSTONE(), 0.12, 1.52, -0.1); add(g, G.cone(0.2, 0.42, 14), mat(c, 0.7), 0.12, 1.76, -0.1);
      for (const [x, z] of [[0.62, 0.62], [-0.62, -0.62]]) flagPole(g, c, x, 0.7, z, 0.5, 1);
      add(g, G.box(0.05, 0.4, 0.015), mat(c, 0.7), -0.2, 0.62, 0.262); add(g, G.box(0.05, 0.4, 0.015), mat(c, 0.7), 0.2, 0.62, 0.262);
    }
    add(g, G.box(0.92, 0.32, 0.92), DSTONE(), 0, 0.16, 0); add(g, G.box(0.5, 0.72, 0.5), STONE(), 0, 0.5, 0);
    add(g, G.cone(0.42, 0.38, 4), mat(c, 0.7), 0, 1.05, 0, 0, Math.PI / 4);
    for (const [x, z] of [[0.36, 0.36], [-0.36, 0.36], [0.36, -0.36], [-0.36, -0.36]]) { add(g, G.cyl(0.13, 0.14, 0.72, 12), STONE(), x, 0.36, z); add(g, G.cone(0.17, 0.3, 12), mat(c, 0.7), x, 0.87, z); }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; add(g, G.box(0.46, 0.08, 0.05), STONE(), Math.sin(a) * 0.36, 0.35, Math.cos(a) * 0.36, 0, a); }
    add(g, G.box(0.16, 0.22, 0.02), DWOOD(), 0, 0.27, 0.261);
    flagPole(g, c, 0, 1.15, 0, 0.55, 1.3);
    return g; },
  village(c) { const g = new THREE.Group(); house(g, -0.18, -0.12, 0.3, 0.26, 0.26, '#efe6d2', c, 0.2); house(g, 0.2, 0.18, 0.32, 0.28, 0.26, '#e8dcc2', c, -0.3); if (c !== '#c96f4a') flagPole(g, c, 0.32, 0, -0.25, 0.6); return g; },
  farm(c) { const g = new THREE.Group(); add(g, G.box(0.86, 0.03, 0.86), mat('#c9a946', 0.95), 0, 0.015, 0);
    for (let k = -3; k <= 3; k++) add(g, G.box(0.08, 0.07, 0.8), mat('#e0c35a', 0.9), k * 0.11, 0.05, 0);
    house(g, 0.28, -0.28, 0.22, 0.2, 0.2, '#efe6d2', c); return g; },
  mine() { const g = new THREE.Group(); add(g, new THREE.DodecahedronGeometry(0.36), mat('#7d7a76', 0.95), 0, 0.12, -0.1, 0, 0, 0, [1.2, 0.8, 1]);
    add(g, G.box(0.28, 0.26, 0.08), DWOOD(), 0, 0.13, 0.22); add(g, G.box(0.18, 0.18, 0.09), mat('#111', 1), 0, 0.11, 0.23);
    add(g, G.box(0.16, 0.08, 0.12), WOOD(), 0.26, 0.08, 0.3); add(g, G.sph(0.05), GOLD(), 0.26, 0.14, 0.3); return g; },
  market(c) { const g = new THREE.Group(); for (const [x, z] of [[-0.2, -0.15], [0.2, 0.15]]) { add(g, G.box(0.32, 0.16, 0.22), WOOD(), x, 0.08, z);
      for (let k = 0; k < 4; k++) add(g, G.box(0.08, 0.02, 0.28), mat(k % 2 ? '#f4f1e8' : c, 0.8), x - 0.12 + k * 0.08, 0.34, z, 0.25);
      for (const s of [-1, 1]) add(g, G.cyl(0.012, 0.012, 0.34, 6), DWOOD(), x + 0.15 * s, 0.17, z + 0.1); add(g, G.sph(0.04), mat('#e5484d', 0.5), x, 0.19, z); add(g, G.sph(0.04), mat('#f5a524', 0.5), x + 0.08, 0.19, z); } return g; },
  barracks(c) { const g = new THREE.Group(); house(g, 0, -0.05, 0.7, 0.3, 0.4, '#d9cdb3', c); flagPole(g, c, 0.38, 0, 0.3, 0.7); add(g, G.cyl(0.02, 0.02, 0.25, 6), WOOD(), -0.3, 0.12, 0.32); add(g, G.sph(0.05), mat('#d8c79c', 0.9), -0.3, 0.27, 0.32); return g; },
  stable(c) { const g = new THREE.Group(); house(g, 0, -0.1, 0.62, 0.3, 0.38, '#a6774a', c);
    for (let k = -2; k <= 2; k++) add(g, G.box(0.03, 0.14, 0.03), WOOD(), k * 0.18, 0.07, 0.35); add(g, G.box(0.76, 0.025, 0.025), WOOD(), 0, 0.11, 0.35); return g; },
  workshop(c) { const g = new THREE.Group(); house(g, 0, 0, 0.55, 0.32, 0.45, '#b39a7a', c); add(g, G.box(0.1, 0.4, 0.1), DSTONE(), 0.18, 0.45, -0.12);
    const smoke = add(g, G.sph(0.08, 10, 8), new THREE.MeshStandardMaterial({ color: 0xdddddd, transparent: true, opacity: 0.5, roughness: 1 }), 0.18, 0.75, -0.12); smoke.userData.smoke = true; return g; },
  forge(c) { const g = new THREE.Group(); house(g, -0.08, -0.08, 0.5, 0.28, 0.42, '#a59c90', c);
    add(g, G.box(0.14, 0.55, 0.14), DSTONE(), 0.24, 0.27, -0.2); add(g, G.sph(0.06, 8, 6), mat('#ff8a3a', 0.5, 0, '#ff5a00'), 0.24, 0.57, -0.2);
    add(g, G.box(0.16, 0.08, 0.1), mat('#3d3f45', 0.35, 0.9), 0.2, 0.16, 0.26); add(g, G.box(0.08, 0.12, 0.06), mat('#3d3f45', 0.35, 0.9), 0.2, 0.06, 0.26);
    add(g, G.cyl(0.07, 0.07, 0.12, 10), WOOD(), -0.28, 0.06, 0.28); add(g, G.box(0.02, 0.3, 0.02), STEEL(), -0.3, 0.2, 0.28, 0, 0, 0.2); flagPole(g, c, 0.36, 0, 0.3, 0.6); return g; },
  wall() { const g = new THREE.Group(); add(g, G.box(0.94, 0.36, 0.26), STONE(), 0, 0.18, 0); for (let k = -2; k <= 2; k++) add(g, G.box(0.12, 0.08, 0.26), STONE(), k * 0.2, 0.4, 0); return g; },
  tower(c) { const g = new THREE.Group(); add(g, G.cyl(0.17, 0.21, 0.95, 14), STONE(), 0, 0.47, 0); add(g, G.cyl(0.22, 0.22, 0.08, 14), DSTONE(), 0, 0.96, 0); add(g, G.cone(0.25, 0.36, 14), mat(c, 0.7), 0, 1.18, 0);
    return g; },
  outpost(c) { const g = new THREE.Group(); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; add(g, G.cyl(0.03, 0.03, 0.3, 6), WOOD(), Math.cos(a) * 0.32, 0.15, Math.sin(a) * 0.32); } add(g, G.box(0.2, 0.2, 0.2), WOOD(), 0, 0.1, 0); flagPole(g, c, 0, 0.2, 0, 0.75, 1.2); return g; },
  ruins() { const g = new THREE.Group(); add(g, G.box(0.8, 0.06, 0.8), DSTONE(), 0, 0.03, 0); for (const [x, z, h] of [[-0.28, -0.25, 0.5], [0.25, -0.28, 0.3], [0.28, 0.25, 0.42]]) add(g, G.cyl(0.07, 0.08, h, 10), STONE(), x, h / 2, z); add(g, G.box(0.5, 0.07, 0.12), STONE(), 0, 0.53, -0.27, 0, 0, 0.35); return g; },
};

export { THREE, mat, G, add, UNITS, BUILD, bake, kiteShield, STEEL, GOLD, WOOD, DWOOD, STONE, DSTONE };
