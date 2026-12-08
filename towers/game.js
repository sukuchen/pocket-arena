'use strict';
(() => {
// ---------------------------------------------------------------- helpers and content
const COLS = 16, ROWS = 9, TAU = Math.PI * 2, WAVES = 30, START_GOLD = 230, START_LIVES = 20;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const hyp = Math.hypot;

const MAPS = [
  { name: 'Meadow', note: 'A gentle winding road. A good place to learn.', hp: 1, pts: [[-1, 4], [3, 4], [3, 1], [7, 1], [7, 6], [11, 6], [11, 3], [16, 3]],
    grass: ['#62b15a', '#5aa953'], path: '#d9c38a', edge: '#b89f62' },
  { name: 'Dunes', note: 'A long road, but the enemies are tougher.', hp: 1.25, pts: [[-1, 1], [13, 1], [13, 4], [2, 4], [2, 7], [16, 7]],
    grass: ['#dcbd78', '#d4b36d'], path: '#a9774a', edge: '#8a5d36' },
  { name: 'Frost', note: 'A short road and the toughest enemies. Every tower counts.', hp: 1.5, pts: [[-1, 7], [4, 7], [4, 2], [9, 2], [9, 6], [13, 6], [13, -1]],
    grass: ['#d3e8f3', '#c6dfec'], path: '#8fa9bd', edge: '#6f8ba1' },
];
const TW = {
  dart: { name: 'Dart', cost: 60, color: '#3fa7ff', range: 2.6, dmg: 14, rate: 0.45, desc: 'Fast and cheap' },
  cannon: { name: 'Cannon', cost: 120, color: '#ff8a3d', range: 2.5, dmg: 30, rate: 1.3, splash: 1.05, desc: 'Hits a group' },
  frost: { name: 'Frost', cost: 100, color: '#7fd8ff', range: 2.2, dmg: 4, rate: 0.9, slow: 0.4, desc: 'Slows all nearby' },
  bolt: { name: 'Bolt', cost: 160, color: '#b98cff', range: 4.6, dmg: 95, rate: 1.9, desc: 'Long range, heavy' },
  spark: { name: 'Spark', cost: 200, color: '#ffd23f', range: 2.7, dmg: 24, rate: 0.8, chain: 3, desc: 'Jumps between enemies' },
};
const TKEYS = Object.keys(TW);
const EN = {
  grunt: { hp: 40, speed: 1.1, gold: 5, color: '#e05a5a', r: 0.26 },
  runner: { hp: 24, speed: 2.0, gold: 5, color: '#ffd23f', r: 0.2 },
  brute: { hp: 170, speed: 0.7, gold: 14, color: '#8a5a3c', r: 0.34 },
  shield: { hp: 90, speed: 0.95, gold: 10, color: '#9fb2c8', r: 0.28, armor: 8 },
  swarm: { hp: 10, speed: 1.5, gold: 2, color: '#a6e04a', r: 0.15 },
  boss: { hp: 1000, speed: 0.5, gold: 120, color: '#6a2f9c', r: 0.46, cost: 8 },
};
const upCost = (k, lvl) => Math.round(TW[k].cost * (lvl === 1 ? 0.75 : 1.4));
const stat = t => { const d = TW[t.k], m = Math.pow(1.6, t.lvl - 1); return { dmg: d.dmg * m, range: d.range * (1 + 0.08 * (t.lvl - 1)), rate: d.rate, splash: d.splash ? d.splash * (1 + 0.15 * (t.lvl - 1)) : 0, slow: d.slow ? d.slow + 0.1 * (t.lvl - 1) : 0, chain: d.chain ? d.chain + t.lvl - 1 : 0 }; };
const hpMul = w => Math.pow(1.13, w - 1) * (1 + w * 0.04);
function waveSpec(w) {
  const g = [], add = (type, n, gap, delay) => g.push({ type, n: Math.floor(n), gap, delay });
  if (w % 10 === 0) { add('boss', 1, 5, 0); add('grunt', 8 + w / 2, 0.6, 1.5); add('runner', w / 2, 0.5, 6); }
  else {
    add('grunt', 6 + w * 1.2, Math.max(0.35, 0.9 - w * 0.02), 0);
    if (w >= 3 && w % 2 === 1) add('runner', 4 + w * 0.8, 0.4, 3);
    if (w >= 5 && w % 3 !== 1) add('brute', 1 + w / 4, 1.6, 5);
    if (w >= 8 && w % 4 === 0) add('swarm', 14 + w, 0.18, 2);
    if (w >= 12 && w % 3 === 0) add('shield', 3 + w / 3, 1.0, 4);
  }
  return g;
}

// ---------------------------------------------------------------- save
const KEY = 'pocketTowersSave1';
let M = { v: 1, best: MAPS.map(() => ({ stars: 0, wave: 0 })), run: null, sound: true };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) M = Object.assign(M, s); } catch (e) {}
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(M)); } catch (e) {} };

// ---------------------------------------------------------------- audio
let AC = null, quiet = false; const lastS = {};
function tone(f0, f1, dur, type, vol) {
  if (!M.sound || quiet) return;
  try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { return; }
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.03);
}
function sfx(n) {
  const now = performance.now(); if (lastS[n] && now - lastS[n] < 60) return; lastS[n] = now;
  if (n === 'shot') tone(700, 300, 0.05, 'square', 0.025); else if (n === 'boom') tone(160, 50, 0.2, 'sawtooth', 0.06); else if (n === 'zap') tone(1200, 500, 0.07, 'sawtooth', 0.03);
  else if (n === 'frost') tone(900, 1300, 0.1, 'sine', 0.03); else if (n === 'pop') tone(300, 120, 0.06, 'triangle', 0.04); else if (n === 'leak') tone(200, 90, 0.3, 'sawtooth', 0.09);
  else if (n === 'build') tone(400, 800, 0.1, 'triangle', 0.07); else if (n === 'no') tone(150, 120, 0.08, 'square', 0.05); else if (n === 'wave') tone(500, 750, 0.2, 'triangle', 0.07);
  else if (n === 'win') [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, f, 0.2, 'triangle', 0.09), i * 120));
  else if (n === 'lose') [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, f * 0.9, 0.3, 'triangle', 0.09), i * 170));
}

// ---------------------------------------------------------------- run state
let S = null, paused = false, path = null;
function buildPath(map) {
  const pts = map.pts.map(p => [p[0] + 0.5, p[1] + 0.5]), segs = []; let total = 0; const tiles = new Set();
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], len = hyp(b[0] - a[0], b[1] - a[1]); segs.push({ a, b, len, at: total }); total += len;
    const n = Math.round(len); for (let j = 0; j <= n; j++) tiles.add(Math.floor(a[0] + (b[0] - a[0]) * j / n) + ',' + Math.floor(a[1] + (b[1] - a[1]) * j / n));
  }
  return { segs, total, tiles, pts };
}
function posAt(d) {
  for (const s of path.segs) if (d <= s.at + s.len) { const k = clamp((d - s.at) / s.len, 0, 1); return [s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k]; }
  const l = path.segs[path.segs.length - 1]; return l.b;
}
function newRun(map, saved) {
  path = buildPath(MAPS[map]);
  S = { map, wave: 0, gold: START_GOLD, lives: START_LIVES, towers: [], enemies: [], shots: [], fx: [], groups: null, t: 0, inWave: false, speed: 1, sel: null, placing: null, over: false, auto: false };
  if (saved) { S.wave = saved.wave; S.gold = saved.gold; S.lives = saved.lives; S.towers = saved.towers.map(t => ({ k: t.k, x: t.x, y: t.y, lvl: t.lvl, spent: t.spent, cd: 0, ang: 0 })); }
  paused = false; show(null); $('game').classList.add('on'); layout(); hud(); bottom();
}
function saveRun() { M.run = { map: S.map, wave: S.wave, gold: S.gold, lives: S.lives, towers: S.towers.map(t => ({ k: t.k, x: t.x, y: t.y, lvl: t.lvl, spent: t.spent })) }; persist(); }
const towerAt = (x, y) => S.towers.find(t => t.x === x && t.y === y);
const buildable = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS && !path.tiles.has(x + ',' + y) && !towerAt(x, y);
function build(k, x, y) {
  if (!buildable(x, y) || S.gold < TW[k].cost) return false;
  S.gold -= TW[k].cost; S.towers.push({ k, x, y, lvl: 1, spent: TW[k].cost, cd: 0, ang: 0 }); sfx('build'); hud(); return true;
}
function upgrade(t) { if (t.lvl >= 3) return false; const c = upCost(t.k, t.lvl); if (S.gold < c) return false; S.gold -= c; t.spent += c; t.lvl++; sfx('build'); hud(); return true; }
function sell(t) { S.gold += Math.round(t.spent * 0.7); S.towers.splice(S.towers.indexOf(t), 1); S.sel = null; sfx('pop'); hud(); }
function startWave() {
  if (S.inWave || S.over) return false;
  S.wave++; S.inWave = true; S.t = 0; S.groups = waveSpec(S.wave).map(g => ({ type: g.type, left: g.n, gap: g.gap, next: g.delay })); sfx('wave'); hud(); return true;
}
function spawn(type) {
  const e = EN[type], hp = e.hp * hpMul(S.wave) * MAPS[S.map].hp;
  S.enemies.push({ type, d: 0, hp, max: hp, slow: 0, slowT: 0, x: 0, y: 0, alive: true });
}
function hurt(e, dmg) {
  if (!e.alive) return; const a = EN[e.type].armor || 0; e.hp -= Math.max(dmg * 0.25, dmg - a);
  if (e.hp <= 0) { e.alive = false; S.gold += EN[e.type].gold; S.fx.push({ k: 'pop', x: e.x, y: e.y, t: 0, dur: 0.25, color: EN[e.type].color }); sfx('pop'); }
}
function tick(dt) {
  if (S.over) return;
  if (S.inWave) {
    S.t += dt;
    for (const g of S.groups) while (g.left > 0 && S.t >= g.next) { spawn(g.type); g.left--; g.next += g.gap; }
  }
  for (const e of S.enemies) {
    if (!e.alive) continue; const def = EN[e.type];
    if (e.slowT > 0) e.slowT -= dt; else e.slow = 0;
    e.d += def.speed * (1 - e.slow) * dt; const p = posAt(e.d); e.x = p[0]; e.y = p[1];
    if (e.d >= path.total) { e.alive = false; S.lives -= def.cost || 1; sfx('leak'); S.fx.push({ k: 'leak', t: 0, dur: 0.4 }); }
  }
  for (const t of S.towers) {
    t.cd -= dt; if (t.cd > 0) continue;
    const st = stat(t), cx = t.x + 0.5, cy = t.y + 0.5; let best = null;
    for (const e of S.enemies) if (e.alive && hyp(e.x - cx, e.y - cy) <= st.range + EN[e.type].r && (!best || e.d > best.d)) best = e;
    if (!best) continue;
    t.cd = st.rate; t.ang = Math.atan2(best.y - cy, best.x - cx);
    if (t.k === 'frost') {
      for (const e of S.enemies) if (e.alive && hyp(e.x - cx, e.y - cy) <= st.range + EN[e.type].r) { if (st.slow >= e.slow) { e.slow = e.type === 'boss' ? st.slow * 0.5 : st.slow; e.slowT = 1.6; } hurt(e, st.dmg); }
      S.fx.push({ k: 'ring', x: cx, y: cy, r: st.range, t: 0, dur: 0.35, color: TW.frost.color }); sfx('frost');
    } else if (t.k === 'spark') {
      const hit = [best]; let cur = best, dmg = st.dmg; hurt(best, dmg); const line = [[cx, cy], [best.x, best.y]];
      for (let i = 1; i < st.chain; i++) {
        let nx = null, nd = 1.7; for (const e of S.enemies) { if (!e.alive || hit.includes(e)) continue; const d = hyp(e.x - cur.x, e.y - cur.y); if (d < nd) { nd = d; nx = e; } }
        if (!nx) break; dmg *= 0.85; hurt(nx, dmg); hit.push(nx); line.push([nx.x, nx.y]); cur = nx;
      }
      S.fx.push({ k: 'zap', line, t: 0, dur: 0.14 }); sfx('zap');
    } else { S.shots.push({ x: cx, y: cy, to: best, tx: best.x, ty: best.y, dmg: st.dmg, splash: st.splash, k: t.k, sp: t.k === 'bolt' ? 22 : t.k === 'cannon' ? 9 : 15 }); sfx('shot'); }
  }
  for (let i = S.shots.length - 1; i >= 0; i--) {
    const s = S.shots[i]; if (s.to.alive) { s.tx = s.to.x; s.ty = s.to.y; }
    const dx = s.tx - s.x, dy = s.ty - s.y, d = hyp(dx, dy), mv = s.sp * dt;
    if (d <= mv) {
      if (s.splash) { for (const e of S.enemies) if (e.alive && hyp(e.x - s.tx, e.y - s.ty) <= s.splash + EN[e.type].r) hurt(e, s.dmg); S.fx.push({ k: 'boom', x: s.tx, y: s.ty, r: s.splash, t: 0, dur: 0.25 }); sfx('boom'); }
      else if (s.to.alive) hurt(s.to, s.dmg);
      S.shots.splice(i, 1);
    } else { s.x += dx / d * mv; s.y += dy / d * mv; }
  }
  for (let i = S.fx.length - 1; i >= 0; i--) { S.fx[i].t += dt; if (S.fx[i].t >= S.fx[i].dur) S.fx.splice(i, 1); }
  if (S.enemies.some(e => !e.alive)) { S.enemies = S.enemies.filter(e => e.alive); hud(); if (S.sel || S.placing) bottom(); }
  if (S.lives <= 0) { S.lives = 0; return finish(false); }
  if (S.inWave && !S.enemies.length && S.groups.every(g => g.left <= 0)) {
    S.inWave = false; S.gold += 25 + S.wave * 3; M.best[S.map].wave = Math.max(M.best[S.map].wave, S.wave);
    if (S.wave >= WAVES) return finish(true);
    saveRun(); hud(); bottom(); if (S.auto) startWave();
  }
}
function finish(win) {
  S.over = true; M.run = null; const b = M.best[S.map]; let stars = 0;
  if (win) { stars = S.lives >= 18 ? 3 : S.lives >= 10 ? 2 : 1; b.stars = Math.max(b.stars, stars); b.wave = WAVES; }
  persist(); hud(); if (quiet) return; sfx(win ? 'win' : 'lose');
  $('result').innerHTML = '<div class="inner"><h1 style="color:' + (win ? '#9be37a' : '#ff7d8f') + ';text-shadow:none">' + (win ? 'Map cleared' : 'Overrun') + '</h1>' +
    (win ? '<div class="stars">' + '&#9733;'.repeat(stars) + '&#9734;'.repeat(3 - stars) + '</div><p>Lives left: ' + S.lives + ' of ' + START_LIVES + '</p>' + (S.map + 1 < MAPS.length ? '<p>' + MAPS[S.map + 1].name + ' is open.</p>' : '')
      : '<p>You held until wave ' + S.wave + ' of ' + WAVES + '.</p>') +
    '<div class="row"><button class="big" data-act="again">Play again</button></div><button data-act="home">Maps</button></div>';
  show('result');
}

// ---------------------------------------------------------------- view
const cv = $('cv'), ctx = cv.getContext('2d'); let TS = 40, OX = 0, OY = 0, DPR = 1;
function layout() {
  const r = $('stage').getBoundingClientRect(); DPR = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(r.width * DPR); cv.height = Math.round(r.height * DPR);
  TS = Math.floor(Math.min(r.width / COLS, r.height / ROWS)); OX = Math.floor((r.width - TS * COLS) / 2); OY = Math.floor((r.height - TS * ROWS) / 2);
}
window.addEventListener('resize', () => { if (S) layout(); });
window.addEventListener('orientationchange', () => setTimeout(() => { if (S) layout(); }, 250));
function hud() {
  if (!S || quiet) return;
  $('lives').textContent = S.lives; $('gold').textContent = S.gold; $('wave').textContent = 'Wave ' + S.wave + ' / ' + WAVES;
  $('speed').textContent = S.speed + 'x'; const n = $('next'); n.disabled = S.inWave; n.textContent = S.inWave ? 'Wave running' : S.wave === 0 ? 'Start wave 1' : 'Next wave';
  document.querySelectorAll('.shop').forEach(b => { b.disabled = S.gold < TW[b.dataset.k].cost && S.placing !== b.dataset.k; });
  const u = $('up'); if (u && S.sel) u.disabled = S.sel.lvl >= 3 || S.gold < upCost(S.sel.k, S.sel.lvl);
}
function bottom() {
  if (!S || quiet) return; const el = $('bottom');
  if (S.sel) {
    const t = S.sel, st = stat(t), d = TW[t.k];
    el.innerHTML = '<div class="info"><b style="color:' + d.color + '">' + d.name + ' L' + t.lvl + '</b><span>Damage ' + Math.round(st.dmg) + ' &nbsp; Range ' + st.range.toFixed(1) + (st.slow ? ' &nbsp; Slow ' + Math.round(st.slow * 100) + '%' : '') + (st.chain ? ' &nbsp; Jumps ' + st.chain : '') + '</span>' +
      (t.lvl < 3 ? '<button id="up" class="go" data-act="up">Upgrade &#9679; ' + upCost(t.k, t.lvl) + '</button>' : '<button disabled>Max level</button>') +
      '<button class="warn" data-act="sell">Sell &#9679; ' + Math.round(t.spent * 0.7) + '</button><button data-act="close">Close</button></div>';
  } else {
    el.innerHTML = TKEYS.map(k => '<button class="shop' + (S.placing === k ? ' on' : '') + '" data-act="pick" data-k="' + k + '"><i style="background:' + TW[k].color + '"></i>' + TW[k].name + '<small>&#9679; ' + TW[k].cost + '</small></button>').join('') +
      (S.placing ? '<span class="muted" style="width:100%;text-align:center">' + TW[S.placing].desc + '. Tap a free tile to build.</span>' : '');
  }
  hud();
}
function draw() {
  const c = ctx, m = MAPS[S.map]; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = '#0e1424'; c.fillRect(0, 0, cv.width, cv.height);
  c.save(); c.translate(OX, OY); c.scale(TS, TS);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { c.fillStyle = m.grass[(x + y) & 1]; c.fillRect(x, y, 1.01, 1.01); }
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [w, col] of [[0.86, m.edge], [0.7, m.path]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); path.pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); }
  if (S.placing) { c.fillStyle = 'rgba(255,255,255,.16)'; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (buildable(x, y)) c.fillRect(x + 0.06, y + 0.06, 0.88, 0.88); }
  if (S.sel) { const st = stat(S.sel); c.fillStyle = 'rgba(255,255,255,.14)'; c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 0.04; c.beginPath(); c.arc(S.sel.x + 0.5, S.sel.y + 0.5, st.range, 0, TAU); c.fill(); c.stroke(); }
  for (const t of S.towers) {
    const d = TW[t.k], x = t.x + 0.5, y = t.y + 0.5;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, y + 0.3, 0.36, 0.14, 0, 0, TAU); c.fill();
    c.fillStyle = '#2b3145'; c.beginPath(); c.arc(x, y, 0.38, 0, TAU); c.fill();
    c.save(); c.translate(x, y); c.rotate(t.ang); c.fillStyle = d.color;
    if (t.k === 'dart') { c.fillRect(0, -0.07, 0.46, 0.14); c.beginPath(); c.arc(0, 0, 0.22, 0, TAU); c.fill(); }
    else if (t.k === 'cannon') { c.fillRect(0, -0.15, 0.44, 0.3); c.beginPath(); c.arc(0, 0, 0.26, 0, TAU); c.fill(); }
    else if (t.k === 'bolt') { c.fillRect(-0.1, -0.05, 0.62, 0.1); c.fillRect(-0.16, -0.16, 0.3, 0.32); }
    else if (t.k === 'frost') { for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); c.fillRect(0, -0.04, 0.3, 0.08); } c.beginPath(); c.arc(0, 0, 0.13, 0, TAU); c.fill(); }
    else { c.beginPath(); c.arc(0, 0, 0.16, 0, TAU); c.fill(); c.strokeStyle = d.color; c.lineWidth = 0.06; c.beginPath(); c.arc(0, 0, 0.28, 0, TAU); c.stroke(); }
    c.restore();
    c.fillStyle = '#fff'; for (let i = 0; i < t.lvl; i++) { c.beginPath(); c.arc(x - 0.16 * (t.lvl - 1) / 1 * 0.5 + i * 0.16, y + 0.42, 0.055, 0, TAU); c.fill(); }
  }
  for (const e of S.enemies) {
    const d = EN[e.type]; c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(e.x, e.y + d.r * 0.8, d.r, d.r * 0.4, 0, 0, TAU); c.fill();
    c.fillStyle = d.color; c.beginPath(); c.arc(e.x, e.y, d.r, 0, TAU); c.fill();
    if (d.armor) { c.strokeStyle = '#e9ecff'; c.lineWidth = 0.06; c.stroke(); }
    if (e.slow > 0) { c.fillStyle = 'rgba(127,216,255,.5)'; c.beginPath(); c.arc(e.x, e.y, d.r, 0, TAU); c.fill(); }
    c.fillStyle = '#1a1d2b'; c.beginPath(); c.arc(e.x + d.r * 0.3, e.y - d.r * 0.15, d.r * 0.16, 0, TAU); c.arc(e.x - d.r * 0.3, e.y - d.r * 0.15, d.r * 0.16, 0, TAU); c.fill();
    if (e.hp < e.max) { const w = Math.max(0.5, d.r * 2); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(e.x - w / 2, e.y - d.r - 0.2, w, 0.09); c.fillStyle = '#7dffae'; c.fillRect(e.x - w / 2, e.y - d.r - 0.2, w * clamp(e.hp / e.max, 0, 1), 0.09); }
  }
  for (const s of S.shots) { c.fillStyle = s.k === 'cannon' ? '#232838' : TW[s.k].color; c.beginPath(); c.arc(s.x, s.y, s.k === 'cannon' ? 0.13 : 0.08, 0, TAU); c.fill(); }
  for (const f of S.fx) {
    const k = f.t / f.dur; c.globalAlpha = 1 - k;
    if (f.k === 'pop') { c.strokeStyle = f.color; c.lineWidth = 0.08; c.beginPath(); c.arc(f.x, f.y, 0.15 + k * 0.35, 0, TAU); c.stroke(); }
    else if (f.k === 'ring') { c.strokeStyle = f.color; c.lineWidth = 0.08; c.beginPath(); c.arc(f.x, f.y, f.r * (0.3 + 0.7 * k), 0, TAU); c.stroke(); }
    else if (f.k === 'boom') { c.fillStyle = '#ffb347'; c.beginPath(); c.arc(f.x, f.y, f.r * (0.5 + 0.5 * k), 0, TAU); c.fill(); }
    else if (f.k === 'zap') { c.strokeStyle = '#fff3a0'; c.lineWidth = 0.09; c.beginPath(); f.line.forEach((p, i) => (i ? c.lineTo(p[0] + (Math.random() - 0.5) * 0.12, p[1] + (Math.random() - 0.5) * 0.12) : c.moveTo(p[0], p[1]))); c.stroke(); }
    else if (f.k === 'leak') { c.fillStyle = 'rgba(255,60,60,.35)'; c.fillRect(0, 0, COLS, ROWS); }
  }
  c.globalAlpha = 1; c.restore();
}
let last = 0;
function frame(ts) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
  if (!S || !$('game').classList.contains('on')) return;
  if (!paused && !S.over) for (let i = 0; i < S.speed; i++) tick(dt);
  if (S) draw();
}

// ---------------------------------------------------------------- input and menus
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); if (!S || S.over || paused) return;
  const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left - OX) / TS), y = Math.floor((e.clientY - r.top - OY) / TS), t = towerAt(x, y);
  if (t) { S.sel = t; S.placing = null; }
  else if (S.placing) { if (!build(S.placing, x, y)) sfx('no'); else if (S.gold < TW[S.placing].cost) S.placing = null; }
  else S.sel = null;
  bottom();
});
function show(id) { for (const s of ['home', 'pause', 'result']) $(s).classList.toggle('on', s === id); document.body.classList.toggle('playing', !id); }
function home() {
  S = null; $('game').classList.remove('on');
  let h = '<div class="inner"><h1>POCKET<br>TOWERS</h1><p>Build towers beside the road. Stop ' + WAVES + ' waves from getting through.</p>';
  if (M.run) h += '<button class="big" data-act="resume">Continue ' + MAPS[M.run.map].name + ', wave ' + (M.run.wave + 1) + '</button>';
  MAPS.forEach((m, i) => {
    const open = i === 0 || M.best[i - 1].stars > 0, b = M.best[i];
    h += '<div class="card"><div class="mid"><h3>' + m.name + '</h3><p>' + m.note + '</p><p class="muted">' + (b.stars ? '<span class="stars">' + '&#9733;'.repeat(b.stars) + '&#9734;'.repeat(3 - b.stars) + '</span>' : b.wave ? 'Best: wave ' + b.wave : 'Not played yet') + '</p></div>' +
      '<button class="go" data-act="map" data-k="' + i + '"' + (open ? '' : ' disabled') + '>' + (open ? 'Play' : 'Locked') + '</button></div>';
  });
  h += '<div class="card"><ul><li>Pick a tower at the bottom, then tap a free tile.</li><li>Tap a tower to upgrade or sell it.</li><li>Grey ringed enemies wear armour. Heavy hits work best on them.</li><li>Your run is saved after every wave.</li></ul></div>' +
    '<div class="row"><button data-act="sound">Sound: ' + (M.sound ? 'On' : 'Off') + '</button></div><a class="ghost" href="../">&#9664; All games</a></div>';
  $('home').innerHTML = h; show('home');
}
function pause() {
  if (!S || S.over) return; paused = true;
  $('pause').innerHTML = '<div class="inner"><h2>Paused</h2><button class="big" data-act="unpause">Resume</button><button data-act="auto">Start waves automatically: ' + (S.auto ? 'On' : 'Off') + '</button>' +
    '<button data-act="home">Save and leave</button><button class="warn" data-act="giveup">Abandon this run</button><p class="muted">Leaving keeps your progress up to the last finished wave.</p></div>';
  show('pause');
}
$('menu').addEventListener('click', pause);
$('next').addEventListener('click', () => { startWave(); });
$('speed').addEventListener('click', () => { S.speed = S.speed % 3 + 1; hud(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && S && !S.over && $('game').classList.contains('on')) pause(); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, k = b.dataset.k;
  if (a === 'pick') { S.placing = S.placing === k ? null : k; S.sel = null; bottom(); }
  else if (a === 'up') { if (!upgrade(S.sel)) sfx('no'); bottom(); }
  else if (a === 'sell') { sell(S.sel); bottom(); }
  else if (a === 'close') { S.sel = null; bottom(); }
  else if (a === 'map') { if (M.run && !confirm('Starting a new map replaces your saved run. Continue?')) return; M.run = null; persist(); newRun(+k); }
  else if (a === 'resume') newRun(M.run.map, M.run);
  else if (a === 'again') newRun(S.map);
  else if (a === 'home') home();
  else if (a === 'unpause') { paused = false; show(null); }
  else if (a === 'auto') { S.auto = !S.auto; b.textContent = 'Start waves automatically: ' + (S.auto ? 'On' : 'Off'); }
  else if (a === 'giveup') { if (confirm('Abandon this run?')) { M.run = null; persist(); home(); } }
  else if (a === 'sound') { M.sound = !M.sound; persist(); home(); }
});
document.addEventListener('gesturestart', e => e.preventDefault());
if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(() => {});
home(); requestAnimationFrame(frame);

// test hooks (used for automated checks, harmless in play)
window.__pt = { get S() { return S; }, M: () => M, TW, MAPS, newRun, build, upgrade, startWave, tick, buildable, upCost, path: () => path, quiet(v) { quiet = v; } };
})();
