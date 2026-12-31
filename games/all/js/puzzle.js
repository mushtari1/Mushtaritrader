'use strict';
/* 2. Jodo Puzzle: sliding-tile picture puzzle (3x3, 4x4, 5x5). Since 1.7: six photo-like pictures painted in code
   (Karachi Shaam, Pahaar, Masjid Maghrib, Bandargah, Truck Art, Jawahar), bevelled tiles with soft shadows on a
   wooden tray, a move counter with a 3-star par, and a shine sweep when the picture is complete. */
(() => {
  const PICS = ['Karachi Shaam', 'Pahaar aur Jheel', 'Masjid Maghrib', 'Bandargah', 'Truck Art', 'Jawahar'];
  const PAR = { 3: [40, 80], 4: [130, 260], 5: [300, 600] }; // moves for 3 stars / 2 stars
  const PS = 720; const pics = [];
  function seeded(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const { fbm, vn } = FX;
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const rgb = (a, al = 1) => `rgba(${a[0] | 0},${a[1] | 0},${a[2] | 0},${al})`;
  function skyGrad(c, S, y1, stops) { const g = c.createLinearGradient(0, 0, 0, y1); stops.forEach(([k, col]) => g.addColorStop(k, col)); c.fillStyle = g; c.fillRect(0, 0, S, y1); }
  function bloom(c, x, y, r, col, a = 1) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  function softClouds(c, S, R, n, y0, y1, col, blur, wmin, wmax) { // soft, layered cloud banks (blurred ellipses)
    c.save(); c.filter = `blur(${blur}px)`;
    for (let i = 0; i < n; i++) { const y = y0 + R() * (y1 - y0), x = R() * S, w = S * (wmin + R() * (wmax - wmin)); c.fillStyle = col(R, y); c.beginPath(); c.ellipse(x, y, w / 2, w * (.05 + R() * .06), 0, 0, TAU); c.fill(); }
    c.restore();
  }
  // mirror the part of the picture above y0 into the water below it, blurred, darkened and rippled
  function reflect(c, S, y0, tint, a = .55, blur = 2.5) {
    const tmp = mkCanvas(S, S), t = tmp.getContext('2d'); t.drawImage(c.canvas, 0, 0);
    c.save(); c.beginPath(); c.rect(0, y0, S, S - y0); c.clip(); c.globalAlpha = a; c.filter = `blur(${blur}px)`;
    for (let y = y0; y < S; y += 3) { const src = 2 * y0 - y; if (src < 0) break; const off = Math.sin(y * .35) * (1.5 + (y - y0) * .02); c.drawImage(tmp, 0, src, S, 3, off, y, S, 3); }
    c.restore(); c.fillStyle = tint; c.fillRect(0, y0, S, S - y0);
  }
  function ripples(c, S, y0, R, n, col) { for (let i = 0; i < n; i++) { const y = y0 + Math.pow(R(), 1.6) * (S - y0), w = 10 + R() * 60 * (1 + (y - y0) / (S - y0)); c.fillStyle = col(R, y); c.fillRect(R() * S - w / 2, y, w, 1 + (y - y0) / (S - y0) * 2); } }
  // a mountain range with per-pixel rock shading and snow, faded into the haze colour
  // ridged 2D noise surface lit from one side: creases read as ridges and gullies
  const ridged = (x, y) => { let n = 0, a = .5, f = 1; for (let k = 0; k < 4; k++) { const v = 1 - Math.abs(vn(x * f + k * 5.3, y * f - k * 2.1) * 2 - 1); n += a * v * v; a *= .5; f *= 2.05; } return n; };
  function range(c, S, o) {
    const ys = new Float32Array(S); let top = S;
    for (let x = 0; x < S; x++) { const X = x / S * o.freq + o.seed; let n = 0, a = 1, f = 1, t = 0; for (let k = 0; k < 5; k++) { const v = vn(X * f, o.seed * 3 + k * 7); n += a * (1 - Math.abs(v * 2 - 1)); t += a; a *= .48; f *= 2.1; } ys[x] = o.base - o.amp * Math.pow(n / t, 1.6) * (o.env ? o.env(x / S) : 1); top = Math.min(top, ys[x]); }
    top = Math.max(0, Math.floor(top)); const y1 = Math.ceil(o.bottom), im = c.getImageData(0, top, S, y1 - top), d = im.data;
    let prev = new Float32Array(S), row = new Float32Array(S); const fx = o.fx || .0065, fy = o.fy || .011;
    for (let x = 0; x < S; x++) prev[x] = ridged(x * fx + o.seed, (top - 1) * fy);
    for (let y = top; y < y1; y++) {
      for (let x = 0; x < S; x++) row[x] = ridged(x * fx + o.seed, y * fy);
      for (let x = 0; x < S; x++) {
        const h = ys[x]; if (y < h) continue; const dep = y - h, span = o.bottom - h + 1;
        const gx = (row[Math.min(S - 1, x + 1)] - row[Math.max(0, x - 1)]) * 75, gy = (row[x] - prev[x]) * 60;
        const lit = clamp(.58 + gx * o.light * .5 - gy * .35 + (row[x] - .35) * .6 - dep / span * .35, .04, 1.2);
        let col = mix(o.dark, o.rock, lit);
        const peak = clamp((o.base - h) / o.amp, 0, 1), snowD = o.snow ? o.snow * peak * peak * (.3 + row[x] * 1.6) : 0;
        if (dep < snowD && gy < .25) { const sk = clamp(.7 + gx * o.light * .45 - gy * .3, .2, 1.08), e = clamp((snowD - dep) / 5, 0, 1); col = mix(col, mix([118, 138, 178], [252, 253, 255], sk), e); }
        col = mix(col, o.haze, clamp(o.hz + dep / span * (o.hzDown || 0), 0, 1));
        const i = ((y - top) * S + x) * 4, a = clamp(y - h, 0, 1); d[i] = d[i] * (1 - a) + col[0] * a; d[i + 1] = d[i + 1] * (1 - a) + col[1] * a; d[i + 2] = d[i + 2] * (1 - a) + col[2] * a;
      }
      const tmp = prev; prev = row; row = tmp;
    }
    c.putImageData(im, 0, top); return ys;
  }
  function pine(c, x, y, h, col) { c.fillStyle = col; c.fillRect(x - h * .03, y - h * .2, h * .06, h * .22); c.beginPath(); for (let k = 0; k < 5; k++) { const yy = y - h * .15 - k * h * .17, w = h * (.32 - k * .055); c.moveTo(x - w, yy); c.lineTo(x, yy - h * .3); c.lineTo(x + w, yy); } c.fill(); }
  function photo(c, S, seed, vig = .42, g = 9) { FX.vignette(c, S, S, vig, .4); FX.grain(c, g, seed); }

  /* ---- 1. Karachi Shaam: sunset over the sea, a layered city skyline, glitter path and reflections ---- */
  function picKarachi(c, S) {
    const R = seeded(7), hz = S * .6;
    skyGrad(c, S, hz, [[0, '#1b1446'], [.32, '#5a2a78'], [.62, '#d4566a'], [.86, '#ff9a5a'], [1, '#ffd08a']]);
    const sx = S * .66, sy = hz - S * .05;
    bloom(c, sx, sy, S * .55, 'rgba(255,170,90,A)', .45); bloom(c, sx, sy, S * .16, 'rgba(255,236,170,A)', .9);
    c.fillStyle = '#fff4c8'; c.beginPath(); c.arc(sx, sy, S * .055, 0, TAU); c.fill();
    softClouds(c, S, R, 16, S * .08, S * .45, (R, y) => `rgba(${255},${120 + y / S * 160 | 0},${120 + R() * 40 | 0},${.18 + R() * .22})`, 6, .2, .55);
    softClouds(c, S, R, 9, S * .3, S * .5, () => 'rgba(90,30,90,.35)', 3, .15, .4);
    // three skyline layers, farther = hazier
    const layers = [[[150, 80, 130], .16, .025, 6, .5], [[92, 44, 96], .26, .035, 4, .75], [[36, 16, 52], .36, .045, 2, 1]];
    for (const [col, hmax, wmin, base, li] of layers) {
      let x = -10; c.fillStyle = rgb(col);
      while (x < S) {
        const w = S * (wmin + R() * .045), h = S * (.04 + R() * hmax), y = hz + base - h; c.fillStyle = rgb(col); c.fillRect(x, y, w, h + 4);
        if (R() < .25) c.fillRect(x + w * .45, y - S * .05, Math.max(2, w * .08), S * .05);
        if (R() < .2) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w / 2, y - S * .035); c.lineTo(x + w, y); c.fill(); }
        // edge light from the sun side
        c.fillStyle = `rgba(255,170,110,${.12 * li})`; c.fillRect(x + w - 2, y, 2, h);
        if (li === 1 || li === .75) { for (let wy = y + 6; wy < hz - 4; wy += 7) for (let wx = x + 3; wx < x + w - 3; wx += 6) if (R() < (li === 1 ? .3 : .16)) { c.fillStyle = `rgba(255,${200 + R() * 40 | 0},${110 + R() * 60 | 0},${.5 + R() * .45})`; c.fillRect(wx, wy, 2.5, 3); } }
        x += w + S * .003;
      }
    }
    // a tall tower with a curved crown, and a twin-spire block (generic, made up)
    c.fillStyle = '#24102f'; c.beginPath(); c.moveTo(S * .17, hz); c.lineTo(S * .17, hz - S * .42); c.quadraticCurveTo(S * .205, hz - S * .5, S * .24, hz - S * .42); c.lineTo(S * .24, hz); c.fill(); c.fillRect(S * .203, hz - S * .54, S * .005, S * .08);
    c.fillStyle = 'rgba(255,160,110,.25)'; c.fillRect(S * .236, hz - S * .42, 3, S * .42);
    c.fillStyle = '#24102f'; c.fillRect(S * .84, hz - S * .34, S * .07, S * .34); c.fillRect(S * .852, hz - S * .42, S * .007, S * .08); c.fillRect(S * .89, hz - S * .42, S * .007, S * .08);
    for (const [x, y] of [[S * .2055, hz - S * .545], [S * .855, hz - S * .425], [S * .893, hz - S * .425]]) bloom(c, x, y, 8, 'rgba(255,60,60,A)', .9);
    // sea
    const g = c.createLinearGradient(0, hz, 0, S); g.addColorStop(0, '#e9806a'); g.addColorStop(.25, '#8a3a6e'); g.addColorStop(1, '#1a0c30'); c.fillStyle = g; c.fillRect(0, hz, S, S - hz);
    reflect(c, S, hz + 2, 'rgba(40,10,50,.18)', .5, 2);
    for (let i = 0; i < 70; i++) { const k = i / 70, y = hz + 4 + k * k * (S - hz), w = S * (.02 + .22 * (1 - k)) * (.4 + R() * .8); c.fillStyle = `rgba(255,${220 + R() * 30 | 0},${150 + R() * 50 | 0},${.7 - k * .55})`; c.fillRect(sx - w / 2 + (R() - .5) * 60 * (1 - k * .5), y, w, 1.5 + k * 2.5); }
    ripples(c, S, hz + 6, R, 260, (R, y) => `rgba(255,190,170,${.05 + R() * .08})`);
    // promenade with lamps
    c.fillStyle = '#140818'; c.fillRect(0, S * .9, S, S * .1); c.fillStyle = 'rgba(255,190,120,.18)'; c.fillRect(0, S * .9, S, 2);
    for (let x = S * .05; x < S; x += S * .16) { c.fillStyle = '#140818'; c.fillRect(x, S * .8, 3, S * .1); c.fillRect(x - 6, S * .8, 15, 3); bloom(c, x + 1.5, S * .805, 22, 'rgba(255,210,140,A)', .8); c.fillStyle = '#fff1c8'; c.beginPath(); c.arc(x + 1.5, S * .805, 3, 0, TAU); c.fill(); }
    // boats with sails, and gulls
    for (const [bx, by, k] of [[S * .22, S * .73, .9], [S * .48, S * .66, .55], [S * .8, S * .77, 1.1]]) {
      c.fillStyle = '#1a0a24'; c.beginPath(); c.moveTo(bx - 40 * k, by); c.lineTo(bx + 40 * k, by); c.lineTo(bx + 28 * k, by + 11 * k); c.lineTo(bx - 30 * k, by + 11 * k); c.fill();
      c.fillRect(bx - 1.5 * k, by - 55 * k, 3 * k, 55 * k); c.fillStyle = '#3a1a46'; c.beginPath(); c.moveTo(bx + 2 * k, by - 52 * k); c.lineTo(bx + 34 * k, by - 6 * k); c.lineTo(bx + 2 * k, by - 6 * k); c.fill();
      c.fillStyle = 'rgba(255,170,120,.35)'; c.beginPath(); c.moveTo(bx + 2 * k, by - 52 * k); c.lineTo(bx + 12 * k, by - 36 * k); c.lineTo(bx + 2 * k, by - 30 * k); c.fill();
      c.fillStyle = 'rgba(20,5,30,.35)'; c.fillRect(bx - 34 * k, by + 12 * k, 64 * k, 3 * k);
    }
    c.strokeStyle = '#2a0f3a'; c.lineWidth = 2.5; c.lineCap = 'round'; for (const [x, y, k] of [[S * .4, S * .2, 1], [S * .46, S * .24, .8], [S * .3, S * .27, .6], [S * .55, S * .17, .5]]) { c.beginPath(); c.moveTo(x - 14 * k, y - 6 * k); c.quadraticCurveTo(x - 6 * k, y - 10 * k, x, y); c.quadraticCurveTo(x + 6 * k, y - 10 * k, x + 14 * k, y - 6 * k); c.stroke(); }
    photo(c, S, 7);
  }
  /* ---- 2. Pahaar aur Jheel: snowy peaks over a still lake, pine forest and morning mist ---- */
  function picMountains(c, S) {
    const R = seeded(19), lake = S * .66;
    skyGrad(c, S, lake, [[0, '#2f6fb8'], [.5, '#7db2e0'], [.85, '#cfe3ef'], [1, '#eef3f0']]);
    bloom(c, S * .22, S * .14, S * .4, 'rgba(255,250,225,A)', .55); c.fillStyle = '#fffbe8'; c.beginPath(); c.arc(S * .22, S * .14, S * .035, 0, TAU); c.fill();
    softClouds(c, S, R, 12, S * .08, S * .3, () => `rgba(255,255,255,${.25 + R() * .3})`, 7, .2, .5);
    range(c, S, { seed: 4.2, freq: 2.2, base: S * .55, amp: S * .42, bottom: S * .62, rock: [176, 176, 188], dark: [46, 54, 80], haze: [176, 204, 230], hz: .14, hzDown: .3, snow: S * .2, light: -1.8, env: x => .5 + .5 * Math.sin(x * 2.6 + .5) });
    range(c, S, { seed: 9.7, freq: 3, base: S * .62, amp: S * .2, bottom: S * .66, rock: [92, 110, 88], dark: [30, 44, 40], haze: [150, 180, 190], hz: .22, snow: 0, light: -1.6 });
    softClouds(c, S, R, 8, S * .54, S * .62, () => 'rgba(240,246,250,.22)', 8, .3, .7); // mist
    // forest rows along the shore
    for (let row = 0; row < 3; row++) { const y = lake - 2 + row * 3, col = ['#2d4a3a', '#22392c', '#162a20'][row]; for (let x = -10; x < S + 10; x += 6 + R() * 8) pine(c, x, y, 22 + R() * 26 + row * 8, col); }
    const g = c.createLinearGradient(0, lake, 0, S); g.addColorStop(0, '#9ec5dc'); g.addColorStop(1, '#2a4e66'); c.fillStyle = g; c.fillRect(0, lake, S, S - lake);
    reflect(c, S, lake, 'rgba(30,70,100,.18)', .7, 1.5);
    ripples(c, S, lake + 4, R, 220, () => `rgba(255,255,255,${.05 + R() * .1})`);
    // pebbles and grass at the front
    for (let i = 0; i < 40; i++) { const x = R() * S, y = S * .93 + R() * S * .07, r = 4 + R() * 12; c.fillStyle = `rgb(${90 + R() * 50 | 0},${92 + R() * 40 | 0},${88 + R() * 30 | 0})`; c.beginPath(); c.ellipse(x, y, r, r * .6, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.ellipse(x - r * .3, y - r * .25, r * .4, r * .2, 0, 0, TAU); c.fill(); }
    c.strokeStyle = '#3b5a2a'; c.lineWidth = 2; for (let i = 0; i < 70; i++) { const x = R() * S, y = S; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (R() - .5) * 20, y - 20, x + (R() - .5) * 26, y - 30 - R() * 26); c.stroke(); }
    photo(c, S, 19, .35, 7);
  }
  /* ---- 3. Masjid Maghrib: a mosque silhouette against the sunset, mirrored in a pool (no people) ---- */
  function picMasjid(c, S) {
    const R = seeded(3), base = S * .7;
    skyGrad(c, S, base, [[0, '#2a1a5a'], [.35, '#8a3a7a'], [.65, '#f0706a'], [.88, '#ffb060'], [1, '#ffe0a0']]);
    bloom(c, S * .5, base - S * .12, S * .6, 'rgba(255,170,90,A)', .55); bloom(c, S * .5, base - S * .14, S * .14, 'rgba(255,240,190,A)', .95);
    softClouds(c, S, R, 14, S * .06, S * .38, (R, y) => `rgba(255,${110 + y / S * 200 | 0},${130 + R() * 30 | 0},${.2 + R() * .25})`, 6, .25, .6);
    for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(255,255,255,${.3 + R() * .5})`; c.beginPath(); c.arc(R() * S, R() * S * .18, R() * 1.2 + .3, 0, TAU); c.fill(); }
    c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(S * .82, S * .12, S * .035, 0, TAU); c.fill(); c.fillStyle = '#3a2066'; c.beginPath(); c.arc(S * .835, S * .11, S * .03, 0, TAU); c.fill();
    const sil = '#1a0a26';
    const body = cc => {
      cc.fillStyle = sil; cc.fillRect(S * .2, base - S * .18, S * .6, S * .18);
      cc.beginPath(); cc.moveTo(S * .34, base - S * .18); cc.bezierCurveTo(S * .3, base - S * .34, S * .44, base - S * .4, S * .5, base - S * .46); cc.bezierCurveTo(S * .56, base - S * .4, S * .7, base - S * .34, S * .66, base - S * .18); cc.fill();
      cc.fillRect(S * .497, base - S * .52, S * .006, S * .07); cc.beginPath(); cc.arc(S * .5, base - S * .53, S * .01, 0, TAU); cc.fill();
      for (const x of [S * .27, S * .73]) { cc.beginPath(); cc.moveTo(x - S * .06, base - S * .18); cc.quadraticCurveTo(x, base - S * .32, x + S * .06, base - S * .18); cc.fill(); cc.fillRect(x - 2, base - S * .32, 4, S * .04); }
      for (const x of [S * .12, S * .88]) { cc.fillRect(x - S * .02, base - S * .5, S * .04, S * .5); cc.fillRect(x - S * .032, base - S * .38, S * .064, S * .02); cc.fillRect(x - S * .032, base - S * .24, S * .064, S * .02); cc.beginPath(); cc.moveTo(x - S * .022, base - S * .5); cc.lineTo(x, base - S * .6); cc.lineTo(x + S * .022, base - S * .5); cc.fill(); }
      for (let i = 0; i < 7; i++) { const x = S * (.255 + i * .0815); const ag = cc.createLinearGradient(0, base - S * .12, 0, base); ag.addColorStop(0, '#ffd890'); ag.addColorStop(1, '#ff9a4a'); cc.fillStyle = ag; cc.beginPath(); cc.moveTo(x, base); cc.lineTo(x, base - S * .08); cc.quadraticCurveTo(x + S * .025, base - S * .14, x + S * .05, base - S * .08); cc.lineTo(x + S * .05, base); cc.fill(); }
      cc.fillStyle = sil; for (const x of [S * .03, S * .97]) { cc.fillRect(x - 3, base - S * .2, 6, S * .2); for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * .45; cc.beginPath(); cc.ellipse(x + Math.cos(a) * 26, base - S * .2 + Math.sin(a) * 18 + 8, 30, 6, a, 0, TAU); cc.fill(); } }
    };
    // rim light on the dome edge from the sun behind
    c.save(); c.filter = 'blur(6px)'; c.globalAlpha = .7; c.fillStyle = '#ffcf8a'; c.beginPath(); c.ellipse(S * .5, base - S * .34, S * .18, S * .14, 0, Math.PI, TAU); c.fill(); c.restore();
    body(c);
    for (let i = 0; i < 7; i++) bloom(c, S * (.28 + i * .0815), base - S * .05, 26, 'rgba(255,190,110,A)', .35);
    const g = c.createLinearGradient(0, base, 0, S); g.addColorStop(0, '#d07a6a'); g.addColorStop(1, '#1e0e30'); c.fillStyle = g; c.fillRect(0, base, S, S - base);
    reflect(c, S, base, 'rgba(30,10,40,.15)', .6, 2);
    ripples(c, S, base + 4, R, 200, () => `rgba(255,210,170,${.05 + R() * .1})`);
    c.strokeStyle = '#1a0a26'; c.lineWidth = 2.2; c.lineCap = 'round'; for (const [x, y, k] of [[S * .64, S * .2, .9], [S * .7, S * .24, .7], [S * .58, S * .26, .55]]) { c.beginPath(); c.moveTo(x - 14 * k, y - 6 * k); c.quadraticCurveTo(x - 6 * k, y - 10 * k, x, y); c.quadraticCurveTo(x + 6 * k, y - 10 * k, x + 14 * k, y - 6 * k); c.stroke(); }
    photo(c, S, 3);
  }
  /* ---- 4. Bandargah: a fishing harbour in golden light, painted wooden boats, a lighthouse and cranes ---- */
  function picHarbour(c, S) {
    const R = seeded(29), hz = S * .5;
    skyGrad(c, S, hz, [[0, '#3a78b8'], [.55, '#8fc0e0'], [.85, '#f4d6a8'], [1, '#ffc88a']]);
    bloom(c, S * .82, hz - S * .1, S * .5, 'rgba(255,210,140,A)', .5);
    softClouds(c, S, R, 14, S * .05, S * .35, () => `rgba(255,246,235,${.3 + R() * .35})`, 6, .2, .5);
    // far shore with cranes and warehouses (hazy)
    c.fillStyle = 'rgba(110,130,160,.9)'; let x = 0; while (x < S) { const w = 20 + R() * 50, h = 8 + R() * 30; c.fillRect(x, hz - h, w, h + 2); x += w; }
    c.strokeStyle = 'rgba(100,120,150,.95)'; c.lineWidth = 3; for (const cx of [S * .12, S * .3, S * .58]) { c.beginPath(); c.moveTo(cx, hz); c.lineTo(cx, hz - S * .16); c.lineTo(cx + S * .12, hz - S * .16); c.moveTo(cx, hz - S * .16); c.lineTo(cx - S * .04, hz - S * .16); c.moveTo(cx + S * .1, hz - S * .16); c.lineTo(cx + S * .1, hz - S * .1); c.stroke(); c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx, hz - S * .19); c.lineTo(cx + S * .12, hz - S * .16); c.moveTo(cx, hz - S * .19); c.lineTo(cx - S * .04, hz - S * .16); c.stroke(); c.lineWidth = 3; }
    // lighthouse on a rocky point
    c.fillStyle = '#5a5248'; c.beginPath(); c.moveTo(S * .7, hz + 6); c.quadraticCurveTo(S * .8, hz - S * .05, S * .95, hz + 6); c.fill();
    const lx = S * .82; const lg = c.createLinearGradient(lx - 14, 0, lx + 14, 0); lg.addColorStop(0, '#d8d2c8'); lg.addColorStop(.6, '#fff'); lg.addColorStop(1, '#a8a29a'); c.fillStyle = lg; c.beginPath(); c.moveTo(lx - 14, hz - S * .03); c.lineTo(lx - 9, hz - S * .2); c.lineTo(lx + 9, hz - S * .2); c.lineTo(lx + 14, hz - S * .03); c.fill();
    c.fillStyle = '#c8302a'; for (const k of [.06, .12, .18]) c.fillRect(lx - 14 + k * 26, hz - S * k - 8, 28 - k * 30, 8); c.fillStyle = '#2a2a30'; c.fillRect(lx - 11, hz - S * .23, 22, S * .03); bloom(c, lx, hz - S * .215, 30, 'rgba(255,240,170,A)', .9);
    // water
    const g = c.createLinearGradient(0, hz, 0, S); g.addColorStop(0, '#9cc4d8'); g.addColorStop(.4, '#3f7f9c'); g.addColorStop(1, '#173a52'); c.fillStyle = g; c.fillRect(0, hz, S, S - hz);
    // pier posts
    for (let i = 0; i < 9; i++) { const px = S * .04 + i * S * .05, py = hz + S * .14 + i * 6; const pg = c.createLinearGradient(px, 0, px + 10, 0); pg.addColorStop(0, '#5a3a22'); pg.addColorStop(1, '#2a1a10'); c.fillStyle = pg; c.fillRect(px, py - S * .08, 10, S * .1); }
    c.fillStyle = '#6a4a2a'; c.beginPath(); c.moveTo(0, hz + S * .07); c.lineTo(S * .48, hz + S * .12); c.lineTo(S * .48, hz + S * .135); c.lineTo(0, hz + S * .09); c.fill();
    // painted fishing boats (made-up colours and names)
    const boats = [[S * .3, S * .78, 1.25, ['#1d7ad0', '#ffffff', '#e8a21a'], 'NOOR'], [S * .7, S * .7, .95, ['#d8282a', '#ffd23a', '#1f9a5a'], 'SITARA'], [S * .55, S * .6, .62, ['#1f9a5a', '#ffffff', '#d8282a'], '']];
    for (const [bx, by, k, cols, name] of boats.sort((a, b) => a[1] - b[1])) {
      const L = 120 * k, Hh = 30 * k;
      c.save(); c.translate(bx, by);
      c.fillStyle = 'rgba(10,30,45,.35)'; c.beginPath(); c.ellipse(0, Hh * .9, L * .55, Hh * .25, 0, 0, TAU); c.fill();
      const hg = c.createLinearGradient(0, -Hh * .2, 0, Hh); hg.addColorStop(0, shade(cols[0], .2)); hg.addColorStop(1, shade(cols[0], -.45)); c.fillStyle = hg;
      c.beginPath(); c.moveTo(-L * .55, -Hh * .3); c.quadraticCurveTo(-L * .45, Hh, -L * .2, Hh * .9); c.lineTo(L * .35, Hh * .9); c.quadraticCurveTo(L * .55, Hh * .5, L * .62, -Hh * .5); c.lineTo(-L * .55, -Hh * .3); c.fill();
      c.fillStyle = cols[1]; c.beginPath(); c.moveTo(-L * .55, -Hh * .3); c.lineTo(L * .62, -Hh * .5); c.lineTo(L * .6, -Hh * .3); c.lineTo(-L * .53, -Hh * .12); c.fill();
      c.fillStyle = cols[2]; for (let i = 0; i < 7; i++) { const tx = -L * .4 + i * L * .13; c.beginPath(); c.moveTo(tx, Hh * .15); c.lineTo(tx + L * .06, Hh * .15); c.lineTo(tx + L * .03, Hh * .42); c.fill(); }
      if (name) { c.fillStyle = cols[1]; c.font = `900 ${11 * k}px ${FONT}`; c.textAlign = 'center'; c.fillText(name, L * .25, Hh * .62); }
      c.fillStyle = '#7a5030'; c.fillRect(-L * .15, -Hh * .5 - 34 * k, L * .3, 34 * k); c.fillStyle = '#4a3020'; c.fillRect(-L * .18, -Hh * .5 - 38 * k, L * .36, 6 * k);
      c.fillStyle = 'rgba(255,230,170,.8)'; c.fillRect(-L * .1, -Hh * .5 - 26 * k, L * .07, 10 * k); c.fillRect(L * .02, -Hh * .5 - 26 * k, L * .07, 10 * k);
      c.strokeStyle = '#3a2a1a'; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(-L * .3, -Hh * .4); c.lineTo(-L * .3, -Hh * .4 - 80 * k); c.stroke();
      c.fillStyle = cols[2]; c.beginPath(); c.moveTo(-L * .3, -Hh * .4 - 80 * k); c.lineTo(-L * .3 + 26 * k, -Hh * .4 - 74 * k); c.lineTo(-L * .3, -Hh * .4 - 68 * k); c.fill();
      c.restore();
    }
    reflect(c, S, hz + 2, 'rgba(10,40,60,.12)', .45, 2.5);
    ripples(c, S, hz + 4, R, 320, (R, y) => `rgba(255,${235 + R() * 20 | 0},${200 + R() * 40 | 0},${.06 + R() * .12})`);
    c.strokeStyle = '#2a3440'; c.lineWidth = 2.2; c.lineCap = 'round'; for (const [gx, gy, k] of [[S * .2, S * .18, 1], [S * .27, S * .22, .8], [S * .46, S * .12, .6]]) { c.beginPath(); c.moveTo(gx - 14 * k, gy - 6 * k); c.quadraticCurveTo(gx - 6 * k, gy - 10 * k, gx, gy); c.quadraticCurveTo(gx + 6 * k, gy - 10 * k, gx + 14 * k, gy - 6 * k); c.stroke(); }
    photo(c, S, 29, .38, 8);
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
  const PAINT = [picKarachi, picMountains, picMasjid, picHarbour, picTruck, picGems];
  function getPic(i) { if (!pics[i]) { const cv = mkCanvas(PS, PS), g = cv.getContext('2d'); PAINT[i](g, PS); if (i >= 4) FX.grain(g, 5, i); pics[i] = cv; } return pics[i]; }

  let mode, picI, N, tiles, empty, moves, time, board, peek, won, downP, nums, wonT, tileC = null, tileK = '', bgC = null, bgK = '', starsNow = 3;
  const starsKey = () => store.get('pz_stars', {});
  function start() { mode = 'select'; picI = Math.min(PICS.length - 1, store.get('pz_pic', 0)); N = store.get('pz_n', 3); nums = store.get('pz_nums', 1) ? true : false; peek = false; MG.setInfo('Tasveer aur size chuno'); }
  function begin() {
    store.set('pz_pic', picI); store.set('pz_n', N);
    mode = 'play'; moves = 0; time = 0; won = false; wonT = 0; starsNow = 3;
    tiles = []; for (let i = 0; i < N * N - 1; i++) tiles.push({ id: i, cell: i, x: 0, y: 0, lift: 0 }); empty = N * N - 1;
    let prev = -1; for (let k = 0; k < N * N * 40; k++) { const nb = neigh(empty).filter(c => c !== prev); const c = pick(nb); prev = empty; const t = tiles.find(t => t.cell === c); t.cell = empty; empty = c; }
    if (solved()) return begin();
    layout(); tiles.forEach(t => { const p = pos(t.cell); t.x = p.x; t.y = p.y; });
    info(); SFX.whoosh(); for (let i = 0; i < 6; i++) AU.knock(rnd(380, 520), .12, i * .05);
  }
  function starsFor(m) { const p = PAR[N]; return m <= p[0] ? 3 : m <= p[1] ? 2 : 1; }
  function info() { MG.setInfo(`${N}x${N}  ·  Moves ${moves}  ·  ${fmt(time)}`); }
  function fmt(s) { s = s | 0; return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); }
  function neigh(c) { const r = c / N | 0, k = c % N, o = []; if (r > 0) o.push(c - N); if (r < N - 1) o.push(c + N); if (k > 0) o.push(c - 1); if (k < N - 1) o.push(c + 1); return o; }
  function solved() { return tiles.every(t => t.cell === t.id); }
  function layout() { const top = MG.top + 26, sz = Math.min(W - 44, H - top - 210 - MG.bottom); board = { x: Math.round((W - sz) / 2), y: Math.round(top + 10 + Math.max(0, (H - top - sz - 200 - MG.bottom) / 2)), s: Math.round(sz) }; }
  function pos(cell) { const ts = board.s / N; return { x: board.x + (cell % N) * ts, y: board.y + (cell / N | 0) * ts }; }
  function cellAt(x, y) { const ts = board.s / N, k = Math.floor((x - board.x) / ts), r = Math.floor((y - board.y) / ts); if (k < 0 || r < 0 || k >= N || r >= N) return -1; return r * N + k; }
  function slideFrom(cell) {
    if (cell < 0 || cell === empty || won) return false;
    const er = empty / N | 0, ek = empty % N, r = cell / N | 0, k = cell % N; if (er !== r && ek !== k) return false;
    const step = er === r ? (k < ek ? -1 : 1) : (r < er ? -N : N);
    let c = empty, n = 0; while (c !== cell) { const nxt = c + step; const t = tiles.find(t => t.cell === nxt); t.cell = c; t.lift = 1; c = nxt; n++; }
    empty = cell; moves++;
    for (let i = 0; i < n; i++) AU.knock(rnd(420, 560) - i * 30, .2, i * .035); AU.noise(.06, .1, 1500, 1.2, 'bandpass', 0, 700);
    const st = starsFor(moves); if (st < starsNow) { starsNow = st; MG.pop(st === 2 ? 'Ab 2 sitare' : 'Ab 1 sitara', '#ffd75a', 18); AU.tone(500, .12, 'triangle', .14, 350); }
    info();
    if (solved()) win();
    return true;
  }
  function win() {
    won = true; wonT = 0; const base = [0, 0, 0, 2000, 5000, 10000][N]; const sc = Math.max(Math.round(base * .1), Math.round(base - moves * 4 * (6 - N) - time * 3)); MG.setScore(sc);
    const st = starsFor(moves), sk = starsKey(), key = picI + ':' + N; sk[key] = Math.max(sk[key] || 0, st); store.set('pz_stars', sk);
    setTimeout(() => { if (cur && cur.id === 'puzzle') { MG.parts.confetti(150); SFX.cheer(); } }, 900);
    MG.over({ win: true, stars: st, title: 'Shabash!', sub: PICS[picI] + ' mukammal', lines: [['Size', N + 'x' + N], ['Moves', moves + '  (3 sitare: ' + PAR[N][0] + ' tak)'], ['Waqt', fmt(time)]], delay: 2100, again: 'Agla Puzzle', againAct: 'pznext' });
  }
  function update(dt) {
    if (mode === 'play' && !won) { const before = time | 0; time += dt; if ((time | 0) !== before) info(); } if (won) wonT += dt;
    if (mode === 'play') for (const t of tiles) { const p = pos(t.cell), k = 1 - Math.exp(-dt * 20); t.x += (p.x - t.x) * k; t.y += (p.y - t.y) * k; if (Math.abs(p.x - t.x) + Math.abs(p.y - t.y) < .5) { t.x = p.x; t.y = p.y; } t.lift = Math.max(0, t.lift - dt * 5); }
  }

  /* ---------- drawing ---------- */
  function woodRGB() { return [124, 74, 40]; }
  function renderBg() {
    const key = W + 'x' + H + ':' + DPR + ':' + mode + ':' + (board ? board.x + ',' + board.y + ',' + board.s : '') + ':' + FX.hd(); if (bgK === key) return; bgK = key;
    bgC = mkCanvas(W * DPR, H * DPR); const c = bgC.getContext('2d'); c.scale(DPR, DPR);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#10314e'); g.addColorStop(.55, '#152248'); g.addColorStop(1, '#0d0f2a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const R = FX.rng(4); c.save(); c.filter = 'blur(18px)'; for (let i = 0; i < 9; i++) { c.fillStyle = ['rgba(90,170,255,.14)', 'rgba(255,140,90,.1)', 'rgba(180,110,255,.1)'][i % 3]; c.beginPath(); c.arc(R() * W, R() * H, 40 + R() * 90, 0, TAU); c.fill(); } c.restore();
    FX.vignette(c, W, H, .5);
    if (mode !== 'play' || !board) return;
    // wooden tray with a recessed velvet bed
    const f = 14, x = board.x - f, y = board.y - f, s = board.s + f * 2, sc = FX.texScale();
    FX.drawShadow(c, x, y, s, s, 18, 16, .6, 0, 10);
    const wd = FX.wood(s * sc, s * sc, woodRGB(), 3.7, { scale: sc }); c.save(); rr(c, x, y, s, s, 18); c.clip(); c.drawImage(wd, x, y, s, s);
    const sh = c.createLinearGradient(x, y, x + s, y + s); sh.addColorStop(0, 'rgba(255,230,190,.28)'); sh.addColorStop(.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = sh; c.fillRect(x, y, s, s); c.restore();
    c.strokeStyle = 'rgba(255,220,170,.35)'; c.lineWidth = 1.5; rr(c, x + 1, y + 1, s - 2, s - 2, 17); c.stroke();
    c.strokeStyle = '#d9a441'; c.lineWidth = 1.5; rr(c, x + 6, y + 6, s - 12, s - 12, 13); c.stroke(); // brass inlay
    c.fillStyle = '#140b1e'; rr(c, board.x - 3, board.y - 3, board.s + 6, board.s + 6, 9); c.fill();
    c.save(); rr(c, board.x - 3, board.y - 3, board.s + 6, board.s + 6, 9); c.clip(); c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 12 * DPR; c.shadowOffsetY = 4 * DPR; c.strokeStyle = '#000'; c.lineWidth = 8; rr(c, board.x - 7, board.y - 7, board.s + 14, board.s + 14, 12); c.stroke(); c.restore();
  }
  function tileSprites() { // bevelled tile pieces, cut from the picture and cached per size
    const ts = board.s / N, key = picI + ':' + N + ':' + ts + ':' + DPR; if (tileK === key) return tileC; tileK = key;
    const img = getPic(picI), ss = PS / N, g = 1.5, r = Math.max(4, ts * .07), w = ts - g * 2; tileC = [];
    for (let id = 0; id < N * N - 1; id++) {
      const cv = mkCanvas(ts * DPR, ts * DPR), c = cv.getContext('2d'); c.scale(DPR, DPR);
      c.save(); rr(c, g, g, w, w, r); c.clip(); c.drawImage(img, (id % N) * ss, (id / N | 0) * ss, ss, ss, 0, 0, ts, ts);
      const b = Math.max(3, ts * .06); // bevel: lit top/left, shaded bottom/right
      let gr = c.createLinearGradient(0, g, 0, g + b * 1.6); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, ts, b * 1.6 + g);
      gr = c.createLinearGradient(g, 0, g + b * 1.4, 0); gr.addColorStop(0, 'rgba(255,255,255,.32)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, b * 1.4 + g, ts);
      gr = c.createLinearGradient(0, ts - g, 0, ts - g - b * 1.8); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, ts - g - b * 1.8, ts, b * 1.8 + g);
      gr = c.createLinearGradient(ts - g, 0, ts - g - b * 1.5, 0); gr.addColorStop(0, 'rgba(0,0,0,.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(ts - g - b * 1.5, 0, b * 1.5 + g, ts);
      gr = c.createLinearGradient(0, 0, ts, ts); gr.addColorStop(0, 'rgba(255,255,255,.12)'); gr.addColorStop(.45, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, ts, ts); // varnish sheen
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1; rr(c, g + .5, g + .5, w - 1, w - 1, r); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; rr(c, g, g, w, w, r); c.stroke();
      tileC.push(cv);
    }
    return tileC;
  }
  function starIcon(c, x, y, r, on) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.closePath();
    if (on) { const g = c.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, '#fff3a0'); g.addColorStop(.55, '#ffc21a'); g.addColorStop(1, '#ff8a1f'); c.fillStyle = g; c.fill(); c.strokeStyle = '#a85a00'; c.lineWidth = 1.2; c.stroke(); } else { c.fillStyle = 'rgba(255,255,255,.12)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1; c.stroke(); } }
  function pill(c, x, y, w, h) { FX.drawShadow(c, x, y, w, h, h / 2, 6, .45, 0, 3); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,.05)'); c.fillStyle = g; rr(c, x, y, w, h, Math.min(16, h / 2)); c.fill(); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; c.stroke(); }
  function draw(c, t) {
    if (mode === 'play' && !board) layout(); renderBg(); c.drawImage(bgC, 0, 0, W, H);
    if (mode === 'select') return drawSelect(c, t);
    const ts = board.s / N, img = getPic(picI), spr = tileSprites();
    // the empty slot shows a faint ghost of the picture
    const ep = pos(empty); c.save(); c.globalAlpha = .13; c.drawImage(img, (empty % N) * PS / N, (empty / N | 0) * PS / N, PS / N, PS / N, ep.x, ep.y, ts, ts); c.restore();
    const showAll = peek || (won && wonT > .45);
    if (!showAll || (won && wonT < 1.2)) {
      for (const tl of tiles) { const lift = tl.lift, sx = tl.x, sy = tl.y - lift * 3; FX.drawShadow(c, sx + 2, sy + 2, ts - 4, ts - 4, ts * .07, 4 + lift * 5, .55, 1, 3 + lift * 4); }
      for (const tl of tiles) {
        const sy = tl.y - tl.lift * 3; c.drawImage(spr[tl.id], tl.x, sy, ts, ts);
        if (tl.cell === tl.id && !won) { c.fillStyle = 'rgba(125,255,138,.9)'; c.beginPath(); c.arc(tl.x + ts - 9, sy + ts - 9, 3, 0, TAU); c.fill(); }
        if (nums && !won) { const r = Math.max(9, ts * .12), bx = tl.x + r + 6, by = sy + r + 6; const g = c.createRadialGradient(bx - r * .3, by - r * .4, 1, bx, by, r); g.addColorStop(0, 'rgba(70,70,90,.85)'); g.addColorStop(1, 'rgba(10,10,20,.8)'); c.fillStyle = g; c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.stroke(); txt(c, String(tl.id + 1), bx, by + .5, r * 1.05, '#fff', 'center', 900, false); }
      }
    }
    if (showAll) { const a = won ? clamp((wonT - .45) / .6, 0, 1) : 1; c.save(); c.globalAlpha = a; rr(c, board.x, board.y, board.s, board.s, 6); c.clip(); c.drawImage(img, board.x, board.y, board.s, board.s);
      if (won && wonT > 1) { const k = (wonT - 1) / .9; if (k < 1) { const sx = board.x - board.s * .6 + k * board.s * 2.2, g = c.createLinearGradient(sx - 60, board.y, sx + 60, board.y + board.s * .3); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.globalCompositeOperation = 'lighter'; c.fillRect(board.x, board.y, board.s, board.s); } }
      c.restore(); if (!won) txt(c, 'Asal tasveer', W / 2, board.y + board.s + 30, 13, '#fff'); }
    // stats row: moves with the star par, picture thumb (peek), time
    const by = board.y + board.s + 44, pw = (W - 56) / 3;
    pill(c, 14, by - 4, pw, 62); pill(c, W - 14 - pw, by - 4, pw, 62);
    txt(c, 'MOVES', 14 + pw / 2, by + 9, 10, 'rgba(255,255,255,.65)', 'center', 800); txt(c, String(moves), 14 + pw / 2, by + 30, 22, '#ffd75a', 'center', 900);
    const st = won ? starsFor(moves) : starsNow; for (let i = 0; i < 3; i++) starIcon(c, 14 + pw / 2 + (i - 1) * 15, by + 49, 6, i < st);
    txt(c, 'WAQT', W - 14 - pw / 2, by + 9, 10, 'rgba(255,255,255,.65)', 'center', 800); txt(c, fmt(time), W - 14 - pw / 2, by + 30, 22, '#5fd3ff', 'center', 900);
    txt(c, starsNow > 1 && !won ? `${st}★: ${PAR[N][3 - st]} tak` : 'Sitare', W - 14 - pw / 2, by + 49, 10, 'rgba(255,255,255,.55)', 'center', 700);
    const th = 58; FX.drawShadow(c, W / 2 - th / 2, by - 2, th, th, 6, 6, .6, 0, 3); c.save(); rr(c, W / 2 - th / 2, by - 2, th, th, 6); c.clip(); c.drawImage(img, W / 2 - th / 2, by - 2, th, th); c.restore(); c.strokeStyle = peek ? '#ffd75a' : 'rgba(255,255,255,.8)'; c.lineWidth = 2; rr(c, W / 2 - th / 2, by - 2, th, th, 6); c.stroke();
    UI.rects.push({ id: 'peek', x: W / 2 - th / 2, y: by - 2, w: th, h: th });
    const bw = (W - 40) / 3, y2 = Math.min(H - 60 - MG.bottom, by + 76);
    UI.btn(c, 'peek', 14, y2, bw, 48, peek ? 'Chhoro' : 'Dekho', { ghost: true, sub: 'tasveer', sel: peek });
    UI.btn(c, 'nums', 20 + bw, y2, bw, 48, nums ? 'Number: ON' : 'Number: OFF', { ghost: true, px: 14 });
    UI.btn(c, 'new', 26 + bw * 2, y2, bw, 48, 'Naya', { sub: 'tasveer/size', px: 16 });
  }
  function selGeo() {
    const gw = Math.min(W - 32, 420), x0 = (W - gw) / 2, cw = (gw - 14) / 2, top = MG.top + 6;
    const s = Math.floor(Math.max(70, Math.min(cw, (H - top - MG.bottom - 44 - 172 - 3 * 34) / 3))); return { gw, x0, cw, top, s };
  }
  function drawSelect(c, t) {
    const { gw, x0, cw, top, s } = selGeo(), sk = starsKey();
    txt(c, 'Tasveer chuno', W / 2, top + 18, 20, '#fff', 'center', 900);
    for (let i = 0; i < PICS.length; i++) {
      const x = x0 + (i % 2) * (cw + 14), y = top + 40 + (i / 2 | 0) * (s + 34), sel = i === picI, ix = x + (cw - s) / 2;
      FX.drawShadow(c, ix - 4, y - 4, s + 8, s + 8, 12, 8, .55, 0, 5);
      const fg = c.createLinearGradient(0, y - 4, 0, y + s + 4); if (sel) { fg.addColorStop(0, '#ffe58a'); fg.addColorStop(1, '#e0961a'); } else { fg.addColorStop(0, 'rgba(255,255,255,.35)'); fg.addColorStop(1, 'rgba(255,255,255,.12)'); } c.fillStyle = fg; rr(c, ix - 4, y - 4, s + 8, s + 8, 12); c.fill();
      c.save(); rr(c, ix, y, s, s, 9); c.clip(); c.drawImage(getPic(i), ix, y, s, s); c.restore();
      const n = sk[i + ':' + N] || 0; for (let k = 0; k < 3; k++) starIcon(c, ix + s - 38 + k * 14, y + s - 12, 6, k < n);
      txt(c, PICS[i], x + cw / 2, y + s + 15, 13, sel ? '#ffd75a' : '#fff', 'center', 800);
      UI.rects.push({ id: 'pic' + i, x: ix, y, w: s, h: s + 22 });
    }
    const sy = top + 40 + 3 * (s + 34) + 4;
    txt(c, 'Size', W / 2, sy, 13, 'rgba(255,255,255,.8)');
    const bw = (gw - 20) / 3;
    [3, 4, 5].forEach((n, i) => UI.btn(c, 'n' + n, x0 + i * (bw + 10), sy + 14, bw, 52, n + ' x ' + n, { ghost: true, sel: N === n, sub: ['Aasaan', 'Darmiyana', 'Mushkil'][i], px: 17 }));
    UI.btn(c, 'go', x0, sy + 80, gw, 58, 'SHURU KARO', { col: '#7dff8a', col2: '#1fbf5a', tc: '#062a12', px: 22 });
  }
  if (/test=1/.test(location.search)) window.__pz = { s: () => ({ mode, picI, N, moves, won, empty }), nearSolve() { if (mode !== 'play') return null; tiles.forEach(t => { t.cell = t.id; }); const last = tiles.find(t => t.id === N * N - 2); last.cell = N * N - 1; empty = N * N - 2; const p = pos(last.cell), ts = board.s / N; return { x: p.x + ts / 2, y: p.y + ts / 2 }; } };
  MG.register({
    id: 'puzzle', name: 'Jodo Puzzle', sub: 'Tasveer jodo, sliding tiles', grad: ['#21c8f6', '#4a3cd8'],
    music: { bpm: 84, key: 'F', scale: MAJ, prog: [0, 3, 5, 4], arp: [0, null, 4, null, 2, null, 7, null], mel: [4, 2, null, 0, 2, null, 4, 7, 5, null], wave: 'sine', perc: false },
    howto: ['Tasveer aur size (3x3, 4x4, 5x5) chuno.', 'Khaali jagah ke saath wale tile ko tap karo, woh khisak jayega. Ek line ke kai tiles bhi ek saath khisakte hain.', 'Sab tiles sahi jagah par lao: tasveer poori ho jayegi.', 'Kam moves = zyada sitare (3x3 mein 40 tak teen sitare). "Dekho" se asal tasveer dekh sakte ho.'],
    start, update, draw, resize() { if (mode === 'play') layout(); bgK = ''; },
    onPanel(a) { if (a === 'pznext') { hidePanel(); state = 'game'; paused = false; MG.setScore(0); picI = (picI + 1) % PICS.length; begin(); } },
    onButton(id) {
      if (id.startsWith('pic')) { picI = +id.slice(3); SFX.tap(); }
      else if (id[0] === 'n' && id.length === 2) N = +id[1];
      else if (id === 'go') begin();
      else if (id === 'peek') { peek = !peek; AU.tone(peek ? 900 : 700, .06, 'sine', .12); }
      else if (id === 'nums') { nums = !nums; store.set('pz_nums', nums ? 1 : 0); }
      else if (id === 'new') { mode = 'select'; MG.setScore(0); MG.setInfo('Tasveer aur size chuno'); }
    },
    back() { if (mode === 'play' && !won) { mode = 'select'; MG.setInfo('Tasveer aur size chuno'); return true; } return false; },
    down(x, y) { if (mode !== 'play') return; downP = { x, y, cell: cellAt(x, y) }; if (peek) peek = false; },
    up(x, y) {
      if (mode !== 'play' || !downP) return; const dx = x - downP.x, dy = y - downP.y, d = Math.hypot(dx, dy); const cell = downP.cell; downP = null;
      if (cell < 0) return;
      if (d > 18) {
        const er = empty / N | 0, ek = empty % N, r = cell / N | 0, k = cell % N;
        const ok = Math.abs(dx) > Math.abs(dy) ? (r === er && Math.sign(ek - k) === Math.sign(dx)) : (k === ek && Math.sign(er - r) === Math.sign(dy));
        if (ok) slideFrom(cell); return;
      }
      if (!slideFrom(cell)) AU.tone(150, .06, 'sine', .15);
    },
    preview(c, w, h, t) {
      const img = getPic(0), n = 3, s = Math.min(w - 30, h - 16), ts = s / n, x0 = (w - s) / 2, y0 = (h - s) / 2 + 2;
      const k = .5 - .5 * Math.cos(t * 2.2), seq = Math.floor(t * 2.2 / TAU) % 2; const blank = seq ? 4 : 8, mover = seq ? 1 : 7;
      c.fillStyle = 'rgba(60,30,10,.65)'; rr(c, x0 - 5, y0 - 5, s + 10, s + 10, 8); c.fill(); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x0, y0, s, s);
      for (let i = 0; i < 9; i++) {
        if (i === blank) continue; let ox = 0, oy = 0;
        if (i === mover) { ox = ((blank % 3) - (mover % 3)) * ts * k; oy = ((blank / 3 | 0) - (mover / 3 | 0)) * ts * k; }
        const x = x0 + (i % 3) * ts + ox + 1, y = y0 + (i / 3 | 0) * ts + oy + 1;
        c.drawImage(img, (i % 3) * 240, (i / 3 | 0) * 240, 240, 240, x, y, ts - 2, ts - 2);
        c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x, y, ts - 2, 2); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x, y + ts - 4, ts - 2, 2);
      }
    }
  });
  window.MG_GEM = gem; window.MG_SPARKLE = sparkle;
})();
