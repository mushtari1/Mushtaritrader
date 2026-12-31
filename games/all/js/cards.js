'use strict';
/* Shared playing-card art for Mushtari Solitaire and Mushtari Rung: our own design, drawn in code and cached per size.
   Always 4 suits: black spade and club (#111), red heart and diamond (#d81b2c). The default is the easy
   4-colour deck (spade black, heart red, diamond blue, club green); the red/black rules do not change. */
const CARDS = (() => {
  const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const RED = s => s === 1 || s === 2;
  const COL2 = ['#111111', '#d81b2c', '#d81b2c', '#111111'], COL4 = ['#111111', '#d81b2c', '#1f5fd6', '#138a3c'];
  const SUITCOL = COL2.slice(); let four = false;
  function setFour(v) { four = !!v; for (let i = 0; i < 4; i++) SUITCOL[i] = (four ? COL4 : COL2)[i]; }
  const SUITNAME = ['Hukum', 'Paan', 'Eent', 'Chiryi']; // spade, heart, diamond, club (local names)
  const cache = new Map();
  let paperP = null;
  function paper() { // tiny linen/paper grain pattern (seeded), shared by every card face
    if (paperP) return paperP; const t = mkCanvas(64, 64), g = t.getContext('2d'), im = g.createImageData(64, 64), d = im.data, R = FX.rng(21);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const n = (R() - .5) * 26 + Math.sin(x * .9) * 3 + Math.sin(y * 1.1) * 3, i = (y * 64 + x) * 4; d[i] = 200 + n; d[i + 1] = 190 + n; d[i + 2] = 170 + n; d[i + 3] = 40; }
    g.putImageData(im, 0, 0); paperP = g.createPattern(t, 'repeat'); return paperP;
  }
  function gloss(c, w, h, r) { // soft varnish sheen across the top-left of the card
    c.save(); rr(c, .5, .5, w - 1, h - 2, r); c.clip(); const g = c.createLinearGradient(0, 0, w * .9, h * .7); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.28, 'rgba(255,255,255,.08)'); g.addColorStop(.29, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.04)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore();
  }
  function suitPath(c, s, x, y, r) { // r = half size
    c.beginPath();
    if (s === 1) { // heart
      c.moveTo(x, y + r * .95);
      c.bezierCurveTo(x - r * 1.25, y + r * .05, x - r * .95, y - r * 1.05, x, y - r * .45);
      c.bezierCurveTo(x + r * .95, y - r * 1.05, x + r * 1.25, y + r * .05, x, y + r * .95);
    } else if (s === 2) { // diamond
      c.moveTo(x, y - r); c.quadraticCurveTo(x + r * .35, y - r * .3, x + r * .78, y); c.quadraticCurveTo(x + r * .35, y + r * .3, x, y + r);
      c.quadraticCurveTo(x - r * .35, y + r * .3, x - r * .78, y); c.quadraticCurveTo(x - r * .35, y - r * .3, x, y - r);
    } else if (s === 0) { // spade
      c.moveTo(x, y - r);
      c.bezierCurveTo(x + r * .35, y - r * .5, x + r * 1.15, y - r * .1, x + r * .85, y + r * .42);
      c.bezierCurveTo(x + r * .6, y + r * .8, x + r * .2, y + r * .62, x + r * .08, y + r * .4);
      c.lineTo(x + r * .3, y + r); c.lineTo(x - r * .3, y + r); c.lineTo(x - r * .08, y + r * .4);
      c.bezierCurveTo(x - r * .2, y + r * .62, x - r * .6, y + r * .8, x - r * .85, y + r * .42);
      c.bezierCurveTo(x - r * 1.15, y - r * .1, x - r * .35, y - r * .5, x, y - r);
    } else { // club
      const k = r * .42;
      c.arc(x, y - r * .45, k, 0, TAU); c.moveTo(x - r * .45 + k, y + r * .12); c.arc(x - r * .45, y + r * .12, k, 0, TAU);
      c.moveTo(x + r * .45 + k, y + r * .12); c.arc(x + r * .45, y + r * .12, k, 0, TAU);
      c.moveTo(x - r * .1, y); c.lineTo(x + r * .1, y); c.lineTo(x + r * .3, y + r); c.lineTo(x - r * .3, y + r); c.closePath();
    }
  }
  function suit(c, s, x, y, r, col) { suitPath(c, s, x, y, r); c.fillStyle = col || SUITCOL[s]; c.fill(); }
  function motif(c, rank, s, cx, cy, sz) { // face-card emblems: crown (K), flower (Q), gem (J); no people
    const col = SUITCOL[s], gold = '#d9a21b';
    c.save(); c.translate(cx, cy);
    // frame
    c.fillStyle = RED(s) ? 'rgba(216,27,44,.08)' : 'rgba(17,17,17,.06)'; rr(c, -sz * .62, -sz * .72, sz * 1.24, sz * 1.44, sz * .18); c.fill();
    c.strokeStyle = gold; c.lineWidth = Math.max(1, sz * .05); c.stroke();
    if (rank === 13) {
      c.beginPath(); c.moveTo(-sz * .45, sz * .22); c.lineTo(-sz * .5, -sz * .3); c.lineTo(-sz * .22, -sz * .02); c.lineTo(0, -sz * .42); c.lineTo(sz * .22, -sz * .02); c.lineTo(sz * .5, -sz * .3); c.lineTo(sz * .45, sz * .22); c.closePath();
      const g = c.createLinearGradient(0, -sz * .4, 0, sz * .25); g.addColorStop(0, '#ffe680'); g.addColorStop(1, '#d08a0c'); c.fillStyle = g; c.fill();
      c.fillStyle = col; c.fillRect(-sz * .45, sz * .22, sz * .9, sz * .12);
      [[-sz * .5, -sz * .3], [0, -sz * .42], [sz * .5, -sz * .3]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, sz * .07, 0, TAU); c.fillStyle = col; c.fill(); });
      c.beginPath(); c.arc(0, sz * .06, sz * .08, 0, TAU); c.fillStyle = RED(s) ? '#2a7cff' : '#e0284f'; c.fill();
    } else if (rank === 12) {
      for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * TAU / 6); c.beginPath(); c.ellipse(0, -sz * .24, sz * .13, sz * .25, 0, 0, TAU); c.fillStyle = i % 2 ? col : shade(RED(s) ? '#e0284f' : '#3b4a9a', .25); c.fill(); c.restore(); }
      c.beginPath(); c.arc(0, 0, sz * .13, 0, TAU); c.fillStyle = '#ffd24a'; c.fill();
    } else {
      c.beginPath(); c.moveTo(-sz * .38, -sz * .12); c.lineTo(-sz * .2, -sz * .36); c.lineTo(sz * .2, -sz * .36); c.lineTo(sz * .38, -sz * .12); c.lineTo(0, sz * .42); c.closePath();
      const g = c.createLinearGradient(-sz * .4, -sz * .4, sz * .4, sz * .4); g.addColorStop(0, RED(s) ? '#ff8aa5' : '#8fb4ff'); g.addColorStop(1, col); c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(.8, sz * .03); c.beginPath(); c.moveTo(-sz * .38, -sz * .12); c.lineTo(sz * .38, -sz * .12); c.moveTo(-sz * .1, -sz * .36); c.lineTo(0, -sz * .12); c.lineTo(sz * .1, -sz * .36); c.moveTo(0, -sz * .12); c.lineTo(0, sz * .42); c.stroke();
    }
    c.restore();
  }
  function face(rank, s, w, h) {
    const key = rank + ':' + s + ':' + w + ':' + h + ':' + DPR + ':' + four; let cv = cache.get(key); if (cv) return cv;
    cv = mkCanvas(w * DPR, h * DPR); const c = cv.getContext('2d'); c.scale(DPR, DPR);
    const r = Math.max(3, w * .1);
    c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, .5, 1.2, w - 1, h - 1.2, r); c.fill();
    c.fillStyle = '#d9d2c2'; rr(c, .5, .9, w - 1, h - 1.5, r); c.fill(); // card edge (thickness)
    const g = c.createLinearGradient(0, 0, w * .3, h); g.addColorStop(0, '#fffefa'); g.addColorStop(1, '#f1ebdd'); c.fillStyle = g; rr(c, .5, .5, w - 1, h - 2, r); c.fill();
    c.save(); rr(c, .5, .5, w - 1, h - 2, r); c.clip(); c.globalAlpha = .55; c.fillStyle = paper(); c.fillRect(0, 0, w, h); c.restore(); // linen paper grain
    c.strokeStyle = 'rgba(60,40,10,.28)'; c.lineWidth = 1; rr(c, .5, .5, w - 1, h - 2, r); c.stroke();
    if (rank > 10 || w >= 46) { c.strokeStyle = rank > 10 ? 'rgba(200,150,40,.45)' : 'rgba(0,0,0,.07)'; c.lineWidth = Math.max(.6, w * .012); rr(c, w * .045, w * .045, w - w * .09, h - 2 - w * .09, r * .7); c.stroke(); }
    const col = SUITCOL[s], lab = RANKS[rank], px = Math.round(w * .4);
    // corner: big rank, suit directly under it (stays visible when cards overlap in a column or a fanned hand)
    const corner = () => { c.fillStyle = col; c.font = `900 ${px}px ${FONT}`; c.textBaseline = 'top'; c.textAlign = 'center';
      const cx = w * .2; if (lab.length > 1) { c.save(); c.translate(cx, h * .035); c.scale(.72, 1); c.fillText(lab, 0, 0); c.restore(); } else c.fillText(lab, cx, h * .035);
      suit(c, s, cx, h * .035 + px * 1.02 + w * .1, w * .1);
      // a small suit beside the rank too: the only part left showing on a card overlapped in a Solitaire column
      if (strip) suit(c, s, w * (lab.length > 1 ? .47 : .43), h * .035 + px * .45, w * .085); };
    let strip = true; corner(); strip = false;
    if (w >= 46) { c.save(); c.translate(w, h); c.rotate(Math.PI); corner(); c.restore(); }
    if (rank > 10) motif(c, rank, s, w * .58, h * .58, w * .5);
    else if (rank === 1) { suit(c, s, w * .58, h * .56, w * .3); }
    else suit(c, s, w * .58, h * .58, w * .24);
    gloss(c, w, h, r);
    return cache.set(key, cv), cv;
  }
  // card backs: 0 gem pattern, 1 Mushtari Jupiter, 2 truck art
  function back(w, h, style = 0) {
    const key = 'b:' + w + ':' + h + ':' + DPR + ':' + style; let cv = cache.get(key); if (cv) return cv;
    cv = mkCanvas(w * DPR, h * DPR); const c = cv.getContext('2d'); c.scale(DPR, DPR); const r = Math.max(3, w * .1);
    const ix = w * .09, iw = w * .82, ih = h - w * .18 - 1;
    c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, .5, 1.2, w - 1, h - 1.2, r); c.fill();
    const g = c.createLinearGradient(0, 0, w, h);
    if (style === 1) { g.addColorStop(0, '#3a1a7a'); g.addColorStop(1, '#140a3a'); } else if (style === 2) { g.addColorStop(0, '#ffd60a'); g.addColorStop(1, '#ff7a00'); } else { g.addColorStop(0, '#0f6a73'); g.addColorStop(1, '#063a4a'); }
    c.fillStyle = g; rr(c, .5, .5, w - 1, h - 1.5, r); c.fill();
    c.save(); rr(c, ix, ix, iw, ih, r * .6); c.clip();
    if (style === 1) { // starry sky with a banded Jupiter
      for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(255,255,255,${.3 + (i % 3) * .2})`; c.fillRect((i * 37) % w, (i * 53) % h, 1.2, 1.2); }
      const R = w * .3, cx = w / 2, cy = h / 2; c.save(); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip();
      ['#f3e2c4', '#e48c42', '#f6ead2', '#b5532a', '#eed6ae', '#d6762f', '#f0dcc0'].forEach((cl, i) => { c.fillStyle = cl; c.fillRect(cx - R, cy - R + i * R * 2 / 7, R * 2, R * 2 / 7 + 1); });
      c.fillStyle = '#c0442a'; c.beginPath(); c.ellipse(cx + R * .3, cy + R * .3, R * .22, R * .12, 0, 0, TAU); c.fill();
      const sh = c.createRadialGradient(cx - R * .4, cy - R * .4, 1, cx, cy, R); sh.addColorStop(0, 'rgba(255,255,255,.3)'); sh.addColorStop(.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.45)'); c.fillStyle = sh; c.fillRect(cx - R, cy - R, R * 2, R * 2); c.restore();
      c.strokeStyle = 'rgba(255,215,140,.8)'; c.lineWidth = Math.max(1, w * .025); c.beginPath(); c.ellipse(cx, cy, R * 1.5, R * .35, -.3, 0, TAU); c.stroke();
      c.fillStyle = '#ffd66e'; c.font = `900 ${Math.round(w * .13)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MUSHTARI', w / 2, h * .84);
    } else if (style === 2) { // truck-art triangles and flowers
      const tc = ['#ff2d55', '#22b46a', '#2d8cff', '#ffffff', '#7a2cff'], st = w * .2;
      for (let row = 0; row * st * .8 < h + st; row++) for (let i = -1; i * st < w + st; i++) { c.fillStyle = tc[(row + i + 10) % 5]; const x = i * st + (row % 2) * st / 2, y = row * st * .8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + st, y); c.lineTo(x + st / 2, y + st * .7); c.fill(); }
      c.fillStyle = 'rgba(255,214,10,.85)'; rr(c, w * .2, h * .36, w * .6, h * .28, w * .1); c.fill();
      for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#ff2d55' : '#2d8cff'; c.beginPath(); c.ellipse(w / 2 + Math.cos(k * TAU / 6) * w * .09, h / 2 + Math.sin(k * TAU / 6) * w * .09, w * .06, w * .035, k * TAU / 6, 0, TAU); c.fill(); }
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(w / 2, h / 2, w * .05, 0, TAU); c.fill();
    } else {
      c.strokeStyle = 'rgba(255,214,110,.55)'; c.lineWidth = Math.max(.7, w * .02);
      const st = w * .26;
      for (let y = -st; y < h + st; y += st) for (let x = -st; x < w + st; x += st) { c.beginPath(); c.moveTo(x, y - st * .5); c.lineTo(x + st * .5, y); c.lineTo(x, y + st * .5); c.lineTo(x - st * .5, y); c.closePath(); c.stroke(); }
    }
    c.restore();
    c.strokeStyle = style === 2 ? '#7a2cff' : '#ffd66e'; c.lineWidth = Math.max(1, w * .03); rr(c, ix, ix, iw, ih, r * .6); c.stroke();
    if (style === 0) { c.beginPath(); c.arc(w / 2, h / 2, w * .2, 0, TAU); c.fillStyle = '#063a4a'; c.fill(); c.stroke();
      c.fillStyle = '#ffd66e'; c.font = `900 italic ${Math.round(w * .26)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M', w / 2, h / 2 + 1); }
    c.save(); rr(c, .5, .5, w - 1, h - 1.5, r); c.clip(); const fg = c.createLinearGradient(0, 0, w, h); fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(.38, 'rgba(255,255,255,.0)'); fg.addColorStop(.46, 'rgba(255,255,255,.28)'); fg.addColorStop(.54, 'rgba(255,255,255,0)'); fg.addColorStop(1, 'rgba(0,0,0,.18)'); c.fillStyle = fg; c.fillRect(0, 0, w, h); c.restore(); // foil sheen
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; rr(c, .5, .5, w - 1, h - 1.5, r); c.stroke();
    return cache.set(key, cv), cv;
  }
  function draw(c, card, x, y, w, h, faceUp = true, style = 0) { w = Math.round(w); h = Math.round(h); c.drawImage(faceUp ? face(card.r, card.s, w, h) : back(w, h, style), x, y, w, h); }
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  let feltC = null, feltK = '';
  function felt(c, x, y, w, h, col1 = '#0d5a3f', col2 = '#06291d') { // woven baize table, cached per size (since 1.7)
    const key = w + 'x' + h + ':' + col1 + col2 + ':' + DPR + ':' + FX.hd(); if (feltK !== key) { feltK = key; feltC = FX.felt(w, h, hex(col1), hex(col2), 9); }
    c.drawImage(feltC, x, y, w, h);
  }
  // soft shadow under a card; lift 0 (resting) .. 1 (picked up)
  function shadow(c, x, y, w, h, lift = 0) { if (!lift && !FX.hd()) return; FX.drawShadow(c, x, y, w, h, w * .1, Math.round(2 + lift * 7), .38 + lift * .12, lift * 4, 1.5 + lift * 9); }
  setFour(store.get('cards_4c', 1)); // 4 rang is the default; Solitaire settings can switch to classic 2 colours (shared with Rung)
  return { RANKS, RED, SUITCOL, SUITNAME, suit, suitPath, face, back, draw, felt, shadow, setFour, get four() { return four; } };
})();
