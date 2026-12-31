'use strict';
/* 4. Gola Daud: a 3D ball rolls down an endless sky track (three.js r128). Swipe or tilt to steer, tap to jump.
   Gaps, holes, narrow bridges, moving blocks and gems; the speed keeps rising. */
(() => {
  const RL = 2, LW = 1.45, LANES = 5, AHEAD = 42, BEHIND = 6;
  let R3 = null; // renderer + scene objects (created once)
  let rows, genRow, ball, speed, dist, gems, dead, deadT, targetX, dragX, tilt, tiltOn, jumpQ, tStart, zone, flash, downInfo, deathKind;
  const ZONES = [
    { a: 0xffffff, b: 0xff8fc8, sky: ['#5ec8ff', '#bfe9ff', '#ffe3f3'], fog: 0xdff3ff },
    { a: 0xfff3d0, b: 0xff9a3d, sky: ['#ff8a5c', '#ffc36b', '#ffe9c4'], fog: 0xffd9b0 },
    { a: 0xece8ff, b: 0x7a5cff, sky: ['#2a1a6e', '#7a4fd8', '#ff8fd0'], fog: 0xb08ae8 },
    { a: 0xe0fff4, b: 0x22d8a0, sky: ['#14b8c8', '#7ff0e0', '#effff8'], fog: 0xbff5ee }
  ];

  function tex(w, h, fn) { const c = mkCanvas(w, h); fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); return t; }
  function init3d() {
    if (R3) return R3;
    const T = THREE, canvas = document.createElement('canvas'); canvas.id = 'gl'; document.body.insertBefore(canvas, document.body.firstChild);
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(DPR, 1.6)); renderer.setSize(W, H, false);
    renderer.outputEncoding = T.sRGBEncoding;
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(66, W / H, .1, 200);
    scene.fog = new T.Fog(0xdff3ff, 34, 88);
    const skyTex = ZONES.map(z => tex(8, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, z.sky[0]); g.addColorStop(.6, z.sky[1]); g.addColorStop(1, z.sky[2]); c.fillStyle = g; c.fillRect(0, 0, w, h); }));
    skyTex.forEach(t => { t.encoding = T.sRGBEncoding; });
    scene.background = skyTex[0];
    scene.add(new T.HemisphereLight(0xffffff, 0x6a5a90, .6));
    const sun = new T.DirectionalLight(0xffffff, .9); sun.position.set(-5, 9, 4); scene.add(sun);
    // tiles: one instanced mesh, the texture gives each tile a soft bevel
    const tileTex = tex(128, 128, (c, w) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, w); const g = c.createRadialGradient(w / 2, w / 2, w * .2, w / 2, w / 2, w * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.22)'); c.fillStyle = g; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, w - 12); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, w - 3, w - 3); });
    tileTex.encoding = T.sRGBEncoding;
    const tiles = new T.InstancedMesh(new T.BoxGeometry(LW - .06, .55, RL - .06), new T.MeshLambertMaterial({ map: tileTex }), LANES * (AHEAD + BEHIND + 4));
    tiles.instanceMatrix.setUsage(T.DynamicDrawUsage); tiles.setColorAt(0, new T.Color(1, 1, 1)); tiles.instanceColor.setUsage(T.DynamicDrawUsage); scene.add(tiles);
    // ball with our own stripes
    const ballTex = tex(256, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffd23a'); g.addColorStop(1, '#ff7a1a'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#7a2cff'; for (let i = 0; i < 4; i++) c.fillRect(i * 64 + 20, 0, 22, h); c.fillStyle = '#fff'; c.fillRect(0, h / 2 - 7, w, 14); c.font = '900 44px sans-serif'; c.fillStyle = '#7a2cff'; c.textAlign = 'center'; c.fillText('M', 192 - 74, 50); });
    ballTex.encoding = T.sRGBEncoding;
    const ballMesh = new T.Mesh(new T.SphereGeometry(.5, 32, 20), new T.MeshStandardMaterial({ map: ballTex, roughness: .32, metalness: .15 })); scene.add(ballMesh);
    const shadowTex = tex(64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
    const shadow = new T.Mesh(new T.PlaneGeometry(1.3, 1.3), new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
    // gems
    const gemGeo = new T.OctahedronGeometry(.32, 0), gemMat = new T.MeshStandardMaterial({ color: 0x19e6c8, emissive: 0x0a8a7a, roughness: .15, metalness: .4, flatShading: true });
    const gemPool = []; for (let i = 0; i < 40; i++) { const m = new T.Mesh(gemGeo, gemMat); m.visible = false; scene.add(m); gemPool.push(m); }
    // moving blocks
    const blkTex = tex(64, 64, (c, w) => { c.fillStyle = '#ff5a3d'; c.fillRect(0, 0, w, w); c.fillStyle = '#ffd23a'; for (let i = -w; i < w * 2; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 8, 0); c.lineTo(i + 8 - w, w); c.lineTo(i - w, w); c.fill(); } });
    blkTex.encoding = T.sRGBEncoding;
    const blkMat = new T.MeshLambertMaterial({ map: blkTex, emissive: 0x401000 }); const blkGeo = new T.BoxGeometry(1.2, 1.1, 1.1);
    const blkPool = []; for (let i = 0; i < 16; i++) { const m = new T.Mesh(blkGeo, blkMat); m.visible = false; scene.add(m); blkPool.push(m); }
    // jump arrows painted on tiles before a gap
    const arrTex = tex(64, 64, (c, w) => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(w / 2, 6); c.lineTo(w - 8, w / 2); c.lineTo(w * .65, w / 2); c.lineTo(w * .65, w - 6); c.lineTo(w * .35, w - 6); c.lineTo(w * .35, w / 2); c.lineTo(8, w / 2); c.closePath(); c.fill(); });
    const arrMat = new T.MeshBasicMaterial({ map: arrTex, transparent: true, color: 0xff3fd0, depthWrite: false });
    const arrPool = []; for (let i = 0; i < 20; i++) { const m = new T.Mesh(new T.PlaneGeometry(1, 1), arrMat); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); arrPool.push(m); }
    // clouds
    const cloudTex = tex(128, 64, (c) => { for (let i = 0; i < 7; i++) { const x = 25 + i * 13, y = 36 - Math.sin(i * .9) * 10, r = 14 + Math.sin(i * 1.7) * 6 + 8; const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } });
    const clouds = []; for (let i = 0; i < 26; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: true, opacity: .9 })); const k = rnd(6, 16); s.scale.set(k * 2, k, 1); s.position.set(rnd(-40, 40), rnd(-14, -4), -rnd(0, 120)); scene.add(s); clouds.push(s); }
    R3 = { renderer, scene, camera, tiles, ballMesh, shadow, gemPool, blkPool, arrPool, clouds, skyTex, canvas, col: new T.Color(), m4: new T.Matrix4(), v3: new T.Vector3(), q: new T.Quaternion(), roll: new T.Quaternion(), axis: new T.Vector3() };
    return R3;
  }

  /* ---------- procedural track ---------- */
  let plan = [];
  function makeRow(tiles, extra = {}) { return Object.assign({ t: tiles, gems: [], blk: null, arrow: false }, extra); }
  function planSegment() {
    const d = Math.min(1, genRow / 600); const kinds = ['full', 'holes', 'gap', 'narrow', 'movers', 'split', 'zig'];
    let k = genRow < 14 ? 'full' : pick(kinds.slice(0, 3 + Math.floor(d * 4.5)));
    const seg = [];
    if (k === 'full') { const n = rint(6, 10); for (let i = 0; i < n; i++) seg.push(makeRow([1, 1, 1, 1, 1])); const gl = rint(0, 4); for (let i = 1; i < n - 1; i += 2) seg[i].gems.push(gl); }
    else if (k === 'holes') { const n = rint(8, 14); let safe = rint(0, 4); for (let i = 0; i < n; i++) { const t = [1, 1, 1, 1, 1].map(() => Math.random() < .3 + d * .25 ? 0 : 1); if (i % 4 === 0) safe = clamp(safe + rint(-1, 1), 0, 4); t[safe] = 1; seg.push(makeRow(t)); if (i % 2) seg[i].gems.push(safe); } }
    else if (k === 'gap') { for (let i = 0; i < 3; i++) seg.push(makeRow([1, 1, 1, 1, 1], { arrow: i === 2 })); const g = d > .5 && Math.random() < .5 ? 2 : 1; for (let i = 0; i < g; i++) seg.push(makeRow([0, 0, 0, 0, 0], { gemAir: i === 0 })); for (let i = 0; i < 3; i++) seg.push(makeRow([1, 1, 1, 1, 1])); }
    else if (k === 'narrow') { const c = rint(1, 3), n = rint(6, 10); for (let i = 0; i < n; i++) { const t = [0, 0, 0, 0, 0]; t[c] = 1; if (d < .4) t[clamp(c + 1, 0, 4)] = 1; seg.push(makeRow(t)); seg[i].gems.push(c); } for (let i = 0; i < 2; i++) seg.push(makeRow([1, 1, 1, 1, 1])); }
    else if (k === 'movers') { const n = rint(8, 12); for (let i = 0; i < n; i++) seg.push(makeRow([1, 1, 1, 1, 1], i % 4 === 2 ? { blk: { ph: Math.random() * TAU, sp: 1.2 + d * 1.5 } } : {})); for (let i = 0; i < n; i += 3) seg[i].gems.push(rint(0, 4)); }
    else if (k === 'split') { const n = rint(7, 11); for (let i = 0; i < n; i++) { seg.push(makeRow([1, 1, 0, 1, 1].map((v, j) => (i > 1 && i < n - 2 && (j === 1 || j === 3) && Math.random() < .35) ? 0 : v))); } for (let i = 2; i < n - 2; i += 2) seg[i].gems.push(Math.random() < .5 ? 0 : 4); seg[0].t[2] = 1; seg[n - 1].t[2] = 1; }
    else if (k === 'zig') { let c = 2; const n = rint(10, 16); for (let i = 0; i < n; i++) { if (i % 3 === 0) c = clamp(c + (Math.random() < .5 ? -1 : 1), 0, 4); const t = [0, 0, 0, 0, 0]; t[c] = 1; t[clamp(c + (i % 2 ? 1 : -1), 0, 4)] = 1; seg.push(makeRow(t)); if (i % 2 === 0) seg[i].gems.push(c); } }
    plan.push(...seg);
  }
  function ensureRows(upTo) { while (genRow <= upTo) { if (!plan.length) planSegment(); const r = plan.shift(); r.gems = r.gems.map(c => ({ c, got: false })); if (r.gemAir) r.gems.push({ c: 2, got: false, air: true }); rows.set(genRow, r); genRow++; } }
  const laneX = c => (c - 2) * LW;

  function start() {
    init3d(); R3.canvas.style.display = 'block'; R3.renderer.setSize(W, H, false); R3.camera.aspect = W / H; R3.camera.updateProjectionMatrix();
    rows = new Map(); genRow = 0; plan = []; ensureRows(AHEAD + 2);
    ball = { x: 0, y: 0, z: -1, vy: 0, grounded: true, rx: 0 }; speed = 9; dist = 0; gems = 0; dead = false; deadT = 0; targetX = 0; dragX = null; jumpQ = false; tStart = 0; zone = 0; flash = 0; deathKind = '';
    tiltOn = store.get('roll_tilt', false); R3.scene.background = R3.skyTex[0]; R3.scene.fog.color.setHex(ZONES[0].fog);
    R3.q.identity(); R3.ballMesh.quaternion.identity();
    info();
  }
  function info() { MG.setInfo(`Gems ${gems}  ·  ${Math.floor(dist)} m  ·  Best ${MG.best('roller').toLocaleString('en-US')}`); }
  function tileAt(row, x) { const r = rows.get(row); if (!r) return false; const c = Math.round(x / LW + 2); if (c < 0 || c > 4) return false; if (Math.abs(x - laneX(c)) > LW / 2 + .22) return false; return !!r.t[c]; }
  function supported() { const row = Math.floor(-ball.z / RL); return tileAt(row, ball.x) || tileAt(row, ball.x - .25) || tileAt(row, ball.x + .25); }
  function blkX(r, t) { return Math.sin(t * r.blk.sp + r.blk.ph) * LW * 1.7; }
  let time = 0;
  function update(dt) {
    time += dt; tStart += dt; flash = Math.max(0, flash - dt * 2);
    if (dead) { deadT += dt; if (deathKind === 'fall') { ball.vy -= 30 * dt; ball.y += ball.vy * dt; ball.z -= speed * .5 * dt; } else { ball.z += 4 * dt * Math.max(0, 1 - deadT); ball.y = Math.max(0, ball.y + ball.vy * dt); ball.vy -= 30 * dt; } return; }
    speed = Math.min(25, 9 + dist * .018);
    ball.z -= speed * dt; dist = -ball.z;
    if (tiltOn && tilt !== undefined) targetX = clamp(tilt / 22 * 2.4 * LW / 1.45, -LW * 2.2, LW * 2.2);
    const dx = targetX - ball.x, mx = 16 * dt; ball.x += clamp(dx, -mx, mx);
    const sup = supported();
    if (jumpQ && ball.grounded) { ball.vy = 9.2; ball.grounded = false; AU.tone(330, .18, 'sine', .25, 760); }
    jumpQ = false;
    if (!ball.grounded || !sup || ball.y > 0) { ball.vy -= 28 * dt; ball.y += ball.vy * dt; ball.grounded = false;
      if (ball.y <= 0 && sup && ball.y > -.35) { ball.y = 0; ball.vy = 0; ball.grounded = true; AU.tone(140, .08, 'sine', .25); MG.parts.burst(W / 2, H * .7, 4, '#fff', 60, { life: .3 }); }
      if (ball.y < -.6) { dead = true; deathKind = 'fall'; die('Gola gir gaya!'); }
    }
    ensureRows(Math.floor(dist / RL) + AHEAD + 2);
    for (const k of rows.keys()) if (k < Math.floor(dist / RL) - BEHIND - 2) rows.delete(k);
    // gems & blocks
    const br = Math.floor(-ball.z / RL);
    for (let r = br - 1; r <= br + 1; r++) { const row = rows.get(r); if (!row) continue; const zc = -(r + .5) * RL;
      for (const g of row.gems) if (!g.got && Math.abs(ball.z - zc) < .9 && Math.abs(ball.x - laneX(g.c)) < .85 && Math.abs(ball.y - (g.air ? 1.8 : .4)) < 1.1) { g.got = true; gems++; MG.add(10); AU.tone(1320 + (gems % 5) * 120, .1, 'triangle', .18); AU.tone(1760, .12, 'sine', .1, 0, .05); MG.parts.burst(W / 2 + (laneX(g.c) - ball.x) * 40, H * .62, 10, ['#19e6c8', '#fff', '#9dfff0'], 160, { life: .5 }); }
      if (row.blk && Math.abs(ball.z - zc) < 1.0 && Math.abs(ball.x - blkX(row, time)) < 1.05 && ball.y < 1.1) { dead = true; deathKind = 'hit'; ball.vy = 6; MG.shake(10); MG.vibrate(120); die('Takkar ho gayi!'); }
    }
    const sc = Math.floor(dist) + gems * 10; if (sc !== MG.score) MG.setScore(sc);
    if ((dist | 0) % 10 === 0) info();
    const nz = Math.floor(dist / 400) % ZONES.length; if (nz !== zone) { zone = nz; R3.scene.background = R3.skyTex[zone]; R3.scene.fog.color.setHex(ZONES[zone].fog); MG.pop('Naya Zone!', '#ffffff'); SFX.good(); flash = 1; }
    // rolling rotation
    const T = THREE; R3.axis.set(-1, 0, 0); R3.roll.setFromAxisAngle(R3.axis, -speed * dt / .5); R3.q.premultiply(R3.roll); R3.axis.set(0, 0, 1); R3.roll.setFromAxisAngle(R3.axis, -clamp(dx, -mx, mx) / .5); R3.q.premultiply(R3.roll);
  }
  function die(m) { AU.tone(300, .6, 'sawtooth', .12, 60); MG.pop(m, '#ff5a7a', 28); info(); MG.over({ title: m, sub: 'Gola Daud', lines: [['Faasla', Math.floor(dist) + ' m'], ['Gems', gems]], delay: 1300 }); }

  function render() {
    const { renderer, scene, camera, tiles, m4, col } = R3; const zc = ZONES[zone];
    const br = Math.floor(dist / RL); let n = 0; const ca = new THREE.Color(zc.a), cb = new THREE.Color(zc.b);
    let gi = 0, bi = 0, ai = 0;
    for (let r = br - BEHIND; r <= br + AHEAD; r++) {
      const row = rows.get(r); if (!row) continue; const z = -(r + .5) * RL, ahead = -z - dist;
      let yo = 0; if (ahead > AHEAD * RL - 24) yo = -(ahead - (AHEAD * RL - 24)) * .35; if (ahead < -4) yo = (ahead + 4) * .6;
      for (let c = 0; c < 5; c++) { if (!row.t[c]) continue; m4.makeTranslation(laneX(c), -.275 + yo, z); tiles.setMatrixAt(n, m4); col.copy((r + c) % 2 ? ca : cb); if (row.arrow) col.setHex(0xffe14d); tiles.setColorAt(n, col); n++; }
      if (row.arrow) for (let c = 0; c < 5; c += 2) if (ai < R3.arrPool.length) { const a = R3.arrPool[ai++]; a.visible = true; a.position.set(laneX(c), .01 + yo, z); }
      for (const g of row.gems) if (!g.got && gi < R3.gemPool.length) { const m = R3.gemPool[gi++]; m.visible = true; m.position.set(laneX(g.c), (g.air ? 1.8 : .55) + Math.sin(time * 4 + r) * .12 + yo, z); m.rotation.y = time * 3 + r; }
      if (row.blk && bi < R3.blkPool.length) { const m = R3.blkPool[bi++]; m.visible = true; m.position.set(blkX(row, time), .55 + yo, z); }
    }
    tiles.count = n; tiles.instanceMatrix.needsUpdate = true; tiles.instanceColor.needsUpdate = true;
    for (; gi < R3.gemPool.length; gi++) R3.gemPool[gi].visible = false; for (; bi < R3.blkPool.length; bi++) R3.blkPool[bi].visible = false; for (; ai < R3.arrPool.length; ai++) R3.arrPool[ai].visible = false;
    R3.ballMesh.position.set(ball.x, ball.y + .5, ball.z); R3.ballMesh.quaternion.copy(R3.q);
    const sup = !dead && ball.y > -.3; R3.shadow.visible = sup && supported(); R3.shadow.position.set(ball.x, .02, ball.z); const ss = 1 / (1 + Math.max(0, ball.y) * .4); R3.shadow.scale.set(ss, ss, ss);
    for (const s of R3.clouds) { if (s.position.z > ball.z + 15) { s.position.z -= 140; s.position.x = rnd(-40, 40); } }
    if (dead && deathKind === 'fall') { camera.lookAt(ball.x, ball.y + .5, ball.z); }
    else { camera.position.set(ball.x * .55, 5.2 + Math.max(0, ball.y) * .3, ball.z + 7.2); camera.lookAt(ball.x * .75, .2, ball.z - 5.5); }
    renderer.render(scene, camera);
  }
  function draw(c, t) {
    c.clearRect(-20, -20, W + 40, H + 40);
    if (!R3) return;
    render();
    if (flash > 0) { c.fillStyle = `rgba(255,255,255,${flash * .6})`; c.fillRect(0, 0, W, H); }
    // speed meter
    const k = (speed - 9) / 16; c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, 14, H - 30 - MG.bottom, W - 28, 10, 5); c.fill();
    const g = c.createLinearGradient(14, 0, W - 14, 0); g.addColorStop(0, '#7dff8a'); g.addColorStop(.6, '#ffd23a'); g.addColorStop(1, '#ff3f6d'); c.fillStyle = g; rr(c, 14, H - 30 - MG.bottom, Math.max(10, (W - 28) * k), 10, 5); c.fill();
    txt(c, 'RAFTAAR', 14, H - 42 - MG.bottom, 10, 'rgba(255,255,255,.9)', 'left', 900);
    txt(c, Math.round(speed * 3.6) + ' km/h', W - 14, H - 42 - MG.bottom, 11, '#fff', 'right', 900);
    // gem counter
    c.fillStyle = 'rgba(0,0,0,.28)'; rr(c, 12, MG.top + 4, 86, 32, 16); c.fill(); c.fillStyle = '#19e6c8'; c.beginPath(); c.moveTo(30, MG.top + 10); c.lineTo(38, MG.top + 20); c.lineTo(30, MG.top + 30); c.lineTo(22, MG.top + 20); c.fill(); txt(c, String(gems), 62, MG.top + 20, 16, '#fff', 'center', 900);
    UI.btn(c, 'tilt', W - 112, MG.top + 2, 100, 36, tiltOn ? 'Tilt: ON' : 'Tilt: OFF', { ghost: !tiltOn, px: 13, r: 18 });
    if (tStart < 4 && !dead) { c.globalAlpha = Math.min(1, (4 - tStart)); c.fillStyle = 'rgba(10,20,50,.55)'; rr(c, W / 2 - 150, H * .3 - 22, 300, 66, 18); c.fill(); txt(c, tiltOn ? 'Phone jhukao: left / right' : 'Ungli ghasito: left / right', W / 2, H * .3, 18, '#fff', 'center', 900); txt(c, 'Tap karo: JUMP', W / 2, H * .3 + 28, 16, '#ffe14d', 'center', 900); c.globalAlpha = 1; }
  }
  function onTilt(e) { if (e.gamma !== null) tilt = e.gamma; }
  window.addEventListener('deviceorientation', onTilt);
  MG.register({
    id: 'roller', name: 'Gola Daud', sub: '3D sky track, gems', grad: ['#4fc3ff', '#ff6fb5'], need3d: true,
    music: { bpm: 132, key: 'E', scale: MAJ, prog: [0, 4, 5, 3], arp: [0, 2, 4, 7, 9, 7, 4, 2], mel: [7, 9, 7, 4, null, 4, 2, 4, 7, null], wave: 'square', perc: true, off: true },
    howto: ['Gola khud aage daudta hai. Ungli left/right ghasito (ya "Tilt" ON karke phone jhukao).', 'Tap karo = JUMP. Peeli teer wali tiles ke baad khaali jagah hoti hai: kood jao!', 'Hare gems uthao (+10). Laal-peeli chalti diwaron se bacho.', 'Raftaar barhti rehti hai. Jitna door, utna score!'],
    start, update, draw,
    resize() { if (R3) { R3.renderer.setSize(W, H, false); R3.camera.aspect = W / H; R3.camera.updateProjectionMatrix(); } },
    stop() { if (R3) R3.canvas.style.display = 'none'; },
    onButton(id) { if (id === 'tilt') { tiltOn = !tiltOn; store.set('roll_tilt', tiltOn); if (tiltOn && window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().catch(() => {}); } },
    down(x, y, id) { downInfo = { x, y, t: performance.now(), id, tx: targetX }; dragX = x; },
    move(x, y, id) { if (!downInfo || id !== downInfo.id || tiltOn) return; const k = LW * 5.2 / (W * .8); targetX = clamp(downInfo.tx + (x - downInfo.x) * k, -LW * 2.2, LW * 2.2); },
    up(x, y, id) { if (!downInfo || id !== downInfo.id) return; const d = Math.hypot(x - downInfo.x, y - downInfo.y), dtm = performance.now() - downInfo.t; if ((d < 14 && dtm < 350) || (downInfo.y - y > 40 && Math.abs(x - downInfo.x) < 60)) jumpQ = true; downInfo = null; },
    key(k, d) { if (!d) return; if (k === 'ArrowLeft' || k === 'a') targetX = clamp(Math.round(targetX / LW - 1) * LW, -LW * 2, LW * 2); if (k === 'ArrowRight' || k === 'd') targetX = clamp(Math.round(targetX / LW + 1) * LW, -LW * 2, LW * 2); if (k === ' ' || k === 'ArrowUp') jumpQ = true; },
    preview(c, w, h, t) {
      const hz = h * .32; const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.15)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 14; i++) { const z = ((i - (t * 3) % 1) / 14), z2 = ((i + 1 - (t * 3) % 1) / 14); const y1 = hz + (h - hz) * z * z, y2 = hz + (h - hz) * z2 * z2; const w1 = 18 + (w * .9) * z * z, w2 = 18 + (w * .9) * z2 * z2;
        for (let l = 0; l < 5; l++) { if ((i + Math.floor(t * 3)) % 7 === 3 && l !== 2) continue; c.fillStyle = (i + l + Math.floor(t * 3)) % 2 ? '#fff4fb' : '#ffc6e6'; c.beginPath(); c.moveTo(w / 2 - w1 / 2 + w1 * l / 5, y1); c.lineTo(w / 2 - w1 / 2 + w1 * (l + 1) / 5, y1); c.lineTo(w / 2 - w2 / 2 + w2 * (l + 1) / 5, y2); c.lineTo(w / 2 - w2 / 2 + w2 * l / 5, y2); c.fill(); } }
      const bx = w / 2 + Math.sin(t * 1.5) * w * .18, by = h * .78 - Math.abs(Math.sin(t * 2.5)) * 14;
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(bx, h * .78 + 12, 13, 4, 0, 0, TAU); c.fill();
      const bg = c.createRadialGradient(bx - 4, by - 5, 2, bx, by, 14); bg.addColorStop(0, '#fff3a0'); bg.addColorStop(.5, '#ffb21a'); bg.addColorStop(1, '#d0540a'); c.fillStyle = bg; c.beginPath(); c.arc(bx, by, 13, 0, TAU); c.fill();
      c.strokeStyle = '#7a2cff'; c.lineWidth = 3; c.beginPath(); c.arc(bx, by, 13, -1 + t * 6, .2 + t * 6); c.stroke();
    }
  });
})();
