'use strict';
/* 1. Mushtari Pinball: a neon table with real 2D physics (sub-stepped), flippers, pop bumpers, slingshots,
   an orbit lane, drop targets, top rollover lanes for the multiplier and a spring plunger. */
(() => {
  const TW = 400, TH = 800, BR = 9, G = 1150, SUB = 10;
  const FL = 64, FR = 7; // flipper length, radius
  let segs, circs, flips, ball, trail, balls, mult, lanes, targets, plunger, saveT, sc, ox, oy, table, flashT, msgT, msg, stillT, bonusLit, orbitIn, dead, holdL, holdR, keyL, keyR, keyP, ptrSide, laneFlash, spin;
  const pal = { wall: '#38e1ff', wall2: '#ff3fd0', sling: '#ffe14d', bump: ['#ff3fd0', '#38e1ff', '#9dff4d'] };

  function seg(ax, ay, bx, by, o = {}) { const s = Object.assign({ ax, ay, bx, by, e: .45, r: 0, col: pal.wall }, o); segs.push(s); return s; }
  function poly(pts, o) { for (let i = 0; i < pts.length - 1; i++) seg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], o); }
  function arcPts(cx, cy, rx, ry, a0, a1, n) { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
  const mirror = pts => pts.map(p => [370 - p[0], p[1]]);

  function build() {
    segs = []; circs = [];
    // outer shell: left wall, top arch, right wall of the plunger lane
    poly([[20, 615], [20, 200]]);
    poly(arcPts(204, 200, 184, 165, Math.PI, Math.PI * 2, 34));
    poly([[388, 200], [388, 790]]);
    poly([[350, 790], [350, 236]], { col: pal.wall2 }); // lane inner wall
    seg(350, 236, 388, 206, { one: norm(-30, -38), col: '#ffffff', gate: true }); // one-way gate
    // aprons down to the flippers
    poly([[20, 615], [116, 684]]); poly(mirror([[20, 615], [116, 684]]));
    // slingshots
    const L = [[58, 528], [58, 596], [104, 632]];
    seg(L[0][0], L[0][1], L[1][0], L[1][1], { col: pal.sling }); seg(L[1][0], L[1][1], L[2][0], L[2][1], { col: pal.sling });
    seg(L[2][0], L[2][1], L[0][0], L[0][1], { kick: 480, e: .2, col: pal.sling, sling: 0 });
    const R = mirror(L);
    seg(R[0][0], R[0][1], R[1][0], R[1][1], { col: pal.sling }); seg(R[1][0], R[1][1], R[2][0], R[2][1], { col: pal.sling });
    seg(R[2][0], R[2][1], R[0][0], R[0][1], { kick: 480, e: .2, col: pal.sling, sling: 1 });
    [...L, ...R].forEach(p => circs.push({ x: p[0], y: p[1], r: 4, e: .4, post: true }));
    // left orbit channel: inner wall
    const orb = [[56, 430], ...arcPts(204, 200, 148, 128, Math.PI, Math.PI * 1.28, 9)];
    poly(orb, { col: pal.wall2 }); circs.push({ x: 56, y: 430, r: 5, e: .4, post: true });
    const oe = orb[orb.length - 1]; circs.push({ x: oe[0], y: oe[1], r: 5, e: .4, post: true });
    // top rollover lane dividers
    [150, 190, 230, 270].forEach(x => { seg(x, 92, x, 128, { col: '#ffffff' }); circs.push({ x, y: 92, r: 4, e: .4, post: true }); circs.push({ x, y: 128, r: 4, e: .4, post: true }); });
    // pop bumpers
    [[148, 232], [262, 232], [205, 300]].forEach((p, i) => circs.push({ x: p[0], y: p[1], r: 23, e: .5, kick: 620, bump: i, lit: 0 }));
    // drop targets (right side)
    targets = [350, 386, 422].map((y, i) => ({ y, down: false, flash: 0, s: seg(338, y - 14, 338, y + 14, { col: '#ff8a3d', target: i, e: .35 }) }));
    poly([[344, 336], [344, 446]], { col: '#ff8a3d' });
    // a small kicker post in mid field
    circs.push({ x: 100, y: 330, r: 9, e: .6, post: true, kick: 200 });
    flips = [
      { px: 118, py: 688, a: .5, rest: .5, up: -.48, w: 0, on: false, dir: -1 },
      { px: 252, py: 688, a: Math.PI - .5, rest: Math.PI - .5, up: Math.PI + .48, w: 0, on: false, dir: 1 }
    ];
  }
  function norm(x, y) { const l = Math.hypot(x, y); return { x: x / l, y: y / l }; }

  function newBall() { ball = { x: 369, y: 750, vx: 0, vy: 0, inLane: true }; trail = []; plunger = { pull: 0, hold: false }; stillT = 0; }

  function start() {
    build(); balls = 3; mult = 1; lanes = [false, false, false]; saveT = 0; flashT = 0; msgT = 0; msg = ''; bonusLit = 0; orbitIn = false; dead = false;
    holdL = new Set(); holdR = new Set(); keyL = keyR = keyP = false; ptrSide = new Map(); laneFlash = 0; spin = 0;
    newBall(); layout(); info();
  }
  function info() { MG.setInfo(`Ball ${4 - balls}/3  ·  x${mult}  ·  Best ${MG.best('pinball').toLocaleString('en-US')}`); }
  function say(m, col) { msg = m; msgT = 1.6; MG.pop(m, col || '#ffe14d', 26); }
  function layout() {
    const top = MG.top - 6, avail = H - top - 50 - MG.bottom;
    sc = Math.min(W / TW, avail / TH); ox = (W - TW * sc) / 2; oy = top + (avail - TH * sc) / 2;
    renderTable();
  }

  /* ---------- static neon table art (rendered once per size) ---------- */
  function renderTable() {
    table = mkCanvas(TW * sc * DPR, TH * sc * DPR); const c = table.getContext('2d'); c.scale(sc * DPR, sc * DPR);
    const bg = c.createLinearGradient(0, 0, 0, TH); bg.addColorStop(0, '#1a0b3d'); bg.addColorStop(.55, '#0c0a2a'); bg.addColorStop(1, '#170530');
    c.fillStyle = bg; c.beginPath(); c.moveTo(20, 790); c.lineTo(20, 200); arcPts(204, 200, 184, 165, Math.PI, Math.PI * 2, 34).forEach(p => c.lineTo(p[0], p[1])); c.lineTo(388, 790); c.closePath(); c.fill();
    c.save(); c.clip();
    c.strokeStyle = 'rgba(120,90,255,.12)'; c.lineWidth = 1; for (let x = 0; x < TW; x += 20) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, TH); c.stroke(); } for (let y = 0; y < TH; y += 20) { c.beginPath(); c.moveTo(0, y); c.lineTo(TW, y); c.stroke(); }
    const rg = c.createRadialGradient(185, 470, 10, 185, 470, 220); rg.addColorStop(0, 'rgba(255,60,200,.22)'); rg.addColorStop(1, 'rgba(255,60,200,0)'); c.fillStyle = rg; c.fillRect(0, 0, TW, TH);
    // big star emblem
    c.save(); c.translate(185, 470); c.strokeStyle = 'rgba(255,225,77,.25)'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 26 : 62; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.stroke(); c.restore();
    c.font = `900 italic 30px ${FONT}`; c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.12)'; c.fillText('MUSHTARI', 185, 380);
    c.font = `800 11px ${FONT}`; c.fillStyle = 'rgba(56,225,255,.55)'; c.fillText('mushtaritrader.com', 185, 760);
    // plunger lane shading
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(350, 220, 38, 580);
    c.restore();
    // decorative arrows (unlit) for orbit and target bank
    arrow(c, 38, 400, -Math.PI / 2, 'rgba(255,63,208,.25)'); arrow(c, 300, 386, 0, 'rgba(255,138,61,.25)');
    // walls with neon glow
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const pass of [0, 1]) for (const s of segs) {
      if (s.target !== undefined) continue;
      c.strokeStyle = s.col; c.lineWidth = pass ? 2.2 : 7; c.globalAlpha = pass ? 1 : .22;
      if (!pass) { c.shadowColor = s.col; c.shadowBlur = 10; } else c.shadowBlur = 0;
      c.beginPath(); c.moveTo(s.ax, s.ay); c.lineTo(s.bx, s.by); c.stroke();
    }
    c.globalAlpha = 1; c.shadowBlur = 0;
    // sling faces fill
    [[[58, 528], [58, 596], [104, 632]], mirror([[58, 528], [58, 596], [104, 632]])].forEach(t => { c.fillStyle = 'rgba(255,225,77,.12)'; c.beginPath(); t.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.fill(); });
    for (const p of circs) if (p.post) { c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); if (p.r > 7) { c.fillStyle = '#120a30'; c.fill(); c.strokeStyle = '#ffe14d'; c.lineWidth = 3; c.shadowColor = '#ffe14d'; c.shadowBlur = 8; c.stroke(); c.shadowBlur = 0; } else { c.fillStyle = '#fff'; c.fill(); } }
    // inserts for multiplier (unlit outlines)
    for (let i = 0; i < 4; i++) { const [x, y] = multPos(i); c.strokeStyle = 'rgba(157,255,77,.35)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 13, 0, TAU); c.stroke(); c.font = `900 11px ${FONT}`; c.fillStyle = 'rgba(157,255,77,.45)'; c.textBaseline = 'middle'; c.fillText('x' + (i + 2), x, y + 1); }
    c.font = `800 9px ${FONT}`; c.fillStyle = 'rgba(255,63,208,.6)'; c.save(); c.translate(36, 330); c.rotate(-Math.PI / 2); c.fillText('ORBIT', 0, 0); c.restore();
    c.save(); c.translate(314, 386); c.rotate(-Math.PI / 2); c.fillStyle = 'rgba(255,138,61,.7)'; c.fillText('JACKPOT', 0, 0); c.restore();
  }
  function arrow(c, x, y, a, col) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(14, 0); c.lineTo(-8, -9); c.lineTo(-3, 0); c.lineTo(-8, 9); c.closePath(); c.fill(); c.restore(); }
  function multPos(i) { const a = Math.PI * (1.15 + i * .233); return [185 + Math.cos(a) * 70, 560 + Math.sin(a) * 40]; }

  /* ---------- physics ---------- */
  function colSeg(b, s) {
    const dx = s.bx - s.ax, dy = s.by - s.ay, L2 = dx * dx + dy * dy; let t = ((b.x - s.ax) * dx + (b.y - s.ay) * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = s.ax + dx * t, py = s.ay + dy * t; let nx = b.x - px, ny = b.y - py; const d2 = nx * nx + ny * ny, R = BR + s.r;
    if (d2 >= R * R) return;
    if (s.one && ((b.x - s.ax) * s.one.x + (b.y - s.ay) * s.one.y) < 0) return;
    const d = Math.sqrt(d2) || .001; nx /= d; ny /= d; b.x = px + nx * R; b.y = py + ny * R;
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) {
      b.vx -= (1 + s.e) * vn * nx; b.vy -= (1 + s.e) * vn * ny;
      if (s.kick && vn < -40) { b.vx += nx * s.kick; b.vy += ny * s.kick; hitSling(s); }
      if (s.target !== undefined) hitTarget(s.target);
      if (vn < -250 && !s.kick && s.target === undefined) AU.tone(180 + Math.random() * 40, .04, 'triangle', Math.min(.15, -vn / 4000));
    }
  }
  function colCirc(b, p) {
    let nx = b.x - p.x, ny = b.y - p.y; const R = BR + p.r, d2 = nx * nx + ny * ny; if (d2 >= R * R) return;
    const d = Math.sqrt(d2) || .001; nx /= d; ny /= d; b.x = p.x + nx * R; b.y = p.y + ny * R;
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) {
      b.vx -= (1 + p.e) * vn * nx; b.vy -= (1 + p.e) * vn * ny;
      if (p.kick) { const out = b.vx * nx + b.vy * ny; if (out < p.kick) { b.vx += nx * (p.kick - out); b.vy += ny * (p.kick - out); } if (p.bump !== undefined) hitBumper(p); }
    }
  }
  function colFlip(b, f) {
    const ca = Math.cos(f.a), sa = Math.sin(f.a), ex = f.px + ca * FL, ey = f.py + sa * FL;
    const dx = ex - f.px, dy = ey - f.py; let t = ((b.x - f.px) * dx + (b.y - f.py) * dy) / (FL * FL); t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = f.px + dx * t, py = f.py + dy * t, fr = lerp(9, 5, t); let nx = b.x - px, ny = b.y - py; const d2 = nx * nx + ny * ny, R = BR + fr;
    if (d2 >= R * R) return;
    const d = Math.sqrt(d2) || .001; nx /= d; ny /= d; b.x = px + nx * R; b.y = py + ny * R;
    const sx = -f.w * (py - f.py), sy = f.w * (px - f.px); // surface velocity of the flipper at the contact
    const rvx = b.vx - sx, rvy = b.vy - sy, vn = rvx * nx + rvy * ny;
    if (vn < 0) { const e = .3; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; }
  }
  function hitBumper(p) { p.lit = 1; MG.add(100 * mult); AU.tone(520 + p.bump * 140, .09, 'square', .12, 1400); AU.noise(.05, .2, 4000); MG.vibrate(10); MG.parts.burst(X(p.x), Y(p.y), 8, pal.bump[p.bump], 160 * sc, { life: .35 }); }
  function hitSling(s) { s.flash = 1; MG.add(30 * mult); AU.tone(300, .06, 'square', .12, 120); AU.noise(.04, .25, 2500); }
  function hitTarget(i) {
    const tg = targets[i]; if (tg.down) return; tg.down = true; tg.flash = 1; MG.add(500 * mult); AU.tone(880, .1, 'triangle', .2); AU.tone(1320, .12, 'triangle', .15, 0, .05);
    if (targets.every(t => t.down)) { MG.add(5000 * mult); say('JACKPOT! +' + (5000 * mult).toLocaleString('en-US'), '#ff8a3d'); SFX.win(); bonusLit = 3; setTimeout(() => { if (targets) targets.forEach(t => { t.down = false; }); }, 1800); upMult(); }
  }
  function upMult() { if (mult < 5) { mult++; say('MULTIPLIER x' + mult, '#9dff4d'); [523, 659, 784].forEach((f, k) => AU.tone(f * (1 + mult * .1), .15, 'square', .08, 0, k * .07)); } info(); }

  function step(dt) {
    const b = ball;
    for (const f of flips) {
      const on = f === flips[0] ? (holdL.size > 0 || keyL) : (holdR.size > 0 || keyR);
      if (on !== f.on) { f.on = on; AU.tone(on ? 160 : 110, .05, 'square', on ? .1 : .04, on ? 90 : 0); AU.noise(.03, on ? .2 : .08, 1800); if (on) rotateLanes(f.dir); }
      const target = on ? f.up : f.rest, sp = on ? 24 : 15, old = f.a; let da = target - f.a; const mx = sp * dt; if (Math.abs(da) > mx) da = Math.sign(da) * mx; f.a += da; f.w = (f.a - old) / dt;
    }
    if (b.inLane && b.x > 350) {
      // ball resting on the plunger
      const py = 760 + plunger.pull * 26 - BR;
      b.vy += G * dt; b.y += b.vy * dt; b.x = 369; b.vx = 0;
      if (b.y > py) { b.y = py; b.vy = 0; }
      return;
    }
    b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    for (const s of segs) { if (s.target !== undefined && targets[s.target].down) continue; colSeg(b, s); }
    for (const p of circs) colCirc(b, p);
    for (const f of flips) colFlip(b, f);
    const sp = Math.hypot(b.vx, b.vy); if (sp > 1900) { b.vx *= 1900 / sp; b.vy *= 1900 / sp; }
  }
  function rotateLanes(dir) { if (ball.inLane) return; lanes = dir < 0 ? [lanes[1], lanes[2], lanes[0]] : [lanes[2], lanes[0], lanes[1]]; }
  function sensors() {
    const b = ball;
    // top lanes
    if (b.y > 98 && b.y < 124) for (let i = 0; i < 3; i++) { const cx = 170 + i * 40; if (Math.abs(b.x - cx) < 14 && !lanes[i] && b.vy > 0) { lanes[i] = true; MG.add(250 * mult); AU.tone(1046 + i * 200, .12, 'triangle', .16); if (lanes.every(x => x)) { lanes = [false, false, false]; laneFlash = 1.2; upMult(); } } }
    // orbit
    const inO = b.x < 54 && b.y < 420 && b.y > 300; if (inO && !orbitIn && b.vy < -150) { MG.add(1500 * mult); say('ORBIT! +' + (1500 * mult), '#ff3fd0'); AU.tone(700, .25, 'sawtooth', .08, 1600); spin = 1; } orbitIn = inO;
    // star rollover in the middle
    if (Math.hypot(b.x - 185, b.y - 470) < 16 && !b.star) { b.star = true; MG.add(50 * mult); AU.tone(1500, .05, 'sine', .1); } else if (Math.hypot(b.x - 185, b.y - 470) > 26) b.star = false;
    // back into the lane (ball fell back after a weak launch)
    if (b.x > 352 && b.y > 600 && b.vy > 0 && !b.inLane) { b.inLane = true; }
    // drain
    if (b.y > TH + 20 || (b.x < 350 && b.y > 760)) drain();
  }
  function drain() {
    if (saveT > 0) { say('BALL SAVE!', '#38e1ff'); newBall(); saveT = 0; return; }
    balls--; AU.tone(400, .5, 'sawtooth', .12, 80); MG.shake(4);
    if (balls <= 0) { dead = true; ball = null; MG.over({ title: 'Khel Khatam', sub: 'Teeno balls khatam', lines: [['Multiplier', 'x' + mult]], delay: 900 }); return; }
    mult = 1; say(balls === 1 ? 'AAKHRI BALL!' : 'AGLI BALL', '#ffffff'); newBall(); info();
  }

  function update(dt) {
    if (dead || !ball) { for (const f of flips) f.a = lerp(f.a, f.rest, .2); return; }
    if (plunger.hold && ball.inLane) { plunger.pull = Math.min(1, plunger.pull + dt * 1.3); }
    const h = dt / SUB; for (let i = 0; i < SUB; i++) step(h);
    sensors(); if (!ball) return;
    trail.push([ball.x, ball.y]); if (trail.length > 9) trail.shift();
    saveT = Math.max(0, saveT - dt); msgT = Math.max(0, msgT - dt); laneFlash = Math.max(0, laneFlash - dt); spin = Math.max(0, spin - dt * .7);
    for (const p of circs) if (p.lit) p.lit = Math.max(0, p.lit - dt * 4);
    for (const s of segs) if (s.flash) s.flash = Math.max(0, s.flash - dt * 5);
    for (const t of targets) t.flash = Math.max(0, t.flash - dt * 2);
    // anti-stuck nudge
    if (!ball.inLane && Math.hypot(ball.vx, ball.vy) < 8) { stillT += dt; if (stillT > 3) { ball.vy = -300; ball.vx = rnd(-200, 200); stillT = 0; } } else stillT = 0;
  }
  function launch() {
    if (!ball || !ball.inLane || ball.x < 350) return;
    const p = plunger.pull; plunger.hold = false; plunger.pull = 0;
    if (p < .05) return;
    ball.vy = -(1000 + 950 * p); ball.inLane = false; ball.y -= 2; saveT = 7; SFX.whoosh(); AU.tone(90, .2, 'sine', .3, 40);
  }

  const X = x => ox + x * sc, Y = y => oy + y * sc;
  function draw(c, t) {
    c.fillStyle = '#07041a'; c.fillRect(0, 0, W, H);
    const vg = c.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, H * .7); vg.addColorStop(0, '#24105a'); vg.addColorStop(1, '#07041a'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    c.drawImage(table, ox, oy, TW * sc, TH * sc);
    c.save(); c.translate(ox, oy); c.scale(sc, sc);
    // dynamic lights
    for (let i = 0; i < 3; i++) { const on = lanes[i] || (laneFlash > 0 && (t * 8 | 0) % 2); light(c, 170 + i * 40, 78, 7, on ? '#ffe14d' : null, 'rgba(255,225,77,.25)'); }
    for (let i = 0; i < 4; i++) { const [x, y] = multPos(i); if (mult >= i + 2) { light(c, x, y, 13, '#9dff4d'); txt(c, 'x' + (i + 2), x, y + 1, 11, '#062a00', 'center', 900, false); } }
    const ob = spin > 0 ? (t * 10 | 0) % 2 : ((t * 2 | 0) % 2); arrow(c, 38, 400, -Math.PI / 2, ob ? '#ff3fd0' : 'rgba(255,63,208,.3)');
    arrow(c, 300, 386, 0, targets.some(t => !t.down) && (t * 3 | 0) % 2 ? '#ff8a3d' : 'rgba(255,138,61,.3)');
    if (saveT > 0) { txt(c, 'BALL SAVE', 185, 655, 11, (t * 4 | 0) % 2 ? '#38e1ff' : 'rgba(56,225,255,.35)', 'center', 900, false); }
    // star rollover
    light(c, 185, 470, 6, ball && ball.star ? '#ffffff' : null, 'rgba(255,255,255,.25)');
    // drop targets
    for (const tg of targets) {
      if (tg.down) { c.fillStyle = 'rgba(255,138,61,.25)'; c.fillRect(336, tg.y - 14, 5, 28); continue; }
      const g = c.createLinearGradient(330, 0, 344, 0); g.addColorStop(0, '#ffd2a8'); g.addColorStop(1, '#ff6a1a'); c.fillStyle = g; rr(c, 333, tg.y - 14, 9, 28, 3); c.fill();
      if (tg.flash) { c.globalAlpha = tg.flash; c.drawImage(GLOW_O, 318, tg.y - 22, 40, 44); c.globalAlpha = 1; }
    }
    // sling flash
    for (const s of segs) if (s.flash) { c.globalAlpha = s.flash; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(s.ax, s.ay); c.lineTo(s.bx, s.by); c.stroke(); c.globalAlpha = 1; }
    // bumpers
    for (const p of circs) if (p.bump !== undefined) {
      const col = pal.bump[p.bump], k = p.lit;
      c.globalAlpha = .45 + k * .55; c.drawImage(GLOW[p.bump], p.x - 46, p.y - 46, 92, 92); c.globalAlpha = 1;
      c.fillStyle = '#120a30'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill();
      c.lineWidth = 4; c.strokeStyle = col; c.stroke();
      const g = c.createRadialGradient(p.x - 5, p.y - 6, 2, p.x, p.y, p.r * .7); g.addColorStop(0, '#fff'); g.addColorStop(1, k > .1 ? col : shade(col, -.35)); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.r * (.62 + k * .12), 0, TAU); c.fill();
      txt(c, '100', p.x, p.y + 1, 9, k > .1 ? '#120a30' : 'rgba(255,255,255,.8)', 'center', 900, false);
    }
    // flippers
    for (const f of flips) {
      c.save(); c.translate(f.px, f.py); c.rotate(f.a);
      c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.arc(2, 4, 9, Math.PI / 2, Math.PI * 1.5); c.lineTo(FL + 2, -1); c.arc(FL + 2, 4, 5, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fill();
      const g = c.createLinearGradient(0, -9, 0, 9); g.addColorStop(0, '#fff6c2'); g.addColorStop(.5, '#ffd23a'); g.addColorStop(1, '#d6670a');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 9, Math.PI / 2, Math.PI * 1.5); c.lineTo(FL, -5); c.arc(FL, 0, 5, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fill();
      c.strokeStyle = '#ff3fd0'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 3, 0, TAU); c.fill();
      c.restore();
    }
    // plunger
    const py = 760 + (plunger ? plunger.pull * 26 : 0);
    c.strokeStyle = '#aab'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 10; i++) c.lineTo(369 + (i % 2 ? -8 : 8), py + 4 + i * (790 - py - 4) / 10); c.stroke();
    const pg = c.createLinearGradient(356, 0, 382, 0); pg.addColorStop(0, '#ff3fd0'); pg.addColorStop(1, '#7a1fff'); c.fillStyle = pg; rr(c, 356, py, 26, 8, 3); c.fill();
    if (ball && ball.inLane && ball.x > 350) { const k = plunger.pull; c.fillStyle = 'rgba(255,255,255,.15)'; rr(c, 392 - 0, 640, 6, 110, 3); c.fill(); c.fillStyle = k > .85 ? '#ff3fd0' : '#9dff4d'; rr(c, 392, 750 - 110 * k, 6, 110 * k, 3); c.fill(); }
    // ball
    if (ball) {
      for (let i = 0; i < trail.length; i++) { c.globalAlpha = i / trail.length * .25; c.fillStyle = '#9fe9ff'; c.beginPath(); c.arc(trail[i][0], trail[i][1], BR * (i / trail.length), 0, TAU); c.fill(); }
      c.globalAlpha = 1; c.drawImage(BALL, ball.x - BR - 1, ball.y - BR - 1, BR * 2 + 2, BR * 2 + 2);
    }
    c.restore();
    // flipper button hints
    if (ball && ball.inLane && ball.x > 350) {
      txt(c, 'Daba ke rakho, phir chhoro: LAUNCH', W / 2, Y(735), 13, '#fff', 'center', 800);
    } else {
      c.globalAlpha = .18 + (holdL.size ? .25 : 0); c.fillStyle = '#38e1ff'; rr(c, 8, H - 50 - MG.bottom, W / 2 - 16, 44, 14); c.fill(); c.globalAlpha = .18 + (holdR.size ? .25 : 0); rr(c, W / 2 + 8, H - 50 - MG.bottom, W / 2 - 16, 44, 14); c.fill(); c.globalAlpha = 1;
      txt(c, 'BAYAN', W / 4, H - 28 - MG.bottom, 13, 'rgba(255,255,255,.75)', 'center', 900, false); txt(c, 'DAYAN', W * 3 / 4, H - 28 - MG.bottom, 13, 'rgba(255,255,255,.75)', 'center', 900, false);
    }
  }
  function light(c, x, y, r, col, off) {
    if (col) { c.drawImage(glowFor(col), x - r * 3, y - r * 3, r * 6, r * 6); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x - r * .3, y - r * .3, r * .35, 0, TAU); c.fill(); }
    else { c.strokeStyle = off; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  }
  const gl = {}; function glowFor(col) { return gl[col] || (gl[col] = glowSprite(32, col)); }
  const GLOW = pal.bump.map(col => glowSprite(46, col)), GLOW_O = glowSprite(22, '#ff8a3d');
  const BALL = (() => { const s = mkCanvas(40, 40), g = s.getContext('2d'), gr = g.createRadialGradient(15, 13, 1, 20, 20, 20); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.35, '#d8e2f0'); gr.addColorStop(.8, '#6b7a99'); gr.addColorStop(1, '#2a3048'); g.fillStyle = gr; g.beginPath(); g.arc(20, 20, 19.5, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(14, 12, 5, 3, -.6, 0, TAU); g.fill(); return s; })();

  function side(x) { return x < W / 2 ? 'L' : 'R'; }
  MG.register({
    id: 'pinball', name: 'Mushtari Pinball', sub: 'Neon flipper table', grad: ['#ff3fd0', '#4b1fd1'],
    music: { bpm: 122, key: 'A', scale: MIN, prog: [0, 5, 3, 6], arp: [0, 4, 7, 4, 2, 4, 7, 9], mel: [7, null, 9, 7, 4, null, 2, 4], wave: 'square', perc: true, off: true },
    howto: ['Ball plunger par hai: screen ko <b style="all:unset;color:#ffd75a">daba ke rakho</b> aur chhoro. Zyada der = tez launch.', 'Screen ka <b style="all:unset;color:#38e1ff">baya hissa</b> = left flipper, <b style="all:unset;color:#38e1ff">daya hissa</b> = right flipper.', 'Upar ki 3 lanes jalao: multiplier x2, x3, x4, x5.', 'ORBIT lane = 1500, teeno narangi targets = JACKPOT. 3 balls hain.'],
    start, update, draw, resize: layout,
    stop() { },
    down(x, y, id) {
      if (!ball) return;
      if (ball.inLane && ball.x > 350) { plunger.hold = true; ptrSide.set(id, 'P'); return; }
      const s = side(x); ptrSide.set(id, s); (s === 'L' ? holdL : holdR).add(id);
    },
    up(x, y, id) { const s = ptrSide.get(id); ptrSide.delete(id); holdL.delete(id); holdR.delete(id); if (s === 'P') launch(); },
    key(k, d) {
      if (k === 'ArrowLeft' || k === 'z' || k === 'a') keyL = d;
      if (k === 'ArrowRight' || k === '/' || k === 'l') keyR = d;
      if (k === ' ' || k === 'ArrowDown') { if (d && ball && ball.inLane) plunger.hold = true; if (!d) launch(); }
    },
    preview(c, w, h, t) {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(10,5,40,.55)'); g.addColorStop(1, 'rgba(10,5,40,.1)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.lineWidth = 2.5; c.strokeStyle = '#38e1ff'; c.beginPath(); c.moveTo(14, h); c.lineTo(14, 40); c.ellipse(w / 2, 40, w / 2 - 14, 28, 0, Math.PI, 0); c.lineTo(w - 14, h); c.stroke();
      [[w * .33, 52, '#ff3fd0'], [w * .67, 52, '#9dff4d'], [w * .5, 80, '#38e1ff']].forEach(([x, y, col], i) => { const k = .5 + .5 * Math.sin(t * 6 + i * 2); c.globalAlpha = .4 + k * .6; c.drawImage(glowFor(col), x - 24, y - 24, 48, 48); c.globalAlpha = 1; c.fillStyle = '#120a30'; c.beginPath(); c.arc(x, y, 11, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = 3; c.stroke(); });
      const fa = Math.sin(t * 3) > .6 ? -.4 : .45;
      [[w * .3, h - 16, fa, 1], [w * .7, h - 16, Math.PI - fa, -1]].forEach(([x, y, a]) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(0, 0, 5, Math.PI / 2, Math.PI * 1.5); c.lineTo(w * .17, -3); c.arc(w * .17, 0, 3, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fill(); c.restore(); });
      const bx = w / 2 + Math.sin(t * 1.7) * w * .3, by = 60 + Math.abs(Math.sin(t * 2.3)) * (h - 90);
      c.drawImage(BALL, bx - 6, by - 6, 12, 12);
    }
  });
})();
