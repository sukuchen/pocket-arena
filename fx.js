/* Pocket Console shared effects: last played record, haptic taps, soft sounds, win confetti.
   Each game loads this with <script src="../fx.js" data-game="id"></script>. */
(function () {
  const me = document.currentScript;
  const game = me && me.dataset.game;
  const KEY_LAST = 'pocketLast', KEY_SOUND = 'pocketSound', KEY_BUZZ = 'pocketBuzz';
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  if (game) {
    const mark = () => set(KEY_LAST, JSON.stringify({ id: game, t: Date.now() }));
    mark();
    document.addEventListener('visibilitychange', () => { if (document.hidden) mark(); });
  }

  /* haptics: vibrate where it exists, and the iOS switch trick on iPhone */
  let sw = null;
  function buzz(ms) {
    if (get(KEY_BUZZ, 'on') === 'off') return;
    if (navigator.vibrate) { try { navigator.vibrate(ms || 8); } catch (e) {} return; }
    try {
      if (!sw) {
        sw = document.createElement('label');
        sw.setAttribute('aria-hidden', 'true');
        sw.style.cssText = 'position:fixed;left:-99px;top:-99px;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
        const i = document.createElement('input');
        i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1;
        sw.appendChild(i); document.body.appendChild(sw);
      }
      sw.click();
    } catch (e) {}
  }

  /* sounds */
  let ac = null;
  const soundOn = () => get(KEY_SOUND, 'on') !== 'off';
  function ctx() {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; try { ac = new A(); } catch (e) { return null; } }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  /* iPhone only allows sound to start inside a tap: unlock on the first real touch, then keep it awake */
  function unlock() {
    const a = ctx(); if (!a) return;
    try { const b = a.createBuffer(1, 1, 22050), s = a.createBufferSource(); s.buffer = b; s.connect(a.destination); s.start(0); } catch (e) {}
  }
  ['touchend', 'pointerup', 'click', 'keydown'].forEach(t => document.addEventListener(t, unlock, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ac && ac.state !== 'running') ac.resume().catch(() => {}); });
  function tone(f, t0, dur, vol, type, slide) {
    if (!soundOn()) return;
    const a = ctx(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), s = a.currentTime + t0;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, s); if (slide) o.frequency.exponentialRampToValueAtTime(slide, s + dur);
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(vol, s + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
    o.connect(g); g.connect(a.destination); o.start(s); o.stop(s + dur + 0.02);
  }
  function tick() { if (soundOn()) tone(880, 0, 0.06, 0.05, 'triangle'); }
  function jingle() {
    if (!soundOn()) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.32, 0.09, 'triangle'));
    tone(1319, 0.38, 0.5, 0.06, 'sine');
  }
  function sad() { if (soundOn()) [392, 330, 262].forEach((f, i) => tone(f, i * 0.14, 0.3, 0.07, 'triangle')); }

  /* confetti */
  function confetti(n) {
    const c = document.createElement('canvas');
    const W = innerWidth, H = innerHeight, d = Math.min(2, devicePixelRatio || 1);
    c.width = W * d; c.height = H * d;
    c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:99999';
    document.body.appendChild(c);
    const g = c.getContext('2d'); g.scale(d, d);
    const cols = ['#ffd23f', '#ff5d8f', '#5eead4', '#7aa7ff', '#b98cff', '#ff9d45', '#ffffff'];
    const P = [];
    for (let i = 0; i < (n || 140); i++) {
      const left = i % 2 === 0;
      P.push({ x: left ? -10 : W + 10, y: H * (0.55 + Math.random() * 0.35),
        vx: (left ? 1 : -1) * (4 + Math.random() * 9), vy: -(9 + Math.random() * 12),
        w: 6 + Math.random() * 7, h: 4 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
        c: cols[i % cols.length] });
    }
    let t = 0;
    (function step() {
      t++; g.clearRect(0, 0, W, H);
      for (const p of P) {
        p.vy += 0.32; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c;
        g.globalAlpha = Math.max(0, 1 - t / 170); g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 1); g.restore();
      }
      if (t < 170) requestAnimationFrame(step); else c.remove();
    })();
  }

  function win() { buzz(30); jingle(); confetti(); }

  /* light haptic on every button press, opt out with data-nofx on the page body */
  document.addEventListener('pointerdown', e => {
    if (document.body && document.body.hasAttribute('data-nofx')) return;
    const b = e.target.closest && e.target.closest('button,.tap');
    if (b && !b.disabled) buzz(6);
  }, { passive: true, capture: true });

  window.PFX = {
    buzz, tick, jingle, sad, confetti, win, tone, ctx,
    get sound() { return soundOn(); },
    set sound(v) { set(KEY_SOUND, v ? 'on' : 'off'); },
    get haptics() { return get(KEY_BUZZ, 'on') !== 'off'; },
    set haptics(v) { set(KEY_BUZZ, v ? 'on' : 'off'); }
  };
})();
