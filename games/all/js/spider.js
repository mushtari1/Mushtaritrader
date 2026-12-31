'use strict';
/* 3. Makdi Patta: classic Spider patience (1, 2 or 4 suits). 10 columns, deal from the stock, complete K..A runs.
   Drag and drop, or tap a card to auto-place it. Undo and hints. No money, no betting. */
(() => {
  let stuckCheck = false, mode, suits, cols, stock, done, undo, drag, hint, msgT, msg, cw, ch, L, won, moves, anim, dealing, noMoveShown, shakeC;
  const SUITSETS = { 1: [0], 2: [0, 1], 4: [0, 1, 2, 3] };
  function start() { mode = 'select'; MG.setInfo('Mushkil level chuno'); }
  function begin(n) {
    suits = n; mode = 'play'; won = false; moves = 0; done = []; undo = []; drag = null; hint = null; msgT = 0; anim = []; noMoveShown = false; shakeC = null;
    const ss = SUITSETS[n], deck = []; let id = 0;
    for (let d = 0; d < 104 / (13 * ss.length); d++) for (const s of ss) for (let r = 1; r <= 13; r++) deck.push({ r, s, up: false, id: id++, x: 0, y: 0, delay: 0, fl: 0 });
    shuffle(deck); layout();
    cols = Array.from({ length: 10 }, () => []);
    let k = 0; for (let i = 0; i < 54; i++) { const c = i % 10; const card = deck[k++]; cols[c].push(card); }
    stock = deck.slice(k);
    const sp = stockPos(); let dl = 0;
    for (let row = 0; row < 6; row++) for (let c = 0; c < 10; c++) { const card = cols[c][row]; if (!card) continue; card.x = sp.x; card.y = sp.y; card.delay = dl; dl += .018; }
    cols.forEach(col => { const t = col[col.length - 1]; t.up = true; t.fl = 1; });
    stock.forEach(c => { c.x = sp.x; c.y = sp.y; });
    MG.setScore(500); info(); SFX.whoosh();
  }
  function info() { MG.setInfo(`${suits} rang  ·  Moves ${moves}  ·  Runs ${done.length}/8`); }
  function layout() {
    const gap = 3, m = 4; cw = Math.floor((W - m * 2 - gap * 9) / 10); ch = Math.round(cw * 1.42);
    L = { x0: Math.round((W - (cw * 10 + gap * 9)) / 2), gap, top: MG.top + 8, bot: H - 84 - MG.bottom };
  }
  const colX = i => L.x0 + i * (cw + L.gap);
  function stockPos() { return { x: W - cw - 12, y: L.bot + 14 }; }
  function offsets(col) { // y offsets for one column, compressed when it would overflow
    let fd = ch * .2, fu = ch * .42; const nd = col.filter(c => !c.up).length, nu = col.length - nd, avail = L.bot - L.top - ch - 6;
    const need = nd * fd + Math.max(0, nu - 1) * fu + (nu > 0 && nd > 0 ? 0 : 0);
    if (need > avail && nu > 1) fu = Math.max(ch * .16, (avail - nd * fd) / Math.max(1, nu - 1));
    if (nd * fd + Math.max(0, nu - 1) * fu > avail) fd = Math.max(3, (avail - Math.max(0, nu - 1) * fu) / Math.max(1, nd));
    const out = []; let y = L.top; for (let i = 0; i < col.length; i++) { out.push(y); y += col[i].up ? fu : fd; } return out;
  }
  function snapshot() { return JSON.stringify({ cols: cols.map(c => c.map(k => [k.id, k.up])), stock: stock.map(k => k.id), done: done.slice(), score: MG.score, moves }); }
  function pushUndo() { undo.push(snapshot()); if (undo.length > 300) undo.shift(); }
  function allCards() { const m = new Map(); cols.forEach(c => c.forEach(k => m.set(k.id, k))); stock.forEach(k => m.set(k.id, k)); anim.forEach(a => a.cards.forEach(k => m.set(k.id, k))); return m; }
  const doneCards = new Map();
  function doUndo() {
    if (!undo.length || won) return SFX.bad();
    const st = JSON.parse(undo.pop()), m = allCards(); doneCards.forEach((v, k) => m.set(k, v));
    cols = st.cols.map(c => c.map(([id, up]) => { const k = m.get(id); k.up = up; return k; }));
    stock = st.stock.map(id => { const k = m.get(id); k.up = false; return k; });
    done = st.done; MG.setScore(st.score); moves = st.moves; anim = []; hint = null; info(); SFX.card();
  }
  function runStart(col) { // index where the movable same-suit run at the bottom of the column starts
    let i = col.length - 1; if (i < 0) return -1;
    while (i > 0 && col[i - 1].up && col[i - 1].s === col[i].s && col[i - 1].r === col[i].r + 1) i--;
    return i;
  }
  const canMove = (col, idx) => idx >= runStart(col) && col[idx] && col[idx].up;
  const canDrop = (card, dest) => dest.length === 0 || (dest[dest.length - 1].up && dest[dest.length - 1].r === card.r + 1);
  function moveRun(from, idx, to) {
    pushUndo();
    const run = cols[from].splice(idx); cols[to].push(...run); moves++; MG.add(-1);
    const src = cols[from]; if (src.length && !src[src.length - 1].up) { src[src.length - 1].up = true; src[src.length - 1].fl = 1; MG.add(5); }
    SFX.card(); hint = null; checkRun(to); info(); stuckCheck = true;
  }
  function checkRun(ci) {
    const col = cols[ci]; if (col.length < 13) return;
    const top = col.slice(-13); if (!top.every((c, i) => c.up && c.s === top[0].s && c.r === 13 - i)) return;
    col.splice(-13); done.push(top[0].s); top.forEach(k => doneCards.set(k.id, k));
    const fp = foundPos(done.length - 1); anim.push({ cards: top, to: fp, t: 0 });
    top.forEach((k, i) => { k.delay = (12 - i) * .04; });
    MG.add(100); MG.pop('Run mukammal! +100', '#7dff8a', 24); SFX.good(); MG.parts.burst(colX(ci) + cw / 2, L.top + 200, 30, ['#ffd75a', '#7dff8a', '#fff'], 260);
    if (col.length && !col[col.length - 1].up) { col[col.length - 1].up = true; col[col.length - 1].fl = 1; }
    info();
    if (done.length === 8) { won = true; setTimeout(() => { MG.parts.confetti(180); }, 600); MG.over({ win: true, title: 'Mubarak ho!', sub: 'Saare 8 runs mukammal', score: MG.score, lines: [['Level', suits + ' rang'], ['Moves', moves]], delay: 2200 }); }
  }
  function foundPos(i) { return { x: 10 + i * 9, y: L.bot + 14 }; }
  function deal() {
    if (!stock.length || won) return;
    if (cols.some(c => c.length === 0)) { say('Pehle har column mein patta rakho'); SFX.bad(); return; }
    pushUndo(); const sp = stockPos();
    for (let i = 0; i < 10; i++) { const k = stock.pop(); k.up = true; k.fl = 1; k.x = sp.x; k.y = sp.y; k.delay = i * .05; cols[i].push(k); }
    moves++; hint = null; SFX.whoosh(); for (let i = 0; i < 10; i++) setTimeout(() => SFX.card(), i * 50);
    for (let i = 0; i < 10; i++) checkRun(i);
    info();
  }
  function say(m) { msg = m; msgT = 2.2; }
  function findMoves() {
    const out = [];
    for (let f = 0; f < 10; f++) {
      const col = cols[f], rs = runStart(col); if (rs < 0) continue;
      for (let idx = rs; idx < col.length; idx++) {
        const card = col[idx];
        for (let t = 0; t < 10; t++) {
          if (t === f) continue; const dest = cols[t];
          if (dest.length === 0) { if (idx === 0) continue; out.push({ f, idx, t, sc: idx === rs ? 1 : 0 }); continue; }
          if (!canDrop(card, dest)) continue;
          const top = dest[dest.length - 1]; let sc = 3;
          if (top.s === card.s) sc += 5;
          if (idx > 0 && col[idx - 1].up && col[idx - 1].r === card.r + 1 && (col[idx - 1].s === card.s || top.s !== card.s)) continue; // pointless
          if (idx > 0 && !col[idx - 1].up) sc += 3; // uncovers a card
          if (idx === 0) sc += 2;
          out.push({ f, idx, t, sc });
        }
      }
    }
    return out.sort((a, b) => b.sc - a.sc);
  }
  function showHint() {
    const m = findMoves();
    if (m.length) { hint = { ...m[0], t0: 0 }; SFX.tap(); }
    else if (stock.length) { hint = { stock: true, t0: 0 }; say('Naye patte baanto (neeche dayen)'); }
    else { say('Koi chaal nahi bachi'); endNoMoves(); }
  }
  function endNoMoves() { if (noMoveShown) return; noMoveShown = true; MG.over({ title: 'Chaalen khatam', sub: 'Koi chaal nahi bachi', score: MG.score, lines: [['Runs', done.length + '/8'], ['Moves', moves]], delay: 1500 }); }
  function autoPlace(f, idx) {
    const card = cols[f][idx]; let best = -1, bs = -1;
    for (let t = 0; t < 10; t++) { if (t === f) continue; const d = cols[t]; if (!canDrop(card, d)) continue; let s = d.length ? (d[d.length - 1].s === card.s ? 3 : 2) : (idx === 0 ? -1 : 1); if (s > bs) { bs = s; best = t; } }
    if (best >= 0 && bs > 0) { moveRun(f, idx, best); return true; }
    shakeC = { f, idx, t: .35 }; SFX.bad(); return false;
  }
  function hitCard(x, y) {
    for (let f = 0; f < 10; f++) { const cx = colX(f); if (x < cx - 1 || x > cx + cw + 1) continue; const col = cols[f], ys = offsets(col);
      for (let i = col.length - 1; i >= 0; i--) if (y >= ys[i] && y <= ys[i] + ch) return { f, idx: i };
      return { f, idx: -1 }; }
    return null;
  }
  function update(dt) {
    if (mode !== 'play') return;
    const k = Math.min(1, dt * 15);
    for (let f = 0; f < 10; f++) { const col = cols[f], ys = offsets(col), x = colX(f);
      for (let i = 0; i < col.length; i++) { const c = col[i]; if (drag && drag.f === f && i >= drag.idx) continue; if (c.delay > 0) { c.delay -= dt; continue; } c.x = lerp(c.x, x, k); c.y = lerp(c.y, ys[i], k); if (c.fl > 0) c.fl = Math.max(0, c.fl - dt * 5); } }
    for (const a of anim) { a.t += dt; a.cards.forEach(c => { if (c.delay > 0) { c.delay -= dt; return; } c.x = lerp(c.x, a.to.x, k * .7); c.y = lerp(c.y, a.to.y, k * .7); }); }
    if (hint) hint.t0 += dt; if (hint && hint.t0 > 2.5) hint = null;
    if (msgT > 0) msgT -= dt; if (shakeC) { shakeC.t -= dt; if (shakeC.t <= 0) shakeC = null; }
    if (stuckCheck && !won && !drag) { stuckCheck = false; if (!stock.length && !findMoves().length) endNoMoves(); }
  }
  function drawCard(c, k, x, y) {
    if (k.fl > 0) { const s = Math.abs(1 - 2 * k.fl); c.save(); c.translate(x + cw / 2, y); c.scale(Math.max(.05, s), 1); CARDS.draw(c, k, -cw / 2, 0, cw, ch, k.fl < .5); c.restore(); }
    else CARDS.draw(c, k, x, y, cw, ch, k.up);
  }
  function draw(c, t) {
    CARDS.felt(c, 0, 0, W, H, '#11704f', '#062b20');
    // faint web motif
    c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1; for (let i = 0; i < 9; i++) { const a = Math.PI * (.5 + i / 16); c.beginPath(); c.moveTo(W, H * .55); c.lineTo(W + Math.cos(a + Math.PI / 2) * 400, H * .55 + Math.sin(a + Math.PI / 2) * 400); c.stroke(); }
    for (let r = 60; r < 400; r += 60) { c.beginPath(); c.arc(W, H * .55, r, Math.PI * .5, Math.PI * 1.5); c.stroke(); }
    if (mode === 'select') return drawSelect(c, t);
    for (let f = 0; f < 10; f++) { c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1.5; rr(c, colX(f) + .5, L.top + .5, cw - 1, ch - 1, 5); c.stroke(); }
    // hint highlight
    if (hint && !hint.stock && (hint.t0 * 3 | 0) % 2 === 0) {
      const ys = offsets(cols[hint.f]); c.strokeStyle = '#ffe14d'; c.lineWidth = 3; rr(c, colX(hint.f) - 1, ys[hint.idx] - 1, cw + 2, ch + 2, 6); c.stroke();
      const d = cols[hint.t], yd = d.length ? offsets(d)[d.length - 1] : L.top; c.strokeStyle = '#7dff8a'; rr(c, colX(hint.t) - 1, yd - 1, cw + 2, ch + 2, 6); c.stroke();
    }
    for (let f = 0; f < 10; f++) { const col = cols[f];
      for (let i = 0; i < col.length; i++) { if (drag && drag.f === f && i >= drag.idx && drag.moved) continue; const k = col[i]; let x = k.x; if (shakeC && shakeC.f === f && i >= shakeC.idx) x += Math.sin(shakeC.t * 60) * 4; drawCard(c, k, x, k.y); } }
    // bottom bar
    const by = L.bot + 6; c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, by, W, H - by);
    for (let i = 0; i < 8; i++) { const p = foundPos(i); if (i >= done.length) { c.strokeStyle = 'rgba(255,255,255,.15)'; rr(c, p.x, p.y, cw, ch, 5); c.stroke(); } }
    for (const a of anim) a.cards.forEach(k => drawCard(c, k, k.x, k.y));
    const sp = stockPos(); const deals = stock.length / 10;
    for (let i = 0; i < deals; i++) CARDS.draw(c, { r: 1, s: 0 }, sp.x - i * 7, sp.y, cw, ch, false);
    if (deals) { txt(c, deals + ' baar', sp.x - (deals - 1) * 3.5 + cw / 2, sp.y + ch + 9, 10, 'rgba(255,255,255,.8)'); if (hint && hint.stock && (hint.t0 * 3 | 0) % 2 === 0) { c.strokeStyle = '#ffe14d'; c.lineWidth = 3; rr(c, sp.x - (deals - 1) * 7 - 2, sp.y - 2, cw + (deals - 1) * 7 + 4, ch + 4, 6); c.stroke(); } }
    else { c.strokeStyle = 'rgba(255,255,255,.2)'; rr(c, sp.x, sp.y, cw, ch, 5); c.stroke(); }
    UI.rects.push({ id: 'stock', x: sp.x - (Math.max(1, deals) - 1) * 7 - 4, y: sp.y - 6, w: cw + Math.max(0, deals - 1) * 7 + 10, h: ch + 14 });
    const bw = 74, bx = W / 2 - bw - 14 + 10;
    UI.btn(c, 'undo', bx, by + 12, bw, 46, 'Wapas', { ghost: true, sub: 'undo', px: 15 });
    UI.btn(c, 'hint', bx + bw + 8, by + 12, bw, 46, 'Hint', { sub: 'madad', px: 15 });
    // dragged run on top
    if (drag && drag.moved) { const col = cols[drag.f]; for (let i = drag.idx; i < col.length; i++) { c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, drag.x + 4, drag.y + (i - drag.idx) * ch * .36 + 6, cw, ch, 5); c.fill(); } for (let i = drag.idx; i < col.length; i++) CARDS.draw(c, col[i], drag.x, drag.y + (i - drag.idx) * ch * .36, cw, ch, true); }
    if (msgT > 0) { c.globalAlpha = Math.min(1, msgT * 2); c.fillStyle = 'rgba(0,0,0,.7)'; rr(c, W / 2 - 150, H * .45 - 22, 300, 44, 22); c.fill(); txt(c, msg, W / 2, H * .45, 14, '#fff'); c.globalAlpha = 1; }
  }
  function drawSelect(c, t) {
    const y0 = MG.top + 30;
    // fanned cards
    for (let i = 0; i < 5; i++) { c.save(); c.translate(W / 2, y0 + 210); c.rotate((i - 2) * .16 + Math.sin(t * 1.5) * .02); CARDS.draw(c, { r: 13 - i, s: [0, 1, 2, 3, 0][i] }, -40, -170, 80, 114, true); c.restore(); }
    txt(c, 'Makdi Patta', W / 2, y0 + 250, 30, '#ffd75a', 'center', 900);
    txt(c, 'K se A tak ek hi rang ki line banao', W / 2, y0 + 280, 13, 'rgba(255,255,255,.85)', 'center', 600);
    const bw = Math.min(W - 60, 340), x = (W - bw) / 2;
    [[1, 'Aasaan', 'sirf Hukum'], [2, 'Darmiyana', 'Hukum + Paan'], [4, 'Mushkil', 'chaaron rang']].forEach(([n, a, b], i) => UI.btn(c, 's' + n, x, y0 + 312 + i * 72, bw, 60, n + ' RANG  ·  ' + a, { sub: b, px: 18, col: ['#7dff8a', '#ffd75a', '#ff8a7a'][i], col2: ['#1fbf5a', '#ff9a1a', '#e0284f'][i], tc: '#1a0d00' }));
  }
  MG.register({
    id: 'spider', name: 'Makdi Patta', sub: 'Spider patience, 1/2/4 rang', grad: ['#16a56d', '#0a4d5c'],
    music: { bpm: 76, key: 'G', scale: MAJ, prog: [0, 4, 5, 3], arp: [0, 4, 2, 4, 7, 4, 2, 4], mel: [2, null, 4, null, 7, 5, 4, null, 2, 0], wave: 'sine', perc: false },
    howto: ['Patte ko neeche ek number bara patte par rakho (jaise 7 ko 8 par). Rang koi bhi chalega.', 'Ek hi rang ki line (jaise 9-8-7) poori uthayi ja sakti hai. Tap karo to patta khud sahi jagah chala jata hai, ya ghaseet ke rakho.', 'K se A tak ek rang ki poori line = mukammal run. 8 runs banao aur jeeto!', 'Chaal na mile to neeche dayen naye patte baanto. "Wapas" se undo, "Hint" se madad.'],
    start, update, draw, resize() { if (mode === 'play') layout(); },
    back() { if (mode === 'play' && !won) { mode = 'select'; MG.setScore(0); MG.setInfo('Mushkil level chuno'); return true; } return false; },
    onButton(id) {
      if (id[0] === 's' && id.length === 2) begin(+id[1]);
      else if (id === 'undo') doUndo(); else if (id === 'hint') showHint(); else if (id === 'stock') deal();
    },
    down(x, y, pid) {
      if (mode !== 'play' || won || drag) return; const h = hitCard(x, y); if (!h || h.idx < 0) return;
      const col = cols[h.f]; if (!canMove(col, h.idx)) { if (col[h.idx] && col[h.idx].up) { shakeC = { f: h.f, idx: h.idx, t: .3 }; SFX.bad(); } return; }
      const k = col[h.idx]; drag = { f: h.f, idx: h.idx, ox: x - k.x, oy: y - k.y, x: k.x, y: k.y, sx: x, sy: y, moved: false, pid };
    },
    move(x, y, pid) { if (!drag || pid !== drag.pid) return; if (Math.hypot(x - drag.sx, y - drag.sy) > 8) drag.moved = true; drag.x = x - drag.ox; drag.y = y - drag.oy - (drag.moved ? 10 : 0); },
    up(x, y, pid) {
      if (!drag || pid !== drag.pid) return; const d = drag; drag = null; const col = cols[d.f];
      if (!d.moved) { autoPlace(d.f, d.idx); return; }
      const cx = d.x + cw / 2; let best = -1, bd = 1e9;
      for (let t = 0; t < 10; t++) { const dd = Math.abs(colX(t) + cw / 2 - cx); if (dd < bd) { bd = dd; best = t; } }
      for (let i = d.idx; i < col.length; i++) { col[i].x = d.x; col[i].y = d.y + (i - d.idx) * ch * .36; }
      if (best >= 0 && best !== d.f && bd < cw * 1.2 && canDrop(col[d.idx], cols[best])) moveRun(d.f, d.idx, best);
      else if (best !== d.f) SFX.bad();
    },
    preview(c, w, h, t) {
      const cw2 = 40, ch2 = 57;
      for (let i = 0; i < 6; i++) { const k = { r: 13 - i, s: 0 }; const x = 12 + i * 21, y = 14 + i * 12 + Math.max(0, Math.sin(t * 2 - i * .5)) * -6; CARDS.draw(c, k, x, y, cw2, ch2, true); }
      for (let i = 0; i < 3; i++) CARDS.draw(c, { r: 1, s: 0 }, w - 56 + i * 6, h - 70, cw2, ch2, false);
      // a small spider
      const sx = w - 32, sy = 22 + Math.sin(t * 1.3) * 10; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(sx, 0); c.lineTo(sx, sy); c.stroke();
      c.fillStyle = '#1d2340'; c.beginPath(); c.arc(sx, sy + 6, 7, 0, TAU); c.fill(); c.strokeStyle = '#1d2340'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(sx, sy + 6); c.lineTo(sx + sg * 11, sy + 1 + i * 3); c.lineTo(sx + sg * 14, sy + 6 + i * 4); c.stroke(); } }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(sx - 2.5, sy + 4, 2, 0, TAU); c.arc(sx + 2.5, sy + 4, 2, 0, TAU); c.fill();
    }
  });
})();
