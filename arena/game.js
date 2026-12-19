'use strict';
(() => {
// ---------------------------------------------------------------- helpers
const T = 64;
const TAU = Math.PI * 2;
const $ = id => document.getElementById(id);
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot;
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.6;
const pick = arr => arr[(Math.random() * arr.length) | 0];
function angDiff(a, b) { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }

// ---------------------------------------------------------------- content
const F = {
  rook: { name: 'Rook', role: 'All rounder', color: '#3fa7ff', hp: 3800, speed: 265, cost: 0,
    desc: 'Fires a burst of three shots at medium range.',
    supName: 'Thumper', supDesc: 'A rocket that explodes on impact.',
    atk: { kind: 'burst', n: 3, dmg: 440, range: 7.6, pspeed: 980, gap: 0.08, reload: 1.5, pr: 8 },
    sup: { kind: 'rocket', dmg: 1500, range: 8.5, pspeed: 760, splash: 2.1, need: 3900, pr: 13 } },
  brick: { name: 'Brick', role: 'Tank', color: '#ff8a3d', hp: 5200, speed: 250, cost: 0,
    desc: 'A wide blast that hits hard up close.',
    supName: 'Bulldoze', supDesc: 'Charges forward and knocks enemies back.',
    atk: { kind: 'shotgun', n: 5, dmg: 290, range: 4.9, pspeed: 900, cone: 0.5, reload: 1.7, pr: 7 },
    sup: { kind: 'dash', dmg: 1000, range: 6.5, need: 4200 } },
  lynx: { name: 'Lynx', role: 'Sharpshooter', color: '#b98cff', hp: 2700, speed: 265, cost: 200,
    desc: 'One fast, heavy shot from long range.',
    supName: 'Railshot', supDesc: 'A beam that passes through walls and fighters.',
    atk: { kind: 'single', dmg: 1150, range: 9.6, pspeed: 1350, reload: 1.9, pr: 7 },
    sup: { kind: 'rail', dmg: 1900, range: 11, pspeed: 2000, need: 3600, pr: 14 } },
  pip: { name: 'Pip', role: 'Thrower', color: '#ffd23f', hp: 2900, speed: 260, cost: 350,
    desc: 'Lobs bombs over walls. Great against enemies in cover.',
    supName: 'Carpet', supDesc: 'Five bombs land in a cross.',
    atk: { kind: 'lob', dmg: 1060, range: 7.4, air: 0.65, splash: 1.5, reload: 1.8 },
    sup: { kind: 'carpet', dmg: 1100, range: 8, air: 0.9, splash: 1.35, need: 3800 } },
  sol: { name: 'Sol', role: 'Support', color: '#5fe0a0', hp: 3600, speed: 262, cost: 500,
    desc: 'A wide wave that passes through every enemy it meets.',
    supName: 'Mend', supDesc: 'Heals you and nearby teammates.',
    atk: { kind: 'wave', dmg: 860, range: 7, pspeed: 860, reload: 1.6, pr: 18 },
    sup: { kind: 'mend', heal: 1900, range: 4.6, need: 3000 } },
  wisp: { name: 'Wisp', role: 'Assassin', color: '#ff6fb1', hp: 3000, speed: 305, cost: 700,
    desc: 'Very fast. Slashes everything in a short arc.',
    supName: 'Vanish', supDesc: 'Turns invisible and faster. The next slash hits harder.',
    atk: { kind: 'slash', dmg: 820, range: 2.5, arc: 2.0, reload: 1.15 },
    sup: { kind: 'vanish', dur: 3.6, need: 3000 } },
  gizmo: { name: 'Gizmo', role: 'Builder', color: '#37d6d0', hp: 3400, speed: 262, cost: 800,
    desc: 'Quick single shots. Fights best beside a turret.',
    supName: 'Turret', supDesc: 'Builds a turret that fires at nearby enemies.',
    atk: { kind: 'single', dmg: 700, range: 7.4, pspeed: 1000, reload: 1.15, pr: 8 },
    sup: { kind: 'turret', hp: 2600, dmg: 280, range: 6.5, need: 3400 } },
  fern: { name: 'Fern', role: 'Healer', color: '#a6e04a', hp: 3300, speed: 262, cost: 900,
    desc: 'Lobs seed pods that hurt enemies and heal teammates.',
    supName: 'Garden', supDesc: 'Grows a patch that heals teammates standing in it.',
    atk: { kind: 'lob', dmg: 800, heal: 520, range: 7, air: 0.7, splash: 1.45, reload: 1.7 },
    sup: { kind: 'garden', range: 7, radius: 2.6, hps: 620, dur: 5, need: 3000 } },
  tug: { name: 'Tug', role: 'Grappler', color: '#9fb2c8', hp: 4700, speed: 255, cost: 1000,
    desc: 'A heavy punch at short range.',
    supName: 'Hook', supDesc: 'Pulls the first enemy it hits right to you and stuns them.',
    atk: { kind: 'single', dmg: 920, range: 4.3, pspeed: 1050, reload: 1.35, pr: 13 },
    sup: { kind: 'hook', dmg: 500, range: 8.5, pspeed: 1300, need: 3200, pr: 12 } },
};
// fighters earn a perk at level 4 and a second at level 7
const PERKS = {
  rook: [['Quick hands', 'Reloads 20% faster.'], ['Fourth round', 'Each burst fires four shots.']],
  brick: [['Thick plating', 'Takes 15% less damage.'], ['Aftershock', 'Bulldoze ends with a blast.']],
  lynx: [['Steady aim', 'Shots that travel far deal 25% more.'], ['Light feet', 'Moves 12% faster.']],
  pip: [['Big bang', 'Bombs cover a wider area.'], ['Short fuse', 'Bombs land 25% sooner.']],
  sol: [['Second wind', 'Health starts returning one second sooner.'], ['Afterglow', 'Mend heals 25% more and refills ammo.']],
  wisp: [['Rush', 'Each takedown restores 30% health.'], ['Long shadow', 'Vanish lasts 1.5 seconds longer.']],
  gizmo: [['Overclock', 'The turret fires 25% faster.'], ['Reinforced', 'The turret has 50% more health.']],
  fern: [['Rich soil', 'All healing is 30% stronger.'], ['Thorns', 'The garden also hurts enemies inside it.']],
  tug: [['Iron grip', 'Hooked enemies stay stunned longer.'], ['Tough hide', 'Has 12% more health.']],
};
const perk = (f, n) => !!PERKS[f.key] && f.lvl >= (n ? 7 : 4);
const SPECIAL = {
  turret: { name: 'Turret', color: '#37d6d0', hp: 2600, speed: 0, atk: { kind: 'none', range: 6.5, pspeed: 1000, reload: 1, pr: 7 }, sup: { kind: 'none', need: 1e9 } },
  safe: { name: 'Safe', color: '#d8b24a', hp: 1, speed: 0, atk: { kind: 'none', range: 0, reload: 1 }, sup: { kind: 'none', need: 1e9 } },
  boss: { name: 'Boss', color: '#6a2f9c', hp: 1, speed: 150, atk: { kind: 'none', range: 8, pspeed: 620, reload: 1, pr: 10 }, sup: { kind: 'none', need: 1e9 } },
};
const DEF = k => F[k] || SPECIAL[k];
const BOSS_NAMES = ['Warden', 'Goliath', 'Titan', 'Behemoth', 'Colossus', 'Overlord'];
const BOSS_HP = 135000, SAFE_HP = 24000, BOSS_LIVES = 6;
const FKEYS = Object.keys(F);
const MAX_LVL = 7;
const lvlMul = l => 1 + 0.07 * (l - 1);
const HP_SCALE = 1.45;
const upCost = l => [0, 50, 90, 140, 200, 280, 380][l] || 0;

const MODES = {
  skirmish: { name: 'Skirmish', goal: 'Three against three. First team to 10 takedowns wins.', time: 150 },
  zone: { name: 'Zone Control', goal: 'Three against three. Hold the centre zone to fill your bar to 100.', time: 165 },
  survival: { name: 'Last Standing', goal: 'Eight fighters, no teams, no respawns. Stay inside the ring. Finish in the top three to win.', time: 0 },
  heist: { name: 'Vault Raid', goal: 'Three against three. Break the enemy safe before they break yours.', time: 165 },
  boss: { name: 'Boss Fight', goal: 'Your team of three against one giant. Bring it down before time runs out. The team shares six respawns.', time: 180 },
};
const CUPS = [
  { name: 'Bronze Cup', color: '#cd8a4b' }, { name: 'Silver Cup', color: '#c7d0de' }, { name: 'Gold Cup', color: '#ffd23f' },
  { name: 'Emerald Cup', color: '#48d597' }, { name: 'Diamond Cup', color: '#7fd8ff' }, { name: 'Champion Cup', color: '#ff7ad9' },
];
const CUP_ORDER = ['skirmish', 'zone', 'heist', 'survival', 'skirmish', 'zone', 'heist', 'boss'];
const CUP_LEN = CUP_ORDER.length;
const KO_GOAL = 10;
const THEMES = [
  { floor: ['#62b15a', '#5aa953'], wall: '#7a5a3c', wallTop: '#a8845c', bush: '#2f8040', bush2: '#3c9a4e', water: '#3d8fd6', water2: '#69b0ea', bg: '#24402a' },
  { floor: ['#dcbd78', '#d4b36d'], wall: '#7d4a30', wallTop: '#b0734d', bush: '#7c9838', bush2: '#93b048', water: '#3aa6b8', water2: '#6cc7d4', bg: '#5a4728' },
  { floor: ['#d3e8f3', '#c6dfec'], wall: '#4f7190', wallTop: '#7fa3c2', bush: '#62a79c', bush2: '#7cc0b5', water: '#3b78c4', water2: '#6a9fde', bg: '#3f5a70' },
  { floor: ['#5d4d7e', '#564677'], wall: '#2a2142', wallTop: '#463966', bush: '#8a3f8f', bush2: '#a654ab', water: '#2a6f9c', water2: '#4a93c2', bg: '#1a1530' },
  { floor: ['#735044', '#6c4a3e'], wall: '#2e1f1b', wallTop: '#50362e', bush: '#b0612a', bush2: '#cc7a3c', water: '#e2622a', water2: '#ffa04a', bg: '#1e1210' },
  { floor: ['#222e42', '#1d283a'], wall: '#0b111c', wallTop: '#27c4d8', bush: '#1f8a70', bush2: '#2aa98a', water: '#7a2ad6', water2: '#a35cf0', bg: '#070b13' },
];
const BOT_NAMES = ['Dax', 'Juno', 'Miko', 'Zed', 'Kira', 'Orin', 'Tess', 'Bram', 'Vex', 'Lumi', 'Rafe', 'Nyx', 'Odo', 'Pax', 'Suri', 'Tobi'];
const BLUE = '#3fa7ff', RED = '#ff5468', ME = '#5dffb0';

// ---------------------------------------------------------------- save
const SAVE_KEY = 'pocketArenaSave1';
function freshSave() {
  return { v: 1, coins: 0, lv: { rook: 1, brick: 1 }, sel: 'rook', cupsOpen: 1, cupsWon: [0, 0, 0, 0, 0, 0], cupPick: 0, run: null,
    stats: { wins: 0, losses: 0, kos: 0 }, sound: true };
}
let save = freshSave();
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.v === 1) save = Object.assign(freshSave(), s); } catch (e) {}
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

// ---------------------------------------------------------------- audio
let AC = null; const sfxLast = {};
function audio() {
  if (!save.sound) return null;
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(f0, f1, dur, type, vol) {
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'square'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.03);
}
let noiseBuf = null;
function noise(dur, vol) {
  const ac = audio(); if (!ac) return;
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = noiseBuf; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  s.connect(g); g.connect(ac.destination); s.start(t); s.stop(t + dur);
}
const SOUNDS = {
  shoot: v => tone(640, 260, 0.08, 'square', 0.05 * v), heavy: v => tone(420, 120, 0.14, 'sawtooth', 0.07 * v),
  blast: v => { noise(0.12, 0.12 * v); tone(200, 90, 0.1, 'square', 0.04 * v); },
  lob: v => tone(280, 520, 0.2, 'sine', 0.07 * v), wave: v => tone(520, 760, 0.16, 'triangle', 0.07 * v),
  slash: v => { noise(0.07, 0.1 * v); tone(900, 400, 0.07, 'triangle', 0.05 * v); },
  hit: v => tone(190, 100, 0.05, 'sawtooth', 0.045 * v),
  boom: v => { noise(0.35, 0.22 * v); tone(130, 40, 0.3, 'sine', 0.2 * v); },
  ko: v => { tone(500, 80, 0.35, 'sawtooth', 0.09 * v); noise(0.2, 0.1 * v); },
  sup: v => { tone(300, 900, 0.25, 'sawtooth', 0.08 * v); },
  heal: v => { tone(520, 1040, 0.3, 'sine', 0.09 * v); },
  empty: v => tone(140, 120, 0.06, 'square', 0.04 * v),
  ui: () => tone(700, 900, 0.05, 'triangle', 0.05),
  win: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, f, 0.22, 'triangle', 0.1), i * 120)); },
  lose: () => { [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, f * 0.9, 0.3, 'triangle', 0.1), i * 170)); },
  count: () => tone(440, 440, 0.1, 'square', 0.06), go: () => tone(880, 880, 0.25, 'square', 0.07),
};
function sfx(name, x, y) {
  if (!save.sound || fastSim) return;
  let v = 1;
  if (x !== undefined && G && G.player) { const d = hyp(x - G.cam.x, y - G.cam.y); if (d > T * 13) return; v = clamp(1.15 - d / (T * 13), 0.15, 1); }
  const now = performance.now(); if (sfxLast[name] && now - sfxLast[name] < 45) return; sfxLast[name] = now;
  SOUNDS[name](v);
}

// ---------------------------------------------------------------- game state
let G = null, paused = false, fastSim = false;
const cv = $('cv'), ctx = cv.getContext('2d');
let VW = 0, VH = 0, DPR = 1, UI = 1;
const safe = { t: 0, r: 0, b: 0, l: 0 };
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  VW = window.innerWidth; VH = window.innerHeight;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  UI = clamp(Math.min(VW, VH) / 760, 0.72, 1.3);
  const cs = getComputedStyle(document.documentElement);
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:env(safe-area-inset-top);right:env(safe-area-inset-right);bottom:env(safe-area-inset-bottom);left:env(safe-area-inset-left);visibility:hidden;pointer-events:none';
  document.body.appendChild(probe); const r = probe.getBoundingClientRect(); document.body.removeChild(probe);
  safe.t = r.top; safe.l = r.left; safe.r = VW - r.right; safe.b = VH - r.bottom; void cs;
  if (!G) drawIdle();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 250));

// ---------------------------------------------------------------- map
function genMap(mode) {
  const W = mode === 'survival' ? 37 : 29, H = mode === 'survival' ? 37 : 19;
  const cx = (W - 1) / 2, cy = (H - 1) / 2;
  const spawns = [];
  if (mode === 'survival') {
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + TAU / 16; spawns.push({ tx: Math.round(cx + Math.cos(a) * 15), ty: Math.round(cy + Math.sin(a) * 15), team: k }); }
  } else {
    for (const dy of [0, -4, 4]) spawns.push({ tx: 2, ty: cy + dy, team: 0 });
    if (mode === 'boss') spawns.push({ tx: W - 5, ty: cy, team: 1 });
    else for (const dy of [0, 4, -4]) spawns.push({ tx: W - 3, ty: cy + dy, team: 1 });
  }
  const safes = mode === 'heist' ? [{ tx: 5, ty: cy }, { tx: W - 6, ty: cy }] : [];
  const keep = (x, y) => {
    for (const s of spawns) if (Math.abs(x - s.tx) <= 2 && Math.abs(y - s.ty) <= 1) return true;
    for (const s of safes) if (Math.abs(x - s.tx) <= 2 && Math.abs(y - s.ty) <= 2) return true;
    if (mode === 'zone' && hyp(x - cx, y - cy) < 4.3) return true;
    return false;
  };
  for (let attempt = 0; attempt < 200; attempt++) {
    const g = new Uint8Array(W * H);
    for (let x = 0; x < W; x++) { g[x] = 1; g[(H - 1) * W + x] = 1; }
    for (let y = 0; y < H; y++) { g[y * W] = 1; g[y * W + W - 1] = 1; }
    const put = (x, y, t) => {
      for (const [px, py] of [[x, y], [W - 1 - x, H - 1 - y]]) {
        if (px < 1 || py < 1 || px >= W - 1 || py >= H - 1 || keep(px, py)) continue;
        g[py * W + px] = t;
      }
    };
    const rect = (x, y, w, h, t, ragged) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        if (ragged && (i === 0 || i === w - 1) && (j === 0 || j === h - 1) && Math.random() < 0.5) continue;
        put(x + i, y + j, t);
      }
    };
    const n = mode === 'survival' ? 66 : mode === 'boss' ? 16 : 24;
    for (let i = 0; i < n; i++) {
      const x = 1 + ((Math.random() * (W / 2)) | 0), y = 1 + ((Math.random() * (H - 2)) | 0), r = Math.random();
      if (r < 0.42) { const s = pick([[2, 1], [1, 2], [3, 1], [1, 3], [2, 2], [4, 1], [1, 4], [3, 2]]); rect(x, y, s[0], s[1], 1); if (Math.random() < 0.3) rect(x, y, 1, 3, 1); }
      else if (r < 0.82) rect(x, y, 2 + ((Math.random() * 3) | 0), 2 + ((Math.random() * 2) | 0), 3, true);
      else { const s = pick([[2, 2], [3, 2], [2, 3], [3, 1]]); rect(x, y, s[0], s[1], 2); }
    }
    // everything walkable must be connected
    const seen = new Uint8Array(W * H), q = [spawns[0].ty * W + spawns[0].tx]; seen[q[0]] = 1;
    while (q.length) {
      const c = q.pop(), x = c % W, y = (c / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = (y + dy) * W + x + dx; if (seen[k] || g[k] === 1 || g[k] === 2) continue; seen[k] = 1; q.push(k);
      }
    }
    let open = 0, ok = true;
    for (let i = 0; i < W * H; i++) { if (g[i] !== 1 && g[i] !== 2) { if (!seen[i]) g[i] = 1; else open++; } }
    for (const s of spawns) if (!seen[s.ty * W + s.tx]) ok = false;
    if (!ok || open < W * H * 0.6) continue;
    return { W, H, grid: g, spawns };
  }
  // fallback: open field
  const g = new Uint8Array(W * H);
  for (let x = 0; x < W; x++) { g[x] = 1; g[(H - 1) * W + x] = 1; }
  for (let y = 0; y < H; y++) { g[y * W] = 1; g[y * W + W - 1] = 1; }
  return { W, H, grid: g, spawns };
}
const tileAt = (px, py) => { const tx = Math.floor(px / T), ty = Math.floor(py / T); if (tx < 0 || ty < 0 || tx >= G.W || ty >= G.H) return 1; return G.grid[ty * G.W + tx]; };
const solidT = (tx, ty) => { if (tx < 0 || ty < 0 || tx >= G.W || ty >= G.H) return true; const t = G.grid[ty * G.W + tx]; return t === 1 || t === 2; };
const wallAt = (px, py) => tileAt(px, py) === 1;
function los(x0, y0, x1, y1) {
  const d = hyp(x1 - x0, y1 - y0), n = Math.ceil(d / 14);
  for (let i = 1; i < n; i++) { const t = i / n; if (wallAt(lerp(x0, x1, t), lerp(y0, y1, t))) return false; }
  return true;
}
function walkClear(x0, y0, x1, y1) {
  const d = hyp(x1 - x0, y1 - y0); if (d < 1) return true;
  const n = Math.ceil(d / 16), nx = -(y1 - y0) / d * 20, ny = (x1 - x0) / d * 20;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t);
    if (solidT(Math.floor((x + nx) / T), Math.floor((y + ny) / T)) || solidT(Math.floor((x - nx) / T), Math.floor((y - ny) / T))) return false;
  }
  return true;
}
function freeTileNear(tx, ty) {
  tx = clamp(tx, 1, G.W - 2); ty = clamp(ty, 1, G.H - 2);
  if (!solidT(tx, ty)) return [tx, ty];
  for (let r = 1; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    if (!solidT(tx + dx, ty + dy)) return [tx + dx, ty + dy];
  }
  return [tx, ty];
}
function getField(gx, gy) {
  const [tx, ty] = freeTileNear(Math.floor(gx / T), Math.floor(gy / T));
  const key = ty * G.W + tx; let f = G.fields.get(key); if (f) return f;
  f = new Int16Array(G.W * G.H).fill(-1); f[key] = 0;
  const q = [key]; let h = 0;
  while (h < q.length) {
    const c = q[h++], x = c % G.W, y = (c / G.W) | 0, d = f[c] + 1;
    if (x > 0 && f[c - 1] < 0 && !solidT(x - 1, y)) { f[c - 1] = d; q.push(c - 1); }
    if (x < G.W - 1 && f[c + 1] < 0 && !solidT(x + 1, y)) { f[c + 1] = d; q.push(c + 1); }
    if (y > 0 && f[c - G.W] < 0 && !solidT(x, y - 1)) { f[c - G.W] = d; q.push(c - G.W); }
    if (y < G.H - 1 && f[c + G.W] < 0 && !solidT(x, y + 1)) { f[c + G.W] = d; q.push(c + G.W); }
  }
  if (G.fields.size > 500) G.fields.clear();
  G.fields.set(key, f); return f;
}
function followField(f, field) {
  const tx = Math.floor(f.x / T), ty = Math.floor(f.y / T);
  let best = field[ty * G.W + tx]; if (best < 0) return null;
  let bx = tx, by = ty;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue; const nx = tx + dx, ny = ty + dy;
    if (solidT(nx, ny)) continue;
    if (dx && dy && (solidT(tx + dx, ty) || solidT(tx, ty + dy))) continue;
    const d = field[ny * G.W + nx]; if (d >= 0 && d < best) { best = d; bx = nx; by = ny; }
  }
  const gx = (bx + 0.5) * T - f.x, gy = (by + 0.5) * T - f.y, d = hyp(gx, gy) || 1;
  return [gx / d, gy / d];
}

// ---------------------------------------------------------------- match setup
function mkFighter(key, team, lvl, sp, isPlayer, name) {
  const f = mkBase(key, team, lvl, sp, isPlayer, name);
  if (key === 'rook' && perk(f, 0)) f.reload *= 0.8;
  if (key === 'brick' && perk(f, 0)) f.dr = 0.85;
  if (key === 'lynx' && perk(f, 1)) f.spd *= 1.12;
  if (key === 'sol' && perk(f, 0)) f.regenT = 2;
  if (key === 'tug' && perk(f, 1)) f.maxHp = f.hp = Math.round(f.maxHp * 1.12);
  return f;
}
function mkBase(key, team, lvl, sp, isPlayer, name) {
  const def = DEF(key), mul = lvlMul(lvl);
  return { key, def, team, lvl, mul, isPlayer, name, x: (sp.tx + 0.5) * T, y: (sp.ty + 0.5) * T, sx: (sp.tx + 0.5) * T, sy: (sp.ty + 0.5) * T,
    r: 22, maxHp: Math.round(def.hp * mul * HP_SCALE), hp: Math.round(def.hp * mul * HP_SCALE), ammo: 3, sup: 0, aim: team === 1 ? Math.PI : 0,
    vx: 0, vy: 0, mvx: 0, mvy: 0, kx: 0, ky: 0, alive: true, respT: 0, shieldT: 0, revealT: 0, invisT: 0, hurtT: -9, actT: -9, flash: 0,
    inBush: false, burst: null, dash: null, lunge: null, kos: 0, deaths: 0, dmgDone: 0, ai: null, bob: rand(TAU),
    reload: def.atk.reload, dr: 1, spd: def.speed, regenT: 3, stunT: 0, pull: null, pet: false, safe: false, boss: false };
}
function mkAI(skill) {
  return { skill, thinkT: rand(0.3), target: null, fireT: rand(0.4, 1.2), strafe: Math.random() < 0.5 ? 1 : -1, strafeT: rand(0.5, 1.5), field: null, goal: null,
    direct: false, mode: 'obj', stuckT: 0, lx: 0, ly: 0, jukeT: 0, jx: 0, jy: 0, roam: null, roamT: 0, supT: rand(0.5), fleeing: false, seen: null,
    zoff: [rand(-1, 1), rand(-1, 1)], role: 'atk' };
}
function startMatch(cfg) {
  const m = genMap(cfg.mode);
  G = { mode: cfg.mode, cfg, W: m.W, H: m.H, grid: m.grid, spawns: m.spawns, fields: new Map(), theme: THEMES[cfg.theme % THEMES.length],
    fighters: [], proj: [], lobs: [], fx: [], texts: [], feed: [], time: 0, timeLeft: MODES[cfg.mode].time, score: [0, 0], overtime: false,
    countdown: 3.2, lastCount: 4, over: null, overT: 0, shown: false, shake: 0, cam: { x: 0, y: 0, scale: 1 }, auto: !!cfg.auto,
    cx: m.W * T / 2, cy: m.H * T / 2, zone: null, ring: null, place: 0, player: null, mapCv: null, pools: [], safes: null, boss: null, lives: BOSS_LIVES };
  if (cfg.mode === 'zone') G.zone = { x: G.cx, y: G.cy, r: 3.4 * T, prog: [0, 0], hold: -1 };
  if (cfg.mode === 'survival') G.ring = { r0: hyp(G.W, G.H) / 2 * T + T, r1: 2.6 * T, r: 0 }, G.ring.r = G.ring.r0;
  const names = BOT_NAMES.slice().sort(() => Math.random() - 0.5);
  const pool = FKEYS.slice();
  const botKey = () => pick(pool);
  const botLvl = () => clamp(cfg.botLevel + (Math.random() < 0.3 ? 1 : 0), 1, MAX_LVL + 1);
  m.spawns.forEach((sp, i) => {
    let f;
    if (cfg.mode === 'boss' && sp.team === 1) {
      const tier = cfg.tier || 0; f = mkBase('boss', 1, 1, sp, false, BOSS_NAMES[tier % BOSS_NAMES.length]);
      f.boss = true; f.r = 48; f.maxHp = f.hp = Math.round(BOSS_HP * (1 + tier * 0.22)); f.pow = 1 + tier * 0.14;
      f.t1 = 2; f.t2 = 5; f.t3 = 7; f.t4 = 9; f.wind = null; f.rootT = 0; G.boss = f;
    } else if (i === 0) { f = mkFighter(cfg.sel || save.sel, sp.team, cfg.lvl || save.lv[save.sel] || 1, sp, true, 'You'); if (G.auto) f.ai = mkAI(cfg.autoSkill === undefined ? cfg.skill : cfg.autoSkill); G.player = f; }
    else {
      const ally = cfg.mode !== 'survival' && sp.team === 0, edge = cfg.edge || 0;
      f = mkFighter(botKey(), sp.team, ally ? Math.max(1, Math.round(cfg.botLevel * 0.75)) : botLvl(), sp, false, names[i % names.length]);
      f.ai = mkAI(clamp(cfg.skill - (ally ? edge : 0) + rand(-0.06, 0.06), 0, 1));
      if (cfg.mode === 'heist' && (i === 1 || i === 3)) f.ai.role = 'def';
    }
    G.fighters.push(f);
  });
  if (cfg.mode === 'heist') {
    G.safes = [0, 1].map(tm => {
      const s = mkBase('safe', tm, 1, { tx: tm ? m.W - 6 : 5, ty: (m.H - 1) / 2 }, false, tm ? 'Their safe' : 'Your safe');
      s.safe = true; s.r = 34; s.maxHp = s.hp = Math.round(SAFE_HP * lvlMul(cfg.botLevel)); G.fighters.push(s); return s;
    });
  }
  G.cam.x = G.player.x; G.cam.y = G.player.y;
  buildMapCanvas();
  paused = false; input.reset();
  showScreen(null); $('pauseBtn').style.display = 'block';
}
const WH = 28;
function shadeHex(hex, f) { const n = parseInt(hex.slice(1), 16), q = v => Math.max(0, Math.min(255, Math.round(v * f))); return 'rgb(' + q(n >> 16) + ',' + q((n >> 8) & 255) + ',' + q(n & 255) + ')'; }
function decorFloor(x, ti, at, W, H) {
  const R = Math.random; x.lineCap = 'round';
  const flower = (px, py, col) => { x.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k * TAU / 5; x.beginPath(); x.arc(px + Math.cos(a) * 2.6, py + Math.sin(a) * 2.6, 2.1, 0, TAU); x.fill(); } x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(px, py, 1.6, 0, TAU); x.fill(); };
  const stone = (px, py, r, col) => { x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.ellipse(px + 1.5, py + 2, r, r * 0.6, 0, 0, TAU); x.fill(); x.fillStyle = col; x.beginPath(); x.ellipse(px, py, r, r * 0.66, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.ellipse(px - r * 0.3, py - r * 0.25, r * 0.4, r * 0.22, 0, 0, TAU); x.fill(); };
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    if (at(tx, ty) !== 0) continue;
    const n = R() < 0.35 ? 1 + (R() * 3 | 0) : 0;
    for (let k = 0; k < n; k++) {
      const px = tx * T + 8 + R() * (T - 16), py = ty * T + 8 + R() * (T - 16), r = R();
      if (ti === 0) { if (r < 0.5) flower(px, py, ['#ffffff', '#ff9ec4', '#fff38a', '#b7a6ff'][R() * 4 | 0]); else if (r < 0.75) stone(px, py, 3 + R() * 3, '#9a9a8c'); else { x.strokeStyle = '#3f8a3a'; x.lineWidth = 2; for (let j = -1; j <= 1; j++) { x.beginPath(); x.moveTo(px + j * 3, py); x.lineTo(px + j * 5, py - 7); x.stroke(); } } }
      else if (ti === 1) { if (r < 0.55) stone(px, py, 3 + R() * 4, '#b89a66'); else { x.strokeStyle = 'rgba(110,80,40,.35)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px - 8, py); x.lineTo(px - 2, py + 3); x.lineTo(px + 3, py - 2); x.lineTo(px + 9, py + 1); x.stroke(); } }
      else if (ti === 2) { if (r < 0.5) { x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.ellipse(px, py, 7 + R() * 5, 4, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(120,160,200,.25)'; x.beginPath(); x.ellipse(px + 1, py + 3, 7, 2, 0, 0, TAU); x.fill(); } else { x.fillStyle = '#ffffff'; x.globalAlpha = 0.8; x.fillRect(px, py - 3, 1.4, 6); x.fillRect(px - 3, py, 6, 1.4); x.globalAlpha = 1; } }
      else if (ti === 3) { if (r < 0.5) { const g = x.createRadialGradient(px, py - 4, 0, px, py - 4, 9); g.addColorStop(0, 'rgba(255,150,255,.55)'); g.addColorStop(1, 'rgba(255,150,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py - 4, 9, 0, TAU); x.fill(); x.fillStyle = '#e6d6f0'; x.fillRect(px - 1, py - 4, 2, 5); x.fillStyle = '#d65ad6'; x.beginPath(); x.ellipse(px, py - 5, 4, 2.5, 0, Math.PI, 0); x.fill(); } else { x.fillStyle = '#8fd0ff'; x.beginPath(); x.moveTo(px, py - 10); x.lineTo(px + 3, py); x.lineTo(px - 3, py); x.closePath(); x.fill(); } }
      else if (ti === 4) { if (r < 0.45) { x.strokeStyle = 'rgba(255,120,40,.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(px - 9, py); x.lineTo(px - 3, py + 3); x.lineTo(px + 2, py - 2); x.lineTo(px + 9, py + 2); x.stroke(); x.strokeStyle = 'rgba(255,220,120,.6)'; x.lineWidth = 0.8; x.stroke(); } else stone(px, py, 3 + R() * 3, '#3e2a24'); }
      else { x.fillStyle = 'rgba(39,196,216,.5)'; x.beginPath(); x.arc(px, py, 1.8, 0, TAU); x.fill(); }
    }
  }
  if (ti === 5) { x.strokeStyle = 'rgba(39,196,216,.08)'; x.lineWidth = 1; for (let i = 0; i <= W; i++) { x.beginPath(); x.moveTo(i * T, 0); x.lineTo(i * T, H * T); x.stroke(); } for (let i = 0; i <= H; i++) { x.beginPath(); x.moveTo(0, i * T); x.lineTo(W * T, i * T); x.stroke(); } }
}
function wallVariant(q, vi, ti, th) {
  q.lineCap = 'round';
  if (vi === 1) { q.strokeStyle = 'rgba(0,0,0,.3)'; q.lineWidth = 1.6; q.beginPath(); q.moveTo(14, 8); q.lineTo(22, 20); q.lineTo(18, 30); q.lineTo(28, 40); q.stroke(); q.beginPath(); q.moveTo(22, 20); q.lineTo(32, 22); q.stroke(); }
  else if (vi === 2) {
    if (ti === 2) { q.fillStyle = '#f6fbff'; q.beginPath(); q.moveTo(0, 0); q.lineTo(T, 0); q.lineTo(T, 14); q.quadraticCurveTo(T * 0.7, 22, T * 0.5, 13); q.quadraticCurveTo(T * 0.25, 24, 0, 15); q.closePath(); q.fill(); }
    else if (ti === 4 || ti === 5) { q.strokeStyle = ti === 4 ? 'rgba(255,120,40,.8)' : 'rgba(39,196,216,.9)'; q.lineWidth = 2.5; q.beginPath(); q.moveTo(6, T - 10); q.lineTo(20, T - 24); q.lineTo(34, T - 18); q.lineTo(T - 6, T - 34); q.stroke(); }
    else { q.fillStyle = ti === 3 ? 'rgba(170,90,200,.55)' : 'rgba(70,140,60,.65)'; for (let k = 0; k < 6; k++) { q.beginPath(); q.arc(4 + k * 6 + Math.random() * 4, 4 + Math.random() * 8, 4 + Math.random() * 3, 0, TAU); q.fill(); } q.beginPath(); q.arc(T - 6, 10, 6, 0, TAU); q.fill(); }
  }
  else if (vi === 3) { for (const [sx, sy, r] of [[18, 20, 5], [42, 40, 4], [30, 46, 3]]) { q.fillStyle = 'rgba(0,0,0,.2)'; q.beginPath(); q.ellipse(sx + 1, sy + 2, r, r * 0.7, 0, 0, TAU); q.fill(); q.fillStyle = shadeHex(th.wallTop, 1.25); q.beginPath(); q.ellipse(sx, sy, r, r * 0.7, 0, 0, TAU); q.fill(); } }
}
function ambKind(ti) { return ['leaf', 'dust', 'snow', 'firefly', 'ember', 'mote'][ti] || 'leaf'; }
function drawAmbient(c, dt) {
  const ti = THEMES.indexOf(G.theme), kind = ambKind(ti);
  if (!G.amb) { G.amb = []; for (let i = 0; i < 34; i++) G.amb.push({ x: rand(VW), y: rand(VH), s: rand(0.6, 1.4), ph: rand(TAU), v: rand(0.6, 1.2) }); }
  for (const a of G.amb) {
    a.ph += dt * 2;
    if (kind === 'snow') { a.y += 28 * a.v * dt; a.x += Math.sin(a.ph) * 14 * dt; }
    else if (kind === 'leaf') { a.y += 22 * a.v * dt; a.x += (18 + Math.sin(a.ph) * 22) * dt; }
    else if (kind === 'dust') { a.x += 46 * a.v * dt; a.y += Math.sin(a.ph) * 6 * dt; }
    else if (kind === 'ember') { a.y -= 30 * a.v * dt; a.x += Math.sin(a.ph) * 12 * dt; }
    else { a.x += Math.sin(a.ph * 0.7) * 12 * dt; a.y += Math.cos(a.ph * 0.5) * 10 * dt; }
    if (a.y > VH + 10) a.y = -10; if (a.y < -10) a.y = VH + 10; if (a.x > VW + 10) a.x = -10; if (a.x < -10) a.x = VW + 10;
    c.globalAlpha = 1;
    if (kind === 'snow') { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(a.x, a.y, 2.2 * a.s, 0, TAU); c.fill(); }
    else if (kind === 'leaf') { c.save(); c.translate(a.x, a.y); c.rotate(a.ph); c.fillStyle = a.s > 1 ? 'rgba(255,170,200,.8)' : 'rgba(120,190,80,.8)'; c.beginPath(); c.ellipse(0, 0, 4 * a.s, 2 * a.s, 0, 0, TAU); c.fill(); c.restore(); }
    else if (kind === 'dust') { c.fillStyle = 'rgba(255,240,200,.35)'; c.beginPath(); c.arc(a.x, a.y, 1.6 * a.s, 0, TAU); c.fill(); }
    else { const col = kind === 'ember' ? '255,150,60' : kind === 'firefly' ? '230,160,255' : '80,230,250', al = 0.45 + 0.4 * Math.sin(a.ph * 1.7); c.fillStyle = 'rgba(' + col + ',' + (al * 0.3) + ')'; c.beginPath(); c.arc(a.x, a.y, 6 * a.s, 0, TAU); c.fill(); c.fillStyle = 'rgba(' + col + ',' + al + ')'; c.beginPath(); c.arc(a.x, a.y, 1.8 * a.s, 0, TAU); c.fill(); }
  }
  c.globalAlpha = 1;
}
let lastRender = 0;
function buildMapCanvas() {
  if (fastSim) return;
  const th = G.theme, W = G.W, H = G.H, c = document.createElement('canvas'); c.width = W * T; c.height = H * T; const x = c.getContext('2d');
  const at = (tx, ty) => tx < 0 || ty < 0 || tx >= W || ty >= H ? 1 : G.grid[ty * W + tx], R = Math.random;
  x.fillStyle = th.floor[0]; x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < W * H * 1.5; i++) { x.globalAlpha = 0.05 + R() * 0.09; x.fillStyle = R() < 0.5 ? shadeHex(th.floor[1], 0.82) : shadeHex(th.floor[0], 1.14); x.beginPath(); x.ellipse(R() * c.width, R() * c.height, 30 + R() * 80, 20 + R() * 50, R() * 3, 0, TAU); x.fill(); }
  x.lineCap = 'round';
  for (let i = 0; i < W * H * 7; i++) { const px = R() * c.width, py = R() * c.height; x.globalAlpha = 0.16 + R() * 0.2; x.strokeStyle = R() < 0.5 ? shadeHex(th.floor[0], 0.74) : shadeHex(th.floor[0], 1.2); x.lineWidth = 1.6; x.beginPath(); x.moveTo(px, py); x.lineTo(px + R() * 4 - 2, py - 3 - R() * 5); x.stroke(); }
  x.globalAlpha = 1;
  decorFloor(x, THEMES.indexOf(th), at, W, H);
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    if (at(tx, ty) !== 2) continue; const px = tx * T, py = ty * T;
    x.fillStyle = shadeHex(th.water, 0.55); x.fillRect(px - 3, py - 3, T + 6, T + 6);
  }
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    if (at(tx, ty) !== 2) continue; const px = tx * T, py = ty * T;
    const g = x.createLinearGradient(px, py, px + T, py + T); g.addColorStop(0, th.water2); g.addColorStop(0.5, th.water); g.addColorStop(1, shadeHex(th.water, 0.8));
    x.fillStyle = g; x.fillRect(px, py, T, T);
    if (at(tx, ty - 1) !== 2) { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(px, py, T, 9); }
    x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 2.5; for (let i = 0; i < 2; i++) { const wx = px + 8 + R() * 30, wy = py + 16 + i * 26 + R() * 8; x.beginPath(); x.moveTo(wx, wy); x.quadraticCurveTo(wx + 9, wy - 4, wx + 18, wy); x.stroke(); }
  }
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    const t = at(tx, ty); if (t !== 1 && t !== 3) continue; const px = tx * T, py = ty * T;
    if (t === 3) { x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(px + T / 2 + 5, py + T / 2 + 10, T * 0.6, T * 0.46, 0, 0, TAU); x.fill(); continue; }
    if (at(tx, ty + 1) !== 1) { const g = x.createLinearGradient(0, py + T, 0, py + T + 26); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px, py + T, T + (at(tx + 1, ty + 1) !== 1 ? 14 : 0), 26); }
    if (at(tx + 1, ty) !== 1) { const g = x.createLinearGradient(px + T, 0, px + T + 18, 0); g.addColorStop(0, 'rgba(0,0,0,.32)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px + T, py + 6, 18, T); }
  }
  G.mapCv = c;
  // one raised wall block: top face lifted by WH, front face below it
  const w = document.createElement('canvas'); w.width = T; w.height = T + WH; const y = w.getContext('2d');
  let g = y.createLinearGradient(0, T, 0, T + WH); g.addColorStop(0, shadeHex(th.wall, 0.95)); g.addColorStop(1, shadeHex(th.wall, 0.55)); y.fillStyle = g; y.fillRect(0, T, T, WH);
  y.strokeStyle = 'rgba(0,0,0,.28)'; y.lineWidth = 2; for (let r = 0; r < 2; r++) { y.beginPath(); y.moveTo(0, T + 9 + r * 10); y.lineTo(T, T + 9 + r * 10); y.stroke(); for (let k = 0; k < 3; k++) { const bx = (k * 24 + (r ? 12 : 0)) % T; y.beginPath(); y.moveTo(bx, T + r * 10 - 1); y.lineTo(bx, T + 9 + r * 10); y.stroke(); } }
  g = y.createLinearGradient(0, 0, T, T); g.addColorStop(0, shadeHex(th.wallTop, 1.18)); g.addColorStop(1, shadeHex(th.wallTop, 0.86)); y.fillStyle = g; y.fillRect(0, 0, T, T);
  y.fillStyle = 'rgba(255,255,255,.2)'; y.fillRect(0, 0, T, 4); y.fillRect(0, 0, 4, T); y.fillStyle = 'rgba(0,0,0,.2)'; y.fillRect(0, T - 4, T, 4); y.fillRect(T - 4, 0, 4, T);
  y.strokeStyle = 'rgba(0,0,0,.16)'; y.lineWidth = 2; y.strokeRect(11, 11, T - 22, T - 22);
  G.wallCv = w; G.wallCvs = [w];
  for (let vi = 1; vi < 4; vi++) { const v2 = document.createElement('canvas'); v2.width = T; v2.height = T + WH; const q = v2.getContext('2d'); q.drawImage(w, 0, 0); wallVariant(q, vi, THEMES.indexOf(th), th); G.wallCvs.push(v2); }
  G.water = []; for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) if (at(tx, ty) === 2) G.water.push([tx, ty]);
  G.amb = null;
  const b = document.createElement('canvas'); b.width = T + 28; b.height = T + 40; const z = b.getContext('2d');
  const blobs = [[20, 62, 24, 0.7], [58, 66, 26, 0.7], [84, 60, 22, 0.7], [34, 46, 26, 0.88], [66, 44, 26, 0.88], [48, 60, 24, 0.95], [28, 30, 20, 1.08], [70, 28, 20, 1.08], [50, 26, 24, 1.2]];
  for (const [bx, by, br, f] of blobs) { const gg = z.createRadialGradient(bx - br * 0.35, by - br * 0.4, br * 0.1, bx, by, br); gg.addColorStop(0, shadeHex(th.bush2, f * 1.15)); gg.addColorStop(1, shadeHex(th.bush, f * 0.85)); z.fillStyle = gg; z.beginPath(); z.arc(bx, by + 8, br, 0, TAU); z.fill(); }
  G.bushCv = b;
  G.rows = []; for (let ty = 0; ty < H; ty++) { const row = []; for (let tx = 0; tx < W; tx++) { const t = at(tx, ty); if (t === 1 || t === 3) row.push([tx, t]); } G.rows.push(row); }
  const v = document.createElement('canvas'); v.width = v.height = 256; const vx = v.getContext('2d'); g = vx.createRadialGradient(128, 128, 70, 128, 128, 182); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,10,.42)'); vx.fillStyle = g; vx.fillRect(0, 0, 256, 256); G.vigCv = v;
}

// ---------------------------------------------------------------- vision
function canSee(v, t) {
  if (!t.alive) return false; if (v.team === t.team) return true;
  const d = hyp(v.x - t.x, v.y - t.y);
  if (t.invisT > 0) return d < T * 1.6;
  if (t.inBush && t.revealT <= 0) return d < T * 2.3;
  return true;
}
function teamSees(v, t) {
  if (canSee(v, t)) return true;
  if (G.mode === 'survival') return false;
  for (const a of G.fighters) if (a.alive && a.team === v.team && a !== v && canSee(a, t)) return true;
  return false;
}

// ---------------------------------------------------------------- combat
function addText(x, y, str, color, size) { if (!fastSim) G.texts.push({ x: x + rand(-10, 10), y, str, color, t: 0, size: size || 18 }); }
function addFx(o) { if (!fastSim) G.fx.push(Object.assign({ t: 0 }, o)); }
function burstFx(x, y, color, n, sp) { if (fastSim) return; for (let i = 0; i < n; i++) { const a = rand(TAU), v = rand(sp * 0.3, sp); G.fx.push({ kind: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, dur: rand(0.25, 0.55), color, r: rand(2, 5) }); } }
function damage(t, amt, src) {
  if (!t.alive || t.shieldT > 0 || G.over) return;
  if (t.dash) amt *= 0.6;
  amt *= t.dr;
  amt = Math.round(amt); t.hp -= amt; t.hurtT = G.time; t.revealT = Math.max(t.revealT, 1); t.flash = 0.12;
  if (src && src !== t) { src.sup = Math.min(1, src.sup + amt / src.def.sup.need); src.dmgDone += amt; }
  addText(t.x, t.y - 34, String(amt), t === G.player ? '#ff8f8f' : '#fff', 17);
  sfx('hit', t.x, t.y);
  if (t === G.player) G.shake = Math.max(G.shake, 5);
  if (t.hp <= 0) kill(t, src);
}
function heal(t, amt) { if (!t.alive || t.safe || t.boss) return; const b = t.hp; t.hp = Math.min(t.maxHp, t.hp + amt); if (t.hp - b > 30) addText(t.x, t.y - 34, '+' + Math.round(t.hp - b), '#7dffae', 17); }
function kill(t, src) {
  t.alive = false; t.hp = 0; t.deaths++; t.burst = null; t.dash = null; t.invisT = 0; t.respT = 4; t.pull = null; t.stunT = 0;
  if (t.pet) { burstFx(t.x, t.y, t.def.color, 12, 220); sfx('boom', t.x, t.y); return; }
  if (t.safe || t.boss) { explode(t.x, t.y, T * 2, 0, null, -1); burstFx(t.x, t.y, t.def.color, 40, 420); G.shake = 16; G.feed.push({ str: t.name + ' is destroyed', t: 0, mine: true }); endMatch(); return; }
  if (src && src.key === 'wisp' && perk(src, 0) && src.alive) heal(src, src.maxHp * 0.3);
  burstFx(t.x, t.y, t.def.color, 22, 320); addFx({ kind: 'ring', x: t.x, y: t.y, r: 70, dur: 0.4, color: '#fff' });
  sfx('ko', t.x, t.y); if (t === G.player) G.shake = 14;
  if (src && src !== t) { src.kos++; if (src === G.player) { save.stats.kos++; addText(src.x, src.y - 60, 'Takedown!', '#ffd23f', 24); } }
  G.feed.push({ str: (src && src !== t ? src.name + ' took down ' + t.name : t.name + ' is out'), t: 0, mine: src === G.player || t === G.player });
  if (G.feed.length > 4) G.feed.shift();
  if (G.mode === 'skirmish' && !G.over) {
    G.score[1 - t.team]++;
    if (G.score[1 - t.team] >= KO_GOAL || G.overtime) endMatch();
  }
  if (G.mode === 'survival' && !G.over) {
    const alive = G.fighters.filter(f => f.alive && !f.pet).length;
    if (t === G.player) { G.place = alive + 1; endMatch(); }
    else if (alive <= 1) { G.place = 1; endMatch(); }
  }
  if (G.mode === 'boss' && !G.over) {
    if (G.lives > 0) G.lives--; else t.respT = 1e9;
    if (!G.fighters.some(f => f.team === 0 && !f.pet && (f.alive || f.respT < 100))) endMatch();
  }
}
const movable = e => !e.safe && !e.boss && !e.pet;
function respawn(f) {
  f.alive = true; f.hp = f.maxHp; f.ammo = 3; f.x = f.sx; f.y = f.sy; f.kx = f.ky = 0; f.shieldT = 2.5; f.revealT = 0; f.hurtT = f.actT = -9;
  if (f.ai) { f.ai.fleeing = false; f.ai.target = null; f.ai.thinkT = 0; }
  addFx({ kind: 'ring', x: f.x, y: f.y, r: 60, dur: 0.4, color: f.team === 0 ? BLUE : RED });
}
function spawnProj(f, ang, a, dmg, o) {
  let x = f.x + Math.cos(ang) * f.r, y = f.y + Math.sin(ang) * f.r;
  if (wallAt(x, y)) { x = f.x; y = f.y; }
  G.proj.push(Object.assign({ x, y, vx: Math.cos(ang) * a.pspeed, vy: Math.sin(ang) * a.pspeed, left: a.range * T, range0: a.range * T, far: f.key === 'lynx' && perk(f, 0), dmg, team: f.team, owner: f, r: a.pr || 8, kind: 'bullet', pierce: false, hit: null, color: f.def.color, ang }, o));
}
function spawnLob(f, tx, ty, a, dmg, delay) {
  tx = clamp(tx, T, (G.W - 1) * T); ty = clamp(ty, T, (G.H - 1) * T);
  const pip = f.key === 'pip';
  G.lobs.push({ sx: f.x, sy: f.y, tx, ty, t: -(delay || 0), dur: a.air * (pip && perk(f, 1) ? 0.75 : 1), dmg, splash: a.splash * T * (pip && perk(f, 0) ? 1.2 : 1), team: f.team, owner: f, color: f.def.color,
    heal: (a.heal || 0) * f.mul * HP_SCALE * (f.key === 'fern' && perk(f, 0) ? 1.3 : 1) });
}
function explode(x, y, rad, dmg, owner, team, healAmt) {
  for (const e of G.fighters) {
    if (!e.alive) continue; const d = hyp(e.x - x, e.y - y); if (d >= rad + e.r) continue;
    if (e.team === team) { if (healAmt) heal(e, healAmt); continue; }
    if (dmg > 0) { damage(e, dmg, owner); if (movable(e)) { const k = 260 / (d || 1); e.kx += (e.x - x) * k; e.ky += (e.y - y) * k; } }
  }
  addFx({ kind: 'boom', x, y, r: rad, dur: 0.35, color: healAmt ? '#9be37a' : '#ffb347' }); burstFx(x, y, healAmt ? '#c9f5a0' : '#ffd27a', 12, 300);
  sfx('boom', x, y); if (G.player && hyp(x - G.player.x, y - G.player.y) < T * 6) G.shake = Math.max(G.shake, 7);
}
function tryAttack(f, ang, mag) {
  if (!f.alive || f.dash || f.stunT > 0 || G.countdown > 0 || G.over) return false;
  if (f.ammo < 1) { if (f === G.player && !G.auto) sfx('empty'); return false; }
  f.ammo -= 1; f.aim = ang; f.actT = G.time; f.revealT = Math.max(f.revealT, 0.9);
  let dm = f.mul; if (f.invisT > 0) { f.invisT = 0; dm *= 1.5; }
  const a = f.def.atk, R = a.range * T;
  switch (a.kind) {
    case 'burst': f.burst = { n: a.n + (f.key === 'rook' && perk(f, 1) ? 1 : 0), t: 0, ang, dm }; break;
    case 'single': spawnProj(f, ang, a, a.dmg * dm, {}); sfx('heavy', f.x, f.y); break;
    case 'shotgun': for (let i = 0; i < a.n; i++) spawnProj(f, ang + (i / (a.n - 1) - 0.5) * a.cone, a, a.dmg * dm, {}); sfx('blast', f.x, f.y); break;
    case 'wave': spawnProj(f, ang, a, a.dmg * dm, { pierce: true, hit: new Set(), kind: 'wave' }); sfx('wave', f.x, f.y); break;
    case 'lob': { const d = clamp(mag, 0.2, 1) * R; spawnLob(f, f.x + Math.cos(ang) * d, f.y + Math.sin(ang) * d, a, a.dmg * dm); sfx('lob', f.x, f.y); break; }
    case 'slash': {
      f.lunge = { ang, t: 0.12 }; addFx({ kind: 'slash', x: f.x, y: f.y, ang, r: R, arc: a.arc, dur: 0.18, color: f.def.color }); sfx('slash', f.x, f.y);
      for (const e of G.fighters) {
        if (!e.alive || e.team === f.team) continue; const d = hyp(e.x - f.x, e.y - f.y);
        if (d < R + e.r && (d < e.r + f.r || Math.abs(angDiff(Math.atan2(e.y - f.y, e.x - f.x), ang)) < a.arc / 2) && los(f.x, f.y, e.x, e.y)) damage(e, a.dmg * dm, f);
      }
      break;
    }
  }
  return true;
}
function trySuper(f, ang, mag) {
  if (!f.alive || f.sup < 1 || f.dash || f.stunT > 0 || G.countdown > 0 || G.over) return false;
  const s = f.def.sup; f.sup = 0; f.aim = ang; f.actT = G.time; f.revealT = Math.max(f.revealT, 0.9);
  sfx('sup', f.x, f.y); addFx({ kind: 'ring', x: f.x, y: f.y, r: 54, dur: 0.3, color: '#ffe36b' });
  switch (s.kind) {
    case 'rocket': spawnProj(f, ang, s, s.dmg * f.mul, { kind: 'rocket', splash: s.splash * T }); break;
    case 'rail': spawnProj(f, ang, s, s.dmg * f.mul, { kind: 'rail', pierce: true, hit: new Set() }); break;
    case 'dash': f.dash = { ang, t: 0.36, v: s.range * T / 0.36, hit: new Set(), dmg: s.dmg * f.mul }; break;
    case 'carpet': {
      const d = clamp(mag, 0.25, 1) * s.range * T, cx = f.x + Math.cos(ang) * d, cy = f.y + Math.sin(ang) * d, o = 1.35 * T;
      [[0, 0], [o, 0], [-o, 0], [0, o], [0, -o]].forEach((p, i) => spawnLob(f, cx + p[0], cy + p[1], s, s.dmg * f.mul, i * 0.07));
      break;
    }
    case 'mend':
      for (const e of G.fighters) if (e.alive && e.team === f.team && hyp(e.x - f.x, e.y - f.y) < s.range * T) { heal(e, s.heal * f.mul * HP_SCALE * (perk(f, 1) ? 1.25 : 1)); if (perk(f, 1) && !e.pet) e.ammo = 3; }
      addFx({ kind: 'ring', x: f.x, y: f.y, r: s.range * T, dur: 0.5, color: '#7dffae' }); sfx('heal', f.x, f.y); break;
    case 'vanish': f.invisT = s.dur + (perk(f, 1) ? 1.5 : 0); f.revealT = 0; burstFx(f.x, f.y, '#fff', 14, 200); break;
    case 'hook': spawnProj(f, ang, s, s.dmg * f.mul, { kind: 'hook' }); break;
    case 'garden': {
      const d = clamp(mag, 0.1, 1) * s.range * T;
      G.pools.push({ x: clamp(f.x + Math.cos(ang) * d, T, (G.W - 1) * T), y: clamp(f.y + Math.sin(ang) * d, T, (G.H - 1) * T), r: s.radius * T, team: f.team, owner: f, t: 0, dur: s.dur, tick: 0,
        hps: s.hps * f.mul * HP_SCALE * (perk(f, 0) ? 1.3 : 1), thorns: perk(f, 1) ? 340 * f.mul : 0 });
      sfx('heal', f.x, f.y); break;
    }
    case 'turret': {
      for (const o of G.fighters) if (o.pet && o.owner === f && o.alive) kill(o, null);
      let tx = f.x + Math.cos(ang) * 54, ty = f.y + Math.sin(ang) * 54; if (solidT(Math.floor(tx / T), Math.floor(ty / T))) { tx = f.x; ty = f.y; }
      const t = mkBase('turret', f.team, f.lvl, { tx: 0, ty: 0 }, false, 'Turret');
      t.x = tx; t.y = ty; t.pet = true; t.owner = f; t.r = 20; t.aim = ang; t.cd = 0.4; t.pow = s.dmg * f.mul; t.every = 0.45 * (perk(f, 0) ? 0.75 : 1);
      t.maxHp = t.hp = Math.round(s.hp * f.mul * HP_SCALE * (perk(f, 1) ? 1.5 : 1)); G.fighters.push(t); break;
    }
  }
  return true;
}

// ---------------------------------------------------------------- AI
function aiThink(f) {
  const ai = f.ai, s = ai.skill, R = f.def.atk.range * T;
  let best = null, bs = 1e9; const sight = T * (G.mode === 'survival' ? 9.5 : 14);
  for (const e of G.fighters) {
    if (!e.alive || e.team === f.team) continue;
    const d = hyp(e.x - f.x, e.y - f.y); let sc;
    if (e.safe) { if (ai.role === 'def') continue; sc = d + T * 5; }
    else { if (!teamSees(f, e) || d > sight) continue; sc = d + (e.hp / e.maxHp) * 130 - (e === ai.target ? 100 : 0) + (e.pet ? T * 1.5 : 0); }
    if (sc < bs) { bs = sc; best = e; }
  }
  ai.target = best; if (best) ai.seen = { x: best.x, y: best.y, t: G.time };
  const td = best ? hyp(best.x - f.x, best.y - f.y) : 1e9, hpF = f.hp / f.maxHp;
  if (ai.fleeing && (hpF > 0.62 || !best && G.time - f.hurtT > 2.5)) ai.fleeing = false;
  if (!ai.fleeing && s > 0.18 && hpF < 0.2 + 0.18 * s && best && td < T * 9) ai.fleeing = true;
  let goal = null; ai.mode = 'obj';
  if (G.mode === 'survival') {
    const dc = hyp(f.x - G.cx, f.y - G.cy);
    if (dc > G.ring.r - T * 1.6) { const k = Math.max(0, G.ring.r - T * 4.5) / (dc || 1); goal = { x: G.cx + (f.x - G.cx) * k, y: G.cy + (f.y - G.cy) * k }; ai.mode = 'ring'; }
  }
  if (!goal && ai.fleeing) {
    ai.mode = 'flee';
    if (G.mode !== 'survival') goal = { x: f.sx, y: f.sy };
    else if (best) {
      const a = Math.atan2(f.y - best.y, f.x - best.x); let gx = f.x + Math.cos(a) * T * 6, gy = f.y + Math.sin(a) * T * 6;
      const dc = hyp(gx - G.cx, gy - G.cy), lim = Math.max(T, G.ring.r - T * 2); if (dc > lim) { gx = G.cx + (gx - G.cx) * lim / dc; gy = G.cy + (gy - G.cy) * lim / dc; }
      goal = { x: gx, y: gy };
    }
  }
  if (!goal && best) {
    const inZ = G.zone && hyp(f.x - G.zone.x, f.y - G.zone.y) < G.zone.r * 0.85;
    if (G.zone && !inZ && td > R * 1.15) goal = zonePoint(ai);
    else { goal = { x: best.x, y: best.y }; ai.mode = 'fight'; }
  }
  if (!goal) {
    if (G.zone) goal = zonePoint(ai);
    else if (G.safes && ai.role === 'def') { const s = G.safes[f.team]; goal = { x: s.x + (ai.zoff[0] * 3 + (f.team ? -2.5 : 2.5)) * T, y: s.y + ai.zoff[1] * 3 * T }; }
    else if (ai.seen && G.time - ai.seen.t < 3.5) goal = ai.seen;
    else {
      if (!ai.roam || G.time > ai.roamT || hyp(ai.roam.x - f.x, ai.roam.y - f.y) < T) {
        ai.roamT = G.time + rand(3, 6);
        if (G.mode === 'survival') { const a = rand(TAU), r = rand(0.1, 0.6) * Math.min(G.ring.r, G.W * T / 2 - T * 2); ai.roam = { x: G.cx + Math.cos(a) * r, y: G.cy + Math.sin(a) * r }; }
        else ai.roam = { x: G.cx + rand(-5, 5) * T + (f.team === 0 ? 2 : -2) * T, y: rand(2, G.H - 2) * T };
      }
      goal = ai.roam;
    }
  }
  const [gtx, gty] = freeTileNear(Math.floor(goal.x / T), Math.floor(goal.y / T));
  if (solidT(Math.floor(goal.x / T), Math.floor(goal.y / T))) goal = { x: (gtx + 0.5) * T, y: (gty + 0.5) * T };
  ai.goal = goal; ai.direct = walkClear(f.x, f.y, goal.x, goal.y);
  if (!ai.direct) ai.field = getField(goal.x, goal.y);
}
function zonePoint(ai) { return { x: G.zone.x + ai.zoff[0] * G.zone.r * 0.55, y: G.zone.y + ai.zoff[1] * G.zone.r * 0.55 }; }
function aiSuper(f, tg, td, see) {
  const s = f.def.sup, ai = f.ai;
  if (s.kind === 'mend') {
    let need = f.hp / f.maxHp < 0.55;
    for (const e of G.fighters) if (e.alive && e.team === f.team && e !== f && !e.safe && !e.pet && e.hp / e.maxHp < 0.5 && hyp(e.x - f.x, e.y - f.y) < s.range * T) need = true;
    if (need) trySuper(f, f.aim, 1); return;
  }
  if (s.kind === 'garden') {
    let who = f.hp / f.maxHp < 0.6 ? f : null;
    for (const e of G.fighters) if (e.alive && e.team === f.team && e !== f && !e.safe && !e.pet && e.hp / e.maxHp < 0.55 && hyp(e.x - f.x, e.y - f.y) < s.range * T) who = e;
    if (who) trySuper(f, Math.atan2(who.y - f.y, who.x - f.x), hyp(who.x - f.x, who.y - f.y) / (s.range * T)); return;
  }
  if (!tg) return;
  if (s.kind === 'turret') { if (td < T * 8) trySuper(f, Math.atan2(tg.y - f.y, tg.x - f.x), 1); return; }
  if (s.kind === 'hook') { if (see && movable(tg) && td < s.range * T * 0.85 && td > T * 2) trySuper(f, Math.atan2(tg.y - f.y, tg.x - f.x) + gauss() * (1 - ai.skill) * 0.12, 1); return; }
  const ang = Math.atan2(tg.y - f.y, tg.x - f.x) + gauss() * (1 - ai.skill) * 0.15;
  if (s.kind === 'vanish') { if (td < T * 7 || ai.fleeing) trySuper(f, ang, 1); return; }
  if (s.kind === 'dash') { if (see && td < T * 5.5 && (f.hp / f.maxHp > 0.4 || tg.hp < 2000)) trySuper(f, ang, 1); return; }
  if (s.kind === 'carpet') { if (td < s.range * T) trySuper(f, ang, td / (s.range * T)); return; }
  if (s.kind === 'rail') { if (td < s.range * T * 0.95) trySuper(f, ang, 1); return; }
  if (see && td < s.range * T * 0.9) trySuper(f, ang, 1);
}
function aiAct(f, dt) {
  const ai = f.ai, s = ai.skill, a = f.def.atk, R = a.range * T;
  ai.thinkT -= dt; if (ai.thinkT <= 0) { ai.thinkT = 0.2 + rand(0.14); aiThink(f); }
  const tg = ai.target && ai.target.alive ? ai.target : null;
  const td = tg ? hyp(tg.x - f.x, tg.y - f.y) : 1e9;
  const see = tg && (a.kind === 'lob' || los(f.x, f.y, tg.x, tg.y));
  let mx = 0, my = 0;
  if (ai.mode === 'fight' && tg && see && td < R * 1.05) {
    const pref = R * (a.kind === 'slash' ? 0.55 : a.kind === 'shotgun' ? 0.6 : 0.8), ang = Math.atan2(tg.y - f.y, tg.x - f.x);
    ai.strafeT -= dt; if (ai.strafeT <= 0) { ai.strafeT = rand(0.35, 1.3); ai.strafe *= -1; }
    let rad = td > pref ? 1 : td < pref * 0.72 ? -1 : 0;
    if (f.ammo < 1 && a.kind !== 'slash' && s > 0.3) rad = -1;
    if (G.zone) { const zx = G.zone.x - f.x, zy = G.zone.y - f.y, zd = hyp(zx, zy); if (zd > G.zone.r * 0.7) { mx += zx / zd * 0.6; my += zy / zd * 0.6; } }
    mx += Math.cos(ang) * rad + Math.cos(ang + Math.PI / 2) * ai.strafe * 0.85; my += Math.sin(ang) * rad + Math.sin(ang + Math.PI / 2) * ai.strafe * 0.85;
  } else if (ai.goal) {
    const gx = ai.goal.x - f.x, gy = ai.goal.y - f.y, gd = hyp(gx, gy);
    if (gd > T * 0.45) {
      let d = null; if (!ai.direct && ai.field) d = followField(f, ai.field);
      if (!d) d = [gx / gd, gy / gd]; mx = d[0]; my = d[1];
    } else if (G.zone && ai.mode === 'obj') { ai.zoff = [rand(-1, 1), rand(-1, 1)]; }
  }
  // dodge incoming fire
  if (s > 0.3) {
    for (const p of G.proj) {
      if (p.team === f.team) continue; const dx = f.x - p.x, dy = f.y - p.y; if (Math.abs(dx) > T * 4.5 || Math.abs(dy) > T * 4.5) continue;
      const sp = hyp(p.vx, p.vy) || 1, ux = p.vx / sp, uy = p.vy / sp; if (dx * ux + dy * uy < 0) continue;
      const perp = -dx * uy + dy * ux;
      if (Math.abs(perp) < f.r + p.r + 16) { const sg = perp >= 0 ? 1 : -1; mx += -uy * sg * 1.7 * s; my += ux * sg * 1.7 * s; break; }
    }
    for (const l of G.lobs) {
      if (l.team === f.team) continue; const dx = f.x - l.tx, dy = f.y - l.ty, d = hyp(dx, dy);
      if (d < l.splash + f.r + 20) { const k = 2 * s / (d || 1); mx += (d ? dx : 1) * k; my += dy * k; }
    }
  }
  for (const o of G.fighters) { if (o === f || !o.alive || o.team !== f.team) continue; const dx = f.x - o.x, dy = f.y - o.y, d = hyp(dx, dy); if (d < 56 && d > 0.1) { mx += dx / d * 0.5; my += dy / d * 0.5; } }
  // unstick
  ai.stuckT += dt;
  if (ai.stuckT > 0.6) { if (hyp(f.x - ai.lx, f.y - ai.ly) < 10 && (mx || my) && ai.mode !== 'fight') { const an = rand(TAU); ai.jx = Math.cos(an); ai.jy = Math.sin(an); ai.jukeT = 0.35; } ai.stuckT = 0; ai.lx = f.x; ai.ly = f.y; }
  if (ai.jukeT > 0) { ai.jukeT -= dt; mx = ai.jx; my = ai.jy; }
  const m = hyp(mx, my); if (m > 1) { mx /= m; my /= m; }
  f.mvx = mx; f.mvy = my;
  // attack
  ai.fireT -= dt;
  const calm = ai.fleeing && G.time - f.hurtT > 1.2 && td > R * 0.6;
  if (tg && see && f.ammo >= 1 && ai.fireT <= 0 && !calm && td < R * 0.97 + (a.kind === 'slash' ? tg.r * 0.5 : 0)) {
    const lead = 0.25 + 0.75 * s, tt = a.kind === 'lob' ? a.air : a.kind === 'slash' ? 0 : td / a.pspeed;
    const px = tg.x + tg.vx * tt * lead, py = tg.y + tg.vy * tt * lead;
    const ang = Math.atan2(py - f.y, px - f.x) + gauss() * (1 - s) * 0.2;
    tryAttack(f, ang, clamp(hyp(px - f.x, py - f.y) / R, 0, 1));
    ai.fireT = lerp(1.0, 0.3, s) + rand(0.25);
  }
  if (f.sup >= 1) { ai.supT -= dt; if (ai.supT <= 0) { ai.supT = lerp(1.2, 0.3, s); aiSuper(f, tg, td, see); } }
}

// ---------------------------------------------------------------- input
const input = {
  keys: {}, move: null, atk: null, sp: null, fireQ: null, supQ: null, mouse: null,
  reset() { this.move = this.atk = this.sp = this.fireQ = this.supQ = null; this.keys = {}; },
};
const STICK = () => 62 * UI;
const AIM_DEAD = 0.2; // drags shorter than this count as a tap
const aimMag = m => clamp((m - AIM_DEAD) / (1 - AIM_DEAD) * 0.8 + 0.2, 0, 1);
const atkBtn = () => ({ x: VW - safe.r - 118 * UI, y: VH - safe.b - 128 * UI, r: 60 * UI });
const supBtn = () => ({ x: VW - safe.r - 262 * UI, y: VH - safe.b - 88 * UI, r: 46 * UI });
function inMatch() { return G && !paused && !G.shown; }
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); audio(); if (!inMatch()) return;
  if (e.pointerType === 'mouse') {
    input.mouse = { x: e.clientX, y: e.clientY }; const q = mouseAim();
    if (e.button === 2) input.supQ = q; else input.fireQ = q; return;
  }
  const x = e.clientX, y = e.clientY, sb = supBtn();
  if (!input.sp && hyp(x - sb.x, y - sb.y) < sb.r * 1.35) input.sp = { id: e.pointerId, ox: sb.x, oy: sb.y, x, y };
  else if (x > VW * 0.5 && !input.atk) input.atk = { id: e.pointerId, ox: x, oy: y, x, y };
  else if (x <= VW * 0.5 && !input.move) input.move = { id: e.pointerId, ox: x, oy: y, x, y };
});
cv.addEventListener('pointermove', e => {
  e.preventDefault();
  if (e.pointerType === 'mouse') { input.mouse = { x: e.clientX, y: e.clientY }; return; }
  for (const k of ['move', 'atk', 'sp']) { const s = input[k]; if (s && s.id === e.pointerId) { s.x = e.clientX; s.y = e.clientY; if (k !== 'move') { (s.h = s.h || []).push([e.timeStamp, s.x, s.y]); if (s.h.length > 16) s.h.shift(); } } }
  const m = input.move; if (m) { const d = hyp(m.x - m.ox, m.y - m.oy), R = STICK(); if (d > R * 1.6) { const k = (d - R * 1.6) / d; m.ox += (m.x - m.ox) * k; m.oy += (m.y - m.oy) * k; } }
});
function stickVec(s) { const dx = s.x - s.ox, dy = s.y - s.oy, d = hyp(dx, dy), R = STICK(); return { ang: Math.atan2(dy, dx), mag: clamp(d / R, 0, 1), d }; }
function endPointer(e, cancel) {
  if (e.pointerType === 'mouse') return;
  for (const k of ['move', 'atk', 'sp']) {
    const s = input[k]; if (!s || s.id !== e.pointerId) continue; input[k] = null;
    if (k === 'move' || cancel || !inMatch()) continue;
    // a finger rolls a little as it lifts: aim from where it rested just before, unless that was still inside the dead zone
    if (s.h) for (let i = s.h.length - 1; i >= 0; i--) if (s.h[i][0] <= e.timeStamp - 70) {
      const o = { ox: s.ox, oy: s.oy, x: s.h[i][1], y: s.h[i][2] }; if (stickVec(o).mag >= AIM_DEAD) { s.x = o.x; s.y = o.y; } break;
    }
    const v = stickVec(s), q = v.mag < AIM_DEAD ? { auto: true } : { ang: v.ang, mag: aimMag(v.mag) };
    if (k === 'atk') input.fireQ = q; else input.supQ = q;
  }
}
cv.addEventListener('pointerup', e => { e.preventDefault(); endPointer(e, false); });
cv.addEventListener('pointercancel', e => endPointer(e, true));
cv.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());
window.addEventListener('keydown', e => {
  input.keys[e.code] = true;
  if (!inMatch()) return;
  if (e.code === 'Space' || e.code === 'KeyE') { input.supQ = input.mouse ? mouseAim() : { auto: true }; e.preventDefault(); }
  if (e.code === 'KeyF') input.fireQ = { auto: true };
  if (e.code === 'Escape' || e.code === 'KeyP') pauseGame();
});
window.addEventListener('keyup', e => { input.keys[e.code] = false; });
function mouseAim() {
  const p = G.player, wx = (input.mouse.x - VW / 2) / G.cam.scale + G.cam.x, wy = (input.mouse.y - VH / 2) / G.cam.scale + G.cam.y;
  return { ang: Math.atan2(wy - p.y, wx - p.x), mag: clamp(hyp(wx - p.x, wy - p.y) / (p.def.atk.range * T), 0, 1) };
}
function autoAim(p, range, speed, air) {
  let best = null, bs = 1e9, bd = 1e9;
  for (const e of G.fighters) {
    if (!e.alive || e.team === p.team || !teamSees(p, e)) continue; const d = hyp(e.x - p.x, e.y - p.y);
    const sc = d + (air || los(p.x, p.y, e.x, e.y) ? 0 : T * 4) - (e === p.lastTap ? T * 1.5 : 0) + (e.safe ? T * 2 : 0);
    if (sc < bs) { bs = sc; bd = d; best = e; }
  }
  if (!best || bd > Math.max(range * 1.6, T * 9)) { p.lastTap = null; return { ang: p.aim, mag: 1 }; }
  p.lastTap = best;
  const tt = air || (speed ? bd / speed : 0), px = best.x + best.vx * tt * 0.7, py = best.y + best.vy * tt * 0.7;
  return { ang: Math.atan2(py - p.y, px - p.x), mag: clamp(hyp(px - p.x, py - p.y) / range, 0, 1) };
}
function playerInput(p, dt) {
  if (G.auto) { if (p.alive) aiAct(p, dt); return; }
  let mx = 0, my = 0; const k = input.keys;
  if (k.KeyA || k.ArrowLeft) mx -= 1; if (k.KeyD || k.ArrowRight) mx += 1; if (k.KeyW || k.ArrowUp) my -= 1; if (k.KeyS || k.ArrowDown) my += 1;
  if (input.move) { const v = stickVec(input.move); if (v.mag > 0.16) { mx = Math.cos(v.ang) * v.mag; my = Math.sin(v.ang) * v.mag; } }
  const m = hyp(mx, my); if (m > 1) { mx /= m; my /= m; }
  p.mvx = mx; p.mvy = my;
  if (input.fireQ) { let q = input.fireQ; input.fireQ = null; const a = p.def.atk; if (q.auto) q = autoAim(p, a.range * T, a.pspeed, a.air); tryAttack(p, q.ang, q.mag); }
  if (input.supQ) { let q = input.supQ; input.supQ = null; const s = p.def.sup; if (q.auto) q = autoAim(p, (s.range || 6) * T, s.pspeed, s.air); if (!trySuper(p, q.ang, q.mag) && p.alive) sfx('empty'); }
}

// ---------------------------------------------------------------- simulation
function resolve(f) {
  const r = f.r, x0 = Math.floor((f.x - r) / T), x1 = Math.floor((f.x + r) / T), y0 = Math.floor((f.y - r) / T), y1 = Math.floor((f.y + r) / T);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (!solidT(tx, ty)) continue;
    const nx = clamp(f.x, tx * T, tx * T + T), ny = clamp(f.y, ty * T, ty * T + T), dx = f.x - nx, dy = f.y - ny, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) continue;
    if (d2 > 0.0001) { const d = Math.sqrt(d2), p = (r - d) / d; f.x += dx * p; f.y += dy * p; }
    else { const cx = (tx + 0.5) * T, cy = (ty + 0.5) * T; if (Math.abs(f.x - cx) > Math.abs(f.y - cy)) f.x = cx + Math.sign(f.x - cx || 1) * (T / 2 + r); else f.y = cy + Math.sign(f.y - cy || 1) * (T / 2 + r); }
  }
}
function turretAct(t, dt) {
  t.flash -= dt; t.revealT = 1; t.cd -= dt; t.hp -= t.maxHp * 0.045 * dt; if (t.hp <= 0) { kill(t, null); return; }
  if (t.cd > 0 || G.over) return;
  let best = null, bd = t.def.atk.range * T;
  for (const e of G.fighters) { if (!e.alive || e.team === t.team || !canSee(t, e)) continue; const d = hyp(e.x - t.x, e.y - t.y); if (d < bd && los(t.x, t.y, e.x, e.y)) { bd = d; best = e; } }
  if (!best) { t.cd = 0.15; return; }
  const tt = bd / t.def.atk.pspeed; t.aim = Math.atan2(best.y + best.vy * tt * 0.6 - t.y, best.x + best.vx * tt * 0.6 - t.x);
  spawnProj(t, t.aim, t.def.atk, t.pow, { owner: t.owner }); sfx('shoot', t.x, t.y); t.cd = t.every;
}
function smash(b) {
  const x0 = Math.floor((b.x - b.r) / T), x1 = Math.floor((b.x + b.r) / T), y0 = Math.floor((b.y - b.r) / T), y1 = Math.floor((b.y + b.r) / T);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (tx < 1 || ty < 1 || tx >= G.W - 1 || ty >= G.H - 1) continue; const k = ty * G.W + tx; if (!G.grid[k]) continue;
    const nx = clamp(b.x, tx * T, tx * T + T), ny = clamp(b.y, ty * T, ty * T + T); if (hyp(b.x - nx, b.y - ny) > b.r) continue;
    const wasWall = G.grid[k] === 1; G.grid[k] = 0; G.fields.clear();
    if (G.mapCv) { const c = G.mapCv.getContext('2d'); c.fillStyle = G.theme.floor[(tx + ty) & 1]; c.fillRect(tx * T, ty * T, T, T); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(tx * T + 8, ty * T + 8, T - 16, T - 16); }
    if (wasWall) { burstFx((tx + 0.5) * T, (ty + 0.5) * T, G.theme.wallTop, 10, 260); sfx('boom', b.x, b.y); G.shake = Math.max(G.shake, 4); }
  }
}
function bossAct(b, dt) {
  b.flash -= dt; b.revealT = 1; if (G.over) return;
  const rage = b.hp < b.maxHp * 0.4 ? 1.4 : 1, ox = b.x, oy = b.y;
  let tg = null, bd = 1e9;
  for (const e of G.fighters) { if (!e.alive || e.team === b.team) continue; const d = hyp(e.x - b.x, e.y - b.y) + (e.pet ? T * 3 : 0); if (d < bd) { bd = d; tg = e; } }
  if (b.dash) {
    const d = b.dash; b.x += Math.cos(d.ang) * d.v * dt; b.y += Math.sin(d.ang) * d.v * dt; d.t -= dt;
    for (const e of G.fighters) { if (!e.alive || e.team === b.team || d.hit.has(e)) continue; if (hyp(e.x - b.x, e.y - b.y) < b.r + e.r + 8) { d.hit.add(e); damage(e, d.dmg, b); if (movable(e)) { e.kx += Math.cos(d.ang) * 700; e.ky += Math.sin(d.ang) * 700; } } }
    if (d.t <= 0) b.dash = null;
  } else if (b.wind) {
    b.wind.t -= dt; if (b.wind.t <= 0) { b.dash = { ang: b.wind.ang, t: 0.5, v: 1150, hit: new Set(), dmg: 1500 * b.pow }; b.wind = null; sfx('sup', b.x, b.y); }
  } else if (tg) {
    const ang = Math.atan2(tg.y - b.y, tg.x - b.x); b.aim = ang; b.rootT -= dt;
    if (bd > T * 2.2 && b.rootT <= 0) { b.x += Math.cos(ang) * b.spd * rage * dt; b.y += Math.sin(ang) * b.spd * rage * dt; }
    b.t1 -= dt * rage; b.t2 -= dt * rage; b.t3 -= dt * rage; b.t4 -= dt * rage;
    if (b.t1 <= 0) { b.t1 = 1.8; for (let i = -3; i <= 3; i++) spawnProj(b, ang + i * 0.17, b.def.atk, 400 * b.pow, {}); sfx('blast', b.x, b.y); }
    if (b.t2 <= 0 && bd < T * 4.5) { b.t2 = 6.5; b.rootT = 1; G.lobs.push({ sx: b.x, sy: b.y, tx: b.x, ty: b.y, t: 0, dur: 0.95, dmg: 1700 * b.pow, splash: 3.3 * T, team: b.team, owner: b, color: '#fff', heal: 0, ground: true }); }
    if (b.t3 <= 0) {
      b.t3 = 8.5;
      for (const e of G.fighters) if (e.alive && e.team !== b.team && !e.pet) for (let i = 0; i < 2; i++)
        G.lobs.push({ sx: b.x, sy: b.y, tx: clamp(e.x + rand(-1.6, 1.6) * T, T, (G.W - 1) * T), ty: clamp(e.y + rand(-1.6, 1.6) * T, T, (G.H - 1) * T), t: -i * 0.25, dur: 1.2, dmg: 1050 * b.pow, splash: 1.45 * T, team: b.team, owner: b, color: b.def.color, heal: 0 });
      sfx('lob', b.x, b.y);
    }
    if (b.t4 <= 0 && bd > T * 3) { b.t4 = 10; b.wind = { ang, t: 0.75 }; }
  }
  b.x = clamp(b.x, T + b.r, (G.W - 1) * T - b.r); b.y = clamp(b.y, T + b.r, (G.H - 1) * T - b.r);
  smash(b); b.vx = (b.x - ox) / dt; b.vy = (b.y - oy) / dt;
}
function updFighter(f, dt) {
  if (f.pet) { if (f.alive) turretAct(f, dt); return; }
  if (f.safe) { f.flash -= dt; f.revealT = 1; return; }
  if (f.boss) { if (f.alive) bossAct(f, dt); return; }
  if (!f.alive) { if (G.mode !== 'survival' && !G.over) { f.respT -= dt; if (f.respT <= 0) respawn(f); } return; }
  f.revealT -= dt; f.shieldT -= dt; f.flash -= dt; if (f.invisT > 0) f.invisT -= dt;
  if (f.stunT > 0) { f.stunT -= dt; f.mvx = f.mvy = 0; f.burst = null; }
  if (f.ammo < 3) f.ammo = Math.min(3, f.ammo + dt / f.reload);
  if (G.time - Math.max(f.hurtT, f.actT) > f.regenT && f.hp < f.maxHp) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.13 * dt);
  if (f.burst) {
    const b = f.burst, a = f.def.atk; b.t -= dt;
    while (b.n > 0 && b.t <= 0) { spawnProj(f, b.ang + rand(-0.02, 0.02), a, a.dmg * b.dm, {}); sfx('shoot', f.x, f.y); b.n--; b.t += a.gap; }
    if (b.n <= 0) f.burst = null;
  }
  const ox = f.x, oy = f.y; let vx, vy;
  if (f.pull) {
    const o = f.pull.to, a = Math.atan2(f.y - o.y, f.x - o.x), gx = o.x + Math.cos(a) * (o.r + f.r + 6), gy = o.y + Math.sin(a) * (o.r + f.r + 6), k = Math.min(1, dt / f.pull.t);
    vx = (gx - f.x) * k / dt; vy = (gy - f.y) * k / dt; f.pull.t -= dt; if (f.pull.t <= 0.001) f.pull = null; f.kx = f.ky = 0;
  } else if (f.dash) {
    const d = f.dash; vx = Math.cos(d.ang) * d.v; vy = Math.sin(d.ang) * d.v; d.t -= dt;
    for (const e of G.fighters) {
      if (!e.alive || e.team === f.team || d.hit.has(e)) continue;
      if (hyp(e.x - f.x, e.y - f.y) < f.r + e.r + 12) { d.hit.add(e); damage(e, d.dmg, f); if (movable(e)) { e.kx += Math.cos(d.ang) * 620; e.ky += Math.sin(d.ang) * 620; } }
    }
    if (Math.random() < 0.6) burstFx(f.x, f.y, f.def.color, 1, 80);
    if (d.t <= 0) { f.dash = null; if (f.key === 'brick' && perk(f, 1)) explode(f.x, f.y, T * 1.9, 700 * f.mul, f, f.team); }
  } else {
    const sp = f.spd * (f.invisT > 0 ? 1.3 : 1); vx = f.mvx * sp; vy = f.mvy * sp;
    if (f.lunge) { vx += Math.cos(f.lunge.ang) * 420; vy += Math.sin(f.lunge.ang) * 420; f.lunge.t -= dt; if (f.lunge.t <= 0) f.lunge = null; }
    if ((f.mvx || f.mvy) && G.time - f.actT > (f.isPlayer ? 1.2 : 0.35)) f.aim = Math.atan2(f.mvy, f.mvx);
  }
  vx += f.kx; vy += f.ky; const kd = Math.pow(0.002, dt); f.kx *= kd; f.ky *= kd;
  f.x += vx * dt; resolve(f); f.y += vy * dt; resolve(f);
  f.vx = (f.x - ox) / dt; f.vy = (f.y - oy) / dt;
  f.inBush = tileAt(f.x, f.y) === 3;
  if (G.ring && !G.over) { const d = hyp(f.x - G.cx, f.y - G.cy); if (d > G.ring.r) { f.ringT = (f.ringT || 0) + dt; if (f.ringT > 0.5) { f.ringT = 0; damage(f, 240 + G.time * 2.5, null); } } }
}
function updProj(dt) {
  for (let i = G.proj.length - 1; i >= 0; i--) {
    const p = G.proj[i], sp = hyp(p.vx, p.vy), total = sp * dt, steps = Math.ceil(total / 12); let dead = false;
    for (let s = 0; s < steps && !dead; s++) {
      const st = total / steps; p.x += p.vx / sp * st; p.y += p.vy / sp * st; p.left -= st;
      if (p.kind !== 'rail' && wallAt(p.x, p.y)) { dead = true; break; }
      for (const e of G.fighters) {
        if (!e.alive || e.team === p.team) continue;
        if (hyp(e.x - p.x, e.y - p.y) < e.r + p.r) {
          const dm = p.dmg * (p.far && p.range0 - p.left > T * 6 ? 1.25 : 1);
          if (p.pierce) { if (p.hit.has(e)) continue; p.hit.add(e); damage(e, dm, p.owner); }
          else {
            if (p.kind !== 'rocket') damage(e, dm, p.owner);
            if (p.kind === 'hook' && e.alive && movable(e) && p.owner.alive) { e.pull = { to: p.owner, t: 0.24 }; e.stunT = 0.85 + (perk(p.owner, 0) ? 0.5 : 0); e.dash = null; }
            dead = true; break;
          }
        }
      }
      if (p.left <= 0) dead = true;
    }
    if (dead) {
      if (p.kind === 'rocket') explode(p.x, p.y, p.splash, p.dmg, p.owner, p.team); else { burstFx(p.x, p.y, p.color, 4, 140); addFx({ kind: 'spark', x: p.x, y: p.y - 12, r: rand(TAU), dur: 0.18, color: '#fff3c0' }); }
      G.proj.splice(i, 1);
    }
  }
  for (let i = G.lobs.length - 1; i >= 0; i--) {
    const l = G.lobs[i]; l.t += dt;
    if (l.t >= l.dur) { explode(l.tx, l.ty, l.splash, l.dmg, l.owner, l.team, l.heal); G.lobs.splice(i, 1); }
  }
}
function scores() {
  if (G.zone) return [Math.floor(G.zone.prog[0]), Math.floor(G.zone.prog[1])];
  if (G.safes) return G.safes.map(s => Math.ceil(s.hp / s.maxHp * 1000) / 10);
  return G.score;
}
function endMatch() {
  if (G.over) return;
  let win, title, sub;
  if (G.mode === 'survival') { win = G.place <= 3; title = win ? (G.place === 1 ? 'Last one standing' : 'Top three') : 'Knocked out'; sub = 'You placed ' + G.place + ' of 8'; }
  else if (G.mode === 'boss') {
    const b = G.boss; win = !b.alive; title = win ? 'Boss defeated' : 'Defeat';
    sub = win ? b.name + ' is down' : b.name + ' had ' + Math.ceil(b.hp / b.maxHp * 100) + '% health left';
  } else if (G.mode === 'heist') {
    const [a, b] = scores(); win = a > b; title = win ? 'Victory' : 'Defeat'; sub = 'Your safe ' + Math.ceil(a) + '%  :  ' + Math.ceil(b) + '% Their safe';
  } else {
    const [a, b] = scores();
    win = a > b; title = win ? 'Victory' : 'Defeat'; sub = 'Blue ' + a + '  :  ' + b + ' Red';
  }
  G.over = { win, title, sub }; G.overT = 0;
}
function step(dt) {
  if (G.countdown > 0) {
    G.countdown -= dt; const c = Math.ceil(G.countdown - 0.2);
    if (c !== G.lastCount) { G.lastCount = c; if (c > 0 && c <= 3) sfx('count'); else if (c === 0) sfx('go'); }
    updCam(dt); return;
  }
  if (G.over) { G.overT += dt; dt *= 0.35; if (G.overT > 1.7 && !G.shown) { G.shown = true; finishMatch(); } }
  G.time += dt;
  playerInput(G.player, dt);
  for (const f of G.fighters) { if (f.ai && f !== G.player && f.alive && !G.over) aiAct(f, dt); if (G.over && f !== G.player) { f.mvx = f.mvy = 0; } updFighter(f, dt); }
  updProj(dt);
  for (let i = G.pools.length - 1; i >= 0; i--) {
    const q = G.pools[i]; q.t += dt; q.tick -= dt;
    if (q.tick <= 0) { q.tick = 0.5; for (const e of G.fighters) { if (!e.alive || hyp(e.x - q.x, e.y - q.y) > q.r + e.r) continue; if (e.team === q.team) heal(e, q.hps * 0.5); else if (q.thorns) damage(e, q.thorns * 0.5, q.owner); } }
    if (q.t >= q.dur) G.pools.splice(i, 1);
  }
  if (G.fighters.some(f => f.pet && !f.alive)) G.fighters = G.fighters.filter(f => f.alive || !f.pet);
  if (!fastSim) {
    for (let i = G.fx.length - 1; i >= 0; i--) { const e = G.fx[i]; e.t += dt; if (e.kind === 'p') { e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= 0.92; e.vy *= 0.92; } if (e.t >= e.dur) G.fx.splice(i, 1); }
    for (let i = G.texts.length - 1; i >= 0; i--) { const e = G.texts[i]; e.t += dt; e.y -= 40 * dt; if (e.t > 0.8) G.texts.splice(i, 1); }
  }
  for (let i = G.feed.length - 1; i >= 0; i--) { G.feed[i].t += dt; if (G.feed[i].t > 4) G.feed.splice(i, 1); }
  if (!G.over) {
    if (G.mode !== 'survival') {
      G.timeLeft -= dt;
      if (G.zone) {
        let a = 0, b = 0; for (const f of G.fighters) if (f.alive && !f.pet && hyp(f.x - G.zone.x, f.y - G.zone.y) < G.zone.r) { if (f.team === 0) a++; else b++; }
        G.zone.hold = a > b ? 0 : b > a ? 1 : -1;
        if (G.zone.hold >= 0) { G.zone.prog[G.zone.hold] = Math.min(100, G.zone.prog[G.zone.hold] + dt * 100 / 60); if (G.zone.prog[G.zone.hold] >= 100) endMatch(); }
      }
      if (G.timeLeft <= 0 && !G.over) {
        G.timeLeft = 0;
        const [a, b] = scores();
        if (G.mode === 'boss' || a !== b) endMatch(); else G.overtime = true;
      }
    } else {
      const k = clamp((G.time - 12) / 125, 0, 1); G.ring.r = lerp(G.ring.r0, G.ring.r1, k);
    }
  }
  updCam(dt);
}
function updCam(dt) {
  const p = G.player, c = G.cam;
  c.scale = Math.sqrt(VW * VH / (T * T * 200)) || 1;
  const k = 1 - Math.pow(0.0005, dt); c.x += (p.x - c.x) * k; c.y += (p.y - c.y) * k;
  const hw = VW / 2 / c.scale, hh = VH / 2 / c.scale, mw = G.W * T, mh = G.H * T;
  c.x = mw < hw * 2 ? mw / 2 : clamp(c.x, hw, mw - hw); c.y = mh < hh * 2 ? mh / 2 : clamp(c.y, hh, mh - hh);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 40);
}

// ---------------------------------------------------------------- rendering
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function footRing(c, r, ring) { c.fillStyle = ring; c.globalAlpha *= 0.2; c.beginPath(); c.ellipse(0, r * 0.42, r * 1.05, r * 0.56, 0, 0, TAU); c.fill(); c.globalAlpha /= 0.2; c.strokeStyle = ring; c.lineWidth = Math.max(3, r * 0.13); c.stroke(); }
function drawSpecial(c, key, r, aim, ring) {
  footRing(c, r, ring);
  if (key === 'turret') {
    const h = r * 0.9; c.fillStyle = '#1b2030'; rr(c, -r * 0.85, -r * 0.5, r * 1.7, r * 1.3, 6); c.fill();
    let g = c.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, '#4a5470'); g.addColorStop(1, '#262c40'); c.fillStyle = g; rr(c, -r * 0.85, -r * 0.5 - h, r * 1.7, r * 1.3, 6); c.fill();
    c.fillStyle = '#2b3145'; c.fillRect(-r * 0.85, -h + r * 0.2, r * 1.7, h - r * 0.1);
    c.save(); c.translate(0, -h + r * 0.1); c.rotate(aim); c.fillStyle = '#16363a'; c.fillRect(0, -r * 0.24, r * 1.55, r * 0.48); c.fillStyle = '#37d6d0'; c.fillRect(0, -r * 0.2, r * 1.5, r * 0.2); c.restore();
    g = c.createRadialGradient(-r * 0.15, -h - r * 0.1, 1, 0, -h + r * 0.1, r * 0.55); g.addColorStop(0, '#9af5f0'); g.addColorStop(1, '#1f8f8b'); c.fillStyle = g; c.beginPath(); c.arc(0, -h + r * 0.1, r * 0.5, 0, TAU); c.fill();
  } else if (key === 'safe') {
    const h = r * 0.8; c.fillStyle = '#5b410c'; rr(c, -r, -r * 0.3, r * 2, r * 1.3, 8); c.fill();
    let g = c.createLinearGradient(0, -r * 0.2, 0, r); g.addColorStop(0, '#b8932f'); g.addColorStop(1, '#6e500f'); c.fillStyle = g; c.fillRect(-r, -h + r * 0.5, r * 2, h + r * 0.2);
    g = c.createLinearGradient(-r, -h - r, r, -h + r); g.addColorStop(0, '#f6dc86'); g.addColorStop(1, '#c79a2e'); c.fillStyle = g; rr(c, -r, -r * 0.9 - h, r * 2, r * 1.5, 8); c.fill();
    c.strokeStyle = '#7d5a12'; c.lineWidth = 4; const cy = -h - r * 0.15; c.beginPath(); c.ellipse(0, cy, r * 0.42, r * 0.32, 0, 0, TAU); c.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; c.beginPath(); c.moveTo(0, cy); c.lineTo(Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.32); c.stroke(); }
  } else {
    const col = DEF('boss').color, by = -r * 0.45;
    c.fillStyle = '#15101f'; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * r * 0.45, r * 0.5, r * 0.34, r * 0.2, 0, 0, TAU); c.fill(); }
    c.fillStyle = '#e9ecff'; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * r * 0.45, by - r * 0.7); c.lineTo(sx * r * 1.15, by - r * 1.5); c.lineTo(sx * r * 0.95, by - r * 0.3); c.closePath(); c.fill(); }
    const g = c.createRadialGradient(-r * 0.35, by - r * 0.45, r * 0.1, 0, by, r * 1.05); g.addColorStop(0, shadeHex(col, 1.7)); g.addColorStop(0.6, col); g.addColorStop(1, shadeHex(col, 0.45));
    c.fillStyle = g; c.strokeStyle = '#150d22'; c.lineWidth = 4; c.beginPath(); c.arc(0, by, r, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.arc(0, by, r * 0.94, 0.2, Math.PI - 0.2); c.fill();
    const ex = Math.cos(aim) * r * 0.4, ey = by + Math.sin(aim) * r * 0.3, px = -Math.sin(aim) * r * 0.34, py = Math.cos(aim) * r * 0.26;
    for (const s of [-1, 1]) { c.fillStyle = '#ffdd55'; c.beginPath(); c.arc(ex + px * s, ey + py * s, r * 0.2, 0, TAU); c.fill(); c.fillStyle = '#c4161c'; c.beginPath(); c.arc(ex + px * s + Math.cos(aim) * 3, ey + py * s + Math.sin(aim) * 3, r * 0.1, 0, TAU); c.fill(); }
  }
}
function drawWeapon(c, key, r, aim) {
  c.save(); c.translate(0, -r * 0.12); c.rotate(aim); c.fillStyle = '#232838';
  if (key === 'rook') { c.fillRect(r * 0.3, -r * 0.2, r * 1.15, r * 0.4); c.fillStyle = '#6d7791'; c.fillRect(r * 0.3, -r * 0.2, r * 1.15, r * 0.12); }
  else if (key === 'brick') { c.fillRect(r * 0.3, -r * 0.32, r * 1.0, r * 0.64); c.fillStyle = '#6d7791'; c.fillRect(r * 0.3, -r * 0.32, r * 1.0, r * 0.16); c.fillStyle = '#0d0f16'; c.fillRect(r * 1.2, -r * 0.26, r * 0.1, r * 0.52); }
  else if (key === 'lynx') { c.fillRect(r * 0.2, -r * 0.12, r * 1.75, r * 0.24); c.fillStyle = '#8d97b3'; c.fillRect(r * 0.2, -r * 0.12, r * 1.75, r * 0.08); c.fillStyle = '#232838'; c.fillRect(r * 0.75, -r * 0.3, r * 0.45, r * 0.2); }
  else if (key === 'pip') { c.beginPath(); c.arc(r * 1.05, 0, r * 0.36, 0, TAU); c.fill(); c.fillStyle = '#5a6278'; c.beginPath(); c.arc(r * 0.95, -r * 0.1, r * 0.14, 0, TAU); c.fill(); c.fillStyle = '#ff7a3d'; c.beginPath(); c.arc(r * 1.4, -r * 0.2, r * 0.13, 0, TAU); c.fill(); }
  else if (key === 'sol') { const g = c.createRadialGradient(r * 1.1, 0, 1, r * 1.1, 0, r * 0.42); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,240,150,.25)'); c.fillStyle = g; c.beginPath(); c.arc(r * 1.1, 0, r * 0.42, 0, TAU); c.fill(); }
  else if (key === 'wisp') { c.fillStyle = '#e9ecff'; c.beginPath(); c.moveTo(r * 0.6, -r * 0.2); c.lineTo(r * 1.75, 0); c.lineTo(r * 0.6, r * 0.2); c.closePath(); c.fill(); c.fillStyle = '#232838'; c.fillRect(r * 0.45, -r * 0.3, r * 0.14, r * 0.6); }
  else if (key === 'gizmo') { c.fillRect(r * 0.3, -r * 0.16, r * 1.0, r * 0.32); c.fillStyle = '#ffd23f'; c.fillRect(r * 1.1, -r * 0.3, r * 0.22, r * 0.6); }
  else if (key === 'fern') { c.fillStyle = '#3d7420'; c.beginPath(); c.ellipse(r * 1.05, 0, r * 0.42, r * 0.26, 0, 0, TAU); c.fill(); c.fillStyle = '#7ccb45'; c.beginPath(); c.ellipse(r * 1.0, -r * 0.06, r * 0.26, r * 0.13, 0, 0, TAU); c.fill(); }
  else if (key === 'tug') { c.fillStyle = '#3d4756'; c.beginPath(); c.arc(r * 1.05, 0, r * 0.44, 0, TAU); c.fill(); c.fillStyle = '#8795a8'; c.beginPath(); c.arc(r * 0.95, -r * 0.1, r * 0.2, 0, TAU); c.fill(); }
  c.restore();
}
const SKIN = { rook: '#f3c9a0', brick: '#c98f62', lynx: '#f6d7bd', pip: '#f3c9a0', sol: '#8c5a3c', wisp: '#f6d7bd', gizmo: '#e2b58c', fern: '#a8744e', tug: '#e2b58c' };
function drawBody(c, key, r, aim, ring, walk) {
  if (!isFinite(aim)) aim = 0;
  if (SPECIAL[key]) return drawSpecial(c, key, r, aim, ring);
  const d = F[key], col = d.color, ca = Math.cos(aim), sa = Math.sin(aim), OUT = '#141826', sw = walk ? Math.sin(walk) * r * 0.2 : 0;
  footRing(c, r, ring);
  c.fillStyle = '#1c2030'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * 0.33, r * 0.5 + s * sw, r * 0.27, r * 0.17, 0, 0, TAU); c.fill(); }
  if (sa < -0.15) drawWeapon(c, key, r, aim);
  let g = c.createLinearGradient(-r * 0.8, 0, r * 0.8, 0); g.addColorStop(0, shadeHex(col, 1.22)); g.addColorStop(0.55, col); g.addColorStop(1, shadeHex(col, 0.6));
  c.fillStyle = g; c.strokeStyle = OUT; c.lineWidth = Math.max(1.5, r * 0.07);
  if (key === 'brick' || key === 'tug') rr(c, -r * 0.84, -r * 0.72, r * 1.68, r * 1.18, r * 0.3); else { c.beginPath(); c.ellipse(0, -r * 0.1, r * 0.72, r * 0.6, 0, 0, TAU); }
  c.fill(); c.stroke();
  c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-r * 0.62, r * 0.12, r * 1.24, r * 0.13);
  if (key === 'tug') { c.fillStyle = '#4a5666'; c.fillRect(-r * 0.84, -r * 0.42, r * 1.68, r * 0.2); }
  if (key === 'gizmo') { c.fillStyle = '#ffd23f'; c.fillRect(-r * 0.3, -r * 0.35, r * 0.6, r * 0.34); }
  const hx = ca * r * 0.1, hy = -r * 0.98 + sa * r * 0.05, hr = r * 0.52;
  if (key === 'lynx') { c.fillStyle = col; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(hx + s * hr * 0.3, hy - hr * 0.7); c.lineTo(hx + s * hr * 0.95, hy - hr * 1.55); c.lineTo(hx + s * hr * 1.0, hy - hr * 0.2); c.closePath(); c.fill(); c.stroke(); } }
  g = c.createRadialGradient(hx - hr * 0.35, hy - hr * 0.4, hr * 0.1, hx, hy, hr); g.addColorStop(0, shadeHex(SKIN[key], 1.12)); g.addColorStop(1, shadeHex(SKIN[key], 0.78));
  c.fillStyle = g; c.beginPath(); c.arc(hx, hy, hr, 0, TAU); c.fill(); c.stroke();
  // hair or helmet, turned away from the facing direction
  const back = aim + Math.PI, cap = key === 'wisp' ? 2.0 : key === 'rook' || key === 'brick' || key === 'tug' ? 1.75 : 1.5;
  c.fillStyle = key === 'wisp' ? '#3a1f4d' : key === 'pip' ? '#c2452d' : key === 'sol' ? '#f4f0dc' : shadeHex(col, 0.72);
  c.beginPath(); c.arc(hx, hy, hr * 1.04, back - cap, back + cap); c.arc(hx + ca * hr * 0.55, hy + sa * hr * 0.4 - hr * 0.2, hr * 0.85, back + cap * 0.75, back - cap * 0.75, true); c.closePath(); c.fill();
  c.beginPath(); c.arc(hx, hy - hr * 0.35, hr * 0.82, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); c.fill();
  if (sa > -0.55) for (const s of [-1, 1]) {
    const ex = hx + ca * hr * 0.42 - sa * hr * 0.34 * s, ey = hy + hr * 0.12 + sa * hr * 0.2 + Math.abs(ca) * 0;
    if (Math.abs(ex - hx) > hr * 0.86) continue;
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, ey, hr * 0.2, 0, TAU); c.fill(); c.fillStyle = '#1a1d2b'; c.beginPath(); c.arc(ex + ca * hr * 0.07, ey + sa * hr * 0.05, hr * 0.11, 0, TAU); c.fill();
  }
  if (key === 'gizmo') { c.strokeStyle = '#ffd23f'; c.lineWidth = hr * 0.24; c.beginPath(); c.arc(hx, hy, hr * 0.98, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
  if (key === 'sol') { c.strokeStyle = '#fff6b0'; c.lineWidth = r * 0.1; c.beginPath(); c.ellipse(hx, hy - hr * 1.25, hr * 0.8, hr * 0.24, 0, 0, TAU); c.stroke(); }
  if (key === 'fern') { c.fillStyle = '#4f8f2a'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(hx + s * hr * 0.5, hy - hr * 1.05, hr * 0.5, hr * 0.24, s * 0.6, 0, TAU); c.fill(); } }
  for (const s of [-1, 1]) { const ax = ca * r * 0.62 - sa * r * 0.42 * s, ay = -r * 0.12 + sa * r * 0.4 + ca * r * 0.2 * s; c.fillStyle = SKIN[key]; c.strokeStyle = OUT; c.lineWidth = Math.max(1, r * 0.05); c.beginPath(); c.arc(ax, ay, r * 0.19, 0, TAU); c.fill(); c.stroke(); }
  if (sa >= -0.15) drawWeapon(c, key, r, aim);
}
function teamCol(f) { return f === G.player ? ME : (G.mode !== 'survival' && f.team === G.player.team) ? BLUE : RED; }
function drawAimPreview(p, kind, def, v) {
  const R = (def.range || 0) * T, c = ctx; c.save(); c.translate(p.x, p.y); c.fillStyle = 'rgba(255,255,255,.22)'; c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2;
  const mag = aimMag(v.mag);
  if (kind === 'lob' || kind === 'carpet' || kind === 'garden') {
    const d = clamp(mag, kind === 'lob' ? 0.2 : kind === 'garden' ? 0.1 : 0.25, 1) * R, x = Math.cos(v.ang) * d, y = Math.sin(v.ang) * d;
    c.setLineDash([8, 8]); c.beginPath(); c.moveTo(0, 0); c.lineTo(x, y); c.stroke(); c.setLineDash([]);
    const pts = kind === 'carpet' ? [[0, 0], [1.35 * T, 0], [-1.35 * T, 0], [0, 1.35 * T], [0, -1.35 * T]] : [[0, 0]];
    for (const o of pts) { c.beginPath(); c.arc(x + o[0], y + o[1], (def.splash || def.radius) * T, 0, TAU); c.fill(); c.stroke(); }
  } else if (kind === 'shotgun' || kind === 'slash') {
    const half = (kind === 'shotgun' ? def.cone : def.arc) / 2 + 0.06; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, v.ang - half, v.ang + half); c.closePath(); c.fill(); c.stroke();
  } else if (kind === 'mend') { c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.stroke(); }
  else if (kind !== 'vanish' && kind !== 'turret') { c.rotate(v.ang); const w = (def.pr || 22) * 2 + 6; c.fillRect(0, -w / 2, R, w); c.strokeRect(0, -w / 2, R, w); }
  c.restore();
}
function render() {
  const c = ctx, cam = G.cam, th = G.theme, p = G.player;
  c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = th.bg; c.fillRect(0, 0, VW, VH);
  const shx = G.shake ? rand(-G.shake, G.shake) : 0, shy = G.shake ? rand(-G.shake, G.shake) : 0;
  c.save(); c.translate(VW / 2 + shx, VH / 2 + shy); c.scale(cam.scale, cam.scale); c.translate(-cam.x, -cam.y);
  const hw = VW / 2 / cam.scale + 20, hh = VH / 2 / cam.scale + 20;
  const sx = clamp(cam.x - hw, 0, G.W * T), sy = clamp(cam.y - hh, 0, G.H * T), sw = Math.min(G.W * T - sx, hw * 2), sh = Math.min(G.H * T - sy, hh * 2);
  if (sw > 0 && sh > 0) c.drawImage(G.mapCv, sx, sy, sw, sh, sx, sy, sw, sh);
  if (G.water) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.lineCap = 'round';
    for (const [tx, ty] of G.water) { const px = tx * T, py = ty * T; if (px + T < sx || px > sx + sw || py + T < sy || py > sy + sh || G.grid[ty * G.W + tx] !== 2) continue;
      for (let i = 0; i < 2; i++) { const ph = G.time * 1.3 + tx * 1.7 + ty * 0.9 + i * 2.1, o = (Math.sin(ph) * 0.5 + 0.5) * 26; c.globalAlpha = 0.25 + 0.25 * Math.sin(ph * 1.3); c.beginPath(); c.moveTo(px + 10 + o, py + 22 + i * 22); c.quadraticCurveTo(px + 17 + o, py + 18 + i * 22, px + 24 + o, py + 22 + i * 22); c.stroke(); } }
    c.globalAlpha = 1; }
  if (G.zone) {
    const z = G.zone, col = z.hold === 0 ? BLUE : z.hold === 1 ? RED : '#ffffff';
    c.globalAlpha = 0.2; c.fillStyle = col; c.beginPath(); c.arc(z.x, z.y, z.r, 0, TAU); c.fill(); c.globalAlpha = 0.9; c.lineWidth = 5; c.strokeStyle = col; c.setLineDash([18, 12]); c.lineDashOffset = -G.time * 30; c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  }
  for (const q of G.pools) { const mine = q.team === p.team; c.globalAlpha = 0.22 + 0.06 * Math.sin(G.time * 6); c.fillStyle = mine ? '#7dffae' : (q.thorns ? '#ff8f6a' : '#c9d3f0'); c.beginPath(); c.arc(q.x, q.y, q.r, 0, TAU); c.fill(); c.globalAlpha = 0.8; c.strokeStyle = c.fillStyle; c.lineWidth = 4; c.beginPath(); c.arc(q.x, q.y, q.r, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - q.t / q.dur)); c.stroke(); c.globalAlpha = 1; }
  if (G.boss && G.boss.alive && G.boss.wind) { const b = G.boss; c.save(); c.translate(b.x, b.y); c.rotate(b.wind.ang); c.globalAlpha = 0.25 + 0.25 * Math.sin(G.time * 30); c.fillStyle = '#ff5468'; c.fillRect(0, -b.r, 1150 * 0.5, b.r * 2); c.restore(); c.globalAlpha = 1; }
  // aim preview
  if (p.alive && !G.over && !G.auto) {
    if (input.atk) { const v = stickVec(input.atk); if (v.mag >= AIM_DEAD) drawAimPreview(p, p.def.atk.kind, p.def.atk, v); }
    if (input.sp && p.sup >= 1) { const v = stickVec(input.sp); if (v.mag >= AIM_DEAD) drawAimPreview(p, p.def.sup.kind, p.def.sup, v); }
  }
  for (const l of G.lobs) { if (l.t < 0) continue; const k = l.t / l.dur; c.globalAlpha = 0.18 + 0.3 * k; c.fillStyle = l.team === p.team ? '#9fd0ff' : '#ff6a6a'; c.beginPath(); c.arc(l.tx, l.ty, l.splash, 0, TAU); c.fill(); c.globalAlpha = 0.9; c.strokeStyle = c.fillStyle; c.lineWidth = 3; c.beginPath(); c.arc(l.tx, l.ty, l.splash * k, 0, TAU); c.stroke(); c.globalAlpha = 1; }
  const drawF = f => {
    const hidden = f.invisT > 0 || (f.inBush && f.revealT <= 0), up = f.safe || f.key === 'turret' ? f.r * 0.9 : f.boss ? f.r * 0.45 : f.r * 0.35;
    c.save(); c.translate(f.x, f.y);
    c.globalAlpha = 0.28; c.fillStyle = '#000'; c.beginPath(); c.ellipse(f.r * 0.18, f.r * 0.55, f.r * 1.05, f.r * 0.48, 0, 0, TAU); c.fill();
    c.globalAlpha = hidden ? 0.5 : 1;
    if (f.shieldT > 0) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.globalAlpha *= 0.5 + 0.4 * Math.sin(G.time * 14); c.beginPath(); c.arc(0, -up, f.r * 1.35, 0, TAU); c.stroke(); c.globalAlpha = hidden ? 0.5 : 1; }
    const moving = f.mvx || f.mvy, since = G.time - (f.actT || -9), rec = since < 0.12 && !SPECIAL[f.key] ? (1 - since / 0.12) : 0;
    if (moving && !hidden && Math.random() < 0.09) addFx({ kind: 'dust', x: f.x - (f.mvx || 0) * 6 + rand(-4, 4), y: f.y + f.r * 0.5, r: rand(5, 9), dur: 0.45 });
    c.save(); c.translate(-Math.cos(f.aim) * rec * f.r * 0.18, (moving ? Math.abs(Math.sin(G.time * 11 + f.bob)) * -2.5 : Math.sin(G.time * 3 + f.bob) * 0.6) - Math.sin(f.aim) * rec * f.r * 0.12);
    if (moving) { const sq = Math.sin(G.time * 22 + f.bob * 2) * 0.035; c.scale(1 - sq, 1 + sq); } else { const br = Math.sin(G.time * 2.4 + f.bob) * 0.018; c.scale(1 + br, 1 - br); }
    if (!SPECIAL[f.key]) c.scale(1.12, 1.12);
    drawBody(c, f.key, f.r, f.aim, teamCol(f), moving ? G.time * 14 + f.bob : 0); c.restore();
    if (rec > 0 && f.def.atk && f.def.atk.kind !== 'slash' && f.key !== 'fern' && f.key !== 'sol') { const mx = Math.cos(f.aim) * f.r * 1.65, my = -f.r * 0.12 - up * 0.1 + Math.sin(f.aim) * f.r * 1.65; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = rec; const g = c.createRadialGradient(mx, my, 0, mx, my, f.r * 0.75); g.addColorStop(0, '#fff8d0'); g.addColorStop(0.4, 'rgba(255,200,80,.8)'); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(mx, my, f.r * 0.75, 0, TAU); c.fill(); c.restore(); }
    if (f.flash > 0) { c.globalAlpha = 0.55; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, -up, f.r * 0.85, f.r * 1.15, 0, 0, TAU); c.fill(); }
    if (f.stunT > 0) { c.globalAlpha = 1; c.fillStyle = '#ffe36b'; for (let i = 0; i < 3; i++) { const a = G.time * 7 + i * TAU / 3; c.beginPath(); c.arc(Math.cos(a) * f.r * 0.9, -f.r * 1.7 + Math.sin(a) * 5, 4, 0, TAU); c.fill(); } }
    c.restore();
  };
  const seen = G.fighters.filter(f => f.alive && (f.team === p.team || teamSees(p, f)));
  for (const f of seen) f._k = f.y + f.r * 0.3 + (f.inBush ? T : 0);
  seen.sort((a, b) => a._k - b._k);
  const ty0 = Math.max(0, Math.floor(sy / T) - 1), ty1 = Math.min(G.H - 1, Math.floor((sy + sh) / T) + 1), tx0 = Math.floor(sx / T) - 1, tx1 = Math.floor((sx + sw) / T) + 1;
  let fi = 0;
  for (let ty = ty0; ty <= ty1; ty++) {
    const lim = (ty + 1) * T; while (fi < seen.length && seen[fi]._k < lim) drawF(seen[fi++]);
    for (const [tx, t] of G.rows[ty]) { if (tx < tx0 || tx > tx1) continue; if (t === 1) c.drawImage(G.wallCvs[(tx * 7 + ty * 13) & 3], tx * T, ty * T - WH); else { const sk = Math.sin(G.time * 1.5 + tx * 0.8 + ty * 0.5) * 0.045; c.save(); c.translate(tx * T + T / 2, ty * T + T); c.transform(1, 0, sk, 1, 0, 0); c.globalAlpha = 0.93; c.drawImage(G.bushCv, -T / 2 - 14, -T - 26); c.restore(); c.globalAlpha = 1; } }
  }
  while (fi < seen.length) drawF(seen[fi++]);
  for (const pr of G.proj) {
    const PH = pr.kind === 'wave' || pr.kind === 'hook' ? 8 : 16; c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(pr.x, pr.y + 6, pr.r * 1.3, pr.r * 0.6, 0, 0, TAU); c.fill();
    if (pr.kind !== 'hook' && pr.kind !== 'wave') { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.2; c.fillStyle = pr.team === p.team ? pr.color : RED; c.beginPath(); c.arc(pr.x, pr.y - PH, pr.r * 1.7, 0, TAU); c.fill(); c.restore(); }
    c.save(); c.translate(pr.x, pr.y - PH); c.rotate(pr.ang); const mine = pr.team === p.team;
    c.fillStyle = mine ? '#eaf6ff' : '#ffe0e0'; c.strokeStyle = mine ? pr.color : RED; c.lineWidth = 3;
    if (pr.kind === 'hook') { c.restore(); c.save(); c.strokeStyle = '#cfd6e6'; c.lineWidth = 4; c.setLineDash([10, 6]); c.beginPath(); c.moveTo(pr.owner.x, pr.owner.y - 8); c.lineTo(pr.x, pr.y - 8); c.stroke(); c.setLineDash([]); c.translate(pr.x, pr.y - 8); c.rotate(pr.ang); c.fillStyle = '#5c6b7d'; c.beginPath(); c.arc(0, 0, pr.r, 0, TAU); c.fill(); }
    else if (pr.kind === 'rail') { c.fillStyle = '#fff'; c.fillRect(-70, -pr.r * 0.6, 90, pr.r * 1.2); c.strokeRect(-70, -pr.r * 0.6, 90, pr.r * 1.2); }
    else if (pr.kind === 'wave') { c.lineWidth = 6; c.beginPath(); c.arc(-10, 0, pr.r + 6, -1.1, 1.1); c.stroke(); }
    else if (pr.kind === 'rocket') { c.fillStyle = '#444b5e'; c.fillRect(-16, -8, 30, 16); c.fillStyle = '#ffb347'; c.beginPath(); c.arc(-18, 0, 7 + Math.random() * 4, 0, TAU); c.fill(); }
    else { rr(c, -pr.r * 1.6, -pr.r * 0.7, pr.r * 3, pr.r * 1.4, pr.r * 0.7); c.fill(); c.stroke(); }
    c.restore();
  }
  for (const l of G.lobs) { if (l.t < 0 || l.ground) continue; const k = l.t / l.dur, x = lerp(l.sx, l.tx, k), y = lerp(l.sy, l.ty, k) - Math.sin(k * Math.PI) * 150; c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(lerp(l.sx, l.tx, k), lerp(l.sy, l.ty, k) + 6, 10, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#232838'; c.beginPath(); c.arc(x, y - 14, 11, 0, TAU); c.fill(); c.fillStyle = l.color; c.beginPath(); c.arc(x - 3, y - 17, 5, 0, TAU); c.fill(); }
  for (const e of G.fx) {
    const k = e.t / e.dur; c.globalAlpha = 1 - k;
    if (e.kind === 'p') { c.fillStyle = e.color; c.beginPath(); c.arc(e.x, e.y, e.r, 0, TAU); c.fill(); }
    else if (e.kind === 'dust') { c.globalAlpha = 0.35 * (1 - k); c.fillStyle = G.theme === THEMES[2] ? '#ffffff' : 'rgba(235,225,200,1)'; c.beginPath(); c.ellipse(e.x, e.y - k * 6, e.r * (0.6 + k), e.r * (0.4 + k * 0.6), 0, 0, TAU); c.fill(); }
    else if (e.kind === 'spark') { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = e.color; c.lineWidth = 3 * (1 - k); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + e.r; c.beginPath(); c.moveTo(e.x + Math.cos(a) * 6 * (1 + k * 2), e.y + Math.sin(a) * 6 * (1 + k * 2)); c.lineTo(e.x + Math.cos(a) * 14 * (1 + k * 2), e.y + Math.sin(a) * 14 * (1 + k * 2)); c.stroke(); } c.restore(); }
    else if (e.kind === 'ring') { c.strokeStyle = e.color; c.lineWidth = 5; c.beginPath(); c.arc(e.x, e.y, e.r * (0.3 + 0.7 * k), 0, TAU); c.stroke(); }
    else if (e.kind === 'boom') { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 * (1 - k); c.fillStyle = '#ffb347'; c.beginPath(); c.arc(e.x, e.y, e.r * 1.25, 0, TAU); c.fill(); c.restore(); c.fillStyle = e.color; c.beginPath(); c.arc(e.x, e.y, e.r * (0.5 + 0.5 * k), 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(e.x, e.y, e.r * 0.5 * (1 - k), 0, TAU); c.fill(); }
    else if (e.kind === 'slash') { c.strokeStyle = '#fff'; c.lineWidth = 14 * (1 - k); c.beginPath(); c.arc(e.x, e.y, e.r * 0.8, e.ang - e.arc / 2, e.ang + e.arc / 2); c.stroke(); c.fillStyle = e.color; c.globalAlpha = 0.3 * (1 - k); c.beginPath(); c.moveTo(e.x, e.y); c.arc(e.x, e.y, e.r, e.ang - e.arc / 2, e.ang + e.arc / 2); c.closePath(); c.fill(); }
  }
  c.globalAlpha = 1;
  // bars and names
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const f of G.fighters) {
    if (!f.alive) continue; const mine = f.team === p.team; if (!mine && !teamSees(p, f)) continue;
    if (f.boss) continue;
    const w = f.safe ? 92 : 58, x = f.x - w / 2, y = f.y - f.r * (f.safe ? 1.9 : 1.75) - 20, col = teamCol(f);
    c.font = '800 13px -apple-system, sans-serif'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(f.name, f.x, y - 11); c.fillStyle = col; c.fillText(f.name, f.x, y - 11);
    c.fillStyle = 'rgba(0,0,0,.6)'; rr(c, x - 2, y - 2, w + 4, 12, 4); c.fill();
    c.fillStyle = col; rr(c, x, y, Math.max(3, w * f.hp / f.maxHp), 8, 3); c.fill();
    if (f === p) for (let i = 0; i < 3; i++) { const a = clamp(f.ammo - i, 0, 1); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x + i * 20, y + 12, 18, 6); c.fillStyle = a >= 1 ? '#ffb21e' : '#a8742a'; c.fillRect(x + i * 20, y + 12, 18 * a, 6); }
    if (f.sup >= 1 && f !== p) { c.fillStyle = '#ffe36b'; c.beginPath(); c.arc(x + w + 9, y + 4, 5, 0, TAU); c.fill(); }
  }
  for (const e of G.texts) { c.globalAlpha = 1 - e.t / 0.8; c.font = '900 ' + e.size + 'px -apple-system, sans-serif'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.7)'; c.strokeText(e.str, e.x, e.y); c.fillStyle = e.color; c.fillText(e.str, e.x, e.y); }
  c.globalAlpha = 1;
  if (G.ring) {
    c.fillStyle = 'rgba(255,60,60,.28)'; c.beginPath(); c.rect(cam.x - hw - 40, cam.y - hh - 40, hw * 2 + 80, hh * 2 + 80); c.arc(G.cx, G.cy, G.ring.r, 0, TAU, true); c.fill('evenodd');
    c.strokeStyle = '#ff5468'; c.lineWidth = 6; c.beginPath(); c.arc(G.cx, G.cy, G.ring.r, 0, TAU); c.stroke();
  }
  c.restore();
  const nowR = performance.now(), adt = Math.min(0.05, (nowR - lastRender) / 1000 || 0); lastRender = nowR;
  drawAmbient(c, adt);
  { const ti = THEMES.indexOf(G.theme), g = c.createLinearGradient(0, 0, VW * 0.7, VH); g.addColorStop(0, ti >= 3 ? 'rgba(120,140,255,.07)' : 'rgba(255,236,190,.12)'); g.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = g; c.fillRect(0, 0, VW, VH); }
  c.drawImage(G.vigCv, 0, 0, VW, VH);
  drawHud();
}
function pill(c, x, y, w, h, col) { c.fillStyle = col; rr(c, x, y, w, h, h / 2); c.fill(); }
function drawHud() {
  const c = ctx, p = G.player, top = safe.t + 12; c.textAlign = 'center'; c.textBaseline = 'middle';
  const cxm = VW / 2;
  if (G.mode === 'survival') {
    const alive = G.fighters.filter(f => f.alive && !f.pet).length; pill(c, cxm - 90, top, 180, 40, 'rgba(8,12,26,.7)');
    c.font = '900 20px -apple-system, sans-serif'; c.fillStyle = '#fff'; c.fillText('Fighters left: ' + alive, cxm, top + 21);
    const d = hyp(p.x - G.cx, p.y - G.cy); if (p.alive && d > G.ring.r - T) { c.font = '900 22px -apple-system, sans-serif'; c.fillStyle = '#ff8f8f'; c.fillText('Get inside the ring!', cxm, top + 66); }
  } else if (G.mode === 'boss') {
    const b = G.boss, bw = Math.min(520, VW * 0.58), k = clamp(b.hp / b.maxHp, 0, 1);
    pill(c, cxm - bw / 2, top, bw, 36, 'rgba(8,12,26,.8)'); if (k > 0) pill(c, cxm - bw / 2 + 3, top + 3, Math.max(30, (bw - 6) * k), 30, k < 0.4 ? '#ff7a3d' : RED);
    c.font = '900 17px -apple-system, sans-serif'; c.fillStyle = '#fff'; c.fillText(b.name + (k < 0.4 && b.alive ? '  (enraged)' : ''), cxm, top + 19);
    const t = Math.ceil(G.timeLeft); pill(c, cxm - 150, top + 44, 300, 30, 'rgba(8,12,26,.7)'); c.font = '800 15px -apple-system, sans-serif'; c.fillStyle = t <= 20 ? '#ff8f8f' : '#fff';
    c.fillText(Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') + '    Team respawns left: ' + G.lives, cxm, top + 60);
  } else {
    const [a, b] = scores(), max = G.zone || G.safes ? 100 : KO_GOAL;
    const bw = Math.min(190, VW * 0.26);
    pill(c, cxm - 50 - bw, top + 4, bw, 32, 'rgba(8,12,26,.7)'); pill(c, cxm + 50, top + 4, bw, 32, 'rgba(8,12,26,.7)');
    if (a > 0) pill(c, cxm - 50 - bw * a / max, top + 4, Math.max(32, bw * a / max), 32, BLUE);
    if (b > 0) pill(c, cxm + 50, top + 4, Math.max(32, bw * b / max), 32, RED);
    c.font = '900 19px -apple-system, sans-serif'; c.fillStyle = '#fff'; c.fillText(G.safes ? 'Your safe ' + Math.ceil(a) + '%' : a, cxm - 50 - bw / 2, top + 21); c.fillText(G.safes ? 'Their safe ' + Math.ceil(b) + '%' : b, cxm + 50 + bw / 2, top + 21);
    pill(c, cxm - 44, top, 88, 40, 'rgba(8,12,26,.85)');
    const t = Math.ceil(G.timeLeft); c.fillStyle = G.overtime ? '#ffd23f' : t <= 15 ? '#ff8f8f' : '#fff';
    c.fillText(G.overtime ? 'Overtime' : Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'), cxm, top + 21);
    if (G.overtime) { c.font = '800 15px -apple-system, sans-serif'; c.fillStyle = '#ffd23f'; c.fillText(G.zone ? 'Next point wins' : G.safes ? 'Next hit on a safe wins' : 'Next takedown wins', cxm, top + 56); }
  }
  // feed
  c.textAlign = 'right'; c.font = '700 14px -apple-system, sans-serif';
  G.feed.forEach((e, i) => { c.globalAlpha = clamp(4 - e.t, 0, 1) * 0.95; const w = c.measureText(e.str).width + 20, x = VW - safe.r - 12, y = top + 58 + i * 28; pill(c, x - w, y - 12, w, 24, 'rgba(8,12,26,.6)'); c.fillStyle = e.mine ? '#ffd23f' : '#dfe6ff'; c.fillText(e.str, x - 10, y + 1); });
  c.globalAlpha = 1; c.textAlign = 'center';
  // controls
  if (!G.auto) {
    const ab = atkBtn(), sb = supBtn(), R = STICK();
    const drawStick = (s, col) => { const v = stickVec(s), d = Math.min(v.d, R); c.globalAlpha = 0.35; c.fillStyle = '#0a0f1f'; c.beginPath(); c.arc(s.ox, s.oy, R, 0, TAU); c.fill(); c.globalAlpha = 0.5; c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); c.globalAlpha = 0.9; c.fillStyle = col; c.beginPath(); c.arc(s.ox + Math.cos(v.ang) * d, s.oy + Math.sin(v.ang) * d, R * 0.45, 0, TAU); c.fill(); c.globalAlpha = 1; };
    if (input.move) drawStick(input.move, '#dfe6ff');
    else if (!input.mouse) { c.globalAlpha = 0.16; c.fillStyle = '#fff'; c.beginPath(); c.arc(safe.l + 130 * UI, VH - safe.b - 130 * UI, R, 0, TAU); c.fill(); c.globalAlpha = 1; }
    if (input.atk) drawStick(input.atk, '#ff6b6b');
    else { c.globalAlpha = p.ammo >= 1 ? 0.55 : 0.25; c.fillStyle = '#ff5468'; c.beginPath(); c.arc(ab.x, ab.y, ab.r, 0, TAU); c.fill(); c.globalAlpha = 0.9; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(ab.x - 16 * UI, ab.y); c.lineTo(ab.x + 16 * UI, ab.y); c.moveTo(ab.x, ab.y - 16 * UI); c.lineTo(ab.x, ab.y + 16 * UI); c.stroke(); c.beginPath(); c.arc(ab.x, ab.y, 24 * UI, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    const ready = p.sup >= 1;
    c.globalAlpha = ready ? 0.95 : 0.5; c.fillStyle = ready ? '#ffb21e' : '#0a0f1f'; c.beginPath(); c.arc(sb.x, sb.y, sb.r * (ready ? 1 + 0.05 * Math.sin(G.time * 8) : 1), 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 6; c.beginPath(); c.arc(sb.x, sb.y, sb.r, 0, TAU); c.stroke();
    c.strokeStyle = '#ffe36b'; c.beginPath(); c.arc(sb.x, sb.y, sb.r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(p.sup, 0, 1)); c.stroke();
    c.globalAlpha = 1; c.fillStyle = ready ? '#3a2200' : '#cfd6f0'; c.font = '900 ' + Math.round(13 * UI) + 'px -apple-system, sans-serif'; c.fillText(ready ? p.def.supName.toUpperCase() : 'SUPER', sb.x, sb.y + 1);
    if (input.sp && ready) drawStick(input.sp, '#ffe36b');
  }
  if (!p.alive && !G.over && G.mode !== 'survival' && p.respT < 100) { c.fillStyle = 'rgba(8,12,26,.45)'; c.fillRect(0, 0, VW, VH); c.fillStyle = '#fff'; c.font = '900 34px -apple-system, sans-serif'; c.fillText('Back in ' + Math.max(1, Math.ceil(p.respT)), VW / 2, VH * 0.4); }
  if (G.countdown > 0) {
    const n = Math.ceil(G.countdown - 0.2); c.fillStyle = 'rgba(8,12,26,.35)'; c.fillRect(0, 0, VW, VH);
    c.font = '900 30px -apple-system, sans-serif'; c.fillStyle = '#ffd23f'; c.fillText(MODES[G.mode].name, VW / 2, VH * 0.3);
    c.font = '900 110px -apple-system, sans-serif'; c.fillStyle = '#fff'; c.lineWidth = 8; c.strokeStyle = 'rgba(0,0,0,.5)'; const s = n > 0 ? String(n) : 'Go!'; c.strokeText(s, VW / 2, VH * 0.47); c.fillText(s, VW / 2, VH * 0.47);
  }
  if (G.over && !G.shown) { c.fillStyle = 'rgba(8,12,26,' + Math.min(0.55, G.overT * 0.5) + ')'; c.fillRect(0, 0, VW, VH); c.font = '900 64px -apple-system, sans-serif'; c.fillStyle = G.over.win ? '#6ff0a0' : '#ff7d8f'; c.lineWidth = 8; c.strokeStyle = 'rgba(0,0,0,.5)'; c.strokeText(G.over.title, VW / 2, VH * 0.42); c.fillText(G.over.title, VW / 2, VH * 0.42); }
}
function drawIdle() { ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#0e1424'; ctx.fillRect(0, 0, VW, VH); }

// ---------------------------------------------------------------- loop
const STEP = 1 / 60; let last = 0, acc = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (ts - last) / 1000 || 0); last = ts;
  if (!G) return;
  if (!paused && !G.shown) { acc += dt; let n = 0; while (acc >= STEP && n++ < 6) { step(STEP); acc -= STEP; } if (n >= 6) acc = 0; }
  if (G && !G.shown) render();
}

// ---------------------------------------------------------------- menus
const SCREENS = ['home', 'fighters', 'quick', 'help', 'pre', 'pause', 'result'];
function showScreen(id) { for (const s of SCREENS) $(s).classList.toggle('on', s === id); document.body.classList.toggle('playing', !id); if (id && id !== 'pause' && id !== 'result') $('pauseBtn').style.display = 'none'; }
const coinStr = n => '<span class="coins">&#9679; ' + n + '</span>';
function cupSkill(cup, i) { return clamp(0.1 + cup * 0.15 + i * 0.025 + (i === CUP_LEN - 1 ? 0.04 : 0), 0, 1); }
let offlineState = { cls: '', text: 'Checking offline storage' };
function setOffline(cls, text) { offlineState = { cls, text }; const el = $('offlineBadge'); if (el) { el.className = 'badge ' + cls; el.textContent = text; } }
function home() {
  const run = save.run, cup = run ? run.cup : save.cupPick, C = CUPS[cup];
  let card;
  if (run) {
    let dots = ''; for (let i = 0; i < CUP_LEN; i++) dots += '<div class="dot ' + (i < run.i ? 'done' : i === run.i ? 'now' : '') + '"></div>';
    card = '<div class="card"><div class="cupRow"><div class="mid"><div class="tag">Cup run in progress</div><div class="cupName" style="color:' + C.color + '">' + C.name + '</div>' +
      '<div class="stat">Match ' + (run.i + 1) + ' of ' + CUP_LEN + ' &nbsp; <span class="hearts">' + '&#9829;'.repeat(run.lives) + '</span></div><div class="dots">' + dots + '</div></div></div></div>' +
      '<button class="big" data-act="cup">Continue</button><button class="ghost" data-act="abandon">Abandon this run</button>';
  } else {
    card = '<div class="card"><div class="cupRow"><button class="arrow" data-act="cupPrev"' + (cup <= 0 ? ' disabled' : '') + '>&#9664;</button><div class="mid"><div class="tag">Choose a cup</div><div class="cupName" style="color:' + C.color + '">' + C.name + '</div>' +
      '<div class="stat">' + CUP_LEN + ' matches, 3 lives, about 20 to 30 minutes' + (save.cupsWon[cup] ? ' &nbsp; Won ' + save.cupsWon[cup] + 'x' : '') + '</div></div>' +
      '<button class="arrow" data-act="cupNext"' + (cup >= save.cupsOpen - 1 ? ' disabled' : '') + '>&#9654;</button></div></div>' +
      '<button class="big" data-act="cup">Start cup</button>' + (save.cupsOpen < CUPS.length ? '<p class="muted">Win this cup to open the next one.</p>' : '');
  }
  $('home').innerHTML = '<div class="inner"><h1>POCKET<br>ARENA</h1><div id="offlineBadge" class="badge ' + offlineState.cls + '">' + offlineState.text + '</div>' +
    '<div class="row">' + coinStr(save.coins) + '<span class="badge">Fighter: ' + F[save.sel].name + ' Lv ' + save.lv[save.sel] + '</span></div>' + card +
    '<div class="row"><button data-act="quick">Quick match</button><button data-act="fighters">Fighters</button><button data-act="help">How to play</button><button data-act="sound">Sound: ' + (save.sound ? 'On' : 'Off') + '</button></div>' +
    '<a class="ghost" href="../">&#9664; All games</a>' +
    '<p class="muted">Wins ' + save.stats.wins + ' &nbsp; Losses ' + save.stats.losses + ' &nbsp; Takedowns ' + save.stats.kos + '</p></div>';
  G = null; drawIdle(); showScreen('home');
}
let fightersBack = 'home';
function fighters() {
  let h = '<div class="topbar"><button data-act="back">&#9664; Back</button><h2>Fighters</h2>' + coinStr(save.coins) + '</div><div class="grid" style="margin-top:16px;max-width:980px">';
  for (const k of FKEYS) {
    const d = F[k], lv = save.lv[k], own = !!lv, mul = lvlMul(lv || 1);
    h += '<div class="card fcard' + (save.sel === k ? ' sel' : '') + '"><canvas width="168" height="168" data-portrait="' + k + '"></canvas><div class="info"><div class="tag">' + d.role + (own ? ' &nbsp; Level ' + lv : '') + '</div><h3>' + d.name + '</h3>' +
      '<div class="stat">Health ' + Math.round(d.hp * mul * HP_SCALE) + ' &nbsp; Speed ' + (d.speed > 290 ? 'Very fast' : d.speed < 255 ? 'Slow' : 'Normal') + '</div><p>' + d.desc + '</p><p><b>' + d.supName + ':</b> ' + d.supDesc + '</p>' +
      PERKS[k].map((q, i) => { const need = i ? 7 : 4, on = (lv || 0) >= need; return '<p class="perk' + (on ? ' on' : '') + '">' + (on ? '&#9733; ' : 'Level ' + need + ': ') + '<b>' + q[0] + '.</b> ' + q[1] + '</p>'; }).join('') + '<div class="row">';
    if (!own) h += '<button class="go" data-act="unlock" data-k="' + k + '"' + (save.coins < d.cost ? ' disabled' : '') + '>Unlock &#9679; ' + d.cost + '</button>';
    else {
      h += save.sel === k ? '<button disabled>Selected</button>' : '<button class="go" data-act="select" data-k="' + k + '">Select</button>';
      h += lv >= MAX_LVL ? '<button disabled>Max level</button>' : '<button data-act="upgrade" data-k="' + k + '"' + (save.coins < upCost(lv) ? ' disabled' : '') + '>Upgrade &#9679; ' + upCost(lv) + '</button>';
    }
    h += '</div></div></div>';
  }
  $('fighters').innerHTML = h + '</div>'; showScreen('fighters');
  document.querySelectorAll('[data-portrait]').forEach(cvs => { const c = cvs.getContext('2d'); c.clearRect(0, 0, 168, 168); c.save(); c.translate(76, 92); drawBody(c, cvs.dataset.portrait, 44, -0.5, save.lv[cvs.dataset.portrait] ? ME : '#5a6488'); c.restore(); });
}
let quickSel = { mode: 'skirmish', diff: 1 };
const DIFFS = [['Easy', 0.12], ['Normal', 0.4], ['Hard', 0.65], ['Brutal', 0.92]];
function quick() {
  let h = '<div class="inner"><div class="topbar"><button data-act="back">&#9664; Back</button><h2>Quick match</h2><span style="width:90px"></span></div><div class="card"><div class="tag">Mode</div><div class="row" style="margin-top:8px">';
  for (const m in MODES) h += '<button class="opt' + (quickSel.mode === m ? ' on' : '') + '" data-act="qmode" data-k="' + m + '">' + MODES[m].name + '</button>';
  h += '</div><p style="margin-top:12px">' + MODES[quickSel.mode].goal + '</p></div><div class="card"><div class="tag">Bots</div><div class="row" style="margin-top:8px">';
  DIFFS.forEach((d, i) => { h += '<button class="opt' + (quickSel.diff === i ? ' on' : '') + '" data-act="qdiff" data-k="' + i + '">' + d[0] + '</button>'; });
  h += '</div></div><button class="big" data-act="qgo">Play</button><p class="muted">Quick matches pay a few coins and do not affect your cup run.</p></div>';
  $('quick').innerHTML = h; showScreen('quick');
}
function help() {
  $('help').innerHTML = '<div class="inner"><div class="topbar"><button data-act="back">&#9664; Back</button><h2>How to play</h2><span style="width:90px"></span></div><div class="card help"><ul>' +
    '<li><b>Move:</b> drag anywhere on the left half of the screen.</li>' +
    '<li><b>Attack:</b> tap the right side to fire at the nearest enemy. Or drag to aim, then let go to fire.</li>' +
    '<li><b>Super:</b> landing hits fills the yellow button. Tap it, or drag from it to aim.</li>' +
    '<li>You carry three shots. They reload on their own.</li>' +
    '<li>Stay out of trouble for three seconds and your health comes back.</li>' +
    '<li>Tall grass hides you until an enemy gets close or you attack.</li>' +
    '<li>Walls stop shots. Water stops you but not shots.</li>' +
    '<li>Win cup matches to earn coins. Spend them on new fighters and upgrades.</li>' +
    '<li>Fighters gain a perk at level 4 and another at level 7.</li>' +
    '<li>Every cup ends with a boss. Watch for the red warnings on the ground and step out of them.</li>' +
    '<li>With a keyboard: WASD to move, click to fire, Space for the super.</li></ul></div>' +
    '<div class="card"><h3>Playing in flight mode</h3><p style="text-align:left;margin-top:8px">Add this page to your Home Screen, then open it from the new icon once while you still have a connection. When the home screen of the game shows the green message, everything is stored on the device and the game runs with no connection at all.</p></div>' +
    '<button class="ghost" data-act="reset">Erase all progress</button></div>';
  showScreen('help');
}
let pending = null;
function preMatch(cfg, title) {
  pending = cfg; const m = MODES[cfg.mode], run = save.run;
  $('pre').innerHTML = '<div class="inner"><div class="tag">' + title + '</div><h2>' + m.name + '</h2><p>' + m.goal + '</p>' +
    (run && cfg.cup ? '<div class="hearts">' + '&#9829;'.repeat(run.lives) + '</div>' : '') +
    '<div class="card fcard" style="max-width:460px"><canvas width="168" height="168" data-portrait="' + save.sel + '"></canvas><div class="info"><div class="tag">Your fighter</div><h3>' + F[save.sel].name + ' &nbsp; Level ' + save.lv[save.sel] + '</h3><p>' + F[save.sel].desc + '</p><div class="row"><button data-act="change">Change or upgrade</button></div></div></div>' +
    '<button class="big" data-act="start">Fight</button><button class="ghost" data-act="home">Back to menu</button></div>';
  showScreen('pre');
  document.querySelectorAll('#pre [data-portrait]').forEach(cvs => { const c = cvs.getContext('2d'); c.save(); c.translate(76, 92); drawBody(c, cvs.dataset.portrait, 44, -0.5, ME); c.restore(); });
}
function cupMatch() {
  if (!save.run) { save.run = { cup: save.cupPick, i: 0, lives: 3, earned: 0 }; persist(); }
  const r = save.run;
  preMatch({ mode: CUP_ORDER[r.i], skill: cupSkill(r.cup, r.i), botLevel: 1 + r.cup, edge: r.cup * 0.025, theme: r.cup, tier: r.cup, cup: true },
    CUPS[r.cup].name + ' &nbsp; Match ' + (r.i + 1) + ' of ' + CUP_LEN + (r.i === CUP_LEN - 1 ? ' &nbsp; Final: ' + BOSS_NAMES[r.cup % BOSS_NAMES.length] : ''));
}
function finishMatch() {
  const o = G.over, cfg = G.cfg, p = G.player; let coins, extra = '', next;
  if (o.win) save.stats.wins++; else save.stats.losses++;
  if (cfg.cup && save.run) {
    const r = save.run; coins = o.win ? 30 + r.cup * 6 : 10;
    if (o.win) {
      r.i++;
      if (r.i >= CUP_LEN) {
        const bonus = 150 + r.cup * 60; coins += bonus; save.cupsWon[r.cup]++;
        extra = '<h3 style="color:' + CUPS[r.cup].color + '">' + CUPS[r.cup].name + ' won! Bonus ' + bonus + ' coins</h3>';
        if (r.cup + 1 < CUPS.length && save.cupsOpen < r.cup + 2) { save.cupsOpen = r.cup + 2; save.cupPick = r.cup + 1; extra += '<p>' + CUPS[r.cup + 1].name + ' is now open.</p>'; }
        save.run = null; next = 'home';
      } else { extra = '<p>Next: match ' + (r.i + 1) + ' of ' + CUP_LEN + '</p>'; next = 'cup'; }
    } else {
      r.lives--;
      if (r.lives <= 0) { extra = '<h3>Out of lives. This cup run is over.</h3><p>Your coins are kept. Upgrade and try again.</p>'; save.run = null; next = 'home'; }
      else { extra = '<p>Lives left: <span class="hearts">' + '&#9829;'.repeat(r.lives) + '</span> &nbsp; You replay this match.</p>'; next = 'cup'; }
    }
  } else { coins = o.win ? 12 : 4; next = 'home'; }
  save.coins += coins; persist();
  sfx(o.win ? 'win' : 'lose');
  $('result').innerHTML = '<div class="inner"><div class="' + (o.win ? 'title-win' : 'title-lose') + '">' + o.title + '</div><h3>' + o.sub + '</h3>' +
    '<p>Takedowns ' + p.kos + ' &nbsp; Damage ' + p.dmgDone + '</p>' + extra + '<div>' + coinStr('+' + coins) + '</div>' +
    '<button class="big" data-act="' + (next === 'cup' ? 'cup' : 'home') + '">' + (next === 'cup' ? 'Continue' : 'Back to menu') + '</button>' +
    (next === 'cup' ? '<button class="ghost" data-act="home">Save and stop here</button>' : '') + '</div>';
  $('pauseBtn').style.display = 'none'; showScreen('result');
}
function pauseGame() {
  if (!G || G.shown || paused) return; paused = true; input.reset();
  $('pause').innerHTML = '<div class="inner"><h2>Paused</h2><button class="big" data-act="resume">Resume</button><button data-act="sound2">Sound: ' + (save.sound ? 'On' : 'Off') + '</button><button class="warn" data-act="quit">Quit match</button>' +
    (G.cfg.cup ? '<p class="muted">Quitting a cup match costs one life.</p>' : '') + '</div>';
  showScreen('pause');
}
$('pauseBtn').addEventListener('click', pauseGame);
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act, k = b.dataset.k; audio(); sfx('ui');
  switch (act) {
    case 'cup': cupMatch(); break;
    case 'cupPrev': save.cupPick = Math.max(0, save.cupPick - 1); persist(); home(); break;
    case 'cupNext': save.cupPick = Math.min(save.cupsOpen - 1, save.cupPick + 1); persist(); home(); break;
    case 'abandon': if (confirm('Abandon this cup run? Coins you earned are kept.')) { save.run = null; persist(); home(); } break;
    case 'quick': quick(); break;
    case 'qmode': quickSel.mode = k; quick(); break;
    case 'qdiff': quickSel.diff = +k; quick(); break;
    case 'qgo': preMatch({ mode: quickSel.mode, skill: DIFFS[quickSel.diff][1], botLevel: 1 + quickSel.diff * 2, tier: quickSel.diff * 2, theme: (Math.random() * THEMES.length) | 0, cup: false }, 'Quick match &nbsp; ' + DIFFS[quickSel.diff][0]); break;
    case 'fighters': fightersBack = 'home'; fighters(); break;
    case 'change': fightersBack = 'pre'; fighters(); break;
    case 'help': help(); break;
    case 'back': if (fightersBack === 'pre' && $('fighters').classList.contains('on') && pending) { fightersBack = 'home'; preMatch(pending, $('pre').querySelector('.tag').innerHTML); } else home(); break;
    case 'home': home(); break;
    case 'select': save.sel = k; persist(); fighters(); break;
    case 'unlock': if (save.coins >= F[k].cost) { save.coins -= F[k].cost; save.lv[k] = 1; save.sel = k; persist(); } fighters(); break;
    case 'upgrade': { const c = upCost(save.lv[k]); if (save.lv[k] < MAX_LVL && save.coins >= c) { save.coins -= c; save.lv[k]++; persist(); } fighters(); break; }
    case 'sound': save.sound = !save.sound; persist(); home(); break;
    case 'sound2': save.sound = !save.sound; persist(); b.textContent = 'Sound: ' + (save.sound ? 'On' : 'Off'); break;
    case 'start': if (pending) startMatch(pending); break;
    case 'resume': paused = false; showScreen(null); $('pauseBtn').style.display = 'block'; last = performance.now(); break;
    case 'quit': paused = false; if (G.cfg.cup && save.run) { G.over = { win: false, title: 'Defeat', sub: 'Match abandoned' }; G.shown = true; finishMatch(); } else home(); break;
    case 'reset': if (confirm('Erase all coins, fighters and cup progress?')) { save = freshSave(); persist(); home(); } break;
  }
});

// ---------------------------------------------------------------- offline
function initOffline() {
  const standalone = window.navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  if (!('serviceWorker' in navigator)) { setOffline('bad', 'This browser cannot store the game for offline play'); return; }
  const check = async () => {
    try {
      const names = ['./index.html', './game.js', '../icon-180.png'];
      const hits = await Promise.all(names.map(n => caches.match(n, { ignoreSearch: true })));
      if (hits.every(Boolean) && navigator.serviceWorker.controller) {
        setOffline('ok', standalone ? 'Stored on this device. Ready for flight mode.' : 'Stored in this browser. For flights, add to Home Screen and open it once from the icon.');
        return true;
      }
    } catch (e) {}
    return false;
  };
  navigator.serviceWorker.register('../sw.js', { scope: '../' }).then(async () => {
    await navigator.serviceWorker.ready;
    for (let i = 0; i < 20; i++) { if (await check()) return; await new Promise(r => setTimeout(r, 500)); }
    setOffline('bad', 'Not stored yet. Open once with a connection, then reopen.');
  }).catch(() => setOffline('bad', 'Offline storage is unavailable here'));
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}

// ---------------------------------------------------------------- boot
resize(); home(); initOffline(); requestAnimationFrame(frame);

// test hooks (used for automated checks, harmless in play)
window.__pa = {
  get G() { return G; }, save: () => save, F,
  play(cfg) { startMatch(Object.assign({ auto: true, skill: 0.4, botLevel: 1, tier: 0, theme: 0 }, cfg)); },
  sim(cfg, maxSec) {
    fastSim = true; startMatch(Object.assign({ auto: true, botLevel: 1, theme: 0 }, cfg));
    let t = 0; while (!G.over && t < maxSec) { step(STEP); t += STEP; }
    const out = { over: G.over, time: G.time, score: G.score.slice(), zone: G.zone && G.zone.prog.slice(), place: G.place,
      fighters: G.fighters.map(f => ({ key: f.key, team: f.team, kos: f.kos, deaths: f.deaths, dmg: f.dmgDone, alive: f.alive })) };
    fastSim = false; G = null; home(); return out;
  },
};
})();
