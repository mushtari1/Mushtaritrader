'use strict';
/* 7. Ammi ka Kitchen: time-management cooking of 26 Pakistani dishes that unlock day by day.
   Controls (one rule everywhere): TAP something to pick it up, then TAP a glowing place to put it down.
   Dragging works too (press, drag, let go on the glowing place). Tapping a station that is busy does its
   job instead: chop / roll on the takhta, "HILAO!" / "PALTO!" on a pot, "SAJAO" on a finished dish.
   Coins are earned only by serving customers and are spent only on kitchen upgrades. No real money, no ads.
   Customers are cartoon people; women and girls always have their hair covered (hijab or dupatta). */
(() => {
  /* ---------------- data ---------------- */
  const STN = {
    ketli: { n: 'Patila', heat: true }, tawa: { n: 'Tawa', heat: true }, karahi: { n: 'Karahi', heat: true },
    degchi: { n: 'Degchi', heat: true }, tandoor: { n: 'Tandoor', heat: true }, board: { n: 'Takhta', heat: false }, jug: { n: 'Lassi Jug', heat: false }
  };
  const STN_ORDER = ['ketli', 'tawa', 'karahi', 'karahi2', 'degchi', 'tandoor', 'board', 'board2', 'jug'];
  // steps: {s: station, t: seconds (heat) | n: taps (work), v: verb shown, ev: prompt during cooking, at: when}
  const D = {
    chai: { n: 'Chai', day: 1, p: 8, raw: 'tea', steps: [{ s: 'ketli', t: 5, ev: 'HILAO', at: [.5] }] },
    anda: { n: 'Anda Fry', day: 1, p: 10, raw: 'egg', steps: [{ s: 'tawa', t: 4 }] },
    paratha: { n: 'Paratha', day: 1, p: 12, raw: 'dough', steps: [{ s: 'board', n: 4, v: 'BELO' }, { s: 'tawa', t: 4.5, ev: 'PALTO', at: [.5] }] },
    omelette: { n: 'Omelette', day: 2, p: 14, raw: 'egg', steps: [{ s: 'board', n: 3, v: 'KAATO' }, { s: 'tawa', t: 4, ev: 'PALTO', at: [.55] }] },
    doodhpatti: { n: 'Doodh Patti', day: 2, p: 10, raw: 'milk', steps: [{ s: 'ketli', t: 6.5, ev: 'HILAO', at: [.35, .7] }] },
    samosa: { n: 'Samosa', day: 3, p: 15, raw: 'potato', steps: [{ s: 'board', n: 4, v: 'BHARO' }, { s: 'karahi', t: 5 }] },
    pakora: { n: 'Pakora', day: 3, p: 14, raw: 'onion', steps: [{ s: 'board', n: 4, v: 'KAATO' }, { s: 'karahi', t: 4.5 }] },
    halwapuri: { n: 'Halwa Puri', day: 4, p: 22, raw: 'dough', steps: [{ s: 'board', n: 3, v: 'BELO' }, { s: 'karahi', t: 4 }, { s: 'garnish', n: 2, v: 'HALWA' }] },
    lassi: { n: 'Lassi', day: 4, p: 12, raw: 'yogurt', steps: [{ s: 'jug', n: 5, v: 'MILAO' }] },
    roti: { n: 'Roti', day: 5, p: 6, raw: 'dough', steps: [{ s: 'board', n: 3, v: 'BELO' }, { s: 'tandoor', t: 3.5 }] },
    seekh: { n: 'Seekh Kabab', day: 5, p: 20, raw: 'mince', steps: [{ s: 'board', n: 4, v: 'SEEKH' }, { s: 'tandoor', t: 5, ev: 'GHUMAO', at: [.5] }] },
    biryani: { n: 'Biryani', day: 6, p: 28, raw: 'rice', steps: [{ s: 'board', n: 3, v: 'KAATO' }, { s: 'degchi', t: 9, ev: 'HILAO', at: [.35, .7] }, { s: 'garnish', n: 2, v: 'SAJAO' }] },
    sharbat: { n: 'Gulab Sharbat', day: 6, p: 9, raw: 'rose', steps: [{ s: 'jug', n: 4, v: 'MILAO' }] },
    bunkabab: { n: 'Bun Kabab', day: 7, p: 16, raw: 'shami', steps: [{ s: 'tawa', t: 4, ev: 'PALTO', at: [.5] }, { s: 'board', n: 3, v: 'LAGAO' }] },
    rollparatha: { n: 'Roll Paratha', day: 7, p: 18, raw: 'chicken', steps: [{ s: 'tawa', t: 4.5, ev: 'HILAO', at: [.5] }, { s: 'board', n: 3, v: 'LAPETO' }] },
    tikka: { n: 'Chicken Tikka', day: 8, p: 24, raw: 'chicken', steps: [{ s: 'board', n: 3, v: 'MASALA' }, { s: 'tandoor', t: 5.5, ev: 'GHUMAO', at: [.5] }] },
    naan: { n: 'Naan', day: 8, p: 8, raw: 'dough', steps: [{ s: 'board', n: 3, v: 'BELO' }, { s: 'tandoor', t: 3.5 }, { s: 'garnish', n: 1, v: 'MAKKHAN' }] },
    karahi: { n: 'Chicken Karahi', day: 9, p: 30, raw: 'chicken', steps: [{ s: 'karahi', t: 7, ev: 'HILAO', at: [.3, .65] }, { s: 'garnish', n: 2, v: 'SAJAO' }] },
    kheer: { n: 'Kheer', day: 9, p: 16, raw: 'milk', steps: [{ s: 'degchi', t: 8, ev: 'HILAO', at: [.3, .6] }, { s: 'garnish', n: 2, v: 'MEWA' }] },
    nihari: { n: 'Nihari', day: 10, p: 30, raw: 'meat', steps: [{ s: 'degchi', t: 10, ev: 'HILAO', at: [.5] }, { s: 'garnish', n: 2, v: 'ADRAK' }] },
    chaat: { n: 'Chaat', day: 10, p: 14, raw: 'chana', steps: [{ s: 'board', n: 4, v: 'KAATO' }, { s: 'garnish', n: 2, v: 'CHUTNEY' }] },
    haleem: { n: 'Haleem', day: 11, p: 28, raw: 'lentil', steps: [{ s: 'degchi', t: 10, ev: 'GHOTO', at: [.3, .6] }, { s: 'garnish', n: 2, v: 'PYAAZ' }] },
    gulabjamun: { n: 'Gulab Jamun', day: 11, p: 16, raw: 'khoya', steps: [{ s: 'board', n: 3, v: 'GOLE' }, { s: 'karahi', t: 4.5 }] },
    daalchawal: { n: 'Daal Chawal', day: 12, p: 18, raw: 'daal', steps: [{ s: 'degchi', t: 7, ev: 'HILAO', at: [.5] }, { s: 'garnish', n: 1, v: 'TARKA' }] },
    golgappay: { n: 'Gol Gappay', day: 12, p: 15, raw: 'suji', steps: [{ s: 'karahi', t: 3.5 }, { s: 'garnish', n: 3, v: 'BHARO' }] },
    jalebi: { n: 'Jalebi', day: 13, p: 14, raw: 'batter', steps: [{ s: 'karahi', t: 4 }, { s: 'garnish', n: 2, v: 'SHEERA' }] }
  };
  const DK = Object.keys(D);
  const UPG = [
    { id: 'stove', n: 'Tez Chulha', d: 'Har cheez 20% jaldi pakti hai', cost: [60, 140, 240] },
    { id: 'board2', n: 'Doosra Takhta', d: 'Do takhte: do cheezein ek saath kaato/belo', cost: [90] },
    { id: 'karahi2', n: 'Doosri Karahi', d: 'Do karahiyan ek saath', cost: [150] },
    { id: 'autochai', n: 'Auto Chai', d: 'Chai ka order aate hi patila khud chai shuru kare', cost: [180] },
    { id: 'patience', n: 'Aaraam Kursi', d: 'Customer 25% zyada intezaar karte hain', cost: [100, 200] },
    { id: 'aanch', n: 'Dheemi Aanch', d: 'Pakne ke baad khana 4 second der se jalta hai', cost: [80] },
    { id: 'tray', n: 'Lamba Counter', d: 'Serving counter par ek aur jagah', cost: [70] }
  ];
  const DAYLEN = 120, BURN = 7;

  let day, coins, wallet, upg, timeLeft, stations, tray, custs, spawnT, served, lostC, msg, msgT, L, ended, flyC, menu, hand, press, streak, streakT, puffs, bannerT, sizzT, warnT, tut, bg, bgKey, chaiT;
  const lvl = id => upg[id] || 0;
  const speed = () => 1 + .2 * lvl('stove');
  const burnMax = () => BURN + (lvl('aanch') ? 4 : 0);
  const target = () => Math.round(55 + (day - 1) * 28 + Math.max(0, day - 8) * 10);

  /* ---------------- sounds (all WebAudio) ---------------- */
  const snd = {
    pick() { AU.tone(520, .07, 'triangle', .32, 820); AU.noise(.03, .12, 3000, 2); },
    place() { AU.knock(240, .38); AU.tone(660, .05, 'triangle', .12, 0, .03); },
    no() { AU.tone(200, .14, 'square', .1, 150); AU.tone(180, .16, 'triangle', .2, 140, .06); },
    chop() { AU.noise(.03, .5, 3200, 2.5); AU.knock(200 + Math.random() * 40, .35, .01); },
    roll() { AU.noise(.16, .22, 900, 1.2, 'bandpass', 0, 400); AU.tone(160, .12, 'sine', .18, 120); },
    stir() { AU.noise(.3, .25, 600, 1.6, 'bandpass', 0, 1600); AU.tone(330, .08, 'triangle', .14, 0, .05); AU.tone(420, .08, 'triangle', .12, 0, .15); },
    flip() { AU.noise(.12, .25, 1200, 1, 'bandpass', 0, 3000); AU.tone(300, .1, 'sine', .3, 160, .08); AU.noise(.25, .1, 6000, .6, 'highpass', .1); },
    ding() { AU.tone(1568, .25, 'sine', .3); AU.tone(2349, .35, 'sine', .16, 0, .09); AU.tone(784, .2, 'triangle', .12); },
    sizzle(v = .07) { AU.noise(rnd(.15, .35), v, rnd(5000, 7500), .7, 'highpass'); },
    bubble() { AU.tone(rnd(180, 260), .07, 'sine', .14, rnd(320, 420)); },
    slap() { AU.noise(.06, .4, 700, 1, 'lowpass'); AU.tone(140, .08, 'sine', .3, 80); },
    blend() { AU.noise(.22, .2, 1500, 3, 'bandpass', 0, 2400); AU.tone(220, .2, 'sawtooth', .05, 330); },
    sprinkle() { for (let i = 0; i < 5; i++) AU.tone(rnd(2500, 4200), .04, 'sine', .08, 0, i * .03); AU.noise(.12, .12, 7000, 1, 'highpass'); },
    trash() { AU.noise(.2, .35, 500, .8, 'lowpass'); AU.tone(330, .2, 'square', .06, 180); },
    bell() { AU.tone(1319, .5, 'sine', .22); AU.tone(1760, .5, 'sine', .14, 0, .12); },
    angry() { AU.tone(180, .25, 'sawtooth', .14, 120); AU.tone(150, .3, 'sawtooth', .12, 90, .2); },
    warn() { AU.tone(1100, .06, 'square', .08); AU.tone(1100, .06, 'square', .08, 0, .12); },
    burnt() { AU.noise(.5, .3, 400, .8, 'lowpass'); AU.tone(160, .4, 'sawtooth', .1, 70); },
    pour() { AU.noise(.35, .18, 1800, 2, 'bandpass', 0, 900); },
    buy() { SFX.coin(); AU.tone(2093, .25, 'triangle', .12, 0, .12); }
  };

  /* ---------------- day setup ---------------- */
  function pickMenu() {
    const un = DK.filter(k => D[k].day <= day), newest = un.filter(k => D[k].day === Math.min(day, 13));
    const size = day === 1 ? 3 : day === 2 ? 5 : 6;
    const rest = shuffle(un.filter(k => !newest.includes(k)));
    const m = newest.concat(rest).slice(0, size);
    return DK.filter(k => m.includes(k)); // keep the book order (breakfast, snacks, mains, sweets)
  }
  function buildStations() {
    const need = new Set(); menu.forEach(k => D[k].steps.forEach(s => { if (s.s !== 'garnish') need.add(s.s); }));
    stations = STN_ORDER.filter(t => { const base = t.replace('2', ''); if (!need.has(base)) return false; if (t === 'karahi2') return lvl('karahi2') > 0; if (t === 'board2') return lvl('board2') > 0; return true; })
      .map(t => ({ type: t.replace('2', ''), it: null, x: 0, y: 0, w: 0, h: 0, knife: 0, glow: 0 }));
  }
  function start() {
    day = store.get('kitchen_day', 1); wallet = store.get('kitchen_coins', 0); upg = store.get('kitchen_up', {});
    coins = 0; timeLeft = DAYLEN; stations = null; custs = [null, null, null]; spawnT = 1.2; served = 0; lostC = 0; msgT = 0; ended = false; flyC = []; hand = null; press = null; streak = 0; streakT = 0; puffs = []; bannerT = 3.2; sizzT = 0; warnT = 0; chaiT = 0;
    tut = day === 1 && !store.get('kitchen_tut', 0) ? 0 : -1;
    menu = pickMenu(); buildStations(); tray = Array(4 + lvl('tray')).fill(null);
    layout(); MG.setScore(0); info(); snd.bell();
  }
  function info() { MG.setInfo(`Din ${day}  ·  Coins ${coins}/${target()}  ·  ${Math.max(0, Math.ceil(timeLeft))}s`); }
  function say(m, s = 1.8) { msg = m; msgT = s; }

  /* ---------------- layout ---------------- */
  function layout() {
    const top = MG.top + 2, bot = H - MG.bottom - 6, avail = bot - top, gap = 8;
    const rows = Math.ceil(stations.length / 3), prow = Math.ceil(menu.length / 3);
    const custH = clamp(avail * .24, 128, 210), trayH = clamp(avail * .095, 62, 84), panH = clamp(avail * .085, 56, 78);
    const fixed = custH + trayH + panH * prow + gap * (4 + prow + rows) + 26;
    const stH = clamp((avail - fixed) / rows, 78, 168);
    const extra = Math.max(0, avail - fixed - stH * rows);
    L = { top, custY: top, custH: custH + extra * .4 };
    L.trayY = L.custY + L.custH + 4; L.trayH = trayH;
    L.hintY = L.trayY + trayH + gap + 10 + extra * .1; L.stY = L.hintY + 14; L.stH = stH; L.rows = rows;
    L.panY = L.stY + rows * (stH + gap) + 4 + extra * .25; L.panH = panH + Math.min(14, extra * .1);
    const n = stations.length, colW = (W - 16 - gap * 2) / 3;
    stations.forEach((s, i) => { const r = Math.floor(i / 3), inRow = Math.min(3, n - r * 3), off = (3 - inRow) * (colW + gap) / 2; s.x = 8 + off + (i % 3) * (colW + gap); s.y = L.stY + r * (stH + gap); s.w = colW; s.h = stH; });
    const tn = tray.length, binW = 50, tw = (W - 16 - binW - gap * tn) / tn;
    L.tray = tray.map((_, i) => ({ x: 8 + i * (tw + gap), y: L.trayY, w: tw, h: trayH }));
    L.bin = { x: W - 8 - binW, y: L.trayY + 4, w: binW, h: trayH - 4 };
    const pc = 3, pw = (W - 16 - gap * (pc - 1)) / pc;
    L.pan = menu.map((k, i) => ({ x: 8 + (i % pc) * (pw + gap), y: L.panY + Math.floor(i / pc) * (L.panH + gap), w: pw, h: L.panH }));
    L.cust = [0, 1, 2].map(i => ({ x: i * W / 3, y: L.custY, w: W / 3, h: L.custH }));
    bgKey = null;
  }

  /* ---------------- picking up and putting down ---------------- */
  function targetsFor(h) { // list of {kind, i}
    const out = [];
    if (h.src === 'tray' || (h.step >= D[h.dk].steps.length) || D[h.dk].steps[h.step].s === 'garnish') {
      if (h.src === 'tray') custs.forEach((c, i) => { if (c && !c.leaving && c.order.some((o, j) => o === h.dk && !c.got[j])) out.push({ kind: 'cust', i }); });
      tray.forEach((t, i) => { if (!t) out.push({ kind: 'tray', i }); });
    } else {
      const s = D[h.dk].steps[h.step].s; stations.forEach((st, i) => { if (st.type === s && !st.it) out.push({ kind: 'st', i }); });
    }
    if (h.src !== 'pantry') out.push({ kind: 'bin', i: 0 });
    return out;
  }
  const isTarget = (h, kind, i) => targetsFor(h).some(t => t.kind === kind && t.i === i);
  function newWork(dk, step) { const sp = D[dk].steps[step]; return { dk, step, p: 0, n: 0, state: STN[sp.s].heat ? 'cook' : 'work', ev: null, evi: 0, burnT: 0, wob: 0, flip: 0 }; }
  function pickFrom(h) { // h: {kind,i}; returns a hand, or null (and may do an action instead)
    if (h.kind === 'pan') { const dk = menu[h.i]; snd.pick(); return { src: 'pantry', dk, step: 0, i: h.i }; }
    if (h.kind === 'st') {
      const st = stations[h.i], it = st.it; if (!it) { say(STN[st.type].n + ' khaali hai'); return null; }
      if (it.state === 'burnt') { st.it = null; snd.trash(); say('Jal gaya tha: phenk diya'); smoke(st, 8); return null; }
      if (it.ev) { doEvent(st); return null; }
      if (it.state === 'work') { doWork(st); return null; }
      if (it.state === 'cook') { say('Abhi pak raha hai... ruko'); AU.tone(500, .05, 'sine', .12); return null; }
      if (it.state === 'ready') { st.it = null; snd.pick(); return { src: 'st', i: h.i, dk: it.dk, step: it.step + 1, keep: it }; }
    }
    if (h.kind === 'tray') {
      const t = tray[h.i]; if (!t) return null;
      if (t.garn > 0) { garnish(h.i); return null; }
      tray[h.i] = null; snd.pick(); return { src: 'tray', i: h.i, dk: t.dk, step: 99, keep: t };
    }
    if (h.kind === 'cust') { const c = custs[h.i]; if (c && !c.leaving) { const want = c.order.filter((o, j) => !c.got[j]).map(o => D[o].n).join(' + '); say('Order: ' + want); AU.tone(880, .06, 'sine', .14); } return null; }
    return null;
  }
  function putBack(h) {
    if (!h) return;
    if (h.src === 'st' && !stations[h.i].it) stations[h.i].it = h.keep;
    else if (h.src === 'tray' && !tray[h.i]) tray[h.i] = h.keep;
    else if (h.src !== 'pantry') { const j = tray.findIndex(x => !x); if (h.src === 'tray' && j >= 0) tray[j] = h.keep; }
    AU.tone(400, .06, 'triangle', .14, 300);
  }
  function placeAt(h, tg) { // returns true if placed
    if (!tg) return false;
    if (tg.kind === 'bin') { if (h.src === 'pantry') return false; snd.trash(); say('Dustbin mein daal diya'); const b = L.bin; MG.parts.burst(b.x + b.w / 2, b.y + 10, 8, ['#888', '#5a4a3a'], 120, { g: 300 }); return true; }
    if (!isTarget(h, tg.kind, tg.i)) return false;
    if (tg.kind === 'st') {
      const st = stations[tg.i]; st.it = newWork(h.dk, h.step); st.it.wob = 1; snd.place();
      if (st.type === 'tawa' || st.type === 'karahi') snd.sizzle(.18); else if (st.type === 'tandoor') snd.slap(); else if (st.type === 'ketli' || st.type === 'degchi') snd.pour();
      if (tut >= 0 && tut < 2) tut = 2;
      return true;
    }
    if (tg.kind === 'tray') { const sp = D[h.dk].steps[h.step]; tray[tg.i] = h.src === 'tray' ? h.keep : { dk: h.dk, garn: sp && sp.s === 'garnish' ? sp.n : 0, fresh: 1 }; snd.place(); AU.tone(1046, .08, 'sine', .2, 0, .05); return true; }
    if (tg.kind === 'cust') { serve(tg.i, h); return true; }
    return false;
  }
  function doWork(st) {
    const it = st.it, sp = D[it.dk].steps[it.step]; it.n++; it.p = it.n / sp.n; it.wob = 1; st.knife = 1;
    if (st.type === 'jug') snd.blend(); else if (sp.v === 'BELO' || sp.v === 'LAPETO' || sp.v === 'GOLE') snd.roll(); else snd.chop();
    const cx = st.x + st.w / 2, cy = st.y + st.h * .58;
    for (let i = 0; i < 5; i++) MG.parts.add({ x: cx + rnd(-18, 18), y: cy, vx: rnd(-100, 100), vy: rnd(-170, -60), g: 520, r: rnd(2, 4), col: pick(bitsCol(it.dk)), life: .5, shape: 1, spin: 8 });
    if (it.n >= sp.n) { it.state = 'ready'; it.p = 1; SFX.good(); say(D[it.dk].n + ': tayyar! Utha ke aage rakho', 1.4); }
  }
  function doEvent(st) {
    const it = st.it, ev = it.ev; it.ev = null; it.evi++; it.wob = 1;
    if (ev === 'PALTO' || ev === 'GHUMAO') { snd.flip(); it.flip = 1; } else snd.stir();
    MG.parts.burst(st.x + st.w / 2, st.y + st.h * .45, 6, ['#fff', '#ffe8a0'], 90, { life: .4, g: -40 });
    if (tut === 3) tut = 4;
  }
  function garnish(i) {
    const t = tray[i]; t.garn--; t.fresh = 1; snd.sprinkle(); const r = L.tray[i];
    MG.parts.burst(r.x + r.w / 2, r.y + r.h * .4, 10, ['#2fa84a', '#ffd23a', '#fff', '#e0142a'], 110, { g: 300, life: .6, shape: 1, spin: 6 });
    if (t.garn <= 0) { SFX.good(); say(D[t.dk].n + ' saj gaya! Ab customer ko do'); }
  }
  function serve(ci, h) {
    const c = custs[ci], j = c.order.findIndex((o, k) => o === h.dk && !c.got[k]); c.got[j] = true; c.bounce = 1;
    const x = L.cust[ci].x + L.cust[ci].w / 2, y = L.custY + L.custH * .55;
    if (!c.got.every(Boolean)) { snd.place(); AU.tone(1175, .1, 'sine', .2); MG.parts.burst(x, y - 40, 8, ['#ffd75a', '#fff'], 120, { shape: 3 }); say('Aur ' + c.order.filter((o, k) => !c.got[k]).map(o => D[o].n).join(' + ') + ' bhi!'); return; }
    const base = c.order.reduce((a, o) => a + D[o].p, 0), frac = c.pat / c.patMax, tip = Math.round(frac * 4 * c.order.length);
    if (streakT > 0) streak++; else streak = 1; streakT = 7;
    const combo = c.order.length > 1 ? 6 : 0, sb = streak > 1 ? (streak - 1) * 3 : 0, earned = base + tip + combo + sb;
    coins += earned; served++; MG.setScore(coins); c.leaving = true; c.happy = true; c.leaveT = 0; info();
    flyC.push({ x, y: y - 40, t: 0, n: earned }); SFX.coin(); AU.tone(1568, .3, 'triangle', .16, 0, .14);
    MG.pop('+' + earned + (tip ? ` (tip ${tip})` : ''), '#ffd75a', 24);
    if (combo) setTimeout(() => MG.pop('COMBO ORDER +' + combo, '#7dff8a', 22), 250);
    if (streak > 1) setTimeout(() => { MG.pop('JALDI JALDI x' + streak + '! +' + sb, '#5fd3ff', 24); SFX.combo(streak); }, 450);
    MG.parts.burst(x, y - 40, 18, ['#ffd75a', '#fff', '#ff9a1a'], 220, { shape: 3 });
    if (tut >= 0) { tut = -1; store.set('kitchen_tut', 1); }
  }

  /* ---------------- update ---------------- */
  function spawn() {
    const free = [0, 1, 2].filter(i => !custs[i]); if (!free.length) return;
    const i = pick(free), n = day >= 3 && Math.random() < Math.min(.4, .12 + day * .03) ? 2 : 1;
    let order = [pick(menu)]; if (n === 2) { const o2 = pick(menu.filter(k => k !== order[0])); if (o2) order.push(o2); }
    if (tut >= 0 && served === 0) order = [menu[0]];
    const pm = (Math.max(22, 40 - day * 1.4) + (order.length - 1) * 14 + (tut >= 0 ? 40 : 0)) * (1 + .25 * lvl('patience'));
    custs[i] = { k: rint(0, 7), order, got: order.map(() => false), pat: pm, patMax: pm, t: 0, leaving: false, leaveT: 0, bounce: 0 };
    snd.bell();
  }
  function update(dt) {
    if (msgT > 0) msgT -= dt; if (bannerT > 0) bannerT -= dt;
    for (const f of flyC) f.t += dt * 1.6; flyC = flyC.filter(f => f.t < 1);
    updPuffs(dt);
    if (ended) return;
    const sec = (timeLeft | 0) !== ((timeLeft - dt) | 0);
    timeLeft -= dt; if (sec) { info(); if (timeLeft <= 10 && timeLeft > 0) AU.tone(timeLeft < 4 ? 1200 : 900, .05, 'square', .07); }
    if (timeLeft <= 0) { endDay(); return; }
    if (streakT > 0) streakT -= dt;
    spawnT -= dt; if (spawnT <= 0 && timeLeft > 10) { spawn(); spawnT = Math.max(3.8, 8.5 - day * .35) * rnd(.8, 1.2) * (tut >= 0 ? 2 : 1); }
    custs.forEach((c, i) => { if (!c) return; c.t += dt; c.bounce = Math.max(0, c.bounce - dt * 3);
      if (c.leaving) { c.leaveT += dt; if (c.leaveT > 1) custs[i] = null; return; }
      c.pat -= dt; if (c.pat <= 0) { c.leaving = true; c.happy = false; c.leaveT = 0; lostC++; snd.angry(); streak = 0; say('Customer naraz ho kar chala gaya!'); } });
    // auto chai upgrade: the patila starts the chai by itself when someone orders it
    if (lvl('autochai')) { chaiT -= dt; if (chaiT <= 0) { chaiT = 1; const k = stations.find(s => s.type === 'ketli' && !s.it); if (k) { const isChai = o => o === 'chai' || o === 'doodhpatti'; const want = custs.find(c => c && !c.leaving && c.order.some((o, j) => isChai(o) && !c.got[j])); const have = stations.some(s => s.it && isChai(s.it.dk)) || tray.some(t => t && isChai(t.dk)) || (hand && isChai(hand.dk)); if (want && !have) { k.it = newWork(want.order.find(isChai), 0); snd.pour(); say('Auto Chai shuru!', 1); } } } }
    for (let si = 0; si < stations.length; si++) { const st = stations[si]; st.knife = Math.max(0, st.knife - dt * 6); st.glow = lerp(st.glow, hand && isTarget(hand, 'st', si) ? 1 : 0, Math.min(1, dt * 12));
      const it = st.it; if (!it) continue; it.wob = Math.max(0, it.wob - dt * 4); it.flip = Math.max(0, it.flip - dt * 2.5);
      if (!STN[st.type].heat) continue;
      const sp = D[it.dk].steps[it.step];
      if (it.state === 'cook') {
        if (it.ev) { it.evT = (it.evT || 0) + dt; continue; }
        it.p += dt * speed() / sp.t;
        if (sp.at && it.evi < sp.at.length && it.p >= sp.at[it.evi]) { it.ev = sp.ev; it.evT = 0; AU.tone(880, .07, 'square', .1); AU.tone(1175, .09, 'square', .09, 0, .08); if (tut === 2) tut = 3; }
        if (it.p >= 1) { it.p = 1; it.state = 'ready'; snd.ding(); }
        if (Math.random() < dt * 2.2) puffs.push({ x: st.x + st.w / 2 + rnd(-12, 12), y: st.y + st.h * .4, vx: rnd(-8, 8), vy: rnd(-40, -25), t: 0, life: rnd(1.1, 1.8), r: rnd(5, 9), col: '255,255,255', a: .45 });
      } else if (it.state === 'ready') { it.burnT += dt; const bm = burnMax();
        if (it.burnT > bm * .6) { warnT -= dt; if (warnT <= 0) { warnT = .9; snd.warn(); } if (Math.random() < dt * 4) puffs.push({ x: st.x + st.w / 2 + rnd(-12, 12), y: st.y + st.h * .4, vx: rnd(-6, 6), vy: rnd(-34, -20), t: 0, life: 1.4, r: rnd(6, 10), col: '90,80,70', a: .5 }); }
        if (it.burnT > bm) { it.state = 'burnt'; snd.burnt(); say('Arre! ' + D[it.dk].n + ' jal gaya. Tap karke phenko'); MG.shake(4); streak = 0; }
      } else if (it.state === 'burnt' && Math.random() < dt * 5) puffs.push({ x: st.x + st.w / 2 + rnd(-10, 10), y: st.y + st.h * .4, vx: rnd(-6, 6), vy: rnd(-40, -25), t: 0, life: 1.6, r: rnd(7, 12), col: '50,45,40', a: .6 });
      // little bits of life: sizzle for tawa/karahi, bubbles for pots, crackle for the tandoor
      if (it.state !== 'burnt') { sizzT -= dt; if (sizzT <= 0) { sizzT = rnd(.18, .35); if (st.type === 'tawa' || st.type === 'karahi') snd.sizzle(); else if (st.type === 'degchi' || st.type === 'ketli') snd.bubble(); else snd.sizzle(.04); } }
    }
    for (const t of tray) if (t && t.fresh) t.fresh = Math.max(0, t.fresh - dt * 3);
  }
  // steam over hot dishes: three soft wisps that curl upwards and fade (cold drinks and chaat have none)
  const COLD = new Set(['lassi', 'sharbat', 'chaat', 'golgappay']);
  function steam(c, x, y, s, t) {
    c.save(); c.lineCap = 'round';
    for (let k = 0; k < 3; k++) { const ph = ((t * .55 + k / 3) % 1), x0 = x + (k - 1) * s * .16, h = s * .55;
      c.globalAlpha = Math.sin(ph * Math.PI) * .42; c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(1.5, s * .05) * (1 - ph * .4);
      c.beginPath(); for (let j = 0; j <= 8; j++) { const q = j / 8, yy = y - ph * s * .2 - q * h, xx = x0 + Math.sin(q * 5 + t * 2.4 + k * 2) * s * .06 * (q + .3); j ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); }
    c.restore();
  }
  function smoke(st, n) { for (let i = 0; i < n; i++) puffs.push({ x: st.x + st.w / 2 + rnd(-14, 14), y: st.y + st.h * .45, vx: rnd(-20, 20), vy: rnd(-60, -30), t: 0, life: 1.2, r: rnd(6, 12), col: '60,55,50', a: .6 }); }
  function updPuffs(dt) { for (const p of puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 7; } puffs = puffs.filter(p => p.t < p.life); if (puffs.length > 120) puffs.splice(0, puffs.length - 120); }
  function endDay() {
    ended = true; hand = null; const win = coins >= target();
    wallet += coins; store.set('kitchen_coins', wallet);
    const nextNew = DK.filter(k => D[k].day === day + 1).map(k => D[k].n).join(', ');
    if (win) store.set('kitchen_day', day + 1);
    MG.over({ win, title: win ? 'Din mukammal!' : 'Waqt khatam', sub: win ? (nextNew ? 'Kal naya khana: ' + nextNew + '!' : 'Agla din aur mushkil!') : `Target ${target()} coins tha. Phir koshish karo!`, score: coins,
      lines: [['Din', day], ['Coins / Target', coins + ' / ' + target()], ['Khush customers', served], ['Naraz gaye', lostC], ['Batua (upgrades ke liye)', wallet + ' coins']], again: 'Dukaan, phir ' + (win ? 'Agla Din' : 'Phir Khelo'), againAct: 'shop', delay: 500 });
  }
  function shopHtml() {
    const rows = UPG.map(u => { const l = lvl(u.id), max = u.cost.length, cost = u.cost[l], can = l < max && wallet >= cost;
      return `<div style="display:flex;align-items:center;gap:8px;padding:8px 4px;border-bottom:1px solid rgba(255,255,255,.1);text-align:left"><div style="flex:1"><b>${u.n}</b> ${max > 1 ? `<span style="opacity:.7">(${l}/${max})</span>` : ''}<div style="font-size:11px;opacity:.8">${u.d}</div></div>${l >= max ? '<span style="color:#7dff8a;font-weight:900">LE LIYA</span>' : `<button class="pbtn ${can ? '' : 'off'}" data-a="buy:${u.id}">${cost} coins</button>`}</div>`; }).join('');
    return `<div class="pt">Ammi ki Dukaan</div><div class="ps">Batua: <b style="color:#ffd75a">${wallet} coins</b> (sirf khel ke coins, asli paise nahi)</div><div style="font-size:13px;margin:10px 0 4px">${rows}</div>
      <button class="bt go" data-a="again">Din ${store.get('kitchen_day', 1)} shuru karo</button><button class="bt" data-a="home">Home</button>`;
  }

  /* ---------------- art helpers ---------------- */
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  function mix(a, b, k) { const A = hex(a), B = hex(b); k = clamp(k, 0, 1); return `rgb(${Math.round(A[0] + (B[0] - A[0]) * k)},${Math.round(A[1] + (B[1] - A[1]) * k)},${Math.round(A[2] + (B[2] - A[2]) * k)})`; }
  const brown = (raw, done, p, burn) => burn > 0 ? mix(done.startsWith('#') ? done : '#888888', '#2a1a10', burn) : mix(raw, done, p);
  function ell(c, x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, TAU); c.fill(); }
  function circ(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(.1, r), 0, TAU); c.fill(); }
  function blob(c, x, y, r, col, seed = 0, sq = .8) { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 10; i++) { const a = i * TAU / 10, k = 1 + Math.sin(i * 2.3 + seed) * .14; c.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k * sq); } c.fill(); }
  function tri(c, x, y, s, col, rot = 0) { c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.beginPath(); c.moveTo(0, -s); c.lineTo(s, s * .7); c.lineTo(-s, s * .7); c.closePath(); c.fill(); c.strokeStyle = 'rgba(110,50,0,.45)'; c.lineWidth = 1; c.stroke(); c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(0, -s * .8); c.lineTo(s * .3, 0); c.lineTo(-s * .2, 0); c.fill(); c.restore(); }
  function spots(c, x, y, rx, ry, n, col, sz, seed = 1) { c.fillStyle = col; for (let i = 0; i < n; i++) { const a = i * 2.39996 + seed, r = Math.sqrt((i + .5) / n); c.beginPath(); c.arc(x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r, sz * (.6 + (i % 3) * .25), 0, TAU); c.fill(); } }
  function grains(c, x, y, rx, ry, n, cols, seed = 1) { for (let i = 0; i < n; i++) { const a = i * 2.39996 + seed, r = Math.sqrt((i + .5) / n); c.fillStyle = cols[i % cols.length]; c.save(); c.translate(x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r); c.rotate(a * 3); c.fillRect(-2.2, -.9, 4.4, 1.8); c.restore(); } }
  function plate(c, x, y, r) { ell(c, x + 1, y + r * .1 + 3, r, r * .42, 'rgba(0,0,0,.22)'); ell(c, x, y, r, r * .42, '#f4f6fb'); c.strokeStyle = '#2f6bd8'; c.lineWidth = Math.max(1.5, r * .06); c.beginPath(); c.ellipse(x, y, r * .86, r * .35, 0, 0, TAU); c.stroke(); ell(c, x, y + 1, r * .64, r * .25, '#e6eaf4'); }
  function bowl(c, x, y, r, fill, rim = '#f4f6fb') { // a white katori seen from the side, filled
    ell(c, x + 1, y + r * .55, r * .8, r * .2, 'rgba(0,0,0,.25)');
    c.fillStyle = rim; c.beginPath(); c.moveTo(x - r, y); c.quadraticCurveTo(x - r * .9, y + r * .7, x, y + r * .7); c.quadraticCurveTo(x + r * .9, y + r * .7, x + r, y); c.fill();
    c.strokeStyle = '#2f6bd8'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - r * .9, y + r * .25); c.quadraticCurveTo(x, y + r * .5, x + r * .9, y + r * .25); c.stroke();
    ell(c, x, y, r, r * .34, rim); ell(c, x, y + 1, r * .88, r * .27, fill);
  }
  function cup(c, x, y, s, fill) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - s * .26, y - s * .16); c.lineTo(x + s * .26, y - s * .16); c.lineTo(x + s * .18, y + s * .22); c.lineTo(x - s * .18, y + s * .22); c.closePath(); c.fill(); c.strokeStyle = '#9aa6c0'; c.lineWidth = 1.2; c.stroke();
    c.strokeStyle = '#d0d6e4'; c.lineWidth = Math.max(2, s * .06); c.beginPath(); c.arc(x + s * .28, y + s * .01, s * .1, -1.4, 1.4); c.stroke(); ell(c, x, y - s * .16, s * .25, s * .06, fill); c.strokeStyle = '#d03a5a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - s * .22, y + s * .02); c.lineTo(x + s * .22, y + s * .02); c.stroke(); ell(c, x, y + s * .25, s * .34, s * .07, 'rgba(255,255,255,.9)'); }
  function glass(c, x, y, s, fill, froth) { c.fillStyle = 'rgba(220,235,255,.55)'; c.beginPath(); c.moveTo(x - s * .2, y - s * .32); c.lineTo(x + s * .2, y - s * .32); c.lineTo(x + s * .15, y + s * .3); c.lineTo(x - s * .15, y + s * .3); c.closePath(); c.fill();
    c.fillStyle = fill; c.beginPath(); c.moveTo(x - s * .185, y - s * .2); c.lineTo(x + s * .185, y - s * .2); c.lineTo(x + s * .145, y + s * .28); c.lineTo(x - s * .145, y + s * .28); c.closePath(); c.fill();
    if (froth) ell(c, x, y - s * .2, s * .19, s * .05, froth); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x - s * .15, y - s * .28, s * .04, s * .5); c.strokeStyle = 'rgba(160,190,230,.9)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y - s * .32, s * .2, s * .04, 0, 0, TAU); c.stroke(); }
  function skewer(c, x1, y1, x2, y2, col, chunky) { c.strokeStyle = '#c8ccd6'; c.lineWidth = 2; c.beginPath(); c.moveTo(x1 - (x2 - x1) * .12, y1 - (y2 - y1) * .12); c.lineTo(x2 + (x2 - x1) * .12, y2 + (y2 - y1) * .12); c.stroke();
    if (chunky) { for (let i = 0; i < 4; i++) { const k = (i + .5) / 4; blob(c, lerp(x1, x2, k), lerp(y1, y2, k), Math.hypot(x2 - x1, y2 - y1) * .11, col, i, .9); } }
    else { c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = Math.max(3, Math.hypot(x2 - x1, y2 - y1) * .17); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.lineCap = 'butt'; c.strokeStyle = 'rgba(60,20,0,.35)'; c.lineWidth = 1.2; for (let i = 1; i < 6; i++) { const k = i / 6, px = lerp(x1, x2, k), py = lerp(y1, y2, k); c.beginPath(); c.moveTo(px - 2, py - 4); c.lineTo(px + 2, py + 4); c.stroke(); } } }
  function jalebi(c, x, y, r, col) { c.strokeStyle = col; c.lineWidth = Math.max(2, r * .22); c.lineCap = 'round'; c.beginPath(); for (let a = 0; a < 14; a += .3) { const rr2 = r * a / 14; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2 * .7); } c.stroke(); c.lineCap = 'butt'; }
  function bitsCol(dk) { return { pakora: ['#b04ab0', '#d080d0', '#4a9a2a'], omelette: ['#b04ab0', '#e0303a', '#3aa02a'], biryani: ['#b04ab0', '#e0303a', '#ffd23a'], chaat: ['#e0303a', '#c8954a', '#b04ab0', '#3aa02a'], samosa: ['#e8c060', '#3aa02a'], seekh: ['#9a3a2a', '#3aa02a'], tikka: ['#ff5a2a', '#ffd23a'], lassi: ['#fff', '#f0f0e0'], sharbat: ['#ff4a7a', '#fff'] }[dk] || ['#f0e0b0', '#e8c890']; }

  // finished dish (cached per size); used in the pantry, order bubbles, counter and hand
  const dishCache = {};
  function dishSprite(dk, s) { s = Math.max(8, Math.round(s)); const key = dk + ':' + s + ':' + DPR; if (dishCache[key]) return dishCache[key]; const cv = mkCanvas(s * DPR, s * DPR), c = cv.getContext('2d'); c.scale(DPR, DPR); drawDish(c, dk, s / 2, s / 2, s); return (dishCache[key] = cv); }
  function drawDish(c, dk, x, y, s) {
    const r = s * .42;
    switch (dk) {
      case 'chai': cup(c, x, y + s * .02, s * .9, '#b8743a'); break;
      case 'doodhpatti': c.fillStyle = '#b8562a'; c.beginPath(); c.moveTo(x - s * .22, y - s * .14); c.lineTo(x + s * .22, y - s * .14); c.lineTo(x + s * .15, y + s * .24); c.lineTo(x - s * .15, y + s * .24); c.closePath(); c.fill(); ell(c, x, y - s * .14, s * .22, s * .06, '#d9a56a'); ell(c, x - s * .05, y - s * .15, s * .08, s * .02, 'rgba(255,255,255,.5)'); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(x - s * .17, y + s * .05, s * .34, s * .04); break;
      case 'anda': plate(c, x, y + s * .05, r); blob(c, x, y + s * .03, r * .55, '#fffdf2', 1, .55); circ(c, x + r * .05, y + s * .01, r * .2, '#ffb21a'); circ(c, x, y - s * .02, r * .06, 'rgba(255,255,255,.7)'); spots(c, x, y + s * .04, r * .4, r * .15, 5, '#e0142a', 1.2); break;
      case 'omelette': plate(c, x, y + s * .05, r); c.fillStyle = '#f2c03a'; c.beginPath(); c.ellipse(x, y + s * .03, r * .7, r * .28, 0, 0, Math.PI); c.lineTo(x - r * .7, y + s * .03); c.fill(); ell(c, x, y + s * .03, r * .7, r * .1, '#f7d860'); spots(c, x, y + s * .06, r * .5, r * .12, 9, '#3aa02a', 1.3, 2); spots(c, x, y + s * .06, r * .5, r * .12, 6, '#e0303a', 1.2, 5); break;
      case 'paratha': plate(c, x, y + s * .05, r); ell(c, x, y + s * .03, r * .78, r * .3, '#e0a040'); c.strokeStyle = 'rgba(255,230,170,.7)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y + s * .03, r * .5, r * .19, 0, 0, TAU); c.stroke(); spots(c, x, y + s * .03, r * .66, r * .24, 10, 'rgba(130,60,10,.6)', 1.6); break;
      case 'halwapuri': plate(c, x, y + s * .06, r); ell(c, x - r * .3, y + s * .02, r * .42, r * .2, '#e8b050'); ell(c, x - r * .1, y - s * .02, r * .42, r * .2, '#eab858'); spots(c, x - r * .2, y, r * .3, r * .12, 6, 'rgba(140,70,10,.5)', 1.3); bowl(c, x + r * .5, y + s * .02, r * .32, '#ff8a1a'); spots(c, x + r * .5, y + s * .02, r * .2, r * .06, 3, '#fff3a0', 1); break;
      case 'samosa': plate(c, x, y + s * .06, r); tri(c, x - r * .3, y + s * .02, r * .32, '#d89a3a', -.15); tri(c, x + r * .3, y + s * .02, r * .32, '#d0902e', .15); tri(c, x, y - s * .06, r * .3, '#dca248'); bowl(c, x + r * .7, y + s * .14, r * .18, '#3aa02a'); break;
      case 'pakora': plate(c, x, y + s * .06, r); for (let i = 0; i < 6; i++) blob(c, x + Math.cos(i * 1.1) * r * .4, y + s * .02 + Math.sin(i * 1.1) * r * .14 - (i > 3 ? r * .12 : 0), r * .22, i % 2 ? '#c87a22' : '#d68a2a', i); spots(c, x, y, r * .5, r * .2, 8, 'rgba(60,120,20,.7)', 1.2); break;
      case 'lassi': glass(c, x, y, s * .95, '#f8f6ee', '#ffffff'); ell(c, x + s * .04, y - s * .2, s * .04, s * .015, '#3aa02a'); break;
      case 'sharbat': glass(c, x, y, s * .95, '#e8285a', '#ff9ab8'); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x - s * .07, y - s * .1, s * .08, s * .07); c.fillRect(x + s * .02, y - s * .02, s * .07, s * .06); break;
      case 'roti': plate(c, x, y + s * .05, r); ell(c, x, y + s * .03, r * .74, r * .29, '#d8a868'); spots(c, x, y + s * .03, r * .6, r * .22, 12, 'rgba(110,60,20,.55)', 1.5, 3); break;
      case 'naan': plate(c, x, y + s * .05, r); ell(c, x, y + s * .02, r * .8, r * .27, '#e8b868'); spots(c, x, y + s * .02, r * .66, r * .2, 9, 'rgba(70,35,10,.7)', 2, 4); ell(c, x - r * .2, y - s * .01, r * .3, r * .06, 'rgba(255,240,180,.7)'); spots(c, x, y + s * .02, r * .5, r * .15, 6, '#3aa02a', 1, 9); break;
      case 'seekh': plate(c, x, y + s * .06, r); skewer(c, x - r * .6, y - s * .02, x + r * .6, y - s * .04, '#8a3a1a'); skewer(c, x - r * .6, y + s * .08, x + r * .6, y + s * .06, '#9a4420'); c.strokeStyle = '#d070c0'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x + r * .55, y + s * .12, r * .14, r * .06, 0, 0, TAU); c.stroke(); break;
      case 'tikka': plate(c, x, y + s * .06, r); skewer(c, x - r * .6, y + s * .02, x + r * .6, y - s * .02, '#e0502a', true); ell(c, x - r * .55, y + s * .12, r * .16, r * .08, '#f5e04a'); spots(c, x, y + s * .1, r * .4, r * .08, 5, '#3aa02a', 1.2); break;
      case 'biryani': plate(c, x, y + s * .07, r); c.fillStyle = '#fff3d6'; c.beginPath(); c.ellipse(x, y + s * .05, r * .7, r * .5, 0, Math.PI, TAU); c.fill(); grains(c, x, y - s * .02, r * .55, r * .25, 22, ['#ffffff', '#ff9a2a', '#ffd23a', '#fff6e0']); blob(c, x + r * .15, y - s * .07, r * .2, '#8a4a1a', 2); ell(c, x - r * .3, y - s * .03, r * .12, r * .09, '#fff'); circ(c, x - r * .3, y - s * .03, r * .06, '#ffb21a'); spots(c, x, y - s * .05, r * .5, r * .2, 5, '#2fa84a', 1.3); break;
      case 'bunkabab': ell(c, x, y + s * .26, s * .32, s * .07, 'rgba(0,0,0,.2)'); ell(c, x, y + s * .14, s * .3, s * .1, '#d89048'); ell(c, x, y + s * .06, s * .32, s * .07, '#6a3418'); ell(c, x, y, s * .3, s * .045, '#3aa02a'); ell(c, x, y - s * .02, s * .26, s * .035, '#e8e0f0'); c.fillStyle = '#e09848'; c.beginPath(); c.ellipse(x, y - s * .04, s * .3, s * .17, 0, Math.PI, TAU); c.fill(); spots(c, x, y - s * .12, s * .2, s * .05, 6, '#fff3c0', 1.1); break;
      case 'rollparatha': ell(c, x, y + s * .24, s * .3, s * .06, 'rgba(0,0,0,.2)'); c.save(); c.translate(x, y); c.rotate(-.5); rr(c, -s * .12, -s * .34, s * .24, s * .62, s * .1); c.fillStyle = '#e0a848'; c.fill(); spots(c, 0, -s * .05, s * .08, s * .24, 8, 'rgba(120,60,10,.5)', 1.5); c.fillStyle = '#f4ead8'; c.fillRect(-s * .13, s * .05, s * .26, s * .22); c.strokeStyle = '#e0303a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-s * .13, s * .12); c.lineTo(s * .13, s * .12); c.stroke(); ell(c, 0, -s * .33, s * .1, s * .04, '#c8501a'); c.restore(); break;
      case 'karahi': ell(c, x + 1, y + s * .2, s * .4, s * .1, 'rgba(0,0,0,.25)'); c.fillStyle = '#2a2a30'; c.beginPath(); c.ellipse(x, y, s * .4, s * .26, 0, 0, Math.PI); c.fill(); ell(c, x, y, s * .4, s * .13, '#3a3a44'); ell(c, x, y + 1, s * .34, s * .1, '#c8401a'); for (let i = 0; i < 5; i++) blob(c, x + Math.cos(i * 1.3) * s * .18, y + Math.sin(i * 1.3) * s * .05, s * .07, '#e8a050', i, .7); spots(c, x, y, s * .26, s * .07, 6, '#3aa02a', 1.4, 3); c.strokeStyle = '#f0e080'; c.lineWidth = 1.4; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x - s * .15 + i * s * .1, y - s * .02); c.lineTo(x - s * .1 + i * s * .1, y + s * .01); c.stroke(); } c.strokeStyle = '#2a2a30'; c.lineWidth = 3; c.beginPath(); c.arc(x - s * .43, y - 1, s * .05, Math.PI * .5, Math.PI * 1.5); c.stroke(); c.beginPath(); c.arc(x + s * .43, y - 1, s * .05, -Math.PI * .5, Math.PI * .5); c.stroke(); break;
      case 'kheer': bowl(c, x, y, r * .85, '#f8f0dc'); spots(c, x, y, r * .55, r * .14, 6, '#5aa83a', 1.4); spots(c, x, y, r * .55, r * .14, 4, '#d8b070', 1.6, 4); break;
      case 'nihari': bowl(c, x, y, r * .85, '#8a3a1a'); ell(c, x - r * .1, y, r * .3, r * .08, 'rgba(255,140,40,.5)'); grains(c, x, y - 1, r * .5, r * .12, 8, ['#f5e0a0', '#3aa02a']); ell(c, x + r * .45, y - 2, r * .1, r * .05, '#f5e04a'); break;
      case 'chaat': bowl(c, x, y, r * .85, '#e8d0a0'); spots(c, x, y, r * .6, r * .16, 8, '#c8954a', 2.2); spots(c, x, y, r * .6, r * .16, 6, '#e0303a', 1.6, 3); spots(c, x, y, r * .6, r * .16, 5, '#3aa02a', 1.4, 6); spots(c, x, y, r * .5, r * .12, 4, '#7a3a1a', 1.3, 9); break;
      case 'haleem': bowl(c, x, y, r * .85, '#a8743a'); grains(c, x, y - 1, r * .5, r * .12, 10, ['#5a2a10', '#7a3a14']); spots(c, x, y - 1, r * .4, r * .1, 4, '#3aa02a', 1.3, 2); ell(c, x + r * .45, y - 2, r * .1, r * .05, '#f5e04a'); break;
      case 'gulabjamun': bowl(c, x, y, r * .85, '#e8a040'); for (let i = 0; i < 3; i++) { circ(c, x - r * .3 + i * r * .3, y - 1, r * .17, '#5a2410'); circ(c, x - r * .34 + i * r * .3, y - r * .06, r * .05, 'rgba(255,200,150,.6)'); } break;
      case 'daalchawal': plate(c, x, y + s * .06, r); c.fillStyle = '#fff8e6'; c.beginPath(); c.ellipse(x - r * .25, y + s * .03, r * .45, r * .3, 0, Math.PI, TAU); c.fill(); grains(c, x - r * .25, y - s * .01, r * .35, r * .14, 12, ['#ffffff', '#f0e8d0']); blob(c, x + r * .32, y + s * .04, r * .38, '#f0b020', 1, .45); spots(c, x + r * .32, y + s * .03, r * .25, r * .08, 4, '#a0401a', 1.3); break;
      case 'golgappay': plate(c, x, y + s * .07, r); for (let i = 0; i < 6; i++) { const px = x - r * .45 + (i % 3) * r * .3, py = y + s * .01 + (i / 3 | 0) * r * .18 - r * .08; circ(c, px, py, r * .15, '#e0a848'); circ(c, px - r * .04, py - r * .04, r * .05, 'rgba(255,240,200,.7)'); } bowl(c, x + r * .6, y + s * .1, r * .22, '#5ab83a'); break;
      case 'jalebi': plate(c, x, y + s * .06, r); jalebi(c, x - r * .25, y + s * .02, r * .3, '#ff8a12'); jalebi(c, x + r * .25, y + s * .03, r * .3, '#ff9a22'); jalebi(c, x, y - s * .05, r * .28, '#ffa82e'); break;
      default: plate(c, x, y, r);
    }
  }
  // raw ingredient (pantry → hand)
  function drawRaw(c, kind, x, y, s) {
    const r = s * .3;
    switch (kind) {
      case 'egg': ell(c, x, y, r * .7, r * .9, '#fff6e4'); ell(c, x - r * .2, y - r * .3, r * .18, r * .25, 'rgba(255,255,255,.9)'); break;
      case 'dough': blob(c, x, y, r * .8, '#f2dcae', 1, .85); ell(c, x - r * .2, y - r * .25, r * .25, r * .14, 'rgba(255,255,255,.5)'); break;
      case 'tea': bowl(c, x, y, r, '#f2ecdc'); spots(c, x, y, r * .5, r * .12, 6, '#3a2010', 1.4); break;
      case 'milk': bowl(c, x, y, r, '#fbfaf4'); break;
      case 'potato': blob(c, x - r * .3, y, r * .5, '#c8954a', 1); blob(c, x + r * .35, y + r * .1, r * .45, '#b8853a', 3); spots(c, x, y, r * .6, r * .3, 4, '#7a5020', 1.2); break;
      case 'onion': circ(c, x, y + r * .1, r * .65, '#a040a0'); c.strokeStyle = '#d080d0'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y + r * .1, r * .4, -2.5, -.6); c.stroke(); c.fillStyle = '#4a9a2a'; c.beginPath(); c.moveTo(x - 3, y - r * .5); c.lineTo(x, y - r * 1.1); c.lineTo(x + 3, y - r * .5); c.fill(); break;
      case 'yogurt': bowl(c, x, y, r, '#ffffff', '#c87a40'); break;
      case 'rice': bowl(c, x, y, r, '#fff8ea'); grains(c, x, y, r * .7, r * .2, 10, ['#fff', '#eee6d0']); break;
      case 'mince': bowl(c, x, y, r, '#a8443a'); spots(c, x, y, r * .6, r * .15, 7, '#7a2a20', 1.6); break;
      case 'meat': blob(c, x, y, r * .75, '#c0443a', 2, .75); ell(c, x + r * .2, y - r * .1, r * .3, r * .12, '#f0d0c0'); break;
      case 'chicken': blob(c, x - r * .2, y, r * .55, '#f0a090', 1, .8); blob(c, x + r * .35, y + r * .1, r * .45, '#e89080', 4, .8); break;
      case 'rose': glass(c, x, y, s * .6, '#ffd0dc'); circ(c, x, y - s * .25, s * .08, '#e8285a'); break;
      case 'shami': blob(c, x, y, r * .7, '#b88850', 1, .6); spots(c, x, y, r * .5, r * .25, 5, '#7a5a30', 1.4); break;
      case 'chana': bowl(c, x, y, r, '#e8c890'); spots(c, x, y, r * .6, r * .15, 7, '#c8954a', 2.2); break;
      case 'lentil': bowl(c, x, y, r, '#e8c070'); spots(c, x, y, r * .6, r * .15, 9, '#a87030', 1.4); break;
      case 'khoya': blob(c, x, y, r * .75, '#f4e8cc', 2, .8); break;
      case 'daal': bowl(c, x, y, r, '#f0c040'); spots(c, x, y, r * .6, r * .15, 6, '#d09020', 1.4); break;
      case 'suji': bowl(c, x, y, r, '#f4e4b0'); spots(c, x, y, r * .6, r * .15, 9, '#e8d090', 1); break;
      case 'batter': bowl(c, x, y, r, '#ffcc60'); break;
      default: circ(c, x, y, r, '#ccc');
    }
  }
  // the food while it is being worked on, drawn inside/on its station. p = progress, b = burn amount (0..1)
  function drawWork(c, it, type, x, y, s, t) {
    const dk = it.dk, sp = D[dk].steps[it.step], p = it.p, b = it.state === 'burnt' ? 1 : it.state === 'ready' && STN[type].heat ? clamp((it.burnT / burnMax() - .45) / .55, 0, .85) : 0;
    const fl = it.flip ? Math.cos(it.flip * Math.PI * 2) : 1, r = s * .3;
    if (type === 'board') {
      const v = sp.v;
      if (v === 'BELO') { const rad = r * (.45 + p * .55); ell(c, x, y, rad, rad * .55, '#f2dcae'); ell(c, x - rad * .3, y - rad * .15, rad * .3, rad * .1, 'rgba(255,255,255,.4)'); const bx = x + Math.sin(t * 3) * r * .3 * (it.wob > 0 ? 1 : .2); c.fillStyle = '#b8804a'; rr(c, bx - r * .9, y - r * .5, r * 1.8, r * .22, r * .1); c.fill(); c.fillStyle = '#8a5a2a'; rr(c, bx - r * 1.15, y - r * .46, r * .3, r * .14, 3); c.fill(); rr(c, bx + r * .85, y - r * .46, r * .3, r * .14, 3); c.fill(); }
      else if (v === 'KAATO' || v === 'MASALA' || v === 'BHARO') {
        const cols = bitsCol(dk), n = 3 + Math.floor(p * 12);
        if (dk === 'samosa') { blob(c, x - r * .3, y, r * .45, '#e8c060', 1, .6); spots(c, x - r * .3, y, r * .3, r * .12, 4, '#3aa02a', 1.2); const k = Math.floor(p * 3); for (let i = 0; i < k; i++) tri(c, x + r * .2 + i * r * .32, y + r * .05, r * .26, '#f2e0b8'); }
        else if (dk === 'tikka') { for (let i = 0; i < 6; i++) blob(c, x - r * .6 + (i % 3) * r * .55, y - r * .15 + (i / 3 | 0) * r * .35, r * .2, mix('#f0a090', '#e0502a', p), i, .8); }
        else { if (dk === 'biryani' || dk === 'omelette' || dk === 'pakora') drawRaw(c, dk === 'omelette' ? 'egg' : dk === 'biryani' ? 'rice' : 'onion', x + r * .9, y - r * .1, s * .45); for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; c.fillRect(x - r * .8 + (i % 5) * r * .3, y - r * .2 + (i / 5 | 0) * r * .25, r * .2, r * .14); } }
      } else if (v === 'SEEKH') { skewer(c, x - r * .9, y, x - r * .9 + r * 1.8 * Math.max(.15, p), y, '#b8503a'); }
      else if (v === 'LAPETO') { ell(c, x, y, r * .9, r * .45, '#e0a848'); spots(c, x, y, r * .5, r * .2, 6, '#e8a080', 2); if (p > .3) { c.fillStyle = '#d89838'; rr(c, x - r * .9 + r * 1.2 * (1 - p), y - r * .4, r * (.6 + p * 1.2), r * .7, r * .3); c.fill(); } }
      else if (v === 'LAGAO') { ell(c, x, y + r * .2, r * .7, r * .25, '#d89048'); if (p > .3) ell(c, x, y, r * .74, r * .18, '#6a3418'); if (p > .6) ell(c, x, y - r * .1, r * .66, r * .1, '#3aa02a'); if (p >= 1) { c.fillStyle = '#e09848'; c.beginPath(); c.ellipse(x, y - r * .18, r * .7, r * .4, 0, Math.PI, TAU); c.fill(); } }
      else if (v === 'GOLE') { blob(c, x - r * .5, y, r * .4, '#f4e8cc', 2, .7); const k = 1 + Math.floor(p * 4); for (let i = 0; i < k; i++) circ(c, x + i * r * .3, y - r * .05, r * .14, '#f0dcb0'); }
      return;
    }
    if (type === 'jug') { const lv = .3 + p * .6, col = dk === 'lassi' ? '#f8f6ee' : mix('#ffd0dc', '#e8285a', p); c.save(); c.beginPath(); c.moveTo(x - r * .9, y - r * 1.2); c.lineTo(x + r * .9, y - r * 1.2); c.lineTo(x + r * .7, y + r * .9); c.lineTo(x - r * .7, y + r * .9); c.closePath(); c.fillStyle = 'rgba(220,235,255,.45)'; c.fill(); c.strokeStyle = 'rgba(160,190,230,.9)'; c.lineWidth = 1.5; c.stroke(); c.clip(); c.fillStyle = col; c.fillRect(x - r, y + r * .9 - r * 2.1 * lv, r * 2, r * 3); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + r * .2, r * .3 + Math.sin(t * 9) * 2, r * .1, 0, 0, TAU); c.stroke(); c.restore();
      // madhani (wooden churner) spins when tapped
      c.save(); c.translate(x, y - r * .2); c.fillStyle = '#9a6a3a'; c.fillRect(-2, -r * 1.6, 4, r * 1.6); c.rotate(t * (it.wob > 0 ? 24 : 2)); c.fillStyle = '#b8844a'; for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.fillRect(-1.5, 0, 3, r * .35); } c.restore(); return; }
    if (type === 'tawa') {
      c.save(); c.translate(x, y - (1 - Math.abs(fl)) * r * .9); c.scale(1, Math.max(.12, Math.abs(fl)));
      if (dk === 'anda') { blob(c, 0, 0, r * .72, brown('#fff6e8', '#fffdf6', p, b), 1, .6); if (p > .3 && !b) { c.strokeStyle = `rgba(210,140,40,${p * .7})`; c.lineWidth = 2; c.stroke(); } circ(c, r * .05, -r * .02, r * .24, b ? '#1a1008' : '#ffb21a'); circ(c, 0, -r * .08, r * .07, 'rgba(255,255,255,.6)'); }
      else if (dk === 'omelette') { blob(c, 0, 0, r * .8, brown('#f8e070', '#e8b030', p, b), 2, .55); spots(c, 0, 0, r * .55, r * .25, 8, b ? '#222' : '#3aa02a', 1.3); spots(c, 0, 0, r * .55, r * .25, 5, b ? '#222' : '#e0303a', 1.2, 4); }
      else if (dk === 'paratha') { ell(c, 0, 0, r * .9, r * .5, brown('#f0dcb0', '#e0a040', p, b)); if (p > .4) spots(c, 0, 0, r * .7, r * .35, 10, `rgba(130,60,10,${(p - .4) * 1.2})`, 1.8); c.strokeStyle = 'rgba(255,240,200,.4)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, 0, r * .55, r * .3, 0, 0, TAU); c.stroke(); }
      else if (dk === 'bunkabab') { ell(c, -r * .35, 0, r * .4, r * .25, brown('#c8a070', '#6a3418', p, b)); ell(c, r * .4, r * .05, r * .4, r * .25, brown('#c8a070', '#6a3418', p, b)); }
      else if (dk === 'rollparatha') { ell(c, 0, 0, r * .9, r * .5, brown('#f0dcb0', '#d89838', p, b)); for (let i = 0; i < 6; i++) blob(c, -r * .4 + (i % 3) * r * .4, -r * .1 + (i / 3 | 0) * r * .25, r * .16, brown('#f0a090', '#c8642a', p, b), i, .8); }
      c.restore(); return;
    }
    if (type === 'karahi') { // pieces floating in hot oil
      const bob = i => Math.sin(t * 6 + i * 1.7) * 1.5;
      if (dk === 'samosa') for (let i = 0; i < 3; i++) tri(c, x - r * .5 + i * r * .5, y + bob(i), r * .3, brown('#f2e0b8', '#d8962e', p, b), (i - 1) * .3);
      else if (dk === 'pakora') for (let i = 0; i < 5; i++) blob(c, x + Math.cos(i * 1.3) * r * .45, y + Math.sin(i * 1.3) * r * .15 + bob(i), r * .22, brown('#e8c890', '#c87a22', p, b), i);
      else if (dk === 'halwapuri') for (let i = 0; i < 2; i++) { const pf = .7 + p * .3; ell(c, x - r * .3 + i * r * .6, y + bob(i), r * .42 * pf, r * .2 * pf, brown('#f2dcae', '#e8b050', p, b)); }
      else if (dk === 'gulabjamun') for (let i = 0; i < 4; i++) circ(c, x - r * .5 + i * r * .33, y + bob(i), r * .17, brown('#f0dcb0', '#5a2410', p, b));
      else if (dk === 'golgappay') for (let i = 0; i < 6; i++) circ(c, x - r * .5 + (i % 3) * r * .5, y - r * .08 + (i / 3 | 0) * r * .18 + bob(i), r * (.1 + p * .06), brown('#f4e4b0', '#e0a848', p, b));
      else if (dk === 'jalebi') { jalebi(c, x - r * .3, y + bob(0), r * .3, brown('#ffd890', '#ff8a12', p, b)); jalebi(c, x + r * .32, y + bob(1), r * .3, brown('#ffd890', '#ff9a22', p, b)); }
      else if (dk === 'karahi') { ell(c, x, y, r * 1.05, r * .3, brown('#e87050', '#c8401a', p, b)); for (let i = 0; i < 5; i++) blob(c, x + Math.cos(i * 1.3 + t * (it.wob ? 8 : .3)) * r * .55, y + Math.sin(i * 1.3) * r * .12, r * .16, brown('#f0a090', '#e8a050', p, b), i, .7); if (p > .5) spots(c, x, y, r * .7, r * .15, 5, '#3aa02a', 1.4, 3); }
      return;
    }
    if (type === 'degchi') {
      const swirl = it.wob > 0 ? t * 10 : t * .4;
      const cols = { biryani: ['#f6f0e0', '#fff3d6'], kheer: ['#fbfaf4', '#f4e6c4'], nihari: ['#c05a3a', '#8a3a1a'], haleem: ['#e0c090', '#a8743a'], daalchawal: ['#f8e090', '#f0b020'] }[dk] || ['#eeeeee', '#cccccc'];
      ell(c, x, y, r * 1.15, r * .34, brown(cols[0], cols[1], p, b));
      if (dk === 'biryani') grains(c, x, y, r * .95, r * .26, 20, p > .5 && !b ? ['#fff', '#ff9a2a', '#ffd23a'] : ['#fff', '#f0e8d0'], swirl);
      else { c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x + Math.cos(swirl) * 3, y, r * .6, r * .15, 0, swirl, swirl + 4); c.stroke(); }
      if (it.state === 'cook') for (let i = 0; i < 3; i++) { const k = (t * 1.5 + i / 3) % 1; c.strokeStyle = `rgba(255,255,255,${(1 - k) * .6})`; c.lineWidth = 1; c.beginPath(); c.arc(x + Math.sin(i * 2.1) * r * .6, y + Math.cos(i * 1.3) * r * .12, 1 + k * 3, 0, TAU); c.stroke(); }
      return;
    }
    if (type === 'ketli') { ell(c, x, y, r * .85, r * .26, brown(dk === 'chai' ? '#e8dcc0' : '#f4ecdc', dk === 'chai' ? '#b8743a' : '#c88a50', p, b)); if (it.state === 'cook') for (let i = 0; i < 4; i++) { const k = (t * 2 + i / 4) % 1; circ(c, x + Math.sin(i * 2.4) * r * .5, y + Math.cos(i * 1.7) * r * .1, 1 + k * 2.5, `rgba(255,250,240,${(1 - k) * .7})`); } return; }
    if (type === 'tandoor') { // naan/roti on the mouth, kababs on skewers over the coals
      if (dk === 'seekh') { skewer(c, x - r * .9, y - r * .1, x + r * .9, y - r * .14, brown('#c86a50', '#8a3a1a', p, b)); skewer(c, x - r * .9, y + r * .1, x + r * .9, y + r * .06, brown('#c86a50', '#9a4420', p, b)); }
      else if (dk === 'tikka') skewer(c, x - r * .9, y, x + r * .9, y - r * .04, brown('#f0a090', '#e0502a', p, b), true);
      else { const nn = dk === 'naan'; ell(c, x, y, r * (nn ? .85 : .7), r * (nn ? .3 : .28), brown('#f2dcae', nn ? '#e8b868' : '#d8a868', p, b)); if (p > .4) spots(c, x, y, r * .55, r * .2, 9, `rgba(70,35,10,${(p - .4) * 1.2})`, 1.8, 4); }
    }
  }
  // cartoon customers: 0 man with cap, 1 bearded uncle, 2 girl (pink hijab), 3 aunty (green dupatta),
  // 4 boy, 5 nani (white dupatta), 6 young man with glasses, 7 girl (purple hijab)
  const PEOPLE = [
    { skin: '#f2c29a', top: '#2f6bff' }, { skin: '#d9a070', top: '#f4f4f4' }, { skin: '#f5cfa8', top: '#ff6fa8', hij: '#ff6fa8' }, { skin: '#c98d5e', top: '#2fb47a', dup: '#3cc488' },
    { skin: '#eab78c', top: '#ff9a2a' }, { skin: '#f0c8a0', top: '#e8e8f0', dup: '#ffffff' }, { skin: '#d8a478', top: '#8a5aff' }, { skin: '#e8b890', top: '#9b3ce8', hij: '#9b3ce8' }
  ];
  function person(c, k, x, y, r, mood, t) {
    const P = PEOPLE[k], cover = P.hij || P.dup;
    const g = c.createLinearGradient(0, y + r * .6, 0, y + r * 2.4); g.addColorStop(0, P.top); g.addColorStop(1, shade(P.top, -.35)); c.fillStyle = g; c.beginPath(); c.ellipse(x, y + r * 2.1, r * 1.45, r * 1.3, 0, Math.PI, TAU); c.fill();
    if (!cover) { c.fillStyle = shade(P.top, -.2); c.beginPath(); c.moveTo(x - r * .25, y + r * .85); c.lineTo(x, y + r * 1.3); c.lineTo(x + r * .25, y + r * .85); c.fill(); }
    if (cover) { // hijab / dupatta: covers all of the hair and falls over the shoulders
      c.fillStyle = cover; c.beginPath(); c.ellipse(x, y + r * .1, r * 1.2, r * 1.3, 0, 0, TAU); c.fill(); c.fillStyle = shade(cover, -.12); c.beginPath(); c.ellipse(x, y + r * 1.05, r * 1.15, r * .5, 0, 0, TAU); c.fill();
      if (P.dup) { c.fillStyle = shade(cover, -.06); c.beginPath(); c.moveTo(x + r * .9, y + r * .2); c.quadraticCurveTo(x + r * 1.5, y + r * 1.2, x + r * 1.1, y + r * 2); c.lineTo(x + r * .6, y + r * 2); c.quadraticCurveTo(x + r * 1, y + r * 1.1, x + r * .7, y + r * .6); c.fill(); }
    }
    c.fillStyle = P.skin; c.beginPath(); c.ellipse(x, y, r * (cover ? .8 : .95), r * (cover ? .88 : 1), 0, 0, TAU); c.fill();
    if (cover) { c.fillStyle = cover; c.beginPath(); c.ellipse(x, y - r * .78, r * .9, r * .38, 0, 0, TAU); c.fill(); c.strokeStyle = shade(cover, -.22); c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, r * .82, r * .9, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); if (P.hij) circ(c, x + r * .55, y + r * .7, r * .07, '#ffd75a'); }
    else {
      if (k === 0) { c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x, y - r * .72, r * .82, r * .42, 0, Math.PI, TAU); c.fill(); c.fillRect(x - r * .82, y - r * .76, r * 1.64, r * .14); c.strokeStyle = '#d8d8e0'; c.lineWidth = 1; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * r * .25, y - r * .72); c.lineTo(x + i * r * .2, y - r * 1.08); c.stroke(); } }
      if (k === 1) { c.fillStyle = '#fafafa'; c.beginPath(); c.ellipse(x, y - r * .78, r * .82, r * .4, 0, Math.PI, TAU); c.fill(); c.fillRect(x - r * .82, y - r * .8, r * 1.64, r * .14); c.fillStyle = '#5a4a40'; c.beginPath(); c.ellipse(x, y + r * .6, r * .72, r * .5, 0, 0, Math.PI); c.fill(); }
      if (k === 4) { c.fillStyle = '#1a1210'; c.beginPath(); c.arc(x, y - r * .22, r * 1, Math.PI * 1.06, Math.PI * 1.94); c.lineTo(x, y - r * .7); c.fill(); }
      if (k === 6) { c.fillStyle = '#2a1a10'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x - r * .8 + i * r * .4, y - r * .6); c.lineTo(x - r * .6 + i * r * .4, y - r * 1.15); c.lineTo(x - r * .4 + i * r * .4, y - r * .6); c.fill(); } }
    }
    const ey = y - r * .1, blink = (t * .7 % 3) < .08;
    c.fillStyle = '#2a1a10'; if (blink) { c.fillRect(x - r * .42, ey, r * .2, 2); c.fillRect(x + r * .22, ey, r * .2, 2); } else { c.beginPath(); c.arc(x - r * .32, ey, r * .1, 0, TAU); c.arc(x + r * .32, ey, r * .1, 0, TAU); c.fill(); circ(c, x - r * .29, ey - r * .04, r * .035, '#fff'); circ(c, x + r * .35, ey - r * .04, r * .035, '#fff'); }
    if (k === 6) { c.strokeStyle = '#2a2a3a'; c.lineWidth = 2; c.beginPath(); c.arc(x - r * .32, ey, r * .22, 0, TAU); c.moveTo(x + r * .54, ey); c.arc(x + r * .32, ey, r * .22, 0, TAU); c.moveTo(x - r * .1, ey); c.lineTo(x + r * .1, ey); c.stroke(); }
    if (mood < .35) { c.strokeStyle = '#2a1a10'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x - r * .5, ey - r * .3); c.lineTo(x - r * .18, ey - r * .18); c.moveTo(x + r * .5, ey - r * .3); c.lineTo(x + r * .18, ey - r * .18); c.stroke(); }
    if (k === 1) { c.fillStyle = '#5a4a40'; c.beginPath(); c.ellipse(x - r * .18, y + r * .3, r * .22, r * .08, .2, 0, TAU); c.ellipse(x + r * .18, y + r * .3, r * .22, r * .08, -.2, 0, TAU); c.fill(); }
    circ(c, x - r * .55, y + r * .2, r * .14, 'rgba(255,90,90,.28)'); circ(c, x + r * .55, y + r * .2, r * .14, 'rgba(255,90,90,.28)');
    c.strokeStyle = '#7a2a1a'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); const my = y + r * .45, cv = (mood - .45) * r * .6; c.moveTo(x - r * .28, my - cv * .3); c.quadraticCurveTo(x, my + cv, x + r * .28, my - cv * .3); c.stroke(); c.lineCap = 'butt';
  }
  function coin(c, x, y, r) { const g = c.createRadialGradient(x - r * .3, y - r * .3, 1, x, y, r); g.addColorStop(0, '#fff3a0'); g.addColorStop(.6, '#ffc61a'); g.addColorStop(1, '#c88a00'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = '#a06a00'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r * .65, 0, TAU); c.stroke(); }

  /* ---------------- static background (cached per layout) ---------------- */
  function tilePattern(c) { const ts = 34, cv = mkCanvas(ts, ts), g = cv.getContext('2d'); g.fillStyle = '#f4f8ff'; g.fillRect(0, 0, ts, ts);
    g.fillStyle = '#a8c8f0'; for (const [x, y] of [[0, 0], [ts, 0], [0, ts], [ts, ts]]) { g.beginPath(); g.arc(x, y, ts * .22, 0, TAU); g.fill(); }
    g.fillStyle = '#2f6bd8'; for (let i = 0; i < 4; i++) { g.save(); g.translate(ts / 2, ts / 2); g.rotate(i * Math.PI / 2 + Math.PI / 4); g.beginPath(); g.ellipse(0, -ts * .17, ts * .07, ts * .15, 0, 0, TAU); g.fill(); g.restore(); }
    g.fillStyle = '#ffb21a'; g.beginPath(); g.arc(ts / 2, ts / 2, ts * .06, 0, TAU); g.fill(); g.strokeStyle = 'rgba(47,107,216,.25)'; g.strokeRect(.5, .5, ts - 1, ts - 1); return c.createPattern(cv, 'repeat'); }
  function whiteTiles(c) { const ts = 26, cv = mkCanvas(ts, ts), g = cv.getContext('2d'); g.fillStyle = '#cfd8e2'; g.fillRect(0, 0, ts, ts); const gr = g.createLinearGradient(0, 0, ts, ts); gr.addColorStop(0, '#f6f9fc'); gr.addColorStop(1, '#d8e0ea'); g.fillStyle = gr; g.fillRect(1, 1, ts - 2, ts - 2); return c.createPattern(cv, 'repeat'); }
  function renderBg() {
    const key = W + 'x' + H + ':' + DPR + ':' + stations.length + ':' + tray.length; if (bgKey === key) return; bgKey = key;
    bg = mkCanvas(W * DPR, H * DPR); const c = bg.getContext('2d'); c.scale(DPR, DPR);
    // shop front: blue tile wall, a window onto an evening street, truck-art awning
    c.fillStyle = tilePattern(c); c.fillRect(0, 0, W, L.custY + L.custH);
    const wx = W * .3, ww = W * .4, wy = L.custY + 24, wh = L.custH * .4;
    const sky = c.createLinearGradient(0, wy, 0, wy + wh); sky.addColorStop(0, '#ff9a5a'); sky.addColorStop(1, '#ffd890'); c.fillStyle = '#7a4a2a'; rr(c, wx - 5, wy - 5, ww + 10, wh + 10, 6); c.fill(); c.fillStyle = sky; c.fillRect(wx, wy, ww, wh);
    c.fillStyle = '#c07a5a'; for (let i = 0; i < 7; i++) { const bh = wh * (.3 + (i * 37 % 5) * .1); c.fillRect(wx + i * ww / 7, wy + wh - bh, ww / 7 - 2, bh); } c.fillStyle = 'rgba(255,240,180,.9)'; for (let i = 0; i < 12; i++) c.fillRect(wx + 4 + (i * 23) % (ww - 8), wy + wh - 6 - (i * 13) % (wh * .3), 2.5, 3);
    c.strokeStyle = '#7a4a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh / 2); c.lineTo(wx + ww, wy + wh / 2); c.stroke();
    const hg = c.createLinearGradient(0, 0, 0, MG.top); hg.addColorStop(0, '#3a1a0a'); hg.addColorStop(1, '#6a3414'); c.fillStyle = hg; c.fillRect(0, 0, W, MG.top);
    const aw = ['#ff2d55', '#ffd60a', '#22b46a', '#2d8cff'], sw = W / 10; for (let i = 0; i < 10; i++) { c.fillStyle = aw[i % 4]; c.fillRect(i * sw, MG.top - 6, sw, 8); c.beginPath(); c.arc(i * sw + sw / 2, MG.top + 2, sw / 2, 0, Math.PI); c.fill(); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(i * sw + sw * .45, MG.top - 6, sw * .1, 8); }
    // serving counter: marble top over a wooden front
    const cy = L.trayY - 6, ch = L.trayH + 10; const wg = c.createLinearGradient(0, cy, 0, cy + ch); wg.addColorStop(0, '#f4efe8'); wg.addColorStop(.12, '#d8d0c8'); wg.addColorStop(.16, '#a8622a'); wg.addColorStop(1, '#6a3a14'); c.fillStyle = wg; c.fillRect(0, cy, W, ch);
    c.strokeStyle = 'rgba(255,255,255,.12)'; for (let x = 0; x < W; x += 30) { c.beginPath(); c.moveTo(x, cy + ch * .2); c.lineTo(x, cy + ch); c.stroke(); }
    // kitchen: white tiles, with a base for every station
    const ky = cy + ch; c.fillStyle = whiteTiles(c); c.fillRect(0, ky, W, H - ky);
    const sh = c.createLinearGradient(0, ky, 0, ky + 30); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sh; c.fillRect(0, ky, W, 30);
    for (const st of stations) {
      c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, st.x + 2, st.y + 5, st.w, st.h, 14); c.fill();
      const g = c.createLinearGradient(0, st.y, 0, st.y + st.h); if (STN[st.type].heat && st.type !== 'tandoor') { g.addColorStop(0, '#5a6170'); g.addColorStop(1, '#2e333e'); } else if (st.type === 'tandoor') { g.addColorStop(0, '#8a5a3a'); g.addColorStop(1, '#5a3420'); } else { g.addColorStop(0, '#e8ecf2'); g.addColorStop(1, '#a8b0bc'); }
      c.fillStyle = g; rr(c, st.x, st.y, st.w, st.h, 14); c.fill(); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1.5; c.stroke();
      if (STN[st.type].heat && st.type !== 'tandoor') { const cx = st.x + st.w / 2, by = st.y + st.h * .72, s = Math.min(st.w, st.h * 1.2); ell(c, cx, by, s * .34, s * .1, '#15171c'); c.strokeStyle = '#3a3e48'; c.lineWidth = 3; c.beginPath(); c.ellipse(cx, by, s * .26, s * .075, 0, 0, TAU); c.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; c.strokeStyle = '#1a1c22'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx + Math.cos(a) * s * .18, by + Math.sin(a) * s * .05); c.lineTo(cx + Math.cos(a) * s * .36, by + Math.sin(a) * s * .1); c.stroke(); } circ(c, st.x + st.w - 14, st.y + st.h - 12, 6, '#1a1c22'); circ(c, st.x + st.w - 14, st.y + st.h - 12, 3, '#c8ccd6'); }
    }
    const py = L.panY - 6; const pg = c.createLinearGradient(0, py, 0, H); pg.addColorStop(0, '#8a5228'); pg.addColorStop(1, '#5a3014'); c.fillStyle = pg; c.fillRect(0, py, W, H - py);
    c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(0, py, W, 3);
  }

  /* ---------------- drawing ---------------- */
  function utensil(c, st, t) {
    const cx = st.x + st.w / 2, s = Math.min(st.w, st.h * 1.2), it = st.it, by = st.y + st.h * .72;
    const hot = it && (it.state === 'cook' || it.state === 'ready') && STN[st.type].heat;
    const wob = it ? Math.sin(it.wob * 20) * it.wob * 3 : 0;
    if (hot && st.type !== 'tandoor') { // gas flame: blue base, orange tips
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, fx = cx + Math.cos(a) * s * .25, fy = by + Math.sin(a) * s * .07, h = s * (.07 + .03 * Math.sin(t * 22 + i * 2.3)); const g = c.createLinearGradient(0, fy - h, 0, fy); g.addColorStop(0, 'rgba(255,170,60,0)'); g.addColorStop(.4, 'rgba(255,190,90,.8)'); g.addColorStop(1, 'rgba(70,130,255,.95)'); c.fillStyle = g; c.beginPath(); c.moveTo(fx - 3.5, fy); c.quadraticCurveTo(fx, fy - h * 2, fx + 3.5, fy); c.fill(); }
      c.globalAlpha = .35; c.drawImage(GLOW_B, cx - s * .4, by - s * .2, s * .8, s * .4); c.globalAlpha = 1;
    }
    c.save(); c.translate(wob, 0);
    if (st.type === 'tawa') { ell(c, cx, by - s * .06, s * .4, s * .15, '#101014'); const g = c.createRadialGradient(cx - s * .1, by - s * .1, 2, cx, by - s * .07, s * .38); g.addColorStop(0, '#4a4a56'); g.addColorStop(1, '#1e1e24'); ell(c, cx, by - s * .08, s * .37, s * .13, g); c.fillStyle = '#6a4a2a'; rr(c, cx + s * .36, by - s * .1, s * .16, 6, 3); c.fill(); if (it) drawWork(c, it, 'tawa', cx, by - s * .09, s * .9, t); }
    else if (st.type === 'karahi') { c.fillStyle = '#202026'; c.beginPath(); c.ellipse(cx, by - s * .12, s * .4, s * .24, 0, 0, Math.PI); c.fill(); ell(c, cx, by - s * .12, s * .4, s * .12, '#3a3a44'); const og = c.createRadialGradient(cx - s * .1, by - s * .14, 2, cx, by - s * .12, s * .34); og.addColorStop(0, hot ? '#ffd060' : '#e0b040'); og.addColorStop(1, '#b07818'); ell(c, cx, by - s * .12, s * .34, s * .095, og);
      if (hot) for (let i = 0; i < 7; i++) { const k = (t * 2.2 + i * .37) % 1; c.strokeStyle = `rgba(255,250,210,${(1 - k) * .9})`; c.lineWidth = 1; c.beginPath(); c.arc(cx + Math.sin(i * 2.7) * s * .26, by - s * .12 + Math.cos(i * 1.9) * s * .05, 1 + k * 3, 0, TAU); c.stroke(); }
      c.strokeStyle = '#202026'; c.lineWidth = 3.5; c.beginPath(); c.arc(cx - s * .44, by - s * .13, 6, Math.PI * .5, Math.PI * 1.5); c.stroke(); c.beginPath(); c.arc(cx + s * .44, by - s * .13, 6, -Math.PI * .5, Math.PI * .5); c.stroke();
      if (it) drawWork(c, it, 'karahi', cx, by - s * .13, s * .9, t); }
    else if (st.type === 'degchi' || st.type === 'ketli') { const k = st.type === 'ketli' ? .72 : .92, top = by - s * .29, w = s * .38 * k; const g = c.createLinearGradient(cx - w, 0, cx + w, 0); g.addColorStop(0, '#7a8698'); g.addColorStop(.35, '#f2f6fc'); g.addColorStop(.6, '#c0cad8'); g.addColorStop(1, '#5a6678'); c.fillStyle = g; c.beginPath(); c.moveTo(cx - w, top); c.lineTo(cx - w, by - s * .06); c.quadraticCurveTo(cx, by + s * .04, cx + w, by - s * .06); c.lineTo(cx + w, top); c.fill();
      ell(c, cx, top, w, s * .085, '#d0d8e4'); ell(c, cx, top + 1, w * .9, s * .07, '#3a404a'); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(cx - w * .55, top + s * .04, w * .12, s * .2);
      if (st.type === 'ketli') { c.fillStyle = '#4a2a14'; rr(c, cx + w * .9, top + s * .03, s * .28, 7, 3); c.fill(); } else { c.strokeStyle = '#6a7688'; c.lineWidth = 3; c.beginPath(); c.arc(cx - w - 3, top + s * .1, 5, Math.PI * .5, Math.PI * 1.5); c.stroke(); c.beginPath(); c.arc(cx + w + 3, top + s * .1, 5, -Math.PI * .5, Math.PI * .5); c.stroke(); }
      if (it) { c.save(); c.beginPath(); c.ellipse(cx, top + 1, w * .9, s * .07, 0, 0, TAU); c.clip(); drawWork(c, it, st.type, cx, top + 2, s * .75 * k, t); c.restore(); } }
    else if (st.type === 'tandoor') { const w = s * .34, top = st.y + st.h * .34; const g = c.createLinearGradient(cx - w, 0, cx + w, 0); g.addColorStop(0, '#8a4a28'); g.addColorStop(.4, '#d08a5a'); g.addColorStop(1, '#6a3418'); c.fillStyle = g; c.beginPath(); c.moveTo(cx - w * 1.15, st.y + st.h - 6); c.lineTo(cx - w, top); c.lineTo(cx + w, top); c.lineTo(cx + w * 1.15, st.y + st.h - 6); c.fill();
      c.strokeStyle = 'rgba(255,220,180,.25)'; c.lineWidth = 1; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(cx - w * (1 + i * .04), top + i * (st.h * .16)); c.lineTo(cx + w * (1 + i * .04), top + i * (st.h * .16)); c.stroke(); }
      ell(c, cx, top, w, s * .1, '#4a2210'); const glowK = hot ? .7 + .3 * Math.sin(t * 5) : .25; const rg = c.createRadialGradient(cx, top, 1, cx, top, w); rg.addColorStop(0, `rgba(255,180,60,${glowK})`); rg.addColorStop(.6, `rgba(255,80,20,${glowK * .6})`); rg.addColorStop(1, 'rgba(60,10,0,.8)'); ell(c, cx, top, w * .9, s * .08, rg);
      if (hot) { c.globalAlpha = .5 * glowK; c.drawImage(GLOW_O, cx - w * 1.6, top - w * 1.1, w * 3.2, w * 2); c.globalAlpha = 1; for (let i = 0; i < 3; i++) { const k = (t * 1.3 + i / 3) % 1; circ(c, cx + Math.sin(t * 3 + i * 2) * w * .4, top - k * s * .2, 1.5, `rgba(255,${Math.round(180 - k * 100)},60,${1 - k})`); } }
      if (it) drawWork(c, it, 'tandoor', cx, top - s * .06, s * .85, t); }
    else if (st.type === 'board') { const bw = st.w * .78, bh = st.h * .5, bx = cx - bw / 2, byy = st.y + st.h * .3; c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, bx + 3, byy + 5, bw, bh, 10); c.fill(); const g = c.createLinearGradient(0, byy, 0, byy + bh); g.addColorStop(0, '#e8b878'); g.addColorStop(1, '#b8803a'); c.fillStyle = g; rr(c, bx, byy, bw, bh, 10); c.fill(); c.strokeStyle = 'rgba(120,70,20,.3)'; c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(bx + 8, byy + 8 + i * bh / 4); c.quadraticCurveTo(cx, byy + 12 + i * bh / 4, bx + bw - 8, byy + 6 + i * bh / 4); c.stroke(); }
      if (it) drawWork(c, it, 'board', cx, byy + bh * .5, Math.min(st.w * .9, st.h * 1.1), t);
      const kn = st.knife, kx = bx + bw * .82, ky = byy - 6 + Math.sin(kn * Math.PI) * 10; c.save(); c.translate(kx, ky); c.rotate(-.5 + kn * .5); c.fillStyle = '#d8dee8'; c.beginPath(); c.moveTo(0, 0); c.lineTo(st.w * .2, -4); c.lineTo(st.w * .2, 4); c.lineTo(0, 6); c.fill(); c.fillStyle = '#3a2a1a'; rr(c, -st.w * .1, -1, st.w * .1, 7, 2); c.fill(); c.restore(); }
    else if (st.type === 'jug') { if (it) drawWork(c, it, 'jug', cx, st.y + st.h * .55, Math.min(st.w * .9, st.h), t); else { c.fillStyle = 'rgba(220,235,255,.45)'; const r = Math.min(st.w * .9, st.h) * .3, y = st.y + st.h * .55; c.beginPath(); c.moveTo(cx - r * .9, y - r * 1.2); c.lineTo(cx + r * .9, y - r * 1.2); c.lineTo(cx + r * .7, y + r * .9); c.lineTo(cx - r * .7, y + r * .9); c.closePath(); c.fill(); c.strokeStyle = 'rgba(160,190,230,.9)'; c.lineWidth = 1.5; c.stroke(); } }
    c.restore();
    // status: progress bar, prompts, labels
    const dark = STN[st.type].heat;
    if (!it) { txt(c, STN[st.type].n, cx, st.y + 13, 11, dark ? 'rgba(255,255,255,.7)' : 'rgba(40,30,20,.55)', 'center', 900, false); return; }
    const bx = st.x + 10, bw = st.w - 20, byy = st.y + 6, sp = D[it.dk].steps[it.step];
    if (it.state === 'cook' || it.state === 'work') { c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, bx, byy, bw, 9, 4.5); c.fill(); c.fillStyle = it.state === 'work' ? '#5fd3ff' : '#7dff8a'; rr(c, bx, byy, Math.max(9, bw * it.p), 9, 4.5); c.fill(); }
    if (it.state === 'work') pill(c, cx, st.y + st.h - 14, sp.v + ' x' + (sp.n - it.n), '#5fd3ff', '#06283a', t, true);
    if (it.ev) pill(c, cx, st.y + st.h * .5, it.ev + '!', '#ffe14d', '#3a1800', t, true);
    if (it.state === 'ready') { const k = it.burnT / burnMax(); if (dark) { c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, bx, byy, bw, 9, 4.5); c.fill(); c.fillStyle = k > .6 ? '#ff3b5c' : '#ffd23a'; rr(c, bx, byy, Math.max(9, bw * (1 - k)), 9, 4.5); c.fill(); }
      const late = dark && k > .6; pill(c, cx, st.y + st.h - 14, late ? 'JALDI UTHAO!' : 'UTHAO', late ? '#ff5a7a' : '#7dff8a', late ? '#fff' : '#062a12', t, late);
      circ(c, st.x + st.w - 14, st.y + 24, 10, '#1fbf5a'); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(st.x + st.w - 19, st.y + 24); c.lineTo(st.x + st.w - 15, st.y + 28); c.lineTo(st.x + st.w - 9, st.y + 19); c.stroke(); }
    if (it.state === 'burnt') pill(c, cx, st.y + st.h - 14, 'JAL GAYA: TAP', '#555555', '#fff', t, false);
    txt(c, D[it.dk].n, cx, st.y + 22, 10, dark ? '#fff' : '#3a2410', 'center', 900, false);
  }
  function pill(c, x, y, s, bgc, fg, t, pulse) { c.font = font(12, 900); const w = c.measureText(s).width + 18, k = pulse ? 1 + .06 * Math.sin(t * 10) : 1; c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, -w / 2, -9, w, 22, 11); c.fill(); c.fillStyle = bgc; rr(c, -w / 2, -11, w, 22, 11); c.fill(); txt(c, s, 0, 0, 12, fg, 'center', 900, false); c.restore(); }
  function glowRect(c, r, t, col = '255,225,77') { const k = .55 + .45 * Math.sin(t * 9); c.strokeStyle = `rgba(${col},${.5 + k * .5})`; c.lineWidth = 4; rr(c, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 15); c.stroke(); c.fillStyle = `rgba(${col},${.08 + k * .1})`; rr(c, r.x, r.y, r.w, r.h, 14); c.fill(); }
  function drawHandItem(c, h, x, y, s) {
    ell(c, x + 4, y + s * .42, s * .4, s * .1, 'rgba(0,0,0,.25)');
    if (h.src === 'tray' || h.step >= D[h.dk].steps.length || D[h.dk].steps[h.step].s === 'garnish') c.drawImage(dishSprite(h.dk, s), x - s / 2, y - s / 2, s, s);
    else if (h.src === 'pantry') drawRaw(c, D[h.dk].raw, x, y, s);
    else { ell(c, x, y + s * .12, s * .42, s * .16, '#a8b0bc'); ell(c, x, y + s * .08, s * .4, s * .13, '#e0e6ee'); drawWork(c, Object.assign({}, h.keep, { state: 'done', burnT: 0, ev: null, flip: 0 }), D[h.dk].steps[h.step - 1].s, x, y + s * .05, s * .8, 0); }
  }
  function draw(c, t) {
    renderBg(); c.drawImage(bg, 0, 0, W, H);
    const k = clamp(timeLeft / DAYLEN, 0, 1); c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, 10, L.custY + 6, W - 20, 9, 4.5); c.fill(); c.fillStyle = k < .15 ? '#ff3b5c' : '#ff9a1a'; rr(c, 10, L.custY + 6, Math.max(9, (W - 20) * k), 9, 4.5); c.fill();
    // customers
    const fr = clamp(L.custH * .16, 22, 36);
    for (let i = 0; i < 3; i++) { const cs = custs[i]; if (!cs) continue; const r = L.cust[i], x = r.x + r.w / 2, y = r.y + r.h - fr * 1.2;
      let off = 0, alpha = 1; if (cs.t < .4) off = (1 - cs.t / .4) * 50; if (cs.leaving) { off = cs.leaveT * 60; alpha = 1 - cs.leaveT; }
      if (hand && isTarget(hand, 'cust', i)) glowRect(c, { x: r.x + 4, y: r.y + 20, w: r.w - 8, h: r.h - 22 }, t, '125,255,138');
      c.save(); c.globalAlpha = Math.max(0, alpha); c.beginPath(); c.rect(r.x, r.y, r.w, r.h + 2); c.clip();
      const mood = cs.leaving ? (cs.happy ? 1 : 0) : cs.pat / cs.patMax;
      person(c, cs.k, x, y + off - cs.bounce * 8 + Math.sin(cs.t * 3) * 1.2, fr, mood, cs.t);
      if (!cs.leaving) { // order bubble
        const n = cs.order.length, bw = n > 1 ? Math.min(r.w - 8, 118) : 78, bh = clamp(L.custH - fr * 3.3 - 22, 44, 70), bx = x - bw / 2, by = r.y + 20;
        c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, bx + 2, by + 4, bw, bh, 14); c.fill(); c.fillStyle = '#fff'; rr(c, bx, by, bw, bh, 14); c.fill(); c.beginPath(); c.moveTo(x - 7, by + bh - 1); c.lineTo(x, by + bh + 8); c.lineTo(x + 7, by + bh - 1); c.fill();
        const ds = Math.min(bh - 10, (bw - 8) / n); cs.order.forEach((o, j) => { const dx = bx + bw / 2 + (j - (n - 1) / 2) * ds; c.globalAlpha = cs.got[j] ? .3 * alpha : alpha; c.drawImage(dishSprite(o, ds), dx - ds / 2, by + 1, ds, ds); if (cs.got[j]) { c.globalAlpha = alpha; c.strokeStyle = '#1fbf5a'; c.lineWidth = 4; c.beginPath(); c.moveTo(dx - 8, by + ds / 2); c.lineTo(dx - 2, by + ds / 2 + 6); c.lineTo(dx + 9, by + ds / 2 - 7); c.stroke(); } });
        c.globalAlpha = alpha; c.fillStyle = 'rgba(0,0,0,.12)'; rr(c, bx + 8, by + bh - 9, bw - 16, 5, 2.5); c.fill(); c.fillStyle = mood > .5 ? '#1fbf5a' : mood > .25 ? '#ffb21a' : '#ff3b5c'; rr(c, bx + 8, by + bh - 9, Math.max(1, (bw - 16) * mood), 5, 2.5); c.fill();
        if (mood < .25 && (t * 4 | 0) % 2) txt(c, '!', bx + bw - 6, by + 6, 16, '#ff3b5c', 'center', 900);
      } else txt(c, cs.happy ? 'Shukriya!' : 'Hunh!', x, y - fr * 1.6, 15, cs.happy ? '#1fbf5a' : '#ff3b5c', 'center', 900);
      c.restore(); }
    // tray slots on the counter
    tray.forEach((tt, i) => { const r = L.tray[i], x = r.x + r.w / 2, y = r.y + r.h * .55;
      ell(c, x, y + r.h * .22, r.w * .44, r.h * .17, 'rgba(80,90,110,.35)'); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.5; c.stroke();
      if (hand && isTarget(hand, 'tray', i)) { if (hand.src === 'tray') c.globalAlpha = .35; glowRect(c, r, t); c.globalAlpha = 1; }
      if (tt) { const s = Math.min(r.w, r.h) * .98; c.drawImage(dishSprite(tt.dk, s), x - s / 2, y - s * .55, s, s); if (!COLD.has(tt.dk)) steam(c, x, y - s * .3, s, t + i * 1.7); if (tt.fresh) { c.globalAlpha = tt.fresh; c.drawImage(GLOW_Y, x - s * .6, y - s * .7, s * 1.2, s * 1.2); c.globalAlpha = 1; }
        if (tt.garn > 0) pill(c, x, r.y + r.h - 8, D[tt.dk].steps[D[tt.dk].steps.length - 1].v + ' x' + tt.garn, '#ffe14d', '#3a1800', t, true);
        else if (!hand && custs.some(cc => cc && !cc.leaving && cc.order.some((o, j) => o === tt.dk && !cc.got[j]))) { const kk = .5 + .5 * Math.sin(t * 6); c.strokeStyle = `rgba(125,255,138,${.4 + kk * .5})`; c.lineWidth = 2.5; rr(c, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 12); c.stroke(); } }
    });
    { const b = L.bin, x = b.x + b.w / 2; if (hand && hand.src !== 'pantry') glowRect(c, b, t, '255,120,120'); c.fillStyle = '#3a8a5a'; rr(c, x - b.w * .32, b.y + 14, b.w * .64, b.h - 20, 6); c.fill(); c.fillStyle = '#2a6a42'; rr(c, x - b.w * .4, b.y + 6, b.w * .8, 10, 4); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(x + i * b.w * .15, b.y + 22); c.lineTo(x + i * b.w * .15, b.y + b.h - 12); c.stroke(); } }
    const hint = hand ? (hand.src === 'tray' ? 'Ab us customer ko tap karo jis ne yeh manga' : 'Ab chamakti jagah tap karo (ya kheench ke chhoro)') : (tut === 0 ? 'Neeche menu se ' + D[menu[0]].n + ' tap karo' : tut === 3 ? 'Peela button aaye to station tap karo!' : 'Cheez uthao (tap), phir chamakti jagah tap karo');
    txt(c, hint, W / 2, L.hintY, 12, hand ? '#c06a00' : '#2a3a5a', 'center', 900, false);
    stations.forEach(st => { utensil(c, st, t); if (st.glow > .02) { c.globalAlpha = st.glow; glowRect(c, st, t); txt(c, 'YAHAN', st.x + st.w / 2, st.y + st.h - 14, 13, '#ffe14d', 'center', 900); c.globalAlpha = 1; } });
    for (const p of puffs) { const k2 = p.t / p.life; c.fillStyle = `rgba(${p.col},${(1 - k2) * p.a})`; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
    // pantry (today's menu)
    menu.forEach((dk, i) => { const r = L.pan[i], sel = hand && hand.src === 'pantry' && hand.i === i;
      c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, r.x, r.y + 4, r.w, r.h, 14); c.fill(); const g = c.createLinearGradient(0, r.y, 0, r.y + r.h); g.addColorStop(0, sel ? '#fff6c2' : '#ffe9b0'); g.addColorStop(1, sel ? '#ffd23a' : '#e0a04a'); c.fillStyle = g; rr(c, r.x, r.y, r.w, r.h, 14); c.fill();
      if (sel) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); }
      const s = Math.min(r.h * .96, r.w * .45); c.drawImage(dishSprite(dk, s), r.x + 2, r.y + (r.h - s) / 2, s, s);
      const tx = r.x + s + 2, tw = r.w - s - 6; txt(c, D[dk].n, tx + tw / 2, r.y + r.h * .36, Math.min(13, tw / D[dk].n.length * 1.9), '#3a1800', 'center', 900, false);
      { const st = D[dk].steps.map(x => x.s === 'garnish' ? 'Sajao' : STN[x.s].n).join(' › '); txt(c, st, tx + tw / 2, r.y + r.h * .7, Math.min(11, tw / st.length * 1.85), 'rgba(58,24,0,.75)', 'center', 800, false); }
      if (tut === 0 && i === 0) { c.globalAlpha = .6 + .4 * Math.sin(t * 7); c.strokeStyle = '#ff3fd0'; c.lineWidth = 4; rr(c, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 16); c.stroke(); c.globalAlpha = 1; }
    });
    for (const f of flyC) { const x = lerp(f.x, W / 2, f.t), y = lerp(f.y, MG.top - 30, f.t) - Math.sin(f.t * Math.PI) * 40; coin(c, x, y, 10); }
    if (hand) { const s = 62; let x = hand.x, y = hand.y; if (!hand.drag) { x = clamp(hand.ax, 36, W - 36); y = hand.ay - 34 + Math.sin(t * 6) * 3; } drawHandItem(c, hand, x, y, s); if (!hand.drag) { c.strokeStyle = 'rgba(255,225,77,.95)'; c.lineWidth = 3; c.setLineDash([6, 5]); c.beginPath(); c.arc(x, y, s * .52, 0, TAU); c.stroke(); c.setLineDash([]); } }
    if (msgT > 0 && msg) { c.globalAlpha = Math.min(1, msgT * 3); c.font = font(13, 800); const w = Math.min(W - 20, c.measureText(msg).width + 30); c.fillStyle = 'rgba(0,0,0,.78)'; rr(c, W / 2 - w / 2, L.trayY - 36, w, 30, 15); c.fill(); txt(c, msg, W / 2, L.trayY - 21, 13, '#fff'); c.globalAlpha = 1; }
    if (bannerT > 0) { const ms = menu.map(k2 => D[k2].n).join(' · '); c.globalAlpha = Math.min(1, bannerT * 2); c.fillStyle = 'rgba(30,10,0,.84)'; rr(c, 20, L.stY + 10, W - 40, 92, 18); c.fill(); txt(c, 'Din ' + day + ': Aaj ka menu', W / 2, L.stY + 32, 20, '#ffd75a', 'center', 900); txt(c, ms, W / 2, L.stY + 58, Math.min(13, (W - 60) / ms.length * 1.9), '#fff', 'center', 800); txt(c, 'Target: ' + target() + ' coins', W / 2, L.stY + 82, 13, '#7dff8a', 'center', 900); c.globalAlpha = 1; }
  }

  /* ---------------- input ---------------- */
  function rectsAll() {
    const a = []; L.pan.forEach((r, i) => a.push({ kind: 'pan', i, r })); stations.forEach((st, i) => a.push({ kind: 'st', i, r: st })); L.tray.forEach((r, i) => a.push({ kind: 'tray', i, r })); a.push({ kind: 'bin', i: 0, r: L.bin }); L.cust.forEach((r, i) => a.push({ kind: 'cust', i, r })); return a;
  }
  function hitAt(x, y) { // exact hit, else the nearest box within 22 px (no accidental misses in the gaps)
    let best = null, bd = 22; for (const h of rectsAll()) { const r = h.r, dx = Math.max(r.x - x, 0, x - (r.x + r.w)), dy = Math.max(r.y - y, 0, y - (r.y + r.h)), d = Math.hypot(dx, dy); if (d === 0) return h; if (d < bd) { bd = d; best = h; } } return best;
  }
  function down(x, y, id) {
    if (ended || press) return; const h = hitAt(x, y); press = { id, x0: x, y0: y, h, moved: false, picked: false };
    if (!hand && h) { const got = pickFrom(h); if (got) { hand = Object.assign(got, { x, y, ax: x, ay: y, drag: false }); press.picked = true; if (tut === 0 && h.kind === 'pan') tut = 1; } }
  }
  function move(x, y, id) { if (!press || press.id !== id) return; if (Math.hypot(x - press.x0, y - press.y0) > 14) press.moved = true; if (hand && press.moved) { hand.drag = true; hand.x = x; hand.y = y; } }
  function up(x, y, id) {
    if (!press || press.id !== id) return; const p = press; press = null; if (ended || !hand) return;
    if (p.picked && !p.moved) { hand.ax = x; hand.ay = y; return; } // picked with a tap: now wait for the second tap
    const tg = p.moved ? hitAt(x, y) : p.h;
    const srcKind = hand.src === 'pantry' ? 'pan' : hand.src;
    if (tg && !p.moved && tg.kind === srcKind && tg.i === hand.i) { if (hand.src !== 'pantry') putBack(hand); else AU.tone(400, .05, 'triangle', .12); hand = null; return; } // tapped the source again: put it back
    if (tg && tg.kind === 'pan' && hand.src === 'pantry' && !p.moved) { hand = Object.assign(pickFrom(tg), { x, y, ax: x, ay: y, drag: false }); return; } // switch to another menu item
    if (placeAt(hand, tg)) { hand.drag = false; hand = null; return; }
    if (!tg || (p.moved && tg.kind === 'pan')) { putBack(hand); hand = null; if (p.moved) say('Wapas rakh diya'); return; }
    snd.no(); const ts = targetsFor(hand).filter(x2 => x2.kind !== 'bin');
    say(ts.length ? 'Yahan nahi! Chamakti jagah par rakho' : hand.src === 'tray' ? 'Abhi kisi ne yeh nahi manga' : 'Koi jagah khaali nahi: pehle khaali karo', 1.6);
    if (p.moved) { putBack(hand); hand = null; }
  }

  if (/test=1/.test(location.search)) window.__kit = {
    get s() { return { day, coins, wallet, menu, hand: hand ? hand.dk + '@' + hand.src : null, stations: stations.map(st => st.type + ':' + (st.it ? st.it.dk + '/' + st.it.state + '/' + st.it.p.toFixed(2) + (st.it.ev ? '/' + st.it.ev : '') : '-')), tray: tray.map(t => t ? t.dk + (t.garn ? '/g' + t.garn : '') : '-'), custs: custs.map(c => c ? c.order.join('+') + (c.leaving ? '(leaving)' : '') : '-'), served, timeLeft }; },
    center(kind, i) { const h = rectsAll().find(a => a.kind === kind && a.i === i); return h ? { x: h.r.x + h.r.w / 2, y: h.r.y + h.r.h / 2 } : null; },
    spawn(order, slot = 0) { custs[slot] = { k: [2, 1, 5][slot] || 3, order, got: order.map(() => false), pat: 99, patMax: 99, t: 1, leaving: false, leaveT: 0, bounce: 0 }; },
    fast() { stations.forEach(st => { if (st.it && st.it.state === 'cook' && !st.it.ev) st.it.p = Math.max(st.it.p, .99); }); },
    putTray(i, dk) { tray[i] = { dk, garn: 0, fresh: 0 }; },
    setDay(d) { store.set('kitchen_day', d); }, noBanner() { bannerT = 0; }, freeze() { spawnT = 1e9; },
    burn(i) { const it = stations[i].it; if (it) { it.state = 'ready'; it.p = 1; it.burnT = burnMax() * .8; } }
  };

  MG.register({
    id: 'kitchen', name: 'Ammi ka Kitchen', sub: '26 desi khane, din ba din', grad: ['#ffb21a', '#ff5a3d'],
    music: { bpm: 108, key: 'Bb', scale: KAFI, prog: [0, 3, 4, 3], arp: [0, 4, 7, 4, 2, 4, 7, 9], mel: [4, null, 5, 4, 2, null, 0, 2, 4, null, 7, 5], wave: 'triangle', perc: true },
    howto: ['Har cheez ek hi tareeqe se: <b style="all:unset;color:#ffd75a">TAP karke uthao</b>, phir <b style="all:unset;color:#ffd75a">chamakti jagah TAP</b> karo. (Kheench ke chhorna bhi chalta hai.)', 'Neeche menu se khana chuno (jaise Paratha). Takhte par tap tap karke belo/kaato, phir tawa, karahi, degchi ya tandoor par rakho.', '"HILAO!" ya "PALTO!" aaye to us station ko tap karo. "UTHAO" aaye to jaldi uthao, warna jal jayega!', 'Tayyar khana counter par rakho, "SAJAO" ho to tap karo, phir customer ko tap karke do. Coins se Dukaan mein naye chulhe aur karahi lo.'],
    start, update, draw, resize() { layout(); },
    down, move, up,
    onPanel(a) {
      if (a === 'shop') { showPanel(shopHtml()); return; }
      if (a.startsWith('buy:')) { const u = UPG.find(x => x.id === a.slice(4)), l = lvl(u.id), cost = u.cost[l]; if (l < u.cost.length && wallet >= cost) { wallet -= cost; upg[u.id] = l + 1; store.set('kitchen_up', upg); store.set('kitchen_coins', wallet); snd.buy(); } else SFX.bad(); showPanel(shopHtml()); }
    },
    preview(c, w, h, t) {
      const cx = w / 2, cy = h * .62, s = Math.min(w * .7, 90);
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, fx = cx + Math.cos(a) * s * .28, fy = cy + 16 + Math.sin(a) * s * .07, fh = 7 + Math.sin(t * 20 + i * 2) * 3; c.fillStyle = 'rgba(80,140,255,.85)'; c.beginPath(); c.moveTo(fx - 3, fy); c.quadraticCurveTo(fx, fy - fh * 2, fx + 3, fy); c.fill(); }
      c.fillStyle = '#202026'; c.beginPath(); c.ellipse(cx, cy, s * .46, s * .26, 0, 0, Math.PI); c.fill(); ell(c, cx, cy, s * .46, s * .13, '#3a3a44'); ell(c, cx, cy, s * .4, s * .1, '#e0b040');
      drawWork(c, { dk: 'samosa', step: 1, p: (t * .25) % 1, state: 'cook', burnT: 0, flip: 0, wob: 0 }, 'karahi', cx, cy, s, t);
      person(c, 2, w * .16, h * .3, 15, 1, t); person(c, 1, w * .84, h * .3, 15, .8, t);
      for (let i = 0; i < 3; i++) { const k2 = (t * .7 + i / 3) % 1; c.fillStyle = `rgba(255,255,255,${(1 - k2) * .6})`; c.beginPath(); c.arc(cx + Math.sin(t * 2 + i * 2) * 10, cy - 14 - k2 * 36, 4 + k2 * 6, 0, TAU); c.fill(); }
    }
  });
  const GLOW_Y = glowSprite(40, 'rgba(255,240,150,.9)'), GLOW_O = glowSprite(40, 'rgba(255,140,40,.9)'), GLOW_B = glowSprite(40, 'rgba(90,150,255,.8)');
})();
