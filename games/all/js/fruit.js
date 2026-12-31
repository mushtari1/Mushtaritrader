'use strict';
/* 6. Phal Kaato: fruits are tossed up; swipe to slice them. Juice splashes, halves fly apart.
   Avoid the "kharab tamatar" (rotten tomato): slicing one costs a life. Missing a fruit costs a life too. */
(() => {
  const G = 820;
  const F = {
    mango: { r: 34, juice: '#ffb21a', flesh: '#ffc23a', pts: 10 },
    watermelon: { r: 44, juice: '#ff3b5c', flesh: '#ff4a64', pts: 10 },
    orange: { r: 31, juice: '#ff9a1a', flesh: '#ffa63a', pts: 10 },
    banana: { r: 34, juice: '#fff2a8', flesh: '#fff6cf', pts: 10 },
    pomegranate: { r: 33, juice: '#d4143a', flesh: '#ff4f6d', pts: 10 },
    apple: { r: 31, juice: '#fff0c8', flesh: '#fff4d6', pts: 10 },
    golden: { r: 34, juice: '#ffe14d', flesh: '#fff08a', pts: 50 },
    tomato: { r: 32, juice: '#6b6a2a', flesh: '#8a7a3a', pts: 0, bad: true }
  };
  const KINDS = ['mango', 'watermelon', 'orange', 'banana', 'pomegranate', 'apple'];
  const spr = {}; const spark = glowSprite(16, 'rgba(255,250,220,.9)');
  function body(c, k, R) { // draws a whole fruit centred at 0,0
    let g;
    if (k === 'mango' || k === 'golden') {
      c.save(); c.rotate(-.35); g = c.createRadialGradient(-R * .3, -R * .35, 2, 0, 0, R * 1.1);
      if (k === 'golden') { g.addColorStop(0, '#fffbe0'); g.addColorStop(.5, '#ffd21a'); g.addColorStop(1, '#c98a00'); } else { g.addColorStop(0, '#fff07a'); g.addColorStop(.45, '#ffb21a'); g.addColorStop(.8, '#f07a1a'); g.addColorStop(1, '#7ab83a'); }
      c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, R, R * .76, 0, 0, TAU); c.fill(); c.restore();
      c.fillStyle = '#5a3a1a'; c.fillRect(-R * .6 - 2, -R * .55, 4, 8); c.fillStyle = '#2fa84a'; c.beginPath(); c.ellipse(-R * .35, -R * .7, R * .32, R * .12, -.5, 0, TAU); c.fill();
      if (k === 'golden') for (let i = 0; i < 4; i++) { const a = i * 1.6; MG_SPARKLE(c, Math.cos(a) * R * .6, Math.sin(a) * R * .45, 5); }
    } else if (k === 'watermelon') {
      g = c.createRadialGradient(-R * .3, -R * .3, 2, 0, 0, R); g.addColorStop(0, '#7fdc5a'); g.addColorStop(1, '#1e7a2a'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, R, R * .86, 0, 0, TAU); c.fill();
      c.save(); c.clip(); c.strokeStyle = '#155a1e'; c.lineWidth = R * .14; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * R * .32, -R); c.bezierCurveTo(i * R * .32 + R * .2, -R * .3, i * R * .32 - R * .2, R * .3, i * R * .32, R); c.stroke(); } c.restore();
    } else if (k === 'orange') {
      g = c.createRadialGradient(-R * .3, -R * .35, 2, 0, 0, R); g.addColorStop(0, '#ffd27a'); g.addColorStop(.5, '#ff9a1a'); g.addColorStop(1, '#d0600a'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
      c.fillStyle = 'rgba(160,60,0,.25)'; for (let i = 0; i < 30; i++) { const a = i * 2.4, d = (i * 7 % 10) / 10 * R * .9; c.fillRect(Math.cos(a) * d, Math.sin(a) * d, 1.5, 1.5); }
      c.fillStyle = '#2fa84a'; c.beginPath(); c.ellipse(R * .15, -R * .95, R * .28, R * .1, .4, 0, TAU); c.fill();
    } else if (k === 'banana') {
      c.save(); c.rotate(-.5); g = c.createLinearGradient(0, -R * .5, 0, R * .4); g.addColorStop(0, '#fff27a'); g.addColorStop(.6, '#ffd21a'); g.addColorStop(1, '#d6a00a'); c.fillStyle = g;
      c.beginPath(); c.moveTo(-R * 1.1, -R * .1); c.quadraticCurveTo(0, R * .75, R * 1.1, -R * .1); c.quadraticCurveTo(0, R * .25, -R * 1.1, -R * .1); c.fill();
      c.fillStyle = '#5a3a1a'; c.beginPath(); c.arc(-R * 1.08, -R * .1, 3, 0, TAU); c.arc(R * 1.08, -R * .1, 3, 0, TAU); c.fill(); c.restore();
    } else if (k === 'pomegranate') {
      g = c.createRadialGradient(-R * .3, -R * .3, 2, 0, 0, R); g.addColorStop(0, '#ff7a8a'); g.addColorStop(.5, '#c8143a'); g.addColorStop(1, '#6a0a1e'); c.fillStyle = g; c.beginPath(); c.arc(0, R * .05, R * .95, 0, TAU); c.fill();
      c.fillStyle = '#8a0a24'; c.beginPath(); c.moveTo(-R * .3, -R * .75); for (let i = 0; i < 5; i++) { c.lineTo(-R * .3 + i * R * .15, -R * 1.1); c.lineTo(-R * .22 + i * R * .15, -R * .8); } c.lineTo(R * .35, -R * .75); c.fill();
    } else if (k === 'apple') {
      g = c.createRadialGradient(-R * .3, -R * .3, 2, 0, 0, R); g.addColorStop(0, '#ff8a8a'); g.addColorStop(.5, '#e0142a'); g.addColorStop(1, '#8a0a14'); c.fillStyle = g;
      c.beginPath(); c.moveTo(0, -R * .7); c.bezierCurveTo(R * .9, -R * 1.1, R * 1.25, R * .3, R * .3, R * .9); c.quadraticCurveTo(0, R * .8, -R * .3, R * .9); c.bezierCurveTo(-R * 1.25, R * .3, -R * .9, -R * 1.1, 0, -R * .7); c.fill();
      c.strokeStyle = '#5a3a1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -R * .65); c.lineTo(R * .1, -R * 1.05); c.stroke(); c.fillStyle = '#2fa84a'; c.beginPath(); c.ellipse(R * .3, -R * .95, R * .25, R * .1, -.4, 0, TAU); c.fill();
    } else if (k === 'tomato') {
      g = c.createRadialGradient(-R * .3, -R * .3, 2, 0, 0, R); g.addColorStop(0, '#b0a04a'); g.addColorStop(.5, '#7a6a2a'); g.addColorStop(1, '#3a2a14'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, R, R * .88, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(40,30,10,.6)'; [[-.4, .2, .22], [.35, -.1, .16], [.1, .45, .14], [-.1, -.35, .1]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x * R, y * R, r * R, 0, TAU); c.fill(); });
      c.fillStyle = '#4a5a1a'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .6; c.beginPath(); c.ellipse(Math.cos(a) * R * .3, -R * .8 + Math.sin(a) * 4 + 6, R * .26, R * .08, a + Math.PI / 2, 0, TAU); c.fill(); }
      c.strokeStyle = '#ff4a4a'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, R + 4, 0, TAU); c.stroke();
    }
  }
  function texture(c, k, R) { // fine surface detail, drawn only on the skin (source-atop)
    const T = FX.rng(k.length * 31 + 7); c.save(); c.globalCompositeOperation = 'source-atop';
    if (k === 'orange') for (let i = 0; i < 260; i++) { const a = T() * TAU, d = Math.sqrt(T()) * R; c.fillStyle = T() < .5 ? 'rgba(150,60,0,.22)' : 'rgba(255,230,160,.18)'; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, .6 + T() * .9, 0, TAU); c.fill(); }
    else if (k === 'mango' || k === 'golden') { for (let i = 0; i < 70; i++) { c.fillStyle = k === 'golden' ? 'rgba(255,255,220,.35)' : 'rgba(120,80,0,.25)'; c.beginPath(); c.arc((T() - .5) * R * 1.8, (T() - .5) * R * 1.4, .6 + T() * .6, 0, TAU); c.fill(); } const b = c.createRadialGradient(R * .3, -R * .2, 1, R * .3, -R * .2, R * .8); b.addColorStop(0, k === 'golden' ? 'rgba(255,255,255,.25)' : 'rgba(230,60,40,.45)'); b.addColorStop(1, 'rgba(230,60,40,0)'); c.fillStyle = b; c.fillRect(-R, -R, R * 2, R * 2); }
    else if (k === 'apple') { for (let i = 0; i < 26; i++) { const x = (T() - .5) * R * 1.6; c.strokeStyle = 'rgba(255,220,120,.18)'; c.lineWidth = 1 + T() * 1.5; c.beginPath(); c.moveTo(x, -R * .7); c.quadraticCurveTo(x * 1.2, 0, x * .8, R * .8); c.stroke(); } for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,240,180,.4)'; c.beginPath(); c.arc((T() - .5) * R * 1.6, (T() - .5) * R * 1.5, .7, 0, TAU); c.fill(); } }
    else if (k === 'watermelon') for (let i = 0; i < 120; i++) { c.fillStyle = T() < .5 ? 'rgba(200,255,150,.12)' : 'rgba(0,40,0,.14)'; c.beginPath(); c.ellipse((T() - .5) * R * 2, (T() - .5) * R * 1.8, 1 + T() * 3, .6 + T(), 0, 0, TAU); c.fill(); }
    else if (k === 'pomegranate') for (let i = 0; i < 50; i++) { c.fillStyle = T() < .5 ? 'rgba(255,200,120,.15)' : 'rgba(60,0,10,.2)'; c.beginPath(); c.arc((T() - .5) * R * 1.8, (T() - .5) * R * 1.8, 1 + T() * 2.5, 0, TAU); c.fill(); }
    else if (k === 'banana') { c.rotate(-.5); c.strokeStyle = 'rgba(160,110,0,.35)'; c.lineWidth = 1.2; for (const o of [-.08, .12]) { c.beginPath(); c.moveTo(-R * 1.05, -R * .1); c.quadraticCurveTo(0, R * (.5 + o), R * 1.05, -R * .1); c.stroke(); } for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(110,70,10,.45)'; c.beginPath(); c.ellipse((T() - .5) * R * 1.4, R * .15 + (T() - .5) * R * .25, 1.5 + T() * 2, 1, 0, 0, TAU); c.fill(); } }
    else if (k === 'tomato') for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(30,40,10,.35)'; c.beginPath(); c.arc((T() - .5) * R * 1.8, (T() - .5) * R * 1.6, 1 + T() * 3, 0, TAU); c.fill(); }
    c.restore();
  }
  function lightPass(c, R, k) { // studio lighting on the skin: key light top-left, shadowed lower right, a wet specular
    c.save(); c.globalCompositeOperation = 'source-atop';
    let g = c.createRadialGradient(-R * .45, -R * .5, R * .05, -R * .1, -R * .1, R * 1.45); g.addColorStop(0, 'rgba(255,255,240,.3)'); g.addColorStop(.4, 'rgba(255,255,255,0)'); g.addColorStop(.78, 'rgba(0,0,0,.12)'); g.addColorStop(1, 'rgba(10,0,0,.5)'); c.fillStyle = g; c.fillRect(-R * 1.5, -R * 1.5, R * 3, R * 3);
    g = c.createRadialGradient(R * .55, R * .65, 1, R * .55, R * .65, R * .7); g.addColorStop(0, 'rgba(255,220,160,.22)'); g.addColorStop(1, 'rgba(255,220,160,0)'); c.fillStyle = g; c.fillRect(-R * 1.5, -R * 1.5, R * 3, R * 3); // warm bounce light from the board
    if (k !== 'tomato') { g = c.createRadialGradient(-R * .38, -R * .42, 0, -R * .38, -R * .42, R * .38); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-R * 1.5, -R * 1.5, R * 3, R * 3);
      c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(-R * .42, -R * .44, R * .13, R * .065, -.7, 0, TAU); c.fill(); c.beginPath(); c.arc(-R * .2, -R * .56, R * .03, 0, TAU); c.fill(); }
    c.restore();
  }
  function face(c, k, R) { // cut face of a half, centred at 0,0, horizontal cut
    const f = F[k];
    if (k === 'watermelon') { c.fillStyle = '#2a8a2a'; c.beginPath(); c.ellipse(0, 0, R, R * .32, 0, 0, TAU); c.fill(); c.fillStyle = '#eaffd0'; c.beginPath(); c.ellipse(0, 0, R * .9, R * .27, 0, 0, TAU); c.fill(); c.fillStyle = f.flesh; c.beginPath(); c.ellipse(0, 0, R * .82, R * .23, 0, 0, TAU); c.fill(); c.fillStyle = '#1a1a1a'; for (let i = -3; i <= 3; i++) { c.beginPath(); c.ellipse(i * R * .2, (i % 2) * R * .07, 2.5, 1.5, 0, 0, TAU); c.fill(); } wet(c, R * .82, R * .23); return; }
    if (k === 'banana') { c.fillStyle = '#d6b00a'; c.beginPath(); c.ellipse(0, 0, R * .42, R * .26, 0, 0, TAU); c.fill(); c.fillStyle = f.flesh; c.beginPath(); c.ellipse(0, 0, R * .36, R * .21, 0, 0, TAU); c.fill(); c.fillStyle = '#c8a050'; c.beginPath(); c.arc(0, 0, 2.5, 0, TAU); c.fill(); wet(c, R * .36, R * .21); return; }
    const rim = { mango: '#f07a1a', orange: '#ff9a1a', pomegranate: '#a0102e', apple: '#d0142a', golden: '#e0a000', tomato: '#4a3a1a' }[k];
    c.fillStyle = rim; c.beginPath(); c.ellipse(0, 0, R * .96, R * .3, 0, 0, TAU); c.fill();
    c.fillStyle = f.flesh; c.beginPath(); c.ellipse(0, 0, R * .88, R * .25, 0, 0, TAU); c.fill();
    if (k === 'orange') { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.2; for (let i = 0; i < 10; i++) { const a = i * TAU / 10; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * R * .85, Math.sin(a) * R * .23); c.stroke(); } }
    if (k === 'pomegranate') { c.fillStyle = '#ff8a9a'; for (let i = 0; i < 22; i++) { const a = i * 2.4, d = (i % 5 + 1) / 6; c.beginPath(); c.arc(Math.cos(a) * R * .75 * d, Math.sin(a) * R * .2 * d, 2.6, 0, TAU); c.fill(); } }
    if (k === 'mango' || k === 'golden') { c.fillStyle = '#ffe9a0'; c.beginPath(); c.ellipse(0, 0, R * .45, R * .12, 0, 0, TAU); c.fill(); }
    if (k === 'apple') { c.fillStyle = '#5a3a1a'; for (let i = 0; i < 5; i++) { const a = i * TAU / 5; c.beginPath(); c.ellipse(Math.cos(a) * R * .15, Math.sin(a) * R * .05, 2.5, 1.2, a, 0, TAU); c.fill(); } }
    wet(c, R * .88, R * .25);
  }
  function wet(c, rx, ry) { // juicy flesh: a lighter centre, radial fibres and a glossy wet streak
    c.save(); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.clip();
    const g = c.createRadialGradient(0, 0, 1, 0, 0, rx); g.addColorStop(0, 'rgba(255,255,230,.35)'); g.addColorStop(.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); c.fillStyle = g; c.fillRect(-rx, -ry, rx * 2, ry * 2);
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1; for (let i = 0; i < 16; i++) { const a = i * TAU / 16; c.beginPath(); c.moveTo(Math.cos(a) * rx * .2, Math.sin(a) * ry * .2); c.lineTo(Math.cos(a) * rx * .95, Math.sin(a) * ry * .95); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-rx * .35, -ry * .35, rx * .32, ry * .14, -.08, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-rx * .5 + i * rx * .27, ry * (.2 - (i % 2) * .35), 1.2, 0, TAU); c.fill(); }
    c.restore();
  }
  function sprites(k) {
    if (spr[k] && spr[k].dpr === DPR) return spr[k]; const R = F[k].r, S = Math.ceil(R * 2.7), P = S / 2;
    const mk = fn => { const cv = mkCanvas(S * DPR, S * DPR), c = cv.getContext('2d'); c.scale(DPR, DPR); c.translate(P, P); fn(c); return cv; };
    const skin = c => { body(c, k, R); texture(c, k, R); lightPass(c, R, k); };
    const whole = mk(skin);
    const half = top => mk(c => { const t = mkCanvas(S * DPR, S * DPR), g = t.getContext('2d'); g.scale(DPR, DPR); g.translate(P, P); skin(g); c.save(); c.beginPath(); if (top) c.rect(-P, -P, S, P); else c.rect(-P, 0, S, P); c.clip(); c.drawImage(t, -P, -P, S, S); c.restore(); face(c, k, R); });
    return spr[k] = { whole, top: half(true), bot: half(false), S, dpr: DPR };
  }
  let fruits, halvesA, stains, trail, lives, misses, dead, waveT, wave, combo, comboT, ptr, bgc, tut, slicedCount, drops = [], texts = [], lastCut = { x: 0, y: 0 }, bestCombo = 0;
  function start() {
    fruits = []; halvesA = []; stains = []; trail = []; misses = 0; dead = false; waveT = 1; wave = 0; combo = 0; comboT = 0; ptr = null; tut = 0; slicedCount = 0; drops = []; texts = []; bestCombo = 0;
    Object.keys(F).forEach(sprites); makeBg(); info();
  }
  function info() { MG.setInfo(`Phal ${slicedCount}  ·  Miss ${misses}/3  ·  Best ${MG.best('fruit').toLocaleString('en-US')}`); }
  function makeBg() {
    bgc = mkCanvas(W * DPR, H * DPR); const c = bgc.getContext('2d'); c.scale(DPR, DPR);
    const pw = W / 4, sc = FX.texScale();
    for (let i = 0; i < 4; i++) { const base = [[150, 98, 56], [134, 86, 46], [158, 106, 62], [142, 92, 50]][i]; c.drawImage(FX.wood(pw * sc, H * sc, base, 2 + i * 5.3, { scale: sc, vertical: true, contrast: 1.3 }), i * pw, 0, pw, H);
      const g = c.createLinearGradient(i * pw, 0, (i + 1) * pw, 0); g.addColorStop(0, 'rgba(255,230,190,.1)'); g.addColorStop(.12, 'rgba(255,255,255,0)'); g.addColorStop(.85, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)'); c.fillStyle = g; c.fillRect(i * pw, 0, pw, H);
      c.fillStyle = 'rgba(25,10,2,.6)'; c.fillRect((i + 1) * pw - 1.5, 0, 2.5, H); }
    const R = FX.rng(12); for (let i = 0; i < 5; i++) { const x = R() * W, y = R() * H; const kg = c.createRadialGradient(x, y, 1, x, y, 14); kg.addColorStop(0, 'rgba(40,18,4,.7)'); kg.addColorStop(.5, 'rgba(70,35,10,.35)'); kg.addColorStop(1, 'rgba(70,35,10,0)'); c.fillStyle = kg; c.beginPath(); c.ellipse(x, y, 9, 16, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(40,18,4,.25)'; c.lineWidth = 1; for (let k = 1; k < 4; k++) { c.beginPath(); c.ellipse(x, y, 9 + k * 5, 16 + k * 9, 0, 0, TAU); c.stroke(); } }
    for (let i = 0; i < 40; i++) { const x = R() * W, y = R() * H, l = 20 + R() * 60, a = R() * TAU; c.strokeStyle = 'rgba(255,240,210,.06)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } // old knife scratches on the board
    const v = c.createRadialGradient(W / 2, H / 2, H * .2, W / 2, H / 2, H * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  }
  function toss(k, delay = 0) {
    const R = F[k].r, x = rnd(W * .15, W * .85), h = rnd(H * .45, H * .78), vy = -Math.sqrt(2 * G * h), tt = -vy / G * 2, tx = clamp(x + rnd(-W * .35, W * .35), R, W - R);
    fruits.push({ k, x, y: H + R + 10, vx: (tx - x) / tt, vy, rot: rnd(0, TAU), vr: rnd(-3, 3), delay, up: true });
  }
  function nextWave() {
    wave++; const n = Math.min(6, 1 + Math.floor(wave / 3) + (Math.random() < .3 ? 1 : 0)); const badP = wave < 3 ? 0 : Math.min(.28, .1 + wave * .01);
    for (let i = 0; i < n; i++) { const r = Math.random(); toss(r < badP ? 'tomato' : (r > .97 ? 'golden' : pick(KINDS)), i * rnd(.08, .35)); }
    if (wave > 4 && Math.random() < .15) toss('tomato', .5);
    SFX.whoosh(); waveT = Math.max(1.2, 2.6 - wave * .05) + n * .15;
  }
  function slice(f, ang) {
    const d = F[f.k]; f.dead = true;
    const nx = -Math.sin(ang), ny = Math.cos(ang), sp = 90;
    const s = sprites(f.k);
    halvesA.push({ img: s.top, x: f.x, y: f.y, vx: f.vx * .5 - nx * sp, vy: Math.min(f.vy, 0) * .3 - ny * sp - 60, rot: ang, vr: rnd(-4, -1), S: s.S, t: 0 });
    halvesA.push({ img: s.bot, x: f.x, y: f.y, vx: f.vx * .5 + nx * sp, vy: Math.min(f.vy, 0) * .3 + ny * sp - 40, rot: ang, vr: rnd(1, 4), S: s.S, t: 0 });
    const nd = FX.hd() ? 26 : 12; for (let i = 0; i < nd; i++) { const a = ang + (Math.random() < .5 ? Math.PI / 2 : -Math.PI / 2) + rnd(-1.1, 1.1), v = rnd(80, 420); drops.push({ x: f.x, y: f.y, vx: Math.cos(a) * v + f.vx * .3, vy: Math.sin(a) * v - 120, r: rnd(1.8, 5.5), col: d.juice, t: 0, life: rnd(.5, 1.1) }); }
    MG.parts.burst(f.x, f.y, 6, [d.flesh, '#fff'], 120, { life: .35, r: 2 });
    stains.push(mkStain(f.x, f.y, d.r * rnd(1, 1.45), d.juice)); if (stains.length > 14) stains.shift();
    lastCut = { x: f.x, y: f.y };
    if (d.bad) { misses++; MG.shake(14); texts.push({ s: 'KHARAB!', x: f.x, y: f.y - 30, t: 0, bad: 1 }); MG.vibrate(150); MG.pop('Kharab tamatar! -1 jaan', '#c8d14a', 24); AU.noise(.4, .5, 400, .7, 'lowpass'); AU.tone(120, .4, 'sawtooth', .2, 50); info(); if (misses >= 3) gameOver(); return; }
    slicedCount++; MG.add(d.pts); AU.noise(.09, .35, 2600, 1.5, 'bandpass', 0, 900); AU.tone(220 + Math.random() * 60, .08, 'sine', .25, 90); AU.noise(.15, .2, 800, .8, 'lowpass', .03);
    if (f.k === 'golden') { texts.push({ s: 'SONE KA AAM! +50', x: clamp(f.x, 120, W - 120), y: f.y - 30, t: 0 }); SFX.coin(); MG.parts.burst(f.x, f.y, 16, ['#fff3a0', '#ffd23a', '#fff'], 220, { shape: 3, life: .8 }); }
    MG.shake(1.5);
    combo++; comboT = .28; info();
  }
  function gameOver() { if (dead) return; dead = true; MG.over({ title: 'Khel Khatam', sub: 'Phal Kaato', stars: slicedCount >= 80 ? 3 : slicedCount >= 40 ? 2 : slicedCount >= 12 ? 1 : 0, lines: [['Kaate gaye phal', slicedCount], ['Wave', wave], ['Sab se bara combo', bestCombo >= 3 ? bestCombo + ' phal' : '-'], ['Sitare', '12 / 40 / 80 phal']], delay: 1100 }); }
  function mkStain(x, y, r, col) { // a wet juice splat: irregular blob, darker rim, a glossy highlight and a few drips
    const S = Math.ceil(r * 4), cv = mkCanvas(S * DPR, S * DPR), c = cv.getContext('2d'); c.scale(DPR, DPR); c.translate(S / 2, S / 2); const T = FX.rng((Math.random() * 1e9) | 0);
    const p1 = T() * TAU, p2 = T() * TAU, p3 = T() * TAU;
    const blob = k => { const pts = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, rr2 = r * k * (.92 + .2 * Math.sin(3 * a + p1) + .12 * Math.sin(5 * a + p2) + .07 * Math.sin(9 * a + p3)); pts.push([Math.cos(a) * rr2, Math.sin(a) * rr2 * .85]); }
      c.beginPath(); for (let i = 0; i < 28; i++) { const p = pts[i], q = pts[(i + 1) % 28], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (!i) c.moveTo(mx, my); else c.quadraticCurveTo(p[0], p[1], mx, my); } const p = pts[0], q = pts[1]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); c.closePath(); };
    c.fillStyle = col; c.globalAlpha = .6; blob(1); c.fill(); c.globalAlpha = .35; c.strokeStyle = shade(col, -.5); c.lineWidth = 2; c.stroke();
    c.globalAlpha = .7; for (let i = 0; i < 9; i++) { const a = T() * TAU, d = r * (1.1 + T() * .8); c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d * .85, 1.5 + T() * 3.5, 0, TAU); c.fill(); }
    c.globalAlpha = .35; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-r * .3, -r * .3, r * .3, r * .12, -.5, 0, TAU); c.fill();
    const drips = []; for (let i = 0; i < rint(0, 2); i++) drips.push({ x: (T() - .5) * r * 1.2, l: 20 + T() * 50, w: 2 + T() * 2.5 });
    return { cv, S, x, y, t: 0, col, drips, r };
  }
  if (/test=1/.test(location.search)) window.__fruits = () => fruits.filter(f => !(f.delay > 0)).map(f => ({ x: f.x, y: f.y, vy: f.vy, k: f.k }));
  function update(dt) {
    tut += dt;
    if (!dead) { waveT -= dt; if (waveT <= 0 && fruits.filter(f => !f.dead).length < 3) nextWave(); }
    for (const f of fruits) { if (f.delay > 0) { f.delay -= dt; continue; } f.vy += G * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
      if (f.vy > 0 && f.y > H + F[f.k].r + 20 && !f.dead) { f.dead = true; f.gone = true; if (!F[f.k].bad && !dead) { misses++; MG.pop('Chhoot gaya!', '#ff8a7a', 20); SFX.bad(); info(); if (misses >= 3) gameOver(); } } }
    fruits = fruits.filter(f => !f.dead);
    for (const h of halvesA) { h.vy += G * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt; h.t += dt; }
    halvesA = halvesA.filter(h => h.y < H + 120);
    for (const s of stains) s.t += dt; stains = stains.filter(s => s.t < 4);
    for (const d of drops) { d.t += dt; d.vy += G * dt; d.vx *= 1 - dt * .6; d.x += d.vx * dt; d.y += d.vy * dt; } drops = drops.filter(d => d.t < d.life && d.y < H + 20);
    for (const x of texts) x.t += dt / 1.1; texts = texts.filter(x => x.t < 1);
    const now = performance.now(); trail = trail.filter(p => now - p.t < 140);
    if (comboT > 0) { comboT -= dt; if (comboT <= 0) { if (combo >= 3) { MG.add(combo * 10); bestCombo = Math.max(bestCombo, combo); texts.push({ s: combo + ' PHAL COMBO!', sub: '+' + combo * 10, x: clamp(lastCut.x, 130, W - 130), y: clamp(lastCut.y - 40, MG.top + 80, H - 120), t: 0, combo }); SFX.combo(combo); MG.shake(3 + combo); } combo = 0; } }
  }
  function draw(c, t) {
    c.drawImage(bgc, 0, 0, W, H);
    for (const s of stains) { const a = Math.max(0, 1 - Math.max(0, s.t - 2.5) / 1.5); c.globalAlpha = a; c.drawImage(s.cv, s.x - s.S / 2, s.y - s.S / 2, s.S, s.S);
      c.fillStyle = s.col; c.globalAlpha = a * .55; for (const d of s.drips) { const l = d.l * Math.min(1, s.t / 1.6); c.fillRect(s.x + d.x - d.w / 2, s.y, d.w, l); c.beginPath(); c.arc(s.x + d.x, s.y + l, d.w * .8, 0, TAU); c.fill(); } }
    c.globalAlpha = 1;
    for (const h of halvesA) { c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.ellipse(h.x + 10, h.y + 14, h.S * .3, h.S * .16, 0, 0, TAU); c.fill(); c.save(); c.translate(h.x, h.y); c.rotate(h.rot); c.drawImage(h.img, -h.S / 2, -h.S / 2, h.S, h.S); c.restore(); }
    for (const d of drops) { const sp = Math.hypot(d.vx, d.vy), a = Math.atan2(d.vy, d.vx), k = 1 - d.t / d.life; c.save(); c.translate(d.x, d.y); c.rotate(a); c.globalAlpha = Math.min(1, k * 2); c.fillStyle = d.col; c.beginPath(); c.ellipse(0, 0, d.r * (1 + Math.min(2.2, sp / 220)), d.r * .8, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(d.r * .3, -d.r * .3, d.r * .3, 0, TAU); c.fill(); c.restore(); }
    c.globalAlpha = 1;
    for (const f of fruits) { if (f.delay > 0) continue; const s = sprites(f.k); c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(f.x + 8, f.y + 12, F[f.k].r * .9, F[f.k].r * .5, 0, 0, TAU); c.fill(); c.save(); c.translate(f.x, f.y); c.rotate(f.rot); c.drawImage(s.whole, -s.S / 2, -s.S / 2, s.S, s.S); c.restore();
      if (f.k === 'tomato') { c.strokeStyle = 'rgba(160,200,60,.7)'; c.lineWidth = 2.5; for (let i = -1; i <= 1; i++) { c.beginPath(); for (let y = 0; y < 22; y += 3) c.lineTo(f.x + i * 12 + Math.sin(y * .5 + t * 8 + i) * 3, f.y - 42 - y); c.stroke(); } } }
    // swipe trail: a tapered blade of light (no knife), warmer with a combo
    if (trail.length > 1) { const now = performance.now(), n = trail.length, glow = combo >= 3 ? '255,200,60' : combo >= 2 ? '120,230,255' : '255,240,200';
      const ribbon = wk => { c.beginPath(); const L = [], Rt = []; for (let i = 0; i < n; i++) { const p = trail[i], q = trail[Math.min(n - 1, i + 1)], o = trail[Math.max(0, i - 1)]; let dx = q.x - o.x, dy = q.y - o.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; const age = clamp((now - p.t) / 140, 0, 1), w = ((1 - age) * (i / (n - 1)) * 7 + .4) * wk; L.push([p.x - dy * w, p.y + dx * w]); Rt.push([p.x + dy * w, p.y - dx * w]); }
        L.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); for (let i = Rt.length - 1; i >= 0; i--) c.lineTo(Rt[i][0], Rt[i][1]); c.closePath(); };
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(${glow},.35)`; ribbon(2.6); c.fill(); c.fillStyle = `rgba(${glow},.6)`; ribbon(1.5); c.fill(); c.restore(); c.fillStyle = '#fff'; ribbon(.8); c.fill();
      const hd = trail[n - 1]; if (now - hd.t < 60) { c.save(); c.globalCompositeOperation = 'lighter'; c.drawImage(spark, hd.x - 16, hd.y - 16, 32, 32); c.restore(); } }
    for (const x of texts) { FX.popText(c, x.s, x.x, x.y, x.combo ? 26 + Math.min(10, x.combo * 2) : 22, x.t, x.bad ? ['#f0f5c0', '#c8d14a', '#6a7a10'] : x.combo ? ['#ffffff', '#7dff8a', '#14a04a'] : undefined, x.bad ? '#202a00' : x.combo ? '#05300f' : undefined); if (x.sub) FX.popText(c, x.sub, x.x, x.y + 34, 22, x.t); }
    // lives (X marks)
    for (let i = 0; i < 3; i++) { const x = W - 26 - i * 30, y = MG.top + 20, on = i < misses; c.strokeStyle = on ? '#ff3b5c' : 'rgba(255,255,255,.35)'; c.lineWidth = on ? 6 : 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 9, y - 9); c.lineTo(x + 9, y + 9); c.moveTo(x + 9, y - 9); c.lineTo(x - 9, y + 9); c.stroke(); }
    // fruit counter
    const s = sprites('watermelon'); c.drawImage(s.top, 4, MG.top - 4, 50, 50); txt(c, String(slicedCount), 60, MG.top + 22, 22, '#ffe14d', 'left', 900);
    if (tut < 5) { c.globalAlpha = Math.min(1, 5 - tut); txt(c, 'Ungli ghuma ke phal kaato!', W / 2, H * .35, 20, '#fff', 'center', 900); txt(c, 'Kharab tamatar se bacho', W / 2, H * .35 + 28, 15, '#c8d14a', 'center', 800); c.globalAlpha = 1; }
  }
  function segHit(x1, y1, x2, y2, cx, cy, r) { const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1; let t = ((cx - x1) * dx + (cy - y1) * dy) / l2; t = clamp(t, 0, 1); const px = x1 + dx * t - cx, py = y1 + dy * t - cy; return px * px + py * py < r * r; }
  MG.register({
    id: 'fruit', name: 'Phal Kaato', sub: 'Swipe karo, phal kaato', grad: ['#ff9a1a', '#e0284f'],
    music: { bpm: 118, key: 'G', scale: KAFI, prog: [0, 3, 4, 0], arp: [0, 2, 4, 2, 7, 4, 2, 4], mel: [4, 2, 0, null, 2, 4, 5, 4, 2, null], wave: 'triangle', perc: true },
    howto: ['Phal upar uchhalte hain. Ungli screen par tezi se ghuma kar unhe kaato.', 'Aam, tarbooz, santra, kela, anaar aur seb: har phal +10. Sone ka aam +50!', 'Ek swipe mein 3 ya zyada phal = COMBO bonus.', 'Kharab tamatar (bhoora, badboo wala) mat kaato! Woh ya chhoota hua phal ek jaan leta hai. 3 jaan.'],
    start, update, draw, resize() { makeBg(); },
    down(x, y, id) { ptr = { id, x, y }; trail = [{ x, y, t: performance.now() }]; },
    move(x, y, id) {
      if (!ptr || ptr.id !== id) return; const px = ptr.x, py = ptr.y; ptr.x = x; ptr.y = y; trail.push({ x, y, t: performance.now() }); if (trail.length > 30) trail.shift();
      const d = Math.hypot(x - px, y - py); if (d < 3 || dead) return; const ang = Math.atan2(y - py, x - px);
      for (const f of fruits) if (!f.dead && f.delay <= 0 && segHit(px, py, x, y, f.x, f.y, F[f.k].r + 6)) slice(f, ang);
      if (d > 30 && Math.random() < .3) AU.noise(.06, .05, 3000, 2);
    },
    up(x, y, id) { if (ptr && ptr.id === id) ptr = null; },
    preview(c, w, h, t) {
      const ph = (t * .6) % 1, s1 = sprites('watermelon'), s2 = sprites('mango'), s3 = sprites('orange');
      const y = h * .9 - Math.sin(ph * Math.PI) * h * .7;
      if (ph < .5) { c.save(); c.translate(w * .5, y); c.rotate(t * 2); c.drawImage(s1.whole, -s1.S * .4, -s1.S * .4, s1.S * .8, s1.S * .8); c.restore(); }
      else { const k = (ph - .5) * 2, sp = k * 26; c.drawImage(s1.top, w * .5 - sp - s1.S * .4, y - 8 - s1.S * .4, s1.S * .8, s1.S * .8); c.drawImage(s1.bot, w * .5 + sp - s1.S * .4, y + 8 - s1.S * .4, s1.S * .8, s1.S * .8);
        c.fillStyle = '#ff3b5c'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(w * .5 + Math.cos(i) * k * 40, y + Math.sin(i * 2) * k * 30, 3, 0, TAU); c.fill(); }
        c.strokeStyle = `rgba(255,255,255,${1 - k})`; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * .15, y + 30); c.lineTo(w * .85, y - 30); c.stroke(); }
      c.drawImage(s2.whole, w * .1, h * .25 + Math.sin(t * 2) * 8, s2.S * .6, s2.S * .6); c.drawImage(s3.whole, w * .72, h * .15 + Math.cos(t * 2) * 8, s3.S * .6, s3.S * .6);
    }
  });
})();
