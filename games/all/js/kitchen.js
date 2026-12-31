'use strict';
/* 7. Ammi ka Kitchen: time-management cooking of Pakistani dishes. Tap an ingredient, chop on the board,
   fry on the tawa or in the kadhai, stir the degchi, then tap the plate to serve the customer who ordered it.
   Each day has a coin target; reaching it unlocks a new dish. Only utensils and food are shown in the kitchen;
   customers are simple round cartoon faces (women wear a hijab or dupatta covering the hair). */
(() => {
  const DISH = {
    anda: { name: 'Anda Fry', ing: 'egg', steps: ['tawa'], price: 10, day: 1 },
    chai: { name: 'Chai', ing: 'chai', steps: ['ketli'], stir: 1, price: 8, day: 1 },
    paratha: { name: 'Paratha', ing: 'atta', steps: ['board', 'tawa'], price: 12, day: 2 },
    pakora: { name: 'Pakora', ing: 'pyaaz', steps: ['board', 'kadhai'], price: 15, day: 3 },
    samosa: { name: 'Samosa', ing: 'aloo', steps: ['board', 'kadhai'], price: 15, day: 4 },
    biryani: { name: 'Biryani', ing: 'chawal', steps: ['degchi'], stir: 2, price: 25, day: 5 }
  };
  const ORDER = ['anda', 'chai', 'paratha', 'pakora', 'samosa', 'biryani'];
  const ING = { egg: 'Anda', chai: 'Chai patti', atta: 'Atta', pyaaz: 'Pyaaz', aloo: 'Aloo', chawal: 'Chawal' };
  const COOK = { tawa: 4.2, ketli: 5, kadhai: 5, degchi: 8 };
  const TAPS = 4, BURN = 7, DAYLEN = 100;
  let day, coins, timeLeft, stations, plates, custs, spawnT, served, lostC, msg, msgT, L, ended, flyC, tutT, dayStarted;
  const unlocked = () => ORDER.filter(k => DISH[k].day <= day);
  const target = () => [0, 60, 90, 120, 150, 180][Math.min(day, 5)] + Math.max(0, day - 5) * 25;

  function layout() {
    const top = MG.top, bot = H - MG.bottom;
    const cust = { y: top + 2, h: 178 }, binsH = 92, binsY = bot - binsH - 8;
    let free = binsY - (cust.y + cust.h + 14); const rows = [70, 104, 92]; const left = Math.max(0, free - 266 - 4 * 22);
    cust.h += Math.min(80, left * .5); free = binsY - (cust.y + cust.h + 14); const gap = Math.max(8, (free - 266) / 4);
    let y = cust.y + cust.h + 14 + gap; const platesY = y; y += rows[0] + gap; const stoveY = y; y += rows[1] + gap; const boardY = y;
    L = { top, cust, platesY, stoveY, boardY, binsY, binsH };
    // stations
    const bw = (W - 24) / 5, types = ['ketli', 'tawa', 'tawa', 'kadhai', 'degchi'];
    const old = stations; stations = types.map((t, i) => ({ type: t, x: 12 + i * bw, y: stoveY, w: bw, h: 104, item: old ? old[i].item : null }));
    const bdw = (W - 36) * .38; stations.push({ type: 'board', x: 12, y: boardY, w: bdw, h: 92, item: old ? old[5].item : null }, { type: 'board', x: 24 + bdw, y: boardY, w: bdw, h: 92, item: old ? old[6].item : null });
    L.bin = { x: W - 12 - (W - 36) * .2, y: boardY + 6, w: (W - 36) * .2, h: 84 };
    const pw = (W - 24) / 3; const oldP = plates; plates = [0, 1, 2].map(i => ({ x: 12 + i * pw, y: platesY, w: pw, h: 70, dish: oldP ? oldP[i].dish : null, shake: 0 }));
  }
  function start() {
    day = store.get('kitchen_day', 1); coins = 0; timeLeft = DAYLEN; stations = null; plates = null; custs = [null, null, null]; spawnT = 1; served = 0; lostC = 0; msgT = 0; ended = false; flyC = []; tutT = 0; dayStarted = false;
    layout(); MG.setScore(0); info();
    setTimeout(() => { if (cur && cur.id === 'kitchen') { const nd = ORDER.find(k => DISH[k].day === day); MG.pop(`Din ${day}` + (nd && day > 1 ? `: naya ${DISH[nd].name}!` : ''), '#ffd75a', 28); } }, 300);
  }
  function info() { MG.setInfo(`Din ${day}  ·  Coins ${coins}/${target()}  ·  ${Math.ceil(timeLeft)}s`); }
  function say(m) { msg = m; msgT = 1.6; }
  function freeStation(type) { return stations.find(s => s.type === type && !s.item); }
  function addIngredient(ing) {
    const dk = ORDER.find(k => DISH[k].ing === ing); if (DISH[dk].day > day) { say('Yeh din ' + DISH[dk].day + ' par khulega'); SFX.bad(); return; }
    const st = freeStation(DISH[dk].steps[0]); if (!st) { say('Jagah nahi! Pehle khaali karo'); SFX.bad(); return; }
    st.item = newItem(dk, 0); AU.tone(500, .06, 'triangle', .18, 700); if (st.type !== 'board') sizzleStart();
  }
  function newItem(dk, step) { const d = DISH[dk], tp = d.steps[step]; const stirs = []; if (tp !== 'board' && d.stir) for (let i = 0; i < d.stir; i++) stirs.push((i + 1) / (d.stir + 1)); return { dk, step, prog: 0, state: tp === 'board' ? 'work' : 'cook', burnT: 0, stirs, needStir: false, wob: 0 }; }
  function tapStation(st) {
    const it = st.item; if (!it) return;
    if (st.type === 'board') {
      if (it.state === 'work') { it.prog = Math.min(1, it.prog + 1 / TAPS); it.wob = 1; AU.noise(.04, .3, 3000, 2); AU.tone(900, .03, 'square', .05); for (let i = 0; i < 5; i++) MG.parts.add({ x: st.x + st.w / 2 + rnd(-20, 20), y: st.y + st.h / 2, vx: rnd(-90, 90), vy: rnd(-160, -60), g: 500, r: rnd(2, 4), col: it.dk === 'pakora' ? '#c890d0' : it.dk === 'samosa' ? '#e8d090' : '#f0e0b0', life: .5, shape: 1, spin: 8 }); if (it.prog >= 1) { it.state = 'ready'; SFX.good(); moveOn(st); } return; }
      if (it.state === 'ready') moveOn(st); return;
    }
    if (it.state === 'burnt') { st.item = null; say('Jal gaya: dustbin mein'); AU.noise(.2, .2, 300, 1, 'lowpass'); return; }
    if (it.needStir) { it.needStir = false; it.stirs.shift(); it.wob = 1; AU.noise(.25, .18, 700, 1.5, 'bandpass', 0, 1400); MG.add(0); return; }
    if (it.state === 'ready') moveOn(st);
    else { say(it.state === 'cook' ? 'Abhi pak raha hai...' : ''); }
  }
  function moveOn(st) {
    const it = st.item, d = DISH[it.dk], nx = it.step + 1;
    if (nx < d.steps.length) { const ns = freeStation(d.steps[nx]); if (!ns) { say('Agli jagah khaali nahi'); SFX.bad(); return; } st.item = null; ns.item = newItem(it.dk, nx); sizzleStart(); AU.tone(600, .06, 'triangle', .15); return; }
    const p = plates.find(p => !p.dish); if (!p) { say('Plate khaali karo! Pehle serve karo'); SFX.bad(); return; }
    st.item = null; p.dish = it.dk; p.fresh = 1; AU.tone(1046, .08, 'sine', .2); AU.tone(1318, .1, 'sine', .15, 0, .05);
    if (it.burnTpenalty) {}
  }
  function servePlate(p) {
    if (!p.dish) return; let best = -1;
    custs.forEach((c, i) => { if (c && !c.leaving && c.order === p.dish && (best < 0 || c.pat < custs[best].pat)) best = i; });
    if (best < 0) { p.shake = .4; say('Kisi ne yeh nahi manga'); SFX.bad(); return; }
    const c = custs[best], tip = Math.round(c.pat / c.patMax * 8), earned = DISH[p.dish].price + tip;
    coins += earned; served++; MG.setScore(coins); c.leaving = true; c.happy = true; c.leaveT = 0; p.dish = null;
    flyC.push({ x: slotX(best), y: L.cust.y + L.cust.h - 60, t: 0, n: earned }); SFX.coin(); MG.pop('+' + earned + ' coins', '#ffd75a', 24);
    MG.parts.burst(slotX(best), L.cust.y + L.cust.h - 60, 16, ['#ffd75a', '#fff', '#ff9a1a'], 200, { shape: 3 }); info();
  }
  const slotX = i => W * (i * 2 + 1) / 6;
  let sizzleCD = 0; function sizzleStart() { if (sizzleCD <= 0) { AU.noise(.5, .06, 5000, .6, 'highpass'); sizzleCD = .5; } }
  function update(dt) {
    tutT += dt; sizzleCD -= dt; if (msgT > 0) msgT -= dt;
    if (ended) return;
    timeLeft -= dt; if ((timeLeft | 0) !== ((timeLeft + dt) | 0)) info();
    if (timeLeft <= 0) { endDay(); return; }
    // customers
    spawnT -= dt; if (spawnT <= 0 && timeLeft > 8) { const free = [0, 1, 2].filter(i => !custs[i]); if (free.length) { const i = pick(free), u = unlocked(); const pm = Math.max(20, 34 - day * 2); custs[i] = { face: rint(0, 5), order: pick(u), pat: pm, patMax: pm, t: 0, leaving: false, leaveT: 0 }; AU.tone(784, .08, 'sine', .15); AU.tone(988, .1, 'sine', .12, 0, .1); } spawnT = Math.max(3.5, 8 - day * .7) * rnd(.8, 1.2); }
    custs.forEach((c, i) => { if (!c) return; c.t += dt; if (c.leaving) { c.leaveT += dt; if (c.leaveT > .9) custs[i] = null; return; } c.pat -= dt; if (c.pat <= 0) { c.leaving = true; c.happy = false; c.leaveT = 0; lostC++; SFX.bad(); say('Customer naraz ho kar chala gaya'); } });
    // cooking
    let anyCook = false;
    for (const st of stations) { const it = st.item; if (!it) continue; it.wob = Math.max(0, it.wob - dt * 4);
      if (st.type === 'board') continue;
      if (it.state === 'cook') { anyCook = true; if (it.needStir) continue; it.prog += dt / COOK[st.type]; if (it.stirs.length && it.prog >= it.stirs[0]) { it.needStir = true; AU.tone(660, .08, 'square', .06); } if (it.prog >= 1) { it.prog = 1; it.state = 'ready'; AU.tone(1568, .12, 'sine', .15); AU.tone(2093, .12, 'sine', .1, 0, .1); } }
      else if (it.state === 'ready') { it.burnT += dt; if (it.burnT > BURN) { it.state = 'burnt'; AU.noise(.4, .2, 400, 1, 'lowpass'); say('Arre! Jal gaya'); } } }
    if (anyCook && Math.random() < dt * 1.5) AU.noise(.3, .025, 6000, .5, 'highpass');
    for (const p of plates) { p.shake = Math.max(0, p.shake - dt); if (p.fresh) p.fresh = Math.max(0, p.fresh - dt * 3); }
    for (const f of flyC) f.t += dt * 1.6; flyC = flyC.filter(f => f.t < 1);
  }
  function endDay() {
    ended = true; const win = coins >= target(); const next = ORDER.find(k => DISH[k].day === day + 1);
    if (win) store.set('kitchen_day', day + 1);
    MG.over({ win, title: win ? 'Din mukammal!' : 'Waqt khatam', sub: win ? (next ? 'Naya khana khula: ' + DISH[next].name + '!' : 'Agla din aur mushkil!') : `Target ${target()} coins tha, phir koshish karo`, score: coins,
      lines: [['Din', day], ['Coins / Target', coins + ' / ' + target()], ['Customers khush', served], ['Naraz gaye', lostC]], again: win ? 'Agla Din' : 'Phir Khelo', delay: 400 });
  }

  /* ---------------- art ---------------- */
  function face(c, k, x, y, r, mood) { // mood 1 happy .. 0 angry
    const skin = ['#f2c29a', '#e0a878', '#f5cfa8', '#c98d5e', '#eab78c', '#f0c8a0'][k];
    const hijab = { 2: '#ff6fa8', 3: '#2fb47a', 5: '#f4f4f4' }[k];
    if (hijab) { c.fillStyle = hijab; c.beginPath(); c.ellipse(x, y + r * .15, r * 1.22, r * 1.32, 0, 0, TAU); c.fill(); c.fillStyle = shade(hijab, -.15); c.beginPath(); c.ellipse(x, y + r * 1.05, r * 1.1, r * .45, 0, 0, TAU); c.fill(); }
    c.fillStyle = skin; c.beginPath(); c.ellipse(x, y, r * (hijab ? .82 : 1), r * (hijab ? .9 : 1), 0, 0, TAU); c.fill();
    if (hijab) { c.fillStyle = hijab; c.beginPath(); c.ellipse(x, y - r * .78, r * .9, r * .36, 0, 0, TAU); c.fill(); c.strokeStyle = shade(hijab, -.2); c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, r * .84, r * .92, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }
    if (k === 0) { c.fillStyle = '#2f6bff'; c.beginPath(); c.arc(x, y - r * .3, r, Math.PI, TAU); c.fill(); c.fillRect(x - r * 1.1, y - r * .35, r * 1.4, r * .2); }
    if (k === 1) { c.fillStyle = '#fafafa'; c.beginPath(); c.ellipse(x, y - r * .78, r * .82, r * .4, 0, Math.PI, TAU); c.fill(); c.fillRect(x - r * .82, y - r * .8, r * 1.64, r * .14); c.fillStyle = '#5a4a40'; c.beginPath(); c.ellipse(x, y + r * .62, r * .7, r * .45, 0, 0, Math.PI); c.fill(); }
    if (k === 4) { c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(x, y - r * .25, r * 1.02, Math.PI * 1.08, Math.PI * 1.92); c.lineTo(x, y - r * .7); c.fill(); }
    // eyes, brows, mouth
    const ey = y - r * .12; c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(x - r * .32, ey, r * .1, 0, TAU); c.arc(x + r * .32, ey, r * .1, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * .29, ey - r * .04, r * .035, 0, TAU); c.arc(x + r * .35, ey - r * .04, r * .035, 0, TAU); c.fill();
    if (mood < .35) { c.strokeStyle = '#2a1a10'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x - r * .48, ey - r * .3); c.lineTo(x - r * .18, ey - r * .2); c.moveTo(x + r * .48, ey - r * .3); c.lineTo(x + r * .18, ey - r * .2); c.stroke(); }
    if (k === 4) { c.fillStyle = '#2a1a10'; c.beginPath(); c.ellipse(x - r * .18, y + r * .3, r * .22, r * .08, .2, 0, TAU); c.ellipse(x + r * .18, y + r * .3, r * .22, r * .08, -.2, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,90,90,.3)'; c.beginPath(); c.arc(x - r * .55, y + r * .2, r * .14, 0, TAU); c.arc(x + r * .55, y + r * .2, r * .14, 0, TAU); c.fill();
    c.strokeStyle = '#7a2a1a'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); const my = y + r * .45, cv = (mood - .45) * r * .6; c.moveTo(x - r * .28, my - cv * .3); c.quadraticCurveTo(x, my + cv, x + r * .28, my - cv * .3); c.stroke();
  }
  function plateArt(c, x, y, r) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x + 2, y + 5, r, r * .42, 0, 0, TAU); c.fill(); c.fillStyle = '#f8f8ff'; c.beginPath(); c.ellipse(x, y, r, r * .42, 0, 0, TAU); c.fill(); c.strokeStyle = '#2f6bd8'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, y, r * .86, r * .34, 0, 0, TAU); c.stroke(); c.fillStyle = '#e8ecf8'; c.beginPath(); c.ellipse(x, y + 1, r * .62, r * .24, 0, 0, TAU); c.fill(); }
  function blob(c, x, y, r, n, seed) { c.beginPath(); for (let i = 0; i <= n; i++) { const a = i * TAU / n, k = 1 + Math.sin(i * 2.3 + seed) * .12; c.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k * .8); } c.fill(); }
  // phase: raw | board (p) | cook (p) | ready | burnt | plate
  function food(c, dk, phase, x, y, s, p = 0) {
    const burnt = phase === 'burnt';
    if (dk === 'anda') {
      if (phase === 'raw') { c.fillStyle = '#fff8ec'; c.beginPath(); c.ellipse(x, y, s * .22, s * .28, 0, 0, TAU); c.fill(); return; }
      c.fillStyle = burnt ? '#3a2a1a' : phase === 'cook' ? `rgb(255,255,${Math.round(255 - p * 40)})` : '#fffdf2'; blob(c, x, y, s * .36, 10, 1);
      if (!burnt && (phase !== 'cook' || p > .3)) { c.strokeStyle = 'rgba(210,140,40,.7)'; c.lineWidth = 2; c.stroke(); }
      c.fillStyle = burnt ? '#1a1008' : '#ffb21a'; c.beginPath(); c.arc(x + s * .04, y - s * .02, s * .12, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(x, y - s * .06, s * .04, 0, TAU); c.fill();
      if (phase === 'plate' || phase === 'ready') { c.fillStyle = '#e0142a'; for (let i = 0; i < 4; i++) c.fillRect(x - s * .2 + i * s * .12, y + s * .12 - (i % 2) * 4, 2.5, 2.5); }
    } else if (dk === 'chai') {
      if (phase === 'raw') { c.fillStyle = '#7a4a2a'; rr(c, x - s * .18, y - s * .22, s * .36, s * .44, 4); c.fill(); c.fillStyle = '#ffd23a'; c.fillRect(x - s * .18, y - s * .05, s * .36, s * .1); return; }
      if (phase === 'cook' || phase === 'burnt' || phase === 'ready') { c.fillStyle = burnt ? '#2a1a10' : `rgb(${Math.round(240 - p * 70)},${Math.round(225 - p * 100)},${Math.round(200 - p * 120)})`; c.beginPath(); c.ellipse(x, y, s * .3, s * .12, 0, 0, TAU); c.fill(); return; }
      // cup of tea
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - s * .22, y - s * .14); c.lineTo(x + s * .22, y - s * .14); c.lineTo(x + s * .16, y + s * .2); c.lineTo(x - s * .16, y + s * .2); c.closePath(); c.fill(); c.strokeStyle = '#7a8aa8'; c.lineWidth = 1.5; c.stroke();
      c.strokeStyle = '#7a8aa8'; c.lineWidth = 3.5; c.beginPath(); c.arc(x + s * .24, y, s * .09, -1.4, 1.4); c.stroke();
      c.fillStyle = '#b8743a'; c.beginPath(); c.ellipse(x, y - s * .14, s * .2, s * .05, 0, 0, TAU); c.fill();
      c.strokeStyle = '#2f6bd8'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - s * .19, y); c.lineTo(x + s * .19, y); c.stroke();
    } else if (dk === 'paratha') {
      if (phase === 'raw') { c.fillStyle = '#f0dcb0'; c.beginPath(); c.arc(x, y, s * .2, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(x - s * .06, y - s * .06, s * .07, 0, TAU); c.fill(); return; }
      const r = phase === 'board' ? s * (.2 + p * .2) : s * .4; const col = burnt ? '#3a2a1a' : phase === 'board' ? '#f0dcb0' : phase === 'cook' ? `rgb(${Math.round(240 - p * 20)},${Math.round(220 - p * 60)},${Math.round(176 - p * 100)})` : '#e8a848';
      c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, r * .8, 0, 0, TAU); c.fill();
      if (phase !== 'board' && !burnt && (phase !== 'cook' || p > .4)) { c.fillStyle = 'rgba(140,70,10,.55)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(x + Math.cos(i * 2.1) * r * .6, y + Math.sin(i * 1.7) * r * .45, 2.5 + (i % 3), 0, TAU); c.fill(); } c.strokeStyle = 'rgba(255,240,200,.5)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, r * .6, r * .45, 0, 0, TAU); c.stroke(); }
    } else if (dk === 'pakora' || dk === 'samosa') {
      const sam = dk === 'samosa';
      if (phase === 'raw') { if (sam) { c.fillStyle = '#c8954a'; blob(c, x, y, s * .22, 9, 3); c.fillStyle = '#8a5a2a'; c.fillRect(x - 3, y - 2, 2, 2); c.fillRect(x + 5, y + 4, 2, 2); } else { c.fillStyle = '#b04ab0'; c.beginPath(); c.arc(x, y + s * .03, s * .2, 0, TAU); c.fill(); c.strokeStyle = '#d080d0'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y + s * .03, s * .12, -2.5, -.6); c.stroke(); c.fillStyle = '#5a8a2a'; c.beginPath(); c.moveTo(x - 3, y - s * .16); c.lineTo(x, y - s * .32); c.lineTo(x + 3, y - s * .16); c.fill(); } return; }
      if (phase === 'board') { const n = 2 + Math.floor(p * 6); c.fillStyle = sam ? '#e8c880' : '#d8a0d8'; for (let i = 0; i < n; i++) c.fillRect(x - s * .25 + (i % 4) * s * .14, y - s * .1 + (i / 4 | 0) * s * .14, s * .1, s * .08); if (p > .7 && sam) { c.fillStyle = '#f5e6c0'; tri(c, x + s * .18, y + s * .05, s * .14); } return; }
      const col = burnt ? '#2a1a10' : phase === 'cook' ? `rgb(${Math.round(240 - p * 20)},${Math.round(220 - p * 70)},${Math.round(150 - p * 110)})` : '#d88a2a';
      c.fillStyle = col;
      if (sam) { tri(c, x - s * .14, y + s * .02, s * .17); tri(c, x + s * .14, y - s * .02, s * .17); if (phase !== 'cook') tri(c, x, y + s * .12, s * .15); }
      else { for (let i = 0; i < 5; i++) blob(c, x + Math.cos(i * 1.3) * s * .16, y + Math.sin(i * 1.3) * s * .08, s * .11, 8, i); if (!burnt) { c.fillStyle = 'rgba(120,60,0,.4)'; for (let i = 0; i < 8; i++) c.fillRect(x - s * .2 + i * s * .06, y - 2 + (i % 3) * 3, 2, 2); } }
      if (phase === 'plate') { c.fillStyle = '#2fa84a'; c.beginPath(); c.arc(x + s * .3, y + s * .08, s * .06, 0, TAU); c.fill(); }
    } else if (dk === 'biryani') {
      if (phase === 'raw') { c.fillStyle = '#e8e0d0'; rr(c, x - s * .2, y - s * .2, s * .4, s * .42, 6); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 10; i++) c.fillRect(x - s * .14 + (i % 4) * s * .08, y - s * .14 + (i / 4 | 0) * s * .1, 3, 1.6); return; }
      if (phase === 'cook' || phase === 'burnt' || phase === 'ready') { c.fillStyle = burnt ? '#2a1a10' : '#fff6e0'; c.beginPath(); c.ellipse(x, y, s * .3, s * .12, 0, 0, TAU); c.fill(); if (!burnt) { c.fillStyle = `rgba(255,140,30,${p * .8})`; for (let i = 0; i < 9; i++) c.fillRect(x - s * .24 + i * s * .055, y - s * .04 + (i % 3) * 3, 4, 2); } return; }
      c.fillStyle = '#fff3d6'; c.beginPath(); c.ellipse(x, y, s * .32, s * .2, 0, Math.PI, TAU); c.lineTo(x + s * .32, y + s * .02); c.lineTo(x - s * .32, y + s * .02); c.fill();
      c.fillStyle = '#ff9a2a'; for (let i = 0; i < 16; i++) c.fillRect(x - s * .26 + (i * 7 % 15) * s * .035, y - s * .14 + (i % 4) * s * .035, 4, 2);
      c.fillStyle = '#8a4a1a'; c.beginPath(); c.ellipse(x + s * .06, y - s * .08, s * .09, s * .06, .4, 0, TAU); c.fill(); c.fillStyle = '#2fa84a'; c.beginPath(); c.ellipse(x - s * .12, y - s * .12, s * .05, s * .025, -.5, 0, TAU); c.fill();
    }
  }
  function tri(c, x, y, s) { c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s, y + s * .7); c.lineTo(x - s, y + s * .7); c.closePath(); c.fill(); c.strokeStyle = 'rgba(120,60,0,.5)'; c.lineWidth = 1; c.stroke(); }
  function flame(c, x, y, w, t) { for (let i = 0; i < 7; i++) { const fx = x - w / 2 + (i + .5) * w / 7, h = 8 + Math.sin(t * 20 + i * 2) * 3; const g = c.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, 'rgba(120,200,255,0)'); g.addColorStop(1, 'rgba(60,130,255,.9)'); c.fillStyle = g; c.beginPath(); c.moveTo(fx - 4, y); c.quadraticCurveTo(fx, y - h * 2, fx + 4, y); c.fill(); } }
  function utensil(c, st, t) {
    const cx = st.x + st.w / 2, cy = st.y + st.h * .52, s = Math.min(st.w, 90), it = st.item, cooking = it && st.type !== 'board' && it.state !== 'burnt';
    if (st.type !== 'board') { // burner
      c.fillStyle = '#2a2a33'; c.beginPath(); c.ellipse(cx, cy + s * .2, s * .36, s * .1, 0, 0, TAU); c.fill();
      if (cooking) flame(c, cx, cy + s * .22, s * .55, t);
    }
    const wob = it ? Math.sin(it.wob * 20) * it.wob * 3 : 0;
    c.save(); c.translate(wob, 0);
    if (st.type === 'tawa') { c.fillStyle = '#1a1a20'; c.beginPath(); c.ellipse(cx, cy, s * .42, s * .2, 0, 0, TAU); c.fill(); c.fillStyle = '#33333c'; c.beginPath(); c.ellipse(cx, cy - 2, s * .38, s * .17, 0, 0, TAU); c.fill(); c.fillStyle = '#6a4a2a'; rr(c, cx + s * .38, cy - 4, s * .14, 7, 3); c.fill(); }
    else if (st.type === 'kadhai') { c.fillStyle = '#3a3a44'; c.beginPath(); c.ellipse(cx, cy, s * .42, s * .22, 0, 0, Math.PI); c.fill(); c.beginPath(); c.ellipse(cx, cy, s * .42, s * .12, 0, 0, TAU); c.fill(); c.fillStyle = '#c8901a'; c.beginPath(); c.ellipse(cx, cy, s * .36, s * .09, 0, 0, TAU); c.fill(); c.strokeStyle = '#3a3a44'; c.lineWidth = 3; c.beginPath(); c.arc(cx - s * .46, cy - 2, 5, Math.PI * .5, Math.PI * 1.5); c.arc(cx + s * .46, cy - 2, 5, -Math.PI * .5, Math.PI * .5); c.stroke(); if (cooking) { c.fillStyle = 'rgba(255,240,180,.8)'; for (let i = 0; i < 4; i++) { const bx = cx + Math.sin(t * 3 + i * 2) * s * .25, by = cy + Math.cos(t * 4 + i) * 3; c.beginPath(); c.arc(bx, by, 2 + (t * 5 + i) % 2, 0, TAU); c.fill(); } } }
    else if (st.type === 'degchi' || st.type === 'ketli') { const k = st.type === 'ketli' ? .78 : 1; const g = c.createLinearGradient(cx - s * .38 * k, 0, cx + s * .38 * k, 0); g.addColorStop(0, '#8a96a8'); g.addColorStop(.4, '#e8eef8'); g.addColorStop(1, '#6a7688'); c.fillStyle = g; rr(c, cx - s * .36 * k, cy - s * .2, s * .72 * k, s * .38, 6); c.fill(); c.fillStyle = '#b8c2d0'; c.beginPath(); c.ellipse(cx, cy - s * .2, s * .36 * k, s * .07, 0, 0, TAU); c.fill(); if (st.type === 'ketli') { c.fillStyle = '#5a3a20'; rr(c, cx + s * .28, cy - s * .18, s * .22, 6, 3); c.fill(); } else { c.strokeStyle = '#6a7688'; c.lineWidth = 3; c.beginPath(); c.arc(cx - s * .38, cy - s * .08, 5, Math.PI * .5, Math.PI * 1.5); c.arc(cx + s * .38, cy - s * .08, 5, -Math.PI * .5, Math.PI * .5); c.stroke(); } }
    else if (st.type === 'board') { c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, st.x + 4, st.y + 8, st.w - 4, st.h - 8, 12); c.fill(); const g = c.createLinearGradient(0, st.y, 0, st.y + st.h); g.addColorStop(0, '#e8b878'); g.addColorStop(1, '#b8803a'); c.fillStyle = g; rr(c, st.x, st.y + 4, st.w - 4, st.h - 10, 12); c.fill(); c.strokeStyle = 'rgba(120,70,20,.35)'; c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(st.x + 10, st.y + 18 + i * 18); c.lineTo(st.x + st.w - 14, st.y + 22 + i * 18); c.stroke(); } c.fillStyle = '#8a5a2a'; c.beginPath(); c.arc(st.x + st.w - 18, st.y + 16, 4, 0, TAU); c.fill(); }
    // food on it
    if (it) {
      const ph = st.type === 'board' ? 'board' : it.state === 'burnt' ? 'burnt' : it.state === 'ready' ? 'ready' : 'cook';
      const fy = st.type === 'degchi' || st.type === 'ketli' ? cy - s * .2 : cy - 2;
      if (st.type === 'board') food(c, it.dk, 'board', cx, cy, s * 1.1, it.prog); else food(c, it.dk, ph, cx, fy, s, it.prog);
      if (st.type === 'degchi' || st.type === 'ketli') for (let i = 0; i < 3; i++) { const k2 = (t * .8 + i / 3) % 1; c.fillStyle = `rgba(255,255,255,${(1 - k2) * .5})`; c.beginPath(); c.arc(cx + Math.sin(t * 2 + i * 2) * 8, fy - 8 - k2 * 34, 4 + k2 * 6, 0, TAU); c.fill(); }
      if (it.state === 'burnt') for (let i = 0; i < 4; i++) { const k2 = (t * .6 + i / 4) % 1; c.fillStyle = `rgba(40,40,40,${(1 - k2) * .6})`; c.beginPath(); c.arc(cx + Math.sin(t + i * 3) * 10, cy - 10 - k2 * 44, 6 + k2 * 10, 0, TAU); c.fill(); }
    }
    c.restore();
    // progress ring / status
    if (it) {
      const bx = st.x + 8, by = st.y + 4, bw = st.w - 16;
      if (it.state === 'cook' || it.state === 'work') { c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, bx, by, bw, 8, 4); c.fill(); c.fillStyle = st.type === 'board' ? '#5fd3ff' : '#7dff8a'; rr(c, bx, by, Math.max(8, bw * it.prog), 8, 4); c.fill(); }
      if (it.state === 'ready') { const k = it.burnT / BURN; c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, bx, by, bw, 8, 4); c.fill(); c.fillStyle = k > .6 ? '#ff3b5c' : '#ffd23a'; rr(c, bx, by, Math.max(8, bw * (1 - k)), 8, 4); c.fill();
        c.fillStyle = '#1fbf5a'; c.beginPath(); c.arc(st.x + st.w - 14, st.y + 22, 11, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(st.x + st.w - 19, st.y + 22); c.lineTo(st.x + st.w - 15, st.y + 26); c.lineTo(st.x + st.w - 9, st.y + 17); c.stroke();
        if (k > .55 && (t * 6 | 0) % 2) txt(c, 'Jaldi!', cx, st.y + st.h - 4, 11, '#ff5a7a', 'center', 900); }
      if (it.needStir) { const k = .5 + .5 * Math.sin(t * 10); c.fillStyle = `rgba(255,225,77,${.75 + k * .25})`; rr(c, cx - 30, st.y + st.h - 20, 60, 20, 10); c.fill(); txt(c, 'HILAO!', cx, st.y + st.h - 10, 11, '#3a1800', 'center', 900, false); }
      if (st.type === 'board' && it.state === 'work') txt(c, 'Tap x' + Math.ceil((1 - it.prog) * TAPS), cx, st.y + st.h - 6, 11, '#fff', 'center', 900);
      if (it.state === 'burnt') txt(c, 'Phenko', cx, st.y + st.h - 6, 11, '#ff8a7a', 'center', 900);
    }
    const lab = { tawa: 'Tawa', kadhai: 'Kadhai', degchi: 'Degchi', ketli: 'Chai', board: 'Takhta' }[st.type];
    if (!it) txt(c, lab, cx, st.y + st.h - 6, 11, 'rgba(255,255,255,.55)', 'center', 800);
  }
  function draw(c, t) {
    const cu = L.cust;
    // wall with tiles behind customers
    c.fillStyle = '#e8f2ff'; c.fillRect(0, 0, W, cu.y + cu.h);
    if (!TILE) TILE = c.createPattern(tileCanvas(), 'repeat'); c.fillStyle = TILE; c.fillRect(0, 0, W, cu.y + cu.h);
    // awning
    const aw = ['#ff2d55', '#ffd60a', '#22b46a', '#2d8cff']; const sw = W / 10; const hg = c.createLinearGradient(0, 0, 0, MG.top); hg.addColorStop(0, '#3a1a0a'); hg.addColorStop(1, '#6a3414'); c.fillStyle = hg; c.fillRect(0, 0, W, MG.top);
    for (let i = 0; i < 10; i++) { c.fillStyle = aw[i % 4]; c.fillRect(i * sw, MG.top - 4, sw, 8); c.beginPath(); c.arc(i * sw + sw / 2, MG.top + 4, sw / 2, 0, Math.PI); c.fill(); }
    // day timer
    const k = clamp(timeLeft / DAYLEN, 0, 1); c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, 10, cu.y + 26, W - 20, 8, 4); c.fill(); c.fillStyle = k < .2 ? '#ff3b5c' : '#ff9a1a'; rr(c, 10, cu.y + 26, (W - 20) * k, 8, 4); c.fill();
    // customers
    for (let i = 0; i < 3; i++) { const cs = custs[i]; if (!cs) continue; const x = slotX(i), y = cu.y + cu.h - 60;
      let off = 0, alpha = 1; if (cs.t < .4) off = (1 - cs.t / .4) * 60; if (cs.leaving) { off = cs.leaveT * 70; alpha = 1 - cs.leaveT / .9; }
      c.globalAlpha = Math.max(0, alpha);
      const mood = cs.leaving ? (cs.happy ? 1 : 0) : cs.pat / cs.patMax;
      // body
      c.fillStyle = ['#2f6bff', '#f4f4f4', '#ff6fa8', '#2fb47a', '#8a5aff', '#f4f4f4'][cs.face]; c.beginPath(); c.ellipse(x, y + 66 + off, 40, 34, 0, Math.PI, TAU); c.fill();
      face(c, cs.face, x, y + off + Math.sin(cs.t * 3) * 1.5, 30, mood);
      if (!cs.leaving) { // order bubble
        const bx = x - 40, by = y - 104; c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, bx + 2, by + 4, 80, 52, 14); c.fill(); c.fillStyle = '#fff'; rr(c, bx, by, 80, 52, 14); c.fill(); c.beginPath(); c.moveTo(x - 6, by + 51); c.lineTo(x, by + 60); c.lineTo(x + 6, by + 51); c.fill();
        if (cs.order === 'anda' || cs.order === 'paratha' || cs.order === 'pakora' || cs.order === 'samosa' || cs.order === 'biryani') plateArt(c, x, by + 32, 24);
        food(c, cs.order, 'plate', x, by + (cs.order === 'chai' ? 26 : 28), 54);
        c.fillStyle = 'rgba(0,0,0,.15)'; rr(c, bx + 6, by + 44, 68, 5, 2.5); c.fill(); c.fillStyle = mood > .5 ? '#1fbf5a' : mood > .25 ? '#ffb21a' : '#ff3b5c'; rr(c, bx + 6, by + 44, 68 * mood, 5, 2.5); c.fill();
      } else if (cs.happy) txt(c, 'Shukriya!', x, y - 70, 14, '#1fbf5a', 'center', 900);
      else txt(c, 'Hunh!', x, y - 70, 14, '#ff3b5c', 'center', 900);
      c.globalAlpha = 1; }
    // counter
    const cy = cu.y + cu.h; const g = c.createLinearGradient(0, cy - 10, 0, cy + 14); g.addColorStop(0, '#c07a3a'); g.addColorStop(1, '#7a4a1a'); c.fillStyle = g; c.fillRect(0, cy - 10, W, 24);
    // kitchen area
    const kg = c.createLinearGradient(0, cy + 14, 0, H); kg.addColorStop(0, '#5a6a80'); kg.addColorStop(1, '#2a3346'); c.fillStyle = kg; c.fillRect(0, cy + 14, W, H - cy - 14);
    c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1; for (let x = 0; x < W; x += 24) { c.beginPath(); c.moveTo(x, cy + 14); c.lineTo(x, H); c.stroke(); }
    // plates (serving)
    for (const p of plates) { const x = p.x + p.w / 2 + Math.sin(p.shake * 40) * p.shake * 10, y = p.y + p.h / 2; c.fillStyle = 'rgba(255,255,255,.08)'; rr(c, p.x + 4, p.y, p.w - 8, p.h, 14); c.fill(); plateArt(c, x, y + 6, 32); if (p.dish) { food(c, p.dish, 'plate', x, y + 2, 64); if (p.fresh) { c.globalAlpha = p.fresh; c.drawImage(GL, x - 40, y - 40, 80, 80); c.globalAlpha = 1; } txt(c, 'SERVE', x, p.y + p.h - 4, 10, '#ffe14d', 'center', 900); } else txt(c, 'Plate', x, p.y + p.h - 4, 10, 'rgba(255,255,255,.45)', 'center', 800); }
    // stove strip
    c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, 6, L.stoveY - 6 + 4, W - 12, 116, 16); c.fill(); const sg = c.createLinearGradient(0, L.stoveY - 6, 0, L.stoveY + 110); sg.addColorStop(0, '#c8d0dc'); sg.addColorStop(1, '#8a94a4'); c.fillStyle = sg; rr(c, 6, L.stoveY - 6, W - 12, 116, 16); c.fill();
    for (const st of stations) utensil(c, st, t);
    // dustbin
    const b = L.bin; c.fillStyle = '#3a8a5a'; rr(c, b.x + b.w * .15, b.y + 12, b.w * .7, b.h - 16, 8); c.fill(); c.fillStyle = '#2a6a42'; rr(c, b.x + b.w * .08, b.y + 4, b.w * .84, 12, 5); c.fill(); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(b.x + b.w * (.32 + i * .18), b.y + 24); c.lineTo(b.x + b.w * (.32 + i * .18), b.y + b.h - 12); c.stroke(); }
    // ingredient bins
    const n = 6, bw = (W - 24 - (n - 1) * 6) / n;
    ORDER.forEach((dk, i) => { const d = DISH[dk], x = 12 + i * (bw + 6), y = L.binsY, lock = d.day > day;
      c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, x, y + 4, bw, L.binsH, 14); c.fill(); const bg = c.createLinearGradient(0, y, 0, y + L.binsH); bg.addColorStop(0, lock ? '#555' : '#ffe9b0'); bg.addColorStop(1, lock ? '#333' : '#e0a04a'); c.fillStyle = bg; rr(c, x, y, bw, L.binsH, 14); c.fill();
      c.fillStyle = lock ? 'rgba(0,0,0,.2)' : '#8a5a2a'; rr(c, x + 6, y + 10, bw - 12, 44, 10); c.fill();
      c.globalAlpha = lock ? .35 : 1; food(c, dk, 'raw', x + bw / 2, y + 32, 64); c.globalAlpha = 1;
      txt(c, ING[d.ing], x + bw / 2, y + 64, 10, lock ? '#aaa' : '#3a1800', 'center', 900, false);
      txt(c, d.name, x + bw / 2, y + 79, 9, lock ? '#888' : 'rgba(58,24,0,.7)', 'center', 700, false);
      if (lock) { c.fillStyle = '#ffd23a'; rr(c, x + bw / 2 - 8, y + 26, 16, 13, 3); c.fill(); c.strokeStyle = '#ffd23a'; c.lineWidth = 3; c.beginPath(); c.arc(x + bw / 2, y + 26, 6, Math.PI, TAU); c.stroke(); txt(c, 'Din ' + d.day, x + bw / 2, y + 48, 10, '#ffd23a', 'center', 900); }
      UI.rects.push({ id: 'ing:' + d.ing, x, y, w: bw, h: L.binsH }); });
    stations.forEach((st, i) => UI.rects.push({ id: 'st:' + i, x: st.x, y: st.y, w: st.w, h: st.h }));
    plates.forEach((p, i) => UI.rects.push({ id: 'pl:' + i, x: p.x, y: p.y, w: p.w, h: p.h }));
    // coins & target
    for (const f of flyC) { const x = lerp(f.x, W / 2, f.t), y = lerp(f.y, MG.top - 30, f.t) - Math.sin(f.t * Math.PI) * 40; coin(c, x, y, 10); }
    if (msgT > 0 && msg) { c.globalAlpha = Math.min(1, msgT * 3); c.fillStyle = 'rgba(0,0,0,.75)'; rr(c, W / 2 - 150, L.platesY - 40, 300, 34, 17); c.fill(); txt(c, msg, W / 2, L.platesY - 23, 13, '#fff'); c.globalAlpha = 1; }
    if (tutT < 7 && day === 1) { c.globalAlpha = Math.min(1, 7 - tutT) * (.75 + .25 * Math.sin(t * 6)); c.strokeStyle = '#ffe14d'; c.lineWidth = 3; rr(c, 10, L.binsY - 4, (W - 24 - 30) / 6 * 2 + 10, L.binsH + 8, 16); c.stroke(); txt(c, 'Neeche se cheez tap karo', W / 2, L.binsY - 16, 13, '#ffe14d', 'center', 900); c.globalAlpha = 1; }
  }
  function coin(c, x, y, r) { const g = c.createRadialGradient(x - r * .3, y - r * .3, 1, x, y, r); g.addColorStop(0, '#fff3a0'); g.addColorStop(.6, '#ffc61a'); g.addColorStop(1, '#c88a00'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = '#a06a00'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r * .65, 0, TAU); c.stroke(); }
  const GL = glowSprite(40, 'rgba(255,240,150,.9)');
  let TILE = null;
  function tileCanvas() { const ts = 40, cv = mkCanvas(ts, ts), c = cv.getContext('2d'); c.fillStyle = '#f4f8ff'; c.fillRect(0, 0, ts, ts);
    c.fillStyle = '#9cc0f0'; for (const [x, y] of [[0, 0], [ts, 0], [0, ts], [ts, ts]]) { c.beginPath(); c.arc(x, y, ts * .22, 0, TAU); c.fill(); }
    c.fillStyle = '#2f6bd8'; for (let i = 0; i < 4; i++) { c.save(); c.translate(ts / 2, ts / 2); c.rotate(i * Math.PI / 2 + Math.PI / 4); c.beginPath(); c.ellipse(0, -ts * .17, ts * .07, ts * .15, 0, 0, TAU); c.fill(); c.restore(); }
    c.fillStyle = '#ffb21a'; c.beginPath(); c.arc(ts / 2, ts / 2, ts * .06, 0, TAU); c.fill(); c.strokeStyle = 'rgba(47,107,216,.25)'; c.strokeRect(.5, .5, ts - 1, ts - 1); return cv; }
  MG.register({
    id: 'kitchen', name: 'Ammi ka Kitchen', sub: 'Chai, paratha, biryani...', grad: ['#ffb21a', '#ff5a3d'],
    music: { bpm: 108, key: 'Bb', scale: KAFI, prog: [0, 3, 4, 3], arp: [0, 4, 7, 4, 2, 4, 7, 9], mel: [4, null, 5, 4, 2, null, 0, 2, 4, null, 7, 5], wave: 'triangle', perc: true },
    howto: ['Upar customer apna order dikhate hain. Neeche se cheez tap karo (jaise Anda): woh khud sahi jagah chali jayegi.', 'Takhte par tap tap karke kaato/belo. Tawa, kadhai aur degchi par pakne do. "HILAO!" aaye to tap karke hilao.', 'Hari tick aaye to tap karo: khana plate mein. Zyada der = jal jayega!', 'Plate tap karo = customer ko serve. Din ka coin target poora karo aur naye khane kholo: Paratha, Pakora, Samosa, Biryani.'],
    start, update, draw, resize() { layout(); },
    onButton(id) {
      if (ended) return; const [k, v] = id.split(':');
      if (k === 'ing') addIngredient(v); else if (k === 'st') tapStation(stations[+v]); else if (k === 'pl') servePlate(plates[+v]);
    },
    preview(c, w, h, t) {
      const st = { type: 'tawa', x: w * .1, y: h * .3, w: w * .8, h: h * .6, item: { dk: 'anda', state: 'cook', prog: (t * .3) % 1, wob: 0, stirs: [] } };
      const s = Math.min(st.w, 90), cx = w / 2, cy = h * .58;
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(cx, cy + 22, s * .5, s * .14, 0, 0, TAU); c.fill(); flame(c, cx, cy + 22, s * .7, t);
      c.fillStyle = '#1a1a20'; c.beginPath(); c.ellipse(cx, cy, s * .55, s * .26, 0, 0, TAU); c.fill(); c.fillStyle = '#33333c'; c.beginPath(); c.ellipse(cx, cy - 2, s * .5, s * .22, 0, 0, TAU); c.fill();
      food(c, 'anda', 'cook', cx, cy - 2, s * 1.1, (t * .3) % 1);
      face(c, 3, w * .18, h * .25, 16, 1); face(c, 1, w * .82, h * .25, 16, .8);
      for (let i = 0; i < 3; i++) { const k2 = (t * .7 + i / 3) % 1; c.fillStyle = `rgba(255,255,255,${(1 - k2) * .6})`; c.beginPath(); c.arc(cx + Math.sin(t * 2 + i * 2) * 10, cy - 14 - k2 * 40, 4 + k2 * 6, 0, TAU); c.fill(); }
    }
  });
})();
