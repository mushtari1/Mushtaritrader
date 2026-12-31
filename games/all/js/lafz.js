'use strict';
/* 12. Mushtari Lafz: word search. Drag across letters in a straight line (8 directions) to find the words.
   16 packs (8 Roman Urdu, 8 English) x 10 puzzles, grids 8x8 to 12x12, plus a daily puzzle (same for everyone that day).
   Coins: +5 per word, +20 per puzzle, +50 for the daily puzzle. A hint (25 coins) shows where a word starts. */
(() => {
  const PACKS = {
    ur: [
      { n: 'Phal', col: '#ff8a3d', w: 'AAM KELA SAIB ANAAR AMROOD CHEEKU PAPITA KHARBOOZA TARBOOZ ANGOOR MALTA KINNOW KHUBANI JAMUN LEECHI NASHPATI ANJEER KHAJOOR SHAREEFA' },
      { n: 'Janwar', col: '#2fbf71', w: 'SHER CHEETA HAATHI BANDAR GHORA GADHA OONT BAKRI BHAINS GAAY BILLI KHARGOSH HIRAN BHALOO LOMRI MOR TOTA KABOOTAR MURGHI BATAKH MACHLI KACHHUA' },
      { n: 'Khana', col: '#e0284f', w: 'BIRYANI NIHARI HALEEM KARAHI PULAO KABAB SAMOSA PAKORA PARATHA ROTI NAAN DAAL KHEER HALWA JALEBI LASSI CHAI CHAAT QORMA TIKKA SAAG RAITA' },
      { n: 'Rang', col: '#9140e0', w: 'LAAL HARA NEELA PEELA KAALA SAFAID GULABI JAMUNI NARANGI BHOORA SURMAI AASMANI FEROZI SUNEHRA' },
      { n: 'Shehar', col: '#2366e0', w: 'KARACHI LAHORE QUETTA MULTAN SUKKUR PESHAWAR GILGIT SKARDU HUNZA MURREE SIALKOT GWADAR THATTA LARKANA CHITRAL SWAT ISLAMABAD' },
      { n: 'Ghar', col: '#c77d2a', w: 'KAMRA CHHAT DARWAZA KHIRKI PANKHA CHARPAI TAKIA CHADAR BARTAN CHOOLHA MATKA GHARI AAINA KURSI MEZ BISTAR ALMARI SEERHI AANGAN BALTI' },
      { n: 'Aasman', col: '#12b9cc', w: 'CHAAND SITARA SOORAJ BAADAL BARISH HAWA TOOFAN BIJLI DHANAK MUSHTARI ZUHRA MIRREKH ZAMEEN KEHKASHAN SUBAH SHAAM RAAT' },
      { n: 'Khel', col: '#f5b000', w: 'CRICKET HOCKEY KABADDI GULLI DANDA PATANG KANCHE LATTU LUDO CARROM SHATRANJ FOOTBALL TENNIS SQUASH DAUR TAIRAKI' }],
    en: [
      { n: 'Fruits', col: '#ff8a3d', w: 'MANGO APPLE BANANA GRAPE ORANGE GUAVA PEACH PLUM CHERRY MELON LEMON PAPAYA APRICOT DATES FIG PEAR KIWI LYCHEE' },
      { n: 'Animals', col: '#2fbf71', w: 'LION TIGER ZEBRA CAMEL HORSE MONKEY RABBIT TURTLE PARROT EAGLE SNAKE SHEEP GOAT DONKEY BEAR DEER WHALE DOLPHIN PANDA FOX' },
      { n: 'Space', col: '#6a4cff', w: 'PLANET JUPITER SATURN MARS VENUS EARTH MOON STAR COMET ORBIT GALAXY ROCKET METEOR SUN NEBULA ASTEROID MERCURY URANUS NEPTUNE' },
      { n: 'Sea', col: '#12b9cc', w: 'OCEAN WAVE SHELL CRAB FISH SHARK CORAL BOAT SAND BEACH PEARL ANCHOR SAILOR SEAL SQUID TIDE ISLAND HARBOUR' },
      { n: 'School', col: '#2366e0', w: 'BOOK PENCIL ERASER RULER TEACHER CLASS DESK CHALK BOARD LESSON EXAM PAPER SCHOOL BAG MATHS SCIENCE HISTORY LIBRARY' },
      { n: 'Kitchen', col: '#e0284f', w: 'SPOON PLATE BOWL GLASS KETTLE OVEN STOVE PAN POT CUP FORK TRAY SUGAR SALT FLOUR RICE BREAD BUTTER HONEY' },
      { n: 'Colours', col: '#9140e0', w: 'RED GREEN BLUE YELLOW PURPLE ORANGE PINK BROWN BLACK WHITE GREY GOLD SILVER MAROON VIOLET INDIGO CYAN BEIGE' },
      { n: 'Weather', col: '#5a8fb0', w: 'RAIN CLOUD STORM WIND SNOW SUNNY THUNDER RAINBOW FOG MIST HAIL BREEZE FROST HEAT MONSOON SEASON' }] };
  const LV = 10, HINT = 25, DIRS = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
  const FOUNDC = ['#ffd75a', '#7dffb0', '#7fd8ff', '#ffa3c8', '#c9a6ff', '#ffb36b', '#a8f0e8', '#f7f08a'];
  let dName = '', mode = 'packs', lang = store.get('lafz_lang', 'ur'), pk = 0, lv = 0, daily = false, pending = null;
  let tileK = '', tileS = {}, trayC = null, trayK = '', hintsUsed = 0;
  const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  let N = 8, grid = [], words = [], sel = null, time = 0, coins = store.get('lafz_coins', 60), earned = 0, done = false, t = 0, hintW = -1, flash = [], bgc = null, bgk = '';
  const prog = () => store.get('lafz_prog', {});
  const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- puzzle generation (seeded, so a level is always the same puzzle) ---------- */
  function build(list, size, count, dirs, seed) {
    const R = rng(seed), g = Array.from({ length: size }, () => Array(size).fill('')), out = [];
    const pool = list.filter(w => w.length <= size).map(w => [w.length + R() * 4, w]).sort((a, b) => b[0] - a[0]).map(x => x[1]); // longer words first, a bit shuffled
    for (const w of pool) { if (out.length >= count) break; if (out.some(o => o.w === w)) continue;
      for (let tr = 0; tr < 220; tr++) { const [dr, dc] = dirs[Math.floor(R() * dirs.length)], r0 = Math.floor(R() * size), c0 = Math.floor(R() * size), r1 = r0 + dr * (w.length - 1), c1 = c0 + dc * (w.length - 1);
        if (r1 < 0 || r1 >= size || c1 < 0 || c1 >= size) continue; let ok = true;
        for (let i = 0; i < w.length; i++) { const ch = g[r0 + dr * i][c0 + dc * i]; if (ch && ch !== w[i]) { ok = false; break; } } if (!ok) continue;
        for (let i = 0; i < w.length; i++) g[r0 + dr * i][c0 + dc * i] = w[i];
        out.push({ w, r: r0, c: c0, dr, dc, found: false, col: '' }); break; } }
    const letters = list.join('').split(''); // fill with letters from the pack, so the words do not stand out
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (!g[r][c]) g[r][c] = letters[Math.floor(R() * letters.length)];
    return { g, out };
  }
  function setup() {
    let list, size, count, dirs, seed;
    if (daily) { const d = today(); const all = PACKS[lang].concat(PACKS[lang === 'ur' ? 'en' : 'ur']).slice(0, 8); const p = all[d % all.length]; dName = p.n;
      list = p.w.split(' '); size = 10; count = 10; dirs = DIRS; seed = d * 7 + (lang === 'ur' ? 1 : 2); }
    else { const p = PACKS[lang][pk]; list = p.w.split(' '); size = Math.min(12, 8 + Math.floor(lv / 2)); count = Math.min(12, 6 + lv);
      dirs = lv < 2 ? DIRS.slice(0, 2) : lv < 4 ? DIRS.slice(0, 3) : lv < 6 ? DIRS.slice(0, 4) : DIRS; seed = (lang === 'ur' ? 1000 : 5000) + pk * 100 + lv; }
    const b = build(list, size, count, dirs, seed); N = size; grid = b.g; words = b.out.sort((a, b2) => a.w.localeCompare(b2.w));
    sel = null; time = 0; earned = 0; done = false; hintW = -1; flash = []; hintsUsed = 0; mode = 'play'; trayK = ''; MG.setScore(0); info();
  }
  function info() { MG.setInfo(daily ? 'Aaj ka puzzle · ' + dName : PACKS[lang][pk].n + ' · ' + (lv + 1) + '/' + LV); }

  /* ---------- layout ---------- */
  function L() { const top = MG.top + 52, cs = Math.floor(Math.min((W - 20) / N, (H - top - MG.bottom - 220) / N)), gw = cs * N; return { cs, gx: Math.round((W - gw) / 2), gy: top, gw }; }
  function cellAt(x, y) { const { cs, gx, gy } = L(); const c = Math.floor((x - gx) / cs), r = Math.floor((y - gy) / cs); return r >= 0 && r < N && c >= 0 && c < N ? { r, c } : null; }
  function selCells() { if (!sel) return []; const out = []; for (let i = 0; i < sel.len; i++) out.push({ r: sel.r + sel.dr * i, c: sel.c + sel.dc * i }); return out; }
  function aimSel(x, y) {
    const { cs, gx, gy } = L(), sx = gx + (sel.c + .5) * cs, sy = gy + (sel.r + .5) * cs, dx = x - sx, dy = y - sy, d = Math.hypot(dx, dy);
    if (d < cs * .4) { sel.len = 1; return; }
    const a = Math.atan2(dy, dx), k = Math.round(a / (Math.PI / 4)), dr = Math.round(Math.sin(k * Math.PI / 4)), dc = Math.round(Math.cos(k * Math.PI / 4));
    const step = cs * (dr && dc ? Math.SQRT2 : 1), proj = (dx * dc + dy * dr) / Math.hypot(dr, dc); let len = Math.round(proj / step) + 1;
    while (len > 1) { const r = sel.r + dr * (len - 1), c = sel.c + dc * (len - 1); if (r >= 0 && r < N && c >= 0 && c < N) break; len--; }
    if (sel.len !== Math.max(1, len) || sel.dr !== dr || sel.dc !== dc) { if (len > 1) AU.tone(520 + len * 40, .03, 'triangle', .1); }
    sel.dr = dr; sel.dc = dc; sel.len = Math.max(1, len);
  }
  function release() {
    const cells = selCells(), s = cells.map(p => grid[p.r][p.c]).join(''), rs = s.split('').reverse().join(''); sel = null; if (cells.length < 2) return;
    const w = words.find(o => !o.found && (o.w === s || o.w === rs) && sameSpot(o, cells));
    if (w) { w.found = true; w.col = FOUNDC[words.filter(o => o.found).length % FOUNDC.length]; if (hintW >= 0 && words[hintW] === w) hintW = -1;
      const { cs, gx, gy } = L(); cells.forEach((p, i) => setTimeout(() => MG.parts.burst(gx + (p.c + .5) * cs, gy + (p.r + .5) * cs, 5, [w.col, '#fff'], 160, { shape: 3, r: 3, life: .6, g: 60 }), i * 30));
      cells.forEach((p, i) => AU.knock(420 + i * 35, .14, i * .03));
      MG.add(10 + w.w.length * 2); coins += 5; earned += 5; store.set('lafz_coins', coins); SFX.combo(words.filter(o => o.found).length); MG.vibrate(15); flash.push({ w, t: 0 });
      MG.pop(w.w + '!', w.col, 24);
      if (words.every(o => o.found)) win(); }
    else if (words.some(o => !o.found && (o.w === s || o.w === rs))) { AU.tone(330, .1, 'triangle', .15); }
    else { AU.tone(240, .09, 'triangle', .12, 180); }
  }
  // the same letters can appear twice; only the placed copy counts (either direction)
  function sameSpot(o, cells) { const a = cells[0], b = cells[cells.length - 1], e = { r: o.r + o.dr * (o.w.length - 1), c: o.c + o.dc * (o.w.length - 1) };
    return (a.r === o.r && a.c === o.c && b.r === e.r && b.c === e.c) || (b.r === o.r && b.c === o.c && a.r === e.r && a.c === e.c); }
  function win() {
    done = true; const bonusT = Math.max(0, 300 - Math.floor(time)), add = daily ? 50 : 20; MG.add(bonusT); coins += add; earned += add; store.set('lafz_coins', coins);
    if (daily) { const d = store.get('lafz_daily', { last: 0, streak: 0 }), td = today(); const y = new Date(); y.setDate(y.getDate() - 1); const yk = y.getFullYear() * 10000 + (y.getMonth() + 1) * 100 + y.getDate();
      if (d.last !== td) { d.streak = d.last === yk ? d.streak + 1 : 1; d.last = td; store.set('lafz_daily', d); } }
    else { const p = prog(), key = lang + pk; p[key] = Math.max(p[key] || 0, lv + 1); store.set('lafz_prog', p); }
    MG.parts.confetti(110); SFX.cheer();
    const mm = Math.floor(time / 60), ss = Math.floor(time % 60), per = time / Math.max(1, words.length), st = Math.max(1, (per <= 9 ? 3 : per <= 18 ? 2 : 1) - (hintsUsed > 1 ? 1 : 0));
    MG.over({ win: true, stars: st, title: 'Sab lafz mil gaye!', sub: daily ? 'Aaj ka puzzle' : PACKS[lang][pk].n + ' · Puzzle ' + (lv + 1), lines: [['Lafz', words.length], ['Waqt', mm + ':' + String(ss).padStart(2, '0')], ['Waqt bonus', '+' + bonusT], ['Coins', '+' + earned + ' (kul ' + coins + ')'], ['Hint', hintsUsed ? hintsUsed + ' baar' : 'Koi nahi']].concat(daily ? [['Din lagatar', store.get('lafz_daily', {}).streak || 1]] : []),
      again: daily || lv >= LV - 1 ? 'Packs' : 'Agla puzzle ▶', againAct: daily || lv >= LV - 1 ? 'lafz_packs' : 'lafz_next', delay: 1100 });
  }
  function hint() {
    if (done) return; const left = words.map((o, i) => [o, i]).filter(x => !x[0].found); if (!left.length) return;
    if (hintW >= 0 && !words[hintW].found) { MG.pop('Chamakta harf dekho', '#fff', 18); return; }
    if (coins < HINT) { SFX.bad(); MG.pop('Coins kam hain (' + HINT + ' chahiye)', '#ff8a8a', 18); return; }
    coins -= HINT; store.set('lafz_coins', coins); hintW = pick(left)[1]; hintsUsed++; SFX.coin(); MG.pop('Hint: -' + HINT + ' coins', '#ffd75a', 20);
    { const { cs, gx, gy } = L(), o = words[hintW]; MG.parts.burst(gx + (o.c + .5) * cs, gy + (o.r + .5) * cs, 14, ['#fff3a0', '#ffd23a', '#fff'], 150, { shape: 3, life: .7 }); }
  }

  /* ---------- drawing ---------- */
  function back0(c) {
    const k = W + ':' + H + ':' + DPR; if (bgk !== k) { bgk = k; bgc = mkCanvas(W * DPR, H * DPR); const b = bgc.getContext('2d'); b.scale(DPR, DPR);
      const g = b.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#3a1c8a'); g.addColorStop(.6, '#1b3f8f'); g.addColorStop(1, '#0d6b7a'); b.fillStyle = g; b.fillRect(0, 0, W, H);
      b.globalAlpha = .07; b.fillStyle = '#fff'; b.font = `900 34px ${FONT}`; b.textAlign = 'center'; const L2 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; let i = 0;
      for (let y = 30; y < H; y += 58) for (let x = (y / 58 % 2) * 30; x < W + 30; x += 60) { b.save(); b.translate(x, y); b.rotate((i % 5 - 2) * .2); b.fillText(L2[(i * 7) % 26], 0, 0); b.restore(); i++; }
      b.globalAlpha = 1; const sp = b.createRadialGradient(W / 2, H * .35, 20, W / 2, H * .4, H * .7); sp.addColorStop(0, 'rgba(255,240,200,.12)'); sp.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = sp; b.fillRect(0, 0, W, H); FX.vignette(b, W, H, .45); }
    c.drawImage(bgc, 0, 0, W, H);
  }
  function capsule(c, x0, y0, x1, y1, w, col) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 + (x0 === x1 && y0 === y1 ? .01 : 0), y1); c.stroke(); }
  function glossCapsule(c, x0, y0, x1, y1, w, col, a = 1) { // a translucent coloured glass bar over the found word
    const ang = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(ang) * w / 2, ny = Math.cos(ang) * w / 2;
    c.save(); c.globalAlpha = a * .26; capsule(c, x0, y0, x1, y1, w, col);
    c.globalAlpha = a; c.strokeStyle = shade(col, -.15); c.lineWidth = 2.5; c.beginPath(); c.arc(x1, y1, w / 2, ang - Math.PI / 2, ang + Math.PI / 2); c.arc(x0, y0, w / 2, ang + Math.PI / 2, ang + Math.PI * 1.5); c.closePath(); c.stroke();
    c.globalAlpha = a * .3; capsule(c, x0 - nx * .72, y0 - ny * .72, x1 - nx * .72, y1 - ny * .72, w * .1, '#fff'); c.restore(); }
  function tile(ch, v, cs, dark) { // a small wooden letter tile with bevelled edges and an engraved letter, cached
    const key = cs + ':' + DPR + ':' + (dark ? 1 : 0); if (tileK !== key) { tileK = key; tileS = {}; }
    const id = ch + v; if (tileS[id]) return tileS[id];
    const s = cs, cv = mkCanvas(s * DPR, s * DPR), c = cv.getContext('2d'); c.scale(DPR, DPR); const p = Math.max(1.5, s * .06), r = s * .16;
    c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, p, p + s * .05, s - p * 2, s - p * 2, r); c.fill();
    const base = dark ? [[176, 120, 70], [168, 112, 64], [182, 126, 76], [172, 116, 68]][v] : [[228, 186, 128], [220, 176, 118], [234, 194, 136], [224, 182, 124]][v];
    const wd = FX.wood(s * DPR, s * DPR, base, 3 + v * 9.7 + ch.charCodeAt(0) * .37, { scale: DPR * .7, contrast: .8 });
    c.save(); rr(c, p, p, s - p * 2, s - p * 2.6, r); c.clip(); c.drawImage(wd, 0, 0, s, s);
    let g = c.createLinearGradient(0, p, 0, s - p); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(.18, 'rgba(255,255,255,0)'); g.addColorStop(.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(60,25,0,.35)'); c.fillStyle = g; c.fillRect(0, 0, s, s);
    g = c.createLinearGradient(p, 0, s - p, 0); g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(.15, 'rgba(255,255,255,0)'); g.addColorStop(.85, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(60,25,0,.25)'); c.fillStyle = g; c.fillRect(0, 0, s, s);
    c.restore(); c.strokeStyle = 'rgba(80,40,10,.45)'; c.lineWidth = 1; rr(c, p, p, s - p * 2, s - p * 2.6, r); c.stroke();
    const fs = Math.round(s * .54); c.font = `900 ${fs}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = 'rgba(255,240,210,.7)'; c.fillText(ch, s / 2, s / 2 + 1.6); c.fillStyle = dark ? '#3a1a06' : '#4a2408'; c.fillText(ch, s / 2, s / 2 + .4); // engraved: a light lip below the dark cut
    return tileS[id] = cv;
  }
  function renderTray(gx, gy, gw) {
    const key = gx + ':' + gy + ':' + gw + ':' + DPR + ':' + daily + ':' + FX.hd(); if (trayK === key) return; trayK = key;
    const f = 10, w = gw + f * 2, sc = FX.texScale(); trayC = mkCanvas(w * DPR, w * DPR); const c = trayC.getContext('2d'); c.scale(DPR, DPR);
    c.save(); rr(c, 0, 0, w, w, 16); c.clip(); c.drawImage(FX.wood(w * sc, w * sc, daily ? [86, 46, 22] : [112, 64, 32], daily ? 8.8 : 4.4, { scale: sc }), 0, 0, w, w);
    const g = c.createLinearGradient(0, 0, w, w); g.addColorStop(0, 'rgba(255,230,190,.25)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.3)'); c.fillStyle = g; c.fillRect(0, 0, w, w); c.restore();
    c.strokeStyle = daily ? '#ffd23a' : '#d9a441'; c.lineWidth = 1.4; rr(c, 4, 4, w - 8, w - 8, 13); c.stroke();
    c.fillStyle = 'rgba(30,12,2,.55)'; rr(c, f - 3, f - 3, gw + 6, gw + 6, 8); c.fill();
  }
  function drawPlay(c) {
    back0(c); const { cs, gx, gy, gw } = L();
    // coin and timer row
    c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, 12, MG.top + 6, 120, 34, 17); c.fill(); coinIcon(c, 32, MG.top + 23, 10); txt(c, '' + coins, 50, MG.top + 24, 17, '#ffe680', 'left', 900);
    const mm = Math.floor(time / 60), ss = Math.floor(time % 60); c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, W - 102, MG.top + 6, 90, 34, 17); c.fill(); txt(c, mm + ':' + String(ss).padStart(2, '0'), W - 57, MG.top + 24, 17, '#fff', 'center', 900);
    if (daily) dailyBadge(c, W / 2, MG.top + 23); else txt(c, words.filter(o => o.found).length + ' / ' + words.length + ' lafz', W / 2, MG.top + 24, 15, '#fff', 'center', 900);
    // wooden tray and tiles
    renderTray(gx, gy, gw); FX.drawShadow(c, gx - 10, gy - 10, gw + 20, gw + 20, 16, 12, .6, 0, 8); c.drawImage(trayC, gx - 10, gy - 10, gw + 20, gw + 20);
    const hop = new Map(); for (const f of flash) { const n = f.w.w.length; for (let i = 0; i < n; i++) { const k = f.t * 3 - i * .08; if (k > 0 && k < 1) hop.set((f.w.r + f.w.dr * i) * 99 + f.w.c + f.w.dc * i, Math.sin(k * Math.PI)); } }
    const on = new Set(selCells().map(p => p.r * 99 + p.c)), foundCol = new Map(); for (const o of words) if (o.found) for (let i = 0; i < o.w.length; i++) foundCol.set((o.r + o.dr * i) * 99 + o.c + o.dc * i, o.col);
    for (let r = 0; r < N; r++) for (let cc = 0; cc < N; cc++) { const k = r * 99 + cc, h = hop.get(k) || 0, x = gx + cc * cs, y = gy + r * cs - h * cs * .22; const sp = tile(grid[r][cc], (r * 7 + cc * 3) % 4, cs, daily);
      if (h) { const sc2 = 1 + h * .1; c.drawImage(sp, x - cs * (sc2 - 1) / 2, y - cs * (sc2 - 1) / 2, cs * sc2, cs * sc2); } else c.drawImage(sp, x, y, cs, cs);
      const fc = foundCol.get(k); if (fc) { c.globalAlpha = .22; c.fillStyle = fc; rr(c, x + cs * .08, y + cs * .08, cs * .84, cs * .8, cs * .14); c.fill(); c.globalAlpha = 1; }
      if (on.has(k)) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,150,60,.35)'; rr(c, x + cs * .06, y + cs * .06, cs * .88, cs * .82, cs * .16); c.fill(); c.restore(); } }
    for (const o of words) if (o.found) { const k = flash.find(f => f.w === o), a = k ? Math.min(1, k.t * 4) : 1;
      glossCapsule(c, gx + (o.c + .5) * cs, gy + (o.r + .5) * cs, gx + (o.c + o.dc * (o.w.length - 1) + .5) * cs, gy + (o.r + o.dr * (o.w.length - 1) + .5) * cs, cs * .8, o.col, a); }
    if (sel) { const e = selCells(), a = e[0], b = e[e.length - 1]; c.save(); c.globalCompositeOperation = 'lighter'; capsule(c, gx + (a.c + .5) * cs, gy + (a.r + .5) * cs, gx + (b.c + .5) * cs, gy + (b.r + .5) * cs, cs * .86, 'rgba(255,140,50,.35)'); c.restore(); }
    if (hintW >= 0) { const o = words[hintW], x = gx + (o.c + .5) * cs, y = gy + (o.r + .5) * cs, k = .5 + .5 * Math.sin(t * 6);
      c.save(); c.globalCompositeOperation = 'lighter'; c.drawImage(hintGlow, x - cs, y - cs, cs * 2, cs * 2); c.restore(); c.strokeStyle = `rgba(255,215,60,${.6 + .4 * k})`; c.lineWidth = 3; rr(c, x - cs * .46, y - cs * .46, cs * .92, cs * .92, cs * .18); c.stroke(); }
    if (sel && sel.len > 1) { const s2 = selCells().map(p => grid[p.r][p.c]).join(''); c.fillStyle = 'rgba(0,0,0,.6)'; const tw = s2.length * 14 + 30; rr(c, W / 2 - tw / 2, gy + gw + 14, tw, 30, 15); c.fill(); txt(c, s2, W / 2, gy + gw + 30, 17, '#ffd75a', 'center', 900); }
    // word list: tags; found ones turn the word's colour with a tick
    let x = 14, y = gy + gw + 54; const ch = 30; c.font = `800 14px ${FONT}`;
    for (const o of words) { const tw = c.measureText(o.w).width + (o.found ? 38 : 22); if (x + tw > W - 14) { x = 14; y += ch + 8; }
      if (o.found) { const g = c.createLinearGradient(0, y, 0, y + ch); g.addColorStop(0, shade(o.col, .25)); g.addColorStop(1, shade(o.col, -.12)); c.fillStyle = g; } else c.fillStyle = 'rgba(255,255,255,.14)';
      rr(c, x, y, tw, ch, 15); c.fill(); if (o.found) { c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, x + 3, y + 2, tw - 6, ch * .4, 10); c.fill(); }
      if (words[hintW] === o) { c.strokeStyle = '#ffd23a'; c.lineWidth = 2; rr(c, x, y, tw, ch, 15); c.stroke(); }
      txt(c, o.w, x + (o.found ? tw / 2 - 8 : tw / 2), y + ch / 2 + 1, 14, o.found ? '#3a2a00' : '#fff', 'center', 800, false);
      if (o.found) { c.strokeStyle = 'rgba(60,40,0,.55)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 9, y + ch / 2); c.lineTo(x + tw - 25, y + ch / 2); c.stroke(); c.strokeStyle = '#1a5a1a'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + tw - 20, y + ch / 2); c.lineTo(x + tw - 15, y + ch / 2 + 5); c.lineTo(x + tw - 8, y + ch / 2 - 5); c.stroke(); }
      x += tw + 8; }
    const by = H - MG.bottom - 58, bw = (W - 40) / 2; UI.btn(c, 'lafz_hint', 14, by, bw, 46, '      Hint', { px: 16 }); bulb(c, 14 + bw / 2 - 30, by + 23, 9); coinBadge(c, 14 + bw - 30, by + 23, HINT);
    UI.btn(c, 'lafz_packs', 26 + bw, by, bw, 46, 'Packs', { ghost: true, px: 16 });
    if (lv === 0 && !daily && pk === 0 && time < 6 && !words.some(o => o.found)) { c.globalAlpha = .6 + .4 * Math.sin(t * 4); txt(c, 'Pehle harf se aakhri harf tak ungli ghasito', W / 2, gy + gw + 30, 14, '#fff', 'center', 900); c.globalAlpha = 1; }
  }
  const hintGlow = glowSprite(48, 'rgba(255,215,80,.55)');
  function bulb(c, x, y, r) { const g = c.createRadialGradient(x - r * .3, y - r * .4, 1, x, y, r); g.addColorStop(0, '#fffbe0'); g.addColorStop(1, '#ffb000'); c.fillStyle = g; c.beginPath(); c.arc(x, y - r * .2, r, 0, TAU); c.fill(); c.fillStyle = '#6a4a1a'; c.fillRect(x - r * .45, y + r * .7, r * .9, r * .55); c.fillStyle = '#9a7a4a'; c.fillRect(x - r * .45, y + r * .82, r * .9, 1.5); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x - r * .25, y - r * .45, r * .4, Math.PI, Math.PI * 1.5); c.stroke(); }
  function coinBadge(c, x, y, n) { c.fillStyle = 'rgba(60,25,0,.35)'; rr(c, x - 20, y - 10, 40, 20, 10); c.fill(); coinIcon(c, x - 10, y, 7); txt(c, String(n), x + 7, y + 1, 11, '#3a1800', 'center', 900, false); }
  function dailyBadge(c, x, y) { // calendar page with today's date and the day streak flame
    const d = new Date(), st = store.get('lafz_daily', { streak: 0 }).streak || 0;
    FX.drawShadow(c, x - 62, y - 16, 124, 32, 10, 5, .4, 0, 2); c.fillStyle = '#fffaf0'; rr(c, x - 62, y - 16, 124, 32, 10); c.fill();
    c.fillStyle = '#e0284f'; rr(c, x - 62, y - 16, 40, 32, 10); c.fill(); c.fillRect(x - 32, y - 16, 10, 32); txt(c, String(d.getDate()), x - 42, y - 3, 14, '#fff', 'center', 900, false); txt(c, MON[d.getMonth()], x - 42, y + 9, 8, '#ffd8e0', 'center', 900, false);
    txt(c, 'AAJ KA', x + 4, y - 6, 9, '#7a4a20', 'center', 900, false); txt(c, 'PUZZLE', x + 4, y + 7, 10, '#3a1a06', 'center', 900, false);
    flame(c, x + 40, y + 2, 9); txt(c, String(st), x + 52, y + 2, 12, '#e05a00', 'center', 900, false);
  }
  function flame(c, x, y, r) { const g = c.createLinearGradient(0, y - r * 1.4, 0, y + r); g.addColorStop(0, '#ffe066'); g.addColorStop(1, '#ff4a1a'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y - r * 1.4); c.bezierCurveTo(x + r * 1.1, y - r * .4, x + r * .9, y + r, x, y + r); c.bezierCurveTo(x - r * .9, y + r, x - r * 1.1, y - r * .2, x - r * .2, y - r * .6); c.quadraticCurveTo(x - r * .1, y - r * .1, x, y - r * 1.4); c.fill(); c.fillStyle = '#fff3a0'; c.beginPath(); c.ellipse(x, y + r * .4, r * .35, r * .5, 0, 0, TAU); c.fill(); }
  function coinIcon(c, x, y, r) { const g = c.createRadialGradient(x - r * .3, y - r * .3, 1, x, y, r); g.addColorStop(0, '#fff3a0'); g.addColorStop(1, '#e09a00'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = '#a86a00'; c.lineWidth = 1.5; c.stroke(); txt(c, 'M', x, y + 1, r * 1.1, '#a86a00', 'center', 900, false); }
  function packRect(i) { const cw = (W - 42) / 2, chh = 74, y0 = MG.top + 206; return { x: 14 + (i % 2) * (cw + 14), y: y0 + Math.floor(i / 2) * (chh + 12), w: cw, h: chh }; }
  function drawPacks(c) {
    back0(c); txt(c, 'Mushtari Lafz', W / 2, MG.top + 22, 26, '#ffd75a', 'center', 900);
    c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, W / 2 - 60, MG.top + 40, 120, 28, 14); c.fill(); coinIcon(c, W / 2 - 40, MG.top + 54, 9); txt(c, coins + ' coins', W / 2 + 8, MG.top + 55, 14, '#ffe680', 'center', 900);
    const bw = (W - 42) / 2; UI.btn(c, 'lafz_lang_ur', 14, MG.top + 78, bw, 40, 'Roman Urdu', { sel: lang === 'ur', ghost: lang !== 'ur', px: 15 }); UI.btn(c, 'lafz_lang_en', 28 + bw, MG.top + 78, bw, 40, 'English', { sel: lang === 'en', ghost: lang !== 'en', px: 15 });
    const d = store.get('lafz_daily', { last: 0, streak: 0 }), doneT = d.last === today();
    UI.btn(c, 'lafz_daily', 14, MG.top + 130, W - 28, 62, doneT ? '     Aaj ka puzzle ✔' : '     AAJ KA PUZZLE (+50)', { col: '#7dff8a', col2: '#1fbf5a', px: 17, sub: doneT ? '     Kal naya puzzle! Din lagatar: ' + d.streak : '     Har din naya, 10x10, har taraf lafz' });
    { const x = 30, y = MG.top + 139, dt = new Date(); FX.drawShadow(c, x, y, 40, 44, 8, 4, .4, 0, 2); c.fillStyle = '#fffaf0'; rr(c, x, y, 40, 44, 8); c.fill(); c.fillStyle = '#e0284f'; rr(c, x, y, 40, 14, 8); c.fill(); c.fillRect(x, y + 8, 40, 6);
      txt(c, MON[dt.getMonth()], x + 20, y + 7.5, 8, '#fff', 'center', 900, false); txt(c, String(dt.getDate()), x + 20, y + 29, 18, '#3a1a06', 'center', 900, false); if (d.streak) { flame(c, W - 52, MG.top + 158, 9); txt(c, String(d.streak), W - 36, MG.top + 158, 14, '#06300f', 'center', 900, false); } }
    const p = prog();
    PACKS[lang].forEach((pa, i) => { const r = packRect(i), n = p[lang + i] || 0;
      c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, r.x, r.y + 4, r.w, r.h, 16); c.fill(); const g = c.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h); g.addColorStop(0, shade(pa.col, .25)); g.addColorStop(1, shade(pa.col, -.25)); c.fillStyle = g; rr(c, r.x, r.y, r.w, r.h, 16); c.fill();
      c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(r.x + 34, r.y + r.h / 2, 22, 0, TAU); c.fill(); txt(c, pa.n[0], r.x + 34, r.y + r.h / 2 + 1, 24, '#fff', 'center', 900);
      txt(c, pa.n, r.x + 66, r.y + 26, 18, '#fff', 'left', 900); txt(c, n >= LV ? 'Mukammal ✔' : n + ' / ' + LV + ' puzzle', r.x + 66, r.y + 50, 13, 'rgba(255,255,255,.9)', 'left', 800);
      c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, r.x + 66, r.y + 60, r.w - 80, 6, 3); c.fill(); c.fillStyle = '#ffd75a'; rr(c, r.x + 66, r.y + 60, (r.w - 80) * n / LV, 6, 3); c.fill(); });
  }

  function start() { t = 0; const pd = pending; pending = null; if (pd && pd.play) { pk = pd.pk; lv = pd.lv; daily = false; setup(); } else { mode = 'packs'; MG.setScore(0); MG.setInfo('Pack chuno'); } }
  MG.register({
    id: 'lafz', name: 'Mushtari Lafz', sub: 'Lafz dhoondo, Urdu + English', grad: ['#7a4cff', '#12b9cc'],
    music: { bpm: 90, key: 'F', scale: MAJ, prog: [0, 5, 3, 4], arp: [0, 4, 7, 11, 7, 4, 2, 4], mel: [4, null, 7, 5, 4, null, 2, null, 0, 2, 4, null], wave: 'sine', perc: false },
    howto: ['Neeche wale lafz board mein chhupe hain: seedhe, ulte, oopar neeche ya tircha.', 'Pehle harf par ungli rakho aur aakhri harf tak ghasito, phir chhoro.', 'Har lafz: +5 coins. Puzzle poora: +20. Aaj ka puzzle: +50.', 'Phans gaye? Hint (25 coins) lafz ka pehla harf chamka deta hai.'],
    start, update(dt) { t += dt; if (mode === 'play' && !done) time += dt; flash.forEach(f => f.t += dt); flash = flash.filter(f => f.t < 1); },
    draw(c) { if (mode === 'packs') drawPacks(c); else drawPlay(c); },
    resize() { bgk = ''; trayK = ''; },
    back() { if (mode === 'play' && !done) { mode = 'packs'; MG.setInfo('Pack chuno'); return true; } return false; },
    onButton(id) {
      if (id === 'lafz_hint') hint();
      else if (id === 'lafz_packs') { mode = 'packs'; MG.setScore(0); MG.setInfo('Pack chuno'); }
      else if (id === 'lafz_lang_ur' || id === 'lafz_lang_en') { lang = id.slice(-2); store.set('lafz_lang', lang); }
      else if (id === 'lafz_daily') { daily = true; setup(); }
    },
    onPanel(a) {
      const g = window.__mg.GAMES.find(x => x.id === 'lafz');
      if (a === 'lafz_next') { hidePanel(); pending = { play: 1, pk, lv: Math.min(LV - 1, lv + 1) }; startGame(g); }
      else if (a === 'lafz_packs') { hidePanel(); pending = null; startGame(g); }
    },
    down(x, y, id) {
      if (mode === 'packs') { for (let i = 0; i < 8; i++) { const r = packRect(i); if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) { SFX.tap(); pk = i; daily = false; lv = Math.min(LV - 1, prog()[lang + i] || 0); setup(); return; } } return; }
      if (done) return; const cl = cellAt(x, y); if (cl) { sel = { r: cl.r, c: cl.c, dr: 0, dc: 1, len: 1, id }; AU.tone(600, .03, 'triangle', .12); }
    },
    move(x, y, id) { if (sel && sel.id === id) aimSel(x, y); },
    up(x, y, id) { if (sel && sel.id === id) { aimSel(x, y); release(); } },
    preview(c, w, h, tt) {
      const n = 5, cs = Math.min(w - 20, h - 16) / n * .82, x0 = (w - cs * n) / 2, y0 = (h - cs * n) / 2; const G = ['MOTIA', 'USHER', 'SHAMK', 'HUNZA', 'TARAL'];
      c.fillStyle = '#fffaf0'; rr(c, x0 - 3, y0 - 3, cs * n + 6, cs * n + 6, 8); c.fill();
      const k = Math.min(1, (tt * .6) % 1.6); capsule(c, x0 + cs * .5, y0 + cs * 3.5, x0 + cs * (.5 + 4 * k), y0 + cs * 3.5, cs * .8, 'rgba(255,215,90,.9)');
      capsule(c, x0 + cs * .5, y0 + cs * .5, x0 + cs * .5, y0 + cs * 2.5, cs * .8, 'rgba(125,255,176,.9)');
      c.font = `900 ${Math.round(cs * .55)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#22264a';
      for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) c.fillText(G[r][q], x0 + (q + .5) * cs, y0 + (r + .5) * cs + 1);
    }
  });
  window.__lafz = { s: () => ({ mode, lang, pk, lv, daily, N, coins, done, found: words.filter(o => o.found).length, total: words.length, hintW }), words: () => words.map(o => ({ w: o.w, r: o.r, c: o.c, dr: o.dr, dc: o.dc, found: o.found })),
    cellXY: (r, c) => { const l = L(); return { x: l.gx + (c + .5) * l.cs, y: l.gy + (r + .5) * l.cs }; }, play: (p, l, lg) => { if (lg) lang = lg; pk = p; lv = l; daily = false; setup(); }, daily: () => { daily = true; setup(); }, packRect,
    check: () => { const bad = []; for (const lg of ['ur', 'en']) for (let p = 0; p < 8; p++) for (let l = 0; l < LV; l++) { lang = lg; pk = p; lv = l; daily = false; setup(); if (words.length < Math.min(12, 6 + l) - 1) bad.push(lg + p + ':' + l + '=' + words.length); } return bad; } };
})();
