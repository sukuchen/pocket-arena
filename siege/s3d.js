// Pocket Siege 3D art: units, buildings, trees and rocks built from simple solids, lit,
// and rendered into flat pictures from the game's own viewing angle. The game draws them
// like any other sprite, so play and speed are unchanged.
import * as THREE from '../kingdom/lib/three.module.min.js';
import { loadArt } from './art.js';

export function create() {
  const P = 21; // logical game units per metre
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const EL = 40 * Math.PI / 180; cam.position.set(0, Math.sin(EL) * 60, Math.cos(EL) * 60); cam.lookAt(0, 0, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xe4f0ff, 0x6a6040, 1.05));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.7); sun.position.set(-14, 26, 12); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02; scene.add(sun);
  const rim = new THREE.DirectionalLight(0xc8dcff, 0.9); rim.position.set(12, 8, -14); scene.add(rim);
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.32 }));
  catcher.rotation.x = -Math.PI / 2; catcher.receiveShadow = true; scene.add(catcher);

  // ---------- helpers ----------
  const MC = new Map();
  const mat = (c, r = 0.75, m = 0) => { const k = c + r + m; let x = MC.get(k); if (!x) { x = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }); MC.set(k, x); } return x; };
  const add = (p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (s) o.scale.set(...s); p.add(o); return o; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 14, ...r) => new THREE.CylinderGeometry(a, b, h, n, ...r);
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 5, 12), sph = (r, w = 16, h = 12, ...a) => new THREE.SphereGeometry(r, w, h, ...a), cone = (r, h, n = 12) => new THREE.ConeGeometry(r, h, n);
  const STEEL = () => mat('#c3cad4', 0.3, 0.85), GOLD = () => mat('#e9b640', 0.3, 0.9), WOOD = () => mat('#8a5c33', 0.85), DWOOD = () => mat('#5c3b20', 0.9), SKIN = () => mat('#eab48c', 0.7);
  const STONE = () => mat('#d3cbbb', 0.92), DSTONE = () => mat('#a59d8f', 0.95), ROOF = () => mat('#3a6fd6', 0.6), ROOFD = () => mat('#2852a8', 0.6);
  function limb(p, len, r, m, x, y, z, rx = 0, rz = 0) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, 0, rz); add(g, cap(r, len), m, 0, -len / 2, 0); p.add(g); return g; }

  function shoot(obj, bx, s, withShadow = true) {
    const [x0, x1, y0, y1] = bx, w = Math.max(2, Math.round((x1 - x0) * s)), h = Math.max(2, Math.round((y1 - y0) * s));
    renderer.setSize(w, h, false);
    Object.assign(cam, { left: x0 / P, right: x1 / P, top: -y0 / P, bottom: -y1 / P }); cam.updateProjectionMatrix();
    const span = Math.max(x1 - x0, y1 - y0) / P; Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 120 }); sun.shadow.camera.updateProjectionMatrix();
    catcher.visible = withShadow;
    obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(obj); renderer.render(scene, cam); scene.remove(obj);
    obj.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    if (withShadow) { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(-x0 * s, -y0 * s, (x1 - x0) * s * 0.22, (x1 - x0) * s * 0.09, 0, 0, 6.283); g.fill(); }
    g.drawImage(renderer.domElement, 0, 0);
    return c;
  }

  // ---------- soldiers: a chunky figure about 1.5 m tall, facing +z ----------
  function figure(o, frame) {
    const g = new THREE.Group(), body = mat(o.body, o.metal ? 0.4 : 0.7, o.metal || 0), dark = mat(o.dark, 0.75), stride = frame ? 0.5 : 0;
    for (const s of [-1, 1]) { const leg = limb(g, 0.28, 0.1, dark, 0.13 * s, 0.42, 0, stride * s, 0); add(leg, box(0.17, 0.13, 0.26), mat('#3a2a1e', 0.8), 0, -0.4, 0.04); }
    add(g, cap(0.27, 0.3), body, 0, 0.78, 0, 0, 0, 0, [1, 1, 0.86]);
    add(g, new THREE.TorusGeometry(0.25, 0.045, 8, 20), mat('#4a3020', 0.8), 0, 0.6, 0, Math.PI / 2);
    for (const s of [-1, 1]) add(g, sph(0.13), o.pad ? mat(o.pad, 0.45, 0.6) : body, 0.28 * s, 1.0, 0);
    const armR = limb(g, 0.34, 0.08, o.bareArms ? SKIN() : body, -0.33, 1.0, 0, o.armR ?? -0.2 - stride * 0.4, -0.15);
    const armL = limb(g, 0.34, 0.08, o.bareArms ? SKIN() : body, 0.33, 1.0, 0, o.armL ?? 0.15 + stride * 0.4, 0.15);
    add(armR, sph(0.075), SKIN(), 0, -0.44, 0); add(armL, sph(0.075), SKIN(), 0, -0.44, 0);
    const head = new THREE.Group(); head.position.set(0, 1.3, 0.02); g.add(head);
    add(head, sph(0.21, 18, 14), SKIN());
    for (const s of [-1, 1]) add(head, sph(0.028, 8, 6), mat('#1a1210', 0.3), 0.075 * s, 0.02, 0.19);
    if (o.helm) { add(head, sph(0.235, 18, 10, 0, 6.283, 0, 1.6), mat(o.helm, 0.4, o.helmMetal ?? 0.5), 0, 0.03, 0); add(head, new THREE.TorusGeometry(0.235, 0.03, 6, 22), mat(o.helm, 0.4, o.helmMetal ?? 0.5), 0, 0.02, 0, Math.PI / 2); }
    if (o.crest) add(head, box(0.05, 0.14, 0.34), mat(o.crest, 0.7), 0, 0.27, -0.02);
    if (o.band) add(head, new THREE.TorusGeometry(0.21, 0.04, 6, 20), mat(o.band, 0.7), 0, 0.07, 0, Math.PI / 2 - 0.1);
    if (o.horns) for (const s of [-1, 1]) add(head, cone(0.06, 0.3, 8), mat('#efe6d2', 0.6), 0.25 * s, 0.18, 0, 0, 0, -0.9 * s);
    if (o.plume) add(head, cone(0.08, 0.36, 8), mat(o.plume, 0.7), 0, 0.36, -0.08, -0.5);
    if (o.cape) add(g, box(0.5, 0.72, 0.04), mat(o.cape, 0.85), 0, 0.82, -0.25, 0.12);
    return { g, armR, armL, head };
  }
  const UNITS = {
    grunt(f) { const u = figure({ body: '#d8332a', dark: '#6a1a14', helm: '#b02219', helmMetal: 0.2, crest: '#f4d03f', armR: -1.0 }, f);
      const sp = add(u.armR, cyl(0.02, 0.02, 1.3, 6), WOOD(), 0, -0.42, 0.1, 1.45); add(sp, cone(0.045, 0.16, 6), STEEL(), 0, 0.72, 0); return u.g; },
    runner(f) { const u = figure({ body: '#f06a35', dark: '#6a2a14', band: '#b02219', armR: -1.2 }, f);
      add(u.armR, box(0.03, 0.26, 0.012), STEEL(), 0, -0.55, 0.08, 1.4); return u.g; },
    shield(f) { const u = figure({ body: '#a61b1b', dark: '#3d0b0b', helm: '#7d1212', helmMetal: 0.4, pad: '#7d1212' }, f);
      const sh = new THREE.Group(); sh.position.set(0.12, 0.85, 0.36); u.g.add(sh);
      add(sh, cyl(0.36, 0.36, 0.05, 24), mat('#d9b44a', 0.35, 0.8), 0, 0, 0, Math.PI / 2); add(sh, cyl(0.3, 0.3, 0.06, 24), mat('#8e1515', 0.6), 0, 0, 0.01, Math.PI / 2); add(sh, sph(0.07), GOLD(), 0, 0, 0.05);
      return u.g; },
    brute(f) { const u = figure({ body: '#c62828', dark: '#3d0b0b', helm: '#3a2a2a', helmMetal: 0.5, horns: 1, bareArms: 1, pad: '#3a2a2a', armR: -1.5 }, f);
      add(u.g, sph(0.3, 16, 12), mat('#c62828', 0.7), 0, 0.7, 0.12, 0, 0, 0, [1, 0.9, 0.8]);
      const cl = add(u.armR, cyl(0.06, 0.1, 0.8, 8), mat('#6b4a2b', 0.85), 0, -0.5, 0.25, 1.2); add(cl, sph(0.14, 10, 8), mat('#5a3b20', 0.9), 0, 0.4, 0);
      for (let i = 0; i < 4; i++) add(cl, cone(0.03, 0.08, 5), STEEL(), Math.cos(i * 1.6) * 0.13, 0.42, Math.sin(i * 1.6) * 0.13, 0, 0, Math.cos(i * 1.6) * -1.4);
      return u.g; },
    ally(f) { const u = figure({ body: '#efe9db', dark: '#6b5a44', helm: '#c3cad4', pad: '#c3cad4', armR: -0.9 }, f);
      add(u.g, box(0.08, 0.5, 0.02), mat('#3a6fd6', 0.7), 0, 0.82, 0.24, 0, 0, 0.5);
      const sw = new THREE.Group(); sw.position.set(0, -0.44, 0.05); sw.rotation.x = 1.4; u.armR.add(sw);
      add(sw, box(0.05, 0.5, 0.015), mat('#eef2f7', 0.15, 1), 0, 0.3, 0); add(sw, box(0.18, 0.03, 0.04), GOLD(), 0, 0.05, 0);
      return u.g; },
    hero(f) { const u = figure({ body: '#2f6fd8', metal: 0.45, dark: '#1d2a50', helm: '#f2c230', helmMetal: 0.9, pad: '#f2c230', plume: '#e5484d', cape: '#2456b8', armR: -1.1 }, f);
      add(u.g, box(0.1, 0.5, 0.02), mat('#f2c230', 0.3, 0.9), 0, 0.82, 0.235);
      const sw = new THREE.Group(); sw.position.set(0, -0.44, 0.05); sw.rotation.x = 1.3; u.armR.add(sw);
      add(sw, box(0.08, 0.85, 0.02), mat('#f4f7fb', 0.12, 1), 0, 0.5, 0); add(sw, box(0.3, 0.05, 0.06), GOLD(), 0, 0.07, 0); add(sw, sph(0.05), GOLD(), 0, -0.08, 0);
      return u.g; },
    bow(f) { const u = figure({ body: '#e3ecd6', dark: '#4a5a34', band: '#4f8a3c', armR: -1.2, armL: -1.0 }, f);
      add(u.g, cone(0.26, 0.34, 10), mat('#4f8a3c', 0.8), 0, 1.5, -0.02);
      const bw = new THREE.Group(); bw.position.set(0, -0.44, 0.08); u.armL.add(bw);
      add(bw, new THREE.TorusGeometry(0.38, 0.025, 6, 16, Math.PI), WOOD(), 0, 0, 0.05, 0, Math.PI / 2, Math.PI / 2);
      add(u.g, cyl(0.07, 0.07, 0.45, 8), mat('#7a4a22', 0.8), -0.12, 0.95, -0.27, 0.3); return u.g; },
    mage(f) { const u = figure({ body: '#8a5ad6', dark: '#3a2466', armR: -0.6 }, f);
      add(u.g, cone(0.36, 0.7, 14), mat('#7448c4', 0.75), 0, 0.42, 0);
      add(u.g, cone(0.27, 0.55, 12), mat('#5b34a8', 0.75), 0, 1.68, 0, -0.15); add(u.g, cyl(0.33, 0.33, 0.04, 16), mat('#5b34a8', 0.75), 0, 1.44, 0);
      const st = add(u.armR, cyl(0.025, 0.025, 1.4, 6), WOOD(), 0, -0.3, 0.1, 1.3); add(st, sph(0.11), mat('#8fe8ff', 0.15, 0.2), 0, 0.75, 0); return u.g; },
    knight(f) { const u = figure({ body: '#cfd7e2', metal: 0.7, dark: '#4a5260', helm: '#b8c2cf', helmMetal: 0.8, pad: '#b8c2cf', plume: '#3274dc', armR: -0.9 }, f);
      const sh = new THREE.Group(); sh.position.set(0.36, 0.85, 0.2); u.g.add(sh);
      add(sh, box(0.08, 0.6, 0.45), mat('#2456b8', 0.6), 0, 0, 0); add(sh, box(0.09, 0.4, 0.08), GOLD(), 0.01, 0, 0);
      const sw = new THREE.Group(); sw.position.set(0, -0.44, 0.05); sw.rotation.x = 1.4; u.armR.add(sw);
      add(sw, box(0.06, 0.65, 0.015), mat('#eef2f7', 0.15, 1), 0, 0.38, 0); add(sw, box(0.2, 0.04, 0.05), GOLD(), 0, 0.05, 0); return u.g; },
    shaman(f) { const u = figure({ body: '#7b3fa0', dark: '#2a1238', armR: -0.7 }, f);
      add(u.g, cone(0.34, 0.65, 12), mat('#6a3390', 0.8), 0, 0.42, 0);
      for (let i = 0; i < 5; i++) add(u.g, cone(0.05, 0.3, 5), mat('#efe6d2', 0.6), Math.cos(i * 1.25) * 0.16, 1.62, Math.sin(i * 1.25) * 0.16 - 0.04, Math.sin(i * 1.25) * 0.5, 0, -Math.cos(i * 1.25) * 0.5);
      const st = add(u.armR, cyl(0.025, 0.03, 1.3, 6), WOOD(), 0, -0.3, 0.1, 1.3); add(st, sph(0.1), mat('#7dff8a', 0.2, 0.2), 0, 0.7, 0); return u.g; },
    rarcher(f) { const u = figure({ body: '#c2452e', dark: '#5a1a14', band: '#8a2a1a', armR: -1.2, armL: -1.0 }, f);
      add(u.g, cone(0.26, 0.34, 10), mat('#8a2a1a', 0.8), 0, 1.5, -0.02);
      const bw = new THREE.Group(); bw.position.set(0, -0.44, 0.08); u.armL.add(bw);
      add(bw, new THREE.TorusGeometry(0.36, 0.025, 6, 16, Math.PI), DWOOD(), 0, 0, 0.05, 0, Math.PI / 2, Math.PI / 2); return u.g; },
    boss(f) { const u = figure({ body: '#7a1010', dark: '#2d0606', helm: '#1e1a1a', helmMetal: 0.6, horns: 1, bareArms: 1, pad: '#1e1a1a', cape: '#3a0a0a', armR: -1.5 }, f);
      add(u.g, sph(0.32, 16, 12), mat('#7a1010', 0.7), 0, 0.72, 0.12, 0, 0, 0, [1, 0.9, 0.8]);
      for (let i = 0; i < 5; i++) add(u.head, cone(0.04, 0.14, 5), GOLD(), Math.cos(i * 1.25) * 0.17, 0.27, Math.sin(i * 1.25) * 0.17);
      const ax = add(u.armR, cyl(0.04, 0.04, 1.0, 8), DWOOD(), 0, -0.5, 0.3, 1.2); add(ax, box(0.06, 0.32, 0.4), STEEL(), 0, 0.42, 0.14);
      return u.g; },
  };
  // kind, frame, sprite box and scale (k is the game's size factor for that kind)
  function unit(kind, frame, k, s) {
    const g = UNITS[kind](frame); g.scale.setScalar(k); g.rotation.y = Math.PI / 2 - 0.55;
    return shoot(g, [-20 * k, 20 * k, -37 * k, 7 * k], s);
  }

  // ---------- buildings ----------
  function flag(p, col, x, y, z, h = 1.2) { add(p, cyl(0.03, 0.03, h, 6), DWOOD(), x, y + h / 2, z); add(p, box(0.55, 0.32, 0.02), mat(col, 0.7), x + 0.28, y + h - 0.2, z); }
  function castle(lv) {
    const g = new THREE.Group(), wh = 1.1 + lv * 0.22, half = 1.75;
    add(g, box(4.4, 0.35, 3.8), DSTONE(), 0, 0.17, 0);
    for (const [x, z, w, d] of [[0, half, 3.5, 0.4], [0, -half, 3.5, 0.4], [half, 0, 0.4, 3.5], [-half, 0, 0.4, 3.5]]) {
      add(g, box(w, wh, d), STONE(), x, 0.35 + wh / 2, z);
      const n = 6; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5; add(g, box(w > d ? 0.3 : 0.42, 0.24, w > d ? 0.42 : 0.3), STONE(), x + (w > d ? t * w : 0), 0.35 + wh + 0.12, z + (w > d ? 0 : t * d)); }
    }
    add(g, box(0.85, 1.0, 0.1), mat('#4a2e1a', 0.85), 0, 0.85, half + 0.21); add(g, cyl(0.42, 0.42, 0.1, 16, 1, false, 0, Math.PI), mat('#4a2e1a', 0.85), 0, 1.35, half + 0.21, Math.PI / 2, 0, Math.PI / 2);
    for (const [x, z] of [[half, half], [-half, half], [half, -half], [-half, -half]]) { add(g, cyl(0.5, 0.55, wh + 0.8, 16), STONE(), x, 0.35 + (wh + 0.8) / 2, z); add(g, cone(0.66, 0.9, 16), ROOF(), x, 0.35 + wh + 0.8 + 0.45, z); }
    add(g, box(1.6, 2.3 + lv * 0.25, 1.6), mat('#e0d9cc', 0.9), 0, 0.35 + (2.3 + lv * 0.25) / 2, -0.2);
    add(g, cone(1.35, 1.3, 4), ROOFD(), 0, 0.35 + 2.3 + lv * 0.25 + 0.65, -0.2, 0, Math.PI / 4);
    add(g, box(0.3, 0.5, 0.05), mat('#2a2a3a', 0.6), 0, 1.9 + lv * 0.25, 0.61);
    flag(g, '#ffcc33', 0, 0.35 + 2.3 + lv * 0.25 + 1.2, -0.2, 1.3);
    if (lv >= 3) for (const s of [-1, 1]) add(g, box(0.4, 0.8, 0.03), mat('#c0392b', 0.8), 1.0 * s, 0.35 + wh - 0.3, half + 0.22);
    return g;
  }
  function tower(lv) {
    const g = new THREE.Group(), h = 1.6 + lv * 0.3;
    for (const [x, z] of [[0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45]]) add(g, cyl(0.07, 0.09, h, 8), WOOD(), x, h / 2, z, 0, 0, 0);
    for (const y of [0.5, 1.1]) { add(g, box(1.0, 0.06, 0.06), DWOOD(), 0, y, 0.45, 0, 0, 0.6); add(g, box(1.0, 0.06, 0.06), DWOOD(), 0, y, -0.45, 0, 0, -0.6); }
    add(g, box(1.35, 0.14, 1.35), WOOD(), 0, h, 0);
    for (const [x, z, w, d] of [[0, 0.62, 1.3, 0.06], [0, -0.62, 1.3, 0.06], [0.62, 0, 0.06, 1.3], [-0.62, 0, 0.06, 1.3]]) add(g, box(w, 0.3, d), DWOOD(), x, h + 0.2, z);
    const a = UNITS.ally(0); a.scale.setScalar(0.55); a.position.set(0, h + 0.07, 0.1); a.rotation.y = 0.4; g.add(a);
    for (const [x, z] of [[0.55, 0.55], [-0.55, 0.55], [0.55, -0.55], [-0.55, -0.55]]) add(g, cyl(0.04, 0.04, 0.9, 6), DWOOD(), x, h + 0.45, z);
    add(g, cone(1.05, 0.7, 4), lv >= 2 ? ROOF() : mat('#b5452e', 0.7), 0, h + 1.2, 0, 0, Math.PI / 4);
    for (let i = 0; i < lv; i++) add(g, sph(0.07), GOLD(), -0.15 + i * 0.15, h - 0.08, 0.69);
    return g;
  }
  function cannon(lv, yaw) {
    const g = new THREE.Group(), k = 1 + lv * 0.08;
    add(g, cyl(0.85, 0.95, 0.35, 24), mat('#5b7aa0', 0.5, 0.5), 0, 0.17, 0);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; add(g, box(0.22, 0.3, 0.2), mat('#4b6a8f', 0.5, 0.5), Math.cos(a) * 0.95, 0.15, Math.sin(a) * 0.95, 0, -a); }
    add(g, cyl(0.6, 0.62, 0.12, 24), mat('#8aa8cc', 0.4, 0.6), 0, 0.4, 0);
    const turret = new THREE.Group(); turret.position.y = 0.46; turret.rotation.y = yaw; g.add(turret);
    for (const s of [-1, 1]) add(turret, box(0.12, 0.5, 0.7), WOOD(), 0.3 * s, 0.25, 0);
    const barrel = new THREE.Group(); barrel.position.set(0, 0.55, 0); barrel.rotation.x = -0.18; turret.add(barrel);
    add(barrel, cyl(0.2 * k, 0.26 * k, 1.35 * k, 18), mat('#b07a42', 0.35, 0.75), 0, 0, 0.35, Math.PI / 2);
    for (const z of [-0.2, 0.55, 0.95]) add(barrel, new THREE.TorusGeometry(0.24 * k, 0.04, 8, 18), mat('#5b7aa0', 0.4, 0.7), 0, 0, z * k);
    add(barrel, sph(0.24 * k, 14, 10), mat('#b07a42', 0.35, 0.75), 0, 0, -0.33 * k);
    add(barrel, cyl(0.13 * k, 0.13 * k, 0.05, 14), mat('#1a1410', 0.9), 0, 0, 1.03 * k, Math.PI / 2);
    return g;
  }
  function barracks(lv) {
    const g = new THREE.Group(), s = 1 + lv * 0.12; g.scale.setScalar(s);
    add(g, box(2.2, 0.9, 1.5), mat('#e9e3d4', 0.9), 0, 0.45, 0);
    for (const x of [-1.05, 1.05]) for (const z of [-0.7, 0.7]) add(g, box(0.12, 0.95, 0.12), WOOD(), x, 0.47, z);
    add(g, box(2.2, 0.1, 0.1), WOOD(), 0, 0.9, 0.72);
    const r = add(g, cone(1.6, 0.9, 4), ROOF(), 0, 1.35, 0, 0, Math.PI / 4); r.scale.set(1, 1, 0.7);
    add(g, box(0.45, 0.6, 0.05), mat('#3a2a1a', 0.85), 0, 0.3, 0.76);
    flag(g, '#ffcc33', 0.95, 0.9, 0.5, 1.4);
    for (const x of [-0.8, -0.55]) { add(g, cyl(0.025, 0.025, 0.7, 6), WOOD(), x, 0.35, 1.0); }
    add(g, sph(0.09), mat('#d8c79c', 0.9), -0.8, 0.72, 1.0);
    return g;
  }
  function mine(lv) {
    const g = new THREE.Group();
    for (const [x, z, r, c] of [[-0.35, -0.1, 0.65, '#7d7a73'], [0.35, -0.3, 0.6, '#958f86'], [0, -0.5, 0.55, '#a9a398']]) add(g, new THREE.DodecahedronGeometry(r), mat(c, 0.95), x, r * 0.5, z, 0, x * 3, 0, [1, 0.8, 1]);
    for (let i = 0; i < 7; i++) add(g, new THREE.OctahedronGeometry(0.09 + lv * 0.02), mat('#ffcf3a', 0.25, 0.9), Math.cos(i * 2.1) * 0.5, 0.35 + (i % 3) * 0.2, -0.2 + Math.sin(i * 2.1) * 0.3);
    add(g, box(0.55, 0.3, 0.38), WOOD(), 0.75, 0.32, 0.4); add(g, sph(0.2, 12, 8, 0, 6.283, 0, 1.57), mat('#ffcf3a', 0.25, 0.9), 0.75, 0.47, 0.4, 0, 0, 0, [1.2, 0.6, 0.85]);
    for (const x of [0.55, 0.95]) add(g, cyl(0.1, 0.1, 0.06, 12), mat('#333', 0.6, 0.4), x, 0.12, 0.6, Math.PI / 2);
    add(g, box(0.12, 0.8, 0.12), DWOOD(), -0.2, 0.4, 0.45); add(g, box(0.12, 0.8, 0.12), DWOOD(), 0.3, 0.4, 0.45); add(g, box(0.7, 0.12, 0.14), DWOOD(), 0.05, 0.82, 0.45);
    return g;
  }
  function hall(lv, roof, troop) {
    const g = new THREE.Group(), s = 1 + lv * 0.1; g.scale.setScalar(s);
    add(g, box(2.3, 1.0, 1.6), mat(troop === 'knight' ? '#c9c3b6' : '#e9e3d4', 0.9), 0, 0.5, 0);
    for (const x of [-1.1, 1.1]) for (const z of [-0.75, 0.75]) add(g, box(0.14, 1.05, 0.14), troop === 'knight' ? DSTONE() : WOOD(), x, 0.52, z);
    const r = add(g, cone(1.7, 0.95, 4), mat(roof, 0.6), 0, 1.45, 0, 0, Math.PI / 4); r.scale.set(1, 1, 0.7);
    add(g, box(0.45, 0.65, 0.05), mat('#3a2a1a', 0.85), 0, 0.32, 0.81);
    flag(g, troop === 'knight' ? '#2456b8' : '#ffcc33', 1.0, 1.0, 0.55, 1.4);
    if (troop === 'bow') { const t = new THREE.Group(); t.position.set(-1.0, 0.55, 1.15); g.add(t); add(t, cyl(0.03, 0.03, 0.9, 6), WOOD(), 0.2, -0.1, 0, 0, 0, 0.3); for (const [rr, c] of [[0.32, '#f4f0e6'], [0.22, '#d33'], [0.12, '#f4f0e6'], [0.05, '#d33']]) add(t, cyl(rr, rr, 0.04 + (0.32 - rr) * 0.05, 18), mat(c, 0.7), 0, 0.25, 0.02, Math.PI / 2); }
    if (troop === 'knight') for (const sx of [-0.55, 0.55]) { add(g, box(0.36, 0.44, 0.06), mat('#2456b8', 0.6), sx, 0.62, 0.82); add(g, box(0.08, 0.3, 0.07), GOLD(), sx, 0.62, 0.83); }
    return g;
  }
  function guild(lv) {
    const g = new THREE.Group(), h = 1.7 + lv * 0.25;
    add(g, cyl(0.75, 0.85, h, 18), STONE(), 0, h / 2, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; add(g, box(0.22, 0.25, 0.22), STONE(), Math.cos(a) * 0.72, h + 0.12, Math.sin(a) * 0.72, 0, -a); }
    add(g, cone(0.95, 1.4, 18), mat('#6b3fc0', 0.55), 0, h + 0.85, 0);
    add(g, sph(0.2), mat('#8fe8ff', 0.1, 0.3), 0, h + 1.75, 0);
    add(g, box(0.35, 0.6, 0.06), mat('#3a2a1a', 0.85), 0, 0.3, 0.8); add(g, box(0.22, 0.32, 0.05), mat('#8fe8ff', 0.2, 0.3), 0, h * 0.7, 0.79);
    for (let i = 0; i < lv; i++) add(g, sph(0.07), GOLD(), -0.15 + i * 0.15, 0.85, 0.82);
    return g;
  }
  function frost(lv) {
    const g = new THREE.Group(), h = 1.3 + lv * 0.25;
    add(g, cyl(0.55, 0.7, h, 6), mat('#b8c6d6', 0.85), 0, h / 2, 0);
    add(g, cyl(0.7, 0.7, 0.15, 6), mat('#9fb0c4', 0.85), 0, h, 0);
    add(g, new THREE.OctahedronGeometry(0.45 + lv * 0.04), mat('#9fe6ff', 0.1, 0.2), 0, h + 0.65, 0, 0, 0.4, 0, [0.8, 1.4, 0.8]);
    for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.4; add(g, new THREE.OctahedronGeometry(0.15), mat('#c9f2ff', 0.1, 0.2), Math.cos(a) * 0.55, h + 0.25, Math.sin(a) * 0.55, 0, 0, 0, [0.7, 1.6, 0.7]); }
    return g;
  }
  function shrine(lv) {
    const g = new THREE.Group();
    add(g, cyl(0.95, 1.05, 0.25, 20), DSTONE(), 0, 0.12, 0); add(g, cyl(0.75, 0.85, 0.2, 20), STONE(), 0, 0.33, 0);
    for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.785; add(g, cyl(0.09, 0.1, 0.9 + lv * 0.1, 8), STONE(), Math.cos(a) * 0.72, 0.45 + (0.9 + lv * 0.1) / 2, Math.sin(a) * 0.72); }
    add(g, new THREE.OctahedronGeometry(0.32 + lv * 0.03), mat('#7dff9a', 0.15, 0.2), 0, 1.0 + lv * 0.08, 0, 0, 0.3, 0, [0.8, 1.3, 0.8]);
    add(g, new THREE.TorusGeometry(0.75, 0.05, 8, 24), GOLD(), 0, 1.35 + lv * 0.1, 0, Math.PI / 2);
    return g;
  }
  function camp() {
    const g = new THREE.Group();
    const t = add(g, cone(1.1, 1.5, 4), mat('#a8301f', 0.8), 0, 0.75, 0, 0, Math.PI / 4); t.scale.set(1, 1, 0.8);
    add(g, box(0.4, 0.7, 0.05), mat('#3a1a10', 0.9), 0, 0.35, 0.62);
    flag(g, '#2a2a2a', 0.7, 0.2, 0.6, 1.8);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; add(g, box(0.28, 0.2, 0.2), DSTONE(), Math.cos(a) * 0.35 - 1.2, 0.1, Math.sin(a) * 0.35 + 0.6); }
    add(g, cone(0.25, 0.5, 8), mat('#ff8a2a', 0.4), -1.2, 0.35, 0.6);
    for (let i = 0; i < 3; i++) add(g, cyl(0.04, 0.04, 1.4, 6), DWOOD(), 1.0, 0.7, -0.5 + i * 0.35, 0, 0, 0.25);
    return g;
  }
  // ---------- artist made models (Quaternius, CC0) where the pack has a match ----------
  const ART = {}, TOP = {};
  // buildings keep their hand made look; to try the pack's versions again, map them here,
  // e.g. castle: 'Wonder_L', archer: 'WatchTower_L', barracks: 'Barracks_L', range: 'Archery_L', shrine: 'TownCenter_L', hall: 'TowerHouse', mine: 'Mine'
  const ARTN = {};
  const FIT = { castle: 5.6, archer: 2.7, barracks: 3.7, range: 3.9, hall: 3.7, mine: 2.9, shrine: 3.1 }; // widest level, metres across
  const ext = m => Math.max(m.hi[0] - m.lo[0], m.hi[2] - m.lo[2]);
  const artName = (k, lv) => ARTN[k] && (ARTN[k].endsWith('_L') ? ARTN[k] + (k === 'castle' ? (lv < 3 ? 2 : 3) : Math.min(3, lv)) : ARTN[k]);
  function artModel(k, lv) {
    const m = ART[artName(k, lv)]; if (!m) return null;
    const big = ART[artName(k, 3)] || m; let sc = FIT[k] / ext(big); sc = Math.max(sc, FIT[k] * 0.82 / ext(m));
    const inner = m.make(); inner.position.set(-(m.lo[0] + m.hi[0]) / 2, -m.lo[1], -(m.lo[2] + m.hi[2]) / 2);
    const g = new THREE.Group(); g.add(inner); g.scale.setScalar(sc); g.userData = { m, sc }; return g;
  }
  // the sprite box: where the model's corners land on screen, in game units
  function fitBox(k) {
    let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    for (const lv of [1, 2, 3]) {
      const g = artModel(k, lv); if (!g) continue; const { m, sc } = g.userData, cx = (m.lo[0] + m.hi[0]) / 2, cz = (m.lo[2] + m.hi[2]) / 2;
      let t = 0;
      for (const X of [m.lo[0], m.hi[0]]) for (const Y of [m.lo[1], m.hi[1]]) for (const Z of [m.lo[2], m.hi[2]]) {
        const x = (X - cx) * sc, y = (Y - m.lo[1]) * sc, z = (Z - cz) * sc, sy = -(y * Math.cos(EL) - z * Math.sin(EL));
        x0 = Math.min(x0, x * P); x1 = Math.max(x1, x * P); y0 = Math.min(y0, sy * P); y1 = Math.max(y1, sy * P); t = Math.min(t, sy * P);
      }
      TOP[k + lv] = Math.round(-t);
    }
    if (x1 > x0) BOX[k] = [Math.floor(x0) - 6, Math.ceil(x1) + 6, Math.floor(y0) - 6, Math.ceil(y1) + 8];
  }
  const ready = loadArt(new URL('art.bin', import.meta.url)).then(a => { Object.assign(ART, a); for (const k in ARTN) fitBox(k); }).catch(() => {});

  const BOX = { castle: [-80, 80, -170, 45], archer: [-32, 32, -95, 22], cannon: [-34, 34, -42, 22], barracks: [-52, 52, -80, 28], mine: [-34, 34, -46, 22],
    range: [-56, 56, -82, 30], hall: [-58, 58, -86, 30], guild: [-34, 34, -118, 22], frost: [-30, 30, -100, 20], shrine: [-38, 38, -72, 22], camp: [-56, 44, -70, 24] };
  function bld(kind, lv, s, yaw = 0) {
    const g = artModel(kind, lv) || (kind === 'castle' ? castle(lv) : kind === 'archer' ? tower(lv) : kind === 'cannon' ? cannon(lv, yaw) : kind === 'barracks' ? barracks(lv)
      : kind === 'range' ? hall(lv, '#4f8a3c', 'bow') : kind === 'hall' ? hall(lv, '#b03a2e', 'knight') : kind === 'guild' ? guild(lv) : kind === 'frost' ? frost(lv) : kind === 'shrine' ? shrine(lv) : kind === 'camp' ? camp() : mine(lv));
    return shoot(g, BOX[kind], s);
  }

  // ---------- trees and rocks around the field ----------
  const SCENE_TREE = { grass: ['#2f7a3a', '#3f9448'], desert: ['#5c8a3a', '#6f9e46'], snow: ['#2f5e48', '#e9f0f6'], ember: ['#4a3a30', '#6a4a3a'] };
  function prop(kind, v, deco, s) {
    const g = new THREE.Group(), r = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(v * 977 + 13);
    let bx;
    const leafy = c => c[1] > c[0] * 1.2 && c[1] > c[2];
    const artTree = deco === 'grass' ? ['Tree1', 'Tree2', 'PineTree'][v % 3] : deco === 'snow' ? 'PineTree' : deco === 'desert' && !(v % 2) ? 'Tree2' : null;
    if (kind === 'tree' && ART[artTree]) {
      const m = ART[artTree], tint = deco === 'snow' ? '#3f6e58' : deco === 'desert' ? '#7c9a3e' : null;
      const inner = tint ? m.recolor(c => leafy(c) ? tint : null) : m.make(); inner.position.set(-(m.lo[0] + m.hi[0]) / 2, -m.lo[1], -(m.lo[2] + m.hi[2]) / 2);
      g.add(inner); g.scale.setScalar((2.5 + r() * 0.8) / (m.hi[1] - m.lo[1])); g.rotation.y = r() * 6.283;
      if (deco === 'snow') add(g, cone(0.3 / g.scale.x, 0.25 / g.scale.x, 9), mat('#f4f7fb', 0.8), 0, (m.hi[1] - m.lo[1]) * 0.98, 0);
      return shoot(g, [-34, 34, -92, 18], s);
    }
    const artRock = ['Rock_1', 'Rock_2', 'Rock_3', 'Rock_1'][v % 4];
    if (kind === 'rock' && ART[artRock]) {
      const m = ART[artRock], col = { snow: '#9aa8b8', ember: '#4a3a36', desert: '#b8946a' }[deco];
      const inner = col ? m.recolor(() => col) : m.make(); inner.position.set(-(m.lo[0] + m.hi[0]) / 2, -m.lo[1], -(m.lo[2] + m.hi[2]) / 2);
      g.add(inner); g.scale.setScalar((1.9 + r() * 0.5) / ext(m)); g.rotation.y = v * 1.7;
      if (deco === 'snow') add(g, sph(0.6, 12, 8, 0, 6.283, 0, 1.57), mat('#f4f7fb', 0.8), 0, (m.hi[1] - m.lo[1]) * g.scale.x * 0.8 / g.scale.x, 0, 0, 0, 0, [0.8 / g.scale.x, 0.28 / g.scale.x, 0.6 / g.scale.x]);
      return shoot(g, [-50, 50, -60, 24], s);
    }
    if (kind === 'tree') {
      const [c1, c2] = SCENE_TREE[deco] || SCENE_TREE.grass, sc = 0.9 + r() * 0.5;
      if (deco === 'desert' && v % 2) { add(g, cap(0.18, 1.2), mat('#4f8a3c', 0.8), 0, 0.8, 0); add(g, cap(0.11, 0.35), mat('#4f8a3c', 0.8), -0.32, 1.0, 0, 0, 0, 0.3); add(g, cap(0.11, 0.3), mat('#4f8a3c', 0.8), 0.3, 1.2, 0, 0, 0, -0.3); }
      else if (deco === 'ember') { add(g, cyl(0.07, 0.14, 1.8, 7), mat('#2e221c', 0.95), 0, 0.9, 0, 0.1, 0, 0.1); add(g, cyl(0.04, 0.06, 0.7, 6), mat('#2e221c', 0.95), 0.25, 1.4, 0, 0, 0, -0.9); }
      else if (v % 3 === 2) { add(g, cyl(0.1, 0.15, 1.0, 8), mat('#6b4a2a', 0.9), 0, 0.5, 0); add(g, sph(0.75, 14, 10), mat(c1, 0.85), 0, 1.45, 0, 0, 0, 0, [1, 0.9, 1]); add(g, sph(0.5, 12, 8), mat(c2 === '#e9f0f6' ? c1 : c2, 0.85), 0.3, 1.75, 0.2); }
      else { add(g, cyl(0.09, 0.13, 0.6, 8), mat('#6b4a2a', 0.9), 0, 0.3, 0); add(g, cone(0.85, 1.4, 9), mat(c1, 0.85), 0, 1.1, 0); add(g, cone(0.62, 1.1, 9), mat(c2, 0.85), 0, 1.75, 0); if (deco !== 'snow') add(g, cone(0.4, 0.8, 9), mat(c1, 0.85), 0, 2.3, 0); }
      g.scale.setScalar(sc); bx = [-34, 34, -92, 18];
    } else {
      const base = deco === 'snow' ? ['#8d9cae', '#f4f7fb'] : deco === 'ember' ? ['#3f3230', '#5a4640'] : deco === 'desert' ? ['#b08a5e', '#c9a676'] : ['#7c8796', '#97a2b0'];
      const n = 3 + (v % 3);
      for (let i = 0; i < n; i++) { const rr = 0.5 + r() * 0.8, x = (r() - 0.5) * 2.2, z = (r() - 0.5) * 1.2; add(g, new THREE.DodecahedronGeometry(rr, 0), mat(i === 0 ? base[0] : base[0], 0.95), x, rr * 0.55, z, r(), r() * 3, r(), [1, 0.75 + r() * 0.6, 1]); }
      if (deco === 'snow') add(g, sph(0.6, 12, 8, 0, 6.283, 0, 1.57), mat('#f4f7fb', 0.8), 0, 0.9, 0, 0, 0, 0, [1.4, 0.5, 1]);
      else add(g, new THREE.DodecahedronGeometry(0.35), mat(base[1], 0.9), 0.4, 0.3, 0.6);
      bx = [-50, 50, -60, 24];
    }
    return shoot(g, bx, s);
  }
  return { ready, top: (k, lv) => TOP[k + Math.min(3, lv)], unit, bld, prop, BOX, PROPBOX: { tree: [-34, 34, -92, 18], rock: [-50, 50, -60, 24] } };
}
