// Renders 3D models with real lighting into flat pictures, seen from the same angle as the
// Kingdom map, so the normal game can draw them like any sprite: characters, ground tiles
// (with their trees, hills, mountains and water) and buildings.
import { THREE, UNITS, BUILD, mat, G, add } from './models3d.js';

export function create(pxPerTile) {
  // pxPerTile: width of one map tile in logical pixels (the game's 2 * HW)
  const P = pxPerTile / Math.SQRT2, VP = P * Math.cos(Math.PI / 6); // pixels per world unit across, and upwards
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // map tiles are 2:1 diamonds: a camera 30 degrees above the ground, turned 45 degrees
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const el = Math.PI / 6, az = Math.PI / 4;
  cam.position.set(Math.sin(az) * Math.cos(el) * 30, Math.sin(el) * 30, Math.cos(az) * Math.cos(el) * 30);
  cam.lookAt(0, 0, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xdfeeff, 0x5a5030, 1.0));
  const key = new THREE.DirectionalLight(0xfff1dc, 2.8);
  key.position.set(-6, 14, 9); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.01;
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 1, far: 40 });
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfd6ff, 1.1); rim.position.set(8, 6, -8); scene.add(rim);

  // draw obj into a canvas covering box [x0, x1, y0, y1] in logical px (origin at the object's base), s pixels per logical px
  function shoot(obj, box, s) {
    const [x0, x1, y0, y1] = box, w = Math.round((x1 - x0) * s), h = Math.round((y1 - y0) * s);
    renderer.setSize(w, h, false);
    Object.assign(cam, { left: x0 / P, right: x1 / P, top: -y0 / P, bottom: -y1 / P }); cam.updateProjectionMatrix();
    obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(obj); renderer.render(scene, cam); scene.remove(obj);
    obj.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(renderer.domElement, 0, 0);
    return c;
  }

  // ---------- characters ----------
  const SIZE = { king: 0.44, knight: 0.35, catapult: 0.32, ballista: 0.34 };
  function unit(t, col, box, s) {
    const g = UNITS[t](col); g.scale.setScalar(SIZE[t] || 0.4);
    g.rotation.y = Math.PI / 2 + 0.4; // facing screen right, turned a little towards the viewer
    return shoot(g, box, s);
  }

  // ---------- ground tiles ----------
  const TOP = ['#7cc05a', '#5fa24c', '#a3b363', '#9a9faa', '#4a90e2'], SIDE = ['#8a6a42', '#7d6040', '#8f7a4a', '#6f747f', '#2f6bb8'];
  function rng(seed) { let a = (seed * 9301 + 49297) % 2147483647; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }
  function tree(g, x, z, s, r) {
    const sc = [s, s, s];
    if (r() < 0.7) { add(g, G.cyl(0.03, 0.045, 0.2, 6), mat('#6b4a2a', 0.9), x, 0.1 * s, z, 0, 0, 0, sc);
      add(g, G.cone(0.2, 0.36, 8), mat('#2f6e37', 0.85), x, 0.32 * s, z, 0, r() * 3, 0, sc);
      add(g, G.cone(0.15, 0.3, 8), mat('#3b8a43', 0.85), x, 0.5 * s, z, 0, r() * 3, 0, sc); }
    else { add(g, G.cyl(0.03, 0.045, 0.26, 6), mat('#6b4a2a', 0.9), x, 0.13 * s, z, 0, 0, 0, sc);
      add(g, G.sph(0.17, 10, 8), mat('#4f9a3f', 0.85), x, 0.36 * s, z, 0, 0, 0, [s, s * 0.9, s]); add(g, G.sph(0.12, 10, 8), mat('#5fb04a', 0.85), x + 0.07 * s, 0.44 * s, z - 0.04 * s, 0, 0, 0, sc); }
  }
  // elev: how far the tile top sits above the tile's base, in logical px
  function tile(t, variant, bare, elev, box, s) {
    const g = new THREE.Group(), h = elev / VP, r = rng(t * 31 + variant * 7 + (bare ? 3 : 0) + 1);
    const top = mat(TOP[t], t === 4 ? 0.18 : 0.95, t === 4 ? 0.2 : 0), side = mat(SIDE[t], 0.95);
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.012, h, 1.012), [side, side, top, side, side, side]); col.position.y = -h / 2; g.add(col);
    if (t === 0) {
      for (let k = 0; k < 3; k++) add(g, G.cyl(0.12 + r() * 0.1, 0.12 + r() * 0.1, 0.004, 12), mat(r() < 0.5 ? '#82c45e' : '#77ba55', 0.95), (r() - 0.5) * 0.6, 0.002, (r() - 0.5) * 0.6);
      if (!bare) { for (let k = 0; k < 6; k++) add(g, G.cone(0.025, 0.08, 5), mat('#5c9a3c', 0.9), (r() - 0.5) * 0.8, 0.035, (r() - 0.5) * 0.8);
        if (r() < 0.6) for (let k = 0; k < 3; k++) add(g, G.sph(0.018, 6, 4), mat(['#fff3c4', '#ffd84a', '#ff9ec4'][k], 0.6), (r() - 0.5) * 0.7, 0.02, (r() - 0.5) * 0.7);
        if (r() < 0.35) add(g, new THREE.DodecahedronGeometry(0.045), mat('#9a968c', 0.95), (r() - 0.5) * 0.7, 0.015, (r() - 0.5) * 0.7, 0, r() * 3, 0, [1, 0.6, 1]); }
    } else if (t === 1) {
      const spots = bare ? [[-0.36, -0.36]] : [[-0.22, -0.24], [0.24, -0.18], [-0.2, 0.22], [0.22, 0.24], [0.02, 0]];
      for (const [x, z] of spots) if (bare || r() < 0.88) tree(g, x + (r() - 0.5) * 0.12, z + (r() - 0.5) * 0.12, 0.85 + r() * 0.35, r);
    } else if (t === 2) {
      if (!bare) { add(g, G.sph(0.34, 18, 10, 0, 6.283, 0, 1.5708), mat('#b3bf6c', 0.95), -0.12 + (r() - 0.5) * 0.1, -0.01, -0.06, 0, 0, 0, [1.05, 0.6 + r() * 0.15, 1.05]);
        add(g, G.sph(0.22, 14, 8, 0, 6.283, 0, 1.5708), mat('#98a656', 0.95), 0.22, -0.01, 0.2, 0, 0, 0, [1, 0.65, 1]); }
    } else if (t === 3) {
      const pk = (x, z, rr, hh) => { const g2 = new THREE.Group(); g2.position.set(x, 0, z); g2.rotation.y = r() * 3; g.add(g2);
        add(g2, G.cone(rr, hh, 7), mat('#8d929c', 0.95), 0, hh / 2, 0); add(g2, G.cone(rr * 0.42, hh * 0.42, 7), mat('#f4f6fa', 0.7), 0, hh * 0.79 + 0.005, 0); };
      pk(-0.08, -0.08, 0.42, 0.85 + r() * 0.15); if (r() < 0.8) pk(0.25, 0.22, 0.25, 0.45 + r() * 0.15);
    }
    return shoot(g, box, s);
  }

  // ---------- buildings, villages and ruins ----------
  function bld(t, col, box, s, lv) {
    const g = BUILD[t](col, lv); if (t === 'castle') g.scale.setScalar(lv >= 2 ? 0.7 : 0.8);
    return shoot(g, box, s);
  }
  return { unit, tile, bld };
}
