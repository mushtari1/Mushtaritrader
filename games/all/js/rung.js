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
  const LVLS = ['Aasaan', 'Theek', 'Mushkil'], MISTAKE = [[.25, .45], [.06, .2], [0, .05]]; // opponents' mistake rate band per level
  let lvl = store.get('rung_lvl', 1), oops = MISTAKE[1][0], fx = [], bgC = null, bgK = '', tscale = 1, auto = false, cutT = 0, lossRun = 0;
  let handWin = -1, phase, variant, target, dealer, chooser, trump, hands, trick, leader, turn, tricks, pile, lastWin, streakW, pts, played, actT, actFn, msg, msgT, handOver, cw, ch, flying, handNo, courtT, allSoFar, trickCards, sel;
  function start() { phase = 'setup'; variant = store.get('rung_var', 'seedha'); target = store.get('rung_target', 5); lvl = store.get('rung_lvl', 1); pts = [0, 0]; handNo = 0; dealer = rint(0, 3); MG.setInfo('Mushtari Rung: Court Piece'); layout(); msgT = 0; flying = []; fx = []; cutT = 0; lossRun = 0; oops = MISTAKE[lvl][0] + (MISTAKE[lvl][1] - MISTAKE[lvl][0]) * .3; }
  function layout() { cw = Math.min(62, Math.floor((W - 20) / 6.6)); ch = Math.round(cw * 1.42); }
  function info() { if (phase === 'setup') return; MG.setInfo(`Haath ${handNo}  ·  Points: Hum ${pts[0]} / Woh ${pts[1]}  ·  Target ${target}`); }
  function later(t, fn) { actT = t; actFn = fn; }
  function newHand() {
    handNo++; dealer = nextP(dealer); chooser = nextP(dealer); trump = -1; tricks = [0, 0]; pile = 0; lastWin = -1; streakW = -1; played = new Set(); trick = []; handOver = false; allSoFar = -1; trickCards = [];
    const deck = []; for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push({ r, s, x: W / 2, y: H * .45, rot: 0, up: false });
    shuffle(deck); hands = [[], [], [], []]; flying = [];
    let k = 0; for (let round = 0; round < 5; round++) for (let p = 0; p < 4; p++) { const c = deck[k++]; c.delay = (round * 4 + p) * .05; c.rot = rnd(-3, 3); hands[p].push(c); }
    hands.rest = deck.slice(k);
    phase = 'deal5'; sortHand(0); info(); SFX.whoosh();
    later(1.3, () => { phase = 'trump'; if (chooser !== 0 || auto) later(1.1, () => setTrump(aiTrump(hands[chooser]))); });
  }
  function aiTrump(h) { if (lvl === 0 && Math.random() < .4) return rint(0, 3); let best = 0, bs = -1; for (let s = 0; s < 4; s++) { const cs = h.filter(c => c.s === s); const sc = cs.length * 3 + cs.reduce((a, c) => a + Math.max(0, val(c) - 10), 0) + Math.random(); if (sc > bs) { bs = sc; best = s; } } return best; }
  function setTrump(s) {
    trump = s; MG.pop('Rung: ' + CARDS.SUITNAME[s], CARDS.RED(s) ? '#ff6f8a' : '#ffffff', 28); SFX.good();
    const rest = hands.rest; let k = 0; for (let round = 0; round < 8; round++) for (let p = 0; p < 4; p++) { const c = rest[k++]; c.delay = (round * 4 + p) * .03; c.x = W / 2; c.y = H * .45; c.rot = rnd(-3, 3); hands[p].push(c); }
    phase = 'deal8'; sortHand(0); SFX.whoosh();
    later(1.4, () => { phase = 'play'; leader = chooser; turn = leader; trick = []; prompt(); });
  }
  function sortHand(p) { hands[p].sort((a, b) => SUIT_ORDER.indexOf(a.s) - SUIT_ORDER.indexOf(b.s) || val(b) - val(a)); if (trump >= 0 && p === 0) hands[p].sort((a, b) => (a.s === trump ? -1 : 0) - (b.s === trump ? -1 : 0) || SUIT_ORDER.indexOf(a.s) - SUIT_ORDER.indexOf(b.s) || val(b) - val(a)); }
  function legal(p) { const h = hands[p]; if (!trick.length) return h.slice(); const ls = trick[0].c.s, f = h.filter(c => c.s === ls); return f.length ? f : h.slice(); }
  function winnerOf(tr) { let w = tr[0]; for (const t of tr.slice(1)) { if (t.c.s === w.c.s && val(t.c) > val(w.c)) w = t; else if (t.c.s === trump && w.c.s !== trump) w = t; } return w; }
  function prompt() { if (turn !== 0) later(rnd(.55, .9), () => playCard(turn, aiPlay(turn))); else if (auto) later(.2, () => playCard(0, aiPlay(0))); }
  function playCard(p, c) {
    const h = hands[p]; h.splice(h.indexOf(c), 1); c.up = true; c.trot = rnd(-.22, .22) + [0, -.35, .1, .35][p]; c.land = 1; trick.push({ p, c }); played.add(c.s * 20 + c.r); SFX.card(); AU.tone(300 + p * 40, .04, 'triangle', .1);
    if (trick.length > 1 && c.s === trump && trick[0].c.s !== trump && winnerOf(trick).p === p) { // a cut with the rung: shake, flash and sparks
      setTimeout(() => { if (phase === 'setup') return; const q = trickPos(p); MG.shake(7); MG.vibrate(40); cutT = 1; AU.noise(.18, .4, 900, .8, 'lowpass'); AU.tone(160, .2, 'sine', .35, 70); AU.tone(1320, .18, 'triangle', .12, 0, .05);
        MG.parts.burst(q.x, q.y, 22, ['#ffd75a', '#fff3a0', '#ffffff', CARDS.RED(trump) ? '#ff6f8a' : '#9ad0ff'], 260, { shape: 3, life: .7, drag: 2 }); fx.push({ t: 0, x: q.x, y: q.y - ch * .7, s: 'RUNG SE KATA!' }); }, 180); }
    if (p === 0) sortHand(0);
    if (trick.length === 4) { phase = 'trickEnd'; later(1.05, endTrick); } else { turn = nextP(turn); prompt(); }
  }
  function endTrick() {
    const w = winnerOf(trick), tm = team(w.p); trickCards = trick.map(t => t.c);
    { const q = trickPos(w.p); MG.parts.burst(q.x, q.y, 14, tm === 0 ? ['#7dff8a', '#fff', '#ffd75a'] : ['#ff8a7a', '#fff', '#ffb36b'], 180, { shape: 3, life: .6 }); }
    trickCards.forEach(c => { c.tx = [W / 2, 30, W / 2, W - 30][w.p]; c.ty = [H, H * .45, 0, H * .45][w.p]; }); flying = trickCards; trick = [];
    if (variant === 'seedha') { tricks[tm]++; say(NAMES[w.p] + ' ne trick jeeti'); if (tm === 0 && tricks[0] >= 5 && tricks[0] < 7) fx.push({ t: 0, x: W / 2, y: H * .44 - ch * 1.2, s: (7 - tricks[0]) + ' aur!', small: 1 }); }
    else { pile++; if (streakW === w.p) { tricks[tm] += pile; say(NAMES[w.p] + ': SAR! ' + pile + ' tricks'); MG.pop('SAR! +' + pile, tm === 0 ? '#7dff8a' : '#ff8a7a', 26); pile = 0; streakW = -1; } else { streakW = w.p; say(NAMES[w.p] + ' ne trick jeeti (pile ' + pile + ')'); } }
    if (tm === 0) AU.tone(880, .12, 'triangle', .18); else AU.tone(330, .12, 'triangle', .15);
    if (allSoFar === -1) allSoFar = tm; else if (allSoFar !== tm) allSoFar = -2;
    const left = hands[0].length;
    if (variant === 'sar' && left === 0 && pile > 0) { tricks[tm] += pile; pile = 0; }
    if (variant === 'sar' && streakW === -1 && tricks[tm] > 0 && pile === 0) MG.shake(4);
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
    // smoother difficulty: the computers make a few more slips after you lose, a few less after you win (inside the level's band)
    const band = MISTAKE[lvl]; lossRun = winT === 0 ? 0 : lossRun + 1; oops = clamp(oops + (winT === 0 ? -.05 : .04 + lossRun * .02), band[0], band[1]);
    if (winT === 0) { MG.add(court ? 400 : 100); MG.add(tricks[0] * 10); if (court) { courtT = 2.5; SFX.win(); MG.parts.confetti(120); MG.shake(10); fx.push({ t: 0, x: W / 2, y: H * .26, s: 'COURT!' }); } else SFX.good(); } else { SFX.bad(); if (court) MG.shake(10); }
    info();
    if (auto && !(pts[0] >= target || pts[1] >= target)) later(1, () => { if (phase === 'handEnd') newHand(); });
    if (pts[0] >= target || pts[1] >= target) { const win = pts[0] >= target; if (win) MG.add(500); const stars = win ? (pts[1] === 0 ? 3 : pts[1] <= target / 2 ? 2 : 1) + 0 : pts[0] === 0 ? 0 : pts[0] >= target - 1 ? 2 : 1;
      MG.over({ win, stars: Math.min(3, stars), title: win ? 'Match jeet liya!' : 'Match haar gaye', sub: 'Mushtari Rung', lines: [['Hum (Aap + Saathi)', pts[0]], ['Woh (Computer 1 + 2)', pts[1]], ['Haath khele', handNo], ['Computer', LVLS[lvl]]], delay: 1800 }); }
  }
  function say(m) { msg = m; msgT = 1.8; }
  /* ---------- AI (signal-free): plays winners, ducks low, trumps when void ---------- */
  function isTop(card, p) { for (let v = 14; v > val(card); v--) { const r = v === 14 ? 1 : v; if (played.has(card.s * 20 + r)) continue; if (hands[p].some(c => c.s === card.s && c.r === r)) continue; return false; } return true; }
  function aiPlay(p) {
    if (team(p) === 1 && Math.random() < oops) { const L0 = legal(p); return L0[Math.floor(Math.random() * L0.length)]; } // an honest slip, still a legal card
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
    dt *= tscale; for (const f of fx) f.t += dt / 1.3; fx = fx.filter(f => f.t < 1); cutT = Math.max(0, cutT - dt * 2.5);
    if (phase === 'setup') return;
    if (msgT > 0) msgT -= dt; if (courtT > 0) courtT -= dt;
    if (actT > 0) { actT -= dt; if (actT <= 0 && actFn) { const f = actFn; actFn = null; f(); } }
    const k = Math.min(1, dt * 12);
    // other players' cards sit at their seats; trick cards move to the centre
    for (let p = 1; p < 4; p++) hands[p].forEach((c, i) => { if (c.delay > 0) { c.delay -= dt; return; } const s = seatPos(p); c.x = lerp(c.x, s.x, k); c.y = lerp(c.y, s.y, k); });
    handLayout().forEach(o => { const c = o.c; if (c.delay > 0) { c.delay -= dt; return; } c.x = lerp(c.x, o.x, k); c.y = lerp(c.y, o.y, k); });
    trick.forEach(t => { const q = trickPos(t.p); t.c.x = lerp(t.c.x, q.x - cw / 2, k); t.c.y = lerp(t.c.y, q.y - ch / 2, k); t.c.rot = lerp(t.c.rot || 0, t.c.trot, k); if (Math.hypot(t.c.x - q.x + cw / 2, t.c.y - q.y + ch / 2) < 4 && t.c.land === 1) { t.c.land = .99; AU.knock(320, .1); } if (t.c.land < 1) t.c.land = Math.max(0, t.c.land - dt * 4); });
    flying.forEach(c => { c.x = lerp(c.x, c.tx - cw / 2, k * .6); c.y = lerp(c.y, c.ty - ch / 2, k * .6); c.rot = lerp(c.rot || 0, 0, k * .5); });
    for (const h of hands) h.forEach(c => { if (!(c.delay > 0) && c.rot) c.rot = lerp(c.rot, 0, k); });
  }
  function avatar(c, p, t) {
    const s = seatPos(p), act = phase === 'play' && turn === p, col = team(p) === 0 ? '#2fb47a' : '#e0284f';
    const ay = p === 2 ? s.y - 6 : s.y; const ax = p === 1 ? s.x : p === 3 ? s.x : s.x;
    if (act) { const k = .5 + .5 * Math.sin(t * 6); c.strokeStyle = `rgba(255,225,77,${.5 + k * .5})`; c.lineWidth = 3; c.beginPath(); c.arc(ax, ay, 25, 0, TAU); c.stroke(); }
    FX.drawShadow(c, ax - 21, ay - 21, 42, 42, 21, 6, .55, 0, 4);
    const rg = c.createLinearGradient(ax, ay - 24, ax, ay + 24); rg.addColorStop(0, '#fff2b0'); rg.addColorStop(.5, '#c8902a'); rg.addColorStop(1, '#7a4a10'); c.fillStyle = rg; c.beginPath(); c.arc(ax, ay, 24, 0, TAU); c.fill(); // brass ring
    const sp = FX.sphere(21, col); c.drawImage(sp.cv, ax - sp.S / 2, ay - sp.S / 2, sp.S, sp.S);
    txt(c, p === 2 ? 'S' : p === 1 ? 'C1' : 'C2', ax, ay + 1, 14, '#fff', 'center', 900);
    txt(c, NAMES[p], p === 2 ? ax : p === 1 ? ax - 18 : ax + 18, p === 2 ? ay + 34 : ay - 34, 11, '#fff', p === 1 ? 'left' : p === 3 ? 'right' : 'center', 800);
    if (p === chooser && trump >= 0) { c.fillStyle = '#ffd75a'; c.beginPath(); c.arc(ax + 17, ay - 15, 8, 0, TAU); c.fill(); txt(c, 'R', ax + 17, ay - 14.5, 10, '#3a1800', 'center', 900, false); }
  }
  function renderBg() {
    const key = W + 'x' + H + ':' + DPR + ':' + FX.hd(); if (bgK === key) return; bgK = key; bgC = mkCanvas(W * DPR, H * DPR); const c = bgC.getContext('2d'); c.scale(DPR, DPR);
    CARDS.felt(c, 0, 0, W, H, '#1d7090', '#071f30');
    const cx = W / 2, cy = H * .44, rx = W * .44, ry = H * .21; // inlaid wooden ring with a brass line, lit from above
    c.save(); c.beginPath(); c.ellipse(cx, cy, rx + 9, ry + 9, 0, 0, TAU); c.ellipse(cx, cy, rx - 3, ry - 3, 0, 0, TAU); c.clip('evenodd');
    const sc = FX.texScale(); c.drawImage(FX.wood(W * sc, H * .5 * sc, [120, 66, 30], 6.1, { scale: sc }), 0, cy - H * .25, W, H * .5);
    const lg = c.createLinearGradient(0, cy - ry, 0, cy + ry); lg.addColorStop(0, 'rgba(255,230,180,.3)'); lg.addColorStop(.5, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,.4)'); c.fillStyle = lg; c.fillRect(0, 0, W, H); c.restore();
    c.strokeStyle = '#d9a441'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(cx, cy, rx + 3, ry + 3, 0, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 3; c.beginPath(); c.ellipse(cx, cy, rx - 4, ry - 4, 0, 0, TAU); c.stroke();
    const sp = c.createRadialGradient(cx, cy - ry * .4, 10, cx, cy, rx * 1.1); sp.addColorStop(0, 'rgba(255,250,220,.12)'); sp.addColorStop(1, 'rgba(255,250,220,0)'); c.fillStyle = sp; c.fillRect(0, 0, W, H);
  }
  function glassPanel(c, x, y, w, h, r = 12) { FX.drawShadow(c, x, y, w, h, r, 6, .5, 0, 3); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(20,40,60,.72)'); g.addColorStop(1, 'rgba(5,15,25,.82)'); c.fillStyle = g; rr(c, x, y, w, h, r); c.fill(); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1; c.stroke(); c.fillStyle = 'rgba(255,255,255,.07)'; rr(c, x + 2, y + 2, w - 4, h * .45, r - 2); c.fill(); }
  function card(c, cd, x, y, w, h, up, rot = 0, lift = 0) { if (rot) { c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(rot); c.translate(-x - w / 2, -y - h / 2); } CARDS.shadow(c, x, y, w, h, lift); CARDS.draw(c, cd, x, y, w, h, up); if (rot) c.restore(); }
  function draw(c, t) {
    renderBg(); c.drawImage(bgC, 0, 0, W, H);
    if (cutT > 0) { c.fillStyle = `rgba(255,220,120,${cutT * .18})`; c.fillRect(0, 0, W, H); }
    if (phase === 'setup') return drawSetup(c, t);
    const bw = 30, bh = 42;
    // other players' hands (backs)
    for (let p = 1; p < 4; p++) { const h = hands[p], s = seatPos(p); const n = h.length; h.forEach((cd, i) => { if (cd.delay > 0) return; const off = (i - (n - 1) / 2) * 6; c.save(); if (p === 2) { c.translate(cd.x + off - bw / 2 + 50, cd.y - bh / 2); } else { c.translate(cd.x - bw / 2 + (p === 1 ? 26 : -26), cd.y + off * .9 - bh / 2 + 4); } CARDS.draw(c, cd, 0, 0, bw, bh, false); c.restore(); }); }
    for (let p = 1; p < 4; p++) avatar(c, p, t);
    // pile / trick in the middle
    if (variant === 'sar' && pile > 0) { const px = W - 112, py = MG.top + 150; c.fillStyle = 'rgba(0,0,0,.4)'; rr(c, px, py, 102, 40, 12); c.fill(); for (let i = 0; i < Math.min(pile, 5); i++) CARDS.draw(c, { r: 1, s: 0 }, px + 8 + i * 2, py + 6 - i, 20, 28, false); txt(c, 'Sar pile ' + pile, px + 64, py + 20, 12, '#ffd75a', 'center', 900); }
    trick.forEach(tk => { const l = tk.c.land || 0, s = 1 + l * .12; card(c, tk.c, tk.c.x - cw * (s - 1) / 2, tk.c.y - ch * (s - 1) / 2, cw * s, ch * s, true, tk.c.rot || 0, l); });
    flying.forEach(cd => { const d = Math.hypot(cd.x + cw / 2 - cd.tx, cd.y + ch / 2 - cd.ty); if (d > 40) card(c, cd, cd.x, cd.y, cw * .8, ch * .8, true, cd.rot || 0, .3); });
    // your hand
    const hl = handLayout();
    const myTurn = phase === 'play' && turn === 0;
    hl.forEach(o => { const cd = o.c; if (cd.delay > 0) return; if (myTurn && o.ok) { c.save(); c.globalAlpha = .45 + .25 * Math.sin(t * 5); c.strokeStyle = '#ffe14d'; c.lineWidth = 3; rr(c, cd.x - 1.5, cd.y - 1.5, cw + 3, ch + 3, cw * .12); c.stroke(); c.restore(); }
      card(c, cd, cd.x, cd.y, cw, ch, true, cd.rot || 0, myTurn && o.ok ? .35 : 0); if (!o.ok) { c.fillStyle = 'rgba(10,20,40,.42)'; rr(c, cd.x, cd.y, cw, ch, 5); c.fill(); } if (cd.s === trump) { c.fillStyle = '#ffd75a'; c.fillRect(cd.x + 3, cd.y + ch - 5, Math.min(cw, o.w) - 6, 3); } });
    txt(c, 'Aap', W / 2, H - MG.bottom - 8, 11, phase === 'play' && turn === 0 ? '#ffe14d' : 'rgba(255,255,255,.8)', 'center', 900);
    // trump badge and team counters
    glassPanel(c, 10, MG.top + 96, 92, 46); txt(c, 'RUNG', 56, MG.top + 106, 9, 'rgba(255,255,255,.7)', 'center', 900);
    if (trump >= 0) { const sp = FX.sphere(12, '#f4efe4'); c.drawImage(sp.cv, 30 - sp.S / 2, MG.top + 125 - sp.S / 2, sp.S, sp.S); CARDS.suit(c, trump, 30, MG.top + 125, 7); txt(c, CARDS.SUITNAME[trump], 68, MG.top + 125, 12, '#fff', 'center', 900); } else txt(c, '?', 56, MG.top + 125, 16, '#ffd75a', 'center', 900);
    glassPanel(c, W - 112, MG.top + 96, 102, 46); txt(c, 'TRICKS', W - 61, MG.top + 106, 9, 'rgba(255,255,255,.7)', 'center', 900);
    txt(c, 'Hum ' + tricks[0], W - 86, MG.top + 125, 13, '#7dff8a', 'center', 900); txt(c, 'Woh ' + tricks[1], W - 36, MG.top + 125, 13, '#ff8a7a', 'center', 900);
    // trump choice
    if (phase === 'trump' && chooser === 0) {
      glassPanel(c, 16, H * .21, W - 32, 150, 18); txt(c, 'Rung chuno (apne 5 patte dekh kar)', W / 2, H * .21 + 22, 14, '#ffe14d', 'center', 900);
      const bw2 = (W - 72) / 4; for (let s = 0; s < 4; s++) { const x = 28 + s * (bw2 + 5.3), y = H * .21 + 44; UI.btn(c, 't:' + s, x, y, bw2, 86, '', { ghost: true, r: 14 }); { const sp = FX.sphere(22, '#f4efe4'); c.drawImage(sp.cv, x + bw2 / 2 - sp.S / 2, y + 34 - sp.S / 2, sp.S, sp.S); } CARDS.suit(c, s, x + bw2 / 2, y + 34, 14); txt(c, CARDS.SUITNAME[s], x + bw2 / 2, y + 70, 12, '#fff', 'center', 900); txt(c, hands[0].filter(k => k.s === s).length + ' patte', x + bw2 / 2, y + 96, 10, 'rgba(255,255,255,.7)', 'center', 700); }
    } else if (phase === 'trump') txt(c, NAMES[chooser] + ' rung chun raha hai...', W / 2, H * .44, 15, '#fff', 'center', 900);
    if (phase === 'play' && turn === 0 && !trick.length && hands[0].length === 13) txt(c, 'Aap ki baari: patta tap karo', W / 2, H * .44 + ch, 13, '#ffe14d', 'center', 900);
    else if (phase === 'play' && turn === 0) txt(c, 'Aap ki baari', W / 2, H - MG.bottom - ch - 46, 13, '#ffe14d', 'center', 900);
    for (const f of fx) FX.popText(c, f.s, f.x, f.y, f.small ? 20 : 30, f.t, f.small ? ['#e8ffe8', '#7dff8a', '#22b04a'] : undefined, f.small ? '#063010' : undefined);
    if (msgT > 0 && msg) { c.globalAlpha = Math.min(1, msgT * 3); c.fillStyle = 'rgba(0,0,0,.6)'; rr(c, W / 2 - 140, H * .44 + ch * .95 + 18, 280, 30, 15); c.fill(); txt(c, msg, W / 2, H * .44 + ch * .95 + 33, 12, '#fff'); c.globalAlpha = 1; }
    if (phase === 'handEnd' && state === 'game') {
      glassPanel(c, 30, H * .3, W - 60, 190, 20); const won = handWin === 0;
      txt(c, courtT > 0 ? 'COURT!' : (won ? 'Haath jeet liya!' : 'Haath haar gaye'), W / 2, H * .3 + 34, 24, won ? '#7dff8a' : '#ff8a7a', 'center', 900);
      txt(c, `Tricks: Hum ${tricks[0]}  ·  Woh ${tricks[1]}`, W / 2, H * .3 + 70, 14, '#fff', 'center', 800);
      txt(c, `Match points: Hum ${pts[0]}  ·  Woh ${pts[1]}  (target ${target})`, W / 2, H * .3 + 96, 12, 'rgba(255,255,255,.8)', 'center', 700);
      UI.btn(c, 'next', W / 2 - 100, H * .3 + 120, 200, 52, 'Agla Haath', { col: '#7dff8a', col2: '#1fbf5a', tc: '#062a12', px: 18 });
    }
  }
  function drawSetup(c, t) {
    let y0 = MG.top + 20;
    for (let i = 0; i < 4; i++) { c.save(); c.translate(W / 2, y0 + 170); c.rotate((i - 1.5) * .22 + Math.sin(t * 1.4) * .02); CARDS.shadow(c, -38, -140, 76, 108, .5); CARDS.draw(c, { r: [1, 13, 12, 11][i], s: [0, 1, 3, 2][i] }, -38, -140, 76, 108, true); c.restore(); }
    y0 -= 20; txt(c, 'Mushtari Rung', W / 2, y0 + 220, 30, '#ffd75a', 'center', 900); txt(c, 'Court Piece: Aap + Saathi vs Computer', W / 2, y0 + 248, 13, 'rgba(255,255,255,.85)', 'center', 700);
    const bw = Math.min(W - 40, 360), x = (W - bw) / 2; let y = y0 + 276;
    txt(c, 'Tareeqa', W / 2, y, 13, 'rgba(255,255,255,.8)', 'center', 800); y += 12;
    UI.btn(c, 'v:seedha', x, y, bw / 2 - 5, 52, 'Seedha', { ghost: true, sel: variant === 'seedha', sub: '7 tricks = haath', px: 16 });
    UI.btn(c, 'v:sar', x + bw / 2 + 5, y, bw / 2 - 5, 52, 'Sar', { ghost: true, sel: variant === 'sar', sub: '2 lagataar = pile', px: 16 }); y += 70;
    txt(c, 'Match kitne points ka?', W / 2, y, 13, 'rgba(255,255,255,.8)', 'center', 800); y += 12;
    [3, 5, 7].forEach((n, i) => UI.btn(c, 'p:' + n, x + i * (bw / 3 + 2), y, bw / 3 - 4, 46, String(n), { ghost: true, sel: target === n, px: 18 })); y += 64;
    txt(c, 'Computer kitna tez?', W / 2, y, 13, 'rgba(255,255,255,.8)', 'center', 800); y += 12;
    LVLS.forEach((n, i) => UI.btn(c, 'l:' + i, x + i * (bw / 3 + 2), y, bw / 3 - 4, 46, n, { ghost: true, sel: lvl === i, px: 15 })); y += 64;
    UI.btn(c, 'go', x, y, bw, 58, 'SHURU KARO', { col: '#7dff8a', col2: '#1fbf5a', tc: '#062a12', px: 22 });
    txt(c, 'Court = 13 tricks (3 points). Haath = 1 point.', W / 2, y + 80, 11, 'rgba(255,255,255,.6)', 'center', 700);
  }
  if (/test=1/.test(location.search)) window.__rung = { s: () => ({ phase, turn, trump, chooser, tricks: tricks && tricks.slice(), pts: pts.slice(), handNo, oops, lvl }), autoplay(v, sp) { auto = !!v; tscale = sp || 1; if (auto && phase === 'trump' && chooser === 0) setTrump(aiTrump(hands[0])); if (auto && phase === 'play' && turn === 0 && !actFn) prompt(); },
    legalXY() { const hl = handLayout(); const o = hl.find(o => o.ok); return o ? { x: o.x + Math.min(o.w, cw) / 2, y: o.y + ch / 2 } : null; } };
  MG.register({
    id: 'rung', name: 'Mushtari Rung', sub: 'Court Piece, 2 vs 2', grad: ['#1b6a8a', '#2fb47a'],
    music: { bpm: 80, key: 'D', scale: KAFI, prog: [0, 3, 4, 3], arp: [0, null, 4, null, 7, null, 4, 2], mel: [4, 2, null, 0, 2, 4, null, 5, 4, null], wave: 'sine', perc: false },
    howto: ['Aap aur saamne wala Saathi ek team ho, do Computer doosri team.', 'Pehle 5 patte aate hain: jis ki baari ho woh RUNG (trump rang) chunta hai. Phir baaqi patte.', 'Jo rang chala ho wohi rang khelna zaroori hai. Na ho to koi bhi patta (rung se kaat sakte ho). Sab se bara rung, warna chale hue rang ka sab se bara patta trick jeetta hai.', 'Seedha: pehle 7 tricks = haath jeeta, 13 = COURT. Sar: lagataar 2 tricks jeeto to beech ki saari tricks aap ki.'],
    start, update, draw, resize() { layout(); },
    back() { if (phase !== 'setup' && state === 'game') { phase = 'setup'; actFn = null; MG.setInfo('Mushtari Rung: Court Piece'); return true; } return false; },
    onButton(id) {
      if (id.startsWith('l:')) { lvl = +id.slice(2); store.set('rung_lvl', lvl); oops = MISTAKE[lvl][0] + (MISTAKE[lvl][1] - MISTAKE[lvl][0]) * .3; return; }
      if (id === 'go') { store.set('rung_var', variant); store.set('rung_target', target); store.set('rung_lvl', lvl); pts = [0, 0]; handNo = 0; MG.setScore(0); newHand(); return; }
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
