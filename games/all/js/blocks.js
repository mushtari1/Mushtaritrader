'use strict';
/* 9. Mushtari Blocks: drag gem-coloured block pieces onto an 8x8 board. Full rows or columns clear.
   Combos (several lines at once) and streaks (clears in a row) give bonuses. Game over when no piece fits.
   Fair mix: every new set of 3 always has pieces that fit, and early sets are kept small and friendly.
   Bonus gems: some cells carry a sparkling star; clearing a line with one gives +50. */
(() => {
  const N = 8;
  const GEMS = ['#c41a3a', '#13965a', '#2458c8', '#e0a316', '#8a3fc8', '#1aa3b4']; // ruby, emerald, sapphire, topaz, amethyst, aquamarine
  const SHAPES = [
    [[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]],
    [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]],
    [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
    [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]],
    [[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [2, 0], [0, 1]], [[0, 0], [1, 0], [1, 1], [1, 2]], [[2, 0], [0, 1], [1, 1], [2, 1]],
    [[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [0, 1], [1, 1], [0, 2]], [[1, 0], [0, 1], [1, 1], [1, 2]],
    [[0, 0], [1, 0], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]],
    [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]]
  ];
  const WEIGHT = SHAPES.map(s => s.length <= 1 ? 1 : s.length >= 9 ? 1 : s.length >= 5 ? 2 : 3);
  const PRAISE = ['', 'SHABAASH!', 'KAMAAL!', 'ZABARDAST!', 'MUSHTARI COMBO!'];
  let grid, bonus, tray, drag, gx, gy, cs, score, streak, clears, dead, anim, spr, sprSize, trayY, placedN, tut, bgC, bgKey, warnT, warnOn, flashT, ring;

  /* ---------- art ---------- */
  function blockSprite(col, s) { // glossy bevelled gem
    const cv = mkCanvas(s * DPR, s * DPR), c = cv.getContext('2d'); c.scale(DPR, DPR); const p = s * .05, r = s * .18, i = s * .2;
    c.fillStyle = shade(col, -.55); rr(c, p, p + s * .04, s - p * 2, s - p * 2, r); c.fill();
    const g = c.createLinearGradient(0, 0, s, s); g.addColorStop(0, shade(col, .4)); g.addColorStop(.5, col); g.addColorStop(1, shade(col, -.32)); c.fillStyle = g; rr(c, p, p, s - p * 2, s - p * 2.4, r); c.fill();
    c.fillStyle = 'rgba(255,255,255,.38)'; c.beginPath(); c.moveTo(p + r * .5, p + 1); c.lineTo(s - p - r * .5, p + 1); c.lineTo(s - i, i); c.lineTo(i, i); c.fill();
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.moveTo(p + r * .5, s - p * 2.4); c.lineTo(s - p - r * .5, s - p * 2.4); c.lineTo(s - i, s - i); c.lineTo(i, s - i); c.fill();
    c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(p + 1, p + r); c.lineTo(i, i); c.lineTo(i, s - i); c.lineTo(p + 1, s - p * 3); c.fill();
    c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.moveTo(s - p - 1, p + r); c.lineTo(s - i, i); c.lineTo(s - i, s - i); c.lineTo(s - p - 1, s - p * 3); c.fill();
    // table facet: light enters top-left and glows back out of the lower right, like a cut stone
    const tg = c.createLinearGradient(i, i, s - i, s - i); tg.addColorStop(0, shade(col, .5)); tg.addColorStop(.55, shade(col, -.08)); tg.addColorStop(1, shade(col, .05)); c.fillStyle = tg; rr(c, i, i, s - i * 2, s - i * 2, s * .05); c.fill();
    c.save(); rr(c, i, i, s - i * 2, s - i * 2, s * .05); c.clip();
    const gl = c.createRadialGradient(s * .66, s * .68, 1, s * .66, s * .68, s * .38); gl.addColorStop(0, shade(col, .55)); gl.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = .55; c.fillStyle = gl; c.fillRect(0, 0, s, s); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = s * .035; for (const o of [-.1, .14]) { c.beginPath(); c.moveTo(s * (o + .1), s); c.lineTo(s * (o + .9), 0); c.stroke(); } // two reflection streaks
    c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 1; c.beginPath(); c.moveTo(i, i); c.lineTo(s - i, s - i); c.moveTo(s - i, i); c.lineTo(i, s - i); c.stroke(); // faint facet lines
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; rr(c, i + .5, i + .5, s - i * 2 - 1, s - i * 2 - 1, s * .05); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(i + s * .12, i + s * .09, s * .09, s * .04, -.6, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(s - i - s * .06, s - i - s * .07, s * .025, 0, TAU); c.fill();
    return cv;
  }
  function sprites() { if (sprSize !== cs + ':' + DPR) { sprSize = cs + ':' + DPR; spr = GEMS.map(g => blockSprite(g, cs)); } return spr; }
  function starShape(c, x, y, r, rot = 0) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = rot + i * Math.PI / 4, k = i % 2 ? r * .38 : r; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.closePath(); }
  function crown(c, x, y, s) { c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(x - s, y + s * .55); c.lineTo(x - s, y - s * .35); c.lineTo(x - s * .5, y + s * .05); c.lineTo(x, y - s * .6); c.lineTo(x + s * .5, y + s * .05); c.lineTo(x + s, y - s * .35); c.lineTo(x + s, y + s * .55); c.closePath(); c.fill(); c.strokeStyle = '#a06a00'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#e8173f'; c.beginPath(); c.arc(x, y + s * .2, s * .16, 0, TAU); c.fill(); c.fillStyle = '#fff6c2'; for (const dx of [-1, 0, 1]) { c.beginPath(); c.arc(x + dx * s, y - s * (dx ? .35 : .6), s * .12, 0, TAU); c.fill(); } }
  function renderBg() {
    const key = W + 'x' + H + ':' + DPR + ':' + cs; if (bgKey === key) return; bgKey = key;
    bgC = mkCanvas(W * DPR, H * DPR); const c = bgC.getContext('2d'); c.scale(DPR, DPR);
    const g = c.createRadialGradient(W / 2, H * .38, 30, W / 2, H * .5, H * .85); g.addColorStop(0, '#173a8c'); g.addColorStop(.55, '#0c1f5a'); g.addColorStop(1, '#050b26'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    let sd = 11; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 140; i++) { const x = rn() * W, y = rn() * H, r = rn() < .9 ? rn() * 1.2 + .3 : rn() * 2 + 1; c.fillStyle = `rgba(255,255,255,${.25 + rn() * .6})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    for (let i = 0; i < 6; i++) { const x = rn() * W, y = rn() * H; c.fillStyle = 'rgba(200,220,255,.5)'; starShape(c, x, y, 5 + rn() * 4); c.fill(); }
    const neb = c.createRadialGradient(W * .8, H * .2, 5, W * .8, H * .2, W * .6); neb.addColorStop(0, 'rgba(160,80,255,.18)'); neb.addColorStop(1, 'rgba(160,80,255,0)'); c.fillStyle = neb; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, gx - 10, gy - 6, cs * N + 20, cs * N + 20, 20); c.fill();
    const wg = c.createLinearGradient(0, gy - 10, 0, gy + cs * N + 10); wg.addColorStop(0, '#13296e'); wg.addColorStop(1, '#0a1a4c'); c.fillStyle = wg; rr(c, gx - 10, gy - 10, cs * N + 20, cs * N + 20, 20); c.fill();
    c.strokeStyle = 'rgba(120,170,255,.45)'; c.lineWidth = 2; c.stroke();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const cx = gx + x * cs, cy = gy + y * cs; c.fillStyle = 'rgba(0,0,20,.35)'; rr(c, cx + 2, cy + 3, cs - 4, cs - 4, cs * .2); c.fill(); const cg = c.createLinearGradient(0, cy, 0, cy + cs); cg.addColorStop(0, 'rgba(90,130,230,.22)'); cg.addColorStop(1, 'rgba(60,90,190,.12)'); c.fillStyle = cg; rr(c, cx + 2, cy + 2, cs - 4, cs - 4, cs * .2); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.06)'; rr(c, 8, trayY - 14, W - 16, cs * 3.2 + 8, 22); c.fill(); c.strokeStyle = 'rgba(140,180,255,.2)'; c.lineWidth = 1.5; c.stroke();
  }

  /* ---------- rules ---------- */
  function layout() {
    const top = MG.top + 62, sz = Math.min(W - 24, (H - top - MG.bottom) * .6); cs = Math.floor(sz / N); gx = Math.round((W - cs * N) / 2); gy = top;
    trayY = gy + cs * N + Math.max(34, (H - MG.bottom - (gy + cs * N) - cs * 3.2) / 2); sprites(); bgKey = null;
  }
  function start() { grid = Array.from({ length: N }, () => Array(N).fill(-1)); bonus = new Set(); score = 0; streak = 0; clears = 0; dead = false; anim = []; drag = null; placedN = 0; tut = 0; warnT = 0; warnOn = false; flashT = 0; ring = []; layout(); refill(); MG.setScore(0); info(); }
  function info() { MG.setInfo(`Lines ${clears}  ·  Streak ${streak}`); }
  function mkPiece(i) { const sh = SHAPES[i]; return { si: i, cells: sh, w: Math.max(...sh.map(c => c[0])) + 1, h: Math.max(...sh.map(c => c[1])) + 1, col: rint(0, GEMS.length - 1), pop: 0, gem: placedN > 6 && Math.random() < .1 ? rint(0, sh.length - 1) : -1 }; }
  function randPiece(maxCells) { const ok = SHAPES.map((s, i) => s.length <= maxCells ? WEIGHT[i] : 0), tot = ok.reduce((a, b) => a + b); let r = Math.random() * tot, i = 0; while (r > ok[i]) { r -= ok[i]; i++; } return mkPiece(i); }
  const filled = () => grid.reduce((a, r) => a + r.filter(v => v >= 0).length, 0);
  function refill() { // fair mix: never 3 impossible pieces; early on, smaller pieces and all of them must fit
    const early = placedN < 12, maxC = early ? 5 : 9, need = early ? 3 : filled() > 40 ? 1 : 2;
    let best = null, bestFit = -1;
    for (let tries = 0; tries < 40; tries++) {
      const set = [randPiece(maxC), randPiece(maxC), randPiece(maxC)];
      if (set.filter(p => p.cells.length >= 6).length > 1) continue; // never two giant pieces together
      const nf = set.filter(p => anyFit(p)).length; if (nf > bestFit) { best = set; bestFit = nf; } if (nf >= need) break;
    }
    if (bestFit === 0) best[0] = mkPiece(0); // a single block always has a chance
    tray = best; tray.forEach((p, i) => { p.pop = 1 + i * .18; }); AU.tone(880, .05, 'triangle', .1); AU.tone(1175, .06, 'triangle', .08, 0, .05);
  }
  function fits(p, cx, cy) { for (const [x, y] of p.cells) { const X = cx + x, Y = cy + y; if (X < 0 || Y < 0 || X >= N || Y >= N || grid[Y][X] >= 0) return false; } return true; }
  function anyFit(p) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(p, x, y)) return true; return false; }
  function linesIf(p, cx, cy) { const g = grid.map(r => r.slice()); for (const [x, y] of p.cells) g[cy + y][cx + x] = p.col; const rows = [], cols = []; for (let i = 0; i < N; i++) { if (g[i].every(v => v >= 0)) rows.push(i); if (g.every(r => r[i] >= 0)) cols.push(i); } return { rows, cols }; }
  function place(i, cx, cy) {
    const p = tray[i]; p.cells.forEach(([x, y], k) => { grid[cy + y][cx + x] = p.col; if (k === p.gem) bonus.add((cy + y) * N + cx + x); }); tray[i] = null; placedN++;
    score += p.cells.length; AU.knock(200, .4); AU.tone(330, .06, 'triangle', .14, 0, .02); MG.vibrate(10);
    p.cells.forEach(([x, y]) => anim.push({ x: cx + x, y: cy + y, col: p.col, t: 0, kind: 'land' }));
    const { rows, cols } = linesIf({ cells: [], col: 0 }, 0, 0); const n = rows.length + cols.length;
    if (n) {
      streak++; clears += n; let pts = 10 * n * n + (streak > 1 ? streak * 10 : 0);
      const cells = new Set(); rows.forEach(r => { for (let x = 0; x < N; x++) cells.add(r * N + x); }); cols.forEach(cl => { for (let y = 0; y < N; y++) cells.add(y * N + cl); });
      let gems = 0;
      for (const id of cells) { const x = id % N, y = id / N | 0, col = grid[y][x]; const d = Math.hypot(x - (cx + p.w / 2), y - (cy + p.h / 2)); anim.push({ x, y, col, t: -d * .03, kind: 'pop' }); grid[y][x] = -1;
        if (bonus.has(id)) { gems++; bonus.delete(id); }
        setTimeout(() => MG.parts.burst(gx + (x + .5) * cs, gy + (y + .5) * cs, 5, [GEMS[col], '#fff', shade(GEMS[col], .5)], 230, { shape: 3, r: rnd(2.5, 5.5), spin: 7, life: .75, g: 180 }), Math.max(0, d * 30)); }
      if (gems) { pts += gems * 50; setTimeout(() => { MG.pop('JAWAHAR +' + gems * 50, '#5fe8ff', 26); AU.tone(2093, .3, 'sine', .16); AU.tone(2637, .35, 'sine', .12, 0, .08); }, 380); }
      score += pts;
      const lvl = clamp(n + (streak > 2 ? 1 : 0), 1, 4); SFX.combo(Math.min(8, n + streak - 1));
      [0, 4, 7, 12].slice(0, Math.min(4, n + 1)).forEach((s, j) => AU.tone(523 * Math.pow(2, (s + Math.min(12, (streak - 1) * 2)) / 12), .2, 'triangle', .18, 0, j * .07));
      MG.pop(`${PRAISE[lvl]} +${pts}`, ['#fff', '#7dff8a', '#ffe14d', '#ff8af0', '#5fe8ff'][lvl], 26 + lvl * 4);
      if (n >= 2 || streak >= 3) ring.push({ x: gx + (cx + p.w / 2) * cs, y: gy + (cy + p.h / 2) * cs, t: 0, n });
      if (filled() === 0) { score += 300; setTimeout(() => { MG.pop('BOARD SAAF! +300', '#5fd3ff', 32); SFX.win(); MG.parts.confetti(120); }, 500); }
      MG.shake(Math.min(14, 2 + n * n * 2)); flashT = Math.min(.5, .15 + n * .1); MG.vibrate(20 + n * 15);
    } else streak = 0;
    MG.setScore(score); info();
    if (tray.every(t => !t)) refill();
    const left = tray.filter(Boolean), fitN = left.filter(anyFit).length;
    warnOn = fitN > 0 && fitN < left.length && filled() > 30;
    if (!fitN) { dead = true; AU.tone(330, .4, 'triangle', .2, 160); MG.over({ title: 'Jagah khatam!', sub: 'Koi tukra fit nahi hota', lines: [['Lines saaf', clears], ['Tukre rakhe', placedN]], delay: 1100 }); }
  }
  function trayRect(i) { const w = W / 3; return { x: i * w, y: trayY - 10, w, h: cs * 3.2 }; }
  const traySize = () => cs * .58;
  if (/test=1/.test(location.search)) { window.__blocks = () => ({ tray: tray.map(p => !!p), placed: placedN, clears, dead, trayY, cs, gx, gy, score, warn: warnOn, fill: filled() });
    window.__blocksFill = rowsFull => { for (const r of rowsFull) for (let x = 0; x < N - 1; x++) grid[r][x] = x % 6; bonus.add(rowsFull[0] * N + 2); };
    window.__blocksTray = si => { tray[0] = mkPiece(si); }; }
  function update(dt) {
    tut += dt; for (const a of anim) a.t += dt; anim = anim.filter(a => a.t < (a.kind === 'land' ? .25 : .5)); for (const r of ring) r.t += dt; ring = ring.filter(r => r.t < .7);
    if (flashT > 0) flashT -= dt; if (warnOn) { warnT -= dt; if (warnT <= 0) { warnT = 3; AU.tone(660, .08, 'square', .06); AU.tone(520, .1, 'square', .06, 0, .1); } }
    if (tray) tray.forEach(p => { if (p && p.pop > 0) p.pop = Math.max(0, p.pop - dt * 3); });
    if (drag) drag.k = Math.min(1, drag.k + dt * 9);
  }
  function ghostPos() {
    if (!drag) return null; const p = tray[drag.i], k = drag.k, s = lerp(traySize(), cs, k);
    const px = drag.x - p.w * s / 2, py = drag.y - drag.lift * k - p.h * s / 2;
    const fx = (px - gx) / cs, fy = (py - gy) / cs, cx = Math.round(fx), cy = Math.round(fy);
    if (fits(p, cx, cy)) return { cx, cy, ok: true, px, py, s };
    let best = null, bd = .75; // snap to a nearby spot that fits (forgiving finger placement)
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = cx + dx, Y = cy + dy, d = Math.hypot(X - fx, Y - fy); if (d < bd && fits(p, X, Y)) { bd = d; best = { cx: X, cy: Y }; } }
    return best ? { cx: best.cx, cy: best.cy, ok: true, px, py, s } : { cx, cy, ok: false, px, py, s };
  }
  function gemStar(c, x, y, r, t) { c.save(); c.globalAlpha = .9; c.fillStyle = '#fff'; starShape(c, x, y, r, t * 1.5); c.fill(); c.fillStyle = '#9ef6ff'; starShape(c, x, y, r * .55, t * 1.5); c.fill(); c.restore(); }
  function draw(c, t) {
    renderBg(); c.drawImage(bgC, 0, 0, W, H);
    const sp = sprites();
    const best = Math.max(MG.best('blocks'), score), ty = MG.top + 26;
    crown(c, gx + 14, ty - 2, 11); txt(c, best.toLocaleString('en-US'), gx + 32, ty, 17, '#ffd75a', 'left', 900);
    txt(c, 'BEST', gx + 32, ty - 14, 9, 'rgba(255,215,90,.7)', 'left', 900);
    if (streak > 1) txt(c, 'STREAK x' + streak, gx + cs * N - 2, ty, 13, '#7dff8a', 'right', 900);
    const gp = ghostPos(); let hl = null;
    if (gp && gp.ok) hl = linesIf(tray[drag.i], gp.cx, gp.cy);
    if (hl && (hl.rows.length || hl.cols.length)) { const k = .5 + .5 * Math.sin(t * 10); c.fillStyle = `rgba(255,236,140,${.14 + k * .14})`; hl.rows.forEach(r => { rr(c, gx, gy + r * cs, cs * N, cs, cs * .2); c.fill(); }); hl.cols.forEach(cl => { rr(c, gx + cl * cs, gy, cs, cs * N, cs * .2); c.fill(); }); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = grid[y][x]; if (v < 0) continue; const glow = hl && (hl.rows.includes(y) || hl.cols.includes(x));
      const land = anim.find(a => a.kind === 'land' && a.x === x && a.y === y), sc = land ? 1 + .12 * Math.sin(land.t / .25 * Math.PI) : 1, s = cs * sc;
      c.drawImage(sp[v], gx + x * cs + cs / 2 - s / 2, gy + y * cs + cs / 2 - s / 2, s, s);
      if (glow) { c.fillStyle = `rgba(255,255,220,${.22 + .2 * Math.sin(t * 12)})`; rr(c, gx + x * cs + 2, gy + y * cs + 2, cs - 4, cs - 4, cs * .18); c.fill(); }
      if (bonus.has(y * N + x)) gemStar(c, gx + (x + .5) * cs, gy + (y + .5) * cs, cs * .26, t); }
    for (const a of anim) { if (a.kind !== 'pop') continue; const cx = gx + (a.x + .5) * cs, cy = gy + (a.y + .5) * cs;
      if (a.t < 0) { c.drawImage(sp[a.col], cx - cs / 2, cy - cs / 2, cs, cs); c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, cx - cs / 2 + 2, cy - cs / 2 + 2, cs - 4, cs - 4, cs * .18); c.fill(); continue; }
      const k = a.t / .5, s = cs * (1 + k * .5) * (1 - k * .8); c.globalAlpha = 1 - k; c.drawImage(sp[a.col], cx - s / 2, cy - s / 2, s, s); c.fillStyle = `rgba(255,255,255,${(1 - k) * .8})`; starShape(c, cx, cy, cs * (.3 + k * .6), k * 2); c.fill(); c.globalAlpha = 1; }
    for (const r of ring) { const k = r.t / .7; c.strokeStyle = `rgba(255,236,140,${1 - k})`; c.lineWidth = 6 * (1 - k); c.beginPath(); c.arc(r.x, r.y, cs * (1 + k * (3 + r.n)), 0, TAU); c.stroke(); }
    if (flashT > 0) { c.fillStyle = `rgba(255,255,255,${flashT * .5})`; rr(c, gx - 10, gy - 10, cs * N + 20, cs * N + 20, 20); c.fill(); }
    if (gp && gp.ok) { const p = tray[drag.i]; c.globalAlpha = .38; for (const [x, y] of p.cells) c.drawImage(sp[p.col], gx + (gp.cx + x) * cs, gy + (gp.cy + y) * cs, cs, cs); c.globalAlpha = 1;
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; for (const [x, y] of p.cells) { rr(c, gx + (gp.cx + x) * cs + 3, gy + (gp.cy + y) * cs + 3, cs - 6, cs - 6, cs * .18); c.stroke(); } }
    tray.forEach((p, i) => { if (!p || (drag && drag.i === i)) return; const r = trayRect(i), pk = Math.min(1, p.pop), s = traySize() * (1 - pk * .6); const ok = anyFit(p);
      const ox = r.x + r.w / 2 - p.w * s / 2, oy = r.y + r.h / 2 - p.h * s / 2 - 6; c.globalAlpha = (ok ? 1 : .32) * (1 - pk * .5);
      p.cells.forEach(([x, y], k) => { c.drawImage(sp[p.col], ox + x * s, oy + y * s, s, s); if (k === p.gem) gemStar(c, ox + (x + .5) * s, oy + (y + .5) * s, s * .26, t); }); c.globalAlpha = 1;
      if (!ok) txt(c, 'Jagah nahi', r.x + r.w / 2, r.y + r.h - 4, 10, 'rgba(255,140,140,.9)', 'center', 900); });
    if (drag) { const p = tray[drag.i], s = gp.s, lift = 1 + drag.k * .04; c.fillStyle = 'rgba(0,0,20,.35)'; for (const [x, y] of p.cells) { rr(c, gp.px + x * s + 8 * drag.k, gp.py + y * s + 14 * drag.k, s - 2, s - 2, s * .2); c.fill(); }
      p.cells.forEach(([x, y], k) => { const ss = s * lift; c.drawImage(sp[p.col], gp.px + x * s - (ss - s) / 2, gp.py + y * s - (ss - s) / 2, ss, ss); if (k === p.gem) gemStar(c, gp.px + (x + .5) * s, gp.py + (y + .5) * s, s * .26, t); }); }
    if (warnOn && !dead) { const k = .5 + .5 * Math.sin(t * 6); c.fillStyle = `rgba(255,60,90,${.55 + k * .35})`; const w = 200; rr(c, W / 2 - w / 2, trayY - 40, w, 24, 12); c.fill(); txt(c, 'Dhyan se! Jagah kam hai', W / 2, trayY - 28, 12, '#fff', 'center', 900); }
    else if (tut < 6 && placedN === 0 && !drag) { c.globalAlpha = Math.min(1, 6 - tut) * (.6 + .4 * Math.sin(t * 4)); txt(c, 'Neeche se tukra uthao aur board par rakho', W / 2, trayY - 28, 13, '#ffe14d', 'center', 900); c.globalAlpha = 1; }
  }
  let pvs = null, pvk = ''; function prevSpr(s) { if (pvk !== s + ':' + DPR) { pvk = s + ':' + DPR; pvs = GEMS.map(g => blockSprite(g, s)); } return pvs; }
  MG.register({
    id: 'blocks', name: 'Mushtari Blocks', sub: 'Jawahar blocks, lines saaf', grad: ['#2466f0', '#0c1f5a'],
    music: { bpm: 92, key: 'Eb', scale: MAJ, prog: [0, 5, 3, 4], arp: [0, 4, 7, 9, 7, 4, 2, 4], mel: [4, null, 2, null, 0, 2, 4, 5, 4, null], wave: 'sine', perc: true },
    howto: ['Neeche 3 tukre hain. Ek tukra ungli se uthao aur 8x8 board par rakho. (Thoda idhar udhar ho to khud jagah par baith jata hai.)', 'Poori line (row ya column) bhar jaye to saaf ho jaati hai. Jo line saaf hogi woh pehle se chamakti hai.', 'Ek saath kai lines: SHABAASH, KAMAAL, ZABARDAST, MUSHTARI COMBO! Sitare wale jawahar wali line saaf karo: +50.', 'Jab koi tukra fit na ho, khel khatam. "Jagah kam hai" dikhe to dhyan se!'],
    start, update, draw, resize() { layout(); },
    down(x, y, id) { if (dead || drag) return; for (let i = 0; i < 3; i++) { const r = trayRect(i); if (tray[i] && x >= r.x && x < r.x + r.w && y >= r.y - 24 && y < r.y + r.h + 24) { drag = { i, x, y, id, k: 0, lift: cs * 1.5 + 26 }; AU.tone(620, .05, 'triangle', .18, 880); return; } } },
    move(x, y, id) { if (drag && drag.id === id) { drag.x = x; drag.y = y; } },
    up(x, y, id) { if (!drag || drag.id !== id) return; drag.x = x; drag.y = y; drag.k = 1; const gp = ghostPos(); const i = drag.i; drag = null; if (gp && gp.ok) place(i, gp.cx, gp.cy); else AU.tone(240, .08, 'triangle', .14, 180); },
    preview(c, w, h, t) {
      const n = 6, s = Math.min(w - 30, h - 20) / n, x0 = (w - s * n) / 2, y0 = (h - s * n) / 2 + 2, sp = prevSpr(Math.round(s));
      c.fillStyle = 'rgba(5,11,38,.55)'; rr(c, x0 - 4, y0 - 4, s * n + 8, s * n + 8, 8); c.fill();
      const ph = (t * .5) % 1, fill = [[0, 0, 1, 2, 3, 0], [4, 1, 5, 2, 0, 3], [-1, -1, 0, 4, 1, 5], [2, -1, -1, -1, 3, 0], [1, 2, -1, 4, 5, 3], [0, 4, 2, 1, -1, 2]];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = fill[y][x]; if (v >= 0) c.drawImage(sp[v], x0 + x * s, y0 + y * s, s, s); }
      const py = lerp(h + 10, y0 + 3 * s, Math.min(1, ph * 2)); [[1, 0], [2, 0], [3, 0]].forEach(([x]) => c.drawImage(sp[4], x0 + x * s, py, s, s));
      if (ph > .5) { c.globalAlpha = Math.max(0, 1 - (ph - .5) * 4); c.fillStyle = '#fff'; c.fillRect(x0, y0 + 3 * s, s * n, s); c.globalAlpha = 1; }
    }
  });
})();
