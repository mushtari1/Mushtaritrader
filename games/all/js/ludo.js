'use strict';
/* 8. Mushtari Ludo: classic public-domain Ludo rules on our own board (wooden frame, truck-art border).
   1 player vs 1-3 computer players, or pass-and-play for 2-4 people. Tokens hop square by square. */
(() => {
  const COL = [{ n: 'Laal', c: '#e8283c' }, { n: 'Hara', c: '#1fa85a' }, { n: 'Peela', c: '#f5b400' }, { n: 'Neela', c: '#2a6de0' }];
  // the 52-square track as [row, col], starting at Laal's start square and going clockwise
  const TRACK = []; (() => {
    const seg = (r0, c0, dr, dc, n) => { for (let i = 0; i < n; i++) TRACK.push([r0 + dr * i, c0 + dc * i]); };
    seg(6, 1, 0, 1, 5); seg(5, 6, -1, 0, 6); seg(0, 7, 0, 1, 2); seg(1, 8, 1, 0, 5); seg(6, 9, 0, 1, 6); seg(7, 14, 1, 0, 2);
    seg(8, 13, 0, -1, 5); seg(9, 8, 1, 0, 6); seg(14, 7, 0, -1, 2); seg(13, 6, -1, 0, 5); seg(8, 5, 0, -1, 6); seg(7, 0, -1, 0, 2);
  })();
  const START = [0, 13, 26, 39], SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
  const HOMECOL = [[1, 0, 1], [0, 1, 1], [1, 0, -1], [0, 1, -1]].map(([horiz, , dir], ci) => { const out = []; for (let i = 1; i <= 5; i++) { if (ci === 0) out.push([7, i]); if (ci === 1) out.push([i, 7]); if (ci === 2) out.push([7, 14 - i]); if (ci === 3) out.push([14 - i, 7]); } return out; });
  const YARD = [[0, 0], [0, 9], [9, 9], [9, 0]]; // [row, col] origin of each yard
  const FIN = [[7, 6.2], [6.2, 7], [7, 7.8], [7.8, 7]];
  let phase, mode, players, ti, dice, roll, rollT, sixes, cs, bx, by, boardC, movable, moving, aiT, msg, msgT, winner, setupN, setupMode, hopQ, lastRoll;
  function start() { phase = 'setup'; setupMode = store.get('ludo_mode', 'ai'); setupN = store.get('ludo_n', 1); MG.setInfo('Khel ka tareeqa chuno'); msgT = 0; dice = { v: 6, t: 0, rot: 0 }; layout(); }
  function begin() {
    store.set('ludo_mode', setupMode); store.set('ludo_n', setupN);
    let order; if (setupMode === 'ai') order = [[3, 1], [3, 0, 1], [3, 0, 1, 2]][setupN - 1]; else order = [[3, 1], [3, 0, 1], [3, 0, 1, 2]][setupN - 2];
    let aiNum = 0;
    players = order.map((c, i) => ({ c, ai: setupMode === 'ai' && i > 0, name: setupMode === 'ai' ? (i === 0 ? 'Aap' : 'Computer ' + (++aiNum)) : COL[c].n, toks: [0, 1, 2, 3].map(k => ({ p: -1, k, x: 0, y: 0, hop: 0 })) }));
    players.forEach(pl => pl.toks.forEach(t => { const q = xy(pl.c, t); t.x = q.x; t.y = q.y; }));
    ti = 0; phase = 'roll'; sixes = 0; movable = []; moving = null; aiT = .8; winner = null; hopQ = []; mode = setupMode;
    MG.setScore(0); info(); SFX.good();
  }
  function info() { if (!players) return; const pl = players[ti]; MG.setInfo(`Baari: ${pl.name}  ·  Ghar mein: ${pl.toks.filter(t => t.p === 56).length}/4`); }
  function layout() {
    const top = MG.top + 6; const s = Math.min((W - 6) / (1 + 1.1 / 15), H - top - 210 - MG.bottom); cs = s / 15; bx = (W - s) / 2; by = top + cs * .55 + 4;
    renderBoard();
  }
  const cxy = (r, c) => ({ x: bx + (c + .5) * cs, y: by + (r + .5) * cs });
  function xy(ci, t, rel) {
    const p = rel === undefined ? t.p : rel;
    if (p < 0) { const [r0, c0] = YARD[ci], k = t.k; return { x: bx + (c0 + 1.85 + (k % 2) * 2.3) * cs, y: by + (r0 + 1.85 + (k >> 1) * 2.3) * cs }; }
    if (p <= 50) { const [r, c] = TRACK[(START[ci] + p) % 52]; return cxy(r, c); }
    if (p <= 55) { const [r, c] = HOMECOL[ci][p - 51]; return cxy(r, c); }
    const [r, c] = FIN[ci]; const o = (t.k - 1.5) * cs * .28; const q = cxy(r, c); return { x: q.x + (ci % 2 ? o : 0), y: q.y + (ci % 2 ? 0 : o) };
  }
  function trackIdx(ci, p) { return p >= 0 && p <= 50 ? (START[ci] + p) % 52 : -1; }

  /* ---------- board art (rendered once per size) ---------- */
  function star(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.closePath(); c.fill(); }
  function renderBoard() {
    const S = cs * 15, pad = cs * .55; boardC = mkCanvas((S + pad * 2) * DPR, (S + pad * 2) * DPR); const c = boardC.getContext('2d'); c.scale(DPR, DPR); c.translate(pad, pad);
    // wooden frame with a truck-art triangle border
    const wg = c.createLinearGradient(-pad, -pad, S + pad, S + pad); wg.addColorStop(0, '#8a4a1e'); wg.addColorStop(.5, '#b8702e'); wg.addColorStop(1, '#6a3414'); c.fillStyle = wg; rr(c, -pad, -pad, S + pad * 2, S + pad * 2, pad * .9); c.fill();
    const tc = ['#ff2d55', '#ffd60a', '#22b46a', '#2d8cff', '#ff7a00', '#ff4fd8']; const n = 30, st = (S + pad) / n;
    for (let i = 0; i < n; i++) for (let side = 0; side < 4; side++) { c.save(); c.translate(S / 2, S / 2); c.rotate(side * Math.PI / 2); c.translate(-S / 2 - pad / 2 + i * st, -S / 2 - pad * .78); c.fillStyle = tc[(i + side) % 6]; c.beginPath(); c.moveTo(0, 0); c.lineTo(st, 0); c.lineTo(st / 2, pad * .5); c.fill(); c.restore(); }
    c.fillStyle = '#fff8ea'; rr(c, -2, -2, S + 4, S + 4, 6); c.fill();
    // yards
    YARD.forEach(([r0, c0], ci) => { const x = c0 * cs, y = r0 * cs, col = COL[ci].c;
      const g = c.createLinearGradient(x, y, x + cs * 6, y + cs * 6); g.addColorStop(0, shade(col, .15)); g.addColorStop(1, shade(col, -.2)); c.fillStyle = g; rr(c, x + 1, y + 1, cs * 6 - 2, cs * 6 - 2, cs * .5); c.fill();
      c.fillStyle = '#fff8ea'; rr(c, x + cs * .85, y + cs * .85, cs * 4.3, cs * 4.3, cs * .6); c.fill();
      c.strokeStyle = shade(col, -.1); c.lineWidth = 2; c.stroke();
      for (let k = 0; k < 4; k++) { const sx = x + (1.85 + (k % 2) * 2.3) * cs, sy = y + (1.85 + (k >> 1) * 2.3) * cs; c.fillStyle = shade(col, .55); c.beginPath(); c.arc(sx, sy, cs * .62, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = 2; c.stroke(); }
    });
    // track cells
    const cell = (r, cc, fill) => { c.fillStyle = fill || '#ffffff'; c.fillRect(cc * cs + .8, r * cs + .8, cs - 1.6, cs - 1.6); };
    TRACK.forEach(([r, cc], i) => { const owner = START.indexOf(i); cell(r, cc, owner >= 0 ? COL[owner].c : '#ffffff'); if (SAFE.has(i)) star(c, (cc + .5) * cs, (r + .5) * cs, cs * .32, owner >= 0 ? '#ffffff' : '#c9a227'); });
    HOMECOL.forEach((h, ci) => h.forEach(([r, cc]) => cell(r, cc, shade(COL[ci].c, .1))));
    c.strokeStyle = 'rgba(90,60,30,.25)'; c.lineWidth = 1; TRACK.concat(...HOMECOL).forEach(([r, cc]) => c.strokeRect(cc * cs + .8, r * cs + .8, cs - 1.6, cs - 1.6));
    // arrows into the home columns
    [[7, 0, 0], [0, 7, 1], [7, 14, 2], [14, 7, 3]].forEach(([r, cc, ci]) => { const q = { x: (cc + .5) * cs, y: (r + .5) * cs }; c.save(); c.translate(q.x, q.y); c.rotate([0, Math.PI / 2, Math.PI, -Math.PI / 2][ci]); c.fillStyle = COL[ci].c; c.beginPath(); c.moveTo(cs * .3, 0); c.lineTo(-cs * .2, -cs * .25); c.lineTo(-cs * .2, cs * .25); c.fill(); c.restore(); });
    // centre: four triangles and our emblem
    const m = 6 * cs, M = 9 * cs, mid = 7.5 * cs;
    [[m, m, m, M, 0], [m, m, M, m, 1], [M, m, M, M, 2], [m, M, M, M, 3]].forEach(([x1, y1, x2, y2, ci]) => { const g = c.createLinearGradient(mid, mid, (x1 + x2) / 2, (y1 + y2) / 2); g.addColorStop(0, shade(COL[ci].c, .3)); g.addColorStop(1, COL[ci].c); c.fillStyle = g; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(mid, mid); c.closePath(); c.fill(); });
    c.fillStyle = '#fff8ea'; c.beginPath(); c.arc(mid, mid, cs * .75, 0, TAU); c.fill(); c.strokeStyle = '#c9a227'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#7a2cff'; c.font = `900 italic ${cs * .9}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M', mid, mid + 1);
  }
  function token(c, x, y, col, r, glow, t) {
    if (glow) { const k = .5 + .5 * Math.sin(t * 8); c.strokeStyle = `rgba(255,255,255,${.6 + k * .4})`; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r * (1.25 + k * .15), 0, TAU); c.stroke(); c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r * (1.45 + k * .15), 0, TAU); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x + 1, y + r * .55, r * .95, r * .45, 0, 0, TAU); c.fill();
    c.fillStyle = shade(col, -.4); c.beginPath(); c.ellipse(x, y + r * .25, r * .95, r * .6, 0, 0, TAU); c.fill();
    const g = c.createRadialGradient(x - r * .35, y - r * .45, 1, x, y, r * 1.1); g.addColorStop(0, shade(col, .6)); g.addColorStop(.5, col); g.addColorStop(1, shade(col, -.35)); c.fillStyle = g; c.beginPath(); c.arc(x, y - r * .1, r * .9, 0, TAU); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, r * .16); c.beginPath(); c.arc(x, y - r * .1, r * .52, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(x - r * .3, y - r * .5, r * .25, r * .14, -.6, 0, TAU); c.fill();
  }
  /* ---------- pseudo-3D dice ---------- */
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  function dieFace(c, pts, v, col) { // pts: 4 corners of a face (parallelogram)
    c.fillStyle = col; c.beginPath(); pts.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; c.stroke();
    const [a, b, , d] = pts, ux = [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2], vx = [(d[0] - a[0]) / 2, (d[1] - a[1]) / 2], o = [a[0] + ux[0] + vx[0], a[1] + ux[1] + vx[1]];
    c.fillStyle = v === 1 ? '#e8283c' : '#2a2a3a';
    for (const [i, j] of PIPS[v]) { const x = o[0] + ux[0] * i * .55 + vx[0] * j * .55, y = o[1] + ux[1] * i * .55 + vx[1] * j * .55; c.beginPath(); c.ellipse(x, y, Math.hypot(...ux) * .17, Math.hypot(...vx) * .17, Math.atan2(ux[1], ux[0]), 0, TAU); c.fill(); }
  }
  function drawDice(c, x, y, s, v, ang, rolling, t) { // isometric cube; spins and bounces while rolling
    const bounce = rolling ? Math.abs(Math.sin(t * 16)) * s * .35 : 0;
    c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(x, y + s * 1.05, s * .9 * (1 - bounce / (s * 1.2)), s * .22, 0, 0, TAU); c.fill();
    c.save(); c.translate(x, y - bounce); if (rolling) c.rotate(ang); const k = .87 * s;
    const top = [[-k, -s * .5], [0, -s], [k, -s * .5], [0, 0]], left = [[-k, -s * .5], [0, 0], [0, s], [-k, s * .5]], right = [[0, 0], [k, -s * .5], [k, s * .5], [0, s]];
    c.fillStyle = 'rgba(0,0,0,.25)'; c.lineJoin = 'round'; c.lineWidth = s * .16; c.strokeStyle = '#c8ccd8'; c.beginPath(); [[-k, -s * .5], [0, -s], [k, -s * .5], [k, s * .5], [0, s], [-k, s * .5]].forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.stroke();
    const vs = [v, (v % 6) + 1, ((v + 2) % 6) + 1];
    dieFace(c, top, vs[0], '#ffffff'); dieFace(c, left, vs[1], '#e4e7f0'); dieFace(c, right, vs[2], '#cdd2e0');
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-k, -s * .5); c.lineTo(0, -s); c.lineTo(k, -s * .5); c.stroke();
    c.restore();
  }
  /* ---------- rules ---------- */
  function canMoveTok(pl, t, d) { if (t.p === 56) return false; if (t.p < 0) return d === 6; return t.p + d <= 56; }
  function doRoll() {
    if (phase !== 'roll') return; phase = 'rolling'; rollT = 0; lastRoll = rint(1, 6); AU.noise(.5, .25, 1200, .8, 'bandpass'); for (let i = 0; i < 5; i++) AU.tone(rnd(300, 500), .03, 'square', .05, 0, i * .08);
  }
  function afterRoll() {
    const pl = players[ti], d = lastRoll; dice.v = d;
    if (d === 6) sixes++; else sixes = 0;
    if (sixes === 3) { say('Teen chhakke! Baari gayi'); sixes = 0; nextTurn(false, .9); return; }
    movable = pl.toks.filter(t => canMoveTok(pl, t, d));
    if (!movable.length) { say('Koi chaal nahi'); nextTurn(d === 6, .9); return; }
    phase = 'pick'; if (d === 6) AU.tone(880, .15, 'triangle', .2);
    if (pl.ai) aiT = .55; else if (movable.length === 1 || movable.every(t => t.p === movable[0].p)) aiT = .45;
    else aiT = -1;
  }
  function nextTurn(again, delay = .3) {
    movable = []; phase = 'wait'; setTimeout(() => {
      if (!players || phase === 'over') return; if (!again) { ti = (ti + 1) % players.length; sixes = 0; }
      phase = 'roll'; aiT = players[ti].ai ? .7 : -1; info(); if (!players[ti].ai) AU.tone(660, .08, 'sine', .14);
    }, delay * 1000);
  }
  function startMove(t) {
    const pl = players[ti], d = dice.v; if (!movable.includes(t)) return; movable = []; phase = 'moving';
    const path = []; if (t.p < 0) path.push(0); else for (let i = 1; i <= d; i++) path.push(t.p + i);
    moving = { t, pl, path, i: 0, k: 0, from: { x: t.x, y: t.y } };
  }
  function finishMove() {
    const { t, pl } = moving; moving = null; let extra = dice.v === 6, cap = 0;
    const ti2 = trackIdx(pl.c, t.p);
    if (ti2 >= 0 && !SAFE.has(ti2)) for (const op of players) { if (op === pl) continue; for (const o of op.toks) if (trackIdx(op.c, o.p) === ti2) { o.p = -1; o.fly = 1; cap++; } }
    if (cap) { extra = true; MG.pop(pl.ai ? 'Pakra gaya!' : 'Pakar liya! +1 baari', '#ffd75a', 26); SFX.coin(); AU.tone(220, .3, 'sawtooth', .1, 80); MG.shake(5); if (!pl.ai && mode === 'ai') MG.add(50 * cap); }
    if (t.p === 56) { extra = true; MG.pop(pl.name + ': goti ghar pohanchi!', COL[pl.c].c, 22); SFX.win(); if (!pl.ai && mode === 'ai') MG.add(100); const q = xy(pl.c, t); MG.parts.burst(q.x, q.y, 30, [COL[pl.c].c, '#fff', '#ffd75a'], 220); }
    if (!pl.ai && mode === 'ai') MG.setScore(MG.score + Math.max(0, dice.v));
    if (pl.toks.every(k => k.p === 56)) { winner = pl; phase = 'over'; MG.parts.confetti(160);
      const human = mode === 'ai' ? !pl.ai : true; if (mode === 'ai' && !pl.ai) MG.add(1000);
      MG.over({ win: human, title: mode === 'ai' ? (pl.ai ? pl.name + ' jeet gaya' : 'Aap jeet gaye!') : COL[pl.c].n + ' jeeta!', sub: 'Mushtari Ludo', score: mode === 'ai' ? MG.score : 0, lines: players.map(p => [p.name + ' (' + COL[p.c].n + ')', p.toks.filter(k => k.p === 56).length + '/4 ghar']), delay: 1400 }); info(); return; }
    info(); nextTurn(extra, .25);
  }
  function say(m) { msg = m; msgT = 1.6; }
  function aiPick() {
    const pl = players[ti], d = dice.v; let best = null, bs = -1e9;
    const others = players.filter(p => p !== pl);
    const danger = (idx) => { if (idx < 0 || SAFE.has(idx)) return 0; let n = 0; for (const op of others) for (const o of op.toks) { const oi = trackIdx(op.c, o.p); if (oi < 0) continue; const dist = (idx - oi + 52) % 52; if (dist >= 1 && dist <= 6) n++; } return n; };
    for (const t of movable) {
      const np = t.p < 0 ? 0 : t.p + d, ni = trackIdx(pl.c, np), ci = trackIdx(pl.c, t.p); let s = np * .3 + Math.random() * 4;
      if (t.p < 0) s += 55;
      if (np === 56) s += 80; else if (np > 50 && t.p <= 50) s += 40;
      if (ni >= 0 && !SAFE.has(ni)) for (const op of others) for (const o of op.toks) if (trackIdx(op.c, o.p) === ni) s += 100 + o.p;
      if (ni >= 0 && SAFE.has(ni)) s += 22;
      s -= danger(ni) * 45; s += danger(ci) * 28;
      if (s > bs) { bs = s; best = t; }
    }
    startMove(best);
  }
  function update(dt) {
    if (phase === 'setup' || !players) return;
    if (msgT > 0) msgT -= dt;
    if (phase === 'rolling') { rollT += dt; dice.rot += dt * 14; if (((rollT * 14) | 0) % 2 === 0) dice.v = rint(1, 6); if (rollT > .75) { dice.rot = 0; AU.tone(180, .08, 'sine', .3); afterRoll(); } }
    if (aiT > 0) { aiT -= dt; if (aiT <= 0) { if (phase === 'roll' && players[ti].ai) doRoll(); else if (phase === 'pick') { if (players[ti].ai) aiPick(); else if (movable.length) startMove(movable[0]); } } }
    if (moving) {
      const m = moving; m.k += dt / .15;
      const target = xy(m.pl.c, m.t, m.path[m.i]);
      m.t.x = lerp(m.from.x, target.x, Math.min(1, m.k)); m.t.y = lerp(m.from.y, target.y, Math.min(1, m.k)); m.t.hop = Math.sin(Math.min(1, m.k) * Math.PI) * cs * .45;
      if (m.k >= 1) { m.t.p = m.path[m.i]; m.t.hop = 0; AU.tone(500 + m.i * 60, .04, 'triangle', .18); m.i++; m.k = 0; m.from = { x: m.t.x, y: m.t.y }; if (m.i >= m.path.length) finishMove(); }
    }
    // settle all tokens (captured ones fly home)
    for (const pl of players) for (const t of pl.toks) { if (moving && moving.t === t) continue; const q = xy(pl.c, t); const k = Math.min(1, dt * (t.fly ? 6 : 14)); t.x = lerp(t.x, q.x, k); t.y = lerp(t.y, q.y, k); if (t.fly && Math.hypot(t.x - q.x, t.y - q.y) < 1) t.fly = 0; }
  }
  function draw(c, t) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1458'); g.addColorStop(1, '#100828'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (phase === 'setup') return drawSetup(c, t);
    const pad = cs * .55; c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, bx - pad + 4, by - pad + 8, cs * 15 + pad * 2, cs * 15 + pad * 2, pad); c.fill();
    c.drawImage(boardC, bx - pad, by - pad, cs * 15 + pad * 2, cs * 15 + pad * 2);
    // active yard glow
    const ap = players[ti]; if (phase !== 'over') { const [r0, c0] = YARD[ap.c]; const k = .5 + .5 * Math.sin(t * 5); c.strokeStyle = `rgba(255,255,255,${.4 + k * .5})`; c.lineWidth = 4; rr(c, bx + c0 * cs + 2, by + r0 * cs + 2, cs * 6 - 4, cs * 6 - 4, cs * .5); c.stroke(); }
    // tokens: group by cell so stacked tokens fan out
    const all = []; for (const pl of players) for (const tk of pl.toks) all.push({ pl, tk });
    all.sort((a, b) => a.tk.y - b.tk.y);
    const cellCount = new Map();
    for (const { pl, tk } of all) {
      const key = Math.round(tk.x / 3) + ':' + Math.round(tk.y / 3); const n = cellCount.get(key) || 0; cellCount.set(key, n + 1);
      const same = all.filter(o => Math.abs(o.tk.x - tk.x) < 3 && Math.abs(o.tk.y - tk.y) < 3).length;
      const off = same > 1 ? (n - (same - 1) / 2) * cs * .22 : 0, r = cs * (same > 1 ? .3 : .38);
      token(c, tk.x + off, tk.y - tk.hop - cs * .05, COL[pl.c].c, tk.p === 56 ? cs * .26 : r, pl === ap && movable.includes(tk), t);
    }
    // bottom panel: players and dice
    const py = by + cs * 15 + pad + 12, ph = H - py - MG.bottom - 6;
    players.forEach((pl, i) => { const w = (W - 24) / players.length, x = 12 + i * w, act = i === ti && phase !== 'over'; c.fillStyle = act ? COL[pl.c].c : 'rgba(255,255,255,.08)'; rr(c, x + 3, py, w - 6, 40, 12); c.fill(); if (act) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
      token(c, x + 20, py + 21, COL[pl.c].c, 9, false, t); txt(c, pl.name, x + 34, py + 14, 11, '#fff', 'left', 900); txt(c, pl.toks.filter(k => k.p === 56).length + '/4 ghar', x + 34, py + 29, 10, 'rgba(255,255,255,.8)', 'left', 700); });
    const dx = W / 2, dy = py + 40 + (ph - 40) * .5, ds = Math.min(46, (ph - 60) * .4);
    const myTurn = phase === 'roll' && !ap.ai;
    if (myTurn) { const k = .5 + .5 * Math.sin(t * 6); c.fillStyle = `rgba(255,255,255,${.08 + k * .1})`; c.beginPath(); c.arc(dx, dy, ds * 1.05, 0, TAU); c.fill(); }
    drawDice(c, dx, dy, ds, dice.v, .6 + dice.rot, phase === 'rolling', t);
    UI.rects.push({ id: 'dice', x: dx - ds * 1.4, y: dy - ds * 1.1, w: ds * 2.8, h: ds * 2 });
    const label = phase === 'over' ? '' : phase === 'roll' ? (ap.ai ? ap.name + ' ki baari...' : (mode === 'ai' ? 'Aap ki baari: dice tap karo' : COL[ap.c].n + ' ki baari: dice tap karo')) : phase === 'pick' && !ap.ai ? 'Chamakti goti tap karo' : '';
    if (label) txt(c, label, W / 2, Math.min(H - MG.bottom - 14, dy + ds * .9 + 14), 13, myTurn || phase === 'pick' ? '#ffe14d' : '#fff', 'center', 900);
    if (msgT > 0) { c.globalAlpha = Math.min(1, msgT * 3); c.fillStyle = 'rgba(0,0,0,.75)'; rr(c, W / 2 - 120, by + cs * 7.5 - 18, 240, 36, 18); c.fill(); txt(c, msg, W / 2, by + cs * 7.5, 14, '#fff'); c.globalAlpha = 1; }
  }
  function drawSetup(c, t) {
    const y0 = MG.top + 10, s = Math.min(W - 80, 240);
    const pad = cs * .55, k = s / (cs * 15 + pad * 2); c.save(); c.translate(W / 2 - s / 2, y0); c.scale(k, k); c.translate(-(bx - pad), -(by - pad)); c.drawImage(boardC, bx - pad, by - pad, cs * 15 + pad * 2, cs * 15 + pad * 2); c.restore();
    let y = y0 + s + 18; const bw = Math.min(W - 40, 360), x = (W - bw) / 2;
    txt(c, 'Kis ke saath kheloge?', W / 2, y, 16, '#fff', 'center', 900); y += 18;
    UI.btn(c, 'm:ai', x, y, bw / 2 - 5, 50, 'Computer', { ghost: true, sel: setupMode === 'ai', sub: '1 player', px: 16 });
    UI.btn(c, 'm:pp', x + bw / 2 + 5, y, bw / 2 - 5, 50, 'Dost', { ghost: true, sel: setupMode === 'pp', sub: 'ek phone, 2-4 log', px: 16 }); y += 66;
    const opts = setupMode === 'ai' ? [1, 2, 3] : [2, 3, 4]; if (!opts.includes(setupN)) setupN = opts[0];
    txt(c, setupMode === 'ai' ? 'Kitne computer?' : 'Kitne khiladi?', W / 2, y, 14, 'rgba(255,255,255,.85)', 'center', 800); y += 14;
    opts.forEach((n, i) => UI.btn(c, 'n:' + n, x + i * (bw / 3 + 2), y, bw / 3 - 4, 46, String(n), { ghost: true, sel: setupN === n, px: 20 })); y += 64;
    UI.btn(c, 'go', x, y, bw, 58, 'SHURU KARO', { col: '#7dff8a', col2: '#1fbf5a', tc: '#062a12', px: 22 });
  }
  MG.register({
    id: 'ludo', name: 'Mushtari Ludo', sub: 'Dice, goti, ghar!', grad: ['#2a6de0', '#e8283c'],
    music: { bpm: 96, key: 'A', scale: MAJ, prog: [0, 3, 4, 0], arp: [0, 2, 4, 2, 0, 2, 4, 7], mel: [2, 4, null, 7, 4, 2, null, 0], wave: 'triangle', perc: true },
    howto: ['Dice tap karo. Goti ghar se nikalne ke liye 6 chahiye. 6 aaye to ek aur baari!', 'Chamakti goti tap karo: woh dice ke number jitne khaane chalegi.', 'Kisi ki goti par utro to woh wapas ghar chali jaati hai (aur aapko ek aur baari). Sitare wale khaane mehfooz hain.', 'Chaaron gotiyan apne rang ke raaste se beech wale ghar tak pohanchao: jeet!'],
    start, update, draw, resize() { layout(); if (players) players.forEach(pl => pl.toks.forEach(t => { const q = xy(pl.c, t); t.x = q.x; t.y = q.y; })); },
    back() { if (phase !== 'setup' && phase !== 'over') { phase = 'setup'; players = null; MG.setInfo('Khel ka tareeqa chuno'); return true; } return false; },
    onButton(id) {
      if (id === 'go') return begin();
      if (id.startsWith('m:')) { setupMode = id.slice(2); return; }
      if (id.startsWith('n:')) { setupN = +id.slice(2); return; }
      if (id === 'dice' && players && !players[ti].ai) { if (phase === 'roll') doRoll(); else if (phase === 'pick') this.down(-1, -1); }
    },
    down(x, y) {
      if (phase !== 'pick' || !players || players[ti].ai) return; let best = null, bd = cs * .8;
      for (const t of movable) { const d = Math.hypot(t.x - x, t.y - y); if (d < bd) { bd = d; best = t; } }
      if (best) { aiT = -1; startMove(best); } else if (x >= 0) { say('Chamakti goti tap karo'); }
    },
    key(k, d) { if (d && k === ' ' && phase === 'roll' && players && !players[ti].ai) doRoll(); },
    preview(c, w, h, t) {
      const s = Math.min(w, h) * .82, x0 = (w - s) / 2, y0 = (h - s) / 2, q = s / 15;
      c.fillStyle = '#b8702e'; rr(c, x0 - 4, y0 - 4, s + 8, s + 8, 8); c.fill(); c.fillStyle = '#fff8ea'; c.fillRect(x0, y0, s, s);
      YARD.forEach(([r, cc], ci) => { c.fillStyle = COL[ci].c; rr(c, x0 + cc * q, y0 + r * q, q * 6, q * 6, 4); c.fill(); c.fillStyle = '#fff8ea'; rr(c, x0 + (cc + 1) * q, y0 + (r + 1) * q, q * 4, q * 4, 4); c.fill(); });
      [[6, 6, 6, 9, 0], [6, 6, 9, 6, 1], [9, 6, 9, 9, 2], [6, 9, 9, 9, 3]].forEach(([a, b, c2, d, ci]) => { c.fillStyle = COL[ci].c; c.beginPath(); c.moveTo(x0 + a * q, y0 + b * q); c.lineTo(x0 + c2 * q, y0 + d * q); c.lineTo(x0 + 7.5 * q, y0 + 7.5 * q); c.fill(); });
      const i = Math.floor(t * 3) % 52, k = (t * 3) % 1, [r1, c1] = TRACK[i], [r2, c2] = TRACK[(i + 1) % 52];
      token(c, x0 + (lerp(c1, c2, k) + .5) * q, y0 + (lerp(r1, r2, k) + .5) * q - Math.sin(k * Math.PI) * q * .6, COL[3].c, q * .55, false, t);
      drawDice(c, w - 24, 22, 13, 1 + (Math.floor(t * 1.5) % 6), .6 + Math.sin(t) * .3, false, t);
    }
  });
})();
