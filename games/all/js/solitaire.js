'use strict';
/* 3. Mushtari Solitaire: classic Klondike patience (public-domain rules) with our own cards (js/cards.js).
   Full 52-card deck, 4 suits. Build the 4 foundations from A to K by suit; on the 7 columns build down in
   alternating colours (red on black, black on red); only a K goes into an empty column.
   Draw 1 or Draw 3. Drag and drop, or tap a card to send it to the best place (double tap: to a foundation).
   Undo, hint, auto-complete. Normal score, or Vegas-style points (points only: no money, no betting).
   3 table themes and 3 card backs, plus an optional "4 rang" deck for kids. */
(() => {
  const THEMES = [{ n: 'Hara felt', a: '#1f8a55', b: '#07301d' }, { n: 'Neela makhmal', a: '#3256b8', b: '#0b1846' }, { n: 'Truck lakri', a: '#a8642a', b: '#4a2410', truck: true }];
  const BACKS = ['Jawahar', 'Mushtari', 'Truck art'];
  const RED = s => s === 1 || s === 2;
  let opt, phase, stock, waste, found, tab, cards, cw, ch, gap, topY, tabY, score, moves, time, undo, drag, press, hint, hintT, autoOn, autoT, passes, lastTap, won, cascade, trailC, msg, msgT, bgC, bgKey, dealT, safeT = 0, noSafe = false, autoStartT = 0, autoSeen = false;
  const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };

  /* ---------- sounds ---------- */
  const snd = {
    flip() { AU.noise(.05, .25, 3500, 1.5, 'bandpass'); AU.tone(900, .03, 'triangle', .08); },
    place() { AU.noise(.04, .3, 2200, 1.2, 'bandpass'); AU.knock(260, .25); },
    found(n) { const f = 523 * Math.pow(2, (n % 13) / 12); AU.tone(f, .14, 'triangle', .2); AU.tone(f * 1.5, .18, 'sine', .12, 0, .05); },
    no() { AU.tone(220, .1, 'triangle', .2, 170); },
    shuffle() { for (let i = 0; i < 10; i++) AU.noise(.04, .18, rnd(2500, 4500), 1.5, 'bandpass', i * .045); },
    deal() { AU.noise(.03, .14, 3000, 1.4, 'bandpass'); },
    hint() { AU.tone(1175, .1, 'sine', .16); AU.tone(1568, .14, 'sine', .12, 0, .1); },
    undo() { AU.tone(700, .06, 'triangle', .14, 500); }
  };

  /* ---------- setup ---------- */
  function loadOpt() { opt = { draw: store.get('sol_draw', 1), vegas: store.get('sol_vegas', 0), four: store.get('cards_4c', 1), theme: store.get('sol_theme', 0), back: store.get('sol_back', 0) }; }
  function saveOpt() { store.set('sol_draw', opt.draw); store.set('sol_vegas', opt.vegas); store.set('cards_4c', opt.four); store.set('sol_theme', opt.theme); store.set('sol_back', opt.back); }
  function start() { loadOpt(); CARDS.setFour(opt.four); msgT = 0; cascade = null; layout(); if (store.get('sol_setup', 0) && !/test=1/.test(location.search)) newGame(); else { phase = 'setup'; MG.setInfo('Mushtari Solitaire'); } }
  function newGame() {
    saveOpt(); CARDS.setFour(opt.four);
    cards = []; for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) cards.push({ r, s, up: false, x: 0, y: 0, flip: 0, d: 0, id: s * 13 + r - 1 });
    const deck = shuffle(cards.slice());
    tab = [[], [], [], [], [], [], []]; found = [[], [], [], []]; waste = []; let k = 0, n = 0;
    for (let row = 0; row < 7; row++) for (let col = row; col < 7; col++) { const c = deck[k++]; c.up = col === row; c.d = .05 + n++ * .035; tab[col].push(c); }
    stock = deck.slice(k); stock.forEach(c => { c.up = false; c.d = 0; });
    score = opt.vegas ? -52 : 0; moves = 0; time = 0; undo = []; drag = null; press = null; hint = null; hintT = 0; autoOn = false; autoT = 0; passes = 0; lastTap = null; won = false; cascade = null; dealT = n * .035 + .4; safeT = dealT + .25; noSafe = false; autoStartT = 0; autoSeen = false;
    phase = 'play'; layout(); const sp = slotPos('stock'); cards.forEach(c => { c.x = sp.x; c.y = sp.y; }); MG.setScore(score); info(); snd.shuffle();
  }
  function info() { const m = Math.floor(time / 60), s = Math.floor(time % 60); MG.setInfo(`${opt.vegas ? 'Vegas points' : 'Score'} ${score}  ·  ${m}:${String(s).padStart(2, '0')}  ·  Chaalein ${moves}`); }
  function layout() {
    gap = Math.max(3, Math.round(W * .012)); cw = Math.floor((W - gap * 8) / 7); ch = Math.round(cw * 1.42);
    topY = MG.top + 8; tabY = topY + ch + gap * 3 + 4; bgKey = null;
  }
  const colX = i => gap + i * (cw + gap);
  function slotPos(kind, i = 0) {
    if (kind === 'stock') return { x: colX(6), y: topY };
    if (kind === 'waste') return { x: colX(5), y: topY };
    if (kind === 'found') return { x: colX(i), y: topY };
    return { x: colX(i), y: tabY };
  }
  function fanStep(col) { // squeeze long columns so they always fit above the button bar
    const pile = tab[col], maxH = H - MG.bottom - 64 - tabY - ch; let down = 0, up = 0; pile.forEach((c, j) => { if (j < pile.length - 1) { if (c.up) up++; else down++; } });
    let fd = ch * .16, fu = ch * .3; const need = down * fd + up * fu; if (need > maxH && need > 0) { const k = maxH / need; fd *= k; fu *= k; } return { fd, fu };
  }
  function targets() { // where every card should be drawn
    const sp = slotPos('stock'); stock.forEach((c, j) => { c.tx = sp.x; c.ty = sp.y - Math.floor(j / 8) * 1.5; });
    const wp = slotPos('waste'), wn = waste.length, show = opt.draw === 3 ? Math.min(3, wn) : 1; // draw 3: the last three fan out to the left
    waste.forEach((c, j) => { const k = Math.max(0, j - (wn - show)); c.tx = wp.x - (show - 1 - k) * cw * .3; c.ty = wp.y; });
    found.forEach((p, i) => { const f = slotPos('found', i); p.forEach(c => { c.tx = f.x; c.ty = f.y; }); });
    tab.forEach((p, i) => { const { fd, fu } = fanStep(i); let y = tabY; p.forEach(c => { c.tx = colX(i); c.ty = y; y += c.up ? fu : fd; }); });
  }

  /* ---------- rules ---------- */
  const top = p => p[p.length - 1];
  const canFound = (c, i) => { const p = found[i]; return p.length ? (top(p).s === c.s && top(p).r === c.r - 1) : c.r === 1; };
  const canTab = (c, i) => { const p = tab[i]; if (!p.length) return c.r === 13; const t = top(p); return t.up && RED(t.s) !== RED(c.s) && t.r === c.r + 1; };
  function where(c) { // {kind, i, j}
    if (stock.includes(c)) return { kind: 'stock', j: stock.indexOf(c) };
    if (waste.includes(c)) return { kind: 'waste', j: waste.indexOf(c) };
    for (let i = 0; i < 4; i++) { const j = found[i].indexOf(c); if (j >= 0) return { kind: 'found', i, j }; }
    for (let i = 0; i < 7; i++) { const j = tab[i].indexOf(c); if (j >= 0) return { kind: 'tab', i, j }; }
    return null;
  }
  function pileOf(w) { return w.kind === 'stock' ? stock : w.kind === 'waste' ? waste : w.kind === 'found' ? found[w.i] : tab[w.i]; }
  function snapshot() { const m = p => p.map(c => c.id + (c.up ? 'u' : 'd')); undo.push({ stock: m(stock), waste: m(waste), found: found.map(m), tab: tab.map(m), score, moves, passes }); if (undo.length > 300) undo.shift(); }
  function restore(sn) { const get = s => { const c = cards[parseInt(s)]; c.up = s.endsWith('u'); return c; }; stock = sn.stock.map(get); waste = sn.waste.map(get); found = sn.found.map(p => p.map(get)); tab = sn.tab.map(p => p.map(get)); score = sn.score; moves = sn.moves; passes = sn.passes; }
  function addScore(n) { score += n; if (!opt.vegas) score = Math.max(0, score); MG.setScore(score); }
  // move cards[from w, j..end] to {kind:'tab'|'found', i}
  function doMove(w, dest, quiet) {
    const src = pileOf(w), moving = src.splice(w.j);
    const dp = dest.kind === 'found' ? found[dest.i] : tab[dest.i]; dp.push(...moving); moves++;
    const toF = dest.kind === 'found'; moving.forEach((c, n) => { c.fly = { x0: c.x, y0: c.y, t: -n * .025, dur: toF ? .36 : .22 + Math.min(.12, Math.hypot(c.x - colX(dest.i), c.y - tabY) / 3000), arc: toF ? 1 : .25, spin: toF ? rnd(-.25, .25) : 0, land: toF ? dest.i : -1 }; });
    if (toF) { addScore(opt.vegas ? 5 : 10); snd.found(found.reduce((a, p) => a + p.length, 0)); }
    else { snd.place(); if (w.kind === 'waste' && !opt.vegas) addScore(5); if (w.kind === 'found') addScore(opt.vegas ? -5 : -15); }
    if (w.kind === 'tab' && src.length && !top(src).up) { top(src).up = true; top(src).flip = 1; if (!opt.vegas) addScore(5); setTimeout(snd.flip, 90); }
    hint = null; info(); checkAuto(); checkWin(); if (!quiet) noSafe = false; safeT = .38;
  }
  function landFx(i) { const f = slotPos('found', i); MG.parts.burst(f.x + cw / 2, f.y + ch / 2, 10, ['#fff', '#ffd75a', '#fff3a0'], 140, { shape: 3, life: .55 }); AU.knock(520, .12); }
  function safeMove() { // Aces and 2s are always safe: they glide to the foundations by themselves
    const tops = []; if (waste.length) tops.push({ kind: 'waste', j: waste.length - 1 }); for (let i = 0; i < 7; i++) if (tab[i].length) tops.push({ kind: 'tab', i, j: tab[i].length - 1 });
    for (const w of tops) { const c = pileOf(w)[w.j]; if (!c.up || c.r > 2) continue; for (let f = 0; f < 4; f++) if (canFound(c, f)) { snapshot(); doMove(w, { kind: 'found', i: f }, true); return true; } }
    return false;
  }
  function tryMove(w, dest) { const src = pileOf(w), c = src[w.j]; if (dest.kind === 'found') { if (w.j !== src.length - 1 || !canFound(c, dest.i)) return false; } else if (!canTab(c, dest.i)) return false; snapshot(); doMove(w, dest); return true; }
  function drawStock() {
    if (!stock.length) {
      if (!waste.length) return;
      const limit = opt.vegas ? (opt.draw === 3 ? 2 : 0) : 99; if (passes >= limit) { say(opt.vegas ? 'Vegas mein aur baar nahi palat sakte' : ''); snd.no(); return; }
      snapshot(); passes++; stock = waste.reverse(); waste = []; stock.forEach(c => { c.up = false; }); if (!opt.vegas && opt.draw === 1) addScore(-50); snd.shuffle(); moves++; info(); return;
    }
    snapshot(); const n = Math.min(opt.draw, stock.length); for (let k = 0; k < n; k++) { const c = stock.pop(); c.up = true; c.flip = 1; c.fly = { x0: c.x, y0: c.y, t: -k * .05, dur: .22, arc: .15, spin: 0, land: -1 }; waste.push(c); } snd.flip(); moves++; hint = null; info(); checkAuto(); noSafe = false; safeT = .38;
  }
  function bestDest(w, preferFound) { // where a tap sends the card
    const src = pileOf(w), c = src[w.j], single = w.j === src.length - 1; let fdest = null;
    if (single && w.kind !== 'found') for (let i = 0; i < 4; i++) if (canFound(c, i)) { fdest = { kind: 'found', i }; break; }
    if (preferFound) return fdest;
    let best = null, bs = -1;
    for (let i = 0; i < 7; i++) { if (w.kind === 'tab' && w.i === i) continue; if (!canTab(c, i)) continue;
      let s = tab[i].length ? 10 : 2; if (w.kind === 'tab' && w.j > 0 && !tab[w.i][w.j - 1].up) s += 20; if (w.kind === 'tab' && w.j === 0 && c.r === 13 && !tab[i].length) s = -1; if (s > bs) { bs = s; best = { kind: 'tab', i }; } }
    if (fdest && (bs < 20 || w.kind === 'waste')) return fdest; // foundation first, unless a tableau move would uncover a hidden card
    return best && bs >= 0 ? best : fdest || null;
  }
  function findHint() {
    for (let i = 0; i < 7; i++) { const p = tab[i]; if (!p.length) continue; const w = { kind: 'tab', i, j: p.length - 1 }; for (let f = 0; f < 4; f++) if (canFound(top(p), f)) return { w, dest: { kind: 'found', i: f } }; }
    if (waste.length) { const c = top(waste), w = { kind: 'waste', j: waste.length - 1 }; for (let f = 0; f < 4; f++) if (canFound(c, f)) return { w, dest: { kind: 'found', i: f } }; }
    for (let i = 0; i < 7; i++) { const p = tab[i]; const j = p.findIndex(c => c.up); if (j < 0) continue; if (j === 0 && p[0].r === 13) continue; for (let d = 0; d < 7; d++) if (d !== i && canTab(p[j], d) && (j > 0 || tab[d].length)) return { w: { kind: 'tab', i, j }, dest: { kind: 'tab', i: d } }; }
    if (waste.length) { const c = top(waste); for (let d = 0; d < 7; d++) if (canTab(c, d)) return { w: { kind: 'waste', j: waste.length - 1 }, dest: { kind: 'tab', i: d } }; }
    if (stock.length || waste.length) return { stock: true };
    return null;
  }
  function checkAuto() { autoOn = !stock.length && !waste.length && tab.every(p => p.every(c => c.up)) && found.reduce((a, p) => a + p.length, 0) < 52; if (autoOn && !autoSeen && !autoT) { autoSeen = true; autoStartT = 1.4; say('Sab patte khul gaye! AUTO shuru...'); SFX.good(); } }
  function autoStep() { for (let r = 1; r <= 13; r++) for (let i = 0; i < 7; i++) { const p = tab[i]; if (p.length && top(p).r === r) for (let f = 0; f < 4; f++) if (canFound(top(p), f)) { doMove({ kind: 'tab', i, j: p.length - 1 }, { kind: 'found', i: f }, true); return true; } } return false; }
  function checkWin() {
    if (won || found.reduce((a, p) => a + p.length, 0) < 52) return; won = true; autoOn = false;
    const bonus = opt.vegas ? 0 : Math.max(0, Math.round(2400 - time * 4)); addScore(bonus); info(); SFX.cheer();
    setTimeout(() => { MG.pop('JEET GAYE! MASHALLAH', '#ffd75a', 30); startCascade(bonus); }, 400);
  }
  function startCascade(bonus) { // the classic bouncing-cards win: cards leap off the foundations and bounce, leaving trails
    trailC = mkCanvas(W * DPR, H * DPR); const order = []; for (let r = 13; r >= 1; r--) for (let i = 0; i < 4; i++) { const c = found[i].find(k => k.r === r); if (c) order.push({ c, i }); }
    cascade = { list: order.map((o, n) => ({ c: o.c, x: slotPos('found', o.i).x, y: topY, vx: rnd(120, 260) * (Math.random() < .5 ? -1 : 1), vy: rnd(-200, 0), d: n * .12, done: false })), t: 0, bonus };
    MG.parts.confetti(140);
  }
  function endGame() { const sec = Math.round(time); MG.over({ win: true, stars: sec <= 240 ? 3 : sec <= 480 ? 2 : 1, title: 'Solitaire jeet liya!', sub: (opt.draw === 3 ? 'Draw 3' : 'Draw 1') + (opt.vegas ? ' · Vegas points' : ''), score, lines: [['Waqt', Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0')], ['Chaalein', moves], ['Waqt bonus', cascade ? cascade.bonus : 0], ['Sitare', sec <= 240 ? '4 min ke andar!' : sec <= 480 ? '3 sitare: 4 min' : '2 sitare: 8 min']], again: 'Naya khel', delay: 300 }); }
  function say(m) { if (!m) return; msg = m; msgT = 1.8; }

  /* ---------- update ---------- */
  function update(dt) {
    if (msgT > 0) msgT -= dt; if (phase !== 'play') return;
    if (!won && !cascade) { const s0 = Math.floor(time); time += dt; if (Math.floor(time) !== s0) info(); }
    if (dealT > 0) { dealT -= dt; }
    if (hintT > 0) { hintT -= dt; if (hintT <= 0) hint = null; }
    if (autoT > 0) { autoT -= dt; if (autoT <= 0) { if (autoStep()) autoT = .11; } }
    if (autoStartT > 0) { autoStartT -= dt; if (autoStartT <= 0 && autoOn && !autoT) { autoT = .01; autoOn = false; } }
    if (safeT > 0 && !drag) { safeT -= dt; if (safeT <= 0 && !noSafe && !autoT && !won && dealT <= 0) safeMove(); }
    if (drag) drag.tilt *= Math.exp(-dt * 6);
    targets(); const k = 1 - Math.exp(-dt * 16);
    for (const c of cards) { if (c.flip > 0) c.flip = Math.max(0, c.flip - dt * 4); if (c.d > 0) { const before = c.d; c.d -= dt; if (c.d <= 0 && before > 0) snd.deal(); continue; } if (drag && drag.cards.includes(c)) continue;
      if (c.fly) { const f = c.fly; f.t += dt; if (f.t < 0) continue; const q = Math.min(1, f.t / f.dur), e = ease(q), s = Math.sin(q * Math.PI); c.x = lerp(f.x0, c.tx, e); c.y = lerp(f.y0, c.ty, e) - s * f.arc * ch * .35; c.rot = s * f.spin; c.lift = s; if (q >= 1) { c.fly = null; c.rot = 0; c.lift = 0; c.x = c.tx; c.y = c.ty; if (f.land >= 0) landFx(f.land); } continue; }
      c.x += (c.tx - c.x) * k; c.y += (c.ty - c.y) * k; }
    if (cascade) { cascade.t += dt; let alive = 0; const g = trailC.getContext('2d');
      for (const q of cascade.list) { if (q.done) continue; alive++; if (cascade.t < q.d) continue; q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
        if (q.y + ch > H - MG.bottom) { q.y = H - MG.bottom - ch; q.vy *= -.72; if (Math.abs(q.vy) > 120) AU.knock(rnd(300, 500), .12); }
        if (q.x < -cw || q.x > W) q.done = true;
        g.setTransform(DPR, 0, 0, DPR, 0, 0); CARDS.draw(g, q.c, q.x, q.y, cw, ch, true); }
      if ((!alive || cascade.t > 9) && !cascade.ended) { cascade.ended = true; endGame(); } }
  }

  /* ---------- drawing ---------- */
  function renderBg() {
    const key = W + 'x' + H + ':' + DPR + ':' + opt.theme + ':' + cw; if (bgKey === key) return; bgKey = key;
    bgC = mkCanvas(W * DPR, H * DPR); const c = bgC.getContext('2d'); c.scale(DPR, DPR); const th = THEMES[opt.theme];
    let sd = 5; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, sc = FX.texScale();
    if (th.truck) { // polished planks with real grain
      const pw = W / 4; for (let i = 0; i < 4; i++) { const wd = FX.wood(pw * sc, H * sc, [[168, 100, 46], [150, 88, 40], [176, 108, 52], [158, 94, 44]][i], 3 + i * 7.1, { scale: sc, vertical: true }); c.drawImage(wd, i * pw, 0, pw, H); c.fillStyle = 'rgba(30,12,2,.55)'; c.fillRect(i * pw - 1, 0, 2, H); c.fillStyle = 'rgba(255,220,170,.12)'; c.fillRect(i * pw + 1, 0, 1, H); }
      const lg = c.createRadialGradient(W / 2, H * .35, 20, W / 2, H * .45, H * .8); lg.addColorStop(0, 'rgba(255,220,160,.18)'); lg.addColorStop(1, 'rgba(20,8,0,.55)'); c.fillStyle = lg; c.fillRect(0, 0, W, H);
      const tc = ['#ff2d55', '#ffd60a', '#22b46a', '#2d8cff', '#ff7a00', '#ff4fd8'], st = W / 16; for (const yy of [H - MG.bottom - 8]) for (let i = 0; i < 16; i++) { c.fillStyle = tc[i % 6]; c.beginPath(); c.moveTo(i * st, yy); c.lineTo(i * st + st, yy); c.lineTo(i * st + st / 2, yy - st * .55); c.fill(); } }
    else { c.drawImage(FX.felt(W, H, hex(th.a), hex(th.b), 5 + opt.theme, { vig: .6 }), 0, 0, W, H); // woven baize with a stitched edge
      c.setLineDash([5, 4]); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.2; rr(c, 5, MG.top + 2, W - 10, H - MG.top - MG.bottom - 6, 14); c.stroke(); c.setLineDash([]); }
    const slot = (x, y, lab, suitI) => { c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, x + 1, y + 1, cw - 2, ch - 2, cw * .1); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.2; rr(c, x + 1.5, y + 2.5, cw - 3, ch - 3, cw * .1); c.stroke();
      if (suitI >= 0) { c.globalAlpha = .3; CARDS.suit(c, suitI, x + cw / 2, y + ch / 2, cw * .22, '#fff'); c.globalAlpha = 1; } else if (lab) txt(c, lab, x + cw / 2, y + ch / 2, cw * .32, 'rgba(255,255,255,.4)', 'center', 900, false); };
    for (let i = 0; i < 4; i++) slot(colX(i), topY, '', [0, 1, 2, 3][i]);
    slot(colX(6), topY, '↻'); slot(colX(5), topY, '');
    for (let i = 0; i < 7; i++) slot(colX(i), tabY, 'K');
  }
  function cardImg(c, card, x, y, lift = 0, rot = 0) {
    if (lift || rot) { const s = 1 + lift * .05; c.save(); c.translate(x + cw / 2, y + ch / 2); c.rotate(rot); c.scale(s, s); c.translate(-x - cw / 2, -y - ch / 2); CARDS.shadow(c, x, y, cw, ch, lift); cardImg(c, card, x, y); c.restore(); return; }
    if (card.flip > 0) { const k = Math.abs(Math.cos(card.flip * Math.PI)); c.save(); c.translate(x + cw / 2, y); c.scale(Math.max(.05, k), 1); CARDS.draw(c, card, -cw / 2, 0, cw, ch, card.flip < .5 ? card.up : !card.up, opt.back); c.restore(); }
    else CARDS.draw(c, card, x, y, cw, ch, card.up, opt.back);
  }
  function draw(c, t) {
    if (!opt) loadOpt(); renderBg(); c.drawImage(bgC, 0, 0, W, H);
    if (phase === 'setup') return drawSetup(c, t);
    if (cascade) { c.drawImage(trailC, 0, 0, W, H); for (const q of cascade.list) if (cascade.t < q.d) CARDS.draw(c, q.c, q.x, q.y, cw, ch, true); return; }
    const order = []; stock.forEach(k => order.push(k)); waste.forEach(k => order.push(k)); found.forEach(p => p.forEach(k => order.push(k))); tab.forEach(p => p.forEach(k => order.push(k)));
    const moving = order.filter(k => k.d <= 0 && (k.fly || Math.hypot(k.x - k.tx, k.y - k.ty) > 3) && !(drag && drag.cards.includes(k)));
    const shadowed = new Set(); tab.forEach(p => p.forEach(k => shadowed.add(k))); [stock, waste].concat(found).forEach(p => { if (p.length) shadowed.add(top(p)); }); if (waste.length > 1 && opt.draw === 3) waste.slice(-3).forEach(k => shadowed.add(k));
    for (const k of order) { if (moving.includes(k) || (drag && drag.cards.includes(k))) continue; if (k.d > 0) continue; if (shadowed.has(k)) CARDS.shadow(c, k.x, k.y, cw, ch, 0); cardImg(c, k, k.x, k.y); }
    for (const k of order) if (k.d > 0) { const sp = slotPos('stock'); CARDS.draw(c, k, sp.x, sp.y, cw, ch, false, opt.back); }
    for (const k of moving) cardImg(c, k, k.x, k.y, Math.max(.25, k.lift || 0), k.rot || 0);
    if (stock.length) { const sp = slotPos('stock'); c.fillStyle = 'rgba(0,0,0,.55)'; rr(c, sp.x + cw - 22, sp.y + ch - 16, 20, 14, 7); c.fill(); txt(c, String(stock.length), sp.x + cw - 12, sp.y + ch - 9, 9, '#fff', 'center', 900, false); }
    if (hint && hintT > 0) { const k = .5 + .5 * Math.sin(t * 10); c.strokeStyle = `rgba(255,225,77,${.6 + .4 * k})`; c.lineWidth = 3.5;
      if (hint.stock) { const sp = slotPos('stock'); rr(c, sp.x - 2, sp.y - 2, cw + 4, ch + 4, cw * .12); c.stroke(); }
      else { const src = pileOf(hint.w)[hint.w.j]; rr(c, src.x - 2, src.y - 2, cw + 4, ch + 4, cw * .12); c.stroke(); const d = hint.dest.kind === 'found' ? slotPos('found', hint.dest.i) : (tab[hint.dest.i].length ? { x: top(tab[hint.dest.i]).tx, y: top(tab[hint.dest.i]).ty } : slotPos('tab', hint.dest.i)); c.setLineDash([5, 4]); rr(c, d.x - 2, d.y - 2, cw + 4, ch + 4, cw * .12); c.stroke(); c.setLineDash([]); } }
    if (drag && drag.moved) { const tg = dropTarget(); if (tg) { const d = tg.kind === 'found' ? slotPos('found', tg.i) : (tab[tg.i].length ? { x: top(tab[tg.i]).tx, y: top(tab[tg.i]).ty } : slotPos('tab', tg.i)); c.fillStyle = 'rgba(125,255,138,.25)'; rr(c, d.x - 3, d.y - 3, cw + 6, ch + 6, cw * .12); c.fill(); c.strokeStyle = '#7dff8a'; c.lineWidth = 3; c.stroke(); }
      drag.cards.forEach((k, n) => cardImg(c, k, k.x, k.y, 1, drag.tilt)); }
    else if (drag) drag.cards.forEach(k => cardImg(c, k, k.x, k.y));
    // buttons
    const by = H - MG.bottom - 54, ids = ['sol_new', 'sol_undo', 'sol_hint', autoOn ? 'sol_auto' : 'sol_set'], labs = ['Naya', 'Undo', 'Hint', autoOn ? 'AUTO' : 'Settings'];
    const bw = (W - 16 - 18) / 4; ids.forEach((id, i) => UI.btn(c, id, 8 + i * (bw + 6), by, bw, 46, labs[i], id === 'sol_auto' ? { col: '#7dff8a', col2: '#1fbf5a', tc: '#062a12', px: 16 } : { ghost: true, px: 15, disabled: id === 'sol_undo' && !undo.length }));
    if (msgT > 0) { c.globalAlpha = Math.min(1, msgT * 3); c.font = font(14, 800); const w = Math.min(W - 20, c.measureText(msg).width + 30); c.fillStyle = 'rgba(0,0,0,.78)'; rr(c, W / 2 - w / 2, by - 44, w, 32, 16); c.fill(); txt(c, msg, W / 2, by - 28, 14, '#fff'); c.globalAlpha = 1; }
  }
  function drawSetup(c, t) {
    c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 0, W, H);
    const bw = Math.min(W - 32, 380), x = (W - bw) / 2; let y = MG.top + 10;
    // a little fan of cards in all four suits
    const fw = 60, fh = Math.round(fw * 1.42); [[1, 0], [13, 1], [12, 2], [11, 3]].forEach(([r, s], i) => { c.save(); c.translate(W / 2, y + fh + 40); c.rotate((i - 1.5) * .2 + Math.sin(t * 1.3) * .015); CARDS.draw(c, { r, s }, -fw / 2, -fh - 20, fw, fh, true); c.restore(); });
    c.save(); c.translate(W / 2 + 92, y + fh + 20); c.rotate(.25); CARDS.draw(c, { r: 1, s: 0 }, -fw / 2, -fh / 2 - 20, fw, fh, false, opt.back); c.restore();
    y += fh + 54;
    const row = (label, ids, labs, sel, h = 46) => { txt(c, label, W / 2, y, 13, 'rgba(255,255,255,.85)', 'center', 800); y += 12; const n = ids.length, w = (bw - (n - 1) * 6) / n; ids.forEach((id, i) => UI.btn(c, id, x + i * (w + 6), y, w, h, labs[i], { ghost: true, sel: sel === i, px: 14 })); y += h + 14; };
    row('Patte kaise nikalein?', ['o:draw:1', 'o:draw:3'], ['Draw 1 (aasaan)', 'Draw 3 (mushkil)'], opt.draw === 1 ? 0 : 1);
    row('Score', ['o:vegas:0', 'o:vegas:1'], ['Normal', 'Vegas points'], opt.vegas);
    row('Patton ke rang', ['o:four:1', 'o:four:0'], ['4 rang (aasaan)', '2 rang (classic)'], opt.four ? 0 : 1);
    row('Table', ['o:theme:0', 'o:theme:1', 'o:theme:2'], THEMES.map(th => th.n), opt.theme, 42);
    row('Patte ki peeth', ['o:back:0', 'o:back:1', 'o:back:2'], BACKS, opt.back, 42);
    UI.btn(c, 'sol_go', x, y + 2, bw, 56, 'SHURU KARO', { col: '#7dff8a', col2: '#1fbf5a', tc: '#062a12', px: 21 });
  }

  /* ---------- input ---------- */
  function cardAt(x, y) { // top-most card under the finger (with a little slack)
    const hitR = (k, sx = 0) => x >= k.tx - sx && x <= k.tx + cw + sx && y >= k.ty - sx && y <= k.ty + ch + sx;
    for (let i = 0; i < 7; i++) { const p = tab[i]; for (let j = p.length - 1; j >= 0; j--) { const k = p[j]; const nextY = j < p.length - 1 ? p[j + 1].ty : k.ty + ch; if (x >= k.tx - 3 && x <= k.tx + cw + 3 && y >= k.ty - 3 && y <= nextY + (j === p.length - 1 ? 8 : 0)) return k; } }
    if (waste.length && hitR(top(waste), 4)) return top(waste);
    for (let i = 0; i < 4; i++) if (found[i].length && hitR(top(found[i]), 4)) return top(found[i]);
    return null;
  }
  function dropTarget() {
    if (!drag) return null; const lead = drag.cards[0], cx = lead.x + cw / 2, cy = lead.y + ch * .3; let best = null, bd = cw * 1.1;
    const cand = []; for (let i = 0; i < 7; i++) cand.push({ kind: 'tab', i, p: tab[i].length ? { x: top(tab[i]).tx, y: top(tab[i]).ty } : slotPos('tab', i) }); if (drag.cards.length === 1) for (let i = 0; i < 4; i++) cand.push({ kind: 'found', i, p: slotPos('found', i) });
    for (const o of cand) { const ok = o.kind === 'found' ? canFound(lead, o.i) : (!(drag.w.kind === 'tab' && drag.w.i === o.i) && canTab(lead, o.i)); if (!ok) continue; const d = Math.hypot(o.p.x + cw / 2 - cx, o.p.y + ch * .3 - cy); if (d < bd) { bd = d; best = o; } }
    return best ? { kind: best.kind, i: best.i } : null;
  }
  function down(x, y, id) {
    if (phase !== 'play' || cascade || drag) return;
    const sp = slotPos('stock'); if (x >= sp.x - 4 && x <= sp.x + cw + 4 && y >= sp.y - 4 && y <= sp.y + ch + 4) { drawStock(); return; }
    const k = cardAt(x, y); if (!k || !k.up) { if (k && !k.up) snd.no(); return; }
    const w = where(k); if (!w || w.kind === 'stock') return;
    const pile = pileOf(w); if (w.kind !== 'tab' && w.j !== pile.length - 1) return;
    drag = { w, cards: pile.slice(w.j), x0: x, y0: y, id, moved: false, tilt: 0, lx: x, off: pile.slice(w.j).map(c => ({ dx: c.x - x, dy: c.y - y })) };
  }
  function move(x, y, id) { if (!drag || drag.id !== id) return; if (!drag.moved && Math.hypot(x - drag.x0, y - drag.y0) > 9) { drag.moved = true; AU.tone(500, .04, 'triangle', .1); } if (drag.moved) { drag.tilt = clamp(drag.tilt + (x - drag.lx) * .004, -.14, .14); drag.cards.forEach((c, n) => { c.x = x + drag.off[n].dx; c.y = y + drag.off[n].dy - 10; c.fly = null; }); } drag.lx = x; }
  function up(x, y, id) {
    if (!drag || drag.id !== id) return; const d = drag; drag = null;
    if (d.moved) { const tg = (() => { drag = d; const r = dropTarget(); drag = null; return r; })(); if (tg && tryMove(d.w, tg)) return; snd.no(); return; } // cards glide back by themselves
    // a tap: double tap sends to a foundation, a single tap to the best place
    const now = performance.now(), card = d.cards[0], dbl = lastTap && lastTap.c === card && now - lastTap.t < 380; lastTap = { c: card, t: now };
    const dest = bestDest(d.w, dbl) || bestDest(d.w, false);
    if (dest && tryMove(d.w, dest)) return;
    snd.no(); card.flip = 0; say('Yeh patta abhi kahin nahi ja sakta');
  }

  if (/test=1/.test(location.search)) window.__sol = {
    get s() { return phase === 'play' ? { stock: stock.length, waste: waste.map(c => c.r + 'shdc'[c.s]), found: found.map(p => p.length), tab: tab.map(p => p.map(c => (c.up ? '' : '#') + c.r + 'shdc'[c.s]).join(' ')), score, moves, auto: autoOn, won } : { phase }; },
    start(o) { Object.assign(opt, o || {}); newGame(); dealT = 0; cards.forEach(c => { c.d = 0; }); },
    pos(kind, i, j) { const p = kind === 'tab' ? tab[i] : kind === 'found' ? found[i] : kind === 'waste' ? waste : stock; const c = j === undefined ? top(p) : p[j]; return c ? { x: c.tx + cw / 2, y: c.ty + Math.min(ch / 2, 14) } : slotPos(kind, i); },
    nearWin() { // all cards up and sorted, ready for auto-complete
      found = [[], [], [], []]; tab = [[], [], [], [], [], [], []]; stock = []; waste = []; const bySuit = s => cards.filter(c => c.s === s).sort((a, b) => a.r - b.r);
      for (let s = 0; s < 4; s++) { const l = bySuit(s); found[s] = l.slice(0, 9); l.slice(9).reverse().forEach((c, n) => { c.up = true; tab[(s + n * 4) % 7].push(c); }); }
      tab.forEach(p => p.sort((a, b) => b.r - a.r)); checkAuto(); },
    hint() { return findHint(); }
  };
  MG.register({
    id: 'solitaire', name: 'Mushtari Solitaire', sub: 'Klondike patience, 4 suit', grad: ['#1f8a55', '#0b3a6a'],
    music: { bpm: 84, key: 'F', scale: MAJ, prog: [0, 4, 5, 3], arp: [0, 4, 7, 4, 2, 4, 7, 11], mel: [4, null, 2, 0, null, 2, 4, 7, null, 4], wave: 'sine', perc: false },
    howto: ['<b style="all:unset;color:#fff">♠ Hukum (kaala), ♣ Chiryi (kaala), <span style="color:#ff6f7f">♥ Paan (laal), ♦ Eent (laal)</span></b>. Solitaire mein laal patta kaale par, kaala laal par.', 'Neeche 7 line: patte ulte number mein lagao (K, Q, J, 10 ... A). Khaali line mein sirf Badshah (K) jaata hai.', 'Upar 4 ghar: har rang ka Ikka (A) se Badshah (K) tak. Sab 52 patte ghar mein = jeet!', 'Patta kheench ke chhoro, ya tap karo: khud sahi jagah jayega (do baar tap = ghar). Gaddi tap karo naye patte ke liye. Undo, Hint aur AUTO bhi hain.'],
    start, update, draw, resize() { layout(); }, down, move, up,
    onButton(id) {
      if (id === 'sol_go') { store.set('sol_setup', 1); return newGame(); }
      if (id.startsWith('o:')) { const [, k, v] = id.split(':'); opt[k] = +v; if (k === 'four') CARDS.setFour(opt.four); bgKey = null; saveOpt(); return; }
      if (phase !== 'play' || cascade) return;
      if (id === 'sol_new') { newGame(); return; }
      if (id === 'sol_set') { phase = 'setup'; return; }
      if (id === 'sol_undo') { const sn = undo.pop(); if (sn) { restore(sn); cards.forEach(k => { k.fly = null; k.rot = 0; k.lift = 0; }); noSafe = true; autoStartT = 0; snd.undo(); hint = null; checkAuto(); MG.setScore(score); info(); } return; }
      if (id === 'sol_hint') { const h = findHint(); if (h) { hint = h; hintT = 2.2; snd.hint(); if (h.stock) say('Gaddi se naya patta lo'); } else { say('Koi chaal nahi bachi. Undo ya Naya khel'); snd.no(); } return; }
      if (id === 'sol_auto') { autoT = .01; autoOn = false; autoStartT = 0; SFX.good(); }
    },
    preview(c, w, h, t) {
      const cw2 = Math.round(Math.min(w * .17, 34)), ch2 = Math.round(cw2 * 1.42), x0 = w * .1;
      for (let i = 0; i < 4; i++) { const cols = [[13, 0], [12, 1], [11, 3], [10, 2]]; for (let j = 0; j <= i; j++) CARDS.draw(c, { r: cols[i][0] - (i - j), s: j % 2 ? (i % 2 ? 0 : 1) : (i % 2 ? 1 : 0) }, x0 + i * (cw2 + 6), 26 + j * 12, cw2, ch2, j === i || j > 0, 1); }
      const k = (t * .6) % 1, fx = lerp(w * .9 - cw2, x0 + 3 * (cw2 + 6) + 40, Math.min(1, k * 1.6)), fy = lerp(h - ch2 - 8, 8, Math.min(1, k * 1.6)) + Math.sin(Math.min(1, k * 1.6) * Math.PI) * -20;
      CARDS.draw(c, { r: 1, s: 1 }, w - cw2 - 8, 8, cw2, ch2, true); CARDS.draw(c, { r: 1, s: 0 }, fx, fy, cw2, ch2, true);
    }
  });
})();
