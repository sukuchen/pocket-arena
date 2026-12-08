'use strict';
(() => {
const SAVE = 'pocketKingdomSave1', META = 'pocketKingdomMeta1';
const TS = 56;
const MOVE = [1, 2, 2, 99, 99]; // grass, forest, hill, mountain, water
const TNAME = ['Grassland', 'Forest', 'Hills', 'Mountain', 'Water'];
const COLORS = ['#3b82f6', '#e5484d', '#f5a524', '#a855f7'];
const KNAMES = ['Your kingdom', 'Redmoor', 'Ambervale', 'Violet March'];
const SIZES = { s: { n: 26, k: 2 }, m: { n: 36, k: 3 }, l: { n: 48, k: 4 } };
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
function calcVis() {
  vis = new Uint8Array(W * H);
  const see = (sx, sy, r) => {
    for (let y = sy - r; y <= sy + r; y++) for (let x = sx - r; x <= sx + r; x++)
      if (inb(x, y) && Math.hypot(x - sx, y - sy) <= r + 0.5) { vis[idx(x, y)] = 1; S.explored[idx(x, y)] = 1; }
  };
  for (const u of S.units) if (u.o === 0) see(u.x, u.y, U[u.t].sight + (S.terr[idx(u.x, u.y)] === 2 ? 1 : 0));
  for (const b of S.blds) if (b.o === 0) see(b.x, b.y, B[b.t].sight || 2);
  for (const v of S.villages) if (v.o === 0) see(v.x, v.y, 2);
  for (let i = 0; i < W * H; i++) if (terrOwn[i] === 0) { vis[i] = 1; S.explored[i] = 1; }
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
function newGame(size, diff, seed) {
  const cfg = SIZES[size]; W = H = cfg.n;
  S = { v: 1, w: W, h: H, size, diff, rs: (seed || (Date.now() & 0x7fffffff)) | 0, turn: 1, nid: 1, terr: [], ore: [], explored: new Array(W * H).fill(0),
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
  refresh(); events = []; sel = null; selInfo = null;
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
  if (d && d.o !== a.o) {
    const dead = hurtUnit(d, calcDmg(a, d, true), a.o);
    if (!dead && U[a.t].rng === 1 && U[d.t].atk > 0 && S.units.includes(a)) hurtUnit(a, Math.max(1, Math.round(calcDmg(d, a, true) * 0.6)), d.o);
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
  u._fx = u.x; u._fy = u.y; u._t0 = performance.now();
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
    else if (roll < 0.8) { for (let yy = y - 8; yy <= y + 8; yy++) for (let xx = x - 8; xx <= x + 8; xx++) if (inb(xx, yy) && Math.hypot(xx - x, yy - y) <= 8) S.explored[idx(xx, yy)] = 1; toast('An old map shows the land around you'); }
    else { const p = freeNear(x, y, 0, 2); if (p) { addUnit(0, 'soldier', p[0], p[1]).moved = true; toast('A wandering soldier joins you'); } else { K.gold += 40; toast('The ruins held 40 gold'); } }
  }
  if (u.o === 0) calcVis();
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
    if (best) hurtUnit(best, 4, k);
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
    const foes = [];
    for (const e of S.units) if (e.o !== k && cheb(e, u) <= d.mv + d.rng + 1 && !(e.o === -1 && k !== -1 && cheb(e, u) > 3)) foes.push(e);
    if (k !== -1) for (const b of S.blds) if (b.o !== k && b.t !== 'castle' && cheb(b, u) <= d.mv + d.rng + 1 && !(uGrid[idx(b.x, b.y)])) foes.push(b);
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
    if (!cnt('scout') && S.turn < 40 && (S.ruins.length || S.villages.some(v => v.o !== k))) t = 'scout';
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
  fieldCache = new Map();
  if (S.turn % 2) { aiBuild(k); aiTrain(k); } else { aiTrain(k); aiBuild(k); }
  const mine = S.units.filter(u => u.o === k);
  const threats = S.units.filter(e => e.o !== k && (cheb(e, c) <= 5 || (e.o !== -1 && terrOwn[idx(e.x, e.y)] === k)));
  const mil = mine.filter(u => ['soldier', 'archer', 'knight', 'catapult'].includes(u.t));
  const defenders = mil.filter(u => u.t !== 'catapult').slice(0, 2), army = mil.filter(u => !defenders.includes(u));
  const need = Math.min(3 + Math.floor(S.turn / 15), 7);
  if (!K.ai.war && S.turn >= DIFFS[S.diff].aggro && army.length >= need) K.ai.war = true;
  if (K.ai.war && army.length < 2) K.ai.war = false;
  let tk = S.kingdoms[K.ai.tk];
  if (!tk || !tk.alive || tk.id === k) { const others = S.kingdoms.filter(q => q.alive && q.id !== k).map(q => castleOf(q.id)).filter(Boolean); const nc = nearest(c, others); K.ai.tk = nc ? nc.o : -1; tk = S.kingdoms[K.ai.tk]; }
  const tc = tk ? castleOf(tk.id) : null;
  const order = [...army.filter(u => U[u.t].rng === 1), ...army.filter(u => U[u.t].rng > 1)];
  for (const u of defenders) { if (S.over) return; const t = nearest(u, threats); aiUnit(u, t || c); }
  for (const u of order) {
    if (S.over) return;
    let t = nearest(u, threats);
    if (!t && K.ai.war && tc) {
      const near = [...S.villages.filter(v => v.o !== k && dist(v, u) <= 7), ...S.blds.filter(b => b.o !== k && b.t !== 'castle' && dist(b, u) <= 5)];
      t = nearest(u, near) || tc;
    }
    aiUnit(u, t || c);
  }
  for (const u of mine.filter(q => q.t === 'medic')) {
    if (S.over) return;
    const hurt = mine.filter(q => q !== u && S.units.includes(q) && q.hp < U[q.t].hp), lead = nearest(u, hurt) || nearest(u, army.filter(q => S.units.includes(q))) || c;
    aiUnit(u, lead);
  }
  for (const u of mine.filter(q => q.t === 'scout')) {
    if (S.over) return;
    const t = nearest(u, [...S.ruins, ...S.villages.filter(v => v.o !== k)]);
    aiUnit(u, t || c);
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
  try { const s = JSON.parse(localStorage.getItem(SAVE)); if (!s || s.v !== 1) return false; S = s; W = s.w; H = s.h; refresh(); events = []; sel = null; selInfo = null; return true; } catch (e) { return false; }
}

// ---------- player interface ----------
function calcSel(u) {
  const d = U[u.t], cur = idx(u.x, u.y), R = u.moved ? null : reach(u), tg = new Map();
  if (!u.acted && d.atk > 0) {
    let pos = [cur];
    if (d.rng === 1 && R) pos = [...R.keys()].filter(i => i === cur || !uGrid[i]).sort((a, b) => R.get(a).c - R.get(b).c);
    const foes = [];
    for (const e of S.units) if (e.o !== 0 && vis[idx(e.x, e.y)]) foes.push(e);
    for (const b of S.blds) if (b.o !== 0 && b.t !== 'castle' && S.explored[idx(b.x, b.y)] && !uGrid[idx(b.x, b.y)]) foes.push(b);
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
  if (b && S.explored[i]) return select({ k: 'bld', id: b.id });
  if (S.explored[i]) return select({ k: 'tile', x, y });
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
    if (events.length) { h += '<div class="ttl">While the rivals moved</div>'; events.slice(0, 6).forEach((e, n) => { h += '<button class="ev" data-act="ev:' + n + '">' + e.msg + '</button>'; }); }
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
function centre(x, y) { cam.x = (x + 0.5) * TS - cv.clientWidth / 2 / cam.z; cam.y = (y + 0.5) * TS - cv.clientHeight / 2 / cam.z; clampCam(); req(); }
function clampCam() {
  const vw = cv.clientWidth / cam.z, vh = cv.clientHeight / cam.z, m = TS * 3;
  cam.x = Math.max(-m, Math.min(W * TS - vw + m, cam.x)); cam.y = Math.max(-m - 60 / cam.z, Math.min(H * TS - vh + m + 160 / cam.z, cam.y));
}
function zoomBy(f, sx, sy) {
  sx = sx === undefined ? cv.clientWidth / 2 : sx; sy = sy === undefined ? cv.clientHeight / 2 : sy;
  const wx = cam.x + sx / cam.z, wy = cam.y + sy / cam.z;
  cam.z = Math.max(0.35, Math.min(1.7, cam.z * f)); cam.x = wx - sx / cam.z; cam.y = wy - sy / cam.z; clampCam(); req();
}

// ---------- drawing ----------
let pending = false;
function req() { if (!pending) { pending = true; requestAnimationFrame(draw); } }
function resize() { const r = window.devicePixelRatio || 1; cv.width = cv.clientWidth * r; cv.height = cv.clientHeight * r; if (S) { clampCam(); req(); } }
const TCOL = [['#74b356', '#6dab50'], ['#4f9144', '#4a8a40'], ['#a9a85e', '#a2a158'], ['#8b909b', '#848994'], ['#3f7fd0', '#3a78c8']];
function glyph(g, x, y, s) { ctx.font = Math.round(s) + 'px serif'; ctx.fillText(g, x, y); }
function draw() {
  pending = false; if (!S || !document.body.classList.contains('play')) return;
  const r = window.devicePixelRatio || 1, z = cam.z * r, t = TS * z, now = performance.now(); let again = false;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0b0f1a'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const x0 = Math.max(0, Math.floor(cam.x / TS)), y0 = Math.max(0, Math.floor(cam.y / TS));
  const x1 = Math.min(W - 1, Math.floor((cam.x + cv.width / z) / TS)), y1 = Math.min(H - 1, Math.floor((cam.y + cv.height / z) / TS));
  const sx = x => (x * TS - cam.x) * z, sy = y => (y * TS - cam.y) * z;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = idx(x, y); if (!S.explored[i]) continue;
    const px = sx(x), py = sy(y), tr = S.terr[i];
    ctx.fillStyle = TCOL[tr][(x + y) & 1]; ctx.fillRect(px, py, t + 1, t + 1);
    ctx.fillStyle = '#000';
    if (tr === 1) glyph('🌲', px + t / 2, py + t / 2, t * 0.62);
    else if (tr === 3) glyph('⛰️', px + t / 2, py + t / 2, t * 0.7);
    else if (tr === 2) { ctx.strokeStyle = 'rgba(70,70,20,.45)'; ctx.lineWidth = 2 * z; ctx.beginPath(); ctx.arc(px + t * 0.35, py + t * 0.62, t * 0.2, Math.PI, 0); ctx.arc(px + t * 0.68, py + t * 0.5, t * 0.16, Math.PI, 0); ctx.stroke(); }
    const o = terrOwn[i];
    if (o >= 0) {
      const col = S.kingdoms[o].color; ctx.fillStyle = col + '2e'; ctx.fillRect(px, py, t + 1, t + 1);
      ctx.fillStyle = col; const bw = Math.max(2, 3 * z);
      if (x === 0 || terrOwn[i - 1] !== o) ctx.fillRect(px, py, bw, t);
      if (x === W - 1 || terrOwn[i + 1] !== o) ctx.fillRect(px + t - bw, py, bw, t);
      if (y === 0 || terrOwn[i - W] !== o) ctx.fillRect(px, py, t, bw);
      if (y === H - 1 || terrOwn[i + W] !== o) ctx.fillRect(px, py + t - bw, t, bw);
    }
    if (S.ore[i] && !bGrid[i]) glyph('💎', px + t * 0.74, py + t * 0.28, t * 0.3);
    const v = vGrid[i], ru = rGrid[i], b = bGrid[i];
    if (v) { if (v.o >= 0) { ctx.fillStyle = S.kingdoms[v.o].color; ctx.fillRect(px + t * 0.12, py + t * 0.12, t * 0.76, t * 0.76); } ctx.fillStyle = '#000'; glyph('🏠', px + t / 2, py + t / 2, t * 0.6); }
    if (ru) glyph('🏛️', px + t / 2, py + t / 2, t * 0.6);
    if (b) {
      ctx.fillStyle = S.kingdoms[b.o].color; ctx.strokeStyle = '#0e1424'; ctx.lineWidth = 2 * z;
      ctx.beginPath(); ctx.roundRect(px + t * 0.08, py + t * 0.08, t * 0.84, t * 0.84, t * 0.14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#000'; glyph(B[b.t].g, px + t / 2, py + t / 2, t * 0.56);
      if (b.hp < B[b.t].hp && b.t !== 'castle') bar(px, py + t * 0.9, t, b.hp / B[b.t].hp);
    }
  }
  if (selInfo) {
    if (selInfo.reach) for (const i of selInfo.reach.keys()) { if (uGrid[i]) continue; ctx.fillStyle = 'rgba(80,160,255,.38)'; ctx.fillRect(sx(i % W) + 2, sy((i / W) | 0) + 2, t - 4, t - 4); }
  }
  for (const u of S.units) {
    if (u.x < x0 - 1 || u.x > x1 + 1 || u.y < y0 - 1 || u.y > y1 + 1) continue;
    if (u.o !== 0 && !vis[idx(u.x, u.y)]) continue;
    let ux = u.x, uy = u.y;
    if (u._t0) { const k = (now - u._t0) / 180; if (k < 1) { ux = u._fx + (u.x - u._fx) * k; uy = u._fy + (u.y - u._fy) * k; again = true; } else u._t0 = 0; }
    const px = sx(ux) + t / 2, py = sy(uy) + t / 2, onB = bGrid[idx(u.x, u.y)], rad = t * (onB ? 0.3 : 0.38);
    ctx.globalAlpha = u.o === 0 && u.acted ? 0.6 : 1;
    ctx.beginPath(); ctx.arc(px, py, rad, 0, 6.283); ctx.fillStyle = u.o < 0 ? '#4a4f5c' : S.kingdoms[u.o].color; ctx.fill();
    ctx.lineWidth = 2.5 * z; ctx.strokeStyle = sel && sel.k === 'unit' && sel.id === u.id ? '#fff' : '#0e1424'; ctx.stroke();
    ctx.fillStyle = '#fff'; glyph(U[u.t].g, px, py + rad * 0.05, rad * 1.15);
    ctx.globalAlpha = 1;
    if (u.hp < U[u.t].hp) bar(px - t / 2, py + rad + 2 * z, t, u.hp / U[u.t].hp);
    if (u.o === 0 && !u.moved && !u.acted && u.t !== 'king') { ctx.fillStyle = '#7dff9a'; ctx.beginPath(); ctx.arc(px + rad * 0.8, py - rad * 0.8, 4 * z, 0, 6.283); ctx.fill(); }
  }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = idx(x, y); if (S.explored[i] && !vis[i]) { ctx.fillStyle = 'rgba(8,12,24,.5)'; ctx.fillRect(sx(x), sy(y), t + 1, t + 1); } }
  if (selInfo) for (const i of selInfo.targets.keys()) { ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 4 * z; ctx.beginPath(); ctx.arc(sx(i % W) + t / 2, sy((i / W) | 0) + t / 2, t * 0.44, 0, 6.283); ctx.stroke(); }
  if (sel && sel.k !== 'unit') { const o = sel.k === 'tile' ? sel : S.blds.find(q => q.id === sel.id); if (o) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * z; ctx.strokeRect(sx(o.x) + 1, sy(o.y) + 1, t - 2, t - 2); } }
  fx = fx.filter(f => now - f.t0 < 900);
  for (const f of fx) { const k = (now - f.t0) / 900; ctx.globalAlpha = 1 - k; ctx.fillStyle = f.col; ctx.font = 'bold ' + Math.round(t * 0.4) + 'px sans-serif'; ctx.fillText(f.txt, sx(f.x) + t / 2, sy(f.y) + t * 0.2 - k * t * 0.6); ctx.globalAlpha = 1; again = true; }
  drawMini();
  if (again) req();
}
function bar(px, py, t, f) { ctx.fillStyle = '#0e1424'; ctx.fillRect(px + t * 0.2, py, t * 0.6, t * 0.09); ctx.fillStyle = f > 0.5 ? '#5fe07a' : f > 0.25 ? '#f5c542' : '#ff5a5a'; ctx.fillRect(px + t * 0.2, py, t * 0.6 * f, t * 0.09); }
function drawMini() {
  const p = Math.max(2, Math.floor(120 / W)), n = W * p;
  if (mini.width !== n) { mini.width = mini.height = n; mini.style.width = mini.style.height = n + 'px'; }
  mctx.fillStyle = '#0b0f1a'; mctx.fillRect(0, 0, n, n);
  const mc = ['#6dab50', '#4a8a40', '#a2a158', '#848994', '#3a78c8'];
  for (let i = 0; i < W * H; i++) { if (!S.explored[i]) continue; const o = terrOwn[i]; mctx.fillStyle = o >= 0 ? S.kingdoms[o].color : mc[S.terr[i]]; mctx.fillRect((i % W) * p, ((i / W) | 0) * p, p, p); }
  for (const u of S.units) if (u.o === 0 || vis[idx(u.x, u.y)]) { mctx.fillStyle = u.o === 0 ? '#fff' : u.o < 0 ? '#222' : '#000'; mctx.fillRect(u.x * p, u.y * p, p, p); }
  mctx.strokeStyle = '#fff'; mctx.lineWidth = 1; mctx.strokeRect(cam.x / TS * p, cam.y / TS * p, cv.clientWidth / cam.z / TS * p, cv.clientHeight / cam.z / TS * p);
}

// ---------- input ----------
const pts = new Map(); let drag = null, pinch = 0;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, moved: false, t: performance.now() }; else { drag = null; const a = [...pts.values()]; pinch = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); } });
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (pts.size === 1 && drag) { if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) drag.moved = true; if (drag.moved) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(); req(); } }
  else if (pts.size === 2) { const a = [...pts.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); if (pinch) zoomBy(d / pinch, (a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2); pinch = d; }
});
const up = e => { const had = pts.delete(e.pointerId); if (had && drag && !drag.moved && pts.size === 0 && e.type === 'pointerup') tap(Math.floor((cam.x + e.clientX / cam.z) / TS), Math.floor((cam.y + e.clientY / cam.z) / TS)); if (pts.size === 0) drag = null; pinch = 0; };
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
let pickSize = 'm', pickDiff = 1;
for (const [row, set] of [['szRow', v => { pickSize = v; }], ['dfRow', v => { pickDiff = +v; }]])
  $(row).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const q of $(row).children) q.classList.toggle('on', q === b); set(b.dataset.v); });
function begin() { show(null); cam.z = Math.min(1, Math.max(0.6, cv.clientWidth / 900)); const c = castleOf(0) || { x: W >> 1, y: H >> 1 }; centre(c.x, c.y); if (S.over) showOver(); }
$('newBtn').onclick = () => { const m = localStorage.getItem(META); if (m && !JSON.parse(m).over && !confirm('Start a new campaign? The current one will be replaced.')) return; newGame(pickSize, pickDiff); save(); begin(); toast('Tap a unit to move it. Tap inside your border to build.'); };
$('contBtn').onclick = () => { if (load()) begin(); };
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden && S && document.body.classList.contains('play')) save(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('../sw.js', { scope: '../' }).then(() => navigator.serviceWorker.ready).then(() => { $('offl').textContent = 'Ready to play offline'; }).catch(() => {});
}
openMenu();
window.__pk = { get S() { return S; }, newGame, endTurn, load, save, tap, U, B, income, castleOf };
})();
