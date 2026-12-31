// ---------- card battles: when you fight raiders, the fight plays out on a small field with cards ----------
// Your banner on the left, their camp on the right. Courage fills over time; spend it to play cards.
// Heroes and companions charge their ability by landing hits; tap their chip when it glows.
'use strict';
const FW = 900, FH = 280, LANES = [92, 196], ZONE = FW * .44;
const CBCOST = { grunt: 2, runner: 2, rarcher: 2, shield: 3, bomber: 3, brute: 5, wolf: 2, alpha: 4 };
// which raiders fight as card battles: road patrols, job bands, village occupiers, ambushes and guard waves
function cbKey(u) {
  if (!u || u.side !== 1 || u.boss) return null;
  if (u.grp && /^[pqo]/.test(u.grp)) return u.grp;
  if (u.qw && /^[ag]/.test(u.qw)) return 'w:' + u.qw;
  return null;
}
const cbFoes = id => G.units.filter(o => !o.dead && o.side === 1 && cbKey(o) === id);
// on the map, these raiders never fight in real time: they wander home, or walk up to you and the battle starts
function cbMapAI(u, dt, h) {
  const id = cbKey(u), d = Math.hypot(h.x - u.x, h.y - u.y), hostile = id[0] === 'w' ? u.chase : G.met[id] === 1;
  if (u.stun > 0) u.stun = 0;
  if (hostile && !(G.cbCool > G.t)) {
    if (d < 70) { cbStart(id); return true; }
    if (d < 560) { moveUnit(u, h.x - u.x, h.y - u.y, dt, 1); return true; }
  }
  const H0 = u.home || { x: u.x, y: u.y }, dh = Math.hypot(H0.x - u.x, H0.y - u.y);
  if (dh > 50) moveUnit(u, H0.x - u.x, H0.y - u.y, dt, .6); else u.mv = 0;
  return true;
}
function cbCards() { // your deck, built from who and what you have
  const R = G.run, h = G.hero, out = [];
  out.push({ k: 'hero', name: HN(), cost: 4, uniq: 1, skin: HERO().sp, ab: HERO().skills[0], hp: h.max, dmg: stats().dmg * 1.5, ut: HERO().ranged ? (HERO().magic ? 'mage' : 'archer') : 'sword', big: 1 });
  for (const n of R.party) { const u = G.units.find(o => o.side === 0 && o.name === n), A = R.allies[n] || {}; if (!u) continue;
    const ut = A.type || 'sword'; out.push({ k: 'ally', name: n, cost: 3, uniq: 1, skin: A.skin || UT[ut].sp, ab: { sword: 'Cleave', archer: 'Volley', mage: 'Nova' }[ut], hp: u.max * 1.4, dmg: (u.dmg || UT[ut].dmg) * 1.5, ut }); }
  out.push({ k: 'militia', name: 'Militia', cost: 3, n: 2, skin: 'ally', ut: 'sword', hp: 45 + R.lvl * 9, dmg: 4.5 + R.lvl * .9, sub: 'Two village swords' });
  if (BANNERS.filter(b => R.banners[b.k]).length >= 2) out.push({ k: 'bowmen', name: 'Bowmen', cost: 3, n: 2, skin: 'bow', ut: 'archer', hp: 30 + R.lvl * 6, dmg: 4.5 + R.lvl * .9, sub: 'Two archers from your villages' });
  if (R.potions > 0) out.push({ k: 'potion', name: 'Potion', cost: 2, spell: 1, sub: 'Heals your fighters nearby' });
  return out;
}
function cbStart(id) {
  if (G.cb || G.over) return; const foes = cbFoes(id); if (!foes.length) return;
  if (id[0] !== 'w') meet(id, 1); closeTalk(); if (typeof closeMap === 'function' && G.mapOpen) closeMap();
  const R = G.run, lv = R.lvl || 1, deck = cbCards();
  const spec = o => ({ t: o.t, max: o.max * (o.elite ? .6 : 1.5), dmg: (o.dmg || o.T.dmg) * (o.elite ? .65 : .8) * (o.t === 'brute' ? .5 : 1), elite: o.elite, skin: o.skin, sk: o.sk, spdK: o.spdK, cdK: o.cdK, xp: o.T.xp || 4, name: o.ename || o.rname });
  const eq = foes.map(spec), extra = foes.filter(o => !o.elite && o.t !== 'brute').slice(0, Math.ceil(foes.length * .6)).map(spec);
  const B = G.cb = {
    id, t: 0, left: 180, crg: 5, ecrg: 1, eT: 1.5, free: 2, units: [], shots: [], fx: [], texts: [], sel: -1, drag: null, over: 0,
    eq: eq.concat(extra), total: eq.length + extra.length, foes, deck, cyc: deck.map((c, i) => i), hand: [], down: {},
    base: [{ side: 0, x: 62, y: FH / 2, hp: 320 + 45 * lv, max: 320 + 45 * lv, cd: 1, dmg: 6 + lv * 1.5 }, { side: 1, x: FW - 62, y: FH / 2, hp: 260 + 35 * lv + 15 * foes.length, max: 260 + 35 * lv + 15 * foes.length, cd: 1, dmg: 4 + lv * .8 }],
    gold: 0, xp: 0, elite: foes.some(o => o.elite),
  };
  cbDeal(B); SFX.horn(); B.texts.push({ x: FW / 2, y: FH / 2 - 20, v: 'Battle!', t: 1.4, c: '#ffe08a', big: 2 });
}
function cbDeal(B) { // keep up to four cards in hand, in the order they cycle
  while (B.hand.length < 4) {
    const i = B.cyc.findIndex(ci => !B.hand.includes(ci) && !(B.deck[ci].uniq && (B.down[ci] > B.t || B.units.some(u => u.card === ci && !u.dead))) && !(B.deck[ci].k === 'potion' && G.run.potions <= 0));
    if (i < 0) break; const ci = B.cyc.splice(i, 1)[0]; B.cyc.push(ci); B.hand.push(ci);
  }
}
function cbUnit(B, side, x, y, s) {
  const T = UT[s.t] || UT[s.ut] || UT.sword, sk = (s.sk || 1) * (s.big ? 1.45 : 1.3);
  const u = { side, x, y, T, t: s.t || s.ut, skin: s.skin, hp: s.hp || s.max, max: s.hp || s.max, dmg: s.dmg, sk, elite: s.elite, face: side ? -1 : 1, mv: 0, atk: 0, hit: 0, dead: 0, deadT: 1, cd: .6 + Math.random() * .4,
    spd: (30 + T.spd * .32) * (s.spdK || 1), cdK: s.cdK || 1, reach: T.shot ? Math.min(150, T.reach * .8) : (T.reach || 24) + 8, card: s.card, name: s.name, ab: s.ab, ut: s.ut || s.t, chg: 0, chgMax: s.ab ? (s.big ? 70 : 50) : 0, xp: s.xp || 0, lane: y < FH / 2 ? 0 : 1 };
  B.units.push(u); for (let i = 0; i < 10; i++) B.fx.push({ x: x + rnd(-14, 14), y: y - rnd(0, 30), vy: -rnd(20, 60), t: rnd(.3, .7), c: side ? '#ff9a7a' : '#bfe3ff' });
  return u;
}
function cbPlay(B, ci, x, y) {
  const c = B.deck[ci]; if (!c || B.crg < c.cost || B.over) return false;
  x = clamp(x, 40, ZONE); y = clamp(y, 40, FH - 18);
  if (c.k === 'potion') {
    if (G.run.potions <= 0) return false; G.run.potions--; SFX.potion();
    let n = 0; for (const u of B.units) if (!u.dead && u.side === 0 && Math.hypot(u.x - x, u.y - y) < 110) { u.hp = Math.min(u.max, u.hp + u.max * .5); n++; B.texts.push({ x: u.x, y: u.y - 50, v: '+heal', t: .9, c: '#ff8fb0' }); }
    for (let i = 0; i < 20; i++) B.fx.push({ x: x + rnd(-90, 90), y: y + rnd(-50, 50), vy: -rnd(20, 50), t: rnd(.4, .9), c: '#ff8fb0' });
  } else {
    const n = c.n || 1; for (let i = 0; i < n; i++) cbUnit(B, 0, x + (i ? -16 : 0), y + (n > 1 ? (i ? 14 : -14) : 0), Object.assign({}, c, { card: c.uniq ? ci : -1 }));
    SFX.block && SFX.block();
  }
  B.crg -= c.cost; B.hand.splice(B.hand.indexOf(ci), 1); B.sel = -1; cbDeal(B); return true;
}
// ---------- the fight itself ----------
function cbTarget(B, u) {
  let best = null, bd = (u.reach + 150) ** 2;
  for (const o of B.units) { if (o.dead || o.side === u.side) continue; const d = (o.x - u.x) ** 2 + ((o.y - u.y) * 1.4) ** 2; if (d < bd) { bd = d; best = o; } }
  return best || B.base[1 - u.side];
}
function cbHurt(B, o, d, from, shot) {
  if (o.dead || o.hp <= 0) return;
  if (o.T && o.T.guard && shot && from && (from.x < o.x) === (o.face < 0)) { d *= .4; if (Math.random() < .3) B.texts.push({ x: o.x, y: o.y - 46, v: 'Blocked', t: .6, c: '#cfd7e2' }); }
  d = Math.max(1, Math.round(d)); o.hp -= d; o.hit = .12;
  B.texts.push({ x: o.x + rnd(-6, 6), y: o.y - (o.T ? 40 * o.sk : 70), v: d, t: .7, c: o.side ? '#fff' : '#ff8a7a' });
  if (from && from.chgMax && !from.dead) from.chg = Math.min(from.chgMax, from.chg + d);
  if (o.hp <= 0) {
    if (o.T) { o.dead = 1; o.deadT = 1; if (o.side === 1) { B.xp += o.xp; B.gold += 2 + Math.floor(Math.random() * 3) + (o.elite ? 12 : 0); } else if (o.card !== undefined && o.card >= 0) B.down[o.card] = B.t + 7; }
    else cbEnd(B, o.side === 1);
  }
}
function cbAbility(B, u) {
  if (!u || u.dead || u.chg < u.chgMax || B.over) return;
  u.chg = 0; SFX.crit(); cam.shake = .25; const foes = B.units.filter(o => !o.dead && o.side !== u.side);
  const hitAll = (r, k, stun) => { for (const o of foes) if (Math.hypot(o.x - u.x, (o.y - u.y) * 1.3) < r) { cbHurt(B, o, u.dmg * k, null); if (stun) o.stun = stun; o.x += (o.x > u.x ? 1 : -1) * 18; } if (Math.abs(B.base[1].x - u.x) < r + 30 && Math.abs(B.base[1].y - u.y) < 90) cbHurt(B, B.base[1], u.dmg * k * .6, null); };
  const ring = (r, c) => { for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; B.fx.push({ x: u.x + Math.cos(a) * r, y: u.y - 10 + Math.sin(a) * r * .5, vy: -30, t: .6, c }); } };
  const ranged = u.T.shot;
  if (u.ut === 'mage' || (ranged && u.T.splash)) { hitAll(110, 2.6, 1.6); ring(110, '#b9a7ff'); }
  else if (ranged) { for (const o of foes) if (Math.hypot(o.x - u.x, o.y - u.y) < 300) B.shots.push({ x: u.x, y: u.y - 30, to: o, dmg: u.dmg * 2.2, side: u.side, spd: 520, from: u, ab: 1 }); ring(40, '#ffe08a'); }
  else { hitAll(85, 3, .9); ring(85, '#ffe08a'); }
  B.texts.push({ x: u.x, y: u.y - 70, v: u.ab || 'Strike', t: 1, c: '#ffe08a', big: 1 });
}
function cbUpdate(dt) {
  const B = G.cb; G.t += dt; cam.shake = Math.max(0, cam.shake - dt);
  for (const f of B.fx) { f.t -= dt; f.y += (f.vy || 0) * dt; } B.fx = B.fx.filter(f => f.t > 0);
  for (const x of B.texts) { x.t -= dt; x.y -= 26 * dt; } B.texts = B.texts.filter(x => x.t > 0);
  if (B.over) { B.overT = (B.overT || 0) + dt; for (const u of B.units) if (u.dead) u.deadT -= dt; return; }
  B.t += dt; B.left -= dt;
  if (B.left <= 0) { B.left = 0; cbEnd(B, true, 'time'); return; }
  B.crg = Math.min(10, B.crg + dt / 2.5);
  if (B.hand.length < 4) cbDeal(B);
  // the raiders send their fighters across
  B.ecrg = Math.min(10, B.ecrg + dt / 2.6); B.eT -= dt;
  if (B.eq.length && B.eT <= 0) {
    const s = B.eq[0], c = (CBCOST[s.t] || 2) + (s.elite ? 1 : 0);
    if (B.ecrg >= c || B.free > 0) {
      B.eq.shift(); if (B.free > 0) B.free--; else B.ecrg -= c;
      const mine = [0, 0]; for (const u of B.units) if (!u.dead && u.side === 0) mine[u.y < FH / 2 ? 0 : 1]++;
      const ln = mine[0] === mine[1] ? (Math.random() < .5 ? 0 : 1) : mine[0] > mine[1] ? 0 : 1;
      cbUnit(B, 1, FW - 120 + rnd(-15, 15), LANES[ln] + rnd(-18, 18), s); B.eT = B.free > 0 ? .6 : 1.2;
    }
  }
  // fighters
  for (const u of B.units) {
    if (u.dead) { u.deadT -= dt; continue; }
    u.hit = Math.max(0, u.hit - dt); u.atk = Math.max(0, u.atk - dt); u.cd -= dt;
    if (u.stun > 0) { u.stun -= dt; u.mv = 0; continue; }
    const tg = cbTarget(B, u), base = !tg.T, tr = base ? 50 : 0, dx = tg.x - u.x, dy = tg.y - u.y, d = Math.hypot(dx, dy) - tr;
    if (Math.abs(dx) > 2) u.face = dx > 0 ? 1 : -1;
    if (d > u.reach) { u.mv = 1; const k = u.spd * dt / Math.max(1, Math.hypot(dx, dy)); u.x += dx * k; u.y += dy * k * (base ? .5 : 1); }
    else { u.mv = 0; if (u.cd <= 0) { u.cd = (u.T.cd || 1) * u.cdK; u.atk = .25;
      if (u.T.shot) B.shots.push({ x: u.x + u.face * 10, y: u.y - 28, to: tg, dmg: u.dmg, side: u.side, spd: u.T.lob ? 260 : 420, splash: u.T.splash, from: u, lob: u.T.lob });
      else cbHurt(B, tg, u.dmg, u); } }
  }
  // keep fighters from standing inside each other
  const L = B.units.filter(u => !u.dead);
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; if (d < 20) { const p = (20 - d) / 2 / d; a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p; } }
  for (const u of L) { u.x = clamp(u.x, 20, FW - 20); u.y = clamp(u.y, 30, FH - 10); }
  // the banner and the camp shoot at anyone close
  for (const b of B.base) { b.cd -= dt; if (b.cd > 0 || b.hp <= 0) continue; let best = null, bd = 185; for (const o of B.units) { if (o.dead || o.side === b.side) continue; const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < bd) { bd = d; best = o; } } if (best) { b.cd = 1.1; B.shots.push({ x: b.x, y: b.y - 60, to: best, dmg: b.dmg, side: b.side, spd: 460, from: b }); } }
  for (const s of B.shots) {
    const tx = s.to.x, ty = s.to.y - (s.to.T ? 20 : 40), dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
    if (d < s.spd * dt + 4) { s.done = 1;
      if (s.splash) { for (const o of B.units) if (!o.dead && o.side !== s.side && Math.hypot(o.x - tx, o.y - s.to.y) < s.splash) cbHurt(B, o, s.dmg, s.from, 1); if (!s.to.T) cbHurt(B, s.to, s.dmg, s.from, 1); for (let i = 0; i < 10; i++) B.fx.push({ x: tx + rnd(-s.splash, s.splash) * .6, y: ty + rnd(-10, 10), vy: -40, t: .4, c: '#ffb066' }); }
      else if (!s.to.dead) cbHurt(B, s.to, s.dmg, s.from, 1);
    } else { s.x += dx / d * s.spd * dt; s.y += dy / d * s.spd * dt; }
  }
  B.shots = B.shots.filter(s => !s.done && !(s.to.dead && !s.splash));
  B.units = B.units.filter(u => !u.dead || u.deadT > 0);
  if (!B.eq.length && !B.units.some(u => !u.dead && u.side === 1)) cbEnd(B, true, 'beaten');
}
// ---------- winning and losing ----------
function cbEnd(B, won, how) {
  if (B.over) return; B.over = won ? 1 : 2; B.how = how || (won ? 'camp' : 'banner');
  const R = G.run, h = G.hero, me = B.units.find(u => u.card !== undefined && u.card >= 0 && B.deck[u.card].k === 'hero');
  if (won) {
    SFX.level(); B.gold += 3 + R.lvl * 2; if (B.how === 'camp') B.gold = Math.round(B.gold * 1.5);
    B.res = [B.how === 'camp' ? 'You brought down their camp.' : B.how === 'time' ? 'The raiders lose heart and run.' : 'Every raider is beaten.', '+' + B.gold + ' gold   +' + (B.xp + 10) + ' xp'];
    if (B.elite) B.res.push('Their champion dropped some gear.');
  } else { SFX.hurt(); B.lost = Math.floor(R.gold * .1); B.res = ['Your banner fell. You fall back to recover.', B.lost ? 'You drop ' + B.lost + ' gold on the way.' : 'You keep everything you carry.']; }
  B.heroHp = me ? clamp(me.hp / me.max, .3, 1) : 1;
}
function cbFinish() {
  const B = G.cb, R = G.run, h = G.hero; if (!B) return; G.cb = null; G.cbCool = G.t + 4;
  if (B.over === 1) {
    for (const o of B.foes) { o.dead = 1; o.deadT = 0; o.hp = 0; }
    if (B.id[0] !== 'w') meet(B.id, 2);
    R.gold += B.gold; gainXp(B.xp + 10); if (B.elite) pickUp({ k: 'gear', v: rollGear(1) });
    h.hp = Math.max(h.hp, Math.round(h.max * B.heroHp)); if (!(typeof tellCamp === 'function' && tellCamp())) say('Victory. The road is clear.', 2.5);
  } else {
    R.gold -= B.lost; let to = { x: START.x, y: START.y }, bd = 1e9;
    for (const b of BANNERS) if (R.banners[b.k]) { const d = Math.hypot(b.x - h.x, b.y - h.y); if (d < bd) { bd = d; to = b; } }
    h.x = to.x + 40; h.y = to.y + 70; h.hp = Math.max(h.hp, Math.round(h.max * .6)); cam.x = h.x; cam.y = h.y;
    for (const u of G.units) if (u.side === 0 && !u.hero) { u.x = h.x + rnd(-50, 50); u.y = h.y + rnd(20, 60); u.down = 0; u.hp = Math.max(u.hp, u.max * .6); }
    for (const o of B.foes) { if (B.id[0] === 'w') { o.dead = 1; o.deadT = 0; continue; } o.hp = o.max; o.chase = 0; if (o.home) { o.x = o.home.x + rnd(-30, 30); o.y = o.home.y + rnd(-20, 20); } }
    if (B.id[0] !== 'w') G.met[B.id] = 0;
    say('You fall back to ' + (to.n || 'your village') + ' to recover. The raiders are still out there.', 4);
  }
  saveRun();
}
// ---------- drawing ----------
function cbLayout() {
  const top = SAFE.t + 40, tray = 92, bot = H - SAFE.b - tray, z = Math.min((W - SAFE.l - SAFE.r - 8) / FW, (bot - top) / FH);
  return { top, bot, tray, z, ox: W / 2 - FW * z / 2, oy: (top + bot) / 2 - FH * z / 2 };
}
const cbToField = (L, x, y) => ({ x: (x - L.ox) / L.z, y: (y - L.oy) / L.z });
function cbDraw() {
  const B = G.cb, L = cbLayout(), z0 = Z, c0 = { x: cam.x, y: cam.y };
  scr(); cx.fillStyle = '#2d3320'; cx.fillRect(0, 0, W, H);
  Z = L.z; cam.x = FW / 2 + (W / 2 - (L.ox + FW * L.z / 2)) / Z; cam.y = FH / 2 + (H / 2 - (L.oy + FH * L.z / 2)) / Z; cam.shake = 0;
  // the field
  at(0, 0); cx.fillStyle = TEX ? TEX.grass : '#6b7a3a'; cx.fillRect(-40, -30, FW + 80, FH + 60);
  cx.fillStyle = 'rgba(0,0,0,.18)'; cx.fillRect(-40, -30, FW + 80, 26); cx.fillRect(-40, FH + 4, FW + 80, 30);
  for (const y of LANES) { cx.strokeStyle = 'rgba(60,40,15,.18)'; cx.lineWidth = 44; cx.beginPath(); cx.moveTo(60, y + 8); cx.lineTo(FW - 60, y + 8); cx.stroke(); cx.strokeStyle = TEX ? TEX.road : '#8a7550'; cx.lineWidth = 36; cx.stroke(); }
  if (B.sel >= 0 || B.drag) { cx.fillStyle = 'rgba(120,190,255,' + (.12 + Math.sin(G.t * 5) * .04) + ')'; cx.fillRect(0, 0, ZONE, FH); cx.strokeStyle = 'rgba(160,210,255,.6)'; cx.setLineDash([8, 6]); cx.lineWidth = 2; cx.strokeRect(2, 2, ZONE - 4, FH - 4); cx.setLineDash([]); }
  // bases and fighters, back to front
  const list = [];
  const bb = B.base[0], eb = B.base[1];
  list.push({ y: bb.y, d: () => { at(bb.x, bb.y); cx.fillStyle = 'rgba(0,0,0,.28)'; ell(cx, 0, 0, 26, 8); if (bb.hp > 0) { if (!(NB.banner && NB.banner.ok && (cx.save(), cx.scale(.27, .27), cx.drawImage(NB.banner.img, -67, -349), cx.restore(), 1))) { cx.fillStyle = '#5a3d22'; cx.fillRect(-2, -80, 4, 80); cx.fillStyle = '#3d7bd1'; cx.fillRect(2, -78, 30, 24); } } else if (NB.banner_down && NB.banner_down.ok) { cx.save(); cx.scale(.21, .21); cx.drawImage(NB.banner_down.img, -210, -150); cx.restore(); } } });
  list.push({ y: eb.y, d: () => { at(eb.x, eb.y + 20); if (eb.hp > 0) { nImg('camp', 0) || bImg('camp', 0); } else { nImg('burnedcamp') || bImg('rubble', 2); } } });
  for (const u of B.units) list.push({ y: u.y - (u.dead ? 1000 : 0), d: () => { drawSprite(u); if (!u.dead && u.chgMax && u.side === 0) { at(u.x, u.y); const f = u.chg / u.chgMax; cx.strokeStyle = f >= 1 ? 'rgba(255,214,90,' + (.6 + Math.sin(G.t * 8) * .3) + ')' : 'rgba(255,214,90,.35)'; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(0, 0, 16, 6, 0, -Math.PI / 2, -Math.PI / 2 + TAU * f); cx.stroke(); } } });
  list.sort((a, b) => a.y - b.y); for (const o of list) o.d();
  for (const s of B.shots) { at(s.x, s.y); cx.fillStyle = s.ab ? '#ffe08a' : s.side ? '#ffb38a' : '#e9f2ff'; if (s.lob) circ(cx, 0, 0, 4); else { const a = Math.atan2(s.to.y - s.y, s.to.x - s.x); cx.rotate(a); cx.fillRect(-9, -1, 18, 2); } }
  for (const f of B.fx) { at(f.x, f.y); cx.globalAlpha = clamp(f.t * 2, 0, 1); cx.fillStyle = f.c; circ(cx, 0, 0, 2.2); cx.globalAlpha = 1; }
  // health bars over fighters and bases
  for (const u of B.units) if (!u.dead && u.hp < u.max) hpBar(sx(u.x), sy(u.y) - 44 * u.sk * Z, 26, u.hp / u.max, u.side ? '#e0503c' : '#5fd06a');
  hpBar(sx(bb.x), sy(bb.y) - 104 * Z, 60, Math.max(0, bb.hp) / bb.max, '#5fa8ff'); hpBar(sx(eb.x), sy(eb.y) - 96 * Z, 60, Math.max(0, eb.hp) / eb.max, '#e0503c');
  for (const x of B.texts) { scr(); cx.globalAlpha = clamp(x.t * 2, 0, 1); cx.font = (x.big ? '800 ' + (x.big > 1 ? 30 : 16) : '700 12') + 'px -apple-system, sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 3; cx.strokeStyle = 'rgba(0,0,0,.6)'; cx.strokeText(x.v, sx(x.x), sy(x.y)); cx.fillStyle = x.c; cx.fillText(x.v, sx(x.x), sy(x.y)); cx.globalAlpha = 1; }
  Z = z0; cam.x = c0.x; cam.y = c0.y;
  cbHud(B, L);
}
function cbPortrait(skin, x, y, w, h) { // the top of a character's standing frame, cropped to a card
  const A = A2[skin]; if (!A || !A.ok) return; const [fx, fy, fw, fh] = A.fr[0], ch = fw * h / w;
  cx.save(); cx.beginPath(); cx.rect(x, y, w, h); cx.clip(); cx.drawImage(A.img, fx, fy, fw, Math.min(fh, ch), x, y, w, Math.min(h, fh * w / fw)); cx.restore();
}
function cbHud(B, L) {
  scr(); const tl = Math.ceil(B.left), ts = Math.floor(tl / 60) + ':' + String(tl % 60).padStart(2, '0');
  // top bar: retreat, timer, raiders left
  cx.font = '700 15px -apple-system, sans-serif'; cx.textAlign = 'center';
  cx.fillStyle = 'rgba(20,14,6,.78)'; rr(cx, W / 2 - 46, SAFE.t + 6, 92, 28, 10); cx.fillStyle = B.left < 30 ? '#ff9a7a' : '#fff6dc'; cx.fillText(ts, W / 2, SAFE.t + 26);
  const left = B.eq.length + B.units.filter(u => !u.dead && u.side === 1).length;
  cx.font = '600 12px -apple-system, sans-serif'; cx.fillStyle = 'rgba(20,14,6,.7)'; rr(cx, W - SAFE.r - 150, SAFE.t + 8, 140, 24, 9); cx.fillStyle = '#ffd0c0'; cx.fillText('Raiders left: ' + left + ' of ' + B.total, W - SAFE.r - 80, SAFE.t + 25);
  BTN.cbRet = { x: SAFE.l + 10, y: SAFE.t + 8, w: 84, h: 24 }; cx.fillStyle = 'rgba(20,14,6,.7)'; rr(cx, BTN.cbRet.x, BTN.cbRet.y, 84, 24, 9); cx.fillStyle = '#f2e6cc'; cx.fillText('Retreat', BTN.cbRet.x + 42, BTN.cbRet.y + 17);
  // the tray: ability chips, courage, cards
  const ty = H - SAFE.b - L.tray, x0 = SAFE.l + 8;
  cx.fillStyle = 'rgba(18,14,8,.86)'; cx.fillRect(0, ty - 4, W, L.tray + SAFE.b + 4);
  BTN.cbAb = []; let ax = x0 + 24;
  for (const u of B.units) { if (u.dead || u.side || !u.chgMax) continue; const f = u.chg / u.chgMax, full = f >= 1, y = ty + 30;
    cx.fillStyle = '#2a2418'; circ(cx, ax, y, 22); cx.save(); cx.beginPath(); cx.arc(ax, y, 19, 0, TAU); cx.clip(); cbPortrait(u.skin, ax - 19, y - 19, 38, 46); cx.restore();
    cx.strokeStyle = 'rgba(255,255,255,.15)'; cx.lineWidth = 4; cx.beginPath(); cx.arc(ax, y, 22, 0, TAU); cx.stroke();
    cx.strokeStyle = full ? 'rgba(255,214,90,' + (.7 + Math.sin(G.t * 8) * .3) + ')' : '#c9a24a'; cx.beginPath(); cx.arc(ax, y, 22, -Math.PI / 2, -Math.PI / 2 + TAU * f); cx.stroke();
    cx.font = '700 10px -apple-system, sans-serif'; cx.fillStyle = full ? '#ffe08a' : '#a89a7a'; cx.fillText(full ? u.ab : Math.round(f * 100) + '%', ax, y + 36);
    BTN.cbAb.push({ x: ax, y, r: 24, u }); ax += 54; if (ax > W * .3) break; }
  const cw = 58, chh = 70, gap = 8, cx0 = Math.max(ax + 6, W / 2 - (4 * (cw + gap)) / 2 - 20), cy0 = ty + 18;
  // courage bar
  const bw = 4 * (cw + gap) - gap, by = ty + 11;
  cx.fillStyle = '#20162c'; rr(cx, cx0, by - 10, bw, 9, 4); cx.fillStyle = '#b05cff'; rr(cx, cx0, by - 10, bw * B.crg / 10, 9, 4);
  for (let i = 1; i < 10; i++) { cx.fillStyle = 'rgba(0,0,0,.45)'; cx.fillRect(cx0 + bw * i / 10, by - 10, 1, 9); }
  cx.font = '800 13px -apple-system, sans-serif'; cx.fillStyle = '#e8d2ff'; cx.textAlign = 'right'; cx.fillText('Courage ' + Math.floor(B.crg), cx0 - 6, by - 1); cx.textAlign = 'center';
  BTN.cbCards = [];
  B.hand.forEach((ci, i) => {
    const c = B.deck[ci], x = cx0 + i * (cw + gap), sel = B.sel === ci || (B.drag && B.drag.ci === ci), y = cy0 - (sel ? 8 : 0), can = B.crg >= c.cost;
    cx.fillStyle = sel ? '#f3d27a' : '#7a6440'; rr(cx, x - 2, y - 2, cw + 4, chh + 4, 9);
    cx.fillStyle = c.spell ? '#3b2a44' : c.uniq ? '#2c3a52' : '#3c3424'; rr(cx, x, y, cw, chh, 8);
    if (c.spell) { cx.save(); cx.translate(x + cw / 2, y + 30); drawIcon(ICON.potion, 40) || (cx.fillStyle = '#e04a6a', circ(cx, 0, 0, 14)); cx.restore(); }
    else cbPortrait(c.skin, x + 4, y + 4, cw - 8, 50);
    cx.fillStyle = 'rgba(0,0,0,.55)'; cx.fillRect(x, y + chh - 20, cw, 20);
    cx.font = '700 10px -apple-system, sans-serif'; cx.fillStyle = '#fff6dc'; cx.fillText(c.name + (c.n > 1 ? ' x' + c.n : ''), x + cw / 2, y + chh - 7, cw - 4);
    cx.fillStyle = '#b05cff'; circ(cx, x + 9, y + 9, 10); cx.font = '800 12px -apple-system, sans-serif'; cx.fillStyle = '#fff'; cx.fillText(c.cost, x + 9, y + 13);
    if (!can) { cx.fillStyle = 'rgba(0,0,0,.55)'; rr(cx, x, y + chh * (B.crg % 1 && B.crg < c.cost ? B.crg / c.cost : 0), cw, chh * (1 - B.crg / c.cost), 8); }
    BTN.cbCards.push({ x, y, w: cw, h: chh, ci });
  });
  // what comes next
  const nx = cx0 + 4 * (cw + gap) + 4, nci = B.cyc.find(ci => !B.hand.includes(ci) && !(B.deck[ci].uniq && (B.down[ci] > B.t || B.units.some(u => u.card === ci && !u.dead))));
  if (nci !== undefined && nx + 40 < W - SAFE.r) { const c = B.deck[nci]; cx.font = '600 10px -apple-system, sans-serif'; cx.fillStyle = '#a89a7a'; cx.fillText('Next', nx + 20, cy0 + 8); cx.globalAlpha = .75; cx.fillStyle = '#3c3424'; rr(cx, nx, cy0 + 14, 40, 50, 6); if (c.spell) { cx.save(); cx.translate(nx + 20, cy0 + 38); drawIcon(ICON.potion, 28); cx.restore(); } else cbPortrait(c.skin, nx + 3, cy0 + 17, 34, 44); cx.globalAlpha = 1; }
  // a hint for the first battle
  if (!G.run.tips.cb && B.t < 12 && !B.over) { cx.font = '600 13px -apple-system, sans-serif'; cx.fillStyle = 'rgba(20,14,6,.8)'; const msg = 'Tap a card, then tap the blue area to send them in. Bring down the raiders\' camp.'; const tw = cx.measureText(msg).width; rr(cx, W / 2 - tw / 2 - 12, SAFE.t + 42, tw + 24, 26, 9); cx.fillStyle = '#fff6dc'; cx.fillText(msg, W / 2, SAFE.t + 60); }
  else if (B.t >= 12) G.run.tips.cb = 1;
  if (B.over) cbResult(B);
}
function cbResult(B) {
  scr(); const a = clamp((B.overT || 0) * 2, 0, 1); cx.globalAlpha = a; cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillRect(0, 0, W, H);
  const w = Math.min(420, W - 40), h = 150 + B.res.length * 4, x = W / 2 - w / 2, y = H / 2 - h / 2;
  cx.fillStyle = 'rgba(40,28,8,.95)'; rr(cx, x, y, w, h, 16); cx.strokeStyle = B.over === 1 ? '#f3d27a' : '#a0786a'; cx.lineWidth = 2; cx.stroke();
  cx.textAlign = 'center'; cx.font = '800 26px Georgia, serif'; cx.fillStyle = B.over === 1 ? '#ffe08a' : '#ffb8a8'; cx.fillText(B.over === 1 ? 'Victory' : 'Fall back', W / 2, y + 40);
  cx.font = '500 14px -apple-system, sans-serif'; cx.fillStyle = '#f2e6cc'; B.res.forEach((t, i) => cx.fillText(t, W / 2, y + 72 + i * 22, w - 30));
  cx.font = '600 13px -apple-system, sans-serif'; cx.fillStyle = '#c9b98f'; if ((B.overT || 0) > .6) cx.fillText('Tap to continue', W / 2, y + h - 16);
  cx.globalAlpha = 1;
}
// ---------- touch ----------
function cbDown(e) {
  const B = G.cb, x = e.clientX, y = e.clientY, L = cbLayout();
  if (B.over) { if ((B.overT || 0) > .6) cbFinish(); return; }
  if (inBox(BTN.cbRet, x, y)) { talk([{ who: HN(), sp: HSP(), text: 'Fall back! We will come back for them.' }], [{ label: 'Retreat', sub: 'Lose a little gold, keep everything else', act: () => { cbEnd(B, false, 'retreat'); B.overT = 1; } }, { label: 'Keep fighting', act: () => {} }]); return; }
  for (const b of BTN.cbAb || []) if (Math.hypot(x - b.x, y - b.y) < b.r + 6) { cbAbility(B, b.u); return; }
  for (const c of BTN.cbCards || []) if (inBox(c, x, y)) { B.sel = B.sel === c.ci ? -1 : c.ci; B.drag = { ci: c.ci, id: e.pointerId, x, y, moved: 0 }; return; }
  const f = cbToField(L, x, y);
  if (f.y > -20 && f.y < FH + 20) {
    // tapping your own hero or companion fires their ability when it is ready
    const u = B.units.find(o => !o.dead && !o.side && o.chgMax && o.chg >= o.chgMax && Math.hypot(o.x - f.x, o.y - 20 - f.y) < 30); if (u) { cbAbility(B, u); return; }
    if (B.sel >= 0) { if (f.x <= ZONE + 30) cbPlay(B, B.sel, f.x, f.y); else B.texts.push({ x: f.x, y: f.y, v: 'Too far. Use the blue area', t: 1, c: '#ffd0c0' }); }
  }
}
function cbMove(e) { const B = G.cb, D = B && B.drag; if (!D || e.pointerId !== D.id) return; D.x = e.clientX; D.y = e.clientY; }
function cbUp(e) {
  const B = G.cb, D = B && B.drag; if (!D || e.pointerId !== D.id) return; B.drag = null;
  const L = cbLayout(), f = cbToField(L, e.clientX, e.clientY);
  if (e.clientY < H - SAFE.b - L.tray - 12 && f.x >= 0 && f.x <= ZONE + 30 && f.y > -10 && f.y < FH + 10) cbPlay(B, D.ci, f.x, f.y); // dragged a card onto the field
}
