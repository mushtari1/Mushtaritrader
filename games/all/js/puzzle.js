'use strict';
/* 2. Jodo Puzzle: sliding-tile picture puzzle (3x3, 4x4, 5x5) with four pictures painted in code. */
(() => {
  const PICS = ['Karachi Shaam', 'Masjid Raat', 'Truck Art', 'Jawahar'];
  const PS = 720; const pics = [];
  function seeded(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function picKarachi(c, S) {
    const R = seeded(7), hz = S * .64;
    let g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#2b1260'); g.addColorStop(.35, '#8a2a7a'); g.addColorStop(.7, '#f0566a'); g.addColorStop(1, '#ffc26b'); c.fillStyle = g; c.fillRect(0, 0, S, hz);
    const sx = S * .64, sy = hz - S * .04; let rg = c.createRadialGradient(sx, sy, 0, sx, sy, S * .5); rg.addColorStop(0, 'rgba(255,230,150,.9)'); rg.addColorStop(.25, 'rgba(255,170,90,.4)'); rg.addColorStop(1, 'rgba(255,120,80,0)'); c.fillStyle = rg; c.fillRect(0, 0, S, hz);
    c.fillStyle = '#fff1b8'; c.beginPath(); c.arc(sx, sy, S * .085, 0, TAU); c.fill();
    // clouds
    for (let i = 0; i < 7; i++) { const y = S * (.12 + R() * .3), x = R() * S, w = S * (.25 + R() * .3); c.fillStyle = `rgba(255,${150 + R() * 60 | 0},${140 + R() * 40 | 0},${.18 + R() * .2})`; c.beginPath(); c.ellipse(x, y, w / 2, S * .012 + R() * S * .01, 0, 0, TAU); c.fill(); }
    // far skyline
    const far = '#6a2a6e', near = '#2a0f3a';
    for (const [col, base, hmax, wmin] of [[far, hz, .2, .03], [near, hz + 2, .32, .045]]) {
      c.fillStyle = col; let x = -10;
      while (x < S) {
        const w = S * (wmin + R() * .05), h = S * (.05 + R() * hmax); c.fillRect(x, base - h, w, h);
        if (R() < .25) { c.fillRect(x + w * .45, base - h - S * .05, w * .1, S * .05); }
        if (R() < .2) { c.beginPath(); c.moveTo(x, base - h); c.lineTo(x + w / 2, base - h - S * .04); c.lineTo(x + w, base - h); c.fill(); }
        if (col === near) { c.fillStyle = 'rgba(255,210,120,.75)'; for (let wy = base - h + 8; wy < base - 6; wy += 11) for (let wx = x + 4; wx < x + w - 4; wx += 9) if (R() < .32) c.fillRect(wx, wy, 4, 5); c.fillStyle = col; }
        x += w + S * .004;
      }
    }
    // signature towers: a tall curved-top tower and a twin-spire block
    c.fillStyle = near; c.beginPath(); c.moveTo(S * .18, hz); c.lineTo(S * .18, hz - S * .42); c.quadraticCurveTo(S * .215, hz - S * .5, S * .25, hz - S * .42); c.lineTo(S * .25, hz); c.fill();
    c.fillRect(S * .213, hz - S * .54, S * .006, S * .08);
    c.fillRect(S * .82, hz - S * .36, S * .07, S * .36); c.fillRect(S * .835, hz - S * .44, S * .008, S * .08); c.fillRect(S * .87, hz - S * .44, S * .008, S * .08);
    // sea
    g = c.createLinearGradient(0, hz, 0, S); g.addColorStop(0, '#ff9c6b'); g.addColorStop(.3, '#a03c74'); g.addColorStop(1, '#2a0f46'); c.fillStyle = g; c.fillRect(0, hz, S, S - hz);
    for (let i = 0; i < 40; i++) { const y = hz + 6 + i * i * .28, w = S * (.04 + .3 * (1 - i / 40)) * (0.6 + R() * .5); c.fillStyle = `rgba(255,235,170,${.55 - i * .012})`; c.fillRect(sx - w / 2 + (R() - .5) * 30, y, w, 2.5); }
    // boats
    for (const [bx, by, k] of [[S * .2, S * .8, 1], [S * .78, S * .88, 1.3], [S * .45, S * .74, .7]]) {
      c.fillStyle = '#1e0a2a'; c.beginPath(); c.moveTo(bx - 40 * k, by); c.lineTo(bx + 40 * k, by); c.lineTo(bx + 28 * k, by + 12 * k); c.lineTo(bx - 30 * k, by + 12 * k); c.fill();
      c.fillRect(bx - 2 * k, by - 55 * k, 3 * k, 55 * k); c.beginPath(); c.moveTo(bx + 2 * k, by - 52 * k); c.lineTo(bx + 34 * k, by - 6 * k); c.lineTo(bx + 2 * k, by - 6 * k); c.fillStyle = '#3a1240'; c.fill();
    }
    c.strokeStyle = '#2a0f3a'; c.lineWidth = 3; for (const [x, y, k] of [[S * .4, S * .2, 1], [S * .46, S * .25, .8], [S * .3, S * .27, .6]]) { c.beginPath(); c.moveTo(x - 14 * k, y - 6 * k); c.quadraticCurveTo(x - 6 * k, y - 10 * k, x, y); c.quadraticCurveTo(x + 6 * k, y - 10 * k, x + 14 * k, y - 6 * k); c.stroke(); }
  }
  function picMasjid(c, S) {
    const R = seeded(3);
    let g = c.createLinearGradient(0, 0, 0, S * .7); g.addColorStop(0, '#071a3d'); g.addColorStop(.6, '#1d4a7a'); g.addColorStop(1, '#4fa3b8'); c.fillStyle = g; c.fillRect(0, 0, S, S * .7);
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${.3 + R() * .7})`; c.beginPath(); c.arc(R() * S, R() * S * .45, R() * 1.8 + .4, 0, TAU); c.fill(); }
    // crescent moon
    c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(S * .8, S * .15, S * .06, 0, TAU); c.fill(); c.fillStyle = '#0d2550'; c.beginPath(); c.arc(S * .825, S * .135, S * .052, 0, TAU); c.fill();
    const base = S * .7, sil = '#06122a';
    // reflecting pool
    g = c.createLinearGradient(0, base, 0, S); g.addColorStop(0, '#3d8aa3'); g.addColorStop(1, '#0a2040'); c.fillStyle = g; c.fillRect(0, base, S, S - base);
    const body = (cc, flip) => {
      cc.save(); if (flip) { cc.translate(0, base * 2); cc.scale(1, -1); }
      cc.fillStyle = sil;
      cc.fillRect(S * .2, base - S * .18, S * .6, S * .18); // prayer hall
      // main dome
      cc.beginPath(); cc.moveTo(S * .34, base - S * .18); cc.bezierCurveTo(S * .3, base - S * .34, S * .44, base - S * .4, S * .5, base - S * .46); cc.bezierCurveTo(S * .56, base - S * .4, S * .7, base - S * .34, S * .66, base - S * .18); cc.fill();
      cc.fillRect(S * .497, base - S * .52, S * .006, S * .07);
      // side domes
      for (const x of [S * .27, S * .73]) { cc.beginPath(); cc.moveTo(x - S * .06, base - S * .18); cc.quadraticCurveTo(x, base - S * .32, x + S * .06, base - S * .18); cc.fill(); cc.fillRect(x - 2, base - S * .32, 4, S * .04); }
      // minarets
      for (const x of [S * .12, S * .88]) { cc.fillRect(x - S * .02, base - S * .5, S * .04, S * .5); cc.fillRect(x - S * .032, base - S * .38, S * .064, S * .02); cc.fillRect(x - S * .032, base - S * .24, S * .064, S * .02); cc.beginPath(); cc.moveTo(x - S * .022, base - S * .5); cc.lineTo(x, base - S * .6); cc.lineTo(x + S * .022, base - S * .5); cc.fill(); }
      // lit arches
      for (let i = 0; i < 7; i++) { const x = S * (.255 + i * .0815); const ag = cc.createLinearGradient(0, base - S * .12, 0, base); ag.addColorStop(0, '#ffd27a'); ag.addColorStop(1, '#ff9a3d'); cc.fillStyle = ag; cc.beginPath(); cc.moveTo(x, base); cc.lineTo(x, base - S * .08); cc.quadraticCurveTo(x + S * .025, base - S * .14, x + S * .05, base - S * .08); cc.lineTo(x + S * .05, base); cc.fill(); }
      // palms
      cc.fillStyle = sil; for (const x of [S * .03, S * .97]) { cc.fillRect(x - 3, base - S * .2, 6, S * .2); for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * .45; cc.beginPath(); cc.ellipse(x + Math.cos(a) * 26, base - S * .2 + Math.sin(a) * 18 + 8, 30, 6, a, 0, TAU); cc.fill(); } }
      cc.restore();
    };
    body(c, false);
    c.save(); c.beginPath(); c.rect(0, base, S, S - base); c.clip(); c.globalAlpha = .35; body(c, true); c.restore();
    c.fillStyle = 'rgba(255,255,255,.15)'; for (let i = 0; i < 18; i++) c.fillRect(R() * S, base + 8 + R() * (S - base), 20 + R() * 60, 2);
    const glow = c.createRadialGradient(S / 2, base, 10, S / 2, base, S * .5); glow.addColorStop(0, 'rgba(255,190,100,.35)'); glow.addColorStop(1, 'rgba(255,190,100,0)'); c.fillStyle = glow; c.fillRect(0, 0, S, S);
  }
  function flower(c, x, y, r, n, cols) {
    for (let k = 0; k < cols.length; k++) { const rr2 = r * (1 - k / cols.length); c.fillStyle = cols[k]; for (let i = 0; i < n; i++) { const a = i * TAU / n + k * .3; c.beginPath(); c.ellipse(x + Math.cos(a) * rr2 * .55, y + Math.sin(a) * rr2 * .55, rr2 * .45, rr2 * .22, a, 0, TAU); c.fill(); } }
    c.fillStyle = '#ffe14d'; c.beginPath(); c.arc(x, y, r * .2, 0, TAU); c.fill(); c.fillStyle = '#d6246e'; c.beginPath(); c.arc(x, y, r * .1, 0, TAU); c.fill();
  }
  function picTruck(c, S) {
    c.fillStyle = '#0a7d5a'; c.fillRect(0, 0, S, S);
    // border band with triangles
    const bw = S * .08; const cols = ['#ff2d55', '#ffd60a', '#2d8cff', '#ff7a00', '#ff4fd8', '#34e07a'];
    c.fillStyle = '#ffd60a'; c.fillRect(0, 0, S, bw); c.fillRect(0, S - bw, S, bw); c.fillRect(0, 0, bw, S); c.fillRect(S - bw, 0, bw, S);
    const n = 12, st = S / n;
    for (let i = 0; i < n; i++) for (const [x, y, a] of [[i * st, 0, 0], [i * st, S, Math.PI], [0, i * st, -Math.PI / 2], [S, i * st, Math.PI / 2]]) {
      c.save(); c.translate(x + (a === 0 || a === Math.PI ? st / 2 : 0), y + (a === 0 || a === Math.PI ? 0 : st / 2)); c.rotate(a); c.fillStyle = cols[i % cols.length]; c.beginPath(); c.moveTo(-st / 2, 0); c.lineTo(st / 2, 0); c.lineTo(0, bw * .95); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, bw * .32, 4, 0, TAU); c.fill(); c.restore();
    }
    // inner panel
    const ip = bw + 10; const g = c.createRadialGradient(S / 2, S / 2, 20, S / 2, S / 2, S * .55); g.addColorStop(0, '#1b2a8a'); g.addColorStop(1, '#0c1450'); c.fillStyle = g; c.fillRect(ip, ip, S - ip * 2, S - ip * 2);
    c.strokeStyle = '#ffd60a'; c.lineWidth = 6; c.strokeRect(ip, ip, S - ip * 2, S - ip * 2);
    // scallops
    c.fillStyle = '#ff2d55'; for (let x = ip + 15; x < S - ip; x += 30) { c.beginPath(); c.arc(x, ip + 4, 15, 0, Math.PI); c.fill(); c.beginPath(); c.arc(x, S - ip - 4, 15, Math.PI, TAU); c.fill(); }
    // medallion
    const cx = S / 2, cy = S * .47;
    for (let k = 0; k < 3; k++) { c.strokeStyle = cols[k + 1]; c.lineWidth = 8; c.beginPath(); c.arc(cx, cy, S * (.3 - k * .03), 0, TAU); c.stroke(); }
    for (let i = 0; i < 24; i++) { const a = i * TAU / 24; c.fillStyle = cols[i % 6]; c.beginPath(); c.arc(cx + Math.cos(a) * S * .33, cy + Math.sin(a) * S * .33, 9, 0, TAU); c.fill(); }
    flower(c, cx, cy, S * .23, 12, ['#ff2d55', '#ff7a00', '#ffd60a', '#ffffff']);
    flower(c, cx, cy, S * .12, 8, ['#2d8cff', '#34e07a', '#ff4fd8']);
    // corner flowers
    for (const [x, y] of [[ip + 70, ip + 70], [S - ip - 70, ip + 70], [ip + 70, S - ip - 70], [S - ip - 70, S - ip - 70]]) flower(c, x, y, 56, 8, ['#ff4fd8', '#ffd60a', '#ffffff']);
    // leaves and dots
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .2; c.fillStyle = '#34e07a'; c.beginPath(); c.ellipse(cx + Math.cos(a) * S * .39, cy + Math.sin(a) * S * .39, 22, 9, a + Math.PI / 2, 0, TAU); c.fill(); }
    // ribbon with our name
    c.fillStyle = '#ffd60a'; c.beginPath(); c.moveTo(S * .2, S * .82); c.lineTo(S * .8, S * .82); c.lineTo(S * .76, S * .87); c.lineTo(S * .8, S * .92); c.lineTo(S * .2, S * .92); c.lineTo(S * .24, S * .87); c.fill();
    c.font = `900 italic ${S * .06}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#c8102e'; c.fillText('MUSHTARI', S / 2, S * .872);
  }
  function gem(c, x, y, r, col, kind, rot = 0) {
    c.save(); c.translate(x, y); c.rotate(rot);
    const pts = []; const n = kind === 'oval' ? 10 : kind === 'emerald' ? 8 : kind === 'pear' ? 9 : 8;
    for (let i = 0; i < n; i++) { const a = i * TAU / n - Math.PI / 2; let rx = r, ry = r; if (kind === 'oval') ry = r * .75; if (kind === 'emerald') { const sq = [[-.7, -1], [.7, -1], [1, -.6], [1, .6], [.7, 1], [-.7, 1], [-1, .6], [-1, -.6]][i]; pts.push([sq[0] * r * .8, sq[1] * r * .62]); continue; } if (kind === 'pear') { const k = Math.sin(a) < 0 ? 1 + Math.sin(a) * -.25 : 1; rx = r * .8 * k; ry = r * k; } pts.push([Math.cos(a) * rx, Math.sin(a) * ry]); }
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); pts.forEach(p => c.lineTo(p[0] + 6, p[1] + 9)); c.fill();
    const base = c.createLinearGradient(-r, -r, r, r); base.addColorStop(0, shade(col, .45)); base.addColorStop(.5, col); base.addColorStop(1, shade(col, -.5)); c.fillStyle = base; c.beginPath(); pts.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.fill();
    const inner = pts.map(p => [p[0] * .55, p[1] * .55]);
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], ia = inner[i], ib = inner[(i + 1) % n]; const l = Math.sin(i * 1.7 + 1) * .5; c.fillStyle = l > 0 ? `rgba(255,255,255,${l * .35})` : `rgba(0,0,0,${-l * .35})`; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(ib[0], ib[1]); c.lineTo(ia[0], ia[1]); c.fill(); }
    c.fillStyle = shade(col, .2); c.beginPath(); inner.forEach(p => c.lineTo(p[0], p[1])); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(inner[0][0], inner[0][1]); c.lineTo(inner[1][0], inner[1][1]); c.lineTo(0, 0); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; c.beginPath(); pts.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.stroke();
    c.restore();
  }
  function sparkle(c, x, y, r) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill(); }
  function picGems(c, S) {
    const R = seeded(11); const g = c.createRadialGradient(S / 2, S * .45, 20, S / 2, S / 2, S * .75); g.addColorStop(0, '#5a1a6e'); g.addColorStop(1, '#14051e'); c.fillStyle = g; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(255,255,255,${R() * .05})`; c.fillRect(R() * S, R() * S, 2, 2); }
    // gold chain arc
    c.strokeStyle = '#e0b040'; c.lineWidth = 5; for (let i = 0; i < 40; i++) { const a = Math.PI * (.1 + i * .02); c.beginPath(); c.ellipse(S / 2 + Math.cos(a) * S * .42, S * .1 + Math.sin(a) * S * .38, 9, 5, a + Math.PI / 2, 0, TAU); c.stroke(); }
    gem(c, S * .5, S * .5, S * .17, '#e0103a', 'round');
    gem(c, S * .2, S * .27, S * .11, '#11a05a', 'emerald', -.2);
    gem(c, S * .8, S * .27, S * .11, '#1a4ee0', 'oval', .3);
    gem(c, S * .22, S * .75, S * .12, '#f5b10a', 'pear', .4);
    gem(c, S * .78, S * .76, S * .12, '#9b3ce8', 'round', .2);
    gem(c, S * .5, S * .86, S * .07, '#e8f4ff', 'round');
    gem(c, S * .5, S * .17, S * .07, '#ff6fa8', 'oval');
    for (let i = 0; i < 14; i++) sparkle(c, R() * S, R() * S, 6 + R() * 12);
  }
  const PAINT = [picKarachi, picMasjid, picTruck, picGems];
  function getPic(i) { if (!pics[i]) { const cv = mkCanvas(PS, PS); PAINT[i](cv.getContext('2d'), PS); pics[i] = cv; } return pics[i]; }

  let mode, picI, N, tiles, empty, moves, time, board, peek, won, downP, nums, wonT;
  function start() { mode = 'select'; picI = store.get('pz_pic', 0); N = store.get('pz_n', 3); nums = true; peek = false; MG.setInfo('Tasveer aur size chuno'); }
  function begin() {
    store.set('pz_pic', picI); store.set('pz_n', N);
    mode = 'play'; moves = 0; time = 0; won = false; wonT = 0;
    tiles = []; for (let i = 0; i < N * N - 1; i++) tiles.push({ id: i, cell: i, x: 0, y: 0 }); empty = N * N - 1;
    // shuffle with random legal moves (always solvable)
    let prev = -1; for (let k = 0; k < N * N * 40; k++) { const nb = neigh(empty).filter(c => c !== prev); const c = pick(nb); prev = empty; const t = tiles.find(t => t.cell === c); t.cell = empty; empty = c; }
    if (solved()) return begin();
    layout(); tiles.forEach(t => { const p = pos(t.cell); t.x = p.x; t.y = p.y; });
    info(); SFX.whoosh();
  }
  function info() { MG.setInfo(`${N}x${N}  ·  Moves ${moves}  ·  ${fmt(time)}`); }
  function fmt(s) { s = s | 0; return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); }
  function neigh(c) { const r = c / N | 0, k = c % N, o = []; if (r > 0) o.push(c - N); if (r < N - 1) o.push(c + N); if (k > 0) o.push(c - 1); if (k < N - 1) o.push(c + 1); return o; }
  function solved() { return tiles.every(t => t.cell === t.id); }
  function layout() { const top = MG.top + 20, sz = Math.min(W - 28, H - top - 190); board = { x: (W - sz) / 2, y: top + 10 + Math.max(0, (H - top - sz - 180 - MG.bottom) / 2), s: sz }; }
  function pos(cell) { const ts = board.s / N; return { x: board.x + (cell % N) * ts, y: board.y + (cell / N | 0) * ts }; }
  function cellAt(x, y) { const ts = board.s / N, k = Math.floor((x - board.x) / ts), r = Math.floor((y - board.y) / ts); if (k < 0 || r < 0 || k >= N || r >= N) return -1; return r * N + k; }
  function slideFrom(cell) {
    if (cell < 0 || cell === empty || won) return false;
    const er = empty / N | 0, ek = empty % N, r = cell / N | 0, k = cell % N; if (er !== r && ek !== k) return false;
    const step = er === r ? (k < ek ? -1 : 1) : (r < er ? -N : N);
    let c = empty; while (c !== cell) { const nxt = c + step; const t = tiles.find(t => t.cell === nxt); t.cell = c; c = nxt; }
    empty = cell; moves++; AU.tone(300 + Math.random() * 60, .05, 'triangle', .2, 200); AU.noise(.05, .12, 1200);
    info();
    if (solved()) { won = true; wonT = 0; const base = [0, 0, 0, 2000, 5000, 10000][N]; const sc = Math.max(Math.round(base * .1), Math.round(base - moves * 4 * (6 - N) - time * 3)); MG.setScore(sc); setTimeout(() => { MG.parts.confetti(150); SFX.win(); }, 300); MG.over({ win: true, title: 'Shabash!', sub: PICS[picI] + ' mukammal', lines: [['Size', N + 'x' + N], ['Moves', moves], ['Waqt', fmt(time)]], delay: 1800, again: 'Agla Puzzle', againAct: 'pznext' }); }
    return true;
  }
  function update(dt) { if (mode === 'play' && !won) { const before = time | 0; time += dt; if ((time | 0) !== before) info(); } if (won) wonT += dt;
    if (mode === 'play') for (const t of tiles) { const p = pos(t.cell); t.x = lerp(t.x, p.x, Math.min(1, dt * 18)); t.y = lerp(t.y, p.y, Math.min(1, dt * 18)); } }
  function bg(c) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b4a6e'); g.addColorStop(1, '#1a1446'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalAlpha = .07; c.fillStyle = '#fff'; for (let i = 0; i < 12; i++) for (let j = 0; j < 22; j++) if ((i + j) % 2) c.fillRect(i * 40, j * 40, 40, 40); c.globalAlpha = 1; }
  function draw(c, t) {
    bg(c);
    if (mode === 'select') return drawSelect(c, t);
    const ts = board.s / N, img = getPic(picI), ss = PS / N;
    c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, board.x - 8, board.y - 8 + 6, board.s + 16, board.s + 16, 16); c.fill();
    c.fillStyle = '#2a1a50'; rr(c, board.x - 8, board.y - 8, board.s + 16, board.s + 16, 16); c.fill(); c.strokeStyle = '#ffd75a'; c.lineWidth = 2; c.stroke();
    if (peek || (won && wonT > .3)) { c.globalAlpha = won ? Math.min(1, wonT * 2) : 1; c.drawImage(img, board.x, board.y, board.s, board.s); c.globalAlpha = 1; if (!won) txt(c, 'Asal tasveer', W / 2, board.y + board.s + 26, 13, '#fff'); }
    if (!peek && !(won && wonT > .8)) {
      c.fillStyle = 'rgba(0,0,0,.35)'; const ep = pos(empty); rr(c, ep.x + 2, ep.y + 2, ts - 4, ts - 4, 8); c.fill();
      for (const tl of tiles) {
        const sx = (tl.id % N) * ss, sy = (tl.id / N | 0) * ss, g = 2;
        c.save(); rr(c, tl.x + g, tl.y + g, ts - g * 2, ts - g * 2, Math.max(4, ts * .08)); c.clip(); c.drawImage(img, sx, sy, ss, ss, tl.x, tl.y, ts, ts);
        c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(tl.x, tl.y, ts, 3); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(tl.x, tl.y + ts - 5, ts, 5); c.restore();
        c.strokeStyle = tl.cell === tl.id ? 'rgba(125,255,138,.8)' : 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; rr(c, tl.x + g, tl.y + g, ts - g * 2, ts - g * 2, Math.max(4, ts * .08)); c.stroke();
        if (nums) { const r = Math.max(9, ts * .13); c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.arc(tl.x + r + 5, tl.y + r + 5, r, 0, TAU); c.fill(); txt(c, String(tl.id + 1), tl.x + r + 5, tl.y + r + 5.5, r * 1.1, '#fff', 'center', 900, false); }
      }
    }
    // stats and buttons
    const by = board.y + board.s + 46;
    txt(c, 'MOVES', W * .25, by, 11, 'rgba(255,255,255,.7)'); txt(c, String(moves), W * .25, by + 22, 24, '#ffd75a', 'center', 900);
    txt(c, 'WAQT', W * .75, by, 11, 'rgba(255,255,255,.7)'); txt(c, fmt(time), W * .75, by + 22, 24, '#5fd3ff', 'center', 900);
    c.drawImage(img, W / 2 - 30, by - 14, 60, 60); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(W / 2 - 30, by - 14, 60, 60);
    const bw = (W - 40) / 3, y2 = Math.min(H - 64 - MG.bottom, by + 66);
    UI.btn(c, 'peek', 14, y2, bw, 48, peek ? 'Chhoro' : 'Dekho', { ghost: true, sub: 'tasveer', sel: peek });
    UI.btn(c, 'nums', 20 + bw, y2, bw, 48, nums ? 'Number: ON' : 'Number: OFF', { ghost: true, px: 14 });
    UI.btn(c, 'new', 26 + bw * 2, y2, bw, 48, 'Naya', { sub: 'tasveer/size', px: 16 });
  }
  function drawSelect(c, t) {
    const gw0 = Math.min(W - 40, 400), ch0 = Math.min((gw0 - 14) / 2, (H - MG.top - 330) / 2), tot = 34 + 2 * (ch0 + 34) + 156;
    const top = MG.top + 8 + Math.max(0, (H - MG.top - 8 - tot - MG.bottom) / 2 - 20);
    txt(c, 'Tasveer chuno', W / 2, top + 14, 20, '#fff', 'center', 900);
    const gw = Math.min(W - 40, 400), cw = (gw - 14) / 2, x0 = (W - gw) / 2;
    const ch = Math.min(cw, (H - top - 330) / 2);
    for (let i = 0; i < 4; i++) {
      const x = x0 + (i % 2) * (cw + 14), y = top + 34 + (i / 2 | 0) * (ch + 34), sel = i === picI, s = Math.min(cw, ch);
      const ix = x + (cw - s) / 2;
      c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, ix - 4, y - 4 + 5, s + 8, s + 8, 14); c.fill();
      c.fillStyle = sel ? '#ffd75a' : 'rgba(255,255,255,.25)'; rr(c, ix - 4, y - 4, s + 8, s + 8, 14); c.fill();
      c.save(); rr(c, ix, y, s, s, 10); c.clip(); c.drawImage(getPic(i), ix, y, s, s); c.restore();
      txt(c, PICS[i], x + cw / 2, y + s + 16, 13, sel ? '#ffd75a' : '#fff', 'center', 800);
      UI.rects.push({ id: 'pic' + i, x: ix, y, w: s, h: s + 20 });
    }
    const sy = top + 34 + 2 * (ch + 34) + 10;
    txt(c, 'Size', W / 2, sy, 14, 'rgba(255,255,255,.8)');
    const bw = (gw - 20) / 3;
    [3, 4, 5].forEach((n, i) => UI.btn(c, 'n' + n, x0 + i * (bw + 10), sy + 16, bw, 52, n + ' x ' + n, { ghost: true, sel: N === n, sub: ['Aasaan', 'Darmiyana', 'Mushkil'][i], px: 17 }));
    UI.btn(c, 'go', x0, sy + 86, gw, 60, 'SHURU KARO', { col: '#7dff8a', col2: '#1fbf5a', tc: '#062a12', px: 22 });
  }
  MG.register({
    id: 'puzzle', name: 'Jodo Puzzle', sub: 'Tasveer jodo, sliding tiles', grad: ['#21c8f6', '#4a3cd8'],
    music: { bpm: 84, key: 'F', scale: MAJ, prog: [0, 3, 5, 4], arp: [0, null, 4, null, 2, null, 7, null], mel: [4, 2, null, 0, 2, null, 4, 7, 5, null], wave: 'sine', perc: false },
    howto: ['Tasveer aur size (3x3, 4x4, 5x5) chuno.', 'Khaali jagah ke saath wale tile ko tap karo, woh khisak jayega. Ek line ke kai tiles bhi ek saath khisakte hain.', 'Sab tiles sahi jagah par lao: tasveer poori ho jayegi.', '"Dekho" se asal tasveer dekh sakte ho. Kam moves aur kam waqt = zyada score.'],
    start, update, draw, resize() { if (mode === 'play') layout(); },
    onPanel(a) { if (a === 'pznext') { hidePanel(); state = 'game'; paused = false; MG.setScore(0); picI = (picI + 1) % 4; begin(); } },
    onButton(id) {
      if (id.startsWith('pic')) { picI = +id[3]; SFX.tap(); }
      else if (id[0] === 'n' && id.length === 2) N = +id[1];
      else if (id === 'go') begin();
      else if (id === 'peek') peek = !peek;
      else if (id === 'nums') nums = !nums;
      else if (id === 'new') { mode = 'select'; MG.setScore(0); MG.setInfo('Tasveer aur size chuno'); }
    },
    back() { if (mode === 'play' && !won) { mode = 'select'; MG.setInfo('Tasveer aur size chuno'); return true; } return false; },
    down(x, y) { if (mode !== 'play') return; downP = { x, y, cell: cellAt(x, y) }; if (peek) peek = false; },
    up(x, y) {
      if (mode !== 'play' || !downP) return; const dx = x - downP.x, dy = y - downP.y, d = Math.hypot(dx, dy); const cell = downP.cell; downP = null;
      if (cell < 0) return;
      if (d > 18) { // swipe: move the tile toward the blank if the swipe points that way
        const er = empty / N | 0, ek = empty % N, r = cell / N | 0, k = cell % N;
        const ok = Math.abs(dx) > Math.abs(dy) ? (r === er && Math.sign(ek - k) === Math.sign(dx)) : (k === ek && Math.sign(er - r) === Math.sign(dy));
        if (ok) slideFrom(cell); return;
      }
      if (!slideFrom(cell)) AU.tone(150, .06, 'sine', .15);
    },
    preview(c, w, h, t) {
      const img = getPic(0), n = 3, s = Math.min(w - 30, h - 16), ts = s / n, x0 = (w - s) / 2, y0 = (h - s) / 2 + 2;
      const k = .5 - .5 * Math.cos(t * 2.2), seq = Math.floor(t * 2.2 / TAU) % 2; const blank = seq ? 4 : 8, mover = seq ? 1 : 7;
      c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, x0 - 4, y0 - 4, s + 8, s + 8, 8); c.fill();
      for (let i = 0; i < 9; i++) {
        if (i === blank) continue; let ox = 0, oy = 0;
        if (i === mover) { ox = ((blank % 3) - (mover % 3)) * ts * k; oy = ((blank / 3 | 0) - (mover / 3 | 0)) * ts * k; }
        c.drawImage(img, (i % 3) * 240, (i / 3 | 0) * 240, 240, 240, x0 + (i % 3) * ts + ox + 1, y0 + (i / 3 | 0) * ts + oy + 1, ts - 2, ts - 2);
      }
    }
  });
  window.MG_GEM = gem; window.MG_SPARKLE = sparkle;
})();
