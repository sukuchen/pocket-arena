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
  // frames: 0 standing, 1 mid stride, 2 attacking, 3 fallen
  function figure(o, frame) {
    const g = new THREE.Group(), body = mat(o.body, o.metal ? 0.4 : 0.7, o.metal || 0), dark = mat(o.dark, 0.75), stride = frame === 1 ? 0.5 : frame === 2 ? 0.35 : 0;
    if (frame === 2) { o = Object.assign({}, o, { armR: o.atkR ?? (o.armR ?? -0.2) - 0.75, armL: o.atkL ?? o.armL }); g.rotation.x = 0.14; }
    for (const s of [-1, 1]) { const leg = limb(g, 0.28, 0.1, dark, 0.13 * s, 0.42, 0, stride * s, 0); add(leg, box(0.17, 0.13, 0.26), mat('#3a2a1e', 0.8), 0, -0.4, 0.04); }
    add(g, cap(0.27, 0.3), body, 0, 0.78, 0, 0, 0, 0, [1, 1, 0.86]);
    add(g, new THREE.TorusGeometry(0.25, 0.045, 8, 20), mat('#4a3020', 0.8), 0, 0.6, 0, Math.PI / 2);
    for (const s of [-1, 1]) add(g, sph(0.13), o.pad ? mat(o.pad, 0.45, 0.6) : body, 0.28 * s, 1.0, 0);
    const armR = limb(g, 0.34, 0.08, o.bareArms ? SKIN() : body, -0.33, 1.0, 0, o.armR ?? -0.2 - stride * 0.4, -0.15);
    const armL = limb(g, 0.34, 0.08, o.bareArms ? SKIN() : body, 0.33, 1.0, 0, o.armL ?? 0.15 + stride * 0.4, 0.15);
    add(armR, sph(0.075), SKIN(), 0, -0.44, 0); add(armL, sph(0.075), SKIN(), 0, -0.44, 0);
    const head = new THREE.Group(); head.position.set(0, 1.34, 0.03); head.scale.setScalar(1.2); g.add(head);
    add(head, sph(0.21, 18, 14), o.skin ? mat(o.skin, 0.7) : SKIN());
    face(head, o.face || 'calm', frame === 3, o);
    if (o.helm) { add(head, sph(0.235, 18, 10, 0, 6.283, 0, 1.12), mat(o.helm, 0.4, o.helmMetal ?? 0.5), 0, 0.03, 0); add(head, new THREE.TorusGeometry(0.218, 0.03, 6, 22), mat(o.helm, 0.4, o.helmMetal ?? 0.5), 0, 0.03 + 0.235 * Math.cos(1.12), 0, Math.PI / 2); }
    if (o.crest) add(head, box(0.05, 0.14, 0.34), mat(o.crest, 0.7), 0, 0.27, -0.02);
    if (o.band) add(head, new THREE.TorusGeometry(0.21, 0.04, 6, 20), mat(o.band, 0.7), 0, 0.07, 0, Math.PI / 2 - 0.1);
    if (o.horns) for (const s of [-1, 1]) add(head, cone(0.06, 0.3, 8), mat('#efe6d2', 0.6), 0.25 * s, 0.18, 0, 0, 0, -0.9 * s);
    if (o.plume) add(head, cone(0.08, 0.36, 8), mat(o.plume, 0.7), 0, 0.36, -0.08, -0.5);
    if (o.cape) add(g, box(0.5, 0.72, 0.04), mat(o.cape, 0.85), 0, 0.82, -0.25, 0.12);
    return { g, armR, armL, head };
  }
  // a cartoon face: bold brows and a mouth carry the mood even at sprite size
  function face(head, mood, shut, o) {
    const ink = mat('#24160e', 0.6), brow = mat(o.brow || '#3a2416', 0.8), white = mat('#ffffff', 0.4), pupil = mat(o.eye || '#1a1210', 0.3);
    const z = 0.178, angry = mood === 'angry' || mood === 'snarl' || mood === 'fierce', sly = mood === 'sly';
    for (const s of [-1, 1]) {
      if (shut) add(head, box(0.085, 0.022, 0.02), ink, 0.08 * s, 0.02, z + 0.02, 0, 0, 0.15 * s);
      else if (o.glowEyes) add(head, sph(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: o.glowEyes }), 0.08 * s, 0.02, z + 0.01, 0, 0, 0, [1, sly ? 0.5 : 0.8, 0.6]);
      else { add(head, sph(0.056, 10, 8), white, 0.08 * s, 0.015, z, 0, 0, 0, [1, sly ? 0.55 : 1.1, 0.55]); add(head, sph(0.034, 8, 6), pupil, 0.08 * s, angry ? 0.005 : 0.015, z + 0.032, 0, 0, 0, [1, sly ? 0.6 : 1.05, 0.6]); }
      const tilt = angry ? 0.5 : mood === 'wise' ? -0.25 : mood === 'smile' || mood === 'grin' ? -0.12 : sly ? 0.3 : 0;
      add(head, box(0.12, mood === 'snarl' || mood === 'fierce' ? 0.055 : 0.042, 0.04), brow, 0.083 * s, angry ? 0.078 : mood === 'wise' ? 0.11 : 0.095, z + 0.012, 0, 0, tilt * s);
    }
    add(head, sph(0.032, 8, 6), mat('#d99c74', 0.7), 0, -0.035, 0.205);
    const my = -0.1, mz = z + 0.01;
    if (shut) add(head, box(0.06, 0.018, 0.02), ink, 0, my, mz);
    else if (mood === 'smile' || mood === 'grin') { add(head, new THREE.TorusGeometry(mood === 'grin' ? 0.065 : 0.052, 0.016, 6, 12, Math.PI), ink, 0, my + 0.03, mz, 0, 0, Math.PI); if (mood === 'grin') add(head, box(0.09, 0.022, 0.012), white, 0, my - 0.005, mz + 0.008); }
    else if (mood === 'angry') add(head, new THREE.TorusGeometry(0.05, 0.016, 6, 12, Math.PI), ink, 0, my - 0.03, mz);
    else if (mood === 'snarl' || mood === 'fierce') { add(head, box(0.12, 0.055, 0.02), mat('#4a1010', 0.8), 0, my - 0.01, mz); for (const s of [-1, 1]) add(head, cone(0.014, 0.04, 4), white, 0.038 * s, my + 0.01, mz + 0.012, Math.PI); }
    else if (sly) add(head, box(0.08, 0.016, 0.02), ink, 0.01, my, mz, 0, 0, 0.25);
    else add(head, box(0.07, 0.018, 0.02), ink, 0, my, mz);
    if (o.beard) { add(head, sph(0.17, 12, 8, 0, 6.283, 1.4, 1.74), mat(o.beard, 0.9), 0, -0.02, 0.03, 0, 0, 0, [1.05, 1.25, 1.05]); add(head, box(0.15, 0.035, 0.04), mat(o.beard, 0.9), 0, my + 0.045, mz + 0.01); }
    if (o.paint) for (const s of [-1, 1]) add(head, box(0.09, 0.022, 0.012), mat(o.paint, 0.7), 0.1 * s, -0.035, z + 0.004, 0, 0.35 * s, 0);
  }
  const UNITS = {
    grunt(f) { const u = figure({ body: '#d8332a', dark: '#6a1a14', helm: '#b02219', helmMetal: 0.2, crest: '#f4d03f', armR: -1.0, atkR: -1.6, face: 'angry', paint: '#1a1a1a', beard: '#4a2a18' }, f);
      const sp = add(u.armR, cyl(0.02, 0.02, 1.3, 6), WOOD(), 0, -0.42, 0.1, 1.45); add(sp, cone(0.045, 0.16, 6), STEEL(), 0, 0.72, 0); return u.g; },
    runner(f) { const u = figure({ body: '#f06a35', dark: '#6a2a14', band: '#b02219', armR: -1.2, atkR: -1.9, face: 'sly', paint: '#b02219' }, f);
      add(u.armR, box(0.03, 0.26, 0.012), STEEL(), 0, -0.55, 0.08, 1.4); return u.g; },
    shield(f) { const u = figure({ body: '#a61b1b', dark: '#3d0b0b', helm: '#7d1212', helmMetal: 0.4, pad: '#7d1212', face: 'angry', beard: '#2a1a10', atkR: -1.5 }, f); add(u.head, box(0.04, 0.16, 0.05), mat('#7d1212', 0.4, 0.4), 0, 0.02, 0.22);
      const sh = new THREE.Group(); sh.position.set(0.12, 0.85, 0.36); u.g.add(sh);
      add(sh, cyl(0.36, 0.36, 0.05, 24), mat('#d9b44a', 0.35, 0.8), 0, 0, 0, Math.PI / 2); add(sh, cyl(0.3, 0.3, 0.06, 24), mat('#8e1515', 0.6), 0, 0, 0.01, Math.PI / 2); add(sh, sph(0.07), GOLD(), 0, 0, 0.05);
      return u.g; },
    brute(f) { const u = figure({ body: '#c62828', dark: '#3d0b0b', helm: '#3a2a2a', helmMetal: 0.5, horns: 1, bareArms: 1, pad: '#3a2a2a', armR: -1.5, atkR: -2.6, face: 'snarl', beard: '#5a2a14', brow: '#2a1408', paint: '#e8e0d0' }, f);
      add(u.g, sph(0.3, 16, 12), mat('#c62828', 0.7), 0, 0.7, 0.12, 0, 0, 0, [1, 0.9, 0.8]);
      const cl = add(u.armR, cyl(0.06, 0.1, 0.8, 8), mat('#6b4a2b', 0.85), 0, -0.5, 0.25, 1.2); add(cl, sph(0.14, 10, 8), mat('#5a3b20', 0.9), 0, 0.4, 0);
      for (let i = 0; i < 4; i++) add(cl, cone(0.03, 0.08, 5), STEEL(), Math.cos(i * 1.6) * 0.13, 0.42, Math.sin(i * 1.6) * 0.13, 0, 0, Math.cos(i * 1.6) * -1.4);
      return u.g; },
    ally(f) { const u = figure({ body: '#efe9db', dark: '#6b5a44', helm: '#c3cad4', pad: '#c3cad4', armR: -0.9, atkR: -2.3, face: 'smile' }, f);
      add(u.g, box(0.08, 0.5, 0.02), mat('#3a6fd6', 0.7), 0, 0.82, 0.24, 0, 0, 0.5);
      const sw = new THREE.Group(); sw.position.set(0, -0.44, 0.05); sw.rotation.x = 1.4; u.armR.add(sw);
      add(sw, box(0.05, 0.5, 0.015), mat('#eef2f7', 0.15, 1), 0, 0.3, 0); add(sw, box(0.18, 0.03, 0.04), GOLD(), 0, 0.05, 0);
      return u.g; },
    hero(f) { const u = figure({ body: '#2f6fd8', metal: 0.45, dark: '#1d2a50', helm: '#f2c230', helmMetal: 0.9, pad: '#f2c230', plume: '#e5484d', cape: '#2456b8', armR: -1.1, atkR: -2.5, face: f === 2 ? 'fierce' : 'grin' }, f);
      add(u.g, box(0.1, 0.5, 0.02), mat('#f2c230', 0.3, 0.9), 0, 0.82, 0.235);
      const sw = new THREE.Group(); sw.position.set(0, -0.44, 0.05); sw.rotation.x = 1.3; u.armR.add(sw);
      add(sw, box(0.08, 0.85, 0.02), mat('#f4f7fb', 0.12, 1), 0, 0.5, 0); add(sw, box(0.3, 0.05, 0.06), GOLD(), 0, 0.07, 0); add(sw, sph(0.05), GOLD(), 0, -0.08, 0);
      return u.g; },
    bow(f) { const u = figure({ body: '#e3ecd6', dark: '#4a5a34', band: '#4f8a3c', armR: -1.2, armL: -1.0, atkR: -1.35, atkL: -1.6, face: f === 2 ? 'sly' : 'smile', brow: '#7a4a22' }, f);
      add(u.g, cone(0.26, 0.34, 10), mat('#4f8a3c', 0.8), 0, 1.5, -0.02);
      const bw = new THREE.Group(); bw.position.set(0, -0.44, 0.08); u.armL.add(bw);
      add(bw, new THREE.TorusGeometry(0.38, 0.025, 6, 16, Math.PI), WOOD(), 0, 0, 0.05, 0, Math.PI / 2, Math.PI / 2);
      add(u.g, cyl(0.07, 0.07, 0.45, 8), mat('#7a4a22', 0.8), -0.12, 0.95, -0.27, 0.3); return u.g; },
    mage(f) { const u = figure({ body: '#8a5ad6', dark: '#3a2466', armR: -0.6, atkR: -2.9, face: 'wise', beard: '#f2f2f2', brow: '#f2f2f2' }, f);
      add(u.g, cone(0.36, 0.7, 14), mat('#7448c4', 0.75), 0, 0.42, 0);
      add(u.g, cone(0.27, 0.55, 12), mat('#5b34a8', 0.75), 0, 1.68, 0, -0.15); add(u.g, cyl(0.33, 0.33, 0.04, 16), mat('#5b34a8', 0.75), 0, 1.44, 0);
      const st = add(u.armR, cyl(0.025, 0.025, 1.4, 6), WOOD(), 0, -0.3, 0.1, 1.3); add(st, sph(0.11), mat('#8fe8ff', 0.15, 0.2), 0, 0.75, 0); return u.g; },
    knight(f) { const u = figure({ body: '#cfd7e2', metal: 0.7, dark: '#4a5260', helm: '#b8c2cf', helmMetal: 0.8, pad: '#b8c2cf', plume: '#3274dc', armR: -0.9, atkR: -2.4, face: 'calm', beard: '#8a5a2b' }, f);
      const sh = new THREE.Group(); sh.position.set(0.36, 0.85, 0.2); u.g.add(sh);
      add(sh, box(0.08, 0.6, 0.45), mat('#2456b8', 0.6), 0, 0, 0); add(sh, box(0.09, 0.4, 0.08), GOLD(), 0.01, 0, 0);
      const sw = new THREE.Group(); sw.position.set(0, -0.44, 0.05); sw.rotation.x = 1.4; u.armR.add(sw);
      add(sw, box(0.06, 0.65, 0.015), mat('#eef2f7', 0.15, 1), 0, 0.38, 0); add(sw, box(0.2, 0.04, 0.05), GOLD(), 0, 0.05, 0); return u.g; },
    shaman(f) { const u = figure({ body: '#7b3fa0', dark: '#2a1238', armR: -0.7, atkR: -2.9, face: 'sly', glowEyes: '#7dff8a', skin: '#b9a98f', paint: '#efe6d2' }, f);
      add(u.g, cone(0.34, 0.65, 12), mat('#6a3390', 0.8), 0, 0.42, 0);
      for (let i = 0; i < 5; i++) add(u.g, cone(0.05, 0.3, 5), mat('#efe6d2', 0.6), Math.cos(i * 1.25) * 0.16, 1.62, Math.sin(i * 1.25) * 0.16 - 0.04, Math.sin(i * 1.25) * 0.5, 0, -Math.cos(i * 1.25) * 0.5);
      const st = add(u.armR, cyl(0.025, 0.03, 1.3, 6), WOOD(), 0, -0.3, 0.1, 1.3); add(st, sph(0.1), mat('#7dff8a', 0.2, 0.2), 0, 0.7, 0); return u.g; },
    rarcher(f) { const u = figure({ body: '#c2452e', dark: '#5a1a14', band: '#8a2a1a', armR: -1.2, armL: -1.0, atkR: -1.35, atkL: -1.6, face: 'angry', paint: '#1a1a1a' }, f);
      add(u.g, cone(0.26, 0.34, 10), mat('#8a2a1a', 0.8), 0, 1.5, -0.02);
      const bw = new THREE.Group(); bw.position.set(0, -0.44, 0.08); u.armL.add(bw);
      add(bw, new THREE.TorusGeometry(0.36, 0.025, 6, 16, Math.PI), DWOOD(), 0, 0, 0.05, 0, Math.PI / 2, Math.PI / 2); return u.g; },
    boss(f) { const u = figure({ body: '#7a1010', dark: '#2d0606', helm: '#1e1a1a', helmMetal: 0.6, horns: 1, bareArms: 1, pad: '#1e1a1a', cape: '#3a0a0a', armR: -1.5, atkR: -2.8, face: 'fierce', beard: '#111111', brow: '#111111', glowEyes: f === 3 ? null : '#ff5a2a' }, f);
      add(u.g, sph(0.32, 16, 12), mat('#7a1010', 0.7), 0, 0.72, 0.12, 0, 0, 0, [1, 0.9, 0.8]);
      for (let i = 0; i < 5; i++) add(u.head, cone(0.04, 0.14, 5), GOLD(), Math.cos(i * 1.25) * 0.17, 0.27, Math.sin(i * 1.25) * 0.17);
      const ax = add(u.armR, cyl(0.04, 0.04, 1.0, 8), DWOOD(), 0, -0.5, 0.3, 1.2); add(ax, box(0.06, 0.32, 0.4), STEEL(), 0, 0.42, 0.14);
      return u.g; },
  };
  // kind, frame, sprite box and scale (k is the game's size factor for that kind)
  function unit(kind, frame, k, s) {
    let g = UNITS[kind](frame);
    if (frame === 3) { const w = new THREE.Group(); g.rotation.x = -1.42; g.position.set(0, 0.22, 0.55); w.add(g); g = w; }
    g.scale.setScalar(k); g.rotation.y = frame === 3 ? Math.PI / 2 - 0.55 : 0.3;
    return shoot(g, [-20 * k, 20 * k, -37 * k, 7 * k], s);
  }

  // ---------- buildings ----------
  function flag(p, col, x, y, z, h = 1.2) { add(p, cyl(0.03, 0.03, h, 6), DWOOD(), x, y + h / 2, z); add(p, box(0.55, 0.32, 0.02), mat(col, 0.7), x + 0.28, y + h - 0.2, z); }
  // shared building parts. Every building climbs five looks: rough timber, sturdier timber,
  // stone, fortified stone, then marble and gold.
  const MARBLE = () => mat('#f1ede4', 0.6), THATCH = () => mat('#c9a25a', 0.95), CANVAS = () => mat('#ece2c8', 0.9), RED = () => mat('#b5452e', 0.7);
  const GREEN = () => mat('#4f8a3c', 0.65), PURPLE = () => mat('#6b3fc0', 0.55), SLATE = () => mat('#4a5568', 0.7), DARK = () => mat('#2a1d14', 0.9), PLASTER = () => mat('#efe6d2', 0.9);
  const GOLDS = () => mat('#f0c048', 0.35, 0.45), YAW = { barracks: -0.38, range: -0.38, hall: -0.38, mine: 0.25 };
  const GLOW = new Map(), glow = c => { let m = GLOW.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.1 }); GLOW.set(c, m); } return m; };
  const grp = (p, x, y, z, ry = 0) => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; p.add(q); return q; };
  const pyrG = () => { const g = cone(Math.SQRT1_2, 1, 4); g.rotateY(Math.PI / 4); return g; };
  function pyr(p, w, d, h, y, m, x = 0, z = 0) { return add(p, pyrG(), m, x, y + h / 2, z, 0, 0, 0, [w, h, d]); }
  function gable(p, lx, dz, h, y, m, x = 0, z = 0) { // ridge runs left to right
    const s = new THREE.Shape(); s.moveTo(-dz / 2, 0); s.lineTo(dz / 2, 0); s.lineTo(0, h); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: lx, bevelEnabled: false }); geo.translate(0, 0, -lx / 2); return add(p, geo, m, x, y, z, 0, Math.PI / 2);
  }
  function crenels(p, w, d, y, m = STONE(), s = 0.2) {
    const nx = Math.max(2, Math.round(w / 0.42)), nz = Math.max(2, Math.round(d / 0.42));
    for (let i = 0; i < nx; i++) { const x = -w / 2 + (i + 0.5) * w / nx; for (const z of [d / 2 - s / 2, -d / 2 + s / 2]) add(p, box(s, s, s), m, x, y + s / 2, z); }
    for (let i = 0; i < nz; i++) { const z = -d / 2 + (i + 0.5) * d / nz; for (const x of [w / 2 - s / 2, -w / 2 + s / 2]) add(p, box(s, s, s), m, x, y + s / 2, z); }
  }
  function turret(p, x, z, r, h, roof, gold, m = STONE()) {
    add(p, cyl(r, r * 1.08, h, 14), m, x, h / 2, z);
    add(p, cyl(r * 1.15, r * 1.15, 0.12, 14), gold ? GOLD() : DSTONE(), x, h, z);
    if (roof) { add(p, cone(r * 1.32, r * 2.3, 14), roof, x, h + r * 1.15 + 0.06, z); if (gold) add(p, sph(r * 0.16 + 0.04, 10, 8), GOLD(), x, h + r * 2.3 + 0.12, z); }
    else for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; add(p, box(0.13, 0.17, 0.13), m, x + Math.cos(a) * r * 0.95, h + 0.14, z + Math.sin(a) * r * 0.95); }
    add(p, box(0.07, 0.22, 0.02), DARK(), x, h * 0.62, z + r + 0.01);
  }
  function banner(p, x, y, z, col, h = 0.6, w = 0.3) { add(p, box(w, h, 0.03), mat(col, 0.8), x, y - h / 2, z); add(p, box(w + 0.08, 0.05, 0.05), GOLD(), x, y, z); add(p, box(0.08, 0.08, 0.035), GOLD(), x, y - h * 0.45, z + 0.01); }
  function door(p, x, y, z, w = 0.42, h = 0.62) { add(p, box(w, h, 0.05), mat('#4a2e1a', 0.85), x, y + h / 2, z); add(p, cyl(w / 2, w / 2, 0.05, 12, 1, false, 0, Math.PI), mat('#4a2e1a', 0.85), x, y + h, z, Math.PI / 2, 0, Math.PI / 2); }
  function win(p, x, y, z, w = 0.14, h = 0.22) { add(p, box(w, h, 0.03), mat('#2a2a3a', 0.5), x, y, z); }
  function timber(p, w, h, d, y = 0) { // plaster walls with dark beams
    add(p, box(w, h, d), PLASTER(), 0, y + h / 2, 0);
    for (const x of [-w / 2, w / 2, 0]) for (const z of [-d / 2, d / 2]) add(p, box(0.08, h, 0.08), DWOOD(), x, y + h / 2, z);
    for (const z of [-d / 2, d / 2]) add(p, box(w, 0.08, 0.08), DWOOD(), 0, y + h - 0.04, z);
  }
  function shieldSign(p, x, y, z, col) { add(p, box(0.34, 0.4, 0.05), mat(col, 0.6), x, y, z); add(p, cone(0.17, 0.16, 4), mat(col, 0.6), x, y - 0.27, z, Math.PI, Math.PI / 4, 0, [1, 1, 0.2]); add(p, box(0.06, 0.3, 0.06), GOLD(), x, y, z + 0.02); add(p, box(0.22, 0.06, 0.06), GOLD(), x, y + 0.04, z + 0.02); }

  // ---------- castle ----------
  function castle(lv) {
    const g = new THREE.Group();
    if (lv === 1) { // timber fort
      const hw = 1.8, hd = 1.55;
      add(g, box(4.0, 0.16, 3.5), mat('#9c8a64', 0.95), 0, 0.08, 0);
      const logs = (x0, z0, x1, z1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.25)); for (let i = 0; i <= n; i++) { const t = i / n, hh = 1.0 + (i % 2) * 0.12, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; add(g, cyl(0.11, 0.12, hh, 7), WOOD(), x, hh / 2, z); add(g, cone(0.11, 0.22, 7), WOOD(), x, hh + 0.11, z); } };
      logs(-hw, hd, -0.62, hd); logs(0.62, hd, hw, hd); logs(-hw, -hd, hw, -hd); logs(-hw, -hd, -hw, hd); logs(hw, -hd, hw, hd);
      for (const s of [-1, 1]) { add(g, cyl(0.17, 0.19, 1.75, 8), DWOOD(), 0.62 * s, 0.87, hd); add(g, cone(0.26, 0.45, 4), THATCH(), 0.62 * s, 1.97, hd); }
      add(g, box(1.45, 0.16, 0.22), DWOOD(), 0, 1.5, hd);
      add(g, box(1.7, 1.45, 1.4), mat('#c9a77a', 0.9), 0, 0.16 + 0.72, -0.35); pyr(g, 2.05, 1.75, 1.0, 1.6, THATCH(), 0, -0.35);
      door(g, 0, 0.16, 0.36); win(g, -0.5, 1.15, 0.36); win(g, 0.5, 1.15, 0.36);
      flag(g, '#ffcc33', 0, 2.5, -0.35, 1.0);
      return g;
    }
    const k = lv - 2, gold = lv >= 5, roof = lv >= 3 ? ROOF() : null;
    const hw = 1.75 + k * 0.08, hd = 1.5 + k * 0.06, wh = 1.0 + k * 0.22, tr = 0.45 + k * 0.05, th = wh + 0.75 + k * 0.25;
    add(g, box(hw * 2 + 0.6, 0.3, hd * 2 + 0.6), DSTONE(), 0, 0.15, 0);
    for (const [x, z, w, d] of [[0, hd, hw * 2, 0.36], [0, -hd, hw * 2, 0.36], [hw, 0, 0.36, hd * 2], [-hw, 0, 0.36, hd * 2]]) {
      const q = grp(g, x, 0.3, z); add(q, box(w, wh, d), STONE(), 0, wh / 2, 0); crenels(q, w, d, wh);
      if (gold) add(q, box(w + 0.03, 0.07, d + 0.03), GOLD(), 0, wh - 0.12, 0);
    }
    for (const [x, z] of [[hw, hd], [-hw, hd], [hw, -hd], [-hw, -hd]]) turret(g, x, z, tr, th, roof, gold);
    if (lv >= 3) for (const s of [-1, 1]) turret(g, 0.66 * s, hd + 0.14, 0.3, wh + 1.0 + k * 0.15, roof, gold);
    door(g, 0, 0.3, hd + 0.2, 0.7, 0.8);
    const kh = 1.8 + k * 0.6, kw = 1.5 + k * 0.1, kz = -0.35, km = gold ? MARBLE() : mat('#e0d9cc', 0.9);
    add(g, box(kw, kh, kw * 0.9), km, 0, 0.3 + kh / 2, kz);
    for (let r = 0; r < 1 + k; r++) for (const x of [-0.38, 0.38]) win(g, x, 0.3 + kh - 0.45 - r * 0.6, kz + kw * 0.45 + 0.01);
    if (lv >= 4) for (const [x, z] of [[kw / 2, kz + kw * 0.45], [-kw / 2, kz + kw * 0.45], [kw / 2, kz - kw * 0.45], [-kw / 2, kz - kw * 0.45]]) turret(g, x, z, 0.2, 0.3 + kh + 0.35, roof, gold, km);
    const rt = 0.3 + kh;
    pyr(g, kw + 0.3, kw * 0.9 + 0.3, 1.0 + k * 0.2, rt, lv === 2 ? RED() : ROOFD());
    const peak = rt + 1.0 + k * 0.2;
    if (gold) { add(g, sph(0.2, 12, 10), GOLD(), 0, peak + 0.05, kz); add(g, cone(0.08, 0.5, 8), GOLD(), 0, peak + 0.4, kz); }
    flag(g, '#ffcc33', 0, peak - 0.1, kz, 1.3);
    if (lv >= 3) for (const s of [-1, 1]) banner(g, 1.15 * s, 0.3 + wh - 0.05, hd + 0.2, gold ? '#2456b8' : '#c0392b', 0.65 + k * 0.08);
    if (lv >= 4) for (const s of [-1, 1]) flag(g, gold ? '#2456b8' : '#c0392b', hw * s, th + tr * 2.3 + 0.1, -hd, 0.9);
    return g;
  }

  // ---------- archer tower ----------
  function tower(lv) {
    const g = new THREE.Group(), gold = lv >= 5; let h;
    if (lv <= 2) {
      h = 1.5 + lv * 0.25;
      for (const [x, z] of [[0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45]]) add(g, cyl(0.07, 0.09, h, 8), WOOD(), x, h / 2, z);
      for (const y of [0.5, 1.1]) { add(g, box(1.0, 0.06, 0.06), DWOOD(), 0, y, 0.45, 0, 0, 0.6); add(g, box(1.0, 0.06, 0.06), DWOOD(), 0, y, -0.45, 0, 0, -0.6); }
      add(g, box(1.3, 0.14, 1.3), WOOD(), 0, h, 0);
      for (const [x, z, w, d] of [[0, 0.6, 1.25, 0.06], [0, -0.6, 1.25, 0.06], [0.6, 0, 0.06, 1.25], [-0.6, 0, 0.06, 1.25]]) add(g, box(w, 0.28, d), DWOOD(), x, h + 0.2, z);
      if (lv === 2) { for (const [x, z] of [[0.55, 0.55], [-0.55, 0.55], [0.55, -0.55], [-0.55, -0.55]]) add(g, cyl(0.04, 0.04, 0.95, 6), DWOOD(), x, h + 0.48, z); pyr(g, 1.6, 1.6, 0.7, h + 0.95, RED()); }
    } else if (lv === 3) {
      add(g, box(1.15, 1.2, 1.15), STONE(), 0, 0.6, 0); crenels(g, 1.15, 1.15, 1.2, DSTONE(), 0.16);
      h = 2.1;
      for (const [x, z] of [[0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45]]) add(g, cyl(0.07, 0.08, h - 1.2, 8), WOOD(), x, 1.2 + (h - 1.2) / 2, z);
      add(g, box(1.35, 0.14, 1.35), WOOD(), 0, h, 0);
      for (const [x, z, w, d] of [[0, 0.62, 1.3, 0.06], [0, -0.62, 1.3, 0.06], [0.62, 0, 0.06, 1.3], [-0.62, 0, 0.06, 1.3]]) add(g, box(w, 0.28, d), DWOOD(), x, h + 0.2, z);
      for (const [x, z] of [[0.58, 0.58], [-0.58, 0.58], [0.58, -0.58], [-0.58, -0.58]]) add(g, cyl(0.04, 0.04, 0.95, 6), DWOOD(), x, h + 0.48, z);
      pyr(g, 1.7, 1.7, 0.75, h + 0.95, RED()); door(g, 0, 0, 0.58, 0.34, 0.55);
    } else if (lv === 4) {
      h = 2.7;
      add(g, box(1.2, h, 1.2), STONE(), 0, h / 2, 0); add(g, box(1.42, 0.14, 1.42), DSTONE(), 0, h, 0); crenels(g, 1.42, 1.42, h + 0.07);
      for (const y of [0.9, 1.7]) win(g, 0, y, 0.61, 0.08, 0.3); door(g, 0, 0, 0.61, 0.36, 0.55);
      banner(g, 0.42, h - 0.1, 0.62, '#c0392b', 0.7, 0.24); flag(g, '#ffcc33', -0.55, h + 0.07, -0.55, 1.1);
    } else {
      h = 3.1;
      add(g, cyl(0.62, 0.74, h, 16), MARBLE(), 0, h / 2, 0);
      for (const y of [0.8, h - 0.5]) add(g, new THREE.TorusGeometry(0.69, 0.05, 6, 24), GOLD(), 0, y - 0.3, 0, Math.PI / 2);
      add(g, cyl(0.9, 0.85, 0.16, 18), DSTONE(), 0, h, 0); add(g, new THREE.TorusGeometry(0.9, 0.04, 6, 26), GOLD(), 0, h + 0.08, 0, Math.PI / 2);
      for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.785; add(g, cyl(0.05, 0.05, 0.95, 6), STONE(), Math.cos(a) * 0.75, h + 0.55, Math.sin(a) * 0.75); }
      add(g, cone(1.1, 1.1, 16), ROOF(), 0, h + 1.55, 0); add(g, sph(0.1, 10, 8), GOLD(), 0, h + 2.15, 0);
      for (const y of [1.2, 2.0]) win(g, 0, y, 0.7, 0.08, 0.3); door(g, 0, 0, 0.72, 0.36, 0.6);
      for (const s of [-1, 1]) banner(g, 0.42 * s, h - 0.25, 0.68, '#2456b8', 0.75, 0.22);
    }
    const a = UNITS.bow(0); a.scale.setScalar(0.55); a.position.set(0, h + 0.07, 0.1); a.rotation.y = 0.4; g.add(a);
    if (lv <= 3) for (let i = 0; i < lv; i++) add(g, sph(0.07), GOLD(), -0.15 + i * 0.15, h - 0.08, 0.69);
    return g;
  }

  // ---------- cannon ----------
  function cannon(lv, yaw) {
    const g = new THREE.Group(), gold = lv >= 5; let top;
    if (lv === 1) { add(g, cyl(0.85, 0.9, 0.1, 18), mat('#9c8a64', 0.95), 0, 0.05, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 1.2; add(g, box(0.36, 0.2, 0.22), mat('#c9b07a', 0.95), Math.cos(a) * 0.78, 0.18, Math.sin(a) * 0.78, 0, -a); } top = 0.1; }
    else if (lv === 2) { add(g, cyl(0.9, 1.0, 0.32, 24), STONE(), 0, 0.16, 0); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(g, box(0.22, 0.24, 0.2), DSTONE(), Math.cos(a) * 0.92, 0.42, Math.sin(a) * 0.92, 0, -a); } top = 0.32; }
    else {
      const r = 1.0 + (lv - 3) * 0.08, hh = 0.5 + (lv - 3) * 0.08;
      add(g, cyl(r, r + 0.12, hh, 8), lv >= 4 ? DSTONE() : STONE(), 0, hh / 2, 0);
      if (lv >= 4) add(g, cyl(r + 0.02, r + 0.02, 0.1, 8), gold ? GOLD() : STONE(), 0, hh - 0.12, 0);
      for (let i = 0; i < 16; i++) { if (i % 2) continue; const a = i / 16 * 6.283 + 0.2; add(g, box(0.26, 0.24, 0.22), STONE(), Math.cos(a) * r * 0.93, hh + 0.12, Math.sin(a) * r * 0.93, 0, -a); }
      if (lv >= 4) for (let i = 0; i < 2; i++) add(g, sph(0.12, 8, 6), mat('#222', 0.6, 0.4), -0.6 + i * 0.22, hh + 0.12, 0.55);
      top = hh;
    }
    const t = new THREE.Group(); t.position.y = top; t.rotation.y = yaw; g.add(t);
    const cheek = lv >= 4 ? mat('#3a3f48', 0.5, 0.6) : WOOD(), metal = gold ? GOLD() : lv >= 4 ? mat('#3a3f48', 0.35, 0.8) : mat('#b07a42', 0.35, 0.75);
    const n = lv >= 4 ? 2 : 1, k = 0.85 + lv * 0.09;
    for (const s of [-1, 1]) add(t, box(0.12, 0.45, 0.75), cheek, (n === 2 ? 0.52 : 0.3) * s, 0.25, 0);
    if (n === 2) add(t, box(0.12, 0.45, 0.75), cheek, 0, 0.25, 0);
    if (lv <= 2) for (const s of [-1, 1]) { add(t, cyl(0.26, 0.26, 0.08, 14), DWOOD(), 0.4 * s, 0.26, 0.05, 0, 0, Math.PI / 2); add(t, cyl(0.06, 0.06, 0.1, 8), mat('#555', 0.5, 0.5), 0.45 * s, 0.26, 0.05, 0, 0, Math.PI / 2); }
    for (let i = 0; i < n; i++) {
      const b = new THREE.Group(); b.position.set(n === 2 ? (i ? 0.26 : -0.26) : 0, 0.55, 0); b.rotation.x = -0.18; t.add(b);
      add(b, cyl(0.17 * k, 0.24 * k, 1.3 * k, 16), metal, 0, 0, 0.35, Math.PI / 2);
      for (const z of [-0.18, 0.5, 0.92]) add(b, new THREE.TorusGeometry(0.21 * k, 0.035, 8, 16), lv >= 3 ? GOLD() : mat('#5b4a3a', 0.6, 0.4), 0, 0, z * k);
      add(b, sph(0.22 * k, 12, 10), metal, 0, 0, -0.32 * k);
      add(b, cyl(0.11 * k, 0.11 * k, 0.05, 12), mat('#1a1410', 0.9), 0, 0, 1.0 * k, Math.PI / 2);
    }
    if (lv === 1) add(g, sph(0.12, 8, 6), mat('#222', 0.6, 0.4), -0.55, 0.22, 0.45);
    return g;
  }

  // ---------- barracks: swordsmen ----------
  function dummy(p, x, z) { add(p, cyl(0.05, 0.05, 1.0, 6), DWOOD(), x, 0.5, z); add(p, cyl(0.17, 0.17, 0.4, 8), THATCH(), x, 0.8, z); add(p, sph(0.12, 8, 6), CANVAS(), x, 1.1, z); add(p, box(0.6, 0.06, 0.06), DWOOD(), x, 0.82, z); }
  function rack(p, x, z) { add(p, box(0.7, 0.06, 0.06), DWOOD(), x, 0.55, z); for (let i = 0; i < 4; i++) { add(p, cyl(0.02, 0.02, 0.95, 5), WOOD(), x - 0.27 + i * 0.18, 0.48, z, 0.12, 0, 0); add(p, cone(0.04, 0.12, 5), STEEL(), x - 0.27 + i * 0.18, 0.98, z + 0.06); } }
  function barracks(lv) {
    const g = new THREE.Group(), gold = lv >= 5;
    if (lv === 1) {
      for (const [x, z, s] of [[-0.55, -0.1, 1], [0.6, 0.15, 0.85]]) { const q = grp(g, x, 0, z, 0.3 * x); add(q, cone(0.75 * s, 1.1 * s, 4), CANVAS(), 0, 0.55 * s, 0, 0, Math.PI / 4); add(q, box(0.28 * s, 0.5 * s, 0.03), DARK(), 0, 0.25 * s, 0.53 * s); add(q, cyl(0.02, 0.02, 0.35, 5), DWOOD(), 0, 1.15 * s, 0); }
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; add(g, box(0.16, 0.12, 0.14), DSTONE(), 0.05 + Math.cos(a) * 0.22, 0.06, 0.85 + Math.sin(a) * 0.22); }
      add(g, cone(0.15, 0.35, 7), glow('#ff9a3a'), 0.05, 0.2, 0.85); rack(g, -0.8, 0.75);
      flag(g, '#ffcc33', 0.6, 0.95, 0.15, 0.8);
      return g;
    }
    if (lv === 2) {
      add(g, box(2.0, 0.9, 1.4), mat('#a0703f', 0.9), 0, 0.45, 0); for (let i = 0; i < 6; i++) add(g, box(2.02, 0.03, 1.42), DWOOD(), 0, 0.12 + i * 0.15, 0);
      gable(g, 2.3, 1.75, 0.85, 0.9, THATCH()); door(g, 0, 0, 0.71); win(g, -0.6, 0.55, 0.71); win(g, 0.6, 0.55, 0.71);
      rack(g, -1.25, 0.6); flag(g, '#ffcc33', 1.05, 0.9, 0.4, 1.2);
      return g;
    }
    if (lv === 3) {
      const q = grp(g, 0, 0, 0); timber(q, 2.3, 1.0, 1.5);
      gable(g, 2.6, 1.85, 0.95, 1.0, RED()); door(g, 0, 0, 0.76); for (const x of [-0.75, 0.75]) win(g, x, 0.6, 0.76);
      dummy(g, 1.45, 0.75); rack(g, -1.45, 0.7); flag(g, '#ffcc33', 1.15, 1.0, 0.5, 1.3);
      for (let i = 0; i < 6; i++) add(g, box(0.05, 0.35, 0.05), WOOD(), -1.6 + i * 0.64, 0.18, 1.2); add(g, box(3.2, 0.05, 0.05), WOOD(), 0, 0.3, 1.2);
      return g;
    }
    const k = lv - 4, w = 2.5 + k * 0.3, d = 1.6 + k * 0.15, wh = 1.15 + k * 0.2;
    add(g, box(w + 0.3, 0.2, d + 0.3), DSTONE(), 0, 0.1, 0);
    add(g, box(w, wh, d), gold ? MARBLE() : STONE(), 0, 0.2 + wh / 2, 0);
    gable(g, w + 0.3, d + 0.4, 1.0 + k * 0.15, 0.2 + wh, gold ? ROOF() : RED());
    door(g, 0, 0.2, d / 2 + 0.01, 0.55, 0.75); for (const x of [-0.75, 0.75]) win(g, x, 0.2 + wh * 0.62, d / 2 + 0.01, 0.16, 0.3);
    for (const s of [-1, 1]) {
      if (gold) turret(g, (w / 2 + 0.1) * s, d / 2, 0.36, wh + 1.3, ROOF(), true, MARBLE());
      else { const q = grp(g, (w / 2 + 0.05) * s, 0, d / 2); add(q, box(0.7, wh + 1.0, 0.7), STONE(), 0, (wh + 1.0) / 2, 0); crenels(q, 0.7, 0.7, wh + 1.0, STONE(), 0.17); win(q, 0, wh + 0.55, 0.36, 0.07, 0.24); }
      banner(g, 0.45 * s, 0.2 + wh - 0.05, d / 2 + 0.03, gold ? '#2456b8' : '#e0b020', 0.6, 0.24);
    }
    flag(g, gold ? '#2456b8' : '#ffcc33', 0, 0.2 + wh + 1.0 + k * 0.15, 0, 1.2);
    dummy(g, w / 2 + 0.75, 0.9);
    return g;
  }

  // ---------- archery range: bowmen ----------
  function target(p, x, z, s = 1) { const q = grp(p, x, 0, z); add(q, box(0.06, 0.7 * s, 0.06), DWOOD(), -0.2 * s, 0.35 * s, -0.05, -0.25); add(q, box(0.06, 0.7 * s, 0.06), DWOOD(), 0.2 * s, 0.35 * s, -0.05, -0.25); for (const [r, c] of [[0.3, '#f4f0e6'], [0.22, '#d33'], [0.13, '#f4f0e6'], [0.06, '#d33']]) add(q, cyl(r * s, r * s, 0.04 + (0.3 - r) * 0.06, 18), mat(c, 0.7), 0, 0.55 * s, 0.02, Math.PI / 2 - 0.25); add(q, cyl(0.015, 0.015, 0.4, 4), DWOOD(), 0.05, 0.6 * s, 0.2, 1.2); }
  function hay(p, x, z) { add(p, cyl(0.22, 0.22, 0.42, 10), THATCH(), x, 0.22, z, 0, 0, Math.PI / 2); }
  function range(lv) {
    const g = new THREE.Group(), gold = lv >= 5;
    const targets = n => { for (let i = 0; i < n; i++) target(g, -1.1 + i * (2.2 / Math.max(1, n - 1 || 1)) * (n > 1 ? 1 : 0) + (n === 1 ? 0.9 : 0), 1.15, 0.9 + lv * 0.03); };
    if (lv === 1) {
      for (const x of [-0.6, 0.6]) add(g, cyl(0.05, 0.06, 1.0, 6), WOOD(), x, 0.5, 0.35);
      add(g, box(1.5, 0.08, 1.0), THATCH(), 0, 0.82, 0, -0.35); hay(g, -0.3, -0.1); hay(g, 0.2, -0.15); hay(g, -0.05, 0.25);
      target(g, 0.9, 1.1, 0.9); add(g, cyl(0.14, 0.12, 0.45, 8), WOOD(), -0.85, 0.22, 0.6);
      return g;
    }
    if (lv === 2) {
      for (const [x, z] of [[-0.9, 0.55], [0.9, 0.55], [-0.9, -0.55], [0.9, -0.55]]) add(g, cyl(0.06, 0.07, 1.1, 6), WOOD(), x, 0.55, z);
      gable(g, 2.2, 1.6, 0.7, 1.1, GREEN()); add(g, box(1.9, 0.08, 1.2), WOOD(), 0, 0.04, 0);
      hay(g, -0.4, -0.2); add(g, cyl(0.14, 0.12, 0.45, 8), WOOD(), 0.4, 0.22, -0.2);
      target(g, -0.6, 1.25, 0.95); target(g, 0.6, 1.25, 0.95);
      return g;
    }
    if (lv === 3) {
      const q = grp(g, -0.2, 0, -0.1); timber(q, 2.0, 0.95, 1.3); gable(g, 2.3, 1.65, 0.85, 0.95, GREEN(), -0.2, -0.1); door(g, -0.2, 0, 0.56); win(g, -0.85, 0.55, 0.56); win(g, 0.45, 0.55, 0.56);
      for (const [x, z] of [[1.15, 0.05], [1.55, 0.05], [1.15, -0.35], [1.55, -0.35]]) add(g, cyl(0.04, 0.05, 1.7, 6), WOOD(), x, 0.85, z);
      add(g, box(0.6, 0.08, 0.6), WOOD(), 1.35, 1.7, -0.15); pyr(g, 0.8, 0.8, 0.45, 1.74, GREEN(), 1.35, -0.15);
      for (let i = 0; i < 3; i++) target(g, -1.0 + i * 0.9, 1.25, 0.95);
      return g;
    }
    const k = lv - 4, w = 2.2 + k * 0.3, d = 1.4 + k * 0.1, wh = 1.05 + k * 0.15;
    add(g, box(w + 0.3, 0.18, d + 0.3), DSTONE(), -0.25, 0.09, -0.1);
    add(g, box(w, wh, d), gold ? MARBLE() : STONE(), -0.25, 0.18 + wh / 2, -0.1);
    gable(g, w + 0.3, d + 0.4, 0.9, 0.18 + wh, GREEN(), -0.25, -0.1); door(g, -0.25, 0.18, d / 2 - 0.09, 0.45, 0.65);
    for (const x of [-0.95, 0.45]) win(g, x, 0.18 + wh * 0.6, d / 2 - 0.09);
    if (gold) { for (const s of [-1, 1]) turret(g, -0.25 + (w / 2 + 0.05) * s, -0.1 - d / 2, 0.36, wh + 1.4, GREEN(), true, MARBLE()); for (const s of [-1, 1]) banner(g, -0.25 + 0.5 * s, 0.18 + wh - 0.05, d / 2 - 0.07, '#3f7a2e', 0.6, 0.24); }
    else { const q = grp(g, 1.25, 0, -0.35); add(q, box(0.75, 2.4, 0.75), STONE(), 0, 1.2, 0); crenels(q, 0.75, 0.75, 2.4, STONE(), 0.17); win(q, 0, 1.6, 0.38, 0.07, 0.26); banner(g, -0.25, 0.18 + wh - 0.05, d / 2 - 0.07, '#3f7a2e', 0.55, 0.24); }
    for (let i = 0; i < 3 + k; i++) target(g, -1.25 + i * (2.6 / (2 + k)), 1.3, 1.0);
    return g;
  }

  // ---------- knight hall ----------
  function hall(lv) {
    const g = new THREE.Group(), gold = lv >= 5, blue = '#2456b8';
    if (lv === 1) {
      add(g, box(2.0, 0.75, 1.3), STONE(), 0, 0.375, 0); gable(g, 2.25, 1.6, 0.7, 0.75, DWOOD());
      add(g, box(0.7, 0.55, 0.05), DARK(), -0.45, 0.28, 0.66); door(g, 0.45, 0, 0.66, 0.36, 0.55); shieldSign(g, 0.45, 1.0, 0.68, blue);
      add(g, box(1.0, 0.05, 0.05), DWOOD(), 0, 0.5, 1.05); for (const x of [-0.5, 0.5]) add(g, box(0.06, 0.55, 0.06), DWOOD(), x, 0.27, 1.05); hay(g, 1.25, 0.4);
      return g;
    }
    const k = lv - 2, w = 2.2 + k * 0.15, d = 1.45 + k * 0.08, wh = 1.0 + k * 0.18, wm = gold ? MARBLE() : STONE();
    add(g, box(w + 0.3, 0.18, d + 0.3), DSTONE(), 0, 0.09, 0); add(g, box(w, wh, d), wm, 0, 0.18 + wh / 2, 0);
    gable(g, w + 0.3, d + 0.4, 0.95 + k * 0.1, 0.18 + wh, gold ? ROOF() : SLATE());
    door(g, 0, 0.18, d / 2 + 0.01, 0.55, 0.75);
    for (const s of [-1, 1]) shieldSign(g, 0.72 * s, 0.18 + wh * 0.62, d / 2 + 0.03, lv >= 4 ? (s < 0 ? blue : '#c0392b') : blue);
    if (lv >= 3) { const q = grp(g, -w / 2 - 0.1, 0, -d / 2 + 0.15); const th = wh + 1.2 + k * 0.25; if (lv >= 4) turret(q, 0, 0, 0.42, th, gold ? ROOF() : SLATE(), gold, wm); else { add(q, box(0.85, th, 0.85), wm, 0, th / 2, 0); crenels(q, 0.85, 0.85, th, wm, 0.18); win(q, 0, th - 0.5, 0.43, 0.08, 0.26); flag(q, blue, 0, th, 0, 1.0); } }
    if (lv >= 4) turret(g, w / 2 + 0.1, -d / 2 + 0.15, 0.36, wh + 1.0 + k * 0.2, gold ? ROOF() : SLATE(), gold, wm);
    if (lv >= 3) banner(g, 0, 0.18 + wh + 0.55, d / 2 + 0.13, blue, 0.5, 0.26);
    if (lv >= 4) { for (let i = 0; i < 3; i++) add(g, cyl(0.025, 0.035, 1.5, 6), lv >= 5 ? GOLD() : WOOD(), w / 2 + 0.55 + i * 0.12, 0.75, 0.55, 0.12, 0, 0); add(g, box(0.5, 0.06, 0.06), DWOOD(), w / 2 + 0.67, 0.9, 0.6); }
    if (gold) { add(g, cyl(0.32, 0.38, 0.5, 12), MARBLE(), -1.35, 0.25, 1.05); add(g, new THREE.TorusGeometry(0.34, 0.04, 6, 18), GOLD(), -1.35, 0.48, 1.05, Math.PI / 2); const kn = UNITS.knight(0); kn.scale.setScalar(0.62); kn.position.set(-1.35, 0.5, 1.05); kn.rotation.y = 0.5; kn.traverse(o => { if (o.isMesh) o.material = GOLDS(); }); g.add(kn); }
    return g;
  }

  // ---------- mage guild ----------
  function guild(lv) {
    const g = new THREE.Group(), gold = lv >= 5, h = 0.9 + lv * 0.4, r = 0.62 + lv * 0.03, wm = lv >= 4 ? MARBLE() : STONE();
    if (lv >= 2) add(g, cyl(r + 0.2, r + 0.28, 0.2, 18), DSTONE(), 0, 0.1, 0);
    add(g, cyl(r, r + 0.08, h, 18), wm, 0, h / 2, 0);
    add(g, cyl(r + 0.1, r + 0.1, 0.1, 18), gold ? GOLD() : DSTONE(), 0, h, 0);
    add(g, cone(r + 0.25, 0.9 + lv * 0.18, 18), PURPLE(), 0, h + (0.9 + lv * 0.18) / 2 + 0.05, 0, 0.12, 0, 0);
    const tip = h + 0.9 + lv * 0.18;
    add(g, new THREE.OctahedronGeometry(0.14 + lv * 0.03), glow('#8fe8ff'), 0.06, tip + 0.15, -0.05, 0, 0.3, 0, [0.8, 1.4, 0.8]);
    door(g, 0, lv >= 2 ? 0.2 : 0, r + 0.06, 0.34, 0.55); for (let i = 0; i < Math.min(3, lv); i++) add(g, box(0.18, 0.26, 0.04), glow('#8fe8ff'), 0, h * 0.45 + i * 0.5, r + 0.04);
    if (lv >= 3) { const sh = h * 0.65; add(g, cyl(0.3, 0.34, sh, 12), wm, -r - 0.25, sh / 2, -0.2); add(g, cone(0.42, 0.7, 12), PURPLE(), -r - 0.25, sh + 0.35, -0.2); }
    if (lv >= 4) { const sh = h * 0.55; add(g, cyl(0.26, 0.3, sh, 12), wm, r + 0.25, sh / 2, -0.25); add(g, cone(0.38, 0.6, 12), PURPLE(), r + 0.25, sh + 0.3, -0.25); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.4; add(g, new THREE.OctahedronGeometry(0.1), glow('#c9a2ff'), Math.cos(a) * (r + 0.45), h * 0.8 + (i % 2) * 0.25, Math.sin(a) * (r + 0.45), 0, 0, 0, [0.7, 1.4, 0.7]); } }
    if (gold) { for (const [y, rr, tilt] of [[h * 0.7, r + 0.55, 0.25], [h * 0.95, r + 0.45, -0.3]]) add(g, new THREE.TorusGeometry(rr, 0.035, 6, 30), GOLD(), 0, y, 0, Math.PI / 2 + tilt, 0, tilt); add(g, sph(0.09), GOLD(), 0, tip + 0.5, 0); }
    return g;
  }

  // ---------- frost tower ----------
  function frost(lv) {
    const g = new THREE.Group(), ice = glow('#9fe6ff'), ice2 = mat('#c9f2ff', 0.1, 0.2);
    const h = [0.45, 1.1, 1.6, 2.0, 2.4][lv - 1];
    if (lv >= 5) add(g, cyl(1.0, 1.05, 0.1, 18), mat('#eef6fb', 0.8), 0, 0.05, 0);
    if (lv === 1) add(g, cyl(0.5, 0.6, h, 9), DSTONE(), 0, h / 2, 0);
    else { add(g, cyl(0.5, 0.68, h, 6), mat('#b8c6d6', 0.85), 0, h / 2, 0); add(g, cyl(0.68, 0.68, 0.15, 6), mat('#9fb0c4', 0.85), 0, h, 0); }
    if (lv >= 3) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; add(g, box(0.16, 0.18, 0.16), mat('#9fb0c4', 0.85), Math.cos(a) * 0.62, h + 0.16, Math.sin(a) * 0.62, 0, -a); }
    add(g, new THREE.OctahedronGeometry(0.4 + lv * 0.06), ice, 0, h + 0.55 + lv * 0.05, 0, 0, 0.4, 0, [0.8, 1.5, 0.8]);
    if (lv >= 3) for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.4; add(g, new THREE.OctahedronGeometry(0.14), ice2, Math.cos(a) * 0.5, h + 0.28, Math.sin(a) * 0.5, 0, 0, 0, [0.7, 1.6, 0.7]); }
    if (lv >= 4) for (const s of [-1, 1]) { const sh = h * 0.7; add(g, cyl(0.2, 0.28, sh, 6), mat('#b8c6d6', 0.85), 0.72 * s, sh / 2, -0.2); add(g, new THREE.OctahedronGeometry(0.22), ice, 0.72 * s, sh + 0.28, -0.2, 0, 0, 0, [0.7, 1.6, 0.7]); }
    if (lv >= 5) { add(g, new THREE.TorusGeometry(0.9, 0.05, 6, 28), ice, 0, h + 0.7, 0, Math.PI / 2 + 0.2); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; add(g, new THREE.OctahedronGeometry(0.09), ice2, Math.cos(a) * 0.9, h + 0.7 + Math.sin(a) * 0.18, Math.sin(a) * 0.9, 0, 0, 0, [0.7, 1.5, 0.7]); } for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.3; add(g, new THREE.OctahedronGeometry(0.12), ice2, Math.cos(a) * 0.95, 0.12, Math.sin(a) * 0.95, 0, 0, 0, [0.8, 1.6, 0.8]); } }
    return g;
  }

  // ---------- healing shrine ----------
  function shrine(lv) {
    const g = new THREE.Group(), gold = lv >= 5, wm = lv >= 4 ? MARBLE() : STONE(), gem = glow('#7dff9a');
    const steps = Math.min(3, lv); for (let i = 0; i < steps; i++) add(g, cyl(1.05 - i * 0.15 + lv * 0.04, 1.1 - i * 0.15 + lv * 0.04, 0.16, 24), i % 2 ? wm : DSTONE(), 0, 0.08 + i * 0.16, 0);
    const base = steps * 0.16;
    if (lv === 1) { add(g, box(0.5, 0.45, 0.4), STONE(), 0, base + 0.22, 0); add(g, new THREE.OctahedronGeometry(0.2), gem, 0, base + 0.75, 0, 0, 0.3, 0, [0.8, 1.3, 0.8]); for (const s of [-1, 1]) add(g, cone(0.08, 0.2, 6), glow('#ffb347'), 0.55 * s, base + 0.12, 0.3); return g; }
    const n = lv >= 4 ? 8 : lv >= 3 ? 6 : 4, pr = 0.72 + lv * 0.03, ph = 0.9 + lv * 0.15;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.4; add(g, cyl(0.08, 0.1, ph, 10), wm, Math.cos(a) * pr, base + ph / 2, Math.sin(a) * pr); add(g, box(0.22, 0.08, 0.22), wm, Math.cos(a) * pr, base + ph, Math.sin(a) * pr); }
    add(g, cyl(0.25, 0.3, 0.4, 10), wm, 0, base + 0.2, 0);
    const top = base + ph + 0.04;
    if (lv >= 3) add(g, cyl(pr + 0.18, pr + 0.18, 0.12, 24), lv >= 3 ? (gold ? GOLD() : wm) : wm, 0, top + 0.06, 0);
    if (lv >= 4) { add(g, sph(pr + 0.12, 20, 10, 0, 6.283, 0, 1.57), gold ? GOLDS() : wm, 0, top + 0.1, 0); }
    else if (lv === 3) add(g, new THREE.TorusGeometry(pr * 0.7, 0.05, 8, 24), GOLD(), 0, top + 0.4, 0, Math.PI / 2);
    const gy = lv >= 4 ? top + pr + 0.55 : base + 0.75;
    add(g, new THREE.OctahedronGeometry(0.22 + lv * 0.04), gem, 0, gy, 0, 0, 0.3, 0, [0.8, 1.3, 0.8]);
    if (lv >= 4) { add(g, new THREE.OctahedronGeometry(0.16), gem, 0, base + 0.6, 0, 0, 0.3, 0, [0.8, 1.3, 0.8]); }
    if (gold) for (const s of [-1, 1]) { add(g, cyl(0.1, 0.14, 0.6, 8), GOLD(), 1.25 * s, 0.3, 0.55); add(g, cone(0.12, 0.3, 7), glow('#ffb347'), 1.25 * s, 0.75, 0.55); }
    return g;
  }

  // ---------- gold mine ----------
  function mine(lv) {
    const g = new THREE.Group(), gold = lv >= 5, sc = 0.9 + lv * 0.06;
    for (const [x, z, r, c] of [[-0.4, -0.25, 0.7, '#7d7a73'], [0.3, -0.45, 0.62, '#958f86'], [-0.05, -0.7, 0.58, '#a9a398']]) add(g, new THREE.DodecahedronGeometry(r * sc), mat(c, 0.95), x * sc, r * sc * 0.5, z * sc, 0, x * 3, 0, [1, 0.8, 1]);
    for (let i = 0; i < 3 + lv * 2; i++) add(g, new THREE.OctahedronGeometry(0.07 + lv * 0.012), gold ? glow('#ffcf3a') : mat('#ffcf3a', 0.25, 0.9), Math.cos(i * 2.1) * 0.55 * sc - 0.05, 0.3 + (i % 4) * 0.17, -0.3 + Math.sin(i * 2.1) * 0.3);
    const cart = (x, z, full) => { add(g, box(0.55, 0.3, 0.38), WOOD(), x, 0.3, z); if (full) add(g, sph(0.2, 12, 8, 0, 6.283, 0, 1.57), mat('#ffcf3a', 0.25, 0.9), x, 0.45, z, 0, 0, 0, [1.2, 0.6, 0.85]); for (const dx of [-0.18, 0.18]) add(g, cyl(0.1, 0.1, 0.42, 10), mat('#333', 0.6, 0.4), x + dx, 0.11, z, Math.PI / 2); };
    if (lv === 1) { cart(0.75, 0.45, 1); add(g, cyl(0.025, 0.025, 0.7, 5), WOOD(), -0.6, 0.35, 0.5, 0, 0, 0.6); add(g, box(0.4, 0.05, 0.05), STEEL(), -0.78, 0.66, 0.5, 0, 0, 0.6); return g; }
    // timber entrance
    add(g, box(0.62, 0.62, 0.05), DARK(), -0.1, 0.31, 0.15); for (const x of [-0.45, 0.25]) add(g, box(0.12, 0.8, 0.12), DWOOD(), x, 0.4, 0.2); add(g, box(0.85, 0.12, 0.16), DWOOD(), -0.1, 0.82, 0.2);
    cart(0.8, 0.55, lv >= 3);
    if (lv >= 3) { for (const dz of [-0.12, 0.12]) add(g, box(1.6, 0.03, 0.04), mat('#6a6a6a', 0.5, 0.6), 0.35, 0.02, 0.55 + dz); for (let i = 0; i < 6; i++) add(g, box(0.06, 0.03, 0.36), DWOOD(), -0.4 + i * 0.3, 0.01, 0.55); add(g, cyl(0.06, 0.06, 0.14, 8), glow('#ffcf6a'), 0.25, 0.75, 0.3); }
    if (lv >= 4) { const q = grp(g, -0.85, 0, 0.35); for (const s of [-1, 1]) add(q, box(0.09, 1.9, 0.09), WOOD(), 0.35 * s, 0.9, 0, 0, 0, -0.18 * s); add(q, box(0.9, 0.08, 0.08), WOOD(), 0, 1.0, 0); add(q, new THREE.TorusGeometry(0.28, 0.04, 6, 18), DWOOD(), 0, 1.85, 0.06); for (let i = 0; i < 4; i++) add(q, box(0.04, 0.5, 0.03), DWOOD(), 0, 1.85, 0.06, 0, 0, i * 0.785); }
    if (gold) { const q = grp(g, 0.95, 0, -0.35); add(q, box(0.7, 0.6, 0.6), STONE(), 0, 0.3, 0); pyr(q, 0.9, 0.8, 0.45, 0.6, RED()); door(q, 0, 0, 0.31, 0.22, 0.36); flag(g, '#ffcc33', 1.25, 1.0, -0.55, 0.9); }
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
      : kind === 'range' ? range(lv) : kind === 'hall' ? hall(lv) : kind === 'guild' ? guild(lv) : kind === 'frost' ? frost(lv) : kind === 'shrine' ? shrine(lv) : kind === 'camp' ? camp() : mine(lv));
    if (!artModel(kind, lv)) g.rotation.y += YAW[kind] || 0;
    return shoot(g, BOX[kind], s);
  }
  // size each building's picture to fit its tallest level, plus room for its shadow
  function measure(kind) {
    let x0 = 0, x1 = 0, y0 = 0, y1 = 0, hmax = 0;
    const lvs = kind === 'camp' ? [1] : [1, 2, 3, 4, 5], yaws = kind === 'cannon' ? [0, 1.57, 3.14, 4.71] : [0];
    for (const lv of lvs) for (const yaw of yaws) {
      const g = kind === 'castle' ? castle(lv) : kind === 'archer' ? tower(lv) : kind === 'cannon' ? cannon(lv, yaw) : kind === 'barracks' ? barracks(lv) : kind === 'range' ? range(lv) : kind === 'hall' ? hall(lv) : kind === 'guild' ? guild(lv) : kind === 'frost' ? frost(lv) : kind === 'shrine' ? shrine(lv) : kind === 'camp' ? camp() : mine(lv);
      g.rotation.y += YAW[kind] || 0; g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g); let t = 0;
      for (const X of [b.min.x, b.max.x]) for (const Y of [b.min.y, b.max.y]) for (const Z of [b.min.z, b.max.z]) { const sy = -(Y * Math.cos(EL) - Z * Math.sin(EL)) * P; x0 = Math.min(x0, X * P); x1 = Math.max(x1, X * P); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); t = Math.min(t, sy); }
      hmax = Math.max(hmax, b.max.y); TOP[kind + lv] = Math.max(TOP[kind + lv] || 0, Math.round(-t));
      g.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
    }
    BOX[kind] = [Math.floor(x0) - 4, Math.ceil(x1 + hmax * 0.5 * P) + 4, Math.floor(y0) - 6, Math.ceil(y1) + 6];
  }
  if (!Object.keys(ARTN).length) for (const k of ['castle', 'archer', 'cannon', 'barracks', 'range', 'hall', 'guild', 'frost', 'shrine', 'mine', 'camp']) measure(k);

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
  return { ready, top: (k, lv) => TOP[k + Math.min(5, lv)], unit, bld, prop, BOX, PROPBOX: { tree: [-34, 34, -92, 18], rock: [-50, 50, -60, 24] } };
}
