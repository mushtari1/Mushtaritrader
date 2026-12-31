'use strict';
/* 10. Mushtari Rung (Court Piece): traditional 4-player trick-taking game, 2 teams of 2.
   You (bottom) and your partner (top) vs two computer players. 5 cards are dealt, the player to the dealer's
   right picks the trump (rung), then the rest are dealt. Follow suit; highest trump, else highest card of the
   led suit, wins. "Seedha": first team to 7 tricks wins the hand, 13 = court. "Sar": tricks pile up in the
   middle until one player wins two in a row. No betting, chips or money. */
(() => {
  const NAMES = ['Aap', 'Computer 1', 'Saathi', 'Computer 2'];
  const SUIT_ORDER = [0, 1, 3, 2];
  const val = c => c.r === 1 ? 14 : c.r;
  const nextP = i => (i + 3) % 4; // play goes to the right (counter-clockwise): S -> E -> N -> W
  const team = p => p % 2;
  let handWin = -1, phase, variant, target, dealer, chooser, trump, hands, trick, leader, turn, tricks, pile, lastWin, streakW, pts, played, actT, actFn, msg, msgT, handOver, cw, ch, flying, handNo, courtT, allSoFar, trickCards, sel;
  function start() { phase = 'setup'; variant = store.get('rung_var', 'seedha'); target = store.get('rung_target', 5); pts = [0, 0]; handNo = 0; dealer = rint(0, 3); MG.setInfo('Mushtari Rung: Court Piece'); layout(); msgT = 0; flying = []; }
  function layout() { cw = Math.min(62, Math.floor((W - 20) / 6.6)); ch = Math.round(cw * 1.42); }
  function info() { if (phase === 'setup') return; MG.setInfo(`Haath ${handNo}  ·  Points: Hum ${pts[0]} / Woh ${pts[1]}  ·  Target ${target}`); }
  function later(t, fn) { actT = t; actFn = fn; }
  function newHand() {
    handNo++; dealer = nextP(dealer); chooser = nextP(dealer); trump = -1; tricks = [0, 0]; pile = 0; lastWin = -1; streakW = -1; played = new Set(); trick = []; handOver = false; allSoFar = -1; trickCards = [];
    const deck = []; for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push({ r, s, x: W / 2, y: H * .45, rot: 0, up: false });
    shuffle(deck); hands = [[], [], [], []]; flying = [];
    let k = 0; for (let round = 0; round < 5; round++) for (let p = 0; p < 4; p++) { const c = deck[k++]; c.delay = (round * 4 + p) * .05; hands[p].push(c); }
    hands.rest = deck.slice(k);
    phase = 'deal5'; sortHand(0); info(); SFX.whoosh();
    later(1.3, () => { phase = 'trump'; if (chooser !== 0) later(1.1, () => setTrump(aiTrump(hands[chooser]))); });
  }
  function aiTrump(h) { let best = 0, bs = -1; for (let s = 0; s < 4; s++) { const cs = h.filter(c => c.s === s); const sc = cs.length * 3 + cs.reduce((a, c) => a + Math.max(0, val(c) - 10), 0) + Math.random(); if (sc > bs) { bs = sc; best = s; } } return best; }
  function setTrump(s) {
    trump = s; MG.pop('Rung: ' + CARDS.SUITNAME[s], CARDS.RED(s) ? '#ff6f8a' : '#ffffff', 28); SFX.good();
    const rest = hands.rest; let k = 0; for (let round = 0; round < 8; round++) for (let p = 0; p < 4; p++) { const c = rest[k++]; c.delay = (round * 4 + p) * .03; c.x = W / 2; c.y = H * .45; hands[p].push(c); }
    phase = 'deal8'; sortHand(0); SFX.whoosh();
    later(1.4, () => { phase = 'play'; leader = chooser; turn = leader; trick = []; prompt(); });
  }
  function sortHand(p) { hands[p].sort((a, b) => SUIT_ORDER.indexOf(a.s) - SUIT_ORDER.indexOf(b.s) || val(b) - val(a)); if (trump >= 0 && p === 0) hands[p].sort((a, b) => (a.s === trump ? -1 : 0) - (b.s === trump ? -1 : 0) || SUIT_ORDER.indexOf(a.s) - SUIT_ORDER.indexOf(b.s) || val(b) - val(a)); }
  function legal(p) { const h = hands[p]; if (!trick.length) return h.slice(); const ls = trick[0].c.s, f = h.filter(c => c.s === ls); return f.length ? f : h.slice(); }
  function winnerOf(tr) { let w = tr[0]; for (const t of tr.slice(1)) { if (t.c.s === w.c.s && val(t.c) > val(w.c)) w = t; else if (t.c.s === trump && w.c.s !== trump) w = t; } return w; }
  function prompt() { if (turn !== 0) later(rnd(.55, .9), () => playCard(turn, aiPlay(turn))); }
  function playCard(p, c) {
    const h = hands[p]; h.splice(h.indexOf(c), 1); c.up = true; trick.push({ p, c }); played.add(c.s * 20 + c.r); SFX.card(); AU.tone(300 + p * 40, .04, 'triangle', .1);
    if (p === 0) sortHand(0);
    if (trick.length === 4) { phase = 'trickEnd'; later(1.05, endTrick); } else { turn = nextP(turn); prompt(); }
  }
  function endTrick() {
    const w = winnerOf(trick), tm = team(w.p); trickCards = trick.map(t => t.c);
    trickCards.forEach(c => { c.tx = [W / 2, 30, W / 2, W - 30][w.p]; c.ty = [H, H * .45, 0, H * .45][w.p]; }); flying = trickCards; trick = [];
    if (variant === 'seedha') { tricks[tm]++; say(NAMES[w.p] + (w.p === 0 ? ' ne' : ' ne') + ' trick jeeti'); }
    else { pile++; if (streakW === w.p) { tricks[tm] += pile; say(NAMES[w.p] + ': SAR! ' + pile + ' tricks'); MG.pop('SAR! +' + pile, tm === 0 ? '#7dff8a' : '#ff8a7a', 26); pile = 0; streakW = -1; } else { streakW = w.p; say(NAMES[w.p] + ' ne trick jeeti (pile ' + pile + ')'); } }
    if (tm === 0) AU.tone(880, .12, 'triangle', .18); else AU.tone(330, .12, 'triangle', .15);
    if (allSoFar === -1) allSoFar = tm; else if (allSoFar !== tm) allSoFar = -2;
    const left = hands[0].length;
    if (variant === 'sar' && left === 0 && pile > 0) { tricks[tm] += pile; pile = 0; }
    // hand end checks
    let done = false, court = false, winT = -1;
    if (variant === 'seedha') {
      if (tricks[0] === 13 || tricks[1] === 13) { done = true; court = true; winT = tricks[0] === 13 ? 0 : 1; }
      else if ((tricks[0] >= 7 || tricks[1] >= 7) && allSoFar === -2) { done = true; winT = tricks[0] >= 7 ? 0 : 1; }
      else if ((tricks[0] >= 7 || tricks[1] >= 7) && left === 0) { done = true; winT = tricks[0] >= 7 ? 0 : 1; }
    } else if (left === 0) { done = true; winT = tricks[0] > tricks[1] ? 0 : 1; court = tricks[winT] === 13; }
    if (done) { later(.8, () => endHand(winT, court)); return; }
    phase = 'collect'; later(.5, () => { phase = 'play'; leader = w.p; turn = w.p; prompt(); });
    if (allSoFar >= 0 && tricks[allSoFar] >= 7 && variant === 'seedha') say((allSoFar === 0 ? 'Hum' : 'Woh') + ' 7 jeet gaye: COURT ki koshish!');
  }
  function endHand(winT, court) {
    const gain = court ? 3 : 1; pts[winT] += gain; handWin = winT; handOver = true; phase = 'handEnd';
    if (winT === 0) { MG.add(court ? 400 : 100); MG.add(tricks[0] * 10); if (court) { courtT = 2.5; SFX.win(); MG.parts.confetti(120); } else SFX.good(); } else SFX.bad();
    info();
    if (pts[0] >= target || pts[1] >= target) { const win = pts[0] >= target; if (win) MG.add(500); MG.over({ win, title: win ? 'Match jeet liya!' : 'Match haar gaye', sub: 'Mushtari Rung', lines: [['Hum (Aap + Saathi)', pts[0]], ['Woh (Computer 1 + 2)', pts[1]], ['Haath khele', handNo]], delay: 1800 }); }
  }
  function say(m) { msg = m; msgT = 1.8; }
  /* ---------- AI (signal-free): plays winners, ducks low, trumps when void ---------- */
  function isTop(card, p) { for (let v = 14; v > val(card); v--) { const r = v === 14 ? 1 : v; if (played.has(card.s * 20 + r)) continue; if (hands[p].some(c => c.s === card.s && c.r === r)) continue; return false; } return true; }
  function aiPlay(p) {
    const L = legal(p), low = arr => arr.reduce((a, b) => val(b) < val(a) ? b : a), high = arr => arr.reduce((a, b) => val(b) > val(a) ? b : a);
    if (!trick.length) {
      const nonT = L.filter(c => c.s !== trump), win = nonT.filter(c => isTop(c, p));
      if (win.length) return high(win);
      const tw = L.filter(c => c.s === trump && isTop(c, p)); if (tw.length && L.filter(c => c.s === trump).length >= 3) return high(tw);
      if (nonT.length) { const bySuit = {}; nonT.forEach(c => (bySuit[c.s] = bySuit[c.s] || []).push(c)); const longest = Object.values(bySuit).sort((a, b) => b.length - a.length)[0]; return low(longest); }
      return low(L);
    }
    const w = winnerOf(trick), partnerWin = team(w.p) === team(p), ls = trick[0].c.s, last = trick.length === 3;
    const beats = c => { const t2 = trick.concat([{ p, c }]); return winnerOf(t2).p === p; };
    const following = L[0].s === ls && L.some(c => c.s === ls);
    if (following) {
      if (partnerWin && (last || isTop(w.c, p) || w.c.s === trump)) return low(L);
      const bw = L.filter(beats); if (bw.length) { const tops = bw.filter(c => isTop(c, p)); return last ? low(bw) : (tops.length ? low(tops) : (trick.length === 1 ? low(L) : low(bw))); }
      return low(L);
    }
    // void in the led suit
    if (partnerWin && (last || isTop(w.c, p))) { const nonT = L.filter(c => c.s !== trump); return low(nonT.length ? nonT : L); }
    const tr = L.filter(c => c.s === trump && beats(c)); if (tr.length) return low(tr);
    const nonT = L.filter(c => c.s !== trump); return low(nonT.length ? nonT : L);
  }
  /* ---------- drawing ---------- */
  function seatPos(p) { const cy = H * .44; return [{ x: W / 2, y: H - MG.bottom - 40 }, { x: 34, y: cy }, { x: W / 2, y: MG.top + 52 }, { x: W - 34, y: cy }][p]; }
  function trickPos(p) { const cy = H * .44, d = cw * .78; return [{ x: W / 2, y: cy + d * .75 }, { x: W / 2 - d, y: cy }, { x: W / 2, y: cy - d * .75 }, { x: W / 2 + d, y: cy }][p]; }
  function handLayout() { const h = hands[0], n = h.length; if (!n) return []; const y = H - MG.bottom - ch - 18; const gap = Math.min(cw * .72, (W - 16 - cw) / Math.max(1, n - 1)); const x0 = (W - (cw + gap * (n - 1))) / 2; const L = phase === 'play' && turn === 0 ? legal(0) : null; return h.map((c, i) => ({ c, x: x0 + i * gap, y: y - (L && L.includes(c) ? 14 : 0), ok: !L || L.includes(c), w: gap })); }
  function update(dt) {
    if (phase === 'setup') return;
    if (msgT > 0) msgT -= dt; if (courtT > 0) courtT -= dt;
    if (actT > 0) { actT -= dt; if (actT <= 0 && actFn) { const f = actFn; actFn = null; f(); } }
    const k = Math.min(1, dt * 12);
    // other players' cards sit at their seats; trick cards move to the centre
    for (let p = 1; p < 4; p++) hands[p].forEach((c, i) => { if (c.delay > 0) { c.delay -= dt; return; } const s = seatPos(p); c.x = lerp(c.x, s.x, k); c.y = lerp(c.y, s.y, k); });
    handLayout().forEach(o => { const c = o.c; if (c.delay > 0) { c.delay -= dt; return; } c.x = lerp(c.x, o.x, k); c.y = lerp(c.y, o.y, k); });
    trick.forEach(t => { const q = trickPos(t.p); t.c.x = lerp(t.c.x, q.x - cw / 2, k); t.c.y = lerp(t.c.y, q.y - ch / 2, k); });
    flying.forEach(c => { c.x = lerp(c.x, c.tx - cw / 2, k * .6); c.y = lerp(c.y, c.ty - ch / 2, k * .6); });
  }
  function avatar(c, p, t) {
    const s = seatPos(p), act = phase === 'play' && turn === p, col = team(p) === 0 ? '#2fb47a' : '#e0284f';
    const ay = p === 2 ? s.y - 6 : s.y; const ax = p === 1 ? s.x : p === 3 ? s.x : s.x;
    if (act) { const k = .5 + .5 * Math.sin(t * 6); c.strokeStyle = `rgba(255,225,77,${.5 + k * .5})`; c.lineWidth = 3; c.beginPath(); c.arc(ax, ay, 25, 0, TAU); c.stroke(); }
    const g = c.createRadialGradient(ax - 6, ay - 6, 2, ax, ay, 22); g.addColorStop(0, shade(col, .4)); g.addColorStop(1, shade(col, -.3)); c.fillStyle = g; c.beginPath(); c.arc(ax, ay, 21, 0, TAU); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); txt(c, p === 2 ? 'S' : p === 1 ? 'C1' : 'C2', ax, ay + 1, 14, '#fff', 'center', 900);
    txt(c, NAMES[p], p === 2 ? ax : p === 1 ? ax - 18 : ax + 18, p === 2 ? ay + 34 : ay - 34, 11, '#fff', p === 1 ? 'left' : p === 3 ? 'right' : 'center', 800);
    if (p === chooser && trump >= 0) { c.fillStyle = '#ffd75a'; c.beginPath(); c.arc(ax + 17, ay - 15, 8, 0, TAU); c.fill(); txt(c, 'R', ax + 17, ay - 14.5, 10, '#3a1800', 'center', 900, false); }
  }
  function draw(c, t) {
    CARDS.felt(c, 0, 0, W, H, '#1b6a8a', '#08263a');
    // table ring
    c.strokeStyle = 'rgba(255,215,110,.25)'; c.lineWidth = 2; c.beginPath(); c.ellipse(W / 2, H * .44, W * .42, H * .2, 0, 0, TAU); c.stroke();
    if (phase === 'setup') return drawSetup(c, t);
    const bw = 30, bh = 42;
    // other players' hands (backs)
    for (let p = 1; p < 4; p++) { const h = hands[p], s = seatPos(p); const n = h.length; h.forEach((cd, i) => { if (cd.delay > 0) return; const off = (i - (n - 1) / 2) * 6; c.save(); if (p === 2) { c.translate(cd.x + off - bw / 2 + 50, cd.y - bh / 2); } else { c.translate(cd.x - bw / 2 + (p === 1 ? 26 : -26), cd.y + off * .9 - bh / 2 + 4); } CARDS.draw(c, cd, 0, 0, bw, bh, false); c.restore(); }); }
    for (let p = 1; p < 4; p++) avatar(c, p, t);
    // pile / trick in the middle
    if (variant === 'sar' && pile > 0) { const px = W - 112, py = MG.top + 150; c.fillStyle = 'rgba(0,0,0,.4)'; rr(c, px, py, 102, 40, 12); c.fill(); for (let i = 0; i < Math.min(pile, 5); i++) CARDS.draw(c, { r: 1, s: 0 }, px + 8 + i * 2, py + 6 - i, 20, 28, false); txt(c, 'Sar pile ' + pile, px + 64, py + 20, 12, '#ffd75a', 'center', 900); }
    trick.forEach(tk => CARDS.draw(c, tk.c, tk.c.x, tk.c.y, cw, ch, true));
    flying.forEach(cd => { const d = Math.hypot(cd.x + cw / 2 - cd.tx, cd.y + ch / 2 - cd.ty); if (d > 40) CARDS.draw(c, cd, cd.x, cd.y, cw * .8, ch * .8, true); });
    // your hand
    const hl = handLayout();
    hl.forEach(o => { const cd = o.c; if (cd.delay > 0) return; const faceUp = true; CARDS.draw(c, cd, cd.x, cd.y, cw, ch, faceUp); if (!o.ok) { c.fillStyle = 'rgba(10,20,40,.42)'; rr(c, cd.x, cd.y, cw, ch, 5); c.fill(); } if (cd.s === trump) { c.fillStyle = '#ffd75a'; c.fillRect(cd.x + 3, cd.y + ch - 5, Math.min(cw, o.w) - 6, 3); } });
    txt(c, 'Aap', W / 2, H - MG.bottom - 8, 11, phase === 'play' && turn === 0 ? '#ffe14d' : 'rgba(255,255,255,.8)', 'center', 900);
    // trump badge and team counters
    c.fillStyle = 'rgba(0,0,0,.4)'; rr(c, 10, MG.top + 96, 92, 46, 12); c.fill(); txt(c, 'RUNG', 56, MG.top + 106, 9, 'rgba(255,255,255,.7)', 'center', 900);
    if (trump >= 0) { c.fillStyle = '#fff'; c.beginPath(); c.arc(30, MG.top + 125, 11, 0, TAU); c.fill(); CARDS.suit(c, trump, 30, MG.top + 125, 7); txt(c, CARDS.SUITNAME[trump], 68, MG.top + 125, 12, '#fff', 'center', 900); } else txt(c, '?', 56, MG.top + 125, 16, '#ffd75a', 'center', 900);
    c.fillStyle = 'rgba(0,0,0,.4)'; rr(c, W - 112, MG.top + 96, 102, 46, 12); c.fill(); txt(c, 'TRICKS', W - 61, MG.top + 106, 9, 'rgba(255,255,255,.7)', 'center', 900);
    txt(c, 'Hum ' + tricks[0], W - 86, MG.top + 125, 13, '#7dff8a', 'center', 900); txt(c, 'Woh ' + tricks[1], W - 36, MG.top + 125, 13, '#ff8a7a', 'center', 900);
    // trump choice
    if (phase === 'trump' && chooser === 0) {
      c.fillStyle = 'rgba(0,0,0,.6)'; rr(c, 16, H * .21, W - 32, 150, 18); c.fill(); txt(c, 'Rung chuno (apne 5 patte dekh kar)', W / 2, H * .21 + 22, 14, '#ffe14d', 'center', 900);
      const bw2 = (W - 72) / 4; for (let s = 0; s < 4; s++) { const x = 28 + s * (bw2 + 5.3), y = H * .21 + 44; UI.btn(c, 't:' + s, x, y, bw2, 86, '', { ghost: true, r: 14 }); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + bw2 / 2, y + 34, 22, 0, TAU); c.fill(); CARDS.suit(c, s, x + bw2 / 2, y + 34, 14); txt(c, CARDS.SUITNAME[s], x + bw2 / 2, y + 70, 12, '#fff', 'center', 900); txt(c, hands[0].filter(k => k.s === s).length + ' patte', x + bw2 / 2, y + 96, 10, 'rgba(255,255,255,.7)', 'center', 700); }
    } else if (phase === 'trump') txt(c, NAMES[chooser] + ' rung chun raha hai...', W / 2, H * .44, 15, '#fff', 'center', 900);
    if (phase === 'play' && turn === 0 && !trick.length && hands[0].length === 13) txt(c, 'Aap ki baari: patta tap karo', W / 2, H * .44 + ch, 13, '#ffe14d', 'center', 900);
    else if (phase === 'play' && turn === 0) txt(c, 'Aap ki baari', W / 2, H - MG.bottom - ch - 46, 13, '#ffe14d', 'center', 900);
    if (msgT > 0 && msg) { c.globalAlpha = Math.min(1, msgT * 3); c.fillStyle = 'rgba(0,0,0,.6)'; rr(c, W / 2 - 140, H * .44 + ch * .95 + 18, 280, 30, 15); c.fill(); txt(c, msg, W / 2, H * .44 + ch * .95 + 33, 12, '#fff'); c.globalAlpha = 1; }
    if (phase === 'handEnd' && state === 'game') {
      c.fillStyle = 'rgba(0,0,0,.7)'; rr(c, 30, H * .3, W - 60, 190, 20); c.fill(); const won = handWin === 0;
      txt(c, courtT > 0 ? 'COURT!' : (won ? 'Haath jeet liya!' : 'Haath haar gaye'), W / 2, H * .3 + 34, 24, won ? '#7dff8a' : '#ff8a7a', 'center', 900);
      txt(c, `Tricks: Hum ${tricks[0]}  ·  Woh ${tricks[1]}`, W / 2, H * .3 + 70, 14, '#fff', 'center', 800);
      txt(c, `Match points: Hum ${pts[0]}  ·  Woh ${pts[1]}  (target ${target})`, W / 2, H * .3 + 96, 12, 'rgba(255,255,255,.8)', 'center', 700);
      UI.btn(c, 'next', W / 2 - 100, H * .3 + 120, 200, 52, 'Agla Haath', { col: '#7dff8a', col2: '#1fbf5a', tc: '#062a12', px: 18 });
    }
  }
  function drawSetup(c, t) {
    const y0 = MG.top + 20;
    for (let i = 0; i < 4; i++) { c.save(); c.translate(W / 2, y0 + 190); c.rotate((i - 1.5) * .22 + Math.sin(t * 1.4) * .02); CARDS.draw(c, { r: [1, 13, 12, 11][i], s: [0, 1, 3, 2][i] }, -38, -160, 76, 108, true); c.restore(); }
    txt(c, 'Mushtari Rung', W / 2, y0 + 220, 30, '#ffd75a', 'center', 900); txt(c, 'Court Piece: Aap + Saathi vs Computer', W / 2, y0 + 248, 13, 'rgba(255,255,255,.85)', 'center', 700);
    const bw = Math.min(W - 40, 360), x = (W - bw) / 2; let y = y0 + 276;
    txt(c, 'Tareeqa', W / 2, y, 13, 'rgba(255,255,255,.8)', 'center', 800); y += 12;
    UI.btn(c, 'v:seedha', x, y, bw / 2 - 5, 52, 'Seedha', { ghost: true, sel: variant === 'seedha', sub: '7 tricks = haath', px: 16 });
    UI.btn(c, 'v:sar', x + bw / 2 + 5, y, bw / 2 - 5, 52, 'Sar', { ghost: true, sel: variant === 'sar', sub: '2 lagataar = pile', px: 16 }); y += 70;
    txt(c, 'Match kitne points ka?', W / 2, y, 13, 'rgba(255,255,255,.8)', 'center', 800); y += 12;
    [3, 5, 7].forEach((n, i) => UI.btn(c, 'p:' + n, x + i * (bw / 3 + 2), y, bw / 3 - 4, 46, String(n), { ghost: true, sel: target === n, px: 18 })); y += 64;
    UI.btn(c, 'go', x, y, bw, 58, 'SHURU KARO', { col: '#7dff8a', col2: '#1fbf5a', tc: '#062a12', px: 22 });
    txt(c, 'Court = 13 tricks (3 points). Haath = 1 point.', W / 2, y + 80, 11, 'rgba(255,255,255,.6)', 'center', 700);
  }
  MG.register({
    id: 'rung', name: 'Mushtari Rung', sub: 'Court Piece, 2 vs 2', grad: ['#1b6a8a', '#2fb47a'],
    music: { bpm: 80, key: 'D', scale: KAFI, prog: [0, 3, 4, 3], arp: [0, null, 4, null, 7, null, 4, 2], mel: [4, 2, null, 0, 2, 4, null, 5, 4, null], wave: 'sine', perc: false },
    howto: ['Aap aur saamne wala Saathi ek team ho, do Computer doosri team.', 'Pehle 5 patte aate hain: jis ki baari ho woh RUNG (trump rang) chunta hai. Phir baaqi patte.', 'Jo rang chala ho wohi rang khelna zaroori hai. Na ho to koi bhi patta (rung se kaat sakte ho). Sab se bara rung, warna chale hue rang ka sab se bara patta trick jeetta hai.', 'Seedha: pehle 7 tricks = haath jeeta, 13 = COURT. Sar: lagataar 2 tricks jeeto to beech ki saari tricks aap ki.'],
    start, update, draw, resize() { layout(); },
    back() { if (phase !== 'setup' && state === 'game') { phase = 'setup'; actFn = null; MG.setInfo('Mushtari Rung: Court Piece'); return true; } return false; },
    onButton(id) {
      if (id === 'go') { store.set('rung_var', variant); store.set('rung_target', target); pts = [0, 0]; handNo = 0; MG.setScore(0); newHand(); return; }
      if (id.startsWith('v:')) { variant = id.slice(2); return; }
      if (id.startsWith('p:')) { target = +id.slice(2); return; }
      if (id.startsWith('t:') && phase === 'trump' && chooser === 0) { setTrump(+id.slice(2)); return; }
      if (id === 'next' && phase === 'handEnd' && !(pts[0] >= target || pts[1] >= target)) { newHand(); }
    },
    down(x, y) {
      if (phase !== 'play' || turn !== 0 || actFn) return; const hl = handLayout(); let hit = null;
      for (let i = hl.length - 1; i >= 0; i--) { const o = hl[i]; if (x >= o.x && x <= o.x + (i === hl.length - 1 ? cw : o.w) && y >= o.y - 10 && y <= o.y + ch) { hit = o; break; } }
      if (!hit || !hit.ok) { const alt = hl.filter(o => o.ok && x >= o.x - 4 && x <= o.x + cw + 4 && y >= o.y - 10 && y <= o.y + ch); if (alt.length) hit = alt.reduce((a, b) => Math.abs(b.x + cw / 2 - x) < Math.abs(a.x + cw / 2 - x) ? b : a); }
      if (!hit) return; if (!hit.ok) { say('Wohi rang khelo jo chala hai'); SFX.bad(); return; } playCard(0, hit.c);
    },
    preview(c, w, h, t) {
      const cx = w / 2, cy = h / 2 + 6, cw2 = 34, ch2 = 48;
      [[0, 1], [1, 13], [2, 12], [3, 11]].forEach(([p, r], i) => { const k = clamp((t * 1.2 - i * .3) % 3, 0, 1); const sx = [cx, 0, cx, w][p], sy = [h + 20, cy, -20, cy][p], tx = [cx, cx - 26, cx, cx + 26][p], ty = [cy + 16, cy, cy - 16, cy][p];
        const x = lerp(sx, tx, Math.min(1, k * 1.5)), y = lerp(sy, ty, Math.min(1, k * 1.5)); c.save(); c.translate(x, y); c.rotate((p - 1.5) * .15); CARDS.draw(c, { r, s: [1, 1, 1, 0][p] }, -cw2 / 2, -ch2 / 2, cw2, ch2, true); c.restore(); });
      c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, w - 62, 8, 54, 22, 11); c.fill(); CARDS.suit(c, 0, w - 48, 19, 7, '#fff'); txt(c, 'RUNG', w - 28, 19.5, 9, '#ffd75a', 'center', 900);
    }
  });
})();
