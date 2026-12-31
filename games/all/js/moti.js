'use strict';
/* 11. Mushtari Moti: a chain of gem marbles rolls along a track towards the "Kaala Ghar". The Jupiter cannon shoots
   marbles into the chain; 3 or more of one colour pop. Gaps pull shut when the two ends match (chain combos).
   Power marbles: BIJLI (lightning shot), BAM (blast), ULTA (chain rolls back), DHEEMA (slow), RANG (any-colour shot).
   35 levels in 5 places (Clifton, Thar, Hunza, Mangrove, Raat ka Shehar), 3 stars each, level map. All drawn in code. */
(() => {
  const GEM = [
    { n: 'Yaqoot', c: ['#ff9aa8', '#c81e40', '#4a0818'] }, { n: 'Zamurrad', c: ['#9ef0bc', '#14965a', '#083d22'] },
    { n: 'Neelam', c: ['#a8c8f8', '#2456c0', '#0a1f58'] }, { n: 'Pukhraj', c: ['#fff0a8', '#e0a010', '#6a3e00'] },
    { n: 'Jamuni', c: ['#dcbcf8', '#8040c8', '#2e0c58'] }, { n: 'Feroza', c: ['#b0f4f6', '#14a4b4', '#04484f'] }];
  const THEMES = [
    { n: 'Clifton', sub: 'Samandar kinare', a: '#f4dca8', b: '#e2b770', groove: '#b8894a', ui: '#1d8fd6' },
    { n: 'Thar', sub: 'Registan', a: '#ffc27a', b: '#e0803a', groove: '#9c4f1e', ui: '#e0702a' },
    { n: 'Hunza', sub: 'Pahaar aur khubani', a: '#9be08a', b: '#4fa860', groove: '#2f6b3c', ui: '#2e9e5a' },
    { n: 'Mangrove', sub: 'Hare jungle ka paani', a: '#3fc2b0', b: '#13756f', groove: '#0b4a46', ui: '#13968a' },
    { n: 'Raat ka Shehar', sub: 'Roshniyon wali raat', a: '#28306e', b: '#0b0f2e', groove: '#05071a', ui: '#6a4cff' }];
  const NL = 35, PER = 7, POW = ['bijli', 'bam', 'ulta', 'dheema', 'rang'];
  const POWNAME = { bijli: 'BIJLI!', bam: 'BAM!', ulta: 'ULTA!', dheema: 'DHEEMA', rang: 'RANG!' };
  const POWLVL = { dheema: 3, bam: 5, ulta: 7, bijli: 9, rang: 11 };
  let mode = 'map', L = 1, pendingL = 0, D = 28, STEP = 2, PX = null, PY = null, PLEN = 0, cx = 0, cy = 0, bg = null, bgKey = '';
  let balls = [], shots = [], beams = [], spawned = 0, total = 0, ncol = 3, speed = 30, lastCol = -1, runLeft = 0;
  let ammo = 0, nextA = 0, special = '', aim = -Math.PI / 2, aiming = null, recoil = 0, swapT = 0, t = 0;
  let slowT = 0, revT = 0, rush = true, maxHead = 0, maxCombo = 0, dangerT = 0, introT = 0, ended = false, endT = 0, suck = false, bonus = 0;
  let mapY = 0, mapV = 0, mapDown = null, lvScore = 0, tut = 0;
  const stars = () => { const s = store.get('moti_stars', []); return Array.isArray(s) ? s : []; };
  const unlocked = n => n === 1 || (stars()[n - 2] || 0) > 0;

  /* ---------- sprites ---------- */
  const spr = { k: '', g: [], shine: null };
  function sprites() {
    const k = D + ':' + DPR; if (spr.k === k) return spr; spr.k = k;
    const S = Math.ceil(D * DPR), r = S / 2 - 1;
    spr.g = GEM.map(gm => { const cv = mkCanvas(S, S), c = cv.getContext('2d'), [l, m, d] = gm.c;
      const g = c.createRadialGradient(S * .38, S * .34, r * .1, S / 2, S / 2, r); g.addColorStop(0, l); g.addColorStop(.55, m); g.addColorStop(1, d);
      c.fillStyle = g; c.beginPath(); c.arc(S / 2, S / 2, r, 0, TAU); c.fill();
      // brilliant cut seen from above: an octagon table, 8 star facets and 16 girdle facets, each shaded by its angle to the light (top-left)
      const cx = S / 2, cy = S / 2, P = (a, k) => [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k], L = a => Math.cos(a + 2.3); // light from the upper left
      const fac = (pts, lum) => { c.fillStyle = lum > 0 ? `rgba(255,255,255,${lum * .34})` : `rgba(0,0,0,${-lum * .3})`; c.beginPath(); pts.forEach((q, j) => j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill(); };
      for (let i = 0; i < 16; i++) { const a = (i + .5) * TAU / 16; fac([P(a - TAU / 32, .97), P(a + TAU / 32, .97), P(a + (i % 2 ? -1 : 1) * TAU / 32, .62)], L(a) * (i % 2 ? .8 : -.6)); } // girdle facets
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; fac([P(a - TAU / 16, .52), P(a + TAU / 16, .52), P(a, .78)], L(a) * .9); } // star facets
      fac(Array.from({ length: 8 }, (_, i) => P(i * TAU / 8 + TAU / 16, .52)), .25); // table
      c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = Math.max(.7, S * .015); c.beginPath(); for (let i = 0; i <= 8; i++) { const q = P(i * TAU / 8 + TAU / 16, .52); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.stroke();
      for (let i = 0; i < 8; i++) { const q0 = P(i * TAU / 8 + TAU / 16, .52), q1 = P(i * TAU / 8 + TAU / 16, .97); c.beginPath(); c.moveTo(q0[0], q0[1]); c.lineTo(q1[0], q1[1]); c.stroke(); } // the spokes keep the rolling visible
      const rim = c.createRadialGradient(cx, cy, r * .8, cx, cy, r); rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = rim; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
      return cv; });
    const cv = mkCanvas(S, S), c = cv.getContext('2d');
    const g = c.createRadialGradient(S * .34, S * .28, 0, S * .34, S * .28, r * .55); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(S * .36, S * .3, r * .42, r * .3, -.6, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = Math.max(1, S * .04); c.beginPath(); c.arc(S / 2, S / 2, r - c.lineWidth / 2, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = Math.max(1, S * .03); c.beginPath(); c.arc(S / 2, S / 2, r * .82, .3, 1.3); c.stroke();
    spr.shine = cv; return spr;
  }

  /* ---------- level paths ---------- */
  function area() { const y0 = MG.top + 6, h = H - MG.bottom - 8 - y0; return { x0: 0, y0, w: W, h }; }
  function shape(n, mir) {
    let pts = [], can = [.5, .5]; const N = 260;
    if (n === 0) { for (let i = 0; i <= N; i++) { const u = i / N, a = -Math.PI / 2 - .9 + u * 1.75 * TAU, r = .5 - u * .28; pts.push([.5 + r * Math.cos(a), .5 + r * Math.sin(a)]); } }
    else if (n === 1) { const rows = [.02, .19, .36, .53, .7]; rows.forEach((y, i) => { const ev = i % 2 === 0; pts.push([i === 0 ? -.04 : ev ? .03 : .97, y]); pts.push([i === 4 ? .62 : ev ? .97 : .03, y]); }); can = [.5, .9]; }
    else if (n === 2) { pts = [[1.04, .02], [.02, .02], [.02, .98], [.98, .98], [.98, .2], [.2, .2], [.2, .8], [.8, .8], [.8, .38], [.42, .38]]; can = [.5, .6]; }
    else if (n === 3) { for (let i = 0; i <= N; i++) { const u = i / N; pts.push([.5 + .47 * Math.sin(u * Math.PI * 6 - Math.PI / 2 * 0), .01 + u * .7]); } pts.unshift([-.05, .01]); can = [.5, .9]; }
    else { for (let i = 0; i <= N; i++) { const u = i / N, a = Math.PI + u * 2 * TAU, rx = .49 - u * .3, ry = .37 - u * .24; pts.push([.5 + rx * Math.cos(a), .38 + ry * Math.sin(a)]); } can = [.5, .86]; }
    if (mir) { pts = pts.map(p => [1 - p[0], p[1]]); can = [1 - can[0], can[1]]; }
    return { pts, can };
  }
  function chaikin(p, it) { for (let k = 0; k < it; k++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } q.push(p[p.length - 1]); p = q; } return p; }
  function buildPath() {
    const A = area(), m = D * .8, sh = shape((L - 1) % 5, Math.floor((L - 1) / 5) % 2 === 1);
    const map = p => [A.x0 + m + p[0] * (A.w - 2 * m), A.y0 + m + p[1] * (A.h - 2 * m)];
    let p = sh.pts.map(map); p = chaikin(p, (L - 1) % 5 === 1 || (L - 1) % 5 === 2 ? 5 : 1);
    const out = []; let acc = 0; out.push(p[0]);
    for (let i = 1; i < p.length; i++) { let [x0, y0] = p[i - 1]; const [x1, y1] = p[i]; let seg = Math.hypot(x1 - x0, y1 - y0), u = 0;
      while (acc + seg - u >= STEP) { u += STEP - acc; acc = 0; const k = u / seg; out.push([x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]); } acc += seg - u; }
    PX = new Float32Array(out.length); PY = new Float32Array(out.length); out.forEach((q, i) => { PX[i] = q[0]; PY[i] = q[1]; });
    PLEN = (out.length - 1) * STEP; [cx, cy] = map(sh.can); bgKey = '';
  }
  function pos(s, o) { const f = clamp(s / STEP, 0, PX.length - 1.001), i = Math.floor(f), k = f - i; o.x = PX[i] + (PX[i + 1] - PX[i]) * k; o.y = PY[i] + (PY[i + 1] - PY[i]) * k; o.tx = PX[i + 1] - PX[i]; o.ty = PY[i + 1] - PY[i]; return o; }
  const P = { x: 0, y: 0, tx: 0, ty: 0 }, Q = { x: 0, y: 0, tx: 0, ty: 0 };

  /* ---------- background (cached per level and size) ---------- */
  function scene(c, th, w, h, seed) {
    let sd = seed; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const T = THEMES[th], g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, T.a); g.addColorStop(1, T.b); c.fillStyle = g; c.fillRect(0, 0, w, h);
    if (th === 0) { // Clifton: sea at the top, wet sand, shells and starfish
      const sg = c.createLinearGradient(0, 0, 0, h * .22); sg.addColorStop(0, '#1d7fc9'); sg.addColorStop(1, '#5cc8e8'); c.fillStyle = sg; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * .16);
      for (let x = w; x >= 0; x -= 20) c.lineTo(x, h * .16 + Math.sin(x * .05) * 8); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= w; x += 20) c.lineTo(x, h * .16 + Math.sin(x * .05) * 8); c.stroke();
      for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(120,80,30,${.08 + R() * .1})`; c.beginPath(); c.arc(R() * w, h * .2 + R() * h * .8, 1 + R() * 2, 0, TAU); c.fill(); }
      for (let i = 0; i < 9; i++) { const x = R() * w, y = h * .25 + R() * h * .72, s = 6 + R() * 6; c.fillStyle = i % 2 ? '#ff9a6a' : '#fff0dc'; c.beginPath();
        if (i % 2) { for (let k = 0; k < 10; k++) { const a = k * TAU / 10 - Math.PI / 2, rr2 = k % 2 ? s * .4 : s; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } } else c.ellipse(x, y, s, s * .7, R() * 3, 0, TAU); c.fill(); }
    } else if (th === 1) { // Thar: dunes
      for (let i = 0; i < 7; i++) { const y = h * (.1 + i * .14); c.fillStyle = `rgba(${i % 2 ? '255,210,140' : '200,100,40'},.22)`; c.beginPath(); c.moveTo(0, y + 30); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x * .012 + i * 2) * 26); c.lineTo(w, h); c.lineTo(0, h); c.fill(); }
      for (let i = 0; i < 6; i++) { const x = R() * w, y = h * .2 + R() * h * .75; c.fillStyle = '#3f8f3a'; rr(c, x - 3, y - 18, 6, 22, 3); c.fill(); rr(c, x - 11, y - 12, 5, 10, 2.5); c.fill(); rr(c, x + 6, y - 15, 5, 9, 2.5); c.fill(); }
      c.fillStyle = 'rgba(255,240,180,.8)'; c.beginPath(); c.arc(w * .82, h * .07, 22, 0, TAU); c.fill();
    } else if (th === 2) { // Hunza: snowy peaks, meadow, apricot blossom
      c.fillStyle = '#6d7fa8'; c.beginPath(); c.moveTo(0, h * .2); [[.15, .05], [.3, .17], [.5, .02], [.68, .16], [.85, .06], [1, .18]].forEach(p => c.lineTo(p[0] * w, p[1] * h)); c.lineTo(w, h * .24); c.lineTo(0, h * .24); c.fill();
      c.fillStyle = '#fff'; [[.15, .05], [.5, .02], [.85, .06]].forEach(p => { c.beginPath(); c.moveTo(p[0] * w, p[1] * h); c.lineTo(p[0] * w - 22, p[1] * h + 26); c.lineTo(p[0] * w + 22, p[1] * h + 26); c.fill(); });
      for (let i = 0; i < 7; i++) { const x = R() * w, y = h * .3 + R() * h * .66; c.fillStyle = '#7a4a2a'; c.fillRect(x - 2, y, 4, 14); for (let k = 0; k < 9; k++) { c.fillStyle = k % 3 ? '#ffd6e6' : '#ffffff'; c.beginPath(); c.arc(x + (R() - .5) * 26, y - 4 + (R() - .5) * 16, 5, 0, TAU); c.fill(); } }
      for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(30,100,40,${.15 + R() * .2})`; c.fillRect(R() * w, h * .25 + R() * h * .75, 2, 6); }
    } else if (th === 3) { // Mangrove: water ripples, roots, leaves
      for (let i = 0; i < 30; i++) { c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; c.beginPath(); c.ellipse(R() * w, R() * h, 10 + R() * 30, 4 + R() * 8, 0, 0, TAU); c.stroke(); }
      for (let i = 0; i < 8; i++) { const x = R() * w, y = R() * h; c.strokeStyle = '#5a3a1e'; c.lineWidth = 4; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (k - 1.5) * 12, y + 10, x + (k - 1.5) * 18, y + 28); c.stroke(); }
        for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#2fa04a' : '#1f7a38'; c.beginPath(); c.ellipse(x + Math.cos(k) * 14, y - 8 + Math.sin(k) * 9, 11, 5, k, 0, TAU); c.fill(); } }
      for (let i = 0; i < 5; i++) { const x = R() * w, y = R() * h; c.fillStyle = '#3fbf5a'; c.beginPath(); c.arc(x, y, 12, .4, TAU - .4); c.lineTo(x, y); c.fill(); c.fillStyle = '#ffb3d1'; c.beginPath(); c.arc(x + 4, y - 3, 4, 0, TAU); c.fill(); }
    } else { // night city: stars, skyline with lit windows, road glow
      for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,255,255,${.3 + R() * .6})`; c.fillRect(R() * w, R() * h, 1.6, 1.6); }
      let x = 0; while (x < w) { const bw = 26 + R() * 34, bh = 50 + R() * 110; c.fillStyle = '#141a48'; c.fillRect(x, h * .26 - bh, bw, bh);
        for (let yy = h * .26 - bh + 6; yy < h * .26 - 6; yy += 10) for (let xx = x + 4; xx < x + bw - 6; xx += 8) if (R() < .45) { c.fillStyle = R() < .5 ? '#ffd36e' : '#7fd8ff'; c.fillRect(xx, yy, 4, 5); } x += bw + 3; }
      c.fillStyle = '#ffd36e'; c.beginPath(); c.arc(w * .85, h * .05, 14, 0, TAU); c.fill(); c.fillStyle = THEMES[4].a; c.beginPath(); c.arc(w * .85 + 6, h * .05 - 4, 12, 0, TAU); c.fill();
      for (let i = 0; i < 12; i++) { c.fillStyle = `rgba(${i % 2 ? '255,90,200' : '90,200,255'},.08)`; c.beginPath(); c.arc(R() * w, h * .3 + R() * h * .7, 30 + R() * 40, 0, TAU); c.fill(); }
    }
  }
  function buildBg() {
    const k = W + ':' + H + ':' + DPR + ':' + L; if (bgKey === k && bg) return; bgKey = k;
    bg = mkCanvas(W * DPR, H * DPR); const c = bg.getContext('2d'); c.scale(DPR, DPR); const th = Math.floor((L - 1) / PER), T = THEMES[th];
    scene(c, th, W, H, 1000 + L * 77);
    const line = () => { c.beginPath(); c.moveTo(PX[0], PY[0]); for (let i = 1; i < PX.length; i += 2) c.lineTo(PX[i], PY[i]); c.lineTo(PX[PX.length - 1], PY[PY.length - 1]); };
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = D * 1.42; c.save(); c.translate(0, 3); line(); c.stroke(); c.restore();
    c.strokeStyle = T.groove; c.lineWidth = D * 1.34; line(); c.stroke();
    c.strokeStyle = shade(T.groove, -.35); c.lineWidth = D * 1.06; line(); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; c.setLineDash([2, 10]); line(); c.stroke(); c.setLineDash([]);
    // start tunnel
    c.fillStyle = shade(T.groove, -.5); c.beginPath(); c.arc(PX[0], PY[0], D * .85, 0, TAU); c.fill(); c.strokeStyle = shade(T.groove, .3); c.lineWidth = 4; c.stroke();
  }

  /* ---------- chain ---------- */
  function newColor() {
    if (runLeft > 0 && lastCol >= 0) { runLeft--; return lastCol; }
    let c; do c = rint(0, ncol - 1); while (c === lastCol && ncol > 1 && Math.random() < .7); lastCol = c; runLeft = rint(0, 2); return c;
  }
  function newBall(s) {
    const b = { c: newColor(), s, g: 1, rot: 0, pw: '', ins: false, fx: 0, fy: 0, ft: 1, pv: 0, cb: 0 };
    const av = POW.filter(p => L >= POWLVL[p]);
    if (av.length && spawned > 6 && Math.random() < 1 / 20 && !balls.slice(0, 6).some(o => o.pw)) b.pw = pick(av);
    spawned++; return b;
  }
  const need = (a, b) => D * (a.g + b.g) / 2;
  const touching = i => i > 0 && balls[i].s - balls[i - 1].s <= need(balls[i - 1], balls[i]) + 1.2;
  function colorsIn() { const s = new Set(); balls.forEach(b => s.add(b.c)); return s; }
  function reload(first) {
    const cs = [...colorsIn()]; const any = () => cs.length ? pick(cs) : rint(0, ncol - 1);
    if (first) { ammo = any(); nextA = any(); return; }
    ammo = nextA; nextA = any(); if (cs.length && !cs.includes(ammo)) ammo = any();
  }
  function fixAmmo() { const cs = colorsIn(); if (!cs.size) return; if (!cs.has(ammo)) ammo = pick([...cs]); if (!cs.has(nextA)) nextA = pick([...cs]); }

  function check(i, combo) {
    if (i < 0 || i >= balls.length) return false;
    const col = balls[i].c; let a = i, b = i;
    while (a > 0 && balls[a - 1].c === col && touching(a)) a--;
    while (b < balls.length - 1 && balls[b + 1].c === col && touching(b + 1)) b++;
    const n = b - a + 1; if (n < 3) return false;
    const removed = balls.slice(a, b + 1); let sx = 0, sy = 0; const pw = [];
    removed.forEach(o => { pos(o.s, P); sx += P.x; sy += P.y; const cc = GEM[o.c].c; MG.parts.burst(P.x, P.y, 7, [cc[0], cc[1], '#fff'], 240, { shape: 3, r: rnd(2.5, 5), spin: 8, life: .7, g: 120 }); if (o.pw) pw.push([o.pw, P.x, P.y, o.s]); });
    balls.splice(a, n); sx /= n; sy /= n;
    const pts = n * 10 * (combo + 1) + (n > 3 ? (n - 3) * 20 : 0); MG.add(pts); lvScore += pts; maxCombo = Math.max(maxCombo, combo);
    const word = combo >= 3 ? 'MUSHTARI COMBO!' : combo === 2 ? 'ZABARDAST!' : combo === 1 ? 'SHABAASH! x2' : n >= 5 ? 'KAMAAL!' : '';
    MG.pop((word ? word + ' ' : '') + '+' + pts, combo ? '#ffd75a' : '#fff', combo ? 30 : 22);
    SFX.combo(combo * 2 + n - 3); AU.noise(.12, .2, 6000, 1, 'highpass'); if (combo || n >= 5) MG.shake(4 + combo * 2); MG.vibrate(15);
    // the front part now waits; if the colours either side of the gap match it pulls back (combo + 1)
    if (a < balls.length) balls[a].cb = combo + 1;
    pw.forEach(p => power(p[0], p[1], p[2], p[3]));
    fixAmmo(); return true;
  }
  function power(p, x, y, s) {
    MG.pop(POWNAME[p], '#7ff5ff', 30);
    if (p === 'bam') { AU.noise(.45, .6, 280, .7, 'lowpass'); AU.tone(90, .4, 'sine', .5, 40); MG.shake(10); MG.vibrate(40);
      MG.parts.burst(x, y, 40, ['#ffd75a', '#ff7a1a', '#fff'], 380, { r: rnd(3, 6), life: .6, g: 0, drag: 2 }); beams.push({ ring: 1, x, y, t: 0 });
      let k = 0; for (let i = balls.length - 1; i >= 0; i--) { pos(balls[i].s, Q); if (Math.hypot(Q.x - x, Q.y - y) < D * 2.6 && balls[i].s >= 0) { balls.splice(i, 1); k++; } }
      if (k) { MG.add(k * 10); lvScore += k * 10; } }
    else if (p === 'ulta') { revT = 2.6; AU.tone(800, .5, 'sawtooth', .14, 260); }
    else if (p === 'dheema') { slowT = 7; AU.tone(500, .7, 'sine', .25, 200); }
    else if (p === 'bijli') { special = 'bijli'; AU.noise(.3, .3, 2500, 1, 'bandpass', 0, 6000); }
    else if (p === 'rang') { special = 'rang'; [523, 659, 784, 1047, 1319].forEach((f, i) => AU.pluck(f, .2, .18, i * .05)); }
    fixAmmo();
  }

  /* ---------- shooting ---------- */
  function fire() {
    if (ended || introT > 0) return;
    if (shots.length >= 2) return;
    const ca = Math.cos(aim), sa = Math.sin(aim), R = D * 1.2;
    recoil = 1; MG.vibrate(8);
    if (special === 'bijli') { special = ''; zap(ca, sa); return; }
    shots.push({ x: cx + ca * R, y: cy + sa * R, vx: ca * 1050, vy: sa * 1050, c: ammo, wild: special === 'rang' });
    special = ''; AU.tone(520, .08, 'triangle', .22, 980); AU.noise(.08, .12, 1800, 1.2);
    reload(false);
  }
  function zap(ca, sa) {
    const pts = [[cx, cy]]; let k = 0;
    for (let d = D; d < Math.hypot(W, H); d += D * .5) { const x = cx + ca * d, y = cy + sa * d; pts.push([x + rnd(-6, 6), y + rnd(-6, 6)]);
      for (let i = balls.length - 1; i >= 0; i--) { if (balls[i].s < 0) continue; pos(balls[i].s, Q); if (Math.hypot(Q.x - x, Q.y - y) < D * .75) { MG.parts.burst(Q.x, Q.y, 8, ['#bff6ff', '#fff', '#7ff5ff'], 260, { r: 3, life: .5 }); balls.splice(i, 1); k++; } }
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) break; }
    beams.push({ pts, t: 0 }); AU.noise(.35, .45, 3000, .8, 'bandpass', 0, 8000); AU.tone(1200, .25, 'square', .1, 300); MG.shake(6);
    if (k) { MG.add(k * 15); lvScore += k * 15; MG.pop('BIJLI +' + k * 15, '#7ff5ff', 26); } fixAmmo();
  }
  function insertShot(sh, k) {
    pos(balls[k].s, P); const tl = Math.hypot(P.tx, P.ty) || 1, ahead = ((sh.x - P.x) * P.tx + (sh.y - P.y) * P.ty) / tl > 0;
    const idx = ahead ? k + 1 : k, s = balls[k].s + (ahead ? D * .5 : -D * .5);
    let c = sh.c;
    if (sh.wild) { const nb = [balls[k].c]; if (ahead && balls[k + 1]) nb.push(balls[k + 1].c); if (!ahead && balls[k - 1]) nb.push(balls[k - 1].c); c = nb[0]; }
    balls.splice(idx, 0, { c, s, g: .3, rot: balls[k].rot, pw: '', ins: true, fx: sh.x, fy: sh.y, ft: 0, pv: 0, cb: 0, wild: sh.wild });
    AU.knock(1100, .22); AU.knock(700, .12, .02);
  }

  /* ---------- level flow ---------- */
  function startLevel(n) {
    L = n; mode = 'game'; const A = area(); D = clamp(Math.round(Math.min(A.w * .068, A.h * .04)), 22, 34); buildPath(); sprites();
    balls = []; shots = []; beams = []; spawned = 0; lastCol = -1; runLeft = 0; special = ''; slowT = revT = 0; rush = true; maxHead = 0; maxCombo = 0; ended = false; endT = 0; suck = false; bonus = 0; lvScore = 0; introT = 1.6; dangerT = 0;
    total = Math.min(30 + n * 2, 96); ncol = n <= 3 ? 3 : n <= 10 ? 4 : n <= 22 ? 5 : 6; speed = (24 + n * .6) * D / 28;
    balls.push(newBall(0)); reload(true); aim = Math.atan2(PY[0] - cy, PX[0] - cx); MG.setScore(0);
    const th = THEMES[Math.floor((n - 1) / PER)]; MG.setInfo('Level ' + n + ' · ' + th.n);
    AU.tone(330, .2, 'triangle', .2, 660); AU.tone(495, .3, 'triangle', .16, 990, .12);
  }
  function finish(win) {
    if (ended) return; ended = true; endT = 0;
    if (win) {
      const head = maxHead, st = head < .7 ? 3 : head < .9 ? 2 : 1; bonus = Math.round((1 - head) * 1000 / 10) * 10; MG.add(bonus); lvScore += bonus;
      const s = stars(); s[L - 1] = Math.max(s[L - 1] || 0, st); store.set('moti_stars', s); MG.parts.confetti(140); SFX.cheer();
      MG.over({ win: true, title: 'Level Saaf!', sub: 'Level ' + L + ' · ' + THEMES[Math.floor((L - 1) / PER)].n, score: lvScore,
        lines: [['Sitare', '★'.repeat(st) + '☆'.repeat(3 - st)], ['Kaala Ghar se doori bonus', '+' + bonus], ['Sab se bara combo', maxCombo ? 'x' + (maxCombo + 1) : '-']],
        again: L < NL ? 'Agla Level ▶' : 'Level Map', againAct: 'moti_next', delay: 1300 });
    } else {
      AU.noise(1.2, .4, 1200, .8, 'lowpass', 0, 120); MG.shake(8);
      MG.over({ win: false, title: 'Moti Kaale Ghar mein!', sub: 'Level ' + L, score: lvScore, lines: [['Bache hue moti', total - spawned + balls.length], ['Tip', 'Rang milao, gap ke dono taraf ek rang = combo']], again: 'Phir koshish', againAct: 'moti_retry', delay: 900 });
    }
  }

  function update(dt) {
    t += dt; if (mode !== 'game') { if (!mapDown) { mapY += mapV * dt; mapV *= Math.pow(.04, dt); } clampMap(); return; }
    if (introT > 0) introT -= dt; recoil = Math.max(0, recoil - dt * 6); swapT = Math.max(0, swapT - dt * 5);
    for (const b of beams) b.t += dt; beams = beams.filter(b => b.t < (b.ring ? .5 : .3));
    if (ended) { endT += dt; if (suck) { for (const b of balls) b.s += 900 * dt; balls = balls.filter(b => b.s < PLEN); } return; }
    slowT = Math.max(0, slowT - dt); revT = Math.max(0, revT - dt);
    const head = balls.length ? balls[balls.length - 1].s / PLEN : 0; if (!rush) maxHead = Math.max(maxHead, head);
    if (rush && head > .3) rush = false;
    let v = speed * (rush ? 9 : 1) * (slowT > 0 ? .35 : 1) * (head > .85 ? .8 : 1); if (revT > 0) v = -speed * 1.6;
    // spawn at the start
    if (revT <= 0) while (spawned < total && (!balls.length || balls[0].s > 0)) balls.unshift(newBall(balls.length ? balls[0].s - D : 0));
    // grow inserted marbles; check them once full size
    for (let i = 0; i < balls.length; i++) { const b = balls[i]; if (b.g < 1) b.g = Math.min(1, b.g + dt * 7); if (b.ft < 1) b.ft = Math.min(1, b.ft + dt * 9); }
    // move: back segment is pushed (or pulled back by ULTA); everything ahead is shoved
    if (balls.length) {
      if (v >= 0) balls[0].s += v * dt;
      else { let j = 0; while (j + 1 < balls.length && touching(j + 1)) j++; for (let i = 0; i <= j; i++) balls[i].s = Math.max(balls[i].s + v * dt, i ? balls[i - 1].s + need(balls[i - 1], balls[i]) : 0); }
      for (let i = 1; i < balls.length; i++) { const nd = need(balls[i - 1], balls[i]); if (balls[i].s < balls[i - 1].s + nd) balls[i].s = balls[i - 1].s + nd; }
      // gaps: matching ends pull together
      for (let i = 1; i < balls.length; i++) {
        if (touching(i)) { balls[i].pv = 0; continue; }
        if (balls[i].c === balls[i - 1].c) { let j = i; while (j + 1 < balls.length && touching(j + 1)) j++;
          balls[i].pv = Math.min(1100, balls[i].pv + 2200 * dt); const mv = balls[i].pv * dt, nd = need(balls[i - 1], balls[i]), room = balls[i].s - (balls[i - 1].s + nd), m2 = Math.min(mv, room);
          for (let k = i; k <= j; k++) balls[k].s -= m2;
          if (m2 >= room - .01) { balls[i].pv = 0; AU.knock(900, .2); const cb = balls[i].cb || 1; if (!check(i, cb)) for (let k = i; k <= j && k < balls.length; k++) balls[k].cb = 0; break; }
        } else balls[i].pv = 0;
      }
      for (const b of balls) b.rot = b.s / (D / 2);
    }
    for (let i = 0; i < balls.length; i++) { const b = balls[i]; if (b.ins && b.g >= 1) { b.ins = false; if (!check(i, 0)) { if (b.wild) b.wild = false; } break; } }
    // shots
    for (const sh of shots) {
      const steps = Math.ceil(1050 * dt / (D * .3));
      for (let st = 0; st < steps && !sh.dead; st++) { sh.x += sh.vx * dt / steps; sh.y += sh.vy * dt / steps;
        for (let k = 0; k < balls.length; k++) { const b = balls[k]; if (b.s < 0 || b.ins) continue; pos(b.s, P); if ((P.x - sh.x) ** 2 + (P.y - sh.y) ** 2 < (D * .92) ** 2) { insertShot(sh, k); sh.dead = true; break; } } }
      if (sh.x < -40 || sh.y < -40 || sh.x > W + 40 || sh.y > H + 40) sh.dead = true;
    }
    shots = shots.filter(s => !s.dead);
    // danger and end
    if (head > .8 && balls.length) { dangerT -= dt; if (dangerT <= 0) { dangerT = .7 - (head - .8) * 2; AU.tone(68, .12, 'sine', .5, 48); AU.tone(62, .1, 'sine', .4, 44, .16); } }
    if (balls.length && balls[balls.length - 1].s >= PLEN - D * .2) { suck = true; finish(false); }
    else if (spawned >= total && !balls.length && !shots.length) finish(true);
    tut += dt;
  }

  /* ---------- drawing ---------- */
  function drawJup(c, x, y, r, rot) {
    c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
    const bands = ['#f3e2c4', '#e48c42', '#f6ead2', '#b5532a', '#eed6ae', '#d6762f', '#f0dcc0', '#c9693a'];
    bands.forEach((cl, i) => { c.fillStyle = cl; c.fillRect(-r, -r + i * r * 2 / bands.length, r * 2, r * 2 / bands.length + 1); });
    c.fillStyle = '#c0442a'; c.beginPath(); c.ellipse(r * .25, r * .3, r * .24, r * .13, 0, 0, TAU); c.fill();
    c.restore();
    const g = c.createRadialGradient(x - r * .4, y - r * .45, 1, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(40,10,0,.5)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  function drawBall(c, sp, col, x, y, rot, sc) {
    const s = D * sc; c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(sp.g[col], -s / 2, -s / 2, s, s); c.restore(); c.drawImage(sp.shine, x - s / 2, y - s / 2, s, s);
  }
  function powIcon(c, p, x, y, r) {
    c.save(); c.translate(x, y); c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.arc(0, 0, r * .62, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineWidth = r * .14; c.lineCap = 'round';
    if (p === 'bijli') { c.fillStyle = '#ffe14d'; c.beginPath(); c.moveTo(r * .1, -r * .5); c.lineTo(-r * .25, r * .05); c.lineTo(0, r * .05); c.lineTo(-r * .1, r * .5); c.lineTo(r * .28, -r * .08); c.lineTo(0, -r * .08); c.fill(); }
    else if (p === 'bam') { c.fillStyle = '#222'; c.beginPath(); c.arc(0, r * .08, r * .3, 0, TAU); c.fill(); c.strokeStyle = '#ffb02e'; c.beginPath(); c.moveTo(r * .15, -r * .2); c.quadraticCurveTo(r * .3, -r * .45, r * .4, -r * .4); c.stroke(); }
    else if (p === 'ulta') { c.beginPath(); c.arc(0, 0, r * .3, -.4, Math.PI * 1.3); c.stroke(); c.beginPath(); c.moveTo(r * .3, -r * .05); c.lineTo(r * .32, -r * .38); c.lineTo(r * .05, -r * .22); c.fill(); }
    else if (p === 'dheema') { c.fillStyle = '#9be08a'; c.beginPath(); c.ellipse(0, r * .05, r * .32, r * .22, 0, Math.PI, 0); c.fill(); c.beginPath(); c.arc(r * .35, r * .02, r * .1, 0, TAU); c.fill(); }
    else { ['#ff5f7a', '#ffd75a', '#5fd38a', '#5fa8ff'].forEach((cl, i) => { c.strokeStyle = cl; c.beginPath(); c.arc(0, r * .15, r * (.42 - i * .09), Math.PI, 0); c.stroke(); }); }
    c.restore();
  }
  function drawGame(c) {
    buildBg(); c.drawImage(bg, 0, 0, W, H); const sp = sprites(), th = THEMES[Math.floor((L - 1) / PER)];
    const head = balls.length ? balls[balls.length - 1].s / PLEN : 0, ex = PX[PX.length - 1], ey = PY[PY.length - 1];
    // Kaala Ghar (the end hole): a swirling dark well that glows red in danger
    const hr = D * 1.05, dg = head > .75 ? (head - .75) * 4 : 0;
    if (dg > 0) { const gg = c.createRadialGradient(ex, ey, hr * .5, ex, ey, hr * 2.6); gg.addColorStop(0, `rgba(255,40,60,${.5 * dg * (.6 + .4 * Math.sin(t * 9))})`); gg.addColorStop(1, 'rgba(255,40,60,0)'); c.fillStyle = gg; c.beginPath(); c.arc(ex, ey, hr * 2.6, 0, TAU); c.fill(); }
    const hg = c.createRadialGradient(ex, ey, 1, ex, ey, hr); hg.addColorStop(0, '#000'); hg.addColorStop(.7, '#1a0a2e'); hg.addColorStop(1, '#5a2a8a'); c.fillStyle = hg; c.beginPath(); c.arc(ex, ey, hr, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(190,140,255,.6)'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(ex, ey, hr * (.35 + i * .2), t * (2 + i) + i, t * (2 + i) + i + 2.2); c.stroke(); }
    c.strokeStyle = '#ffd75a'; c.lineWidth = 3; c.beginPath(); c.arc(ex, ey, hr, 0, TAU); c.stroke();
    // marbles
    for (let i = 0; i < balls.length; i++) { const b = balls[i]; if (b.s < 0) continue; pos(b.s, P); let x = P.x, y = P.y;
      if (b.ft < 1) { x = lerp(b.fx, x, b.ft); y = lerp(b.fy, y, b.ft); }
      const k = b.s > PLEN - D * 1.5 ? clamp((PLEN - b.s) / (D * 1.5), .3, 1) : 1;
      drawBall(c, sp, b.c, x, y, b.rot, b.g * k); if (b.pw) powIcon(c, b.pw, x, y, D * .5 * b.g);
      if (b.wild && b.ins) { c.strokeStyle = `hsl(${t * 400 % 360},90%,65%)`; c.lineWidth = 3; c.beginPath(); c.arc(x, y, D * .5 * b.g, 0, TAU); c.stroke(); } }
    // shots
    for (const sh of shots) { drawBall(c, sp, sh.c, sh.x, sh.y, t * 10, 1); if (sh.wild) { c.strokeStyle = `hsl(${t * 600 % 360},90%,65%)`; c.lineWidth = 3; c.beginPath(); c.arc(sh.x, sh.y, D * .55, 0, TAU); c.stroke(); } }
    // lightning and blasts
    for (const b of beams) { const k = 1 - b.t / (b.ring ? .5 : .3);
      if (b.ring) { c.strokeStyle = `rgba(255,200,80,${k})`; c.lineWidth = 6 * k + 1; c.beginPath(); c.arc(b.x, b.y, D * (1 + (1 - k) * 2.6), 0, TAU); c.stroke(); continue; }
      [['rgba(120,230,255,', 9], ['rgba(255,255,255,', 3]].forEach(([cl, lw]) => { c.strokeStyle = cl + k + ')'; c.lineWidth = lw; c.beginPath(); b.pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); }); }
    // aim guide
    const ca = Math.cos(aim), sa = Math.sin(aim);
    if (aiming && !ended) { const col = special === 'bijli' ? '#bff6ff' : special === 'rang' ? `hsl(${t * 400 % 360},90%,70%)` : GEM[ammo].c[0]; c.fillStyle = col;
      for (let d = D * 1.8; d < D * 11; d += D * .62) { c.globalAlpha = .75 * (1 - d / (D * 11)); c.beginPath(); c.arc(cx + ca * d, cy + sa * d, D * .1, 0, TAU); c.fill(); } c.globalAlpha = 1; }
    // Jupiter cannon: the planet turns to aim; current marble at the mouth, the next one behind
    const R = D * 1.15, rc = recoil * D * .18, px = cx - ca * rc, py = cy - sa * rc;
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(cx + 4, cy + 7, R * 1.05, R * .9, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,215,140,.75)'; c.lineWidth = 3; c.beginPath(); c.ellipse(px, py, R * 1.55, R * .42, aim + Math.PI / 2, Math.PI, TAU); c.stroke();
    drawJup(c, px, py, R, aim + Math.PI / 2);
    c.strokeStyle = 'rgba(255,215,140,.9)'; c.lineWidth = 3; c.beginPath(); c.ellipse(px, py, R * 1.55, R * .42, aim + Math.PI / 2, 0, Math.PI); c.stroke();
    const mx = px + ca * R * .62, my = py + sa * R * .62; c.fillStyle = 'rgba(20,8,0,.55)'; c.beginPath(); c.arc(mx, my, D * .6, 0, TAU); c.fill();
    if (!ended) { if (special === 'bijli') { c.fillStyle = '#bff6ff'; c.beginPath(); c.arc(mx, my, D * .5, 0, TAU); c.fill(); powIcon(c, 'bijli', mx, my, D * .55); }
      else { drawBall(c, sp, ammo, mx, my, 0, 1 - swapT * .4); if (special === 'rang') { c.strokeStyle = `hsl(${t * 500 % 360},90%,65%)`; c.lineWidth = 3; c.beginPath(); c.arc(mx, my, D * .58, 0, TAU); c.stroke(); } }
      const nx = px - ca * R * .55, ny = py - sa * R * .55; drawBall(c, sp, nextA, nx, ny, 0, .55 + swapT * .3); }
    // HUD: progress of marbles still to come, power timers, Map button
    const A = area(), bw = W - 120, by = A.y0 + 2; c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, 12, by, bw, 10, 5); c.fill();
    c.fillStyle = th.ui; rr(c, 12, by, Math.max(10, bw * (1 - spawned / total)), 10, 5); c.fill();
    c.fillStyle = 'rgba(255,60,80,.9)'; rr(c, 12 + bw * clamp(head, 0, 1) - 3, by - 3, 6, 16, 3); c.fill();
    UI.btn(c, 'moti_map', W - 98, by - 6, 86, 30, 'Map', { ghost: true, px: 14, r: 12 });
    let tx = 14; [[slowT, 'DHEEMA', '#9be08a'], [revT, 'ULTA', '#ffd75a']].forEach(([v, n, cl]) => { if (v > 0) { txt(c, n + ' ' + v.toFixed(0), tx, by + 26, 12, cl, 'left', 900); tx += 90; } });
    if (introT > 0) { const k = Math.min(1, introT * 1.5); c.globalAlpha = k; c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, W / 2 - 140, H * .4 - 40, 280, 84, 18); c.fill(); txt(c, 'Level ' + L, W / 2, H * .4 - 12, 30, '#ffd75a', 'center', 900); txt(c, th.n + ' · ' + th.sub, W / 2, H * .4 + 22, 15, '#fff', 'center', 800); c.globalAlpha = 1; }
    else if (L === 1 && tut < 7 && !ended) { c.globalAlpha = .7 + .3 * Math.sin(t * 4); txt(c, 'Ungli se nishana lo, chhoro to fire! Jupiter tap = moti badlo', W / 2, H - MG.bottom - 26, 13, '#fff', 'center', 900); c.globalAlpha = 1; }
  }

  /* ---------- level map ---------- */
  const NODE = 86, HEAD = 92;
  function nodeXY(i) { const th = Math.floor(i / PER); return { x: W / 2 + Math.sin(i * .95) * W * .27, y: MG.top + 20 + (th + 1) * HEAD + 30 + i * NODE - mapY }; }
  function mapH() { return MG.top + 20 + 5 * HEAD + NL * NODE + 40; }
  function clampMap() { mapY = clamp(mapY, 0, Math.max(0, mapH() - H)); }
  function drawMap(c) {
    const ss = stars(); c.fillStyle = '#10163a'; c.fillRect(0, 0, W, H);
    for (let th = 0; th < 5; th++) { const T = THEMES[th], y0 = MG.top + 20 + th * (HEAD + PER * NODE) - mapY, hgt = HEAD + PER * NODE; if (y0 > H || y0 + hgt < 0) continue;
      c.drawImage(band(th, hgt), 0, y0, W, hgt);
      c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, 18, y0 + 18, W - 36, 56, 16); c.fill(); txt(c, T.n, W / 2, y0 + 40, 24, '#ffd75a', 'center', 900); txt(c, T.sub + ' · Level ' + (th * PER + 1) + '-' + (th * PER + PER), W / 2, y0 + 62, 13, '#fff', 'center', 800); }
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 6; c.setLineDash([2, 12]); c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < NL; i++) { const p = nodeXY(i); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); } c.stroke(); c.setLineDash([]);
    let curN = 1; for (let i = 1; i <= NL; i++) if (unlocked(i)) curN = i;
    for (let i = 0; i < NL; i++) { const p = nodeXY(i); if (p.y < -60 || p.y > H + 60) continue; const n = i + 1, ok = unlocked(n), st = ss[i] || 0, isCur = n === curN, r = isCur ? 30 + Math.sin(t * 5) * 2 : 27;
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(p.x + 2, p.y + 5, r, 0, TAU); c.fill();
      if (ok) { const g = c.createRadialGradient(p.x - r * .3, p.y - r * .4, 2, p.x, p.y, r); g.addColorStop(0, isCur ? '#fff6b0' : '#ffe680'); g.addColorStop(1, isCur ? '#ff9a1a' : '#e8a800'); c.fillStyle = g; }
      else c.fillStyle = '#6a6f88';
      c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); c.strokeStyle = ok ? '#fff' : 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.stroke();
      if (ok) txt(c, '' + n, p.x, p.y + 1, 22, '#5a2a00', 'center', 900, false);
      else { c.fillStyle = '#2a2e44'; rr(c, p.x - 9, p.y - 3, 18, 14, 3); c.fill(); c.strokeStyle = '#2a2e44'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y - 4, 6, Math.PI, 0); c.stroke(); }
      for (let k = 0; k < 3; k++) star(c, p.x + (k - 1) * 18, p.y + r + 10 - (k === 1 ? 3 : 0), 8, k < st ? '#ffd75a' : 'rgba(0,0,0,.35)');
      if (isCur) { c.fillStyle = '#fff'; const by = p.y - r - 16 + Math.sin(t * 5) * 4; c.beginPath(); c.moveTo(p.x - 9, by - 10); c.lineTo(p.x + 9, by - 10); c.lineTo(p.x, by); c.fill(); } }
    const tot = ss.reduce((a, b) => a + (b || 0), 0); c.fillStyle = 'rgba(0,0,0,.55)'; rr(c, W / 2 - 80, MG.top + 4, 160, 30, 15); c.fill(); star(c, W / 2 - 52, MG.top + 19, 9, '#ffd75a'); txt(c, tot + ' / ' + NL * 3, W / 2 + 8, MG.top + 20, 16, '#fff', 'center', 900);
  }
  const bands = {}; function band(th, hgt) { const k = th + ':' + W + ':' + DPR; if (!bands[k]) { const cv = mkCanvas(W * DPR, hgt * DPR), c = cv.getContext('2d'); c.scale(DPR, DPR); scene(c, th, W, hgt, 500 + th * 31); bands[k] = cv; } return bands[k]; }
  function star(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }
  function showMap() { mode = 'map'; MG.setScore(0); const ss = stars(); let curN = 1; for (let i = 1; i <= NL; i++) if (unlocked(i)) curN = i; mapY = nodeXY(curN - 1).y + mapY - H * .45; mapV = 0; clampMap(); MG.setInfo('Level chuno'); }

  function start() { t = 0; const n = pendingL; pendingL = 0; if (n) startLevel(n); else if (QS.get('moti')) startLevel(+QS.get('moti')); else showMap(); }

  MG.register({
    id: 'moti', name: 'Mushtari Moti', sub: 'Jawahar moti, Jupiter top', grad: ['#ff9a3d', '#7a2cff'],
    music: { bpm: 112, key: 'A', scale: KAFI, prog: [0, 3, 4, 0], arp: [0, 4, 7, 4, 9, 7, 4, 2], mel: [7, null, 9, 7, 4, null, 2, 4, 7, null, 4, 2], wave: 'triangle', perc: true },
    howto: ['Moti ki zanjeer Kaale Ghar ki taraf lurhak rahi hai. Use pohanchne mat do!', 'Ungli se nishana lo aur chhoro: Jupiter top moti phenkti hai. 3 ya zyada ek rang ke milen to phoot jate hain.', 'Jupiter ko tap karo to agla moti aa jata hai. Gap ke dono taraf ek rang ho to zanjeer peeche khinchti hai: COMBO!', 'Taqat wale moti: BIJLI (seedhi roshni), BAM (dhamaka), ULTA (zanjeer peeche), DHEEMA (aahista), RANG (har rang se milta).'],
    start, update, draw(c) { if (mode === 'map') drawMap(c); else drawGame(c); },
    resize() { if (mode === 'game') { const keep = balls; buildPath(); sprites(); balls = keep; } },
    back() { if (mode === 'game' && !ended) { showMap(); return true; } return false; },
    onButton(id) { if (id === 'moti_map') showMap(); },
    onPanel(a) {
      if (a === 'moti_next') { hidePanel(); pendingL = L < NL ? L + 1 : 0; startGame(cur()); }
      else if (a === 'moti_retry') { hidePanel(); pendingL = L; startGame(cur()); }
    },
    down(x, y, id) {
      if (mode === 'map') { mapDown = { x, y, y0: mapY, id, t: performance.now(), ly: y, lt: performance.now() }; mapV = 0; return; }
      if (ended) return;
      if (Math.hypot(x - cx, y - cy) < D * 1.3) { if (special !== 'bijli') { const a = ammo; ammo = nextA; nextA = a; swapT = 1; AU.tone(660, .06, 'sine', .2, 990); } return; }
      aiming = { id }; aim = Math.atan2(y - cy, x - cx);
    },
    move(x, y, id) {
      if (mode === 'map') { if (mapDown && mapDown.id === id) { mapY = mapDown.y0 - (y - mapDown.y); const now = performance.now(), dtm = Math.max(1, now - mapDown.lt); mapV = -(y - mapDown.ly) / dtm * 1000; mapDown.ly = y; mapDown.lt = now; clampMap(); } return; }
      if (aiming && aiming.id === id) aim = Math.atan2(y - cy, x - cx);
    },
    up(x, y, id) {
      if (mode === 'map') { const md = mapDown; mapDown = null; if (!md || md.id !== id) return;
        if (Math.abs(y - md.y) < 12 && Math.abs(x - md.x) < 12) { mapV = 0; for (let i = 0; i < NL; i++) { const p = nodeXY(i); if (Math.hypot(x - p.x, y - p.y) < 36) { if (unlocked(i + 1)) { SFX.tap(); startLevel(i + 1); } else { SFX.bad(); MG.pop('Pehle pichla level saaf karo', '#fff', 18); } return; } } }
        return; }
      if (aiming && aiming.id === id) { aim = Math.atan2(y - cy, x - cx); aiming = null; fire(); }
    },
    preview(c, w, h, tt) {
      const sp0 = D; D = Math.round(Math.min(w, h) * .14); const sp = sprites();
      const path = u => [w * .5 + Math.cos(u) * w * .38, h * .55 + Math.sin(u) * h * .32];
      for (let i = 0; i < 12; i++) { const u = Math.PI * .9 + i * .36 - (tt * .25 % .36); const [x, y] = path(u); drawBall(c, sp, [0, 0, 2, 2, 2, 3, 1, 1, 4, 4, 5, 3][i], x, y, u * 3, .9); }
      const a = -Math.PI / 2 + Math.sin(tt) * .6; drawJup(c, w / 2, h * .6, D * 1.1, a + Math.PI / 2);
      drawBall(c, sp, 1, w / 2 + Math.cos(a) * D * .7, h * .6 + Math.sin(a) * D * .7, 0, .8); D = sp0;
    }
  });
  const cur = () => window.__mg.GAMES.find(g => g.id === 'moti');
  window.__moti = {
    s: () => ({ mode, L, balls: balls.length, spawned, total, head: balls.length ? +(balls[balls.length - 1].s / PLEN).toFixed(3) : 0, ended, ammo, nextA, special, cx, cy, D, plen: PLEN, colors: balls.map(b => b.c).join('') }),
    play: n => startLevel(n), aimAt: (x, y) => { aim = Math.atan2(y - cy, x - cx); },
    ball: i => { const b = balls[i]; pos(b.s, P); return { x: P.x, y: P.y, c: b.c, s: b.s }; },
    setChain: (cols, s0) => { balls = cols.map((c, i) => ({ c, s: s0 + i * D, g: 1, rot: 0, pw: '', ins: false, fx: 0, fy: 0, ft: 1, pv: 0, cb: 0 })); spawned = total; rush = false; },
    setAmmo: c => { ammo = c; }, power: p => power(p, cx, cy - 100, 0), clearAll: () => { balls = []; spawned = total; }, fail: () => { balls.forEach(b => b.s = PLEN); },
    stars, map: () => showMap(), mapNode: i => nodeXY(i), unlockAll: () => store.set('moti_stars', Array(NL - 1).fill(1))
  };
})();
