'use strict';
/* Shared procedural texture and effect helpers (since 1.7), used by Jodo Puzzle, Solitaire, Rung, Do Hisse,
   Phal Kaato and Lafz. Everything is generated in code: value noise, wood grain, woven felt, soft shadows,
   film grain and the big "pop" texts. HD/LITE: callers ask FX.hd() and use a lower texture scale on LITE. */
const FX = (() => {
  const hs = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return lerp(lerp(hs(xi, yi), hs(xi + 1, yi), u), lerp(hs(xi, yi + 1), hs(xi + 1, yi + 1), u), v); };
  const fbm = (x, y, o = 4) => { let a = .5, s = 0, n = 0, f = 1; for (let i = 0; i < o; i++) { s += a * vn(x * f + i * 17.3, y * f - i * 9.1); n += a; a *= .5; f *= 2.03; } return s / n; };
  function rng(seed) { let s = (seed >>> 0) || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
  const hd = () => (window.MG && MG.gfx ? MG.gfx() : 1);
  const texScale = () => (hd() ? Math.min(DPR, 2) : 1); // pixel density for per-pixel textures

  // wood grain: stretched noise rings + pores; base [r,g,b]; horizontal grain unless vertical
  function wood(w, h, base, seed = 1, o = {}) {
    w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h));
    const cv = mkCanvas(w, h), g = cv.getContext('2d'), im = g.createImageData(w, h), d = im.data, sc = o.scale || 1, vert = o.vertical, ring = o.ring || 6, cont = o.contrast || 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = (vert ? y : x) / sc, Y = (vert ? x : y) / sc;
      const n = vn(X * .012 + seed, Y * .09) * 1.6 + vn(X * .04, Y * .3 + seed) * .4, r = Math.sin(Y * .11 + n * ring);
      const k = .8 + (r * .1 + (vn(X * .3, Y * 1.2 + seed) - .5) * .14) * cont + (hs(x, y + seed) - .5) * .05;
      const i = (y * w + x) * 4; d[i] = base[0] * k; d[i + 1] = base[1] * k; d[i + 2] = base[2] * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return cv;
  }
  // woven felt / baize: two-colour radial light, fine fibres and a cross weave, then a vignette
  function felt(w, h, c1, c2, seed = 3, o = {}) {
    const s = o.scale || texScale(), W2 = Math.max(1, Math.ceil(w * s)), H2 = Math.max(1, Math.ceil(h * s));
    const cv = mkCanvas(W2, H2), g = cv.getContext('2d'), im = g.createImageData(W2, H2), d = im.data, R = rng(seed);
    const cx = W2 / 2, cy = H2 * (o.cy || .42), rad = Math.hypot(W2, H2) * .62, vig = o.vig === undefined ? .55 : o.vig;
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const dist = Math.min(1, Math.hypot(x - cx, (y - cy) * .9) / rad), l = 1 - dist * dist;
      const weave = ((x + (y >> 1)) % 3 === 0 ? .03 : 0) - ((y + (x >> 1)) % 3 === 0 ? .025 : 0);
      const fib = (R() - .5) * .1 + (vn(x * .45 / s, y * .3 / s + seed) - .5) * .07 + (vn(x * .05 / s, y * .05 / s) - .5) * .08;
      const k = 1 + fib + weave - (1 - l) * vig, i = (y * W2 + x) * 4;
      d[i] = (c2[0] + (c1[0] - c2[0]) * l) * k; d[i + 1] = (c2[1] + (c1[1] - c2[1]) * l) * k; d[i + 2] = (c2[2] + (c1[2] - c2[2]) * l) * k; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return cv;
  }
  // soft drop shadow of a rounded rect, cached; drawn at (x - pad, y - pad)
  const shCache = new Map();
  function shadow(w, h, r, blur = 8, alpha = .45) {
    w = Math.round(w); h = Math.round(h); const key = w + ':' + h + ':' + Math.round(r) + ':' + blur + ':' + alpha + ':' + DPR; let s = shCache.get(key); if (s) return s;
    const pad = blur * 2 + 2, cv = mkCanvas((w + pad * 2) * DPR, (h + pad * 2) * DPR), g = cv.getContext('2d'); g.scale(DPR, DPR);
    g.shadowColor = `rgba(0,0,0,${alpha})`; g.shadowBlur = blur * DPR; g.shadowOffsetX = 2000 * DPR; g.fillStyle = '#000';
    rr(g, pad - 2000, pad, w, h, r); g.fill(); s = { cv, pad }; if (shCache.size > 200) shCache.clear(); shCache.set(key, s); return s;
  }
  function drawShadow(c, x, y, w, h, r, blur, alpha, dx = 0, dy = 0) { const s = shadow(w, h, r, blur, alpha); c.drawImage(s.cv, x - s.pad + dx, y - s.pad + dy, w + s.pad * 2, h + s.pad * 2); }
  // film grain on a canvas context (works in canvas pixels)
  function grain(c, amt = 8, seed = 5) { const cv = c.canvas, im = c.getImageData(0, 0, cv.width, cv.height), d = im.data, R = rng(seed); for (let i = 0; i < d.length; i += 4) { const n = (R() - .5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; } c.putImageData(im, 0, 0); }
  function vignette(c, w, h, a = .4, inner = .45) { const v = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * inner, w / 2, h / 2, Math.hypot(w, h) * .55); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${a})`); c.fillStyle = v; c.fillRect(0, 0, w, h); }
  // big outlined gradient text that pops in (k: 0..1 age), used for combos and banners
  function popText(c, s, x, y, px, k, cols = ['#fff6b0', '#ffc21a', '#ff7a1a'], stroke = '#3a1200') {
    const sc = k < .18 ? .4 + k / .18 * .8 : k < .3 ? 1.2 - (k - .18) / .12 * .2 : 1, a = k > .75 ? Math.max(0, 1 - (k - .75) / .25) : 1;
    c.save(); c.globalAlpha = a; c.translate(x, y - k * 24); c.scale(sc, sc); c.font = `900 italic ${px}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = px * .22; c.strokeStyle = 'rgba(0,0,0,.35)'; c.strokeText(s, 0, px * .08); c.strokeStyle = stroke; c.lineWidth = px * .16; c.strokeText(s, 0, 0);
    const g = c.createLinearGradient(0, -px * .5, 0, px * .5); cols.forEach((cl, i) => g.addColorStop(i / (cols.length - 1), cl)); c.fillStyle = g; c.fillText(s, 0, 0);
    c.globalAlpha = a * .5; c.fillStyle = '#fff'; c.save(); c.beginPath(); c.rect(-px * 10, -px * .5, px * 20, px * .42); c.clip(); c.fillText(s, 0, 0); c.restore(); c.restore();
  }
  // glossy sphere sprite (candy/glass), cached per colour and radius
  const spCache = new Map();
  function sphere(r, col, o = {}) {
    const key = r + ':' + col + ':' + DPR + ':' + (o.glass ? 1 : 0); let s = spCache.get(key); if (s) return s;
    const S = Math.ceil(r * 2 + 8), cv = mkCanvas(S * DPR, S * DPR), g = cv.getContext('2d'); g.scale(DPR, DPR); g.translate(S / 2, S / 2);
    let gr = g.createRadialGradient(-r * .35, -r * .4, r * .05, 0, 0, r); gr.addColorStop(0, shade(col, .6)); gr.addColorStop(.45, col); gr.addColorStop(.85, shade(col, -.45)); gr.addColorStop(1, shade(col, -.6));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    gr = g.createRadialGradient(r * .25, r * .55, 1, r * .25, r * .55, r * .7); gr.addColorStop(0, o.glass ? 'rgba(255,255,255,.45)' : shade(col, .35)); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = .6; g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.globalAlpha = 1; // bounce light
    gr = g.createLinearGradient(0, -r, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(-r * .1, -r * .52, r * .62, r * .36, -.15, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(-r * .38, -r * .42, r * .15, r * .09, -.7, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = Math.max(1, r * .05); g.beginPath(); g.arc(0, 0, r - g.lineWidth / 2, .3, 2.6); g.stroke();
    s = { cv, S }; if (spCache.size > 120) spCache.clear(); spCache.set(key, s); return s;
  }
  return { hs, vn, fbm, rng, hd, texScale, wood, felt, shadow, drawShadow, grain, vignette, popText, sphere };
})();
