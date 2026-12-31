'use strict';
/* 9. Mushtari Blocks: drag gem-coloured block pieces onto an 8x8 board. Full rows or columns clear.
   Combos (several lines at once) and streaks (clears in a row) give bonuses. Game over when no piece fits. */
(() => {
  const N = 8;
  const GEMS = ['#e0103a', '#11a05a', '#1a4ee0', '#f5b10a', '#9b3ce8', '#19b8c8'];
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
  const WEIGHT = SHAPES.map(s => s.length <= 1 ? 1 : s.length >= 9 ? 1 : s.length === 5 ? 2 : 3);
  let grid, tray, drag, gx, gy, cs, score, streak, clears, dead, anim, spr, sprSize, trayY, placedN, tut;
  function blockSprite(col, s) {
    const cv = mkCanvas(s * DPR, s * DPR), c = cv.getContext('2d'); c.scale(DPR, DPR); const p = s * .06, r = s * .16, i = s * .22;
    c.fillStyle = shade(col, -.45); rr(c, p, p + 1, s - p * 2, s - p * 2, r); c.fill();
    const g = c.createLinearGradient(0, 0, s, s); g.addColorStop(0, shade(col, .35)); g.addColorStop(.5, col); g.addColorStop(1, shade(col, -.3)); c.fillStyle = g; rr(c, p, p, s - p * 2, s - p * 2.6, r); c.fill();
    // facets: top light, bottom dark, centre table
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(p + r * .6, p + 1); c.lineTo(s - p - r * .6, p + 1); c.lineTo(s - i, i); c.lineTo(i, i); c.fill();
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.moveTo(p + r * .6, s - p * 2.6); c.lineTo(s - p - r * .6, s - p * 2.6); c.lineTo(s - i, s - i); c.lineTo(i, s - i); c.fill();
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(p + 1, p + r); c.lineTo(i, i); c.lineTo(i, s - i); c.lineTo(p + 1, s - p * 3); c.fill();
    const tg = c.createLinearGradient(i, i, s - i, s - i); tg.addColorStop(0, shade(col, .55)); tg.addColorStop(1, shade(col, .05)); c.fillStyle = tg; c.fillRect(i, i, s - i * 2, s - i * 2);
    c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(i + s * .1, i + s * .08, s * .07, s * .035, -.6, 0, TAU); c.fill();
    return cv;
  }
  function sprites() { if (sprSize !== cs + ':' + DPR) { sprSize = cs + ':' + DPR; spr = GEMS.map(g => blockSprite(g, cs)); } return spr; }
  function layout() {
    const top = MG.top + 50, sz = Math.min(W - 20, (H - top - MG.bottom) * .6); cs = Math.floor(sz / N); gx = Math.round((W - cs * N) / 2); gy = top;
    trayY = gy + cs * N + Math.max(30, (H - MG.bottom - (gy + cs * N) - cs * 3.2) / 2); sprites();
  }
  function start() { grid = Array.from({ length: N }, () => Array(N).fill(-1)); score = 0; streak = 0; clears = 0; dead = false; anim = []; drag = null; placedN = 0; tut = 0; layout(); refill(); MG.setScore(0); info(); }
  function info() { MG.setInfo(`Lines ${clears}  ·  Streak ${streak}  ·  Best ${MG.best('blocks').toLocaleString('en-US')}`); }
  function randPiece() { const tot = WEIGHT.reduce((a, b) => a + b); let r = Math.random() * tot, i = 0; while (r > WEIGHT[i]) { r -= WEIGHT[i]; i++; } const sh = SHAPES[i]; return { cells: sh, w: Math.max(...sh.map(c => c[0])) + 1, h: Math.max(...sh.map(c => c[1])) + 1, col: rint(0, GEMS.length - 1), pop: 0 }; }
  function refill() { for (let tries = 0; tries < 12; tries++) { tray = [randPiece(), randPiece(), randPiece()]; if (tray.some(p => anyFit(p))) break; } tray.forEach((p, i) => { p.pop = 1 + i * .15; }); }
  function fits(p, cx, cy) { for (const [x, y] of p.cells) { const X = cx + x, Y = cy + y; if (X < 0 || Y < 0 || X >= N || Y >= N || grid[Y][X] >= 0) return false; } return true; }
  function anyFit(p) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(p, x, y)) return true; return false; }
  function linesIf(p, cx, cy) { const g = grid.map(r => r.slice()); for (const [x, y] of p.cells) g[cy + y][cx + x] = p.col; const rows = [], cols = []; for (let i = 0; i < N; i++) { if (g[i].every(v => v >= 0)) rows.push(i); if (g.every(r => r[i] >= 0)) cols.push(i); } return { rows, cols }; }
  function place(i, cx, cy) {
    const p = tray[i]; for (const [x, y] of p.cells) grid[cy + y][cx + x] = p.col; tray[i] = null; placedN++;
    score += p.cells.length; AU.tone(180, .08, 'sine', .3, 120); AU.noise(.05, .2, 1200, 1);
    const { rows, cols } = linesIf({ cells: [], col: 0 }, 0, 0); const n = rows.length + cols.length;
    if (n) {
      streak++; clears += n; const pts = 10 * n * n + (streak > 1 ? streak * 10 : 0); score += pts;
      const cells = new Set(); rows.forEach(r => { for (let x = 0; x < N; x++) cells.add(r * N + x); }); cols.forEach(cl => { for (let y = 0; y < N; y++) cells.add(y * N + cl); });
      let k = 0; for (const id of cells) { const x = id % N, y = id / N | 0, col = grid[y][x]; anim.push({ x, y, col, t: -k * .012 }); k++; grid[y][x] = -1;
        MG.parts.burst(gx + (x + .5) * cs, gy + (y + .5) * cs, 4, [GEMS[col], '#fff'], 220, { shape: 3, r: rnd(3, 6), spin: 6, life: .7 }); }
      [0, 4, 7, 12].slice(0, Math.min(4, n + 1)).forEach((s, j) => AU.tone(523 * Math.pow(2, s / 12) * (1 + streak * .03), .2, 'triangle', .2, 0, j * .07));
      AU.tone(1568, .3, 'sine', .08, 0, .15);
      if (n >= 2) MG.pop(`COMBO x${n}! +${pts}`, '#ffe14d', 32); else if (streak > 1) MG.pop(`Streak x${streak}! +${pts}`, '#7dff8a', 26); else MG.pop('+' + pts, '#ffffff', 24);
      if (grid.every(r => r.every(v => v < 0))) { score += 300; MG.pop('Board saaf! +300', '#5fd3ff', 30); SFX.win(); }
      MG.shake(Math.min(10, 3 + n * 2)); MG.vibrate(30);
    } else streak = 0;
    MG.setScore(score); info();
    if (tray.every(t => !t)) refill();
    if (!tray.some(t => t && anyFit(t))) { dead = true; MG.over({ title: 'Jagah khatam!', sub: 'Koi tukra fit nahi hota', lines: [['Lines saaf', clears], ['Tukre rakhe', placedN]], delay: 1000 }); }
  }
  function trayRect(i) { const w = W / 3; return { x: i * w, y: trayY - 10, w, h: cs * 3.2 }; }
  if (/test=1/.test(location.search)) window.__blocks = () => ({ tray: tray.map(p => !!p), placed: placedN, clears, dead, trayY, cs, gx, gy });
  function update(dt) { tut += dt; for (const a of anim) a.t += dt; anim = anim.filter(a => a.t < .45); if (tray) tray.forEach(p => { if (p && p.pop > 0) p.pop = Math.max(0, p.pop - dt * 3); }); }
  function ghostPos() { if (!drag) return null; const p = tray[drag.i]; const px = drag.x - p.w * cs / 2, py = drag.y - drag.lift - p.h * cs / 2; const cx = Math.round((px - gx) / cs), cy = Math.round((py - gy) / cs); return { cx, cy, ok: fits(p, cx, cy), px, py }; }
  function draw(c, t) {
    const bg = c.createRadialGradient(W / 2, H * .35, 20, W / 2, H * .5, H * .8); bg.addColorStop(0, '#3a1a6e'); bg.addColorStop(1, '#0e0626'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.globalAlpha = .06; c.fillStyle = '#fff'; for (let i = 0; i < 18; i++) { const x = (i * 97) % W, y = (i * 173) % H; MG_SPARKLE(c, x, y, 6 + (i % 4) * 3); } c.globalAlpha = 1;
    const sp = sprites();
    // score strip
    txt(c, 'STREAK', gx + 4, MG.top + 12, 10, 'rgba(255,255,255,.6)', 'left', 900); txt(c, String(streak), gx + 4, MG.top + 28, 16, streak > 1 ? '#7dff8a' : '#fff', 'left', 900);
    txt(c, 'BEST', gx + cs * N - 4, MG.top + 12, 10, 'rgba(255,255,255,.6)', 'right', 900); txt(c, Math.max(MG.best('blocks'), score).toLocaleString('en-US'), gx + cs * N - 4, MG.top + 28, 16, '#ffe14d', 'right', 900);
    // board well
    c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, gx - 8, gy - 8, cs * N + 16, cs * N + 16, 16); c.fill(); c.strokeStyle = 'rgba(255,215,90,.55)'; c.lineWidth = 2; c.stroke();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { c.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.035)'; rr(c, gx + x * cs + 2, gy + y * cs + 2, cs - 4, cs - 4, cs * .14); c.fill(); }
    const gp = ghostPos(); let hl = null;
    if (gp && gp.ok) hl = linesIf(tray[drag.i], gp.cx, gp.cy);
    if (hl) { c.fillStyle = 'rgba(255,240,150,.18)'; hl.rows.forEach(r => c.fillRect(gx, gy + r * cs, cs * N, cs)); hl.cols.forEach(cl => c.fillRect(gx + cl * cs, gy, cs, cs * N)); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = grid[y][x]; if (v < 0) continue; let img = sp[v]; if (hl && (hl.rows.includes(y) || hl.cols.includes(x))) { c.globalAlpha = .75 + .25 * Math.sin(t * 14); } c.drawImage(img, gx + x * cs, gy + y * cs, cs, cs); c.globalAlpha = 1; }
    for (const a of anim) { if (a.t < 0) { c.drawImage(sp[a.col], gx + a.x * cs, gy + a.y * cs, cs, cs); continue; } const k = a.t / .45, s = cs * (1 + k * .4); c.globalAlpha = 1 - k; c.drawImage(sp[a.col], gx + a.x * cs + cs / 2 - s / 2, gy + a.y * cs + cs / 2 - s / 2, s, s); c.fillStyle = `rgba(255,255,255,${(1 - k) * .7})`; c.fillRect(gx + a.x * cs, gy + a.y * cs, cs, cs); c.globalAlpha = 1; }
    if (gp && gp.ok) { const p = tray[drag.i]; c.globalAlpha = .4; for (const [x, y] of p.cells) c.drawImage(sp[p.col], gx + (gp.cx + x) * cs, gy + (gp.cy + y) * cs, cs, cs); c.globalAlpha = 1; for (const [x, y] of p.cells) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; rr(c, gx + (gp.cx + x) * cs + 2, gy + (gp.cy + y) * cs + 2, cs - 4, cs - 4, cs * .14); c.stroke(); } }
    // tray
    c.fillStyle = 'rgba(255,255,255,.05)'; rr(c, 8, trayY - 14, W - 16, cs * 3.2 + 8, 18); c.fill();
    tray.forEach((p, i) => { if (!p || (drag && drag.i === i)) return; const r = trayRect(i), s = cs * .55 * (1 - Math.min(1, p.pop) * .5); const ok = anyFit(p);
      const ox = r.x + r.w / 2 - p.w * s / 2, oy = r.y + r.h / 2 - p.h * s / 2 - 6; c.globalAlpha = ok ? 1 : .35; for (const [x, y] of p.cells) c.drawImage(sp[p.col], ox + x * s, oy + y * s, s, s); c.globalAlpha = 1; });
    if (drag) { const p = tray[drag.i]; const px = gp.px, py = gp.py; for (const [x, y] of p.cells) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(px + x * cs + 6, py + y * cs + 10, cs - 4, cs - 4); } for (const [x, y] of p.cells) c.drawImage(sp[p.col], px + x * cs, py + y * cs, cs, cs); }
    if (tut < 6 && placedN === 0 && !drag) { c.globalAlpha = Math.min(1, 6 - tut) * (.6 + .4 * Math.sin(t * 4)); txt(c, 'Neeche se tukra uthao aur board par rakho', W / 2, trayY - 30, 13, '#ffe14d', 'center', 900); c.globalAlpha = 1; }
  }
  let pvs = null, pvk = ''; function prevSpr(s) { if (pvk !== s + ':' + DPR) { pvk = s + ':' + DPR; pvs = GEMS.map(g => blockSprite(g, s)); } return pvs; }
  MG.register({
    id: 'blocks', name: 'Mushtari Blocks', sub: 'Jawahar blocks, lines saaf', grad: ['#9b3ce8', '#1a4ee0'],
    music: { bpm: 92, key: 'Eb', scale: MAJ, prog: [0, 5, 3, 4], arp: [0, 4, 7, 9, 7, 4, 2, 4], mel: [4, null, 2, null, 0, 2, 4, 5, 4, null], wave: 'sine', perc: true },
    howto: ['Neeche 3 tukre hain. Ek tukra ungli se uthao aur 8x8 board par rakho.', 'Poori line (row ya column) bhar jaye to saaf ho jaati hai: points!', 'Ek saath kai lines = COMBO. Lagataar lines saaf karo = STREAK bonus.', 'Jab koi tukra fit na ho, khel khatam. Jagah bacha ke rakho!'],
    start, update, draw, resize() { layout(); },
    down(x, y, id) { if (dead || drag) return; for (let i = 0; i < 3; i++) { const r = trayRect(i); if (tray[i] && x >= r.x && x < r.x + r.w && y >= r.y - 20 && y < r.y + r.h + 20) { drag = { i, x, y, id, lift: cs * 1.6 + 30 }; AU.tone(600, .05, 'triangle', .15); return; } } },
    move(x, y, id) { if (drag && drag.id === id) { drag.x = x; drag.y = y; } },
    up(x, y, id) { if (!drag || drag.id !== id) return; const gp = ghostPos(); const i = drag.i; drag = null; if (gp && gp.ok) place(i, gp.cx, gp.cy); else AU.tone(200, .06, 'sine', .12); },
    preview(c, w, h, t) {
      const n = 6, s = Math.min(w - 30, h - 20) / n, x0 = (w - s * n) / 2, y0 = (h - s * n) / 2 + 2, sp = prevSpr(Math.round(s));
      c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, x0 - 4, y0 - 4, s * n + 8, s * n + 8, 8); c.fill();
      const ph = (t * .5) % 1, fill = [[0, 0, 1, 2, 3, 0], [4, 1, 5, 2, 0, 3], [-1, -1, 0, 4, 1, 5], [2, -1, -1, -1, 3, 0], [1, 2, -1, 4, 5, 3], [0, 4, 2, 1, -1, 2]];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = fill[y][x]; if (v >= 0) c.drawImage(sp[v], x0 + x * s, y0 + y * s, s, s); }
      const py = lerp(h + 10, y0 + 3 * s, Math.min(1, ph * 2)); [[1, 0], [2, 0], [3, 0]].forEach(([x]) => c.drawImage(sp[4], x0 + x * s, py, s, s));
      if (ph > .5) { c.globalAlpha = Math.max(0, 1 - (ph - .5) * 4); c.fillStyle = '#fff'; c.fillRect(x0, y0 + 3 * s, s * n, s); c.globalAlpha = 1; }
    }
  });
})();
