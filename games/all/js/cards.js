'use strict';
/* Shared playing-card art for Makdi Patta and Mushtari Rung: our own design, drawn in code and cached per size. */
const CARDS = (() => {
  const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const RED = s => s === 1 || s === 2;
  const SUITCOL = ['#1d2340', '#e0284f', '#e0284f', '#1d2340'];
  const SUITNAME = ['Hukum', 'Paan', 'Eent', 'Chiryi']; // spade, heart, diamond, club (local names)
  const cache = new Map();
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
    c.fillStyle = RED(s) ? 'rgba(224,40,79,.09)' : 'rgba(29,35,64,.08)'; rr(c, -sz * .62, -sz * .72, sz * 1.24, sz * 1.44, sz * .18); c.fill();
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
    const key = rank + ':' + s + ':' + w + ':' + h + ':' + DPR; let cv = cache.get(key); if (cv) return cv;
    cv = mkCanvas(w * DPR, h * DPR); const c = cv.getContext('2d'); c.scale(DPR, DPR);
    const r = Math.max(3, w * .1);
    c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, .5, 1.2, w - 1, h - 1.2, r); c.fill();
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f1ece2'); c.fillStyle = g; rr(c, .5, .5, w - 1, h - 1.5, r); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; c.stroke();
    const col = SUITCOL[s], lab = RANKS[rank], px = Math.round(w * (lab.length > 1 ? .36 : .42));
    c.fillStyle = col; c.font = `900 ${px}px ${FONT}`; c.textBaseline = 'top'; c.textAlign = 'left';
    if (lab.length > 1) { c.save(); c.translate(w * .07, h * .045); c.scale(.82, 1); c.fillText(lab, 0, 0); c.restore(); } else c.fillText(lab, w * .09, h * .045);
    suit(c, s, w * .8, h * .1, w * .13);
    if (rank > 10) motif(c, rank, s, w * .5, h * .63, w * .48);
    else suit(c, s, w * .5, h * .64, w * .27);
    return cache.set(key, cv), cv;
  }
  function back(w, h) {
    const key = 'b:' + w + ':' + h + ':' + DPR; let cv = cache.get(key); if (cv) return cv;
    cv = mkCanvas(w * DPR, h * DPR); const c = cv.getContext('2d'); c.scale(DPR, DPR); const r = Math.max(3, w * .1);
    c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, .5, 1.2, w - 1, h - 1.2, r); c.fill();
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0f6a73'); g.addColorStop(1, '#063a4a'); c.fillStyle = g; rr(c, .5, .5, w - 1, h - 1.5, r); c.fill();
    c.save(); rr(c, w * .09, w * .09, w * .82, h - w * .18 - 1, r * .6); c.clip();
    c.strokeStyle = 'rgba(255,214,110,.55)'; c.lineWidth = Math.max(.7, w * .02);
    const st = w * .26;
    for (let y = -st; y < h + st; y += st) for (let x = -st; x < w + st; x += st) { c.beginPath(); c.moveTo(x, y - st * .5); c.lineTo(x + st * .5, y); c.lineTo(x, y + st * .5); c.lineTo(x - st * .5, y); c.closePath(); c.stroke(); }
    c.restore();
    c.strokeStyle = '#ffd66e'; c.lineWidth = Math.max(1, w * .03); rr(c, w * .09, w * .09, w * .82, h - w * .18 - 1, r * .6); c.stroke();
    c.beginPath(); c.arc(w / 2, h / 2, w * .2, 0, TAU); c.fillStyle = '#063a4a'; c.fill(); c.stroke();
    c.fillStyle = '#ffd66e'; c.font = `900 italic ${Math.round(w * .26)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M', w / 2, h / 2 + 1);
    return cache.set(key, cv), cv;
  }
  function draw(c, card, x, y, w, h, faceUp = true) { c.drawImage(faceUp ? face(card.r, card.s, w, h) : back(w, h), x, y, w, h); }
  function felt(c, x, y, w, h, col1 = '#0d5a3f', col2 = '#06291d') { // table background
    const g = c.createRadialGradient(x + w / 2, y + h * .4, 10, x + w / 2, y + h * .5, Math.max(w, h) * .75); g.addColorStop(0, col1); g.addColorStop(1, col2); c.fillStyle = g; c.fillRect(x, y, w, h);
  }
  return { RANKS, RED, SUITCOL, SUITNAME, suit, suitPath, face, back, draw, felt };
})();
