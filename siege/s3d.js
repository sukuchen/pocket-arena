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

  // ---------- soldiers: cool anime style, lean and tall, sharp swept hair, narrow intense eyes, facing +z ----------
  // frames: 0 standing, 1 mid stride, 2 attacking, 3 fallen
  const UP = new THREE.Vector3(0, 1, 0), BC = new Map(), basic = c => { let m = BC.get(c); if (!m) { m = new THREE.MeshBasicMaterial({ color: c }); BC.set(c, m); } return m; };
  const SKINA = '#f6d2b8', HAND = -0.47;
  // ---------- painted anime faces ----------
  // the head: a round skull that narrows into a pointed chin; f.jaw is how narrow, f.chin how long
  function sculpt(geo, f) {
    const a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const t = Math.min(1, Math.max(0, (0.03 - y) / 0.23));
      if (t > 0) { const n = 1 - (f.jaw ?? 0.4) * Math.pow(t, 1.4); x *= n; z *= 1 - 0.18 * t * t; y -= (f.chin ?? 1) * 0.045 * t * t; if (z > 0) z += 0.02 * t * t * (f.chin ?? 1); }
      if (y > 0.05) x *= 1 + (f.crown ?? 0.03) * Math.min(1, (y - 0.05) / 0.1);
      a.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals(); return geo;
  }
  // features are drawn in head units: x right, y up, the eyes' line at y = 0, the face 0.2 wide each side
  const FACES = new Map();
  function faceMat(f, mood, shut) {
    const key = JSON.stringify([f, mood, shut]); let m = FACES.get(key); if (m) return m;
    const W = 512, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.setTransform(W / 1.8 / 0.2, 0, 0, -H / 1.75 / 0.2, W / 2, (Math.PI / 2 - 0.75) / 1.75 * H);
    paintFace(g, f, mood, shut);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    m = new THREE.MeshBasicMaterial({ map: tx, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }); FACES.set(key, m); return m;
  }
  function paintFace(g, f, mood, shut) {
    const ink = f.ink || '#1c1216', line = f.line || '#a8665a', angry = mood === 'angry' || mood === 'fierce' || mood === 'snarl';
    const w = f.eyeW ?? 0.1, h = (f.eyeH ?? 0.05) * (angry ? 0.85 : 1), gap = f.gap ?? 0.078, sl = f.slant ?? 0.1;
    const stroke = (lw, col, fn) => { g.beginPath(); fn(); g.lineWidth = lw; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
    for (const s of [-1, 1]) {
      const ex = gap * s, ey = f.eyeY ?? 0, ix = ex - s * w * 0.48, iy = ey - h * 0.15, ox = ex + s * w * 0.52, oy = ey + sl * w;
      const top = () => { g.moveTo(ix, iy); g.bezierCurveTo(ix + s * w * 0.22, ey + h * (f.lidArc ?? 0.95), ox - s * w * 0.25, ey + h * 0.85 + sl * w * 0.5, ox, oy); };
      const eye = () => { top(); g.bezierCurveTo(ox - s * w * 0.15, ey - h * (f.under ?? 0.75), ix + s * w * 0.2, ey - h * 0.8, ix, iy); g.closePath(); };
      if (shut) { stroke(0.01, ink, () => { g.moveTo(ix, iy); g.quadraticCurveTo(ex, ey - h * 0.45, ox, oy - h * 0.2); }); }
      else {
        g.save(); g.beginPath(); eye(); g.fillStyle = f.white || '#fbf8f6'; g.fill(); g.clip();
        const ir = w * (f.iris ?? 0.3), icx = ex + s * w * (f.look ?? 0.03), icy = ey + h * 0.02, iry = ir * (f.irisTall ?? 1.25);
        const gr = g.createLinearGradient(0, icy + iry, 0, icy - iry); gr.addColorStop(0, f.eye1); gr.addColorStop(0.55, f.eye2); gr.addColorStop(1, f.eye3 || f.eye2);
        g.beginPath(); g.ellipse(icx, icy, ir, iry, 0, 0, 6.283); g.fillStyle = gr; g.fill(); g.lineWidth = 0.004; g.strokeStyle = f.ring || ink; g.stroke();
        if (f.slitPupil) { g.beginPath(); g.ellipse(icx, icy, ir * 0.16, iry * 0.75, 0, 0, 6.283); g.fillStyle = '#0a0406'; g.fill(); }
        else { g.beginPath(); g.ellipse(icx, icy + iry * 0.05, ir * 0.42, iry * 0.48, 0, 0, 6.283); g.fillStyle = f.pupil || '#120a10'; g.fill(); }
        g.globalAlpha = 0.35; g.beginPath(); g.rect(ex - w, ey + h * 0.25, w * 2, h); g.fillStyle = '#4a3a50'; g.fill(); g.globalAlpha = 1; // the lid's shadow
        g.beginPath(); g.ellipse(icx - ir * 0.38, icy + iry * 0.32, ir * 0.3, iry * 0.24, -0.4, 0, 6.283); g.fillStyle = '#ffffff'; g.fill();
        g.beginPath(); g.ellipse(icx + ir * 0.42, icy - iry * 0.42, ir * 0.12, iry * 0.1, 0, 0, 6.283); g.fill();
        g.restore();
        stroke(f.lidW ?? 0.011, ink, top);
        g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + s * w * 0.2, oy + h * 0.35); g.lineTo(ox - s * w * 0.12, oy + h * 0.12); g.closePath(); g.fillStyle = ink; g.fill(); // the outer lash flick
        stroke(0.0035, ink, () => { g.moveTo(ox - s * w * 0.05, oy - h * 0.25); g.bezierCurveTo(ox - s * w * 0.2, ey - h * 0.85, ex, ey - h * 0.9, ex - s * w * 0.1, ey - h * 0.82); });
        if (f.crease !== false) stroke(0.0028, line, () => { g.moveTo(ix + s * w * 0.25, ey + h * 1.25); g.quadraticCurveTo(ex, ey + h * 1.6 + sl * w * 0.4, ox - s * w * 0.1, oy + h * 0.6); });
      }
      // brows: tapered, thick at the inner end
      const by = (f.browY ?? 0.1) - (angry ? 0.012 : 0), bt = (f.browTilt ?? 0.15) + (angry ? 0.35 : mood === 'sly' ? 0.15 : 0), bw = f.browW ?? 0.012;
      const bi = [ex - s * w * 0.42, by - 0.01 - bt * 0.03], bo = [ex + s * w * 0.68, by + 0.034 - (f.browArc ?? 0) * 0.004];
      g.beginPath(); g.moveTo(bi[0], bi[1] + bw); g.quadraticCurveTo(ex + s * w * 0.1, by + 0.02 + bw * 0.6, bo[0], bo[1]); g.quadraticCurveTo(ex + s * w * 0.12, by + 0.01, bi[0], bi[1]); g.closePath(); g.fillStyle = f.brow || ink; g.fill();
      if (f.mark && s === f.mark.side) { g.globalAlpha = 0.85; g.fillStyle = f.mark.col; g.beginPath(); g.ellipse(ex + s * 0.02, by + 0.03, 0.03, 0.018, 0.3 * s, 0, 6.283); g.fill(); g.globalAlpha = 1; }
      if (f.blush) { g.globalAlpha = 0.25; g.fillStyle = '#ff6a7a'; g.beginPath(); g.ellipse(ex + s * 0.02, ey - 0.06, 0.035, 0.012, 0, 0, 6.283); g.fill(); g.globalAlpha = 1; }
    }
    if (f.shade) { // a soft shadow down the far cheek and under the cheekbone
      const gr = g.createRadialGradient(0.16, -0.09, 0.01, 0.16, -0.09, 0.09); gr.addColorStop(0, 'rgba(150,80,70,0.28)'); gr.addColorStop(1, 'rgba(150,80,70,0)'); g.fillStyle = gr; g.fillRect(0.04, -0.22, 0.2, 0.2);
      g.globalAlpha = 0.22; g.strokeStyle = '#a05a50'; g.lineWidth = 0.004; g.beginPath(); g.moveTo(0.13, -0.05); g.quadraticCurveTo(0.12, -0.1, 0.08, -0.13); g.stroke(); g.globalAlpha = 1;
    }
    // nose: a single shadow line, light comes from the left
    stroke(0.0045, line, () => { g.moveTo(0.012, -0.03); g.quadraticCurveTo(0.018, -0.055, 0.006, -0.07); });
    // mouth
    const my = f.mouthY ?? -0.118;
    if (shut) stroke(0.004, line, () => { g.moveTo(-0.022, my); g.lineTo(0.022, my - 0.003); });
    else if (mood === 'fierce' || mood === 'snarl') {
      g.beginPath(); g.moveTo(-0.034, my + 0.006); g.quadraticCurveTo(0, my + 0.014, 0.036, my + 0.008); g.quadraticCurveTo(0.02, my - 0.036, -0.004, my - 0.034); g.quadraticCurveTo(-0.026, my - 0.03, -0.034, my + 0.006); g.fillStyle = '#5a1420'; g.fill();
      g.beginPath(); g.moveTo(-0.03, my + 0.004); g.quadraticCurveTo(0, my + 0.011, 0.032, my + 0.006); g.lineTo(0.03, my - 0.002); g.quadraticCurveTo(0, my + 0.003, -0.028, my - 0.003); g.fillStyle = '#ffffff'; g.fill();
      g.beginPath(); g.ellipse(0.002, my - 0.024, 0.014, 0.006, 0, 0, 6.283); g.fillStyle = '#c0505a'; g.fill();
      stroke(0.004, ink, () => { g.moveTo(-0.036, my + 0.006); g.quadraticCurveTo(0, my + 0.015, 0.038, my + 0.008); });
    } else if (mood === 'grin') {
      stroke(0.005, ink, () => { g.moveTo(-0.03, my + 0.001); g.quadraticCurveTo(0.004, my - 0.01, 0.036, my + 0.012); }); stroke(0.004, ink, () => { g.moveTo(0.036, my + 0.012); g.lineTo(0.042, my + 0.016); });
      stroke(0.003, line, () => { g.moveTo(-0.01, my - 0.018); g.lineTo(0.012, my - 0.018); });
    } else if (mood === 'angry') stroke(0.0045, ink, () => { g.moveTo(-0.026, my - 0.004); g.quadraticCurveTo(0, my + 0.006, 0.026, my - 0.004); });
    else if (mood === 'sly') stroke(0.0045, ink, () => { g.moveTo(-0.02, my); g.quadraticCurveTo(0.01, my - 0.006, 0.03, my + 0.012); });
    else stroke(0.004, ink, () => { g.moveTo(-0.022, my); g.quadraticCurveTo(0, my - 0.006, 0.024, my + 0.002); });
  }
  function figure(o, frame) {
    const g = new THREE.Group(), body = mat(o.body, o.metal ? 0.4 : 0.7, o.metal || 0), dark = mat(o.dark, 0.75), stride = frame === 1 ? 0.5 : frame === 2 ? 0.35 : 0;
    const skin = mat(o.skin || SKINA, 0.65), coat = mat(o.coat || o.body, 0.75);
    if (frame === 2) { o = Object.assign({}, o, { armR: o.atkR ?? (o.armR ?? -0.2) - 0.75, armL: o.atkL ?? o.armL }); g.rotation.x = 0.14; }
    for (const s of [-1, 1]) { const leg = limb(g, 0.38, 0.068, dark, 0.095 * s, 0.6, 0, stride * s, 0); add(leg, box(0.13, 0.16, 0.24), mat(o.boot || '#221a1c', 0.6), 0, -0.48, 0.03); }
    add(g, cap(0.175, 0.3), body, 0, 1.0, 0, 0, 0, 0, [1.05, 1, 0.8]);
    if (!o.robe) { // long coat tails, open at the front
      for (const s of [-1, 1]) add(g, box(0.17, 0.5, 0.05), coat, 0.1 * s, 0.56, -0.13, 0.1 + stride * 0.15, 0, 0.1 * s);
      add(g, box(0.36, 0.48, 0.04), coat, 0, 0.56, -0.15, 0.12);
      for (const s of [-1, 1]) add(g, box(0.06, 0.42, 0.24), coat, 0.18 * s, 0.6, -0.02, 0, 0, 0.12 * s);
    }
    add(g, new THREE.TorusGeometry(0.175, 0.03, 8, 20), mat(o.belt || '#2a1e1a', 0.6), 0, 0.8, 0, Math.PI / 2, 0, 0, [1.05, 0.8, 1]);
    add(g, cyl(0.055, 0.065, 0.14, 8), skin, 0, 1.3, 0.01);
    add(g, cyl(0.12, 0.16, 0.14, 12, 1, true), mat(o.collar || o.coat || o.body, 0.7), 0, 1.3, -0.01); // high collar
    for (const s of [-1, 1]) add(g, sph(o.pad ? 0.095 : 0.07), o.pad ? mat(o.pad, 0.4, 0.6) : coat, 0.21 * s, 1.21, 0);
    const armR = limb(g, 0.36, 0.052, o.bareArms ? skin : coat, -0.25, 1.2, 0, o.armR ?? -0.2 - stride * 0.4, -0.15);
    const armL = limb(g, 0.36, 0.052, o.bareArms ? skin : coat, 0.25, 1.2, 0, o.armL ?? 0.15 + stride * 0.4, 0.15);
    const hand = o.glove ? mat(o.glove, 0.6) : skin; add(armR, sph(0.055), hand, 0, HAND, 0); add(armL, sph(0.055), hand, 0, HAND, 0);
    const head = new THREE.Group(); head.position.set(0, 1.62, 0.02); head.scale.setScalar(1.36); head.rotation.x = -0.2; g.add(head);
    if (o.fx) { // a sculpted head with a painted face
      add(head, sculpt(sph(0.2, 36, 28), o.fx), skin, 0, 0.01, 0);
      add(head, sculpt(new THREE.SphereGeometry(0.2025, 56, 40, Math.PI / 2 - 0.9, 1.8, 0.75, 1.75), o.fx), faceMat(o.fx, o.face || 'calm', frame === 3), 0, 0.01, 0);
    } else {
      add(head, sph(0.2, 22, 16), skin, 0, 0.01, 0, 0, 0, 0, [0.95, 1, 0.95]);
      add(head, cone(0.16, 0.17, 14), skin, 0, -0.13, 0.025, Math.PI, 0, 0, [0.95, 1, 0.85]); // the sharp jaw
      face(head, o.face || 'calm', frame === 3, o);
    }
    if (o.mask) { add(head, sph(0.205, 18, 10, 0, 6.283, 1.62, 1.1), mat(o.mask, 0.8), 0, 0.0, 0.0, 0, 0, 0, [1.04, 1.1, 1.06]); add(head, cone(0.17, 0.18, 14), mat(o.mask, 0.8), 0, -0.13, 0.03, Math.PI, 0, 0, [1.02, 1.04, 0.95]); }
    if (o.hair) hair(head, o.hair, o.style || 'up', !!(o.helm || o.hood), o.bangs ?? 1, o.hairLen ?? 1);
    if (o.helm) { const hm = mat(o.helm, 0.35, o.helmMetal ?? 0.5); add(head, sph(0.228, 18, 10, 0, 6.283, 0, 1.12), hm, 0, 0.035, 0); add(head, new THREE.TorusGeometry(0.21, 0.026, 6, 22), hm, 0, 0.035 + 0.228 * Math.cos(1.12), 0, Math.PI / 2); }
    if (o.hood) { const hm = mat(o.hood, 0.85); add(head, sph(0.24, 18, 12, Math.PI / 2 + 0.85, 6.283 - 1.7, 0, 2.2), hm, 0, 0.02, -0.01); add(head, cone(0.1, 0.22, 8), hm, 0, 0.14, -0.23, -1.1); }
    if (o.band) { add(head, new THREE.TorusGeometry(0.2, 0.022, 6, 24), mat(o.band, o.bandMetal ? 0.3 : 0.7, o.bandMetal || 0), 0, 0.125, -0.02, Math.PI / 2 - 0.3); if (o.tails) for (const s of [-1, 1]) add(head, box(0.045, 0.3, 0.015), mat(o.band, 0.7), 0.05 * s, -0.02, -0.23, 0.35, 0, 0.3 * s); }
    if (o.horns) for (const s of [-1, 1]) add(head, cone(0.045, 0.3, 8), mat('#efe6d2', 0.5), 0.16 * s, 0.24, -0.03, -0.2, 0, -0.45 * s);
    if (o.plume) add(head, cone(0.07, 0.34, 8), mat(o.plume, 0.7), 0, 0.37, -0.08, -0.5);
    if (o.cape) add(g, box(0.42, 0.95, 0.03), mat(o.cape, 0.85), 0, 0.82, -0.2, 0.12);
    if (o.scarf) { add(g, new THREE.TorusGeometry(0.11, 0.055, 8, 16), mat(o.scarf, 0.75), 0, 1.32, 0, Math.PI / 2); for (const [x, l, r] of [[0.06, 0.5, 0.45], [0.13, 0.38, 0.7]]) add(g, box(0.09, l, 0.02), mat(o.scarf, 0.75), x, 1.3 - l / 2, -0.17, 0.6 + stride * 0.3, 0, r); }
    return { g, armR, armL, head };
  }
  // hair: sharp locks, flat like blades, swept by style; long bangs fall between the eyes
  function spike(head, m, th, ph, len, r, droop = 0, sweep = 0, up = 0) {
    const n = new THREE.Vector3(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph)), d = n.clone().add(new THREE.Vector3(0, up - droop, -sweep)).normalize();
    const c = new THREE.Mesh(cone(r, len, 5), m); c.position.copy(n).multiplyScalar(0.18).addScaledVector(d, len * 0.42); c.quaternion.setFromUnitVectors(UP, d); c.rotateY(ph); c.scale.z = 0.38; head.add(c); return c;
  }
  // a lock of hair: a flat pointed blade from a (root) to b (tip), lying along the head
  const HC = new THREE.Vector3(0, 0.01, 0);
  function lock(head, m, a, b, r = 0.05, flat = 0.35) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), y = B.clone().sub(A), len = y.length(); y.normalize();
    const out = A.clone().add(B).multiplyScalar(0.5).sub(HC).normalize(), z = out.sub(y.clone().multiplyScalar(out.dot(y))).normalize(), x = new THREE.Vector3().crossVectors(y, z);
    const c = new THREE.Mesh(cone(r, len, 4), m); c.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    c.position.copy(A).add(B).multiplyScalar(0.5); c.scale.set(1, 1, flat); head.add(c); return c;
  }
  const SP = (th, ph, r) => [r * Math.sin(th) * Math.sin(ph), 0.01 + r * Math.cos(th), r * Math.sin(th) * Math.cos(ph)];
  const FR = (x, y, off = 0.018) => [x, y, Math.sqrt(Math.max(0.0004, (0.2 + off) ** 2 - x * x - (y - 0.01) ** 2))];
  // a strand of hair: a tapered ribbon that follows a curve over the head, ridged down the middle
  const HM = new Map(), hairMat = c => { let m = HM.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide, emissive: new THREE.Color(c).multiplyScalar(0.22) }); HM.set(c, m); } return m; };
  function strand(head, m, pts, w0 = 0.09, ridge = 0.18) {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), N = 14, pos = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, p = cv.getPoint(t), tg = cv.getTangent(t), n = p.clone().sub(HC).normalize(), sd = new THREE.Vector3().crossVectors(tg, n).normalize();
      const w = w0 * Math.pow(1 - t, 0.75) * (0.75 + 0.25 * Math.sin(Math.PI * Math.min(1, t * 1.6)));
      for (const k of [-1, 0, 1]) { const q = p.clone().addScaledVector(sd, k * w / 2).addScaledVector(n, k === 0 ? w * ridge : 0); pos.push(q.x, q.y, q.z); }
      if (i < N) { const o = i * 3; idx.push(o, o + 3, o + 1, o + 1, o + 3, o + 4, o + 1, o + 4, o + 2, o + 2, o + 4, o + 5); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    head.add(new THREE.Mesh(geo, m));
  }
  // a shaggy cut: smooth round crown swirling out from the back of the top, long pointed bangs
  // falling into the eyes, side locks down to the jaw, a layered nape
  function shag(head, col) {
    const m = hairMat(col), base = mat('#' + new THREE.Color(col).multiplyScalar(0.62).getHexString(), 0.6);
    add(head, sph(0.222, 22, 14, 0, 6.283, 0, 1.15), base, 0, 0.022, -0.006, 0, 0, 0, [1.05, 1.12, 1.05]);
    add(head, sph(0.222, 20, 14, Math.PI, Math.PI, 0, 1.95), base, 0, 0.01, -0.01, 0, 0, 0, [1.02, 1, 1.03]);
    const R = 0.248, W = [0, 0.04 + R * Math.cos(0.42), -R * Math.sin(0.42)];
    const thY = y => Math.acos(Math.max(-1, Math.min(1, (y - 0.01) / 0.2)));
    // bangs: over the top of the head and down the brow, ending near the eyes
    for (const [ph0, ph1, ty, w] of [[-0.5, -0.62, -0.025, 0.1], [-0.3, -0.38, 0.0, 0.1], [-0.12, -0.15, 0.03, 0.095], [0.04, 0.05, -0.035, 0.09], [0.2, 0.25, 0.035, 0.095], [0.38, 0.45, 0.01, 0.1], [0.56, 0.66, -0.025, 0.1]]) {
      const th = thY(ty); strand(head, m, [W, SP(0.2, ph0 * 0.5, R + 0.04), SP(0.75, ph0, R + 0.03), SP(th - 0.38, ph1, 0.242), SP(th, ph1 * 1.04, 0.222)], w * 1.12, 0.3);
    }
    // sides, past the ears to the jaw
    for (const s of [-1, 1]) for (const [ph, ty, w] of [[0.85, -0.02, 0.1], [1.15, -0.05, 0.11], [1.45, -0.03, 0.11], [1.8, 0.0, 0.11]]) {
      const th = thY(ty); strand(head, m, [W, SP(0.45, ph * s * 0.9, R + 0.035), SP(Math.min(1.1, th - 0.35), ph * s, R + 0.016), SP(th, ph * s * 1.04, 0.23)], w * 1.1, 0.3);
    }
    // the back and nape
    for (const ph of [2.1, -2.1, 2.45, -2.45, 2.8, -2.8, 3.14]) strand(head, m, [W, SP(0.75, ph, R + 0.025), SP(1.45, ph, R + 0.006), SP(1.95, ph * 1.02, 0.226)], 0.13, 0.3);
    // the swirl on top
    for (const ph of [0.6, -0.6, 1.4, -1.4, 2.2, -2.2, 3.0]) strand(head, m, [SP(0.2, 3.14, R + 0.035), SP(0.5, ph, R + 0.04), SP(0.95, ph * 1.05, R + 0.02)], 0.12, 0.22);
    // loose tufts standing up from the crown, and flicks out at the sides
    for (const [a, b, c, w] of [[SP(0.35, 3.0, R + 0.03), SP(0.12, 0.4, R + 0.09), [0.05, 0.36, 0.07], 0.06], [SP(0.3, 2.6, R + 0.03), SP(0.2, -0.9, R + 0.08), [-0.09, 0.33, 0.02], 0.055],
      [SP(0.35, -2.8, R + 0.03), SP(0.35, -2.2, R + 0.08), [-0.13, 0.3, -0.12], 0.05], [SP(0.3, 2.9, R + 0.03), SP(0.3, 1.9, R + 0.08), [0.16, 0.3, -0.06], 0.05]]) strand(head, m, [a, b, c], w, 0.25);
    for (const s of [-1, 1]) for (const [t0, p0, p1, len] of [[0.8, 0.9, 1.35, 0.1], [1.05, 1.3, 1.65, 0.09], [1.2, 1.75, 2.0, 0.08]]) strand(head, m, [SP(t0 - 0.35, p0 * s, R + 0.03), SP(t0, (p0 + p1) / 2 * s, R + 0.03), SP(t0 + 0.25, p1 * s, R + len)], 0.08, 0.25);
  }
  function hair(head, col, style, covered, bang = 1, hl = 1) {
    const m = mat(col, 0.45, 0.05);
    if (style === 'shag' && !covered) return shag(head, col);
    for (const [x, len, rz] of [[-0.13, 0.15, 0.35], [-0.07, 0.17, 0.15], [-0.01, 0.22, -0.05], [0.05, 0.16, 0.12], [0.1, 0.17, -0.2], [0.145, 0.14, -0.35]]) {
      const zz = Math.sqrt(Math.max(0.001, 0.0441 - x * x - 0.016)) + 0.012;
      const L = len * bang; add(head, cone(0.05, L, 4), m, x, 0.2 - L * 0.36, zz, Math.PI - 0.38, 0, rz, [1, 1, 0.4]);
    }
    for (const s of [-1, 1]) add(head, cone(0.05, 0.34, 4), m, 0.185 * s, -0.04, 0.06, Math.PI, 0, -0.08 * s, [1, 1, 0.5]);
    if (covered) return;
    add(head, sph(0.218, 20, 12, 0, 6.283, 0, 1.12), m, 0, 0.012, -0.005);
    add(head, sph(0.22, 18, 12, Math.PI, Math.PI, 0, 2.05), m, 0, 0.005, -0.01);
    const sp = (th, ph, len, r, d, sw, up) => spike(head, m, th, ph, len * hl, r, d, sw, up);
    if (style === 'up') { // swept up and back in big sharp flames
      for (const [th, ph, len] of [[0.1, 0, 0.42], [0.35, 0.45, 0.38], [0.35, -0.45, 0.38], [0.45, 1.2, 0.36], [0.45, -1.2, 0.36], [0.6, 2.0, 0.34], [0.6, -2.0, 0.34], [0.55, 3.14, 0.36], [0.95, 1.6, 0.28], [0.95, -1.6, 0.28], [1.0, 2.6, 0.3], [1.0, -2.6, 0.3], [0.3, 0, 0.36]]) sp(th, ph, len, 0.11, 0, 0.35, 0.9);
    } else if (style === 'fall') { // full, layered, the locks fall down over the brow and around the face
      add(head, sph(0.232, 20, 12, 0, 6.283, 0, 1.25), m, 0, 0.02, -0.012);
      for (const [th, ph, len, d, sw, up] of [[0.15, 3.0, 0.22, 0.1, 0.7, 0.35], [0.25, -2.6, 0.2, 0.1, 0.6, 0.3], [0.3, 2.2, 0.2, 0.2, 0.5, 0.3]]) sp(th, ph, len, 0.11, d, sw, up);
      for (const ph of [-2.8, -2.2, -1.6, -1.0, 1.0, 1.6, 2.2, 2.8, 3.14]) sp(0.75, ph, 0.32, 0.11, 2.0, 0.12, 0);
      for (const ph of [-2.5, -1.8, 1.8, 2.5, 3.14]) sp(1.25, ph, 0.32, 0.1, 2.4, 0.15, 0);
      for (const [ph, len] of [[0.12, 0.17], [0.45, 0.16], [-0.25, 0.17], [0.85, 0.24], [-0.75, 0.24]]) sp(0.5, ph, len, 0.1, 1.6, -0.1, 0);
    } else if (style === 'messy') { // tousled, locks going every way
      for (const [th, ph, len, sw, up] of [[0.2, 0.3, 0.3, 0.6, 0.2], [0.3, -0.6, 0.32, 0.4, 0.4], [0.5, 1.4, 0.3, 0.2, -0.2], [0.5, -1.5, 0.3, 0.2, -0.3], [0.7, 2.3, 0.3, 0.6, 0], [0.7, -2.3, 0.3, 0.6, 0.1], [0.6, 3.14, 0.32, 0.8, 0.2], [1.2, 2.0, 0.24, 0.3, -0.5], [1.2, -2.0, 0.24, 0.3, -0.5], [1.3, 2.9, 0.26, 0.5, -0.6]]) sp(th, ph, len, 0.1, 0, sw, up);
    } else if (style === 'sleek') { // combed back, a few long points behind
      for (const [th, ph, len] of [[0.5, 2.6, 0.34], [0.5, -2.6, 0.34], [0.7, 3.14, 0.38], [0.9, 2.2, 0.3], [0.9, -2.2, 0.3], [0.25, 0.5, 0.26], [0.25, -0.5, 0.26]]) sp(th, ph, len, 0.1, 0.1, 1.2, 0.1);
    } else if (style === 'pony') {
      for (const [th, ph, len] of [[0.3, 0.4, 0.26], [0.3, -0.4, 0.26], [0.6, 1.5, 0.24], [0.6, -1.5, 0.24]]) sp(th, ph, len, 0.1, 0, 0.8, 0.2);
      const t = grp(head, 0, 0.16, -0.21); t.rotation.x = -0.5; add(t, cone(0.08, 0.6, 6), m, 0, -0.3, 0, Math.PI, 0, 0, [1, 1, 0.6]); add(t, sph(0.04, 8, 6), mat('#c0392b', 0.6), 0, 0.01, 0);
    } else if (style === 'long') {
      add(head, sph(0.225, 16, 12), m, 0, -0.2, -0.09, 0, 0, 0, [1.02, 1.7, 0.5]);
      for (const [th, ph, len] of [[0.3, 0.4, 0.26], [0.3, -0.4, 0.26], [0.6, 1.5, 0.26], [0.6, -1.5, 0.26]]) sp(th, ph, len, 0.1, 0.2, 0.7, 0.1);
      for (const s of [-1, 1]) add(head, cone(0.055, 0.5, 4), m, 0.19 * s, -0.12, 0.07, Math.PI, 0, -0.05 * s, [1, 1, 0.5]);
    } else if (style === 'mane') {
      add(head, sph(0.225, 16, 12), m, 0, -0.22, -0.1, 0, 0, 0, [1.1, 1.8, 0.55]);
      for (const [th, ph, len] of [[0.15, 0, 0.4], [0.4, 0.8, 0.38], [0.4, -0.8, 0.38], [0.6, 2.0, 0.38], [0.6, -2.0, 0.38], [0.5, 3.14, 0.4], [1.4, 2.3, 0.36], [1.4, -2.3, 0.36], [1.7, 3.14, 0.4]]) sp(th, ph, len, 0.12, 0.3, 0.5, 0.5);
    }
  }
  // faces: narrow sharp eyes with a coloured iris and a small catch light; thin angled brows
  function face(head, mood, shut, o) {
    const ink = mat('#1e1418', 0.5), white = mat('#ffffff', 0.35), iris = mat(o.eye || '#4a3020', 0.25), pupil = mat('#120a0e', 0.3);
    const angry = mood === 'angry' || mood === 'snarl' || mood === 'fierce', sly = mood === 'sly', T = sly ? 0.5 : angry ? 0.62 : 0.78, ey = 0.0;
    for (const s of [-1, 1]) {
      const ex = 0.074 * s;
      if (shut) { for (const r of [0.7, -0.7]) add(head, box(0.06, 0.014, 0.02), ink, ex, ey, 0.19, 0, 0, r); }
      else if (o.glowEyes) { add(head, sph(0.05, 12, 8), basic(o.glowEyes), ex, ey, 0.175, 0, 0, 0.3 * s, [1.15, T * 0.6, 0.4]); add(head, box(0.11, 0.022, 0.02), ink, ex, ey + 0.03, 0.195, 0, 0, 0.35 * s); }
      else {
        add(head, sph(0.06, 14, 10), white, ex, ey, 0.168, 0, 0, 0.1 * s, [1.05, T, 0.4]);
        add(head, sph(0.043, 14, 10), iris, ex + 0.002 * s, ey - 0.004, 0.18, 0, 0, 0, [0.9, T * 1.15, 0.4]);
        add(head, sph(0.018, 10, 8), pupil, ex + 0.002 * s, ey - 0.006, 0.19, 0, 0, 0, [0.8, T * 1.3, 0.4]);
        add(head, sph(0.011, 8, 6), basic('#ffffff'), ex - 0.012, ey + 0.012, 0.198);
        add(head, box(0.13, 0.016, 0.008), ink, ex + 0.004 * s, ey + 0.05 * T, 0.19, 0, 0, (angry ? 0.42 : sly ? 0.25 : 0.2) * s);
        add(head, box(0.04, 0.012, 0.008), ink, ex + 0.07 * s, ey + 0.05 * T + 0.008, 0.18, 0, 0, -0.5 * s);
        add(head, box(0.06, 0.006, 0.008), ink, ex, ey - 0.046 * T, 0.188, 0, 0, -0.08 * s);
      }
      const tilt = angry ? 0.5 : mood === 'wise' ? 0.05 : sly ? 0.3 : 0.22;
      add(head, box(0.08, mood === 'snarl' || mood === 'fierce' ? 0.014 : 0.009, 0.008), mat(o.brow || o.hair || '#2a1a16', 0.6), 0.08 * s, angry ? 0.092 : 0.108, 0.192, 0, 0, tilt * s);
      if (o.paint) add(head, box(0.06, 0.012, 0.012), mat(o.paint, 0.7), 0.115 * s, -0.06, 0.16, 0, 0.5 * s, 0);
    }
    if (o.scar) add(head, box(0.014, 0.12, 0.01), mat('#b5534a', 0.7), -0.08, 0.02, 0.198, 0, 0, 0.3);
    if (o.mask) return;
    add(head, box(0.012, 0.03, 0.012), mat('#d99a80', 0.7), 0.004, -0.06, 0.2, 0.3);
    const my = -0.13, mz = 0.17;
    if (shut) add(head, box(0.04, 0.008, 0.02), ink, 0, my, mz);
    else if (mood === 'smile' || mood === 'calm') add(head, new THREE.TorusGeometry(0.03, 0.006, 6, 10, Math.PI * 0.6), ink, 0.004, my + 0.022, mz, 0, 0, Math.PI * 1.2);
    else if (mood === 'grin') { add(head, new THREE.TorusGeometry(0.034, 0.007, 6, 10, Math.PI * 0.7), ink, 0.01, my + 0.025, mz, 0, 0, Math.PI * 1.15); add(head, cone(0.008, 0.02, 4), white, 0.024, my + 0.004, mz + 0.004, Math.PI); }
    else if (mood === 'angry') add(head, box(0.045, 0.009, 0.02), ink, 0, my, mz, 0, 0, -0.08);
    else if (mood === 'snarl' || mood === 'fierce') { add(head, sph(0.04, 12, 8), mat('#5a1020', 0.7), 0, my, mz - 0.012, 0, 0, 0, [1.3, 0.5, 0.4]); for (const s of [-1, 1]) add(head, cone(0.01, 0.03, 4), white, 0.03 * s, my + 0.012, mz + 0.004, Math.PI); }
    else if (sly) add(head, new THREE.TorusGeometry(0.028, 0.006, 6, 10, Math.PI * 0.5), ink, 0.016, my + 0.02, mz, 0, 0, Math.PI * 1.3);
    else add(head, box(0.035, 0.008, 0.02), ink, 0, my, mz);
  }
  const UNITS = {
    grunt(f) { const u = figure({ body: '#2a1e22', coat: '#c0302a', dark: '#1e1416', hair: '#d8322a', style: 'messy', band: '#e8c040', tails: 1, eye: '#e0a020', armR: -1.0, atkR: -1.6, face: f === 2 ? 'snarl' : 'grin' }, f);
      const sp = add(u.armR, cyl(0.02, 0.02, 1.4, 6), DWOOD(), 0, HAND, 0.1, 1.45); add(sp, cone(0.045, 0.2, 6), STEEL(), 0, 0.78, 0); return u.g; },
    runner(f) { const u = figure({ body: '#1c1418', coat: '#2a1a22', dark: '#140e12', hair: '#1a1418', style: 'messy', mask: '#7a1a1a', scarf: '#9a1c1c', eye: '#e04040', armR: -1.2, atkR: -1.9, face: 'sly' }, f);
      add(u.armR, box(0.03, 0.3, 0.012), STEEL(), 0, HAND - 0.12, 0.08, 1.4); return u.g; },
    shield(f) { const u = figure({ body: '#5a1414', coat: '#7d1616', dark: '#24080a', hair: '#2a1410', helm: '#3a2a2a', helmMetal: 0.6, pad: '#3a2a2a', eye: '#c02020', face: 'angry', atkR: -1.5 }, f);
      const sh = new THREE.Group(); sh.position.set(0.1, 1.0, 0.3); u.g.add(sh);
      add(sh, cyl(0.34, 0.34, 0.05, 24), mat('#3a2a2a', 0.35, 0.7), 0, 0, 0, Math.PI / 2); add(sh, cyl(0.28, 0.28, 0.06, 24), mat('#8e1515', 0.6), 0, 0, 0.01, Math.PI / 2); add(sh, sph(0.07), mat('#c9c9c9', 0.3, 0.8), 0, 0, 0.05);
      return u.g; },
    brute(f) { const u = figure({ body: '#3a1a14', coat: '#6a1a14', dark: '#1e0e0a', hair: '#8a2a12', style: 'messy', horns: 1, bareArms: 1, skin: '#e6b896', pad: '#2a2020', eye: '#e0a020', scar: 1, armR: -0.55, atkR: -2.6, face: 'snarl', brow: '#2a1408' }, f);
      add(u.g, sph(0.27, 16, 12), mat('#3a1a14', 0.7), 0, 1.02, 0.03, 0, 0, 0, [1.25, 1.1, 0.85]);
      const cl = add(u.armR, cyl(0.05, 0.08, 1.0, 8), mat('#2a2a30', 0.4, 0.6), 0, HAND - 0.05, 0.25, 1.2); add(cl, box(0.16, 0.34, 0.06), STEEL(), 0, 0.42, 0.06);
      return u.g; },
    ally(f) { const u = figure({ body: '#e8edf4', coat: '#2a3a5a', dark: '#1a2236', hair: '#2a3048', style: 'messy', scarf: '#3a6fd6', eye: '#3a7ad8', armR: -0.9, atkR: -2.3, face: f === 2 ? 'angry' : 'calm' }, f);
      const sw = new THREE.Group(); sw.position.set(0, HAND, 0.05); sw.rotation.x = 1.4; u.armR.add(sw);
      add(sw, box(0.04, 0.62, 0.012), mat('#e4ebf4', 0.25, 0.5), 0, 0.36, 0); add(sw, cyl(0.06, 0.06, 0.02, 10), GOLD(), 0, 0.05, 0); add(sw, box(0.035, 0.14, 0.035), mat('#1a2236', 0.7), 0, -0.04, 0);
      return u.g; },
    hero(f) { const u = figure({ fx: { jaw: 0.34, chin: 0.55, crown: 0.02, lidW: 0.014, eyeW: 0.12, eyeH: 0.05, lidArc: 0.75, under: 0.7, gap: 0.084, eyeY: -0.014, slant: 0.17, browY: 0.074, browW: 0.017, browTilt: 0.45, browArc: 0.6, eye1: '#9be8ff', eye2: '#2f8cff', eye3: '#0f2a6a', brow: '#7a8298', ink: '#141018', shade: 1 }, body: '#1c2236', coat: '#141826', dark: '#10131c', hair: '#f4f6fb', style: 'shag', eye: '#3ab0ff', collar: '#141826', scarf: '#c0392b', armR: -0.5, atkR: -2.5, face: f === 2 ? 'fierce' : 'grin', brow: '#c8d0e0', glove: '#10131c' }, f);
      add(u.g, box(0.36, 0.035, 0.03), GOLD(), 0, 1.1, 0.15);
      const sw = new THREE.Group(); sw.position.set(0, HAND, 0.05); sw.rotation.set(f === 2 ? 1.3 : 0.9, 0, f === 2 ? 0 : -0.5); u.armR.add(sw);
      add(sw, box(0.05, 0.95, 0.014), mat('#eef3fa', 0.18, 0.6), 0, 0.56, 0); add(sw, box(0.02, 0.9, 0.016), basic('#9ad8ff'), 0, 0.55, 0.002); add(sw, cyl(0.07, 0.07, 0.025, 10), GOLD(), 0, 0.06, 0); add(sw, box(0.04, 0.18, 0.04), mat('#c0392b', 0.7), 0, -0.05, 0);
      return u.g; },
    bow(f) { const u = figure({ body: '#e3ecd6', coat: '#2e4a2a', dark: '#1e2a1a', hair: '#b5562e', style: 'pony', eye: '#2abf6a', belt: '#5a3a1a', armR: -1.2, armL: -1.0, atkR: -1.35, atkL: -1.6, face: f === 2 ? 'sly' : 'calm' }, f);
      const bw = new THREE.Group(); bw.position.set(0, HAND, 0.08); u.armL.add(bw);
      add(bw, new THREE.TorusGeometry(0.42, 0.022, 6, 16, Math.PI), DWOOD(), 0, 0, 0.05, 0, Math.PI / 2, Math.PI / 2);
      add(u.g, cyl(0.055, 0.055, 0.46, 8), mat('#5a3a1a', 0.8), -0.1, 1.15, -0.2, 0.3); return u.g; },
    mage(f) { const u = figure({ body: '#2a1a40', coat: '#3a2466', dark: '#1a1028', hair: '#1a1424', style: 'long', robe: 1, eye: '#b07aff', armR: -0.6, atkR: -2.9, face: 'wise' }, f);
      add(u.g, cone(0.34, 0.95, 14), mat('#3a2466', 0.75), 0, 0.5, 0); add(u.g, box(0.06, 0.9, 0.02), mat('#f0c048', 0.4, 0.4), 0, 0.55, 0.2, -0.35);
      const hm = mat('#2a1844', 0.75); add(u.head, cyl(0.33, 0.33, 0.025, 22), hm, 0, 0.16, -0.01, -0.1); const t = grp(u.head, 0, 0.17, -0.03); t.rotation.x = -0.25; add(t, cone(0.19, 0.46, 16), hm, 0, 0.23, 0); add(t, cone(0.08, 0.24, 10), hm, 0, 0.5, -0.08, -0.8); add(t, cyl(0.195, 0.195, 0.045, 16), mat('#f0c048', 0.4, 0.4), 0, 0.03, 0);
      const st = add(u.armR, cyl(0.025, 0.025, 1.5, 6), DWOOD(), 0, -0.3, 0.1, 1.3); add(st, sph(0.11), glow('#b07aff'), 0, 0.8, 0); return u.g; },
    knight(f) { const u = figure({ body: '#cfd7e2', metal: 0.7, coat: '#2456b8', dark: '#3a4250', hair: '#f0c860', style: 'sleek', pad: '#b8c2cf', eye: '#3a6fd6', armR: -0.9, atkR: -2.4, face: 'calm', brow: '#b08a30' }, f);
      const sh = new THREE.Group(); sh.position.set(0.3, 1.0, 0.18); u.g.add(sh);
      add(sh, box(0.07, 0.6, 0.4), mat('#2456b8', 0.6), 0, 0, 0); add(sh, box(0.08, 0.4, 0.07), mat('#e4ebf4', 0.3, 0.6), 0.01, 0, 0);
      const sw = new THREE.Group(); sw.position.set(0, HAND, 0.05); sw.rotation.x = 1.4; u.armR.add(sw);
      add(sw, box(0.06, 0.72, 0.015), mat('#e4ebf4', 0.25, 0.5), 0, 0.42, 0); add(sw, box(0.22, 0.04, 0.05), GOLD(), 0, 0.05, 0); return u.g; },
    shaman(f) { const u = figure({ body: '#2a1238', dark: '#1a0a24', hair: '#f2f2f2', style: 'long', robe: 1, armR: -0.7, atkR: -2.9, face: 'sly', glowEyes: '#7dff8a', skin: '#c9b8a0', paint: '#7dff8a' }, f);
      add(u.g, cone(0.32, 0.95, 12), mat('#4a1a60', 0.8), 0, 0.5, 0);
      const bone = mat('#efe6d2', 0.6); for (let i = 0; i < 5; i++) spike(u.head, bone, 0.55, Math.PI + (i - 2) * 0.55, 0.2, 0.035);
      const st = add(u.armR, cyl(0.025, 0.03, 1.4, 6), DWOOD(), 0, -0.3, 0.1, 1.3); add(st, sph(0.1), glow('#7dff8a'), 0, 0.75, 0); return u.g; },
    rarcher(f) { const u = figure({ body: '#3a1a14', coat: '#6a1a12', dark: '#1e0e0a', hair: '#ff5a3a', hood: '#4a120c', mask: '#2a0e0a', eye: '#e0a020', armR: -1.2, armL: -1.0, atkR: -1.35, atkL: -1.6, face: 'angry' }, f);
      const bw = new THREE.Group(); bw.position.set(0, HAND, 0.08); u.armL.add(bw);
      add(bw, new THREE.TorusGeometry(0.4, 0.022, 6, 16, Math.PI), DWOOD(), 0, 0, 0.05, 0, Math.PI / 2, Math.PI / 2); return u.g; },
    boss(f) { const u = figure({ body: '#1a0a0a', coat: '#3a0a0a', dark: '#100404', hair: '#16121a', style: 'mane', horns: 1, skin: '#e8c8b8', pad: '#1e1a1a', cape: '#5a0a0a', collar: '#1e1a1a', armR: -0.55, atkR: -2.8, face: 'fierce', brow: '#111111', glowEyes: f === 3 ? null : '#ff3a2a' }, f);
      add(u.g, sph(0.27, 16, 12), mat('#2a0a0a', 0.5, 0.4), 0, 1.02, 0.03, 0, 0, 0, [1.25, 1.1, 0.85]);
      const ax = add(u.armR, cyl(0.035, 0.035, 1.2, 8), mat('#1a1a1e', 0.5, 0.5), 0, HAND - 0.05, 0.3, 1.2); add(ax, box(0.04, 0.4, 0.5), mat('#8a1a1a', 0.35, 0.6), 0, 0.5, 0.18); add(ax, box(0.015, 0.36, 0.46), basic('#ff5a2a'), 0, 0.5, 0.2);
      return u.g; },
  };
  // kind, frame, sprite box and scale (k is the game's size factor for that kind)
  function unit(kind, frame, k, s) {
    let g = UNITS[kind](frame);
    if (frame === 3) { const w = new THREE.Group(); g.rotation.x = -1.42; g.position.set(0, 0.22, 0.55); w.add(g); g = w; }
    g.scale.setScalar(k); g.rotation.y = frame === 3 ? Math.PI / 2 - 0.55 : 0.3;
    return shoot(g, [-20 * k, 20 * k, -44 * k, 7 * k], s);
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
  function swords(p, x, y, z, k = 1, blade = STEEL(), hilt = GOLD()) { for (const r of [-0.62, 0.62]) { const q = grp(p, x, y, z); q.rotation.z = r; add(q, box(0.07 * k, 0.75 * k, 0.025 * k), blade, 0, 0.12 * k, 0); add(q, box(0.26 * k, 0.05 * k, 0.05 * k), hilt, 0, -0.26 * k, 0); add(q, box(0.05 * k, 0.16 * k, 0.05 * k), DWOOD(), 0, -0.36 * k, 0); add(q, sph(0.04 * k, 8, 6), hilt, 0, -0.45 * k, 0); } }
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
    // fortified barracks: a walled training yard, red and gold, hall at the back
    const k = lv - 4, W = 3.0 + k * 0.3, hd = 0.95, hz = -0.75, fz = 1.0 + k * 0.12, wh = 0.5 + k * 0.28, hh = 1.1 + k * 0.25, wm = gold ? MARBLE() : STONE();
    const yz = (fz + hz + hd / 2) / 2, yd = fz - hz - hd / 2;
    add(g, box(W + 0.3, 0.16, fz - hz + hd / 2 + 0.3), DSTONE(), 0, 0.08, (fz + hz - hd / 2) / 2);
    add(g, box(W - 0.4, 0.03, yd - 0.15), mat('#dcc48e', 0.95), 0, 0.175, yz);
    add(g, box(W - 0.2, hh, hd), wm, 0, 0.16 + hh / 2, hz);
    gable(g, W + 0.05, hd + 0.4, 0.85 + k * 0.2, 0.16 + hh, RED(), 0, hz);
    if (gold) add(g, box(W + 0.12, 0.08, 0.08), GOLD(), 0, 0.16 + hh + 0.85 + k * 0.2, hz);
    door(g, 0, 0.16, hz + hd / 2 + 0.01, 0.5, 0.7); for (const x of [-0.95, 0.95]) win(g, x, 0.16 + hh * 0.6, hz + hd / 2 + 0.01, 0.16, 0.28);
    for (const s of [-1, 1]) banner(g, 0.48 * s, 0.16 + hh - 0.05, hz + hd / 2 + 0.03, '#c0392b', 0.6, 0.24);
    const wall = (x, z, w, d) => { const q = grp(g, x, 0.16, z); add(q, box(w, wh, d), wm, 0, wh / 2, 0); crenels(q, w, d, wh, wm, 0.15); if (gold) add(q, box(w + 0.02, 0.05, d + 0.02), GOLD(), 0, wh - 0.1, 0); };
    const gw = 0.8, seg = (W - gw) / 2;
    for (const s of [-1, 1]) { wall(s * (gw / 2 + seg / 2), fz, seg, 0.22); wall(s * (W / 2 - 0.11), yz, 0.22, yd); }
    // the gate: stone pillars, and at the top a gatehouse arch
    const gh = wh + (gold ? 0.85 : 0.45);
    for (const s of [-1, 1]) { add(g, box(0.3, gh, 0.34), wm, s * (gw / 2 + 0.05), 0.16 + gh / 2, fz); if (!gold) add(g, sph(0.12, 10, 8), wm, s * (gw / 2 + 0.05), 0.16 + gh + 0.08, fz); }
    if (gold) { add(g, box(gw + 0.4, 0.3, 0.36), wm, 0, 0.16 + gh, fz); crenels(grp(g, 0, 0.16 + gh + 0.15, fz), gw + 0.4, 0.36, 0, wm, 0.14); add(g, new THREE.TorusGeometry(gw / 2, 0.05, 6, 16, Math.PI), GOLD(), 0, 0.16 + gh - 0.15, fz + 0.18); }
    const sy = 0.16 + gh + (gold ? 0.55 : 0.2), sg = grp(g, 0, sy, fz + 0.2); add(sg, box(0.4, 0.46, 0.05), mat('#b5302a', 0.6), 0, 0, 0); add(sg, cone(0.2, 0.18, 4), mat('#b5302a', 0.6), 0, -0.31, 0, Math.PI, Math.PI / 4, 0, [1, 1, 0.2]); swords(sg, 0, 0.02, 0.04, 0.55);
    // corner towers on the gold barracks, red pyramid roofs with gold tips
    if (gold) for (const s of [-1, 1]) { const q = grp(g, s * (W / 2 - 0.1), 0, fz), th = wh + 1.0; add(q, box(0.62, th, 0.62), wm, 0, 0.16 + th / 2, 0); add(q, box(0.7, 0.08, 0.7), GOLD(), 0, 0.16 + th, 0); pyr(q, 0.82, 0.82, 0.75, 0.2 + th, RED()); add(q, sph(0.08, 8, 6), GOLD(), 0, 0.2 + th + 0.78, 0); win(q, 0, 0.16 + th - 0.35, 0.32, 0.08, 0.24); }
    else for (const s of [-1, 1]) banner(g, s * (gw / 2 + seg * 0.55), 0.16 + wh - 0.02, fz + 0.12, '#c0392b', 0.42, 0.22);
    // the yard
    dummy(g, -0.75, yz + 0.05); dummy(g, 0.85, yz - 0.1); rack(g, -W / 2 + 0.45, hz + hd / 2 + 0.3);
    if (gold) { add(g, cyl(0.26, 0.3, 0.3, 10), MARBLE(), 0.05, 0.3, yz + 0.15); swords(grp(g, 0.05, 1.0, yz + 0.15), 0, 0, 0, 1.25, GOLDS(), GOLD()); }
    else rack(g, W / 2 - 0.45, hz + hd / 2 + 0.3);
    flag(g, '#ffcc33', W / 2 - 0.2, 0.16 + hh, hz, 1.1);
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
    // an open colonnade with shooting lanes out to the targets, green roof, lookout towers
    const k = lv - 4, wm = gold ? MARBLE() : STONE(), w = 2.4 + k * 0.25, d = 1.15, ph = 1.0 + k * 0.12, cx = -0.25, cz = -0.45;
    add(g, box(w + 0.35, 0.2, d + 0.35), DSTONE(), cx, 0.1, cz);
    const n = 5 + k;
    for (let i = 0; i < n; i++) { const x = cx - w / 2 + 0.1 + i * (w - 0.2) / (n - 1); for (const z of [cz + d / 2 - 0.08, cz - d / 2 + 0.08]) { add(g, cyl(0.07, 0.085, ph, 10), wm, x, 0.2 + ph / 2, z); add(g, box(0.18, 0.07, 0.18), gold ? GOLD() : wm, x, 0.2 + ph, z); } }
    add(g, box(w + 0.1, 0.14, d + 0.1), wm, cx, 0.2 + ph + 0.1, cz);
    gable(g, w + 0.4, d + 0.5, 0.55, 0.2 + ph + 0.17, GREEN(), cx, cz);
    if (gold) add(g, box(w + 0.45, 0.06, 0.06), GOLD(), cx, 0.2 + ph + 0.72, cz);
    for (let i = 0; i < 3; i++) add(g, cyl(0.13, 0.11, 0.4, 8), WOOD(), cx - 0.8 + i * 0.8, 0.4, cz - 0.15);
    for (let i = 0; i < 3 + k; i++) { const x = -1.15 + i * (2.3 / (2 + k)); add(g, box(0.05, 0.01, 0.75), mat('#f4f0e6', 0.9), x, 0.01, 0.6); target(g, x, 1.2, 1.0); }
    if (gold) for (const s of [-1, 1]) {
      const q = grp(g, cx + (w / 2 + 0.2) * s, 0, cz), th = 2.3;
      add(q, cyl(0.3, 0.36, th, 8), wm, 0, th / 2, 0); add(q, cyl(0.42, 0.42, 0.08, 8), GOLD(), 0, th, 0);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; add(q, cyl(0.03, 0.03, 0.45, 5), DWOOD(), Math.cos(a) * 0.36, th + 0.25, Math.sin(a) * 0.36); }
      add(q, cone(0.5, 1.2, 8), GREEN(), 0, th + 1.05, 0); add(q, sph(0.07, 8, 6), GOLD(), 0, th + 1.68, 0);
      win(q, 0, th * 0.55, 0.33, 0.07, 0.24); banner(q, 0, th - 0.15, 0.34, '#3f7a2e', 0.55, 0.22);
    } else {
      const q = grp(g, 1.35, 0, cz - 0.1); add(q, box(0.7, 1.5, 0.7), wm, 0, 0.75, 0); add(q, box(0.85, 0.1, 0.85), DSTONE(), 0, 1.5, 0);
      for (const [x, z] of [[0.36, 0.36], [-0.36, 0.36], [0.36, -0.36], [-0.36, -0.36]]) add(q, cyl(0.04, 0.04, 0.7, 6), DWOOD(), x, 1.9, z);
      for (const [x, z, ww, dd] of [[0, 0.38, 0.8, 0.05], [0, -0.38, 0.8, 0.05], [0.38, 0, 0.05, 0.8], [-0.38, 0, 0.05, 0.8]]) add(q, box(ww, 0.22, dd), DWOOD(), x, 1.66, z);
      pyr(q, 1.0, 1.0, 0.6, 2.25, GREEN()); door(q, 0, 0, 0.36, 0.3, 0.5); banner(g, cx, 0.2 + ph + 0.05, cz + d / 2 + 0.02, '#3f7a2e', 0.45, 0.24);
    }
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
    if (lv >= 4) { // a knights' chapel: long nave, bell tower at the front, tall spire
      const k = lv - 4, wm = gold ? MARBLE() : STONE(), rm = gold ? ROOF() : SLATE(), nw = 1.55 + k * 0.1, nl = 2.3 + k * 0.2, nh = 1.2 + k * 0.15, nz = -0.45;
      add(g, box(nw + 0.7, 0.18, nl + 1.0), DSTONE(), 0, 0.09, nz + 0.3);
      add(g, box(nw, nh, nl), wm, 0, 0.18 + nh / 2, nz);
      gable(grp(g, 0, 0, nz, Math.PI / 2), nl + 0.15, nw + 0.4, 1.1 + k * 0.15, 0.18 + nh, rm);
      for (let i = 0; i < 4; i++) { const z = nz - nl / 2 + 0.25 + i * (nl - 0.5) / 3; for (const s of [-1, 1]) { add(g, box(0.18, nh * 0.85, 0.2), wm, s * (nw / 2 + 0.08), 0.18 + nh * 0.42, z); if (i < 3) add(g, box(0.03, 0.42, 0.13), mat('#3a5fa8', 0.4), s * (nw / 2 + 0.01), 0.18 + nh * 0.6, z + (nl - 0.5) / 6); } }
      const tw = 0.85, tz = nz + nl / 2 + 0.2, th = nh + 1.35 + k * 0.35;
      add(g, box(tw, th, tw), wm, 0, 0.18 + th / 2, tz);
      door(g, 0, 0.18, tz + tw / 2 + 0.01, 0.42, 0.62);
      add(g, cyl(0.2, 0.2, 0.04, 18), glow('#5d8fe8'), 0, 0.18 + nh * 0.95, tz + tw / 2 + 0.01, Math.PI / 2); add(g, new THREE.TorusGeometry(0.21, 0.04, 6, 20), gold ? GOLD() : DSTONE(), 0, 0.18 + nh * 0.95, tz + tw / 2 + 0.03);
      for (const [x, z, rx] of [[0, tw / 2, 0], [tw / 2, 0, 1], [-tw / 2, 0, 1]]) add(g, box(rx ? 0.03 : 0.22, 0.38, rx ? 0.22 : 0.03), DARK(), x, 0.18 + th - 0.35, tz + z);
      add(g, cone(0.09, 0.16, 8), GOLD(), 0, 0.18 + th - 0.4, tz);
      add(g, box(tw + 0.12, 0.1, tw + 0.12), gold ? GOLD() : DSTONE(), 0, 0.18 + th, tz);
      const sh = 1.5 + k * 0.9; pyr(g, tw + 0.05, tw + 0.05, sh, 0.23 + th, rm, 0, tz);
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { add(g, cone(0.09, 0.45, 6), gold ? GOLDS() : wm, x * tw / 2, 0.23 + th + 0.22, tz + z * tw / 2); }
      if (gold) { add(g, sph(0.1, 10, 8), GOLD(), 0, 0.23 + th + sh + 0.05, tz); add(g, cone(0.04, 0.35, 6), GOLD(), 0, 0.23 + th + sh + 0.25, tz); for (const [x, z] of [[1, -1], [-1, -1]]) { add(g, box(0.25, nh + 0.5, 0.25), MARBLE(), x * (nw / 2 + 0.05), 0.18 + (nh + 0.5) / 2, nz - nl / 2 + 0.05); add(g, cone(0.13, 0.5, 6), ROOF(), x * (nw / 2 + 0.05), 0.18 + nh + 0.75, nz - nl / 2 + 0.05); add(g, sph(0.05, 8, 6), GOLD(), x * (nw / 2 + 0.05), 0.18 + nh + 1.03, nz - nl / 2 + 0.05); } }
      else flag(g, blue, 0, 0.23 + th + sh - 0.1, tz, 0.8);
      for (const s of [-1, 1]) { banner(g, s * (tw / 2 + 0.25), 0.18 + nh - 0.05, nz + nl / 2 + 0.02, blue, 0.65, 0.24); shieldSign(g, s * (tw / 2 + 0.25), 0.18 + nh * 0.32, nz + nl / 2 + 0.04, s < 0 ? blue : '#c3cad4'); }
      for (let i = 0; i < 3; i++) add(g, cyl(0.025, 0.035, 1.5, 6), gold ? GOLD() : WOOD(), nw / 2 + 0.45 + i * 0.12, 0.75, 0.75, 0.12, 0, 0); add(g, box(0.5, 0.06, 0.06), DWOOD(), nw / 2 + 0.57, 0.9, 0.8);
      if (gold) { add(g, cyl(0.3, 0.36, 0.5, 12), MARBLE(), -1.25, 0.25, 1.05); add(g, new THREE.TorusGeometry(0.32, 0.04, 6, 18), GOLD(), -1.25, 0.48, 1.05, Math.PI / 2); const kn = UNITS.knight(0); kn.scale.setScalar(0.62); kn.position.set(-1.25, 0.5, 1.05); kn.rotation.y = 0.5; kn.traverse(o => { if (o.isMesh) o.material = GOLDS(); }); g.add(kn); }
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
    if (lv >= 2) { add(g, cyl(r + 0.16, r + 0.16, 0.07, 18), DWOOD(), 0, h * 0.62, 0); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; add(g, cyl(0.02, 0.02, 0.2, 4), DWOOD(), Math.cos(a) * (r + 0.14), h * 0.62 + 0.12, Math.sin(a) * (r + 0.14)); } for (const s of [-1, 1]) banner(g, s * 0.32, h * 0.58, r + 0.07, '#6b3fc0', 0.45, 0.16); }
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
  function portrait(kind, frame, s) { const g = UNITS[kind](frame), r = -0.6, q = new THREE.Group(); q.add(g); g.rotation.y = 0.3; q.rotation.x = r; q.position.set(0, 1.62 - (1.62 * Math.cos(r) - 0.02 * Math.sin(r)), 0.02 - (1.62 * Math.sin(r) + 0.02 * Math.cos(r))); return shoot(q, [-12, 12, -46, -12], s, false); }
  return { ready, top: (k, lv) => TOP[k + Math.min(5, lv)], unit, portrait, bld, prop, BOX, PROPBOX: { tree: [-34, 34, -92, 18], rock: [-50, 50, -60, 24] } };
}
