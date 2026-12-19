// Renders the 3D unit models with real lighting into flat pictures, seen from the
// same angle as the Kingdom map, so the normal game can draw them like any sprite.
import { THREE, UNITS } from './models3d.js';

export function create(w, h, ox, oy, pxPerTile) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // map tiles are 2:1 diamonds: a camera 30 degrees above the ground, turned 45 degrees
  const P = pxPerTile / Math.SQRT2;
  const cam = new THREE.OrthographicCamera(-ox / P, (w - ox) / P, oy / P, -(h - oy) / P, 0.1, 100);
  const el = Math.PI / 6, az = Math.PI / 4;
  cam.position.set(Math.sin(az) * Math.cos(el) * 30, Math.sin(el) * 30, Math.cos(az) * Math.cos(el) * 30);
  cam.lookAt(0, 0, 0);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xdfeeff, 0x5a5030, 1.0));
  const key = new THREE.DirectionalLight(0xfff1dc, 2.8);
  key.position.set(-6, 14, 9); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.01;
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 40 });
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfd6ff, 1.1); rim.position.set(8, 6, -8); scene.add(rim);

  const SIZE = { king: 0.44, knight: 0.35, catapult: 0.32 };
  return function render(t, col) {
    const g = UNITS[t](col);
    g.scale.setScalar(SIZE[t] || 0.4);
    g.rotation.y = Math.PI / 2 + 0.4; // facing screen right, turned a little towards the viewer
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(g);
    renderer.render(scene, cam);
    scene.remove(g);
    g.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(renderer.domElement, 0, 0);
    return c;
  };
}
