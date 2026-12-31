'use strict';
/* 5. Do Hisse: a two-colour ball falls. Hold the screen to split it: the halves slide apart while you hold.
   Let go when each half is above the gate of its own colour. Twists: one-colour balls must NOT be split,
   and "ulta" (swapped) balls must first be turned round with a quick tap. */
(() => {
  const COLS = [
    { c: '#ff3b5c', n: 'Laal', sh: 0 }, { c: '#2f8bff', n: 'Neela', sh: 1 }, { c: '#22d47a', n: 'Hara', sh: 2 },
    { c: '#ffc61a', n: 'Peela', sh: 3 }, { c: '#b04dff', n: 'Jamni', sh: 4 }, { c: '#ff8a1a', n: 'Narangi', sh: 5 }
  ];
  const BR = 26;
  let gates, ball, halves, level, count, lives, combo, hold, holdT, dead, gy, spawnT, flashBad, bokeh, gateAnim, tutorialT, flips, inLv = 0, fx = [], rings = [], bgC = null, bgK = '', orbs = null, maxCombo = 0;
  function ngates() { return Math.min(5, 2 + Math.floor((level - 1) / 2)); }
  function setupGates() {
    const n = ngates(), order = shuffle([0, 1, 2, 3, 4, 5]).slice(0, n);
    gates = order.map((ci, i) => ({ ci, x: W * (i + .5) / n, w: W / n, pulse: 0, bad: 0 })); gateAnim = 1;
  }
  function start() {
    level = 1; count = 0; lives = 3; combo = 0; hold = false; holdT = 0; dead = false; halves = []; ball = null; spawnT = .6; flashBad = 0; tutorialT = 0; flips = 0; inLv = 0; fx = []; rings = []; maxCombo = 0;
    gy = H - 130 - MG.bottom; setupGates();
    bokeh = Array.from({ length: FX.hd() ? 16 : 9 }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(24, 80), s: rnd(5, 18), c: rint(0, 5), a: rnd(.08, .2) }));
    info();
  }
  function info() { MG.setInfo(`Level ${level}  ·  ${'♥'.repeat(lives)}${'♡'.repeat(3 - lives)}  ·  Combo x${Math.max(1, combo)}`); }
  // smooth difficulty: speed grows a little with every ball, eases back 10% when a new gate is added, and is capped
  function speed() { const fresh = level > 1 && ngates() > Math.min(5, 2 + Math.floor((level - 2) / 2)); return Math.min(340, (118 + (level - 1) * 15 + inLv * 1.8) * (fresh ? .9 : 1)); }
  const perLevel = () => 7 + Math.min(4, Math.floor(level / 2));
  function spawn() {
    const n = gates.length, solid = level >= 3 && Math.random() < Math.min(.22, .08 + (level - 3) * .035), ulta = !solid && level >= 5 && Math.random() < Math.min(.3, .1 + (level - 5) * .05);
    let i, j; if (n === 2 || Math.random() < .55) { i = rint(0, n - 2); j = i + 1; } else { i = rint(0, n - 2); j = rint(i + 1, n - 1); }
    if (solid) { const g = rint(0, n - 1); ball = { x: gates[g].x, y: MG.top + 20, l: gates[g].ci, r: gates[g].ci, solid: true, spread: 0, rot: 0, ulta: false, split: false }; }
    else { const a = gates[i].ci, b = gates[j].ci; ball = { x: (gates[i].x + gates[j].x) / 2, y: MG.top + 20, l: ulta ? b : a, r: ulta ? a : b, solid: false, ulta, spread: 0, rot: 0, split: false }; }
    ball.y0 = ball.y; AU.tone(500, .08, 'sine', .15, 700);
  }
  function land(h) { // a half (or a whole ball) reaches the gate row
    let gi = -1; for (let k = 0; k < gates.length; k++) if (Math.abs(h.x - gates[k].x) < gates[k].w / 2 - 6) gi = k;
    const ok = gi >= 0 && gates[gi].ci === h.ci;
    if (ok) { const off = Math.abs(h.x - gates[gi].x) / (gates[gi].w / 2); const perfect = off < .25; gates[gi].pulse = 1; MG.add((perfect ? 15 : 10) * Math.max(1, combo)); if (perfect && !h.whole) h.perfect = true;
      AU.tone(520 + gates[gi].ci * 70, .12, 'triangle', .2); AU.tone(1040 + gates[gi].ci * 140, .1, 'sine', .08, 0, .04); AU.noise(.08, .12, 5000, 1, 'highpass');
      const col = COLS[h.ci].c; MG.parts.burst(h.x, gy, 20, [col, shade(col, .5), '#fff'], 260, { g: 520, life: .7, shape: 2 }); MG.parts.burst(h.x, gy - 6, 6, ['#fff', '#fff3a0'], 140, { shape: 3, life: .5 });
      rings.push({ x: h.x, y: gy, t: 0, col }); MG.shake(perfect ? 3 : 2); }
    else { MG.parts.burst(h.x, gy, 16, ['#555', '#888', '#aaa'], 170, { g: 200, life: .8, drag: 1.5 }); if (gi >= 0) gates[gi].bad = 1; AU.noise(.25, .35, 300, .8, 'lowpass'); MG.shake(9); }
    return ok;
  }
  function loseLife(msg) { lives--; combo = 0; fx.push({ t: 0, s: msg, x: W / 2, y: H * .4, bad: 1 }); flashBad = 1; MG.shake(8); MG.vibrate(80); SFX.bad(); info(); if (lives <= 0) { dead = true; const st = level >= 7 ? 3 : level >= 4 ? 2 : count >= 5 ? 1 : 0; MG.over({ title: 'Khel Khatam', sub: 'Do Hisse', stars: st, lines: [['Level', level], ['Gole', count], ['Sab se bara combo', 'x' + Math.max(1, maxCombo)]], delay: 900 }); } }
  function finishBall(ok, perfect) {
    count++;
    if (ok) { combo++; maxCombo = Math.max(maxCombo, combo); if (perfect) { fx.push({ t: 0, s: combo > 1 ? `PERFECT x${combo}` : 'PERFECT!', x: W / 2, y: H * .36, good: 1 }); MG.add(10 * combo); SFX.combo(combo); } else if (combo > 2) fx.push({ t: 0, s: 'COMBO x' + combo, x: W / 2, y: H * .36 }); }
    info(); inLv++;
    if (inLv >= perLevel() && !dead) { level++; inLv = 0; fx.push({ t: 0, s: 'LEVEL ' + level, x: W / 2, y: H * .3, lv: 1 }); SFX.win(); setupGates(); spawnT = 1.3; MG.parts.confetti(50); return; }
    spawnT = .55;
  }
  function update(dt) {
    tutorialT += dt; flashBad = Math.max(0, flashBad - dt * 2); gateAnim = Math.max(0, gateAnim - dt * 2);
    for (const b of bokeh) { b.y -= b.s * dt; if (b.y < -90) { b.y = H + 90; b.x = rnd(0, W); } }
    for (const g of gates) { g.pulse = Math.max(0, g.pulse - dt * 2); g.bad = Math.max(0, g.bad - dt * 2.5); }
    for (const f of fx) f.t += dt / 1.2; fx = fx.filter(f => f.t < 1); for (const r of rings) r.t += dt * 2.2; rings = rings.filter(r => r.t < 1);
    if (dead) return;
    if (!ball && !halves.length) { spawnT -= dt; if (spawnT <= 0) spawn(); }
    const v = speed();
    if (ball) {
      ball.y += v * dt; ball.rot = lerp(ball.rot, 0, Math.min(1, dt * 14));
      if (hold) { holdT += dt; if (holdT > .12) { if (!ball.split) { ball.split = true; AU.noise(.25, .15, 1500, 2, 'bandpass', 0, 4000); AU.tone(880, .08, 'triangle', .12, 1400); MG.parts.burst(ball.x, ball.y, 10, ['#fff', COLS[ball.l].c, COLS[ball.r].c], 160, { shape: 3, life: .45 }); if (ball.solid) { loseLife('Ek rang wala mat todo!'); } } ball.spread += 230 * dt; if (Math.random() < .5) MG.parts.add({ x: ball.x + rnd(-ball.spread, ball.spread), y: ball.y + rnd(-6, 6), vx: rnd(-30, 30), vy: rnd(-40, 0), r: rnd(1.5, 3), col: '#fff', life: .4 }); } }
      if (ball.split && !hold || ball.y + BR >= gy - 4) {
        // release (or reached the gates): halves fall on their own
        const rx = ball.x, sp = ball.spread;
        if (ball.split || ball.spread > 0) { halves = [{ x: rx - sp - 2, y: ball.y, ci: ball.l, side: -1 }, { x: rx + sp + 2, y: ball.y, ci: ball.r, side: 1 }]; halves.forEach(h => { h.solid = ball.solid; }); ball.splitDone = true; if (ball.solid) halves.forEach(h => h.noScore = true); }
        else if (ball.y + BR >= gy - 4) { // never split
          if (ball.solid) { const ok = land({ x: ball.x, ci: ball.l, whole: true }); if (ok) { MG.pop('Shabash!', '#7dff8a', 22); MG.add(10); finishBall(true, false); } else { loseLife('Ghalat gate'); finishBall(false); } }
          else { MG.parts.burst(ball.x, gy, 20, [COLS[ball.l].c, COLS[ball.r].c], 200); loseLife('Todna tha!'); finishBall(false); }
          ball = null; return;
        }
        ball = null;
      }
    }
    if (halves.length) {
      let allDone = true;
      for (const h of halves) { if (h.done) continue; h.y += v * 1.15 * dt; if (h.y + BR * .6 >= gy) { h.done = true; h.ok = h.noScore ? false : land(h); } else allDone = false; }
      if (allDone) {
        const solid = halves[0].noScore, ok = halves.every(h => h.ok), perfect = halves.every(h => h.perfect);
        if (!solid && !ok) loseLife(halves.some(h => h.ok) ? 'Ek hissa ghalat' : 'Ghalat gate');
        if (!solid && ok) MG.add(10);
        halves = []; if (!dead) finishBall(ok && !solid, perfect);
      }
    }
  }
  function renderBg() {
    const key = W + 'x' + H + ':' + DPR + ':' + gy; if (bgK === key) return; bgK = key; bgC = mkCanvas(W * DPR, H * DPR); const c = bgC.getContext('2d'); c.scale(DPR, DPR);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a0a42'); g.addColorStop(.55, '#4a1878'); g.addColorStop(1, '#8a2a6a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const sp = c.createRadialGradient(W / 2, H * .25, 10, W / 2, H * .3, H * .7); sp.addColorStop(0, 'rgba(255,200,255,.16)'); sp.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sp; c.fillRect(0, 0, W, H);
    // glossy floor that the gates stand on
    const fg = c.createLinearGradient(0, gy - 20, 0, H); fg.addColorStop(0, 'rgba(10,0,25,0)'); fg.addColorStop(.25, 'rgba(10,0,25,.55)'); fg.addColorStop(1, 'rgba(5,0,15,.9)'); c.fillStyle = fg; c.fillRect(0, gy - 20, W, H - gy + 20);
    c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(0, gy + 100, W, 1);
    FX.vignette(c, W, H, .45);
    orbs = COLS.map(o => glowSprite(64, o.c)); // soft bokeh lights
  }
  function shape(c, sh, x, y, r, col) {
    c.fillStyle = col; c.beginPath();
    if (sh === 0) c.arc(x, y, r, 0, TAU);
    else if (sh === 1) { rr(c, x - r * .85, y - r * .85, r * 1.7, r * 1.7, r * .25); }
    else if (sh === 2) { c.moveTo(x, y - r); c.lineTo(x + r, y + r * .8); c.lineTo(x - r, y + r * .8); c.closePath(); }
    else if (sh === 3) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .45 : r * 1.05; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.closePath(); }
    else if (sh === 4) { c.moveTo(x, y - r); c.lineTo(x + r * .8, y); c.lineTo(x, y + r); c.lineTo(x - r * .8, y); c.closePath(); }
    else { c.moveTo(x, y + r * .9); c.bezierCurveTo(x - r * 1.4, y - r * .1, x - r * .6, y - r * 1.2, x, y - r * .4); c.bezierCurveTo(x + r * .6, y - r * 1.2, x + r * 1.4, y - r * .1, x, y + r * .9); }
    c.fill();
  }
  function emboss(c, sh, x, y, r) { shape(c, sh, x, y + 1.2, r, 'rgba(0,0,0,.28)'); shape(c, sh, x, y, r, 'rgba(255,255,255,.92)'); }
  function halfBall(c, x, y, ci, side, rot = 0, glow = 0) { // side -1 = left half, 1 = right half, 0 = whole: a glossy candy sphere
    const col = COLS[ci].c, sp = FX.sphere(BR, col); c.save(); c.translate(x, y); c.rotate(rot);
    if (side) { c.beginPath(); if (side < 0) c.rect(-BR - 6, -BR - 6, BR + 6, BR * 2 + 12); else c.rect(0, -BR - 6, BR + 6, BR * 2 + 12); c.clip(); }
    c.drawImage(sp.cv, -sp.S / 2, -sp.S / 2, sp.S, sp.S);
    if (side) { const g = c.createLinearGradient(side * -3, 0, 0, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, glow ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.35)'); c.fillStyle = g; c.fillRect(side < 0 ? -4 : 0, -BR, 4, BR * 2); } // the cut face catches the light
    c.restore();
    emboss(c, COLS[ci].sh, x + side * BR * .42, y + 1, BR * .26);
  }
  function gateDraw(c, gt, t) {
    const col = COLS[gt.ci].c, x = gt.x - gt.w / 2 + 6, w = gt.w - 12, gh = 96, y = gy + gateAnim * 120;
    FX.drawShadow(c, x, y, w, gh, 16, 10, .6, 0, 8);
    // glass bin: coloured body, a dark mouth and a bright rim
    const gg = c.createLinearGradient(x, y, x + w, y + gh); gg.addColorStop(0, shade(col, .35)); gg.addColorStop(.45, col); gg.addColorStop(1, shade(col, -.5)); c.fillStyle = gg; rr(c, x, y, w, gh, 16); c.fill();
    const mouth = c.createLinearGradient(0, y + 8, 0, y + gh - 18); mouth.addColorStop(0, 'rgba(0,0,0,.6)'); mouth.addColorStop(1, 'rgba(0,0,0,.15)'); c.fillStyle = mouth; rr(c, x + 8, y + 9, w - 16, gh - 28, 12); c.fill();
    c.fillStyle = 'rgba(255,255,255,.5)'; rr(c, x + 4, y + 3, w - 8, 7, 4); c.fill(); c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, x + 5, y + 12, 6, gh - 30, 3); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.2; rr(c, x + .5, y + .5, w - 1, gh - 1, 16); c.stroke();
    if (gt.pulse) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = gt.pulse * .8; c.drawImage(orbs[gt.ci], gt.x - w * .7, y - 40, w * 1.4, 120); c.restore(); c.globalAlpha = gt.pulse * .5; c.fillStyle = '#fff'; rr(c, x, y, w, gh, 16); c.fill(); c.globalAlpha = 1; }
    if (gt.bad) { c.globalAlpha = gt.bad * .6; c.fillStyle = '#20202a'; rr(c, x, y, w, gh, 16); c.fill(); c.globalAlpha = 1; }
    emboss(c, COLS[gt.ci].sh, gt.x, y + 40, 16);
    txt(c, COLS[gt.ci].n, gt.x, y + gh - 12, 11, '#fff', 'center', 900);
    // reflection on the glossy floor
    c.save(); c.globalAlpha = .18; c.translate(0, (y + gh) * 2 + 4); c.scale(1, -1); c.fillStyle = gg; rr(c, x, y + gh - 30, w, 30, 10); c.fill(); c.restore();
  }
  function draw(c, t) {
    renderBg(); c.drawImage(bgC, 0, 0, W, H);
    c.save(); c.globalCompositeOperation = 'lighter'; for (const b of bokeh) { c.globalAlpha = b.a; c.drawImage(orbs[b.c], b.x - b.r, b.y - b.r, b.r * 2, b.r * 2); } c.restore();
    if (flashBad) { c.fillStyle = `rgba(255,40,80,${flashBad * .3})`; c.fillRect(0, 0, W, H); }
    // guide beams from gate centres
    for (const gt of gates) { const g = c.createLinearGradient(0, MG.top + 60, 0, gy); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, COLS[gt.ci].c + '30'); c.fillStyle = g; c.fillRect(gt.x - 10, MG.top + 60, 20, gy - MG.top - 60); c.setLineDash([3, 9]); c.lineWidth = 2; c.strokeStyle = COLS[gt.ci].c + '66'; c.beginPath(); c.moveTo(gt.x, MG.top + 60); c.lineTo(gt.x, gy - 6); c.stroke(); c.setLineDash([]); }
    for (const gt of gates) gateDraw(c, gt, t);
    for (const r of rings) { c.save(); c.globalAlpha = (1 - r.t) * .8; c.strokeStyle = r.col; c.lineWidth = 4 * (1 - r.t) + 1; c.beginPath(); c.ellipse(r.x, r.y, 10 + r.t * 70, 4 + r.t * 18, 0, 0, TAU); c.stroke(); c.restore(); }
    // falling: soft shadow on the floor under each ball
    const shadowAt = (x, y) => { const k = clamp((y - MG.top) / (gy - MG.top), 0, 1); c.fillStyle = `rgba(0,0,0,${.1 + k * .25})`; c.beginPath(); c.ellipse(x, gy - 4, BR * (.5 + k * .5), 5, 0, 0, TAU); c.fill(); };
    for (const h of halves) if (!h.done) { shadowAt(h.x, h.y); halfBall(c, h.x, h.y, h.ci, h.side); }
    if (ball) {
      shadowAt(ball.x, ball.y);
      if (ball.spread > 0) { const bx1 = ball.x - ball.spread, bx2 = ball.x + ball.spread; const lg = c.createLinearGradient(bx1, 0, bx2, 0); lg.addColorStop(0, COLS[ball.l].c); lg.addColorStop(.5, '#fff'); lg.addColorStop(1, COLS[ball.r].c);
        c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = lg; c.lineWidth = 8 + Math.sin(t * 40) * 2; c.globalAlpha = .35; c.beginPath(); c.moveTo(bx1, ball.y); c.lineTo(bx2, ball.y); c.stroke(); c.globalAlpha = 1; c.lineWidth = 3; c.stroke(); c.restore();
        halfBall(c, bx1 - 2, ball.y, ball.l, -1, 0, 1); halfBall(c, bx2 + 2, ball.y, ball.r, 1, 0, 1); }
      else {
        c.save(); c.translate(ball.x, ball.y); c.rotate(ball.rot); halfBall(c, 0, 0, ball.l, ball.solid ? 0 : -1); if (!ball.solid) halfBall(c, 0, 0, ball.r, 1); c.restore();
        if (!ball.solid) { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ball.x, ball.y - BR + 2); c.lineTo(ball.x, ball.y + BR - 2); c.stroke(); }
        if (ball.solid) { c.save(); c.translate(ball.x, ball.y); c.rotate(t * 1.5); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.setLineDash([5, 4]); c.beginPath(); c.arc(0, 0, BR + 7, 0, TAU); c.stroke(); c.restore(); c.setLineDash([]); txt(c, 'MAT TODO', ball.x, ball.y - BR - 16, 11, '#fff', 'center', 900); }
        if (ball.ulta) { c.strokeStyle = '#ffe14d'; c.lineWidth = 3; c.beginPath(); c.arc(ball.x, ball.y, BR + 9, -2.5, .3); c.stroke(); c.fillStyle = '#ffe14d'; c.beginPath(); const ax = ball.x + Math.cos(.3) * (BR + 9), ay = ball.y + Math.sin(.3) * (BR + 9); c.moveTo(ax + 7, ay - 4); c.lineTo(ax - 4, ay + 8); c.lineTo(ax - 6, ay - 6); c.fill(); txt(c, 'ULTA: TAP', ball.x, ball.y - BR - 18, 11, '#ffe14d', 'center', 900); }
      }
    }
    // hearts, level and level progress
    for (let i = 0; i < 3; i++) { if (i < lives) { c.save(); c.shadowColor = 'rgba(255,40,80,.6)'; c.shadowBlur = 8; shape(c, 5, 24 + i * 26, MG.top + 18, 10, '#ff3b5c'); c.restore(); shape(c, 5, 21 + i * 26, MG.top + 15, 3.5, 'rgba(255,255,255,.6)'); } else shape(c, 5, 24 + i * 26, MG.top + 18, 10, 'rgba(255,255,255,.2)'); }
    txt(c, 'LEVEL ' + level, W - 14, MG.top + 14, 14, '#fff', 'right', 900);
    c.fillStyle = 'rgba(255,255,255,.15)'; rr(c, W - 94, MG.top + 26, 80, 6, 3); c.fill(); c.fillStyle = '#5fd3ff'; rr(c, W - 94, MG.top + 26, 80 * inLv / perLevel(), 6, 3); c.fill();
    for (const f of fx) FX.popText(c, f.s, f.x, f.y, f.lv ? 40 : f.bad ? 24 : 30, f.t, f.bad ? ['#ffd0d8', '#ff5a7a', '#c0143a'] : f.good ? ['#eaffea', '#7dff8a', '#1fbf5a'] : f.lv ? ['#e8fbff', '#5fd3ff', '#2a6aff'] : undefined, f.bad ? '#3a0010' : f.good ? '#063010' : f.lv ? '#06204a' : undefined);
    if (tutorialT < 6 && level === 1) { c.globalAlpha = Math.min(1, 6 - tutorialT); txt(c, 'Daba ke rakho = gola toote', W / 2, H * .46, 17, '#fff', 'center', 900); txt(c, 'Har hissa apne rang ke gate par: chhoro!', W / 2, H * .46 + 26, 14, '#ffe14d', 'center', 800); c.globalAlpha = 1; }
  }
  MG.register({
    id: 'splitter', name: 'Do Hisse', sub: 'Gola todo, rang milao', grad: ['#ff6a3d', '#c21f8a'],
    music: { bpm: 112, key: 'C', scale: MAJ, prog: [0, 5, 3, 4], arp: [0, 4, 2, 4, 7, 4, 2, 4], mel: [4, 4, 5, 7, null, 5, 4, 2, 0, null], wave: 'triangle', perc: true },
    howto: ['Do rang ka gola neeche girta hai. Screen ko <b style="all:unset;color:#ffd75a">daba ke rakho</b>: gola do hisson mein toot kar phailta hai.', 'Jab har hissa apne rang ke gate ke upar ho, ungli chhoro. Beech mein gire = Perfect!', 'Ek rang wala gola (MAT TODO): bilkul mat dabao, woh khud apne gate mein jayega.', 'ULTA gola: pehle jaldi se ek tap karo (ghoom jayega), phir daba ke todo. 3 dil hain.'],
    start, update, draw, resize() { gy = H - 130 - MG.bottom; bgK = ''; if (gates) { const n = gates.length; gates.forEach((g, i) => { g.x = W * (i + .5) / n; g.w = W / n; }); } },
    down() { hold = true; holdT = 0; },
    up() { if (hold && holdT <= .12 && ball && !ball.split) { if (ball.ulta) { ball.ulta = false; const l = ball.l; ball.l = ball.r; ball.r = l; ball.rot = Math.PI; AU.tone(700, .1, 'triangle', .2, 1000); MG.add(5); } } hold = false; holdT = 0; },
    key(k, d) { if (k === ' ') { if (d) this.down(); else this.up(); } },
    preview(c, w, h, t) {
      const ph = (t % 3) / 3, y = 18 + ph * (h - 60), sp = ph > .45 ? Math.min(w * .22, (ph - .45) * w * .8) : 0;
      const cols = ['#ff3b5c', '#2f8bff'];
      [w * .27, w * .73].forEach((x, i) => { c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, x - w * .2, h - 34, w * .4, 30, 8); c.fill(); c.fillStyle = cols[i]; rr(c, x - w * .2, h - 36, w * .4, 30, 8); c.fill(); });
      const r = 16; [[-1, cols[0]], [1, cols[1]]].forEach(([s, col]) => { c.fillStyle = col; c.beginPath(); if (s < 0) c.arc(w / 2 - sp, y, r, Math.PI / 2, Math.PI * 1.5); else c.arc(w / 2 + sp, y, r, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fill(); });
      if (sp > 0) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(w / 2 - sp, y); c.lineTo(w / 2 + sp, y); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(w / 2 - sp - 6, y - 7, 5, 3, -.5, 0, TAU); c.fill();
    }
  });
})();
