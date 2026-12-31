'use strict';
/* 8. Mushtari Ludo: classic public-domain Ludo rules on our own board (wooden frame with a truck-art border,
   on a felt table). 1 player vs 1-3 computer players, or pass-and-play for 2-4 people.
   Rules: a 6 is needed to leave the yard; a 6 gives another turn, three 6s in a row lose the turn; landing on
   an opponent's token (not on a star square) sends it home and gives another turn; a token reaching home
   gives another turn; an exact roll is needed to reach home. Tokens hop square by square. */
(() => {
  const COL = [{ n: 'Laal', c: '#c8372d' }, { n: 'Hara', c: '#2b8a52' }, { n: 'Peela', c: '#e3a72a' }, { n: 'Neela', c: '#2d62b0' }]; // lacquer colours, a little muted
  // the 52-square track as [row, col], starting at Laal's start square and going clockwise
  const TRACK = []; (() => {
    const seg = (r0, c0, dr, dc, n) => { for (let i = 0; i < n; i++) TRACK.push([r0 + dr * i, c0 + dc * i]); };
    seg(6, 1, 0, 1, 5); seg(5, 6, -1, 0, 6); seg(0, 7, 0, 1, 2); seg(1, 8, 1, 0, 5); seg(6, 9, 0, 1, 6); seg(7, 14, 1, 0, 2);
    seg(8, 13, 0, -1, 5); seg(9, 8, 1, 0, 6); seg(14, 7, 0, -1, 2); seg(13, 6, -1, 0, 5); seg(8, 5, 0, -1, 6); seg(7, 0, -1, 0, 2);
  })();
  const START = [0, 13, 26, 39], SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
  const HOMECOL = [0, 1, 2, 3].map(ci => { const out = []; for (let i = 1; i <= 5; i++) out.push([[7, i], [i, 7], [7, 14 - i], [14 - i, 7]][ci]); return out; });
  const YARD = [[0, 0], [0, 9], [9, 9], [9, 0]]; // [row, col] origin of each yard
  const FIN = [[7, 6.2], [6.2, 7], [7, 7.8], [7.8, 7]];
  let phase, mode, players, ti, dice, sixes, cs, bx, by, boardC, feltC, movable, moving, aiT, aiMax, msg, msgT, winner, setupN, setupMode, autoT, bannerK, fx;

  /* ---------- sounds ---------- */
  const snd = {
    hop(i) { AU.knock(330 + i * 45, .32); AU.tone(700 + i * 70, .04, 'triangle', .1); },
    land() { AU.knock(220, .45); AU.noise(.08, .2, 900, 1, 'lowpass'); },
    clack(k) { AU.knock(rnd(500, 800), .3 * k + .1); AU.noise(.03, .25 * k + .05, 4200, 2); },
    rollStart() { AU.noise(.35, .2, 2500, 1.2, 'bandpass', 0, 1200); },
    six() { AU.pluck(880, .2, .3); AU.pluck(1320, .3, .26, .09); },
    capture() { AU.noise(.3, .5, 600, .8, 'lowpass', 0, 120); AU.tone(520, .35, 'sawtooth', .14, 90); AU.tone(1400, .12, 'square', .08, 600, .05); setTimeout(() => SFX.coin(), 180); },
    home() { SFX.win(); SFX.cheer(); },
    turn() { AU.tone(660, .08, 'sine', .22); AU.tone(990, .12, 'sine', .18, 0, .08); },
    pick() { AU.tone(600, .06, 'triangle', .26, 900); },
    no() { AU.tone(220, .12, 'triangle', .22, 160); }
  };

  function start() { phase = 'setup'; setupMode = store.get('ludo_mode', 'ai'); setupN = store.get('ludo_n', 1); MG.setInfo('Khel ka tareeqa chuno'); msgT = 0; dice = newDice(6); fx = []; players = null; layout(); }
  function begin() {
    store.set('ludo_mode', setupMode); store.set('ludo_n', setupN);
    const order = [[3, 1], [3, 0, 1], [3, 0, 1, 2]][setupMode === 'ai' ? setupN - 1 : setupN - 2];
    let aiNum = 0;
    players = order.map((c, i) => ({ c, ai: setupMode === 'ai' && i > 0, name: setupMode === 'ai' ? (i === 0 ? 'Aap' : 'Computer ' + (++aiNum)) : COL[c].n, toks: [0, 1, 2, 3].map(k => ({ p: -1, k, x: 0, y: 0, hop: 0, sq: 0, fly: null })) }));
    players.forEach(pl => pl.toks.forEach(t => { const q = xy(pl.c, t); t.x = q.x; t.y = q.y; }));
    ti = 0; sixes = 0; movable = []; moving = null; winner = null; mode = setupMode; fx = []; autoT = -1; bannerK = 1;
    MG.setScore(0); startTurn(); SFX.good();
  }
  function info() { if (!players) return; const pl = players[ti]; MG.setInfo(`Baari: ${pl.name}  ·  Ghar mein: ${pl.toks.filter(t => t.p === 56).length}/4`); }
  function layout() {
    const top = MG.top + 40; const s = Math.min((W - 6) / (1 + 1.1 / 15), H - top - 196 - MG.bottom); cs = s / 15; bx = (W - s) / 2; by = top + cs * .55;
    renderBoard(); renderFelt();
  }
  const cxy = (r, c) => ({ x: bx + (c + .5) * cs, y: by + (r + .5) * cs });
  function xy(ci, t, rel) {
    const p = rel === undefined ? t.p : rel;
    if (p < 0) { const [r0, c0] = YARD[ci], k = t.k; return { x: bx + (c0 + 1.85 + (k % 2) * 2.3) * cs, y: by + (r0 + 1.85 + (k >> 1) * 2.3) * cs }; }
    if (p <= 50) { const [r, c] = TRACK[(START[ci] + p) % 52]; return cxy(r, c); }
    if (p <= 55) { const [r, c] = HOMECOL[ci][p - 51]; return cxy(r, c); }
    const [r, c] = FIN[ci]; const o = (t.k - 1.5) * cs * .28; const q = cxy(r, c); return { x: q.x + (ci % 2 ? o : 0), y: q.y + (ci % 2 ? 0 : o) };
  }
  const trackIdx = (ci, p) => p >= 0 && p <= 50 ? (START[ci] + p) % 52 : -1;
  const destOf = (t, d) => t.p < 0 ? 0 : t.p + d;

  /* ---------- board art (rendered once per size): felt table, wooden frame, truck-art border ---------- */
  function star(c, x, y, r, col, line) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.closePath(); c.fillStyle = col; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = Math.max(1, r * .14); c.stroke(); } }
  function renderFelt() {
    feltC = mkCanvas(W * DPR, H * DPR); const c = feltC.getContext('2d'); c.scale(DPR, DPR);
    const g = c.createRadialGradient(W / 2, H * .42, 40, W / 2, H * .5, H * .75); g.addColorStop(0, '#1f7a4a'); g.addColorStop(.7, '#0f4a2c'); g.addColorStop(1, '#072414'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647; // felt fibres (seeded)
    for (let i = 0; i < 2600; i++) { c.fillStyle = rn() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; c.fillRect(rn() * W, rn() * H, 1 + rn() * 1.5, 1); }
  }
  // seeded value noise for wood grain
  const hsh = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return lerp(lerp(hsh(xi, yi), hsh(xi + 1, yi), u), lerp(hsh(xi, yi + 1), hsh(xi + 1, yi + 1), u), v); };
  function woodTex(w, h, base, seed) { // sheesham-like grain: stretched noise rings + fine pores; base is [r,g,b]
    const cv = mkCanvas(w, h), g = cv.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = vn(x * .012 + seed, y * .09) * 1.6 + vn(x * .04, y * .3 + seed) * .4, ring = Math.sin((y * .11 + n * 6) * 1.0), k = .78 + ring * .1 + (vn(x * .3, y * 1.2 + seed) - .5) * .14 + (hsh(x, y + seed) - .5) * .05;
      const i = (y * w + x) * 4; d[i] = base[0] * k; d[i + 1] = base[1] * k; d[i + 2] = base[2] * k; d[i + 3] = 255; }
    g.putImageData(im, 0, 0); return cv;
  }
  function renderBoard() {
    const S = cs * 15, pad = cs * .55; boardC = mkCanvas((S + pad * 2) * DPR, (S + pad * 2) * DPR); const c = boardC.getContext('2d'); c.scale(DPR, DPR); c.translate(pad, pad);
    const FW = Math.round(S + pad * 2), wood = woodTex(256, 256, [150, 86, 44], 3);
    c.save(); rr(c, -pad, -pad, FW, FW, pad * .9); c.clip(); c.drawImage(wood, -pad, -pad, FW, FW);
    const bev = c.createLinearGradient(-pad, -pad, S + pad, S + pad); bev.addColorStop(0, 'rgba(255,230,190,.28)'); bev.addColorStop(.5, 'rgba(255,255,255,0)'); bev.addColorStop(1, 'rgba(0,0,0,.3)'); c.fillStyle = bev; c.fillRect(-pad, -pad, FW, FW);
    c.strokeStyle = 'rgba(255,225,180,.35)'; c.lineWidth = 2; rr(c, -pad + 1.5, -pad + 1.5, FW - 3, FW - 3, pad * .85); c.stroke();
    c.restore();
    const tc = ['#a8433a', '#c9a046', '#3d7a58', '#3b64a0', '#b86a34', '#7c4a7e']; const n = 30, st = (S + pad) / n;
    for (let i = 0; i < n; i++) for (let side = 0; side < 4; side++) { c.save(); c.translate(S / 2, S / 2); c.rotate(side * Math.PI / 2); c.translate(-S / 2 - pad / 2 + i * st, -S / 2 - pad * .8); c.fillStyle = tc[(i + side) % 6]; c.beginPath(); c.moveTo(0, 0); c.lineTo(st, 0); c.lineTo(st / 2, pad * .46); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(st / 2, pad * .12, pad * .05, 0, TAU); c.fill(); c.restore(); }
    c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, -5, -4, S + 10, S + 10, 8); c.fill(); // the playing panel sits a little lower than the frame
    const brass = c.createLinearGradient(0, -5, 0, S + 5); brass.addColorStop(0, '#f2d58a'); brass.addColorStop(.5, '#b8892e'); brass.addColorStop(1, '#e7c46c'); c.strokeStyle = brass; c.lineWidth = 2.5; rr(c, -4, -4, S + 8, S + 8, 7); c.stroke();
    c.save(); rr(c, -2, -2, S + 4, S + 4, 6); c.clip(); c.drawImage(woodTex(256, 256, [246, 228, 196], 11), -2, -2, S + 4, S + 4); c.fillStyle = 'rgba(250,244,230,.62)'; c.fillRect(-2, -2, S + 4, S + 4); c.restore();
    YARD.forEach(([r0, c0], ci) => { const x = c0 * cs, y = r0 * cs, col = COL[ci].c;
      const g = c.createLinearGradient(x, y, x + cs * 6, y + cs * 6); g.addColorStop(0, shade(col, .18)); g.addColorStop(1, shade(col, -.22)); c.fillStyle = g; rr(c, x + 1, y + 1, cs * 6 - 2, cs * 6 - 2, cs * .5); c.fill();
      c.fillStyle = 'rgba(255,255,255,.15)'; rr(c, x + 4, y + 4, cs * 6 - 8, cs * 2, cs * .4); c.fill();
      c.fillStyle = '#fffaf0'; rr(c, x + cs * .85, y + cs * .85, cs * 4.3, cs * 4.3, cs * .6); c.fill(); c.strokeStyle = shade(col, -.15); c.lineWidth = 2; c.stroke();
      for (let k = 0; k < 4; k++) { const sx = x + (1.85 + (k % 2) * 2.3) * cs, sy = y + (1.85 + (k >> 1) * 2.3) * cs; const ng = c.createRadialGradient(sx, sy - cs * .2, 1, sx, sy, cs * .66); ng.addColorStop(0, shade(col, .7)); ng.addColorStop(1, shade(col, .35)); c.fillStyle = ng; c.beginPath(); c.arc(sx, sy, cs * .66, 0, TAU); c.fill(); c.strokeStyle = shade(col, -.1); c.lineWidth = 2; c.stroke(); }
    });
    const cell = (r, cc, fill) => { c.fillStyle = fill; c.fillRect(cc * cs + .8, r * cs + .8, cs - 1.6, cs - 1.6); };
    TRACK.forEach(([r, cc], i) => { const owner = START.indexOf(i); cell(r, cc, owner >= 0 ? COL[owner].c : 'rgba(255,251,242,.86)'); });
    HOMECOL.forEach((h, ci) => h.forEach(([r, cc]) => cell(r, cc, shade(COL[ci].c, .12))));
    c.strokeStyle = 'rgba(90,60,30,.28)'; c.lineWidth = 1; TRACK.concat(...HOMECOL).forEach(([r, cc]) => c.strokeRect(cc * cs + .8, r * cs + .8, cs - 1.6, cs - 1.6));
    // safe star squares: big, outlined stars that are easy to see
    TRACK.forEach(([r, cc], i) => { if (!SAFE.has(i)) return; const owner = START.indexOf(i), x = (cc + .5) * cs, y = (r + .5) * cs;
      if (owner < 0) { c.fillStyle = '#fff3c4'; c.fillRect(cc * cs + .8, r * cs + .8, cs - 1.6, cs - 1.6); star(c, x, y + 1, cs * .4, 'rgba(0,0,0,.18)'); star(c, x, y, cs * .4, '#f0b000', '#8a5a00'); star(c, x - cs * .05, y - cs * .06, cs * .14, 'rgba(255,255,255,.7)'); }
      else { star(c, x, y + 1, cs * .38, 'rgba(0,0,0,.25)'); star(c, x, y, cs * .38, '#ffffff', shade(COL[owner].c, -.35)); } });
    [[7, 0, 0], [0, 7, 1], [7, 14, 2], [14, 7, 3]].forEach(([r, cc, ci]) => { const q = { x: (cc + .5) * cs, y: (r + .5) * cs }; c.save(); c.translate(q.x, q.y); c.rotate([0, Math.PI / 2, Math.PI, -Math.PI / 2][ci]); c.fillStyle = COL[ci].c; c.beginPath(); c.moveTo(cs * .32, 0); c.lineTo(-cs * .22, -cs * .27); c.lineTo(-cs * .1, 0); c.lineTo(-cs * .22, cs * .27); c.fill(); c.restore(); });
    const m = 6 * cs, M = 9 * cs, mid = 7.5 * cs;
    [[m, m, m, M, 0], [m, m, M, m, 1], [M, m, M, M, 2], [m, M, M, M, 3]].forEach(([x1, y1, x2, y2, ci]) => { const g = c.createLinearGradient(mid, mid, (x1 + x2) / 2, (y1 + y2) / 2); g.addColorStop(0, shade(COL[ci].c, .35)); g.addColorStop(1, COL[ci].c); c.fillStyle = g; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(mid, mid); c.closePath(); c.fill(); });
    c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(mid, mid, cs * .78, 0, TAU); c.fill(); c.strokeStyle = '#c9a227'; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#5a2a8a'; c.font = `900 italic ${cs * .9}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M', mid, mid + 1);
    // varnish: one broad diagonal sheen and a soft inner shadow along the frame
    c.save(); rr(c, -2, -2, S + 4, S + 4, 6); c.clip();
    c.globalCompositeOperation = 'multiply'; c.globalAlpha = .22; c.drawImage(woodTex(256, 256, [255, 236, 205], 23), -2, -2, S + 4, S + 4); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; // lacquer over wood: grain shows through every colour
    const sh = c.createLinearGradient(0, 0, S, S * .9); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.3, 'rgba(255,255,255,.16)'); sh.addColorStop(.38, 'rgba(255,255,255,0)'); c.fillStyle = sh; c.fillRect(0, 0, S, S);
    c.shadowColor = 'rgba(40,20,5,.45)'; c.shadowBlur = cs * .5; c.strokeStyle = 'rgba(0,0,0,1)'; c.lineWidth = 6; rr(c, -5, -5, S + 10, S + 10, 8); c.stroke(); c.restore();
  }
  function token(c, x, y, col, r, glow, t, sq = 0) {
    if (glow) { const k = .5 + .5 * Math.sin(t * 8); c.strokeStyle = `rgba(255,255,255,${.65 + k * .35})`; c.lineWidth = 3.5; c.beginPath(); c.arc(x, y, r * (1.3 + k * .18), 0, TAU); c.stroke(); c.strokeStyle = '#ffe14d'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * (1.55 + k * .18), 0, TAU); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(x + 1, y + r * .55, r * .95, r * .45, 0, 0, TAU); c.fill();
    c.save(); c.translate(x, y + r * .5); c.scale(1 + sq * .25, 1 - sq * .25); c.translate(-x, -(y + r * .5));
    const g = c.createLinearGradient(x - r, 0, x + r, 0); g.addColorStop(0, shade(col, -.35)); g.addColorStop(.35, shade(col, .35)); g.addColorStop(.6, col); g.addColorStop(1, shade(col, -.5));
    c.fillStyle = shade(col, -.5); c.beginPath(); c.ellipse(x, y + r * .42, r * .92, r * .4, 0, 0, TAU); c.fill(); // base rim
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y + r * .3, r * .9, r * .36, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(x - r * .78, y + r * .28); c.quadraticCurveTo(x - r * .2, y + r * .05, x - r * .26, y - r * .5); c.lineTo(x + r * .26, y - r * .5); c.quadraticCurveTo(x + r * .2, y + r * .05, x + r * .78, y + r * .28); c.closePath(); c.fill(); // body
    c.fillStyle = shade(col, -.25); c.beginPath(); c.ellipse(x, y - r * .5, r * .42, r * .14, 0, 0, TAU); c.fill(); // collar
    const hg = c.createRadialGradient(x - r * .2, y - r * .98, 1, x, y - r * .8, r * .55); hg.addColorStop(0, shade(col, .65)); hg.addColorStop(.45, col); hg.addColorStop(1, shade(col, -.45)); c.fillStyle = hg; c.beginPath(); c.arc(x, y - r * .82, r * .44, 0, TAU); c.fill(); // head
    c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(x - r * .16, y - r * 1.0, r * .13, r * .08, -.6, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(x - r * .3, y - r * .05, r * .08, r * .3, .25, 0, TAU); c.fill();
    c.restore();
  }

  /* ---------- real 3D dice: a rotated cube, projected; it tumbles and lands exactly on the rolled face ---------- */
  const FACES = [{ n: [0, 0, 1], u: [1, 0, 0], v: [0, -1, 0], val: 1 }, { n: [0, 0, -1], u: [-1, 0, 0], v: [0, -1, 0], val: 6 }, { n: [1, 0, 0], u: [0, 0, -1], v: [0, -1, 0], val: 3 }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, -1, 0], val: 4 }, { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1], val: 2 }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, -1], val: 5 }];
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const mm = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const mv = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]];
  const rx = a => [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]], ry = a => [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]], rz = a => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
  function axisAng(ax, a) { const [x, y, z] = ax, c = Math.cos(a), s = Math.sin(a), C = 1 - c; return [[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]]; }
  const ALIGN = { 1: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], 6: ry(Math.PI), 3: ry(-Math.PI / 2), 4: ry(Math.PI / 2), 2: rx(Math.PI / 2), 5: rx(-Math.PI / 2) }; // brings face v to the front
  const TILT = mm(rx(.42), ry(-.5));
  function newDice(v) { return { v, rolling: false, t: 0, dur: .95, ax: [0, 1, 0], ang: 0, spinZ: 0, lastH: 0 }; }
  function diceMatrix(d) { const k = d.rolling ? Math.min(1, d.t / d.dur) : 1, e = Math.pow(1 - k, 2.2); return mm(TILT, mm(axisAng(d.ax, d.ang * e), mm(rz(d.spinZ * e), ALIGN[d.v]))); }
  function drawDice(c, x, y, s, d) {
    const k = d.rolling ? Math.min(1, d.t / d.dur) : 1, h = d.rolling ? Math.abs(Math.sin(k * Math.PI * 3)) * (1 - k) * s * 1.3 : 0;
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x, y + s * 1.05, s * 1.05 * (1 - h / (s * 3)), s * .26, 0, 0, TAU); c.fill();
    const M = diceMatrix(d), cy = y - h;
    const vis = FACES.map(f => ({ f, n: mv(M, f.n) })).filter(o => o.n[2] > .02).sort((a, b) => a.n[2] - b.n[2]);
    for (const { f, n } of vis) {
      const u = mv(M, f.u), v = mv(M, f.v), cx2 = x + n[0] * s, cy2 = cy - n[1] * s;
      const light = clamp(.55 + n[2] * .3 + n[1] * .25 - n[0] * .08, .4, 1), sh = Math.round(255 * light);
      c.save(); c.transform(u[0] * s, -u[1] * s, v[0] * s, -v[1] * s, cx2, cy2);
      c.fillStyle = `rgb(${sh},${sh},${Math.min(255, sh + 6)})`; rr(c, -.98, -.98, 1.96, 1.96, .32); c.fill();
      c.lineWidth = .05; c.strokeStyle = 'rgba(0,0,0,.18)'; c.stroke();
      c.fillStyle = f.val === 1 ? '#e8283c' : '#26263a'; for (const [i, j] of PIPS[f.val]) { c.beginPath(); c.arc(i * .52, j * .52, f.val === 1 ? .3 : .19, 0, TAU); c.fill(); }
      c.restore();
    }
  }

  /* ---------- rules and turn flow ---------- */
  const canMoveTok = (t, d) => t.p !== 56 && (t.p < 0 ? d === 6 : t.p + d <= 56);
  function startTurn() { movable = []; phase = 'roll'; const pl = players[ti]; aiMax = pl.ai ? rnd(.9, 1.3) : 0; aiT = pl.ai ? aiMax : -1; bannerK = 1; info(); snd.turn(); }
  function doRoll() {
    if (phase !== 'roll') return; phase = 'rolling'; const v = rint(1, 6);
    const a = rnd(0, TAU), ax = [Math.cos(a), Math.sin(a) * .7, .5], L = Math.hypot(...ax);
    dice = Object.assign(newDice(v), { rolling: true, ax: ax.map(q => q / L), ang: rnd(9, 13) * (Math.random() < .5 ? 1 : -1), spinZ: rnd(-3, 3) });
    snd.rollStart(); MG.vibrate(15);
  }
  function afterRoll() {
    const pl = players[ti], d = dice.v;
    if (d === 6) { sixes++; snd.six(); } else sixes = 0;
    if (sixes === 3) { say('Teen chhakke! Baari gayi'); snd.no(); sixes = 0; nextTurn(false, 1.1); return; }
    movable = pl.toks.filter(t => canMoveTok(t, d));
    if (!movable.length) { say(d === 6 ? 'Koi chaal nahi, phir se dice!' : 'Koi chaal nahi'); nextTurn(d === 6, 1.1); return; }
    phase = 'pick';
    if (pl.ai) aiT = aiMax = rnd(.6, .9);
    else if (movable.length === 1 || movable.every(t => t.p === movable[0].p)) autoT = .55; // only one real choice: it moves by itself
    else { aiT = -1; autoT = -1; }
  }
  function nextTurn(again, delay = .3) {
    movable = []; phase = 'wait'; setTimeout(() => {
      if (!players || phase === 'over' || phase === 'setup') return; if (!again) { ti = (ti + 1) % players.length; sixes = 0; } else if (!players[ti].ai) say('Ek aur baari!');
      startTurn();
    }, delay * 1000);
  }
  function startMove(t) {
    const pl = players[ti], d = dice.v; if (!movable.includes(t)) return; movable = []; phase = 'moving'; autoT = -1; aiT = -1;
    const path = []; if (t.p < 0) path.push(0); else for (let i = 1; i <= d; i++) path.push(t.p + i);
    moving = { t, pl, path, i: 0, k: 0, from: { x: t.x, y: t.y } }; snd.pick();
  }
  function finishMove() {
    const { t, pl } = moving; moving = null; let extra = dice.v === 6, cap = 0;
    const ti2 = trackIdx(pl.c, t.p);
    if (ti2 >= 0 && !SAFE.has(ti2)) for (const op of players) { if (op === pl) continue; for (const o of op.toks) if (trackIdx(op.c, o.p) === ti2) {
      const from = { x: o.x, y: o.y }; o.p = -1; o.fly = { from, to: xy(op.c, o), k: 0, spin: rnd(6, 10) }; cap++; } }
    const q = xy(pl.c, t);
    if (cap) { extra = true; MG.pop(pl.ai ? pl.name + ' ne pakar liya!' : 'PAKAR LIYA! +1 baari', '#ffd75a', 28); snd.capture(); MG.shake(7); MG.vibrate(60);
      MG.parts.burst(q.x, q.y, 26, ['#fff', '#ffd75a', COL[pl.c].c], 260, { shape: 3, r: 4, life: .7 }); fx.push({ kind: 'ring', x: q.x, y: q.y, t: 0, col: COL[pl.c].c }); t.sq = 1;
      if (!pl.ai && mode === 'ai') MG.add(50 * cap); }
    if (t.p === 56) { extra = true; MG.pop(pl.name + ': goti ghar pohanchi!', COL[pl.c].c, 24); snd.home(); if (!pl.ai && mode === 'ai') MG.add(100);
      const mid = cxy(7, 7); for (let i = 0; i < 4; i++) setTimeout(() => { MG.parts.burst(mid.x + rnd(-cs * 2, cs * 2), mid.y + rnd(-cs * 2, cs * 2), 30, [COL[pl.c].c, '#fff', '#ffd75a'], 240, { shape: i % 2 ? 3 : 0, life: .9 }); AU.tone(rnd(900, 1500), .15, 'triangle', .12); }, i * 160);
      fx.push({ kind: 'home', x: mid.x, y: mid.y, t: 0, col: COL[pl.c].c }); }
    if (!pl.ai && mode === 'ai') MG.add(dice.v);
    if (pl.toks.every(k => k.p === 56)) { winner = pl; phase = 'over'; MG.parts.confetti(180); SFX.cheer();
      if (mode === 'ai' && !pl.ai) MG.add(1000);
      MG.over({ win: mode === 'ai' ? !pl.ai : true, title: mode === 'ai' ? (pl.ai ? pl.name + ' jeet gaya' : 'Aap jeet gaye!') : COL[pl.c].n + ' jeeta!', sub: 'Mushtari Ludo', score: mode === 'ai' ? MG.score : 0, lines: players.map(p => [p.name + ' (' + COL[p.c].n + ')', p.toks.filter(k => k.p === 56).length + '/4 ghar']), delay: 1600 }); info(); return; }
    info(); nextTurn(extra, cap ? .7 : .35);
  }
  function say(m) { msg = m; msgT = 1.7; }
  function aiPick() {
    const pl = players[ti], d = dice.v; let best = null, bs = -1e9;
    const others = players.filter(p => p !== pl);
    const danger = idx => { if (idx < 0 || SAFE.has(idx)) return 0; let n = 0; for (const op of others) for (const o of op.toks) { const oi = trackIdx(op.c, o.p); if (oi < 0) continue; const dist = (idx - oi + 52) % 52; if (dist >= 1 && dist <= 6) n++; } return n; };
    for (const t of movable) {
      const np = destOf(t, d), ni = trackIdx(pl.c, np), ci = trackIdx(pl.c, t.p); let s = np * .3 + Math.random() * 4;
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
    if (msgT > 0) msgT -= dt; bannerK = Math.max(0, bannerK - dt * 1.5);
    for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < 1.2);
    if (phase === 'rolling') { const d = dice; d.t += dt; const k = Math.min(1, d.t / d.dur), sn = Math.abs(Math.sin(k * Math.PI * 3)); if (sn < .25 && !d.clk && k > .05) { snd.clack(1 - k); d.clk = 1; } if (sn > .5) d.clk = 0;
      if (d.t >= d.dur) { d.rolling = false; AU.knock(260, .4); afterRoll(); } }
    if (aiT > 0) { aiT -= dt; if (aiT <= 0) { if (phase === 'roll' && players[ti].ai) doRoll(); else if (phase === 'pick' && players[ti].ai) aiPick(); } }
    if (autoT > 0) { autoT -= dt; if (autoT <= 0 && phase === 'pick' && movable.length) startMove(movable[0]); }
    if (moving) {
      const m = moving; m.k += dt / .2;
      const target = xy(m.pl.c, m.t, m.path[m.i]), e = Math.min(1, m.k);
      m.t.x = lerp(m.from.x, target.x, e); m.t.y = lerp(m.from.y, target.y, e); m.t.hop = Math.sin(e * Math.PI) * cs * .55; m.t.sq = e < .2 ? -.4 * (1 - e / .2) : 0;
      if (m.k >= 1) { m.t.p = m.path[m.i]; m.t.hop = 0; m.t.sq = .8; if (m.i === m.path.length - 1) snd.land(); else snd.hop(m.i); MG.parts.burst(target.x, target.y + cs * .3, 4, 'rgba(255,255,255,.7)', 50, { life: .3 }); m.i++; m.k = 0; m.from = { x: m.t.x, y: m.t.y }; if (m.i >= m.path.length) finishMove(); }
    }
    for (const pl of players) for (const t of pl.toks) {
      if (t.sq > 0) t.sq = Math.max(0, t.sq - dt * 4);
      if (moving && moving.t === t) continue;
      if (t.fly) { const f = t.fly; f.k += dt * 1.4; const e = Math.min(1, f.k); t.x = lerp(f.from.x, f.to.x, e); t.y = lerp(f.from.y, f.to.y, e) - Math.sin(e * Math.PI) * cs * 3; t.rot = e * f.spin; if (e >= 1) { t.fly = null; t.rot = 0; t.sq = 1; AU.knock(300, .3); } continue; }
      const q = xy(pl.c, t); const k = Math.min(1, dt * 14); t.x = lerp(t.x, q.x, k); t.y = lerp(t.y, q.y, k);
    }
  }
  function draw(c, t) {
    if (!feltC || feltC.width !== Math.round(W * DPR)) renderFelt();
    c.drawImage(feltC, 0, 0, W, H);
    if (phase === 'setup') return drawSetup(c, t);
    const pad = cs * .55; c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 22; c.shadowOffsetY = 12; c.fillStyle = '#2a1608'; rr(c, bx - pad + 2, by - pad + 2, cs * 15 + pad * 2 - 4, cs * 15 + pad * 2 - 4, pad); c.fill(); c.restore();
    c.drawImage(boardC, bx - pad, by - pad, cs * 15 + pad * 2, cs * 15 + pad * 2);
    const ap = players[ti], over = phase === 'over';
    if (!over) { const bw = Math.min(W - 24, 300), bh = 32, y0 = MG.top + 2, sc2 = 1 + bannerK * .12; c.save(); c.translate(W / 2, y0 + bh / 2); c.scale(sc2, sc2); c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, -bw / 2, -bh / 2 + 3, bw, bh, 16); c.fill(); c.fillStyle = COL[ap.c].c; rr(c, -bw / 2, -bh / 2, bw, bh, 16); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); token(c, -bw / 2 + 20, 2, COL[ap.c].c, 9, false, t);
      const who = mode === 'ai' ? (ap.ai ? ap.name + ' ki baari' : 'AAPKI BAARI!') : COL[ap.c].n + ' ki baari'; txt(c, who, 8, 1, 15, '#fff', 'center', 900); c.restore(); }
    if (!over) { const [r0, c0] = YARD[ap.c]; const k = .5 + .5 * Math.sin(t * 5); c.strokeStyle = `rgba(255,255,255,${.45 + k * .5})`; c.lineWidth = 4; rr(c, bx + c0 * cs + 2, by + r0 * cs + 2, cs * 6 - 4, cs * 6 - 4, cs * .5); c.stroke(); }
    // where each movable token would land
    if (phase === 'pick' && !ap.ai) for (const tk of movable) { const dq = xy(ap.c, tk, destOf(tk, dice.v)), k = .5 + .5 * Math.sin(t * 7); c.strokeStyle = `rgba(255,225,77,${.6 + k * .4})`; c.lineWidth = 3; c.setLineDash([4, 3]); c.beginPath(); c.arc(dq.x, dq.y, cs * .42, 0, TAU); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(255,225,77,.25)'; c.beginPath(); c.arc(dq.x, dq.y, cs * .42, 0, TAU); c.fill(); }
    for (const f of fx) { const k = f.t / 1.2; if (f.kind === 'ring') { c.strokeStyle = `rgba(255,255,255,${1 - k})`; c.lineWidth = 4 * (1 - k); c.beginPath(); c.arc(f.x, f.y, cs * (.5 + k * 2.5), 0, TAU); c.stroke(); } else { c.globalAlpha = 1 - k; c.fillStyle = f.col; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + k; c.beginPath(); c.moveTo(f.x, f.y); c.arc(f.x, f.y, cs * (1 + k * 4), a, a + .12); c.fill(); } c.globalAlpha = 1; } }
    const all = []; for (const pl of players) for (const tk of pl.toks) all.push({ pl, tk }); all.sort((a, b) => (a.tk.fly ? 1 : 0) - (b.tk.fly ? 1 : 0) || a.tk.y - b.tk.y);
    const seen = new Map();
    for (const { pl, tk } of all) {
      const key = Math.round(tk.x / 4) + ':' + Math.round(tk.y / 4); const n = seen.get(key) || 0; seen.set(key, n + 1);
      const same = tk.fly ? 1 : all.filter(o => !o.tk.fly && Math.abs(o.tk.x - tk.x) < 4 && Math.abs(o.tk.y - tk.y) < 4).length;
      const off = same > 1 ? (n - (same - 1) / 2) * cs * .24 : 0, r = cs * (same > 1 ? .32 : .41) * (tk.p === 56 ? .7 : 1);
      const glow = pl === ap && movable.includes(tk) && phase === 'pick';
      if (tk.fly) { c.save(); c.translate(tk.x, tk.y); c.rotate(tk.rot || 0); token(c, 0, 0, COL[pl.c].c, r * 1.15, false, t); c.restore(); continue; }
      token(c, tk.x + off, tk.y - tk.hop - cs * .05, COL[pl.c].c, r, glow, t, tk.sq);
      if (glow && !ap.ai) { const bounce = Math.abs(Math.sin(t * 6)) * cs * .3; c.fillStyle = '#ffe14d'; c.strokeStyle = '#7a4a00'; c.lineWidth = 1.5; const ax = tk.x + off, ay = tk.y - cs * 1.05 - bounce; c.beginPath(); c.moveTo(ax, ay + cs * .35); c.lineTo(ax - cs * .25, ay); c.lineTo(ax - cs * .1, ay); c.lineTo(ax - cs * .1, ay - cs * .25); c.lineTo(ax + cs * .1, ay - cs * .25); c.lineTo(ax + cs * .1, ay); c.lineTo(ax + cs * .25, ay); c.closePath(); c.fill(); c.stroke(); }
    }
    const py = by + cs * 15 + pad + 10, ph = H - py - MG.bottom - 6;
    players.forEach((pl, i) => { const w = (W - 24) / players.length, x = 12 + i * w, act = i === ti && !over; c.fillStyle = act ? COL[pl.c].c : 'rgba(0,0,0,.3)'; rr(c, x + 3, py, w - 6, 42, 12); c.fill(); if (act) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); }
      token(c, x + 21, py + 22, COL[pl.c].c, 10, false, t); txt(c, pl.name, x + 36, py + 15, 11, '#fff', 'left', 900); txt(c, pl.toks.filter(k => k.p === 56).length + '/4 ghar', x + 36, py + 30, 10, 'rgba(255,255,255,.85)', 'left', 700);
      if (act && pl.ai && aiT > 0 && aiMax > 0) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(x + 21, py + 22, 15, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - aiT / aiMax)); c.stroke(); } });
    const dx = W / 2, dy = py + 52 + (ph - 52) * .42, ds = clamp((ph - 70) * .3, 22, 40);
    const myTurn = phase === 'roll' && !ap.ai;
    c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, dx - ds * 2.1, dy - ds * 1.7 + 4, ds * 4.2, ds * 3.5, ds * .6); c.fill(); const tg = c.createLinearGradient(0, dy - ds * 1.7, 0, dy + ds * 1.8); tg.addColorStop(0, shade(COL[ap.c].c, -.2)); tg.addColorStop(1, shade(COL[ap.c].c, -.55)); c.fillStyle = tg; rr(c, dx - ds * 2.1, dy - ds * 1.7, ds * 4.2, ds * 3.5, ds * .6); c.fill(); c.strokeStyle = myTurn ? `rgba(255,255,255,${.6 + .4 * Math.sin(t * 6)})` : 'rgba(255,255,255,.3)'; c.lineWidth = myTurn ? 3 : 1.5; c.stroke();
    drawDice(c, dx, dy, ds * .62, dice);
    UI.rects.push({ id: 'dice', x: dx - ds * 2.1, y: dy - ds * 1.7, w: ds * 4.2, h: ds * 3.5 });
    const label = over ? '' : phase === 'roll' ? (ap.ai ? ap.name + ' soch raha hai...' : 'Dice tap karo!') : phase === 'pick' && !ap.ai ? (autoT > 0 ? 'Goti khud chal rahi hai...' : 'Chamakti goti (ya peela ghera) tap karo') : '';
    if (label) txt(c, label, W / 2, Math.min(H - MG.bottom - 12, dy + ds * 1.8 + 14), 13, myTurn || phase === 'pick' ? '#ffe14d' : '#fff', 'center', 900);
    if (msgT > 0) { c.globalAlpha = Math.min(1, msgT * 3); c.font = font(15, 800); const w = c.measureText(msg).width + 36; c.fillStyle = 'rgba(0,0,0,.78)'; rr(c, W / 2 - w / 2, by + cs * 7.5 - 20, w, 40, 20); c.fill(); txt(c, msg, W / 2, by + cs * 7.5, 15, '#fff'); c.globalAlpha = 1; }
  }
  function drawSetup(c, t) {
    const y0 = MG.top + 10, s = Math.min(W - 80, 250);
    const pad = cs * .55, k = s / (cs * 15 + pad * 2); c.save(); c.translate(W / 2 - s / 2, y0); c.scale(k, k); c.drawImage(boardC, 0, 0, cs * 15 + pad * 2, cs * 15 + pad * 2); c.restore();
    let y = y0 + s + 18; const bw = Math.min(W - 40, 360), x = (W - bw) / 2;
    txt(c, 'Kis ke saath kheloge?', W / 2, y, 16, '#fff', 'center', 900); y += 18;
    UI.btn(c, 'm:ai', x, y, bw / 2 - 5, 56, 'Computer', { ghost: true, sel: setupMode === 'ai', sub: '1 player', px: 17 });
    UI.btn(c, 'm:pp', x + bw / 2 + 5, y, bw / 2 - 5, 56, 'Dost', { ghost: true, sel: setupMode === 'pp', sub: 'ek phone, 2-4 log', px: 17 }); y += 72;
    const opts = setupMode === 'ai' ? [1, 2, 3] : [2, 3, 4]; if (!opts.includes(setupN)) setupN = opts[0];
    txt(c, setupMode === 'ai' ? 'Kitne computer?' : 'Kitne khiladi?', W / 2, y, 14, 'rgba(255,255,255,.85)', 'center', 800); y += 14;
    opts.forEach((n, i) => UI.btn(c, 'n:' + n, x + i * (bw / 3 + 2), y, bw / 3 - 4, 52, String(n), { ghost: true, sel: setupN === n, px: 22 })); y += 70;
    UI.btn(c, 'go', x, y, bw, 60, 'SHURU KARO', { col: '#7dff8a', col2: '#1fbf5a', tc: '#062a12', px: 22 });
  }
  if (/test=1/.test(location.search)) window.__ludo = { get s() { return players ? { phase, ti, dice: dice.v, movable: movable.length, toks: players.map(p => p.toks.map(t => t.p)) } : { phase }; }, place(pi, k, p) { players[pi].toks[k].p = p; }, tokXY(pi, k) { const t = players[pi].toks[k]; return { x: t.x, y: t.y }; }, roll(v) { if (phase === 'roll') { doRoll(); dice.v = v; } } };
  MG.register({
    id: 'ludo', name: 'Mushtari Ludo', sub: 'Dice, goti, ghar!', grad: ['#2a6de0', '#e8283c'],
    music: { bpm: 96, key: 'A', scale: MAJ, prog: [0, 3, 4, 0], arp: [0, 2, 4, 2, 0, 2, 4, 7], mel: [2, 4, null, 7, 4, 2, null, 0], wave: 'triangle', perc: true },
    howto: ['Dice tap karo. Goti ghar se nikalne ke liye 6 chahiye. 6 aaye to ek aur baari! (Teen 6 = baari gayi.)', 'Chamakti goti ya uska peela ghera (jahan woh jayegi) tap karo. Ek hi chaal ho to goti khud chalti hai.', 'Kisi ki goti par utro to woh wapas ghar jaati hai, aur aapko ek aur baari. Sitare wale khaane mehfooz hain.', 'Chaaron gotiyan apne rang ke raaste se beech wale ghar tak pohanchao (theek number chahiye): jeet!'],
    start, update, draw, resize() { layout(); if (players) players.forEach(pl => pl.toks.forEach(t => { const q = xy(pl.c, t); t.x = q.x; t.y = q.y; })); },
    back() { if (phase !== 'setup' && phase !== 'over') { phase = 'setup'; players = null; MG.setInfo('Khel ka tareeqa chuno'); return true; } return false; },
    onButton(id) {
      if (id === 'go') return begin();
      if (id.startsWith('m:')) { setupMode = id.slice(2); return; }
      if (id.startsWith('n:')) { setupN = +id.slice(2); return; }
      if (id === 'dice' && players && !players[ti].ai && phase === 'roll') doRoll();
    },
    down(x, y) {
      if (phase !== 'pick' || !players || players[ti].ai) return; const pl = players[ti]; let best = null, bd = cs * 1.2;
      for (const t of movable) { const d1 = Math.hypot(t.x - x, t.y - y), dq = xy(pl.c, t, destOf(t, dice.v)), d2 = Math.hypot(dq.x - x, dq.y - y) * 1.2, d = Math.min(d1, d2); if (d < bd) { bd = d; best = t; } }
      if (!best) { const [r0, c0] = YARD[pl.c]; if (x > bx + c0 * cs && x < bx + (c0 + 6) * cs && y > by + r0 * cs && y < by + (r0 + 6) * cs) best = movable.find(t => t.p < 0); }
      if (best) startMove(best); else if (y < by + cs * 15) { say('Chamakti goti tap karo'); snd.no(); }
    },
    key(k, d) { if (d && k === ' ' && phase === 'roll' && players && !players[ti].ai) doRoll(); },
    preview(c, w, h, t) {
      const s = Math.min(w, h) * .82, x0 = (w - s) / 2, y0 = (h - s) / 2, q = s / 15;
      c.fillStyle = '#9a5a24'; rr(c, x0 - 4, y0 - 4, s + 8, s + 8, 8); c.fill(); c.fillStyle = '#fff8ea'; c.fillRect(x0, y0, s, s);
      YARD.forEach(([r, cc], ci) => { c.fillStyle = COL[ci].c; rr(c, x0 + cc * q, y0 + r * q, q * 6, q * 6, 4); c.fill(); c.fillStyle = '#fff8ea'; rr(c, x0 + (cc + 1) * q, y0 + (r + 1) * q, q * 4, q * 4, 4); c.fill(); });
      [[6, 6, 6, 9, 0], [6, 6, 9, 6, 1], [9, 6, 9, 9, 2], [6, 9, 9, 9, 3]].forEach(([a, b, c2, d, ci]) => { c.fillStyle = COL[ci].c; c.beginPath(); c.moveTo(x0 + a * q, y0 + b * q); c.lineTo(x0 + c2 * q, y0 + d * q); c.lineTo(x0 + 7.5 * q, y0 + 7.5 * q); c.fill(); });
      const i = Math.floor(t * 3) % 52, k = (t * 3) % 1, [r1, c1] = TRACK[i], [r2, c2] = TRACK[(i + 1) % 52];
      token(c, x0 + (lerp(c1, c2, k) + .5) * q, y0 + (lerp(r1, r2, k) + .5) * q - Math.sin(k * Math.PI) * q * .6, COL[3].c, q * .55, false, t);
      drawDice(c, w - 24, 24, 11, { v: 1 + (Math.floor(t * 1.5) % 6), rolling: true, t: ((t * 1.5) % 1) * .95, dur: .95, ax: [.6, .6, .52], ang: 8, spinZ: 1 });
    }
  });
})();
