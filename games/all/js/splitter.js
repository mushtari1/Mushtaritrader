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
  let gates, ball, halves, level, count, lives, combo, hold, holdT, dead, gy, spawnT, flashBad, bokeh, gateAnim, tutorialT, flips;
  function ngates() { return Math.min(5, 2 + Math.floor((level - 1) / 2)); }
  function setupGates() {
    const n = ngates(), order = shuffle([0, 1, 2, 3, 4, 5]).slice(0, n);
    gates = order.map((ci, i) => ({ ci, x: W * (i + .5) / n, w: W / n, pulse: 0 })); gateAnim = 1;
  }
  function start() {
    level = 1; count = 0; lives = 3; combo = 0; hold = false; holdT = 0; dead = false; halves = []; ball = null; spawnT = .6; flashBad = 0; tutorialT = 0; flips = 0;
    gy = H - 130 - MG.bottom; setupGates();
    bokeh = Array.from({ length: 16 }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(20, 70), s: rnd(5, 18), c: pick(COLS).c }));
    info();
  }
  function info() { MG.setInfo(`Level ${level}  ·  ${'♥'.repeat(lives)}${'♡'.repeat(3 - lives)}  ·  Combo x${Math.max(1, combo)}`); }
  function speed() { return Math.min(360, 125 + level * 20); }
  function spawn() {
    const n = gates.length, solid = level >= 3 && Math.random() < .22, ulta = !solid && level >= 5 && Math.random() < .3;
    let i, j; if (n === 2 || Math.random() < .55) { i = rint(0, n - 2); j = i + 1; } else { i = rint(0, n - 2); j = rint(i + 1, n - 1); }
    if (solid) { const g = rint(0, n - 1); ball = { x: gates[g].x, y: MG.top + 20, l: gates[g].ci, r: gates[g].ci, solid: true, spread: 0, rot: 0, ulta: false, split: false }; }
    else { const a = gates[i].ci, b = gates[j].ci; ball = { x: (gates[i].x + gates[j].x) / 2, y: MG.top + 20, l: ulta ? b : a, r: ulta ? a : b, solid: false, ulta, spread: 0, rot: 0, split: false }; }
    ball.y0 = ball.y; AU.tone(500, .08, 'sine', .15, 700);
  }
  function land(h) { // a half (or a whole ball) reaches the gate row
    let gi = -1; for (let k = 0; k < gates.length; k++) if (Math.abs(h.x - gates[k].x) < gates[k].w / 2 - 6) gi = k;
    const ok = gi >= 0 && gates[gi].ci === h.ci;
    if (ok) { const off = Math.abs(h.x - gates[gi].x) / (gates[gi].w / 2); const perfect = off < .25; gates[gi].pulse = 1; MG.add((perfect ? 15 : 10) * Math.max(1, combo)); if (perfect && !h.whole) h.perfect = true;
      AU.tone(520 + gates[gi].ci * 70, .12, 'triangle', .2); MG.parts.burst(h.x, gy, 18, [COLS[h.ci].c, '#fff'], 220, { g: 300, life: .6 }); }
    else { MG.parts.burst(h.x, gy, 14, ['#555', '#888'], 160, { g: 300 }); }
    return ok;
  }
  function loseLife(msg) { lives--; combo = 0; flashBad = 1; MG.shake(8); MG.vibrate(80); SFX.bad(); MG.pop(msg, '#ff5a7a', 24); info(); if (lives <= 0) { dead = true; MG.over({ title: 'Khel Khatam', sub: 'Do Hisse', lines: [['Level', level], ['Gole', count]], delay: 900 }); } }
  function finishBall(ok, perfect) {
    count++;
    if (ok) { combo++; if (perfect) { MG.pop(combo > 1 ? `Perfect! Combo x${combo}` : 'Perfect!', '#7dff8a'); MG.add(10 * combo); } else if (combo > 2) MG.pop('Combo x' + combo, '#ffd75a', 22); }
    info();
    if (count % 8 === 0 && !dead) { level++; MG.pop('Level ' + level + '!', '#5fd3ff', 34); SFX.win(); setupGates(); }
    spawnT = .55;
  }
  function update(dt) {
    tutorialT += dt; flashBad = Math.max(0, flashBad - dt * 2); gateAnim = Math.max(0, gateAnim - dt * 2);
    for (const b of bokeh) { b.y -= b.s * dt; if (b.y < -80) { b.y = H + 80; b.x = rnd(0, W); } }
    for (const g of gates) g.pulse = Math.max(0, g.pulse - dt * 2);
    if (dead) return;
    if (!ball && !halves.length) { spawnT -= dt; if (spawnT <= 0) spawn(); }
    const v = speed();
    if (ball) {
      ball.y += v * dt; ball.rot = lerp(ball.rot, 0, Math.min(1, dt * 14));
      if (hold) { holdT += dt; if (holdT > .12) { if (!ball.split) { ball.split = true; AU.noise(.25, .15, 1500, 2, 'bandpass', 0, 4000); if (ball.solid) { loseLife('Ek rang wala mat todo!'); } } ball.spread += 230 * dt; if (Math.random() < .5) MG.parts.add({ x: ball.x + rnd(-ball.spread, ball.spread), y: ball.y + rnd(-6, 6), vx: rnd(-30, 30), vy: rnd(-40, 0), r: rnd(1.5, 3), col: '#fff', life: .4 }); } }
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
  function shape(c, sh, x, y, r, col) {
    c.fillStyle = col; c.beginPath();
    if (sh === 0) c.arc(x, y, r, 0, TAU);
    else if (sh === 1) { c.rect(x - r * .85, y - r * .85, r * 1.7, r * 1.7); }
    else if (sh === 2) { c.moveTo(x, y - r); c.lineTo(x + r, y + r * .8); c.lineTo(x - r, y + r * .8); c.closePath(); }
    else if (sh === 3) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .45 : r * 1.05; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.closePath(); }
    else if (sh === 4) { c.moveTo(x, y - r); c.lineTo(x + r * .8, y); c.lineTo(x, y + r); c.lineTo(x - r * .8, y); c.closePath(); }
    else { c.moveTo(x, y + r * .9); c.bezierCurveTo(x - r * 1.4, y - r * .1, x - r * .6, y - r * 1.2, x, y - r * .4); c.bezierCurveTo(x + r * .6, y - r * 1.2, x + r * 1.4, y - r * .1, x, y + r * .9); }
    c.fill();
  }
  function halfBall(c, x, y, ci, side, rot = 0, glow = 0) { // side -1 = left half, 1 = right half, 0 = whole
    const col = COLS[ci].c; c.save(); c.translate(x, y); c.rotate(rot);
    c.beginPath(); if (side === 0) c.arc(0, 0, BR, 0, TAU); else if (side < 0) { c.arc(0, 0, BR, Math.PI / 2, Math.PI * 1.5); c.closePath(); } else { c.arc(0, 0, BR, -Math.PI / 2, Math.PI / 2); c.closePath(); }
    const g = c.createRadialGradient(-BR * .35, -BR * .4, 2, 0, 0, BR * 1.1); g.addColorStop(0, shade(col, .55)); g.addColorStop(.55, col); g.addColorStop(1, shade(col, -.45)); c.fillStyle = g; c.fill();
    if (glow) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.55)'; if (side <= 0) { c.beginPath(); c.ellipse(-BR * .4, -BR * .45, BR * .22, BR * .12, -.6, 0, TAU); c.fill(); }
    c.restore();
    shape(c, COLS[ci].sh, x + side * BR * .42 + (side === 0 ? 0 : 0), y + 1, BR * .26, 'rgba(255,255,255,.85)');
  }
  function draw(c, t) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a0d5e'); g.addColorStop(.6, '#5a1a8a'); g.addColorStop(1, '#b0306e'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (const b of bokeh) { c.globalAlpha = .12; c.fillStyle = b.c; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); } c.globalAlpha = 1;
    if (flashBad) { c.fillStyle = `rgba(255,40,80,${flashBad * .3})`; c.fillRect(0, 0, W, H); }
    // guide lines from gate centres
    c.setLineDash([4, 8]); c.lineWidth = 2; for (const gt of gates) { c.strokeStyle = COLS[gt.ci].c + '55'; c.beginPath(); c.moveTo(gt.x, MG.top + 60); c.lineTo(gt.x, gy - 6); c.stroke(); } c.setLineDash([]);
    // gates
    const gh = 96;
    for (const gt of gates) {
      const col = COLS[gt.ci].c, x = gt.x - gt.w / 2 + 6, w = gt.w - 12, y = gy + gateAnim * 120;
      c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, x, y + 6, w, gh, 16); c.fill();
      const gg = c.createLinearGradient(0, y, 0, y + gh); gg.addColorStop(0, shade(col, .25)); gg.addColorStop(1, shade(col, -.45)); c.fillStyle = gg; rr(c, x, y, w, gh, 16); c.fill();
      c.fillStyle = 'rgba(0,0,0,.28)'; rr(c, x + 8, y + 10, w - 16, gh - 28, 12); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, x + 4, y + 3, w - 8, 10, 5); c.fill();
      if (gt.pulse) { c.globalAlpha = gt.pulse; c.fillStyle = '#fff'; rr(c, x, y, w, gh, 16); c.fill(); c.globalAlpha = 1; }
      shape(c, COLS[gt.ci].sh, gt.x, y + 40, 16, '#fff');
      txt(c, COLS[gt.ci].n, gt.x, y + gh - 12, 11, '#fff', 'center', 900);
    }
    // halves in flight
    for (const h of halves) if (!h.done) halfBall(c, h.x, h.y, h.ci, h.side);
    if (ball) {
      if (ball.spread > 0) { const bx1 = ball.x - ball.spread, bx2 = ball.x + ball.spread; const lg = c.createLinearGradient(bx1, 0, bx2, 0); lg.addColorStop(0, COLS[ball.l].c); lg.addColorStop(.5, '#fff'); lg.addColorStop(1, COLS[ball.r].c); c.strokeStyle = lg; c.lineWidth = 4 + Math.sin(t * 40) * 1.5; c.beginPath(); c.moveTo(bx1, ball.y); c.lineTo(bx2, ball.y); c.stroke();
        halfBall(c, bx1 - 2, ball.y, ball.l, -1, 0, 1); halfBall(c, bx2 + 2, ball.y, ball.r, 1, 0, 1); }
      else {
        c.save(); c.translate(ball.x, ball.y); c.rotate(ball.rot); halfBall(c, 0, 0, ball.l, ball.solid ? 0 : -1); if (!ball.solid) halfBall(c, 0, 0, ball.r, 1); c.restore();
        if (!ball.solid) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(ball.x, ball.y - BR); c.lineTo(ball.x, ball.y + BR); c.stroke(); }
        if (ball.solid) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.setLineDash([5, 4]); c.beginPath(); c.arc(ball.x, ball.y, BR + 7, 0, TAU); c.stroke(); c.setLineDash([]); txt(c, 'MAT TODO', ball.x, ball.y - BR - 16, 11, '#fff', 'center', 900); }
        if (ball.ulta) { c.strokeStyle = '#ffe14d'; c.lineWidth = 3; c.beginPath(); c.arc(ball.x, ball.y, BR + 9, -2.5, .3); c.stroke(); c.fillStyle = '#ffe14d'; c.beginPath(); const ax = ball.x + Math.cos(.3) * (BR + 9), ay = ball.y + Math.sin(.3) * (BR + 9); c.moveTo(ax + 7, ay - 4); c.lineTo(ax - 4, ay + 8); c.lineTo(ax - 6, ay - 6); c.fill(); txt(c, 'ULTA: TAP', ball.x, ball.y - BR - 18, 11, '#ffe14d', 'center', 900); }
      }
    }
    // hearts and level
    for (let i = 0; i < 3; i++) shape(c, 5, 24 + i * 26, MG.top + 18, 10, i < lives ? '#ff3b5c' : 'rgba(255,255,255,.2)');
    txt(c, 'LEVEL ' + level, W - 14, MG.top + 18, 14, '#fff', 'right', 900);
    if (tutorialT < 6 && level === 1) { c.globalAlpha = Math.min(1, 6 - tutorialT); txt(c, 'Daba ke rakho = gola toote', W / 2, H * .42, 17, '#fff', 'center', 900); txt(c, 'Har hissa apne rang ke gate par: chhoro!', W / 2, H * .42 + 26, 14, '#ffe14d', 'center', 800); c.globalAlpha = 1; }
  }
  MG.register({
    id: 'splitter', name: 'Do Hisse', sub: 'Gola todo, rang milao', grad: ['#ff6a3d', '#c21f8a'],
    music: { bpm: 112, key: 'C', scale: MAJ, prog: [0, 5, 3, 4], arp: [0, 4, 2, 4, 7, 4, 2, 4], mel: [4, 4, 5, 7, null, 5, 4, 2, 0, null], wave: 'triangle', perc: true },
    howto: ['Do rang ka gola neeche girta hai. Screen ko <b style="all:unset;color:#ffd75a">daba ke rakho</b>: gola do hisson mein toot kar phailta hai.', 'Jab har hissa apne rang ke gate ke upar ho, ungli chhoro. Beech mein gire = Perfect!', 'Ek rang wala gola (MAT TODO): bilkul mat dabao, woh khud apne gate mein jayega.', 'ULTA gola: pehle jaldi se ek tap karo (ghoom jayega), phir daba ke todo. 3 dil hain.'],
    start, update, draw, resize() { gy = H - 130 - MG.bottom; if (gates) { const n = gates.length; gates.forEach((g, i) => { g.x = W * (i + .5) / n; g.w = W / n; }); } },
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
