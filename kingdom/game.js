'use strict';
(() => {
const SAVE = 'pocketKingdomSave1', META = 'pocketKingdomMeta1';
const MOVE = [1, 2, 2, 99, 99]; // grass, forest, hill, mountain, water
const TNAME = ['Grassland', 'Forest', 'Hills', 'Mountain', 'Water'];
const COLORS = ['#3b82f6', '#e5484d', '#f5a524', '#a855f7'];
const KNAMES = ['Your kingdom', 'Redmoor', 'Ambervale', 'Violet March'];
const SIZES = { s: { n: 26, k: 2 }, m: { n: 36, k: 3 }, l: { n: 48, k: 4 } };
const ELEV = [0, 0, 7, 12, -5], HW = 40, HH = 20;
const DIFFS = [{ inc: 0.7, aggro: 30 }, { inc: 1, aggro: 20 }, { inc: 1.3, aggro: 12 }];
const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

const U = {
  scout:    { n: 'Scout',    g: '🔭', hp: 6,  atk: 2, rng: 1, mv: 5, sight: 5, cost: 20, from: 'castle' },
  soldier:  { n: 'Soldier',  g: '🛡️', hp: 12, atk: 4, rng: 1, mv: 2, sight: 2, cost: 30, from: 'barracks' },
  archer:   { n: 'Archer',   g: '🏹', hp: 8,  atk: 4, rng: 2, mv: 2, sight: 3, cost: 40, from: 'barracks' },
  medic:    { n: 'Medic',    g: '➕', hp: 8,  atk: 0, rng: 0, mv: 2, sight: 2, cost: 40, from: 'barracks' },
  knight:   { n: 'Knight',   g: '🐴', hp: 16, atk: 6, rng: 1, mv: 4, sight: 3, cost: 70, from: 'stable' },
  catapult: { n: 'Catapult', g: '💣', hp: 8,  atk: 3, rng: 3, mv: 1, sight: 2, cost: 90, from: 'workshop', siege: 4 },
  king:     { n: 'King',     g: '👑', hp: 30, atk: 5, rng: 1, mv: 1, sight: 3 },
  bandit:   { n: 'Bandit',   g: '💀', hp: 10, atk: 3, rng: 1, mv: 2, sight: 2 },
};
const BON = { knight: ['archer', 'catapult', 'medic', 'scout'], soldier: ['knight'], archer: ['soldier'] };
const B = {
  castle:   { n: 'Castle',   g: '🏰', hp: 99, sight: 4, r: 4, inc: 5, sup: 5 },
  farm:     { n: 'Farm',     g: '🌾', hp: 15, cost: 40, sup: 3, grow: 1, d: 'Supply +3' },
  mine:     { n: 'Mine',     g: '⛏️', hp: 20, cost: 60, inc: 6, d: 'Gold +6, needs ore' },
  market:   { n: 'Market',   g: '💰', hp: 15, cost: 80, inc: 3, grow: 1, d: 'Gold +3' },
  barracks: { n: 'Barracks', g: '⚔️', hp: 30, cost: 80, d: 'Soldier, archer, medic' },
  stable:   { n: 'Stable',   g: '🐎', hp: 30, cost: 120, d: 'Knights' },
  workshop: { n: 'Workshop', g: '🔨', hp: 30, cost: 140, d: 'Catapults' },
  wall:     { n: 'Wall',     g: '🧱', hp: 30, cost: 15, d: 'Blocks enemies' },
  tower:    { n: 'Tower',    g: '🗼', hp: 30, cost: 70, sight: 4, r: 1, d: 'Shoots nearby enemies' },
  outpost:  { n: 'Outpost',  g: '🚩', hp: 25, cost: 90, sight: 3, r: 3, grow: 1, d: 'Extends your border' },
};
const BUILD_ORDER = ['farm', 'mine', 'market', 'barracks', 'stable', 'workshop', 'outpost', 'tower', 'wall'];

let S = null, W = 0, H = 0;
let uGrid = [], bGrid = [], vGrid = [], rGrid = [], terrOwn = [], vis = [];
let sel = null, selInfo = null, events = [], fx = [];
const ANIM = new Map(), SHOTS = [], IMPACTS = [], DEATHS = []; let TM = 0;
const anim = u => { let a = ANIM.get(u.id); if (!a) { a = { face: 1 }; ANIM.set(u.id, a); } return a; };
const cam = { x: 0, y: 0, z: 0.9 };
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d'), mini = $('mini'), mctx = mini.getContext('2d');

// ---------- helpers ----------
const idx = (x, y) => y * W + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function rnd() { let t = (S.rs += 0x6D2B79F5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const ri = n => Math.floor(rnd() * n);
function reindex() {
  uGrid = new Array(W * H).fill(null); bGrid = new Array(W * H).fill(null);
  vGrid = new Array(W * H).fill(null); rGrid = new Array(W * H).fill(null);
  for (const u of S.units) uGrid[idx(u.x, u.y)] = u;
  for (const b of S.blds) bGrid[idx(b.x, b.y)] = b;
  for (const v of S.villages) vGrid[idx(v.x, v.y)] = v;
  for (const r of S.ruins) rGrid[idx(r.x, r.y)] = r;
}
function calcTerritory() {
  terrOwn = new Array(W * H).fill(-1);
  const best = new Array(W * H).fill(1e9);
  const src = [];
  for (const b of S.blds) if (B[b.t].r) src.push([b.o, b.x, b.y, B[b.t].r]);
  for (const v of S.villages) if (v.o >= 0) src.push([v.o, v.x, v.y, 2]);
  for (const [o, sx, sy, r] of src)
    for (let y = sy - r; y <= sy + r; y++) for (let x = sx - r; x <= sx + r; x++) {
      if (!inb(x, y)) continue; const d = Math.hypot(x - sx, y - sy); if (d > r + 0.5) continue;
      const i = idx(x, y); if (d < best[i]) { best[i] = d; terrOwn[i] = o; }
    }
}
function sightOf(u) { return U[u.t].sight + (S.terr[idx(u.x, u.y)] === 2 ? 1 : 0); }
function seeInto(v, k, sx, sy, r) {
  const seen = S.seen[k];
  for (let y = sy - r; y <= sy + r; y++) for (let x = sx - r; x <= sx + r; x++)
    if (inb(x, y) && Math.hypot(x - sx, y - sy) <= r + 0.5) { v[idx(x, y)] = 1; seen[idx(x, y)] = 1; }
}
function visFor(k) {
  const v = new Uint8Array(W * H), seen = S.seen[k];
  for (const u of S.units) if (u.o === k) seeInto(v, k, u.x, u.y, sightOf(u));
  for (const b of S.blds) if (b.o === k) seeInto(v, k, b.x, b.y, B[b.t].sight || 2);
  for (const q of S.villages) if (q.o === k) seeInto(v, k, q.x, q.y, 2);
  for (let i = 0; i < W * H; i++) if (terrOwn[i] === k) { v[i] = 1; seen[i] = 1; }
  return v;
}
function calcVis() { vis = visFor(0); }
let okMask = null, aiVis = null, aiK = -9;
function initMask() {
  okMask = new Uint8Array(W * H); const c = S.blds.find(b => b.t === 'castle') || S.blds[0]; if (!c) return;
  const q = [idx(c.x, c.y)]; okMask[q[0]] = 1;
  while (q.length) { const i = q.pop(), x = i % W, y = (i / W) | 0; for (const [dx, dy] of D8) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const j = idx(nx, ny); if (okMask[j] || S.terr[j] > 2) continue; okMask[j] = 1; q.push(j); } }
}
function frontier(u, k) {
  const seen = S.seen[k]; let b = null, bd = 1e9;
  for (let i = 0; i < W * H; i++) { if (seen[i] || !okMask[i]) continue; const d = Math.hypot(i % W - u.x, ((i / W) | 0) - u.y) + ((i * 7 + u.id * 13) % 5); if (d < bd) { bd = d; b = i; } }
  return b === null ? null : { x: b % W, y: (b / W) | 0 };
}
function refresh() { reindex(); calcTerritory(); calcVis(); }
const castleOf = k => S.blds.find(b => b.o === k && b.t === 'castle');
const kingOf = k => S.units.find(u => u.o === k && u.t === 'king');
function income(k) {
  let g = 0;
  for (const b of S.blds) if (b.o === k) g += B[b.t].inc || 0;
  for (const v of S.villages) if (v.o === k) g += 3;
  return g;
}
function supplyCap(k) { let s = 0; for (const b of S.blds) if (b.o === k) s += B[b.t].sup || 0; return s; }
const supplyUsed = k => S.units.filter(u => u.o === k && u.t !== 'king').length;
function cost(k, t) {
  const d = B[t]; if (!d.grow) return d.cost;
  const n = S.blds.filter(b => b.o === k && b.t === t).length;
  return Math.round(d.cost * (1 + 0.35 * n) / 5) * 5;
}
function canBuildAt(k, t, x, y) {
  const i = idx(x, y);
  if (terrOwn[i] !== k || bGrid[i] || vGrid[i] || rGrid[i]) return false;
  const tr = S.terr[i]; if (tr > 2) return false;
  if (t === 'mine') return !!S.ore[i];
  if (t === 'farm') return tr === 0;
  return true;
}
function addUnit(o, t, x, y) { const u = { id: S.nid++, o, t, x, y, hp: U[t].hp, moved: false, acted: false }; S.units.push(u); uGrid[idx(x, y)] = u; return u; }
function addBld(o, t, x, y) { const b = { id: S.nid++, o, t, x, y, hp: B[t].hp }; S.blds.push(b); bGrid[idx(x, y)] = b; return b; }
function freeNear(x, y, o, maxR) {
  for (let r = 0; r <= maxR; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const i = idx(nx, ny);
    if (MOVE[S.terr[i]] >= 99 || uGrid[i]) continue;
    if (bGrid[i] && bGrid[i].o !== o) continue;
    return [nx, ny];
  }
  return null;
}
function ev(x, y, msg) { events.push({ x, y, msg }); }
function pop(x, y, txt, col) { fx.push({ x, y, txt, col, t0: performance.now() }); req(); }

// ---------- map generation ----------
function noise(n, scale) {
  const g = Math.ceil(n / scale) + 2, grid = [];
  for (let i = 0; i < g * g; i++) grid.push(rnd());
  const out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const fx_ = x / scale, fy = y / scale, x0 = Math.floor(fx_), y0 = Math.floor(fy);
    let tx = fx_ - x0, ty = fy - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const a = grid[y0 * g + x0], b = grid[y0 * g + x0 + 1], c = grid[(y0 + 1) * g + x0], d = grid[(y0 + 1) * g + x0 + 1];
    out[y * n + x] = (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  }
  return out;
}
function newGame(size, diff, seed, nk) {
  const cfg = { n: SIZES[size].n, k: nk ? nk + 1 : SIZES[size].k }; W = H = cfg.n;
  S = { v: 1, w: W, h: H, size, diff, rs: (seed || (Date.now() & 0x7fffffff)) | 0, turn: 1, nid: 1, terr: [], ore: [], seen: [],
    kingdoms: [], units: [], blds: [], villages: [], ruins: [], over: null, captured: 0 };
  const e1 = noise(W, 7), e2 = noise(W, 3.5), m = noise(W, 5);
  for (let i = 0; i < W * H; i++) {
    const e = e1[i] * 0.65 + e2[i] * 0.35;
    S.terr[i] = e < 0.33 ? 4 : e > 0.72 ? 3 : e > 0.63 ? 2 : m[i] > 0.62 ? 1 : 0; S.ore[i] = 0;
  }
  const ins = 5, corners = [[ins, H - 1 - ins], [W - 1 - ins, ins], [W - 1 - ins, H - 1 - ins], [ins, ins]];
  const rot = ri(4), spots = [];
  for (let k = 0; k < cfg.k; k++) spots.push(corners[(k + rot) % 4]);
  const cx = W >> 1, cy = H >> 1;
  for (const [sx, sy] of spots) { // carve a path to the centre so every kingdom is reachable
    let x = sx, y = sy;
    while (x !== cx || y !== cy) {
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) { const i = idx(Math.min(W - 1, x + dx), Math.min(H - 1, y + dy)); if (S.terr[i] > 2) S.terr[i] = 0; }
      if (x !== cx && (y === cy || rnd() < 0.5)) x += Math.sign(cx - x); else y += Math.sign(cy - y);
    }
    for (let y2 = sy - 3; y2 <= sy + 3; y2++) for (let x2 = sx - 3; x2 <= sx + 3; x2++) {
      if (!inb(x2, y2)) continue; const d = Math.max(Math.abs(x2 - sx), Math.abs(y2 - sy)), i = idx(x2, y2);
      if (d <= 2) S.terr[i] = 0; else if (S.terr[i] > 2) S.terr[i] = 0;
    }
  }
  for (let i = 0; i < W * H; i++) if (S.terr[i] === 2 && rnd() < 0.07) S.ore[i] = 1;
  for (let k = 0; k < cfg.k; k++) S.seen.push(new Array(W * H).fill(0));
  reindex();
  spots.forEach(([sx, sy], k) => {
    S.kingdoms.push({ id: k, name: KNAMES[k], color: COLORS[k], gold: 120, alive: true, ai: { war: false, tk: -1 } });
    addBld(k, 'castle', sx, sy); addUnit(k, 'king', sx, sy);
    for (const t of ['soldier', 'soldier', 'scout']) { const p = freeNear(sx, sy, k, 2); addUnit(k, t, p[0], p[1]); }
    let placed = 0, tries = 0;
    while (placed < 2 && tries++ < 200) {
      const a = rnd() * 6.283, r = 3 + ri(2), x = Math.round(sx + Math.cos(a) * r), y = Math.round(sy + Math.sin(a) * r);
      if (!inb(x, y) || S.ore[idx(x, y)] || S.terr[idx(x, y)] > 2) continue;
      S.terr[idx(x, y)] = 2; S.ore[idx(x, y)] = 1; placed++;
    }
  });
  // reachable tiles from the player's castle
  const ok = new Uint8Array(W * H), q = [idx(spots[0][0], spots[0][1])]; ok[q[0]] = 1;
  while (q.length) { const i = q.pop(), x = i % W, y = (i / W) | 0; for (const [dx, dy] of D8) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const j = idx(nx, ny); if (ok[j] || S.terr[j] > 2) continue; ok[j] = 1; q.push(j); } }
  const farFrom = (x, y, list, d) => list.every(p => Math.hypot(p.x - x, p.y - y) >= d);
  const cs = spots.map(([x, y]) => ({ x, y }));
  const place = (count, list, others, dC, dS, grass) => {
    let tries = 0;
    while (list.length < count && tries++ < 4000) {
      const x = ri(W), y = ri(H), i = idx(x, y);
      if (!ok[i] || (grass && S.terr[i] !== 0) || S.ore[i]) continue;
      if (!farFrom(x, y, cs, dC) || !farFrom(x, y, list, dS) || !farFrom(x, y, others, 2)) continue;
      list.push({ x, y, o: -1 });
    }
  };
  place(Math.round(W * H / 120), S.villages, [], 6, 4, true);
  place(Math.round(W * H / 150), S.ruins, S.villages, 5, 3, false);
  reindex();
  for (const r of S.ruins) if (rnd() < 0.7) {
    const n = rnd() < 0.3 ? 2 : 1;
    for (let j = 0; j < n; j++) { const p = freeNear(r.x, r.y, -1, 2); if (p && (p[0] !== r.x || p[1] !== r.y)) addUnit(-1, 'bandit', p[0], p[1]); }
  }
  initMask(); refresh(); events = []; sel = null; selInfo = null;
  return S;
}

// ---------- movement and combat ----------
function reach(u) {
  const mv = U[u.t].mv, res = new Map(); res.set(idx(u.x, u.y), { c: 0, p: -1 });
  let fr = [idx(u.x, u.y)];
  while (fr.length) {
    const nf = [];
    for (const i of fr) {
      const c = res.get(i).c; if (c >= mv) continue; const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of D8) {
        const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const j = idx(nx, ny);
        const tc = MOVE[S.terr[j]]; if (tc >= 99) continue;
        const ou = uGrid[j]; if (ou && ou.o !== u.o) continue;
        const ob = bGrid[j]; if (ob && ob.o !== u.o) continue;
        const nc = c + tc, e = res.get(j); if (!e || e.c > nc) { res.set(j, { c: nc, p: i }); nf.push(j); }
      }
    }
    fr = nf;
  }
  return res;
}
const hpf = u => 0.5 + 0.5 * u.hp / U[u.t].hp;
function calcDmg(a, d, rand) {
  let v = U[a.t].atk * hpf(a);
  if (BON[a.t] && BON[a.t].includes(d.t)) v *= 1.5;
  const i = idx(d.x, d.y), tr = S.terr[i]; if (tr === 1 || tr === 2) v *= 0.75;
  const b = bGrid[i]; if (b && b.o === d.o) v *= b.t === 'castle' ? 0.5 : (b.t === 'tower' || b.t === 'outpost') ? 0.75 : 1;
  if (rand) v *= 0.85 + rnd() * 0.3;
  return Math.max(1, Math.round(v));
}
const calcBDmg = a => Math.max(1, Math.round(U[a.t].atk * hpf(a) * (U[a.t].siege || 1)));
function removeUnit(u) { S.units.splice(S.units.indexOf(u), 1); if (uGrid[idx(u.x, u.y)] === u) uGrid[idx(u.x, u.y)] = null; }
function hurtUnit(d, dmg, by) {
  d.hp -= dmg;
  if (vis[idx(d.x, d.y)]) pop(d.x, d.y, '-' + dmg, '#ff6b6b');
  if (d.hp > 0) { if (d.o === 0 && by !== 0) ev(d.x, d.y, 'Your ' + U[d.t].n.toLowerCase() + ' was attacked'); return false; }
  removeUnit(d);
  DEATHS.push({ t: d.t, o: d.o, x: d.x, y: d.y, id: d.id, t0: performance.now() + 200, face: (ANIM.get(d.id) || {}).face || 1 }); ANIM.delete(d.id);
  if (d.o === 0 && by !== 0 && d.t !== 'king') ev(d.x, d.y, 'Your ' + U[d.t].n.toLowerCase() + ' was lost');
  if (d.t === 'king') fall(d.o, by, d);
  return true;
}
function fall(k, by, at) {
  const K = S.kingdoms[k]; K.alive = false;
  S.units = S.units.filter(u => u.o !== k);
  if (by >= 0) {
    for (const b of S.blds) if (b.o === k) { b.o = by; if (b.t === 'castle') { b.t = 'outpost'; b.hp = B.outpost.hp; } }
    for (const v of S.villages) if (v.o === k) v.o = by;
    S.kingdoms[by].gold += K.gold;
    if (by === 0) S.captured++;
  } else { S.blds = S.blds.filter(b => b.o !== k); for (const v of S.villages) if (v.o === k) v.o = -1; }
  K.gold = 0;
  if (k === 0) S.over = 'lose';
  else {
    ev(at.x, at.y, by === 0 ? 'You captured the king of ' + K.name : K.name + ' has fallen to ' + (by >= 0 ? S.kingdoms[by].name : 'bandits'));
    if (!S.kingdoms.some(q => q.id !== 0 && q.alive)) S.over = 'win';
  }
  refresh();
}
function attack(a, tx, ty) {
  const i = idx(tx, ty), d = uGrid[i], b = bGrid[i];
  a.acted = true; a.moved = true;
  { const now = performance.now(), ranged = U[a.t].rng > 1, A = anim(a), dl = ranged ? 380 : 160, sx = (tx - ty) - (a.x - a.y);
    A.atk = { tx, ty, t0: now }; if (sx) A.face = sx < 0 ? -1 : 1;
    if (ranged) SHOTS.push({ fx: a.x, fy: a.y, tx, ty, t0: now, k: a.t });
    IMPACTS.push({ x: tx, y: ty, t0: now + dl, big: a.t === 'catapult' || a.t === 'knight' });
    if (d && d.o !== a.o) anim(d).hit = now + dl; }
  if (d && d.o !== a.o) {
    const dead = hurtUnit(d, calcDmg(a, d, true), a.o);
    if (!dead && U[a.t].rng === 1 && U[d.t].atk > 0 && S.units.includes(a)) { anim(a).hit = performance.now() + 380; hurtUnit(a, Math.max(1, Math.round(calcDmg(d, a, true) * 0.6)), d.o); }
  } else if (b && b.o !== a.o && b.t !== 'castle') {
    const dmg = calcBDmg(a); b.hp -= dmg;
    if (vis[i]) pop(tx, ty, '-' + dmg, '#ffb86b');
    if (b.hp <= 0) {
      S.blds.splice(S.blds.indexOf(b), 1);
      if (a.o >= 0) S.kingdoms[a.o].gold += 10;
      if (b.o === 0) ev(tx, ty, 'Your ' + B[b.t].n.toLowerCase() + ' was destroyed');
      refresh();
    } else if (b.o === 0) ev(tx, ty, 'Your ' + B[b.t].n.toLowerCase() + ' is under attack');
  }
}
function moveUnit(u, x, y) {
  { let path = null; const j = idx(x, y);
    try { const r = reach(u); if (r.has(j)) { path = []; let k = j, guard = 0; while (k !== -1 && guard++ < 50) { path.push(k); k = r.get(k).p; } path.reverse(); } } catch (e) { path = null; }
    if (!path || path.length < 2 || path[0] !== idx(u.x, u.y)) path = [idx(u.x, u.y), j];
    const A = anim(u); A.path = path; A.t0 = performance.now(); A.dur = Math.min(900, 170 * (path.length - 1)); }
  uGrid[idx(u.x, u.y)] = null; u.x = x; u.y = y; uGrid[idx(x, y)] = u; u.moved = true;
  const i = idx(x, y), v = vGrid[i], r = rGrid[i];
  if (u.o >= 0 && v && v.o !== u.o) {
    if (v.o === 0) ev(x, y, 'A village was taken from you');
    v.o = u.o; if (u.o === 0) toast('Village claimed. Gold +3 each turn');
    calcTerritory();
  }
  if (u.o >= 0 && r) {
    S.ruins.splice(S.ruins.indexOf(r), 1); rGrid[i] = null;
    const roll = rnd(), K = S.kingdoms[u.o];
    if (u.o !== 0 || roll < 0.55) { const g = 30 + ri(40); K.gold += g; if (u.o === 0) toast('The ruins held ' + g + ' gold'); }
    else if (roll < 0.8) { for (let yy = y - 8; yy <= y + 8; yy++) for (let xx = x - 8; xx <= x + 8; xx++) if (inb(xx, yy) && Math.hypot(xx - x, yy - y) <= 8) S.seen[0][idx(xx, yy)] = 1; toast('An old map shows the land around you'); }
    else { const p = freeNear(x, y, 0, 2); if (p) { addUnit(0, 'soldier', p[0], p[1]).moved = true; toast('A wandering soldier joins you'); } else { K.gold += 40; toast('The ruins held 40 gold'); } }
  }
  if (u.o === 0) calcVis();
  if (aiVis && u.o === aiK) seeInto(aiVis, aiK, x, y, sightOf(u));
}
function build(k, t, x, y) {
  const c = cost(k, t), K = S.kingdoms[k];
  if (K.gold < c || !canBuildAt(k, t, x, y)) return false;
  K.gold -= c; addBld(k, t, x, y); if (B[t].r) calcTerritory(); if (k === 0) calcVis();
  return true;
}
function train(k, t, b) {
  const K = S.kingdoms[k], d = U[t];
  if (K.gold < d.cost || supplyUsed(k) >= supplyCap(k)) return null;
  const p = freeNear(b.x, b.y, k, 2); if (!p) return null;
  K.gold -= d.cost; const u = addUnit(k, t, p[0], p[1]); u.moved = u.acted = true;
  if (k === 0) calcVis();
  return u;
}
function startTurn(k) {
  const K = S.kingdoms[k]; if (!K.alive) return;
  K.gold += Math.round(income(k) * (k === 0 ? 1 : DIFFS[S.diff].inc));
  const mine = S.units.filter(u => u.o === k);
  for (const u of mine) {
    u.moved = u.acted = false;
    if (terrOwn[idx(u.x, u.y)] === k) u.hp = Math.min(U[u.t].hp, u.hp + (u.t === 'king' ? 3 : 2));
  }
  for (const m of mine) if (m.t === 'medic') for (const u of mine) if (u !== m && cheb(u, m) <= 1 && u.hp < U[u.t].hp) {
    u.hp = Math.min(U[u.t].hp, u.hp + 4); if (k === 0) pop(u.x, u.y, '+4', '#6bff8f');
  }
}
function towers(k) {
  for (const b of S.blds.filter(q => q.o === k && q.t === 'tower')) {
    let best = null;
    for (const u of S.units) if (u.o !== k && cheb(u, b) <= 2 && (!best || u.hp < best.hp)) best = u;
    if (best) { const now = performance.now(); SHOTS.push({ fx: b.x, fy: b.y, tx: best.x, ty: best.y, t0: now, k: 'tower' }); anim(best).hit = now + 380; IMPACTS.push({ x: best.x, y: best.y, t0: now + 380 }); hurtUnit(best, 4, k); }
    if (S.over) return;
  }
}

// ---------- computer players ----------
class Heap { constructor() { this.a = []; } push(v, p) { const a = this.a; a.push([p, v]); let i = a.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (a[j][0] <= a[i][0]) break; [a[i], a[j]] = [a[j], a[i]]; i = j; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[i], a[m]] = [a[m], a[i]]; i = m; } } return top; }
  get size() { return this.a.length; } }
let fieldCache = new Map();
function fieldTo(x, y, k) {
  const key = idx(x, y); if (fieldCache.has(key)) return fieldCache.get(key);
  const f = new Float32Array(W * H).fill(9999), h = new Heap(); f[key] = 0; h.push(key, 0);
  while (h.size) {
    const [c, i] = h.pop(); if (c > f[i]) continue; const cx = i % W, cy = (i / W) | 0;
    for (const [dx, dy] of D8) {
      const nx = cx + dx, ny = cy + dy; if (!inb(nx, ny)) continue; const j = idx(nx, ny);
      let tc = MOVE[S.terr[i]]; if (tc >= 99 && i !== key) continue; if (MOVE[S.terr[j]] >= 99) continue;
      if (tc >= 99) tc = 1;
      const ob = bGrid[i]; if (ob && ob.o !== k && i !== key) tc += 8;
      if (c + tc < f[j]) { f[j] = c + tc; h.push(j, c + tc); }
    }
  }
  fieldCache.set(key, f); return f;
}
function aiUnit(u, target, opt) {
  opt = opt || {};
  if (!S.units.includes(u)) return;
  const d = U[u.t], k = u.o, cur = idx(u.x, u.y);
  const R = opt.hold ? new Map([[cur, { c: 0 }]]) : reach(u);
  const spots = [...R.keys()].filter(i => i === cur || !uGrid[i]);
  let best = null;
  if (d.atk > 0) {
    const weak = u.hp / d.hp < 0.35 && u.t !== 'king';
    const foes = [], V = k >= 0 && k === aiK ? aiVis : null, seenK = k >= 0 ? S.seen[k] : null;
    for (const e of S.units) if (e.o !== k && (!V || V[idx(e.x, e.y)]) && cheb(e, u) <= d.mv + d.rng + 1 && !(e.o === -1 && k !== -1 && cheb(e, u) > 3)) foes.push(e);
    if (k !== -1) for (const b of S.blds) if (b.o !== k && b.t !== 'castle' && seenK[idx(b.x, b.y)] && cheb(b, u) <= d.mv + d.rng + 1 && !(uGrid[idx(b.x, b.y)])) foes.push(b);
    for (const e of foes) {
      const isU = e.moved !== undefined;
      let sc;
      if (isU) { const dm = calcDmg(u, e, false), kill = dm >= e.hp; if (weak && !kill) continue; sc = dm + 2 + (kill ? 6 : 0) + (e.t === 'king' ? 15 : 0); if (!kill && d.rng === 1 && U[e.t].atk > 0) sc -= calcDmg(e, u, false) * 0.3; }
      else { if (weak) continue; const dm = calcBDmg(u); sc = dm * 0.5 + (dm >= e.hp ? 4 : 0) + (d.siege ? 4 : 0); }
      for (const p of spots) {
        const px = p % W, py = (p / W) | 0, dd = Math.max(Math.abs(px - e.x), Math.abs(py - e.y));
        if (dd > d.rng) continue;
        const tr = S.terr[p], s2 = sc + (tr === 1 || tr === 2 ? 0.5 : 0) + (d.rng > 1 ? dd * 0.4 : 0) - R.get(p).c * 0.05;
        if (!best || s2 > best.s) best = { s: s2, p, e };
      }
    }
  }
  if (best) { if (best.p !== cur) moveUnit(u, best.p % W, (best.p / W) | 0); attack(u, best.e.x, best.e.y); return; }
  if (!target || opt.hold) return;
  const f = fieldTo(target.x, target.y, k); let bp = cur, bv = f[cur];
  for (const p of spots) { const v = f[p] + (opt.keep && f[p] < opt.keep ? 50 : 0); if (v < bv - 0.01) { bv = v; bp = p; } }
  if (bp !== cur) moveUnit(u, bp % W, (bp / W) | 0);
}
function nearest(from, list) { let b = null, bd = 1e9; for (const e of list) { const dd = dist(from, e); if (dd < bd) { bd = dd; b = e; } } return b; }
function aiBuild(k) {
  const K = S.kingdoms[k], c = castleOf(k), n = t => S.blds.filter(b => b.o === k && b.t === t).length;
  const tiles = t => { const out = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (canBuildAt(k, t, x, y) && !(x === c.x && y === c.y)) out.push({ x, y }); return out; };
  let want = null;
  if (supplyUsed(k) >= supplyCap(k) - 1) want = 'farm';
  else if (!n('barracks')) want = 'barracks';
  else if (tiles('mine').length) want = 'mine';
  else if (n('market') < 1 + Math.floor(S.turn / 14)) want = 'market';
  else if (S.turn > 10 && !n('stable')) want = 'stable';
  else if (S.turn > 8 && n('outpost') < 1 + Math.floor(S.turn / 18)) want = 'outpost';
  else if (S.turn > 12 && n('tower') < 1 + Math.floor(S.turn / 30)) want = 'tower';
  else if (S.turn > 24 && !n('workshop')) want = 'workshop';
  else if (n('farm') < 8) want = 'farm';
  if (!want || K.gold < cost(k, want)) return;
  const ts = tiles(want); if (!ts.length) return;
  let pick;
  if (want === 'outpost') { const src = S.blds.filter(b => b.o === k && B[b.t].r > 1); pick = ts.reduce((a, t) => { const v = Math.min(...src.map(s => dist(s, t))) + rnd(); return !a || v > a.v ? { t, v } : a; }, null).t; }
  else pick = ts.reduce((a, t) => { const v = dist(t, c) + rnd() * 1.5 + (want === 'tower' ? Math.abs(dist(t, c) - 2.5) * 3 : 0); return !a || v < a.v ? { t, v } : a; }, null).t;
  build(k, want, pick.x, pick.y);
}
function aiTrain(k) {
  const K = S.kingdoms[k], has = t => S.blds.find(b => b.o === k && b.t === t), c = castleOf(k);
  for (let n = 0; n < 4; n++) {
    if (supplyUsed(k) >= supplyCap(k)) return;
    const cnt = t => S.units.filter(u => u.o === k && u.t === t).length;
    const mil = cnt('soldier') + cnt('archer') + cnt('knight');
    let t = null;
    const knows = S.blds.some(b => b.t === 'castle' && b.o !== k && S.seen[k][idx(b.x, b.y)]);
    if (!cnt('scout') && (S.turn < 40 || !knows)) t = 'scout';
    else if (has('barracks')) {
      const w = { soldier: 3, archer: 2 }; if (has('stable')) w.knight = 3; if (has('workshop') && mil >= 4) w.catapult = 1;
      if (mil >= 4 && cnt('medic') < Math.floor(mil / 5)) t = 'medic';
      else t = Object.keys(w).reduce((a, q) => (!a || cnt(q) / w[q] < cnt(a) / w[a]) ? q : a, null);
    }
    if (!t || K.gold < U[t].cost) return;
    if (!train(k, t, has(U[t].from) || c)) return;
  }
}
function aiTurn(k) {
  const K = S.kingdoms[k], c = castleOf(k); if (!K.alive || !c) return;
  fieldCache = new Map(); aiK = k; aiVis = visFor(k);
  try { aiMoves(k, K, c); } finally { aiVis = null; aiK = -9; }
}
function aiMoves(k, K, c) {
  const seen = S.seen[k], sees = e => aiVis[idx(e.x, e.y)], known = e => seen[idx(e.x, e.y)];
  if (S.turn % 2) { aiBuild(k); aiTrain(k); } else { aiTrain(k); aiBuild(k); }
  const mine = S.units.filter(u => u.o === k);
  const threats = () => S.units.filter(e => e.o !== k && sees(e) && (cheb(e, c) <= 5 || (e.o !== -1 && terrOwn[idx(e.x, e.y)] === k)));
  const mil = mine.filter(u => ['soldier', 'archer', 'knight', 'catapult'].includes(u.t));
  const defenders = mil.filter(u => u.t !== 'catapult').slice(0, 2), army = mil.filter(u => !defenders.includes(u));
  const need = Math.min(3 + Math.floor(S.turn / 15), 7);
  if (!K.ai.war && S.turn >= DIFFS[S.diff].aggro && army.length >= need) K.ai.war = true;
  if (K.ai.war && army.length < 2) K.ai.war = false;
  const order = [...army.filter(u => U[u.t].rng === 1), ...army.filter(u => U[u.t].rng > 1)];
  for (const u of mine.filter(q => q.t === 'scout')) {
    if (S.over) return;
    const t = nearest(u, [...S.ruins.filter(known), ...S.villages.filter(v => v.o !== k && known(v))]) || frontier(u, k);
    aiUnit(u, t || c);
  }
  for (const u of defenders) { if (S.over) return; aiUnit(u, nearest(u, threats()) || c); }
  for (const u of order) {
    if (S.over) return; if (!S.units.includes(u)) continue;
    let t = nearest(u, threats());
    if (!t && K.ai.war) {
      const castles = S.blds.filter(b => b.t === 'castle' && b.o !== k && known(b));
      const near = [...S.villages.filter(v => v.o !== k && known(v) && dist(v, u) <= 7), ...S.blds.filter(b => b.o !== k && b.t !== 'castle' && known(b) && dist(b, u) <= 5)];
      t = nearest(u, near) || nearest(c, castles) || frontier(u, k);
    }
    aiUnit(u, t || c);
  }
  for (const u of mine.filter(q => q.t === 'medic')) {
    if (S.over) return; if (!S.units.includes(u)) continue;
    const live = q => q !== u && S.units.includes(q);
    aiUnit(u, nearest(u, mine.filter(q => live(q) && q.hp < U[q.t].hp)) || nearest(u, army.filter(live)) || c);
  }
  const king = kingOf(k); if (king && !S.over) aiUnit(king, null, { hold: true });
}
function banditTurn() {
  for (const u of S.units.filter(q => q.o === -1)) { if (S.over) return; u.moved = u.acted = false; aiUnit(u, null); }
}

// ---------- turn flow ----------
function endTurn(auto) {
  if (S.over) return;
  events = []; sel = null; selInfo = null;
  if (auto) aiTurn(0);
  towers(0);
  for (let k = 1; k < S.kingdoms.length && !S.over; k++) {
    if (!S.kingdoms[k].alive) continue;
    startTurn(k); aiTurn(k); if (!S.over) towers(k);
  }
  if (!S.over) banditTurn();
  if (!S.over) { S.turn++; startTurn(0); }
  refresh(); save();
  if (!auto) { hud(); panel(); req(); if (S.over) showOver(); }
}
function save() {
  try {
    localStorage.setItem(SAVE, JSON.stringify(S, (key, v) => key[0] === '_' ? undefined : v));
    localStorage.setItem(META, JSON.stringify({ turn: S.turn, cap: S.captured, total: S.kingdoms.length - 1, over: S.over }));
  } catch (e) {}
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(SAVE)); if (!s || s.v !== 1) return false; S = s; W = s.w; H = s.h; if (!S.seen) { S.seen = S.kingdoms.map((q, k) => k === 0 ? s.explored : new Array(W * H).fill(0)); delete S.explored; } reindex(); initMask(); refresh(); events = []; sel = null; selInfo = null; return true; } catch (e) { return false; }
}

// ---------- player interface ----------
function calcSel(u) {
  const d = U[u.t], cur = idx(u.x, u.y), R = u.moved ? null : reach(u), tg = new Map();
  if (!u.acted && d.atk > 0) {
    let pos = [cur];
    if (d.rng === 1 && R) pos = [...R.keys()].filter(i => i === cur || !uGrid[i]).sort((a, b) => R.get(a).c - R.get(b).c);
    const foes = [];
    for (const e of S.units) if (e.o !== 0 && vis[idx(e.x, e.y)]) foes.push(e);
    for (const b of S.blds) if (b.o !== 0 && b.t !== 'castle' && S.seen[0][idx(b.x, b.y)] && !uGrid[idx(b.x, b.y)]) foes.push(b);
    for (const e of foes) for (const p of pos) if (Math.max(Math.abs(p % W - e.x), Math.abs(((p / W) | 0) - e.y)) <= d.rng) { tg.set(idx(e.x, e.y), p); break; }
  }
  return { reach: R, targets: tg };
}
function select(s) {
  sel = s; selInfo = null;
  if (s && s.k === 'unit') { const u = S.units.find(q => q.id === s.id); if (u && u.o === 0) selInfo = calcSel(u); }
  panel(); req();
}
const idle = () => S.units.filter(u => u.o === 0 && u.t !== 'king' && !u.moved && !u.acted);
function tap(x, y) {
  if (!inb(x, y) || S.over) return;
  const i = idx(x, y), su = sel && sel.k === 'unit' ? S.units.find(q => q.id === sel.id) : null;
  if (su && su.o === 0 && selInfo) {
    if (selInfo.targets.has(i)) {
      const p = selInfo.targets.get(i);
      if (p !== idx(su.x, su.y)) moveUnit(su, p % W, (p / W) | 0);
      attack(su, x, y); calcVis(); save(); hud();
      if (S.over) { select(null); showOver(); return; }
      select(null); return;
    }
    if (selInfo.reach && selInfo.reach.has(i) && !uGrid[i]) {
      moveUnit(su, x, y); save(); hud();
      const info = calcSel(su);
      if (info.targets.size) select({ k: 'unit', id: su.id }); else select(null);
      return;
    }
  }
  const u = uGrid[i], b = bGrid[i];
  if (u && (u.o === 0 || vis[i])) { if (su === u && b && b.o === 0) return select({ k: 'bld', id: b.id }); return select({ k: 'unit', id: u.id }); }
  if (b && S.seen[0][i]) return select({ k: 'bld', id: b.id });
  if (S.seen[0][i]) return select({ k: 'tile', x, y });
  select(null);
}
function btn(act, label, small, dis) { return '<button data-act="' + act + '"' + (dis ? ' disabled' : '') + '>' + label + (small ? '<small>' + small + '</small>' : '') + '</button>'; }
function panel() {
  const P = $('panel'); let h = '';
  const K = S.kingdoms[0];
  if (sel && sel.k === 'unit') {
    const u = S.units.find(q => q.id === sel.id);
    if (u) {
      const d = U[u.t], own = u.o === 0, who = u.o < 0 ? 'Bandit' : own ? 'Your' : S.kingdoms[u.o].name;
      h += '<div class="ttl">' + d.g + ' ' + (u.t === 'bandit' ? 'Bandit' : who + ' ' + d.n.toLowerCase()) + '</div>';
      h += '<div class="dim">Health ' + u.hp + ' of ' + d.hp + '  ·  Attack ' + d.atk + (d.rng > 1 ? '  ·  Range ' + d.rng : '') + '  ·  Move ' + d.mv + '</div>';
      if (BON[u.t]) h += '<div class="dim">Strong against ' + BON[u.t].join(', ') + '</div>';
      if (u.t === 'medic') h += '<div class="dim">Heals neighbours by 4 at the start of your turn</div>';
      if (u.t === 'catapult') h += '<div class="dim">Four times damage to buildings</div>';
      if (own) {
        h += '<div class="dim">' + (u.acted ? 'Finished for this turn' : u.moved ? (selInfo && selInfo.targets.size ? 'Can still attack' : 'Has moved') : 'Tap a blue tile to move or a red ring to attack') + '</div><div class="acts">';
        if (!u.acted) h += btn('skip', 'Rest this turn');
        const b = bGrid[idx(u.x, u.y)]; if (b && b.o === 0) h += btn('bld', 'Open ' + B[b.t].n.toLowerCase());
        h += '</div>';
      }
    }
  } else if (sel && sel.k === 'bld') {
    const b = S.blds.find(q => q.id === sel.id);
    if (b) {
      const d = B[b.t], own = b.o === 0;
      h += '<div class="ttl">' + d.g + ' ' + (own ? 'Your ' + d.n.toLowerCase() : S.kingdoms[b.o].name + ' ' + d.n.toLowerCase()) + '</div>';
      h += '<div class="dim">' + (b.t === 'castle' ? 'Home of the king. ' + (own ? 'Gold +5, supply +5' : 'Capture the king to take this kingdom') : 'Health ' + b.hp + ' of ' + d.hp + (d.d ? '  ·  ' + d.d : '')) + '</div>';
      if (own) {
        const list = Object.keys(U).filter(t => U[t].from === b.t);
        if (list.length) {
          const full = supplyUsed(0) >= supplyCap(0);
          h += '<div class="acts">' + list.map(t => btn('train:' + t, U[t].g + ' ' + U[t].n, U[t].cost + ' gold', full || K.gold < U[t].cost)).join('') + '</div>';
          if (full) h += '<div class="dim" style="margin-top:6px">Supply is full. Build a farm to keep more troops.</div>';
        }
      }
    }
  } else if (sel && sel.k === 'tile') {
    const i = idx(sel.x, sel.y), v = vGrid[i], r = rGrid[i];
    h += '<div class="ttl">' + (v ? '🏠 Village' : r ? '🏛️ Ruins' : TNAME[S.terr[i]] + (S.ore[i] ? ' with ore' : '')) + '</div>';
    if (v) h += '<div class="dim">' + (v.o === 0 ? 'Yours. Gold +3 each turn' : 'Move a unit here to claim it') + '</div>';
    else if (r) h += '<div class="dim">Move a unit here to search them</div>';
    else if (terrOwn[i] === 0 && S.terr[i] <= 2) {
      const opts = BUILD_ORDER.filter(t => canBuildAt(0, t, sel.x, sel.y));
      h += '<div class="dim">Inside your border. Choose something to build.</div><div class="acts">' + opts.map(t => btn('build:' + t, B[t].g + ' ' + B[t].n + ' · ' + cost(0, t), B[t].d, K.gold < cost(0, t))).join('') + '</div>';
    } else h += '<div class="dim">' + (S.terr[i] > 2 ? 'Nothing can cross here' : S.terr[i] ? 'Slow to cross, good to defend' : 'Outside your border. Build an outpost or claim a village to extend it.') + '</div>';
  }
  if (!h) {
    if (events.length) { h += '<div class="ttl evh">While the rivals moved<button class="evx" data-act="evx">OK</button></div>'; events.slice(0, 6).forEach((e, n) => { h += '<button class="ev" data-act="ev:' + n + '">' + e.msg + '</button>'; }); }
    else { let land = 0; for (let i = 0; i < W * H; i++) if (terrOwn[i] === 0) land++; h += '<div class="dim">Your land covers ' + Math.round(land * 100 / (W * H)) + ' percent of the map. Tap a unit to move it, or an empty tile inside your border to build.</div>'; }
  }
  P.innerHTML = h;
}
function hud() {
  const K = S.kingdoms[0];
  $('sGold').textContent = '💰 ' + K.gold + '  +' + income(0);
  $('sSup').textContent = '🍞 ' + supplyUsed(0) + ' / ' + supplyCap(0);
  $('sTurn').textContent = 'Turn ' + S.turn;
  const n = idle().length; $('nextBtn').disabled = !n; $('nextBtn').textContent = n ? 'Next unit (' + n + ')' : 'Next unit';
}
let toastT = 0;
function toast(m) { const t = $('toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => { t.style.display = 'none'; }, 2600); }
function showOver() {
  $('ovT').textContent = S.over === 'win' ? 'The realm is yours' : 'Your king has fallen';
  $('ovP').textContent = S.over === 'win' ? 'Every rival king captured in ' + S.turn + ' turns.' : 'The campaign ended on turn ' + S.turn + '. A new one is a tap away.';
  $('over').style.display = 'flex';
}
const proj = (x, y) => [(x - y) * HW, (x + y) * HH];
function pick(wx, wy) {
  const at = e => [Math.floor((wx / HW + (wy + e) / HH) / 2), Math.floor(((wy + e) / HH - wx / HW) / 2)];
  const b = at(0);
  for (const [dx, dy] of [[1, 1], [1, 0], [0, 1], [0, 0]]) {
    const tx = b[0] + dx, ty = b[1] + dy; if (!inb(tx, ty) || !S.seen[0][idx(tx, ty)]) continue;
    const p = at(ELEV[S.terr[idx(tx, ty)]]); if (p[0] === tx && p[1] === ty) return p;
  }
  return b;
}
function centre(x, y) { const p = proj(x + 0.5, y + 0.5); cam.x = p[0] - cv.clientWidth / 2 / cam.z; cam.y = p[1] - (cv.clientHeight / 2 - 30) / cam.z; clampCam(); req(); }
function clampCam() {
  const vw = cv.clientWidth / cam.z, vh = cv.clientHeight / cam.z, m = 140;
  cam.x = Math.max(-H * HW - m, Math.min(W * HW + m - vw, cam.x)); cam.y = Math.max(-m - 80 / cam.z, Math.min((W + H) * HH + m + 200 / cam.z - vh, cam.y));
}
function zoomBy(f, sx, sy) {
  sx = sx === undefined ? cv.clientWidth / 2 : sx; sy = sy === undefined ? cv.clientHeight / 2 : sy;
  const wx = cam.x + sx / cam.z, wy = cam.y + sy / cam.z;
  cam.z = Math.max(0.3, Math.min(1.8, cam.z * f)); cam.x = wx - sx / cam.z; cam.y = wy - sy / cam.z; clampCam(); req();
}

// ---------- drawing ----------
let pending = false;
function req() { if (!pending) { pending = true; requestAnimationFrame(draw); } }
function resize() { const r = window.devicePixelRatio || 1; cv.width = cv.clientWidth * r; cv.height = cv.clientHeight * r; if (S) { clampCam(); req(); } }
const shadeC = new Map();
function shade(hex, f) {
  const k = hex + f; let v = shadeC.get(k); if (v) return v;
  const n = parseInt(hex.slice(1), 16), c = q => Math.max(0, Math.min(255, Math.round(q * f)));
  v = 'rgb(' + c(n >> 16) + ',' + c((n >> 8) & 255) + ',' + c(n & 255) + ')'; shadeC.set(k, v); return v;
}
const TCOL = [['#7cc05a', '#74b853'], ['#5fa24c', '#599b47'], ['#b5b56a', '#adad62'], ['#9a9faa', '#9297a2'], ['#4a90e2', '#458ada']];
const SIDE = ['#8a6a42', '#8a6a42', '#8f7a4a', '#6f747f', '#2f6bb8'];
const STONE = ['#d8d2c4', '#aaa393', '#8b8476'], WOOD = ['#c59460', '#9a6d40', '#7c5631'];
function poly(col, p) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); ctx.fill(); }
function ell(col, x, y, rx, ry) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.283); ctx.fill(); }
function line(col, w, x1, y1, x2, y2) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
const shadow = (x, y, rx) => ell('rgba(0,0,0,.22)', x, y, rx, rx * 0.5);
function box(x, y, w, h, m) { const d = w / 2; poly(m[1], [x - w, y, x, y + d, x, y + d - h, x - w, y - h]); poly(m[2], [x + w, y, x, y + d, x, y + d - h, x + w, y - h]); poly(m[0], [x, y - d - h, x + w, y - h, x, y + d - h, x - w, y - h]); }
function roof(x, y, w, h, rh, col) { const d = w / 2; w += 2; poly(shade(col, 0.95), [x - w, y - h, x, y + d - h + 1, x, y - h - rh]); poly(shade(col, 0.68), [x + w, y - h, x, y + d - h + 1, x, y - h - rh]); }
function flag(x, y, h, col) { line('#4a3a2a', 1.6, x, y, x, y - h); const w1 = Math.sin(TM * 4 + x * 0.13) * 1.6, w2 = Math.sin(TM * 4 + x * 0.13 - 1.2) * 2; poly(col, [x, y - h, x + 6, y - h + 1 + w1, x + 12, y - h + 4 + w2, x + 6, y - h + 7 + w1, x, y - h + 8]); }
function house(x, y, w, h, m, col) { box(x, y, w, h, m); roof(x, y, w, h, w * 0.8, col); }
function tree(x, y, s) { const w = Math.sin(TM * 1.3 + x * 0.05 + y * 0.03) * 1.3 * s; shadow(x, y, 7 * s); line('#6b4a2a', 2.4 * s, x, y, x, y - 6 * s); poly('#2f7a3a', [x - 8 * s, y - 5 * s, x + 8 * s, y - 5 * s, x + w * 0.6, y - 18 * s]); poly('#3f9448', [x - 6 * s + w * 0.5, y - 12 * s, x + 6 * s + w * 0.5, y - 12 * s, x + w, y - 25 * s]); poly('#2a6d33', [x, y - 5 * s, x + 8 * s, y - 5 * s, x + w * 0.6, y - 18 * s]); poly('rgba(255,255,255,.12)', [x - 6 * s + w * 0.5, y - 12 * s, x - 1 * s + w * 0.6, y - 12 * s, x + w, y - 25 * s]); }
// 3D lit pictures for ground tiles and buildings, made a few per frame so nothing stalls
const TSP = new Map(), BSP = new Map(), TBOX = [-44, 44, -66, 44], TS = 2.5, BBOX = [-50, 50, -100, 26], BS = 3;
let spBudget = 0, spPending = false;
function darken(c) { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; const g = d.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(8,12,30,.5)'; g.fillRect(0, 0, d.width, d.height); return d; }
function tileSprite(tr, x, y, bare, lit) {
  if (!S3) return null;
  const vn = tr === 4 ? 0 : (((x * 7 + y * 13) % 4) + 4) % 4, bb = bare && tr !== 3 && tr !== 4, key = tr + ':' + vn + (bb ? 'b' : '');
  let e = TSP.get(key);
  if (!e) { if (spBudget <= 0) { spPending = true; return null; } spBudget--;
    try { e = { lit: S3.tile(tr, vn, bb, 9 + ELEV[tr], TBOX, TS), dark: null }; } catch (err) { S3 = null; return null; } TSP.set(key, e); }
  if (lit) return e.lit; if (!e.dark) e.dark = darken(e.lit); return e.dark;
}
function bldSprite(t, col, x, y) {
  if (!S3) return false;
  const key = t + col; let c = BSP.get(key);
  if (!c) { if (spBudget <= 0) { spPending = true; return false; } spBudget--;
    try { c = S3.bld(t, col, BBOX, BS); } catch (err) { S3 = null; return false; } BSP.set(key, c); }
  ctx.drawImage(c, x + BBOX[0], y + BBOX[2], BBOX[1] - BBOX[0], BBOX[3] - BBOX[2]); return true;
}
function drawBld(b, x, y) {
  const col = S.kingdoms[b.o].color, t = b.t;
  shadow(x + 4, y + 4, 28);
  if (bldSprite(t, col, x, y)) return;
  if (t === 'castle') { box(x, y, 28, 14, STONE); house(x, y - 6, 12, 30, STONE, col); box(x - 19, y + 2, 7, 26, STONE); roof(x - 19, y + 2, 7, 26, 10, col); box(x + 19, y + 2, 7, 26, STONE); roof(x + 19, y + 2, 7, 26, 10, col); poly('#3a2f25', [x - 7, y + 10, x - 7, y - 1, x - 1, y + 2, x - 1, y + 13]); flag(x, y - 46, 16, col); }
  else if (t === 'farm') { poly('#e6c95a', [x, y - 15, x + 30, y, x, y + 15, x - 30, y]); for (let i = -2; i <= 2; i++) line('#c9a53c', 1.5, x - 14 + i * 7, y - 6 - i * 3.5 + 7, x + 6 + i * 7, y - 16 - i * 3.5 + 7 + 20); house(x + 12, y - 6, 8, 8, WOOD, col); }
  else if (t === 'mine') { poly('#7d8390', [x - 24, y + 4, x - 8, y - 24, x + 6, y - 16, x + 22, y + 4, x, y + 13]); poly('#666b77', [x + 6, y - 16, x + 22, y + 4, x, y + 13, x + 2, y - 4]); ell('#1d1a18', x - 4, y + 3, 7, 8); line('#c59460', 2, x - 12, y + 10, x + 4, y + 14); flag(x + 12, y - 4, 16, col); }
  else if (t === 'market') { box(x, y, 16, 9, WOOD); roof(x, y, 18, 9, 14, col); poly('#fff', [x - 9, y - 9, x - 4, y - 6.5, x, y - 23, x, y - 23]); ell('#f2c94c', x - 8, y + 5, 3, 2); ell('#e07a3f', x - 3, y + 8, 3, 2); }
  else if (t === 'barracks') { house(x, y, 22, 13, STONE, col); poly('#3a2f25', [x - 14, y + 4, x - 14, y - 6, x - 8, y - 3, x - 8, y + 7]); ell(col, x + 11, y - 2, 4, 5); ell('#fff', x + 11, y - 2, 1.6, 2); }
  else if (t === 'stable') { box(x, y, 22, 10, WOOD); roof(x, y, 22, 10, 13, col); poly('#3a2f25', [x + 5, y + 8, x + 5, y - 2, x + 16, y - 7.5, x + 16, y + 2.5]); for (let i = 0; i < 4; i++) line('#7c5631', 2, x - 26 + i * 6, y + 5 + i * 3, x - 26 + i * 6, y - 1 + i * 3); line('#7c5631', 2, x - 26, y + 1, x - 8, y + 10); }
  else if (t === 'workshop') { house(x, y, 20, 13, STONE, col); box(x + 9, y - 16, 3.5, 20, ['#5a5550', '#4a4540', '#3b3632']); for (let q = 0; q < 3; q++) { const k = ((TM * 0.6 + q / 3) % 1); ell('rgba(230,230,230,' + (0.7 * (1 - k)).toFixed(2) + ')', x + 11 + k * 8, y - 40 - k * 20, 4 + k * 4, 3 + k * 3); } line('#7c5631', 3, x - 14, y + 8, x - 4, y - 2); }
  else if (t === 'wall') { box(x, y, 30, 14, STONE); for (const dx of [-16, 0, 16]) box(x + dx, y + (dx ? 0 : 6) - 14 + (dx ? 0 : -6) + 6, 5, 5, STONE); line(col, 3, x - 20, y - 2, x - 6, y + 5); }
  else if (t === 'tower') { box(x, y, 10, 32, STONE); box(x, y - 32, 13, 6, STONE); roof(x, y - 38, 13, 0, 14, col); poly('#3a2f25', [x + 3, y - 18, x + 7, y - 20, x + 7, y - 13, x + 3, y - 11]); }
  else if (t === 'outpost') { house(x - 4, y, 13, 10, WOOD, col); flag(x + 14, y + 2, 34, col); }
}
function drawVillage(v, x, y) { const col = v.o >= 0 ? S.kingdoms[v.o].color : '#c96f4a'; shadow(x, y + 3, 24); if (bldSprite('village', col, x, y)) return; house(x - 11, y - 3, 9, 9, ['#efe6d2', '#cbbfa5', '#a99d84'], col); house(x + 10, y + 3, 10, 10, ['#efe6d2', '#cbbfa5', '#a99d84'], col); if (v.o >= 0) flag(x + 1, y - 8, 26, col); }
function drawRuins(x, y) { shadow(x, y + 2, 20); if (bldSprite('ruins', '#888', x, y)) return; box(x, y + 2, 20, 3, STONE); box(x - 10, y - 2, 3, 20, STONE); box(x + 2, y - 5, 3, 12, STONE); box(x + 11, y + 2, 3, 16, STONE); }
// ---------- painted unit sprites (drawn once per type and colour, then reused) ----------
let S3 = null;
const SPR = new Map(), SPR_S = 4, SPR_X = 40, SPR_Y = 70, SPR_W = 80, SPR_H = 82;
const STEEL = '#aab3bf', GOLD = '#e7b43c', LEATHER = '#7a5634', BOOT = '#2e2219', SKIN = '#e9b993';
function sGrad(g, x1, y1, x2, y2, st) { const r = g.createLinearGradient(x1, y1, x2, y2); for (const s of st) r.addColorStop(s[0], s[1]); return r; }
function sH(g, x0, x1, c) { return sGrad(g, x0, 0, x1, 0, [[0, shade(c, 1.28)], [0.42, c], [1, shade(c, 0.52)]]); }
function sMetal(g, x0, y0, x1, y1) { return sGrad(g, x0, y0, x1, y1, [[0, '#f6f8fb'], [0.22, '#c4cbd5'], [0.55, '#7d8692'], [0.8, '#4b525c'], [1, '#8e97a3']]); }
function sPath(g, f, p) { g.fillStyle = f; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); }
function sBall(g, x, y, rx, ry, c) { const r = g.createRadialGradient(x - rx * 0.35, y - ry * 0.4, 0, x, y, Math.max(rx, ry) * 1.15); r.addColorStop(0, shade(c, 1.38)); r.addColorStop(0.55, c); r.addColorStop(1, shade(c, 0.48)); g.fillStyle = r; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fill(); }
function sLimb(g, x1, y1, x2, y2, w, c) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1; let nx = -dy / L, ny = dx / L;
  if (nx * -0.6 + ny * -0.8 < 0) { nx = -nx; ny = -ny; }
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, h = w / 2;
  g.strokeStyle = sGrad(g, mx + nx * h, my + ny * h, mx - nx * h, my - ny * h, [[0, shade(c, 1.3)], [0.4, c], [1, shade(c, 0.5)]]);
  g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
}
function sLine(g, c, w, x1, y1, x2, y2) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
function sLegs(g, pants, boot, spread) {
  const s = spread || 0;
  sLimb(g, -2.2, -17, -3 - s, -4, 3.5, shade(pants, 0.8)); sLimb(g, -3 - s, -4.5, -2.8 - s, -1, 3.7, shade(boot, 0.85)); sBall(g, -1.8 - s, -0.9, 2.4, 1.1, shade(boot, 0.85));
  sLimb(g, 2.2, -17, 3 + s, -4, 3.6, pants); sLimb(g, 3 + s, -4.5, 3.2 + s, -1, 3.8, boot); sBall(g, 4.4 + s, -0.8, 2.5, 1.15, boot);
}
function sArm(g, sx, sy, ex, ey, hx, hy, sleeve, back) {
  const c = back ? shade(sleeve, 0.78) : sleeve;
  sLimb(g, sx, sy, ex, ey, 3.2, c); sLimb(g, ex, ey, hx, hy, 2.8, c); sBall(g, hx, hy, 1.5, 1.5, back ? shade(SKIN, 0.8) : SKIN);
}
function sTorso(g, fill, top, bot, wt, wb) { sPath(g, sH(g, -wt, wt, fill), [-wt, top, wt, top, wt - 0.6, top + 6, wb, bot, -wb, bot, -wt + 0.6, top + 6]); }
function sBelt(g, y) { g.fillStyle = sGrad(g, 0, y, 0, y + 2, [[0, '#7b5434'], [1, '#3f2a19']]); g.fillRect(-4.6, y, 9.2, 2); g.fillStyle = GOLD; g.fillRect(0.6, y + 0.2, 1.8, 1.6); }
function sHead(g, hair, beard) {
  sLimb(g, 0.2, -30.5, 0.4, -33, 2.6, shade(SKIN, 0.85));
  sBall(g, 0.5, -36.2, 3.3, 3.9, SKIN);
  g.fillStyle = 'rgba(120,60,40,.25)'; g.beginPath(); g.ellipse(-0.6, -34.6, 2.2, 2.2, 0, 0, 6.283); g.fill();
  sBall(g, -1.6, -36, 0.9, 1.3, shade(SKIN, 0.9));
  g.fillStyle = '#1d1410'; g.beginPath(); g.ellipse(2.1, -36.6, 0.5, 0.65, 0, 0, 6.283); g.fill();
  g.fillStyle = '#fff'; g.fillRect(2.15, -36.95, 0.25, 0.25);
  sLine(g, shade(hair || '#4a3020', 0.8), 0.6, 1.2, -37.8, 2.9, -37.6);
  sPath(g, shade(SKIN, 0.82), [3.4, -36.4, 4.4, -34.7, 3.4, -34.5]);
  sLine(g, '#9a5a48', 0.45, 2.2, -33.6, 3.3, -33.7);
  if (hair) { g.fillStyle = sGrad(g, -3, -40, 3, -35, [[0, shade(hair, 1.3)], [1, shade(hair, 0.6)]]); g.beginPath(); g.ellipse(0, -37.8, 3.6, 2.6, -0.15, Math.PI * 0.95, Math.PI * 2.05); g.fill(); g.beginPath(); g.ellipse(-1.8, -36.3, 1.8, 2.6, 0, 0, 6.283); g.fill(); }
  if (beard) { sPath(g, sGrad(g, 0, -35, 0, -30, [[0, shade(beard, 1.2)], [1, shade(beard, 0.65)]]), [-1.6, -35, 1, -33.9, 3.6, -34.6, 3.2, -32, 1, -30.4, -1.4, -32]); }
}
function sHelm(g, plume) {
  g.fillStyle = sMetal(g, -3.5, -41, 4, -35); g.beginPath(); g.ellipse(0.4, -37.2, 3.9, 3.6, 0, Math.PI * 0.98, Math.PI * 2.02); g.fill();
  g.fillRect(-3.4, -37.6, 7.7, 1.3); sLine(g, '#5b626c', 1, 3.6, -37, 3.6, -34.4);
  g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-0.8, -39.6, 1.3, 0.6, -0.4, 0, 6.283); g.fill();
  if (plume) { g.fillStyle = sGrad(g, -3, -46, 2, -40, [[0, shade(plume, 1.3)], [1, shade(plume, 0.6)]]); g.beginPath(); g.moveTo(0, -40.4); g.quadraticCurveTo(-1, -46, -6, -44.5); g.quadraticCurveTo(-3, -42, -2, -39.6); g.closePath(); g.fill(); }
}
function sCape(g, c, top, bot, wb) { sPath(g, sGrad(g, -6, top, 4, bot, [[0, shade(c, 1.15)], [0.5, shade(c, 0.8)], [1, shade(c, 0.45)]]), [-5, top, 4, top, wb * 0.4, bot, -wb, bot + 1, -wb - 0.6, bot - 3]); }
function sSword(g, hx, hy, tx, ty) {
  const dx = tx - hx, dy = ty - hy, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
  sPath(g, sMetal(g, hx + nx * 1.2, hy + ny * 1.2, hx - nx * 1.2, hy - ny * 1.2), [hx + nx * 0.9, hy + ny * 0.9, tx + nx * 0.2, ty + ny * 0.2, tx + dx / L * 1.6, ty + dy / L * 1.6, tx - nx * 0.2, ty - ny * 0.2, hx - nx * 0.9, hy - ny * 0.9]);
  sLine(g, 'rgba(255,255,255,.75)', 0.35, hx + nx * 0.2, hy + ny * 0.2, tx, ty);
  sLine(g, GOLD, 1.3, hx + nx * 2.4, hy + ny * 2.4, hx - nx * 2.4, hy - ny * 2.4);
  sLine(g, '#4a2f1c', 1.4, hx, hy, hx - dx / L * 2.6, hy - dy / L * 2.6); sBall(g, hx - dx / L * 3.1, hy - dy / L * 3.1, 0.9, 0.9, GOLD);
}
function sMail(g, top, bot, w) { g.strokeStyle = 'rgba(30,35,45,.35)'; g.lineWidth = 0.35; for (let y = top + 1; y < bot; y += 1.2) for (let x = -w + ((y * 10 | 0) % 2 ? 0.6 : 0); x < w; x += 1.2) { g.beginPath(); g.arc(x, y, 0.55, 0, Math.PI); g.stroke(); } }
function sShield(g, col, x, y) {
  const p = [x - 3.8, y - 7.5, x + 3.8, y - 7.5, x + 3.9, y - 1, x, y + 6.5, x - 3.9, y - 1];
  sPath(g, sMetal(g, x - 4, y - 8, x + 4, y + 6), [p[0] - 0.7, p[1] - 0.7, p[2] + 0.7, p[3] - 0.7, p[4] + 0.8, p[5], p[6], p[7] + 1, p[8] - 0.8, p[9]]);
  sPath(g, sGrad(g, x - 4, y - 7, x + 4, y + 5, [[0, shade(col, 1.35)], [0.5, col], [1, shade(col, 0.5)]]), p);
  sPath(g, 'rgba(255,255,255,.85)', [x - 0.7, y - 6.5, x + 0.7, y - 6.5, x + 0.7, y + 4, x - 0.7, y + 4]);
  sPath(g, 'rgba(255,255,255,.85)', [x - 3, y - 2.6, x + 3, y - 2.6, x + 3, y - 1.4, x - 3, y - 1.4]);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(x, p[1]); g.lineTo(x - 1, y + 3); g.lineTo(p[8], p[9]); g.closePath(); g.fill();
}
function paintUnit(g, t, col) {
  const dk = shade(col, 0.6);
  if (t === 'catapult') {
    sBall(g, -8, -4.5, 4.6, 4.6, '#3b2b1d'); sBall(g, 11, -4.5, 4.6, 4.6, '#3b2b1d');
    g.fillStyle = sGrad(g, 0, -12, 0, -6, [[0, '#c08a55'], [1, '#6e4a2a']]); g.fillRect(-15, -11, 30, 4.5);
    sLine(g, '#3a2a1a', 0.4, -15, -9, 15, -9);
    sLimb(g, -8, -9, -1, -22, 3, '#9a6a3c'); sLimb(g, 6, -9, -1, -22, 3, '#8a5e34');
    sLimb(g, -11, -12, 14, -36, 3.4, '#a87542');
    g.fillStyle = sGrad(g, 11, -40, 17, -34, [[0, '#8a5e34'], [1, '#4a321c']]); g.beginPath(); g.ellipse(14.5, -37, 4, 2.4, -0.7, 0, 6.283); g.fill();
    sBall(g, 14.6, -38.8, 3, 3, '#8d8a84'); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(13, -38, 1, 1); g.fillRect(15.5, -40, 0.8, 0.8);
    sLine(g, '#d8c79c', 0.8, -1, -22, -6, -11); sLine(g, '#d8c79c', 0.8, -1, -22, -4, -11);
    sBall(g, -1, -22, 1.6, 1.6, '#5a5f66');
    for (const wx of [-8, 11]) { sBall(g, wx, -4.5, 5.2, 5.2, '#6a4628'); sBall(g, wx, -4.5, 3.8, 3.8, '#3b2b1d'); g.strokeStyle = '#8a5e34'; g.lineWidth = 0.9; for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(wx, -4.5); g.lineTo(wx + Math.cos(a) * 3.8, -4.5 + Math.sin(a) * 3.8); g.stroke(); } sBall(g, wx, -4.5, 1.3, 1.3, '#9aa2ad'); g.strokeStyle = '#5b626c'; g.lineWidth = 0.8; g.beginPath(); g.arc(wx, -4.5, 5, 0, 6.283); g.stroke(); }
    sLine(g, '#5b4026', 1.2, -13, -11, -13, -32); sPath(g, sGrad(g, -13, -32, -4, -25, [[0, shade(col, 1.3)], [1, dk]]), [-13, -32, -4, -30.5, -6, -28, -4, -25.5, -13, -26]);
    return;
  }
  if (t === 'knight') {
    const HC = '#7d4f2c', HD = '#4f3019';
    sLimb(g, -8, -11, -9.5, -1.5, 2.4, shade(HC, 0.7)); sLimb(g, 8, -11, 9.5, -1.5, 2.4, shade(HC, 0.7));
    g.fillStyle = HD; for (const hx of [-9.5, 9.5]) g.fillRect(hx - 1.3, -2, 2.6, 1.8);
    g.strokeStyle = HD; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-12, -16); g.quadraticCurveTo(-17, -12, -15, -4); g.stroke();
    sBall(g, 0, -15, 12.5, 6, HC);
    sLimb(g, 8.5, -17, 14.5, -27, 6.4, HC);
    g.save(); g.translate(16.2, -28); g.rotate(0.6); sBall(g, 1.8, 0, 5.4, 2.9, HC); sBall(g, 5.6, 0.4, 2.2, 2.2, shade(HC, 0.7)); g.restore();
    sPath(g, shade(HC, 0.8), [14, -31.5, 14.8, -35, 16.2, -31.2]); g.fillStyle = '#111'; g.beginPath(); g.ellipse(17.3, -29.2, 0.7, 0.7, 0, 0, 6.283); g.fill();
    g.strokeStyle = HD; g.lineWidth = 1.6; g.beginPath(); g.moveTo(8, -21); g.quadraticCurveTo(11, -27, 14.5, -31); g.stroke();
    sLimb(g, -6, -11, -6.5, -1.5, 2.6, HC); sLimb(g, 6, -11, 6.5, -1.5, 2.6, HC);
    g.fillStyle = HD; for (const hx of [-6.5, 6.5]) g.fillRect(hx - 1.4, -2, 2.8, 1.9);
    sPath(g, sGrad(g, 0, -21, 0, -8, [[0, shade(col, 1.25)], [0.6, col], [1, dk]]), [-12.5, -16, -9, -20.5, 9, -20.5, 12, -16, 11, -9, 7, -10.5, 3.5, -8.5, 0, -10.5, -3.5, -8.5, -7, -10.5, -11, -9]);
    sLine(g, GOLD, 0.8, -12, -10, 11.5, -10); sPath(g, 'rgba(255,255,255,.8)', [-1, -18.5, 1, -18.5, 1, -12.5, -1, -12.5]); sPath(g, 'rgba(255,255,255,.8)', [-3, -16.5, 3, -16.5, 3, -14.8, -3, -14.8]);
    g.translate(0, -8.5);
    sLimb(g, 0, -17, 3, -14, 3.4, STEEL); sLimb(g, 3, -14, 3.4, -8, 3, STEEL); sBall(g, 4.2, -7.5, 1.9, 1.1, '#3b3f46');
    sShield(g, col, -6, -22);
    sPath(g, sMetal(g, -4.5, -30, 4.5, -18), [-5, -31, 5, -31, 4.4, -24, 3.8, -18, -3.8, -18, -4.4, -24]);
    sPath(g, sH(g, -4, 4, col), [-3.6, -26, 3.6, -26, 4, -17, -4, -17]); sBelt(g, -19.5);
    sBall(g, -4.8, -30, 2.4, 1.8, STEEL); sBall(g, 5, -30, 2.4, 1.8, STEEL);
    sLimb(g, 5, -29.5, 7.5, -24, 2.8, STEEL); sLimb(g, 7.5, -24, 9.5, -20, 2.6, STEEL); sBall(g, 9.8, -19.8, 1.4, 1.4, '#3b3f46');
    sLimb(g, 0.3, -30.5, 0.4, -33, 2.6, '#6c7480');
    g.fillStyle = sMetal(g, -3.5, -41, 4, -32); g.beginPath(); g.roundRect(-3.2, -40.5, 7, 8.6, [3, 3, 1, 1]); g.fill();
    g.fillStyle = '#14161b'; g.fillRect(0.8, -37.4, 3.4, 0.8); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-2.4, -39.6, 1.2, 5);
    g.fillStyle = sGrad(g, -6, -47, 2, -40, [[0, shade(col, 1.35)], [1, dk]]); g.beginPath(); g.moveTo(0, -40.4); g.quadraticCurveTo(-2, -47, -8, -45); g.quadraticCurveTo(-4, -42.5, -2.4, -40); g.closePath(); g.fill();
    sLimb(g, 7.2, -15, 22, -50, 1.7, '#9a6a3c'); sPath(g, sMetal(g, 21, -51, 23, -49), [21, -50, 23, -50, 23.6, -56, 22.3, -50.5]);
    sPath(g, sGrad(g, 20, -49, 27, -46, [[0, col], [1, dk]]), [21.2, -49.5, 28, -47.5, 21, -45.5]);
    return;
  }
  if (t === 'medic') {
    sLegs(g, '#d8d4cc', '#5a4330');
    sArm(g, -4.8, -29.5, -6.2, -24, -5.4, -18.5, '#e9e6df', true);
    sPath(g, sGrad(g, -6, 0, 6, 0, [[0, '#ffffff'], [0.45, '#ece8e0'], [1, '#a9a49a']]), [-5.2, -31, 5.2, -31, 5.4, -24, 7.2, -4, 3, -3.2, -3, -3.2, -7.2, -4, -5.4, -24]);
    sPath(g, sH(g, -7, 7, col), [-7.2, -4.2, 7.2, -4.2, 7.4, -2.6, -7.4, -2.6]);
    sPath(g, sH(g, -3, 3, col), [-3.2, -31, -1.2, -31, -0.6, -18, -2.4, -18]); sPath(g, sH(g, 1, 4, col), [1.6, -31, 3.6, -31, 2.8, -18, 1, -18]);
    sPath(g, '#d93636', [-0.9, -28.5, 0.9, -28.5, 0.9, -26.4, 3, -26.4, 3, -24.6, 0.9, -24.6, 0.9, -22.5, -0.9, -22.5, -0.9, -24.6, -3, -24.6, -3, -26.4, -0.9, -26.4]);
    g.fillStyle = sGrad(g, -6, -18, -2, -12, [[0, '#a9774a'], [1, '#5e3e22']]); g.beginPath(); g.roundRect(-7.5, -18, 5, 5, 1.2); g.fill(); sLine(g, '#5e3e22', 0.7, -6, -18, 4.5, -30);
    sLimb(g, 8.2, -43, 8.6, 0, 1.5, '#9a6a3c'); sBall(g, 8.2, -43.5, 1.7, 1.7, '#8fd0ff');
    sArm(g, 5, -29.5, 7, -25, 8.3, -22, '#f2efe8', false);
    sHead(g, '#6a4a2e'); return;
  }
  if (t === 'king') {
    sCape(g, '#6a2a86', -31, -2, 9);
    sLegs(g, '#3a2a4a', '#2a1c12');
    sArm(g, -4.8, -29.5, -6.5, -24, -6, -18.5, col, true);
    sTorso(g, col, -31, -16.5, 5.6, 4.6); sPath(g, 'rgba(0,0,0,.18)', [1.2, -31, 2.4, -31, 1.8, -16.5, 0.6, -16.5]);
    sPath(g, sGrad(g, 0, -30, 0, -16, [[0, '#fff3c4'], [1, GOLD]]), [-0.6, -30.5, 0.6, -30.5, 0.6, -16.5, -0.6, -16.5]);
    sPath(g, sGrad(g, -6, -18, 6, -13, [[0, shade(col, 1.1)], [1, dk]]), [-4.8, -17, 4.8, -17, 5.8, -11, -5.8, -11]);
    sBelt(g, -18.5);
    g.fillStyle = '#f7f4ec'; g.beginPath(); g.ellipse(0, -30.6, 6.6, 2.1, 0, 0, 6.283); g.fill(); g.fillStyle = '#16161a'; for (const ex of [-4.5, -1.5, 1.6, 4.4]) g.fillRect(ex, -31, 0.7, 1.1);
    sHead(g, '#8a8a8a', '#a7a29a');
    g.fillStyle = sGrad(g, 0, -44, 0, -38.5, [[0, '#fff1b0'], [0.4, GOLD], [1, '#8a6012']]); g.beginPath(); g.moveTo(-3.4, -38.6); g.lineTo(-3.7, -43); g.lineTo(-2, -41); g.lineTo(-0.4, -44.2); g.lineTo(1.2, -41); g.lineTo(2.8, -44); g.lineTo(4.2, -41); g.lineTo(4.4, -38.6); g.closePath(); g.fill();
    sBall(g, 0.4, -40, 0.8, 0.8, '#e5484d'); sBall(g, 2.8, -39.9, 0.6, 0.6, '#3b82f6'); sBall(g, -2, -39.9, 0.6, 0.6, '#36c26a');
    sArm(g, 5, -29.5, 7, -24, 9, -21, col, false);
    sLimb(g, 9.6, -15, 9.6, -32, 1.5, GOLD); sBall(g, 9.6, -33.6, 2, 2, GOLD); sBall(g, 9.6, -33.8, 0.9, 0.9, '#e5484d');
    return;
  }
  if (t === 'archer') {
    sCape(g, '#2f5a35', -31, -9, 7.5);
    g.save(); g.translate(-4.5, -26); g.rotate(-0.35); g.fillStyle = sGrad(g, -1.6, 0, 1.6, 0, [[0, '#9a6a3c'], [1, '#4a321c']]); g.fillRect(-1.6, -7, 3.2, 11); g.fillStyle = '#eee'; for (const fx of [-1, 0, 1]) sPath(g, fx ? '#e8e2d2' : col, [fx - 0.5, -7, fx + 0.5, -7, fx, -10]); g.restore();
    sLegs(g, '#4b5a37', BOOT);
    sArm(g, -4.8, -29.5, -2, -26, 2.4, -26, '#3e6b3f', true);
    sTorso(g, LEATHER, -31, -16.5, 5.4, 4.4);
    sPath(g, sH(g, -5, 5, col), [-5.2, -30.5, -3.4, -31, 5, -19.5, 3.4, -18.5]);
    sBelt(g, -18.5);
    sHead(g, '#7a4a28');
    sPath(g, sGrad(g, -4, -42, 4, -33, [[0, '#4a8a4f'], [1, '#1f3f24']]), [-4.2, -33, -4.6, -37.5, -2.5, -40.8, 1, -41.2, 3.6, -39.2, 4, -37.4, 1.6, -38.6, -1.6, -38.6, -2.6, -35.4, -2.8, -32]);
    sArm(g, 5, -29.5, 8.2, -26.5, 11.2, -25.4, '#4a7a4c', false);
    g.strokeStyle = sGrad(g, 9, -42, 15, -9, [[0, '#6e4a2a'], [0.5, '#b88a52'], [1, '#6e4a2a']]); g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(9.5, -42); g.quadraticCurveTo(17.5, -25.5, 9.5, -9); g.stroke();
    sLine(g, 'rgba(240,240,240,.9)', 0.35, 9.5, -42, 2.6, -26); sLine(g, 'rgba(240,240,240,.9)', 0.35, 2.6, -26, 9.5, -9);
    sLine(g, '#c9a46a', 0.6, 2.6, -26, 15, -25.6); sPath(g, sMetal(g, 15, -27, 17, -24), [15, -26.6, 17.4, -25.6, 15, -24.6]);
    return;
  }
  if (t === 'scout') {
    sCape(g, shade(col, 0.55), -31, -12, 6);
    sLegs(g, '#8a7350', '#4a3420', 0.8);
    sArm(g, -4.8, -29.5, -6.4, -24, -5.8, -19, '#3f8f4f', true);
    sTorso(g, '#3f8f4f', -31, -16.5, 5.2, 4.3);
    sPath(g, sH(g, -2, 2, col), [-1.6, -31, 1.6, -31, 1.4, -16.5, -1.4, -16.5]);
    sBelt(g, -18.5); g.fillStyle = sGrad(g, 3, -18, 7, -13, [[0, '#9a6a3c'], [1, '#4a321c']]); g.beginPath(); g.roundRect(3.6, -18, 3.4, 4.2, 1); g.fill();
    sHead(g, '#b06a32');
    sPath(g, sGrad(g, -4, -42, 5, -37, [[0, shade(col, 1.2)], [1, dk]]), [-4, -37.6, -3, -40.6, 1.5, -41.6, 4.2, -39.8, 6.8, -38.2, 3.8, -37.8]);
    g.strokeStyle = '#f4f1e8'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-3, -40); g.quadraticCurveTo(-7, -44, -9, -41); g.stroke();
    sArm(g, 5, -29.5, 7.2, -27, 6.4, -34, '#3f8f4f', false);
    sPath(g, sGrad(g, 6, -38, 9, -36, [[0, '#ffe39a'], [0.5, '#c9962e'], [1, '#6e4f12']]), [5.4, -35.4, 12, -38.4, 12.6, -37, 6, -34]);
    sBall(g, 12.4, -37.7, 0.9, 0.9, '#bfe4ff');
    return;
  }
  if (t === 'bandit') {
    sCape(g, '#2a2a30', -31, -6, 8);
    sLegs(g, '#3a3530', '#1e1713', 0.6);
    sArm(g, -4.8, -29.5, -7, -25, -8, -20, '#4a4440', true);
    sTorso(g, '#5a4a3a', -31, -16.5, 5.3, 4.4);
    sLine(g, '#2a2018', 1, -4.6, -30, 4.6, -18); sBelt(g, -18.5);
    sHead(g, '#2a2018');
    sPath(g, sGrad(g, -4, -42, 4, -32, [[0, '#3a3a42'], [1, '#121216']]), [-4.4, -32.4, -4.8, -37.8, -2.4, -41.2, 1.4, -41.6, 4, -39.4, 4.3, -37.6, 1.6, -38.6, -1.4, -38.6, -2.4, -35, -2.6, -32]);
    sPath(g, '#24242a', [-1.4, -35.4, 4.4, -35.6, 4.2, -32.6, 0.6, -31.8, -1.6, -33]);
    sArm(g, 5, -29.5, 8.2, -25, 10.4, -20.5, '#4a4440', false);
    g.strokeStyle = sMetal(g, 10, -28, 14, -20); g.lineWidth = 1.3; g.beginPath(); g.moveTo(10.4, -21); g.quadraticCurveTo(14.5, -24, 13.5, -30); g.stroke();
    sLine(g, '#4a2f1c', 1.3, 10.4, -21, 9.6, -18.8);
    return;
  }
  // soldier
  sLegs(g, '#4a3b2c', BOOT);
  sArm(g, -4.8, -29.5, -6.8, -25, -6.5, -21.5, '#7d8692', true);
  sTorso(g, '#8d96a3', -31, -16.5, 5.6, 4.6); sMail(g, -31, -16.5, 5);
  sPath(g, sH(g, -4.6, 4.6, col), [-4, -28.5, 4.2, -28.5, 4.8, -13, 0, -12, -4.8, -13]);
  sPath(g, 'rgba(255,255,255,.75)', [-0.6, -27, 0.8, -27, 0.8, -15, -0.6, -15]);
  sBelt(g, -19.5);
  sBall(g, -4.6, -29.8, 2.6, 2, STEEL); sBall(g, 4.8, -29.8, 2.6, 2, STEEL);
  sHead(g, null, '#6a4a2e'); sHelm(g, null);
  sShield(g, col, -6.4, -20);
  sArm(g, 5, -29.5, 7.6, -25, 9, -21, '#7d8692', false);
  sSword(g, 9.2, -22, 12.8, -41);
}
function unitSprite(t, col) {
  const key = t + col; let c = SPR.get(key); if (c) return c;
  const w = SPR_W * SPR_S, h = SPR_H * SPR_S; let a = null;
  if (S3) { try { a = S3.unit(t, col, [-SPR_X, SPR_W - SPR_X, -SPR_Y, SPR_H - SPR_Y], SPR_S); } catch (e) { S3 = null; a = null; } }
  const lit = !!a;
  if (!a) { a = document.createElement('canvas'); a.width = w; a.height = h; const g = a.getContext('2d'); g.setTransform(SPR_S, 0, 0, SPR_S, SPR_X * SPR_S, SPR_Y * SPR_S); paintUnit(g, t, col); }
  const s = document.createElement('canvas'); s.width = w; s.height = h; const sg = s.getContext('2d');
  sg.drawImage(a, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#121622'; sg.fillRect(0, 0, w, h);
  c = document.createElement('canvas'); c.width = w; c.height = h; const cg = c.getContext('2d');
  const ow = lit ? 2 : 3; for (let k = 0; k < 8; k++) cg.drawImage(s, Math.round(Math.cos(k * 0.785) * ow), Math.round(Math.sin(k * 0.785) * ow));
  cg.drawImage(a, 0, 0);
  if (lit) { SPR.set(key, c); return c; }
  cg.globalCompositeOperation = 'source-atop'; const rim = cg.createLinearGradient(0, 0, w, h * 0.6); rim.addColorStop(0, 'rgba(255,240,210,.16)'); rim.addColorStop(0.5, 'rgba(255,240,210,0)'); rim.addColorStop(1, 'rgba(20,30,60,.18)'); cg.fillStyle = rim; cg.fillRect(0, 0, w, h);
  SPR.set(key, c); return c;
}
function drawUnit(u, x, y, selected) {
  const t = u.t, col = u.o < 0 ? '#4a4f5c' : S.kingdoms[u.o].color;
  if (selected) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y, 17, 8.5, 0, 0, 6.283); ctx.stroke(); }
  shadow(x, y, t === 'knight' || t === 'catapult' ? 15 : 10);
  ctx.drawImage(unitSprite(t, col), x - SPR_X, y - SPR_Y, SPR_W, SPR_H);
}
function bar(x, y, f) { ctx.fillStyle = '#0e1424'; ctx.fillRect(x - 13, y, 26, 4.5); ctx.fillStyle = f > 0.5 ? '#5fe07a' : f > 0.25 ? '#f5c542' : '#ff5a5a'; ctx.fillRect(x - 12, y + 1, 24 * f, 2.5); }
function diamond(x, y) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + HW, y + HH); ctx.lineTo(x, y + 2 * HH); ctx.lineTo(x - HW, y + HH); ctx.closePath(); }
function draw() {
  pending = false; if (!S || !document.body.classList.contains('play')) return;
  spBudget = 6; spPending = false;
  const r = window.devicePixelRatio || 1, z = cam.z * r, now = performance.now(); let again = false; TM = now / 1000;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, '#101a33'); g.addColorStop(1, '#070b16'); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(z, 0, 0, z, -cam.x * z, -cam.y * z); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const vx0 = cam.x, vx1 = cam.x + cv.width / z, vy0 = cam.y, vy1 = cam.y + cv.height / z, seen = S.seen[0];
  const s0 = Math.max(0, Math.floor(vy0 / HH) - 3), s1 = Math.min(W + H - 2, Math.ceil(vy1 / HH) + 3);
  const selU = sel && sel.k === 'unit' ? sel.id : -1, movers = [], D = 9;
  for (let s = s0; s <= s1; s++) {
    const xa = Math.max(0, s - H + 1, Math.floor((s + vx0 / HW) / 2) - 2), xb = Math.min(W - 1, s, Math.ceil((s + vx1 / HW) / 2) + 2);
    for (let x = xa; x <= xb; x++) {
      const y = s - x, i = idx(x, y); if (!seen[i]) continue;
      const tr = S.terr[i], lit = vis[i], f = lit ? 1 : 0.5, px = (x - y) * HW, py = (x + y) * HH, ty = py - ELEV[tr], cy = ty + HH;
      const tsp = tileSprite(tr, x, y, !!(bGrid[i] || vGrid[i] || rGrid[i]), lit);
      if (tsp) ctx.drawImage(tsp, px + TBOX[0], ty + HH + TBOX[2], TBOX[1] - TBOX[0], TBOX[3] - TBOX[2]); else {
      poly(shade(SIDE[tr], 0.9 * f), [px - HW, ty + HH, px, ty + 2 * HH, px, py + 2 * HH + D, px - HW, py + HH + D]);
      poly(shade(SIDE[tr], 0.68 * f), [px + HW, ty + HH, px, ty + 2 * HH, px, py + 2 * HH + D, px + HW, py + HH + D]);
      ctx.fillStyle = shade(TCOL[tr][(x * 7 + y * 13) % 3 ? 0 : 1], f); diamond(px, ty); ctx.fill(); }
      if (tr === 4 && lit) { const o1 = Math.sin(TM * 1.4 + x * 0.9 + y * 0.6) * 5, o2 = Math.sin(TM * 1.1 + x * 0.5 - y) * 5; ctx.globalAlpha = 0.6 + 0.3 * Math.sin(TM * 2 + x + y); line('rgba(255,255,255,.4)', 1.4, px - 14 + o1, cy - 3, px - 4 + o1, cy - 3); line('rgba(255,255,255,.35)', 1.4, px + 4 + o2, cy + 5, px + 14 + o2, cy + 5); ctx.globalAlpha = 1; }
      else if (tr === 0 && lit && !tsp) { const hh = ((x * 73856093) ^ (y * 19349663)) >>> 0; if (hh % 3 === 0) { line('rgba(60,120,40,.55)', 1.2, px - 10 + hh % 9, cy + 2, px - 11 + hh % 9, cy - 3); line('rgba(60,120,40,.55)', 1.2, px - 7 + hh % 9, cy + 2, px - 6 + hh % 9, cy - 4); } if (hh % 7 === 1) { ell(['#fff7d6', '#ffd84a', '#ff9ec4'][hh % 3], px + 8 - hh % 11, cy + 4 - hh % 5, 1.8, 1.4); ell('#fff', px + 12 - hh % 11, cy + 1 - hh % 5, 1.5, 1.2); } }
      if (!lit && !tsp) { ctx.fillStyle = 'rgba(20,30,70,.18)'; diamond(px, ty); ctx.fill(); }
      const o = terrOwn[i];
      if (o >= 0) {
        const col = S.kingdoms[o].color; ctx.globalAlpha = lit ? 0.2 : 0.12; ctx.fillStyle = col; diamond(px, ty); ctx.fill(); ctx.globalAlpha = lit ? 1 : 0.6;
        if (y === 0 || terrOwn[i - W] !== o) line(col, 2.6, px, ty, px + HW, ty + HH);
        if (x === W - 1 || terrOwn[i + 1] !== o) line(col, 2.6, px + HW, ty + HH, px, ty + 2 * HH);
        if (y === H - 1 || terrOwn[i + W] !== o) line(col, 2.6, px, ty + 2 * HH, px - HW, ty + HH);
        if (x === 0 || terrOwn[i - 1] !== o) line(col, 2.6, px - HW, ty + HH, px, ty);
        ctx.globalAlpha = 1;
      }
      if (selInfo && selInfo.reach && selInfo.reach.has(i) && !uGrid[i]) { ctx.fillStyle = 'rgba(90,170,255,.5)'; diamond(px, ty); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1; ctx.stroke(); }
      if (sel && sel.k === 'tile' && sel.x === x && sel.y === y) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; diamond(px, ty); ctx.stroke(); }
      if (!lit) ctx.globalAlpha = 0.55;
      const b = bGrid[i], v = vGrid[i], ru = rGrid[i], u = uGrid[i];
      if (tsp) { } else if (tr === 1) { tree(px - 13, cy - 2, 0.95); tree(px + 12, cy + 3, 1.1); if ((x + y * 3) % 2) tree(px + 2, cy - 8, 0.8); }
      else if (tr === 3) { poly('#a9aeb9', [px - 30, cy + 4, px - 6, cy - 44, px + 4, cy + 14]); poly('#7c818d', [px + 30, cy + 2, px - 6, cy - 44, px + 4, cy + 14]); poly('#f4f6fa', [px - 14, cy - 28, px - 6, cy - 44, px + 5, cy - 29, px - 2, cy - 24, px - 7, cy - 30]); }
      else if (tr === 2 && !b) { ell(shade('#c4c477', f), px - 8, cy - 2, 15, 7); ell(shade('#a3a358', f), px + 12, cy + 4, 11, 5); }
      if (S.ore[i] && !b) { poly('#7fe3f0', [px + 12, cy - 2, px + 16, cy - 14, px + 20, cy - 2]); poly('#4fb7c9', [px + 18, cy, px + 22, cy - 9, px + 25, cy]); poly('#b6f3fa', [px + 8, cy + 1, px + 11, cy - 7, px + 14, cy + 1]); }
      if (v) drawVillage(v, px, cy); if (ru) drawRuins(px, cy);
      if (b) { if (b.t === 'castle') { ctx.save(); ctx.translate(px, cy - 4); ctx.scale(1.4, 1.4); drawBld(b, 0, 0); ctx.restore(); } else drawBld(b, px, cy); if (sel && sel.k === 'bld' && sel.id === b.id) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; diamond(px, ty); ctx.stroke(); } if (b.hp < B[b.t].hp && b.t !== 'castle') bar(px, cy + 16, b.hp / B[b.t].hp); }
      ctx.globalAlpha = 1;
      if (u && (u.o === 0 || lit)) { const A = ANIM.get(u.id); if (A && A.path && now - A.t0 < A.dur) movers.push(u); else { if (A) A.path = null; unitAt(u, px, cy + (b ? 13 : 0), u.x, u.y, selU === u.id, b ? 0.8 : 1); } }
    }
  }
  for (const u of movers) {
    const A = ANIM.get(u.id), P = A.path, n = P.length - 1, f = clamp01((now - A.t0) / A.dur) * n, i = Math.min(n - 1, Math.floor(f)), fr = f - i;
    const ax = P[i] % W, ay = (P[i] / W) | 0, bx = P[i + 1] % W, by = (P[i + 1] / W) | 0, ux = ax + (bx - ax) * fr, uy = ay + (by - ay) * fr, p = proj(ux + 0.5, uy + 0.5);
    const el = ELEV[S.terr[P[i]]] + (ELEV[S.terr[P[i + 1]]] - ELEV[S.terr[P[i]]]) * fr, sdx = (bx - by) - (ax - ay); if (sdx) A.face = sdx < 0 ? -1 : 1;
    unitAt(u, p[0], p[1] - el - Math.sin(fr * Math.PI) * 7, u.x, u.y, selU === u.id); again = true;
  }
  // flying arrows, stones and tower bolts
  for (let q = SHOTS.length - 1; q >= 0; q--) {
    const sh = SHOTS[q], k = (now - sh.t0) / 380; if (k > 1) { SHOTS.splice(q, 1); continue; } again = true; if (k < 0) continue;
    if (!vis[idx(sh.tx, sh.ty)] && !vis[idx(sh.fx, sh.fy)]) continue;
    const a = proj(sh.fx + 0.5, sh.fy + 0.5), b = proj(sh.tx + 0.5, sh.ty + 0.5), H0 = sh.k === 'catapult' ? 80 : 34, z0 = sh.k === 'tower' ? 46 : 22;
    const pos = t => [a[0] + (b[0] - a[0]) * t, a[1] - ELEV[S.terr[idx(sh.fx, sh.fy)]] + (b[1] - a[1]) * t - z0 * (1 - t) - 16 * t - Math.sin(t * Math.PI) * H0];
    const c0 = pos(k), c1 = pos(Math.min(1, k + 0.06));
    ell('rgba(0,0,0,.18)', a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 4, 2);
    if (sh.k === 'catapult') { ell('#3b3632', c0[0], c0[1], 6, 6); ell('#6a645c', c0[0] - 1.5, c0[1] - 1.5, 2.5, 2.5); }
    else { const ang = Math.atan2(c1[1] - c0[1], c1[0] - c0[0]); line(sh.k === 'tower' ? '#ffe08a' : '#6b4a2a', 2, c0[0] - Math.cos(ang) * 9, c0[1] - Math.sin(ang) * 9, c0[0] + Math.cos(ang) * 5, c0[1] + Math.sin(ang) * 5); poly('#d9dde6', [c0[0] + Math.cos(ang) * 8, c0[1] + Math.sin(ang) * 8, c0[0] + Math.cos(ang + 2.6) * 4 + Math.cos(ang) * 5, c0[1] + Math.sin(ang + 2.6) * 4 + Math.sin(ang) * 5, c0[0] + Math.cos(ang - 2.6) * 4 + Math.cos(ang) * 5, c0[1] + Math.sin(ang - 2.6) * 4 + Math.sin(ang) * 5]); }
  }
  // impact bursts
  for (let q = IMPACTS.length - 1; q >= 0; q--) {
    const m = IMPACTS[q], k = (now - m.t0) / 420; if (k > 1) { IMPACTS.splice(q, 1); continue; } again = true; if (k < 0 || !vis[idx(m.x, m.y)]) continue;
    const p = proj(m.x + 0.5, m.y + 0.5), cy = p[1] - ELEV[S.terr[idx(m.x, m.y)]] - 14, R0 = m.big ? 30 : 20;
    ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff4c8'; ctx.lineWidth = 3 * (1 - k); ctx.beginPath(); ctx.ellipse(p[0], cy + 12, R0 * (0.4 + k), R0 * 0.5 * (0.4 + k), 0, 0, 6.283); ctx.stroke();
    for (let r = 0; r < 7; r++) { const an = r * 0.9 + m.x, d0 = 6 + k * R0, d1 = d0 + 7 * (1 - k); line(r % 2 ? '#ffd36b' : '#ffffff', 2.2 * (1 - k), p[0] + Math.cos(an) * d0, cy + Math.sin(an) * d0 * 0.7, p[0] + Math.cos(an) * d1, cy + Math.sin(an) * d1 * 0.7); }
    if (m.big) ell('rgba(140,120,100,' + (0.4 * (1 - k)).toFixed(2) + ')', p[0], cy + 6 - k * 10, 12 + k * 16, 7 + k * 8);
    ctx.globalAlpha = 1;
  }
  // fallen units topple and fade
  for (let q = DEATHS.length - 1; q >= 0; q--) {
    const dd = DEATHS[q], k = (now - dd.t0) / 750; if (k > 1) { DEATHS.splice(q, 1); continue; } again = true; if (k < 0 || !vis[idx(dd.x, dd.y)]) continue;
    const p = proj(dd.x + 0.5, dd.y + 0.5), cy = p[1] - ELEV[S.terr[idx(dd.x, dd.y)]];
    ctx.save(); ctx.globalAlpha = 1 - k * k; ctx.translate(p[0], cy); ctx.rotate(dd.face * Math.min(1, k * 2.2) * 1.35); ctx.scale(1.18 * dd.face, 1.18); drawUnit({ t: dd.t, o: dd.o, id: dd.id }, 0, 0, false); ctx.restore(); ctx.globalAlpha = 1;
    if (k < 0.5) { ctx.globalAlpha = 0.5 * (1 - k * 2); ell('#fff', p[0], cy - 14 - k * 20, 10 + k * 14, 8 + k * 10); ctx.globalAlpha = 1; }
  }
  // drifting cloud shadows
  { const spanX = (W + H) * HW, x0 = -H * HW, spanY = (W + H) * HH;
    for (let q = 0; q < 7; q++) { const cxp = x0 + ((q * 977 + TM * 16) % (spanX + 600)) - 300, cyp = ((q * 613) % spanY); if (cxp < vx0 - 300 || cxp > vx1 + 300 || cyp < vy0 - 200 || cyp > vy1 + 200) continue;
      ctx.fillStyle = 'rgba(10,20,40,.07)'; ctx.beginPath(); ctx.ellipse(cxp, cyp, 190, 80, 0, 0, 6.283); ctx.fill(); ctx.beginPath(); ctx.ellipse(cxp + 120, cyp + 20, 130, 60, 0, 0, 6.283); ctx.fill(); } }
  if (selInfo) for (const i of selInfo.targets.keys()) { const p = proj(i % W + 0.5, ((i / W) | 0) + 0.5), cy = p[1] - ELEV[S.terr[i]]; ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.ellipse(p[0], cy, 26, 13, 0, 0, 6.283); ctx.stroke(); line('#ff4d4d', 3, p[0] - 5, cy - 46, p[0], cy - 38); line('#ff4d4d', 3, p[0] + 5, cy - 46, p[0], cy - 38); }
  fx = fx.filter(q => now - q.t0 < 900);
  for (const q of fx) { const k = (now - q.t0) / 900, p = proj(q.x + 0.5, q.y + 0.5); ctx.globalAlpha = 1 - k; ctx.font = 'bold 17px sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = '#0e1424'; ctx.strokeText(q.txt, p[0], p[1] - 36 - k * 26); ctx.fillStyle = q.col; ctx.fillText(q.txt, p[0], p[1] - 36 - k * 26); ctx.globalAlpha = 1; again = true; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  { const g2 = ctx.createLinearGradient(0, 0, cv.width * 0.8, cv.height); g2.addColorStop(0, 'rgba(255,236,190,.10)'); g2.addColorStop(1, 'rgba(255,236,190,0)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, cv.width, cv.height); }
  drawMini();
  if (again || spPending) req();
}
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
let ambLast = 0;
function ambTick(t) { requestAnimationFrame(ambTick); if (!S || document.hidden || !document.body.classList.contains('play')) return; if (t - ambLast < 33) return; ambLast = t; req(); }
requestAnimationFrame(ambTick);
function unitAt(u, x, y, tx, ty, selected, k) {
  const A = ANIM.get(u.id) || { face: 1 }, now = performance.now();
  let ox = 0, oy = 0, breathe = 0;
  if (!A.path || now - A.t0 >= A.dur) breathe = Math.sin(TM * 2.2 + u.id * 1.7) * 0.025;
  if (A.atk && now - A.atk.t0 < 320 && U[u.t].rng <= 1) { const kk = (now - A.atk.t0) / 320, a = proj(u.x + 0.5, u.y + 0.5), b = proj(A.atk.tx + 0.5, A.atk.ty + 0.5), dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, l = Math.sin(kk * Math.PI) * 14; ox = dx / d * l; oy = dy / d * l; }
  else if (A.atk && now - A.atk.t0 < 220) { const kk = (now - A.atk.t0) / 220; oy = -Math.sin(kk * Math.PI) * 3; }
  const hit = A.hit && now >= A.hit && now - A.hit < 260;
  if (hit) ox += Math.sin((now - A.hit) * 0.12) * 3;
  if ((A.atk && now - A.atk.t0 < 320) || hit || (A.hit && A.hit > now)) req();
  ctx.globalAlpha = u.o === 0 && u.acted ? 0.62 : 1;
  ctx.save(); ctx.translate(x + ox, y + oy); const sc = (u.t === 'king' ? 1.32 : 1.2) * (k || 1); ctx.scale(sc * (A.face || 1) * (1 - breathe * 0.5), sc * (1 + breathe)); drawUnit(u, 0, 0, selected);
  if (hit) { ctx.globalAlpha = 0.55 * (1 - (now - A.hit) / 260); ell('#ff4040', 0, -16, 11, 16); }
  ctx.restore();
  ctx.globalAlpha = 1;
  if (u.hp < U[u.t].hp) bar(x, y - (u.t === 'knight' ? 66 : u.t === 'king' ? 60 : 54) * (k || 1), u.hp / U[u.t].hp);
  if (u.o === 0 && !u.moved && !u.acted && u.t !== 'king') { const pu = 3.2 + Math.sin(TM * 4) * 0.6; ell('#0e1424', x + 15, y - 44, 4.8, 4.8); ell('#7dff9a', x + 15, y - 44, pu, pu); }
}
function drawMini() {
  const p = Math.max(2, Math.floor(120 / W)), n = W * p;
  if (mini.width !== n) { mini.width = mini.height = n; mini.style.width = mini.style.height = n + 'px'; }
  mctx.fillStyle = '#0b0f1a'; mctx.fillRect(0, 0, n, n);
  const mc = ['#6dab50', '#4a8a40', '#a2a158', '#848994', '#3a78c8'], seen = S.seen[0];
  for (let i = 0; i < W * H; i++) { if (!seen[i]) continue; const o = terrOwn[i]; mctx.fillStyle = o >= 0 ? S.kingdoms[o].color : mc[S.terr[i]]; mctx.fillRect((i % W) * p, ((i / W) | 0) * p, p, p); }
  for (const u of S.units) if (u.o === 0 || vis[idx(u.x, u.y)]) { mctx.fillStyle = u.o === 0 ? '#fff' : '#000'; mctx.fillRect(u.x * p, u.y * p, p, p); }
  const c = pick(cam.x + cv.clientWidth / 2 / cam.z, cam.y + cv.clientHeight / 2 / cam.z);
  mctx.strokeStyle = '#fff'; mctx.lineWidth = 1.5; mctx.strokeRect((c[0] - 4) * p, (c[1] - 4) * p, 9 * p, 9 * p);
}

// ---------- input ----------
const pts = new Map(); let drag = null, pinch = 0;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, moved: false, t: performance.now() }; else { drag = null; const a = [...pts.values()]; pinch = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); } });
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (pts.size === 1 && drag) { if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) drag.moved = true; if (drag.moved) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(); req(); } }
  else if (pts.size === 2) { const a = [...pts.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); if (pinch) zoomBy(d / pinch, (a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2); pinch = d; }
});
const up = e => { const had = pts.delete(e.pointerId); if (had && drag && !drag.moved && pts.size === 0 && e.type === 'pointerup') { const t = pick(cam.x + e.clientX / cam.z, cam.y + e.clientY / cam.z); tap(t[0], t[1]); } if (pts.size === 0) drag = null; pinch = 0; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { zoomBy(e.deltaY < 0 ? 1.1 : 0.9, e.clientX, e.clientY); }, { passive: true });
const miniGo = e => { const r = mini.getBoundingClientRect(); centre(Math.floor((e.clientX - r.left) / r.width * W), Math.floor((e.clientY - r.top) / r.height * H)); };
mini.addEventListener('pointerdown', e => { mini.setPointerCapture(e.pointerId); miniGo(e); });
mini.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') miniGo(e); });
$('zIn').onclick = () => zoomBy(1.25); $('zOut').onclick = () => zoomBy(0.8);
$('panel').addEventListener('click', e => {
  const b = e.target.closest('button[data-act]'); if (!b || S.over) return; const [a, arg] = b.dataset.act.split(':');
  if (a === 'build') { if (build(0, arg, sel.x, sel.y)) { save(); hud(); const nb = bGrid[idx(sel.x, sel.y)]; select({ k: 'bld', id: nb.id }); } }
  else if (a === 'train') { const bl = S.blds.find(q => q.id === sel.id), u = train(0, arg, bl); if (u) { save(); hud(); panel(); req(); } else toast('No room next to the building'); }
  else if (a === 'skip') { const u = S.units.find(q => q.id === sel.id); u.moved = u.acted = true; save(); hud(); nextUnit(); }
  else if (a === 'bld') { const u = S.units.find(q => q.id === sel.id), bl = bGrid[idx(u.x, u.y)]; select({ k: 'bld', id: bl.id }); }
  else if (a === 'evx') { events = []; panel(); }
  else if (a === 'ev') { const v = events[+arg]; centre(v.x, v.y); }
});
function nextUnit() { const l = idle(); if (!l.length) return select(null); let n = 0; if (sel && sel.k === 'unit') { const c = l.findIndex(u => u.id > sel.id); n = c < 0 ? 0 : c; } const u = l[n]; centre(u.x, u.y); select({ k: 'unit', id: u.id }); }
$('nextBtn').onclick = nextUnit;
$('endBtn').onclick = () => endTurn(false);
function show(id) { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id); document.body.classList.toggle('play', !id); if (!id) { resize(); hud(); panel(); req(); } }
function openMenu() { $('over').style.display = 'none'; const m = (() => { try { return JSON.parse(localStorage.getItem(META)); } catch (e) { return null; } })(); const b = $('contBtn'); b.style.display = m && !m.over ? '' : 'none'; if (m) b.textContent = 'Continue campaign  ·  Turn ' + m.turn; show('menu'); }
$('menuBtn').onclick = () => { save(); openMenu(); };
$('ovMenu').onclick = openMenu; $('ovView').onclick = () => { $('over').style.display = 'none'; };
$('helpBtn').onclick = () => show('help'); $('helpBack').onclick = () => show('menu');
let pickSize = 'm', pickDiff = 1, pickRiv = 2;
for (const [row, set] of [['szRow', v => { pickSize = v; }], ['dfRow', v => { pickDiff = +v; }], ['rvRow', v => { pickRiv = +v; }]])
  $(row).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const q of $(row).children) q.classList.toggle('on', q === b); set(b.dataset.v); });
function begin() { show(null); cam.z = Math.min(1.1, Math.max(0.65, cv.clientWidth / 950)); const c = castleOf(0) || { x: W >> 1, y: H >> 1 }; centre(c.x, c.y); if (S.over) showOver(); }
$('newBtn').onclick = () => { const m = localStorage.getItem(META); if (m && !JSON.parse(m).over && !confirm('Start a new campaign? The current one will be replaced.')) return; newGame(pickSize, pickDiff, 0, pickRiv); save(); begin(); toast('Tap a unit to move it. Tap inside your border to build.'); };
$('contBtn').onclick = () => { if (load()) begin(); };
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden && S && document.body.classList.contains('play')) save(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('../sw.js', { scope: '../' }).then(() => navigator.serviceWorker.ready).then(() => { $('offl').textContent = 'Ready to play offline'; }).catch(() => {});
}
// characters drawn from lit 3D models when the device can do 3D; painted ones until then
try { const tc = document.createElement('canvas'); if (tc.getContext('webgl2') || tc.getContext('webgl'))
  import('./sprites3d.js').then(m => { S3 = m.create(2 * HW); SPR.clear(); req(); }).catch(() => {}); } catch (e) {}
openMenu();
window.__pk = { get S() { return S; }, unitSprite, newGame, endTurn, load, save, tap, U, B, income, castleOf };
})();
