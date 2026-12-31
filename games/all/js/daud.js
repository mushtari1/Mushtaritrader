'use strict';
/* 13. Mushtari Bhaag: a 3-lane endless runner (three.js r128). Swipe left/right to change lane, up to jump, down to slide.
   Thela (jump), banner (slide) and trucks (change lane). Coins, power-ups (Chumbak, Udan Joote, Dhaal, x2) and a new
   place every 800 m: Purana Bazaar, Sahil, Khet, Pahaar, Raat ka Shehar. Runners: Bilal, or Zara in a hijab.
   A friendly Chacha with a broom runs behind you; stumble twice and he catches you. Low-poly models built in code. */
(() => {
  const LANE = 2.3, SEG = 24, NSEG = 8, WORLD_LEN = 800;
  const WORLDS = [
    { n: 'Purana Bazaar', sky: 0x9fd8ff, fog: 0xcfe9ff, ground: 0xc9b089, road: 0x55555e, back: 0 },
    { n: 'Sahil', sky: 0x7fd0ff, fog: 0xc6ecff, ground: 0xf2d79b, road: 0x6a6a70, back: 1 },
    { n: 'Khet', sky: 0xa6e4ff, fog: 0xd8f4ff, ground: 0x7cc35a, road: 0x7a6a55, back: 2 },
    { n: 'Pahaar', sky: 0xb7d4f0, fog: 0xdfe9f5, ground: 0x8c8a7a, road: 0x5d5a58, back: 3 },
    { n: 'Raat ka Shehar', sky: 0x141a44, fog: 0x1e2557, ground: 0x2a2e40, road: 0x2c2c36, back: 4 }];
  const POWS = { chumbak: { n: 'Chumbak', d: 10, col: '#ff4d6d' }, joote: { n: 'Udan Joote', d: 10, col: '#7dff8a' }, dhaal: { n: 'Dhaal', d: 0, col: '#7fd8ff' }, x2: { n: 'Coins x2', d: 15, col: '#ffd75a' } };
  let quick = false, R = null, mode = 'select', girl = store.get('bhaag_girl', 1) ? 1 : 0, t = 0;
  let dist = 0, speed = 11, lane = 1, laneX = 0, prevLane = 1, y = 0, vy = 0, slideT = 0, coins = 0, dead = false, deadT = 0, stumbleT = 0, chachaK = 1, chachaT = 2.5;
  let obs = [], cns = [], pws = [], nextRow = 30, pw = { chumbak: 0, joote: 0, dhaal: 0, x2: 0 }, worldIdx = 0, bannerT = 0, infoT = 0, swipe = null, tutT = 0, hitFlash = 0;

  /* ---------- canvas textures ---------- */
  function tex(w, h, fn) { const c = mkCanvas(w, h); fn(c.getContext('2d'), w, h); const tx = new THREE.CanvasTexture(c); tx.anisotropy = 2; return tx; }
  function truckArt(c, w, h) {
    c.fillStyle = '#ffd60a'; c.fillRect(0, 0, w, h); const cols = ['#ff2d55', '#22b46a', '#2d8cff', '#7a2cff', '#ff7a00'];
    for (let i = 0; i < w / 32 + 1; i++) { c.fillStyle = cols[i % 5]; c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 + 32, 0); c.lineTo(i * 32 + 16, 26); c.fill(); c.beginPath(); c.moveTo(i * 32, h); c.lineTo(i * 32 + 32, h); c.lineTo(i * 32 + 16, h - 26); c.fill(); }
    for (let k = 0; k < 3; k++) { const cx = w * (.2 + k * .3), cy = h / 2; for (let j = 0; j < 8; j++) { c.fillStyle = j % 2 ? '#ff2d55' : '#2d8cff'; c.beginPath(); c.ellipse(cx + Math.cos(j * TAU / 8) * 22, cy + Math.sin(j * TAU / 8) * 22, 14, 7, j * TAU / 8, 0, TAU); c.fill(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, cy, 10, 0, TAU); c.fill(); }
  }
  function backdrop(i) {
    return tex(1024, 256, (c, w, h) => { c.clearRect(0, 0, w, h);
      if (i === 0 || i === 4) { let x = 0, s = i * 99 + 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; while (x < w) { const bw = 30 + r() * 60, bh = 60 + r() * 150; c.fillStyle = i ? '#0b1030' : '#8fa6c8'; c.fillRect(x, h - bh, bw, bh);
          if (i === 0 && r() < .3) { c.beginPath(); c.arc(x + bw / 2, h - bh, bw / 2, Math.PI, 0); c.fill(); }
          if (i) for (let yy = h - bh + 8; yy < h - 6; yy += 12) for (let xx = x + 5; xx < x + bw - 6; xx += 10) if (r() < .4) { c.fillStyle = r() < .6 ? '#ffd36e' : '#7fd8ff'; c.fillRect(xx, yy, 5, 6); c.fillStyle = '#0b1030'; } x += bw + 4; } }
      else if (i === 1) { c.fillStyle = '#2a8fd6'; c.fillRect(0, h - 70, w, 70); c.fillStyle = 'rgba(255,255,255,.7)'; for (let x = 0; x < w; x += 40) c.fillRect(x, h - 70 + (x % 80 ? 10 : 30), 24, 3); c.fillStyle = '#fff3c0'; c.beginPath(); c.arc(w * .7, h - 110, 40, 0, TAU); c.fill(); }
      else if (i === 2) { c.fillStyle = '#5aa04a'; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 32) c.lineTo(x, h - 50 - Math.sin(x * .01) * 30 - Math.sin(x * .03) * 10); c.lineTo(w, h); c.fill(); }
      else { c.fillStyle = '#7b88a8'; c.beginPath(); c.moveTo(0, h); [[.1, .3], [.22, .65], [.35, .2], [.5, .7], [.62, .25], [.78, .6], [.9, .3], [1, .5]].forEach(p => c.lineTo(p[0] * w, h - p[1] * h)); c.lineTo(w, h); c.fill();
        c.fillStyle = '#fff'; [[.22, .65], [.5, .7], [.78, .6]].forEach(p => { c.beginPath(); c.moveTo(p[0] * w, h - p[1] * h); c.lineTo(p[0] * w - 40, h - p[1] * h + 40); c.lineTo(p[0] * w + 40, h - p[1] * h + 40); c.fill(); }); }
    });
  }

  /* ---------- 3D setup ---------- */
  function init3d() {
    if (R) return R; const T = THREE;
    const canvas = document.createElement('canvas'); canvas.id = 'glb'; canvas.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:0'; document.body.insertBefore(canvas, document.body.firstChild);
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(DPR, 1.35)); renderer.setSize(W, H, false);
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(62, W / H, .1, 260); scene.add(camera);
    scene.fog = new T.Fog(0xcfe9ff, 40, 150); scene.background = new T.Color(0x9fd8ff);
    const hemi = new T.HemisphereLight(0xffffff, 0x887766, .75), sun = new T.DirectionalLight(0xffffff, .75); sun.position.set(-4, 10, 6); scene.add(hemi, sun);
    const M = (c, o) => new T.MeshLambertMaterial(Object.assign({ color: c }, o || {})), B = (w, h, d) => new T.BoxGeometry(w, h, d);
    const G = { box: B(1, 1, 1), cyl: new T.CylinderGeometry(.5, .5, 1, 12), cone: new T.ConeGeometry(.5, 1, 10), sph: new T.SphereGeometry(.5, 14, 10), rock: new T.DodecahedronGeometry(.6, 0), plane: new T.PlaneGeometry(1, 1) };
    // bake a static group into one mesh per material (far fewer draw calls on phones)
    function merge(grp) {
      grp.updateMatrixWorld(true); const inv = new T.Matrix4().copy(grp.matrixWorld).invert(), by = new Map();
      grp.traverse(o => { if (!o.isMesh) return; const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(g); });
      while (grp.children.length) grp.remove(grp.children[0]);
      by.forEach((gs, mat) => { const out = new T.BufferGeometry(); ['position', 'normal', 'uv'].forEach(a => { let n = 0; gs.forEach(g => n += g.attributes[a] ? g.attributes[a].array.length : g.attributes.position.count * (a === 'uv' ? 2 : 3)); const arr = new Float32Array(n); let off = 0;
          gs.forEach(g => { const at = g.attributes[a]; if (at) arr.set(at.array, off); off += at ? at.array.length : g.attributes.position.count * (a === 'uv' ? 2 : 3); g.dispose(); }); out.setAttribute(a, new T.BufferAttribute(arr, a === 'uv' ? 2 : 3)); });
        out.computeBoundingSphere(); grp.add(new T.Mesh(out, mat)); });
      return grp;
    }
    const mesh = (g, m, x, y2, z, sx, sy, sz) => { const o = new T.Mesh(g, m); o.position.set(x, y2, z); o.scale.set(sx, sy, sz); return o; };
    // backdrops, parented to the camera; two cross-fade between places
    const backT = [0, 1, 2, 3, 4].map(backdrop), backs = [0, 1].map(() => { const m = new T.Mesh(G.plane, new T.MeshBasicMaterial({ map: backT[0], transparent: true, fog: false, depthWrite: false })); m.scale.set(420, 105, 1); m.position.set(0, 18, -200); camera.add(m); return m; });
    // materials per place
    const mats = WORLDS.map(w => ({ road: M(w.road), ground: M(w.ground) }));
    const lineM = M(0xf4f4f4), curbM = M(0xd8d0c0);
    const awnT = tex(64, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff' : '#e0284f'; c.fillRect(i * 8, 0, 8, h); } });
    const winT = tex(64, 128, (c, w, h) => { c.fillStyle = '#1a2050'; c.fillRect(0, 0, w, h); for (let yy = 6; yy < h; yy += 16) for (let xx = 6; xx < w; xx += 14) { c.fillStyle = Math.random() < .55 ? (Math.random() < .5 ? '#ffd36e' : '#9fe3ff') : '#262c60'; c.fillRect(xx, yy, 8, 9); } });
    winT.wrapS = winT.wrapT = T.RepeatWrapping;
    const PM = { shop: [0xff9a6a, 0x7fd0c0, 0xffd06a, 0xb08cff, 0xff7aa8].map(c => M(c)), awn: M(0xffffff, { map: awnT }), trunk: M(0x8a5a32), leaf: M(0x2fa04a), palm: M(0x3fae55), sand: M(0xf2d79b), sea: M(0x2a8fd6), umb: [M(0xff5f7a), M(0xffd75a), M(0x5fa8ff)], wheat: M(0xe8c25a), hut: M(0xc98a52), roof: M(0x9c3b2a), pine: M(0x2f6b3c), rock: M(0x8f8a80), snow: M(0xffffff), bld: M(0xffffff, { map: winT }), bldN: new T.MeshBasicMaterial({ map: winT }), lamp: new T.MeshBasicMaterial({ color: 0xffe9a0 }), pole: M(0x444450), bulb: [0xffe14d, 0xff5fa2, 0x7fd8ff, 0x7dff8a].map(c => new T.MeshBasicMaterial({ color: c })) };
    // segments: road, ground and a prop set for each place (only one shown)
    const segs = [];
    for (let s = 0; s < NSEG; s++) {
      const g = new T.Group(); scene.add(g); const road = mesh(G.box, mats[0].road, 0, -.05, -SEG / 2, LANE * 3 + .6, .1, SEG); g.add(road);
      const gl = mesh(G.box, mats[0].ground, -LANE * 1.5 - 20.3, -.12, -SEG / 2, 40, .1, SEG), gr = mesh(G.box, mats[0].ground, LANE * 1.5 + 20.3, -.12, -SEG / 2, 40, .1, SEG); g.add(gl, gr);
      const deco = new T.Group(); [-1, 1].forEach(k => deco.add(mesh(G.box, curbM, k * (LANE * 1.5 + .3), .06, -SEG / 2, .4, .22, SEG)));
      for (let d = 0; d < 4; d++) [-.5, .5].forEach(k => deco.add(mesh(G.box, lineM, k * LANE, .01, -3 - d * 6, .12, .02, 2.6))); g.add(merge(deco));
      const sets = [0, 1, 2, 3, 4].map(w => { const p = new T.Group(); p.visible = false; g.add(p); props(w, p, s); return merge(p); });
      segs.push({ g, road, gl, gr, sets, z0: 0, w: -1 });
    }
    function props(w, p, s) {
      const r = (() => { let a = (s * 131 + w * 977) % 2147483647 || 1; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
      for (const side of [-1, 1]) {
        const X = side * (LANE * 1.5 + 2.2);
        if (w === 0) { for (let i = 0; i < 3; i++) { const z = -4 - i * 8, h = 3.5 + r() * 2.5, x = X + side * 2.4; p.add(mesh(G.box, PM.shop[(i + s + (side > 0 ? 2 : 0)) % 5], x, h / 2, z, 4.2, h, 7.4));
            const a = mesh(G.box, PM.awn, X + side * .1, 2.6, z, 1.6, .08, 6.6); a.rotation.z = side * .35; p.add(a); }
          if (side < 0) for (let i = 0; i < 6; i++) p.add(mesh(G.sph, PM.bulb[i % 4], 0 + (i - 2.5) * 1.5, 5 - Math.abs(i - 2.5) * .25, -12, .22, .22, .22)); }
        else if (w === 1) { if (side < 0) { p.add(mesh(G.box, PM.sea, X - 22, -.08, -SEG / 2, 40, .1, SEG)); }
          for (let i = 0; i < 2; i++) { const z = -6 - i * 12 - r() * 3, x = X + side * (1.5 + r() * 3); const tr = mesh(G.cyl, PM.trunk, x, 2.4, z, .28, 4.8, .28); tr.rotation.z = side * .12; p.add(tr);
            for (let k = 0; k < 6; k++) { const lf = mesh(G.cone, PM.palm, x + side * .3 + Math.cos(k) * 1.1, 4.7, z + Math.sin(k) * 1.1, .5, 2.6, .5); lf.rotation.set(Math.sin(k) * 1.3, 0, -Math.cos(k) * 1.3); p.add(lf); } }
          if (side > 0) { const ux = X + 3, uz = -12; p.add(mesh(G.cyl, PM.pole, ux, 1.2, uz, .08, 2.4, .08)); p.add(mesh(G.cone, PM.umb[s % 3], ux, 2.5, uz, 3, .8, 3)); } }
        else if (w === 2) { for (let i = 0; i < 4; i++) p.add(mesh(G.box, PM.wheat, X + side * 4.5, .45, -3 - i * 6, 6, .9, 4.6));
          const z = -8 - r() * 8, x = X + side * (8 + r() * 3); p.add(mesh(G.cyl, PM.trunk, x, 1.4, z, .35, 2.8, .35)); p.add(mesh(G.sph, PM.leaf, x, 3.6, z, 3.4, 3, 3.4));
          if (s % 3 === 0 && side > 0) { p.add(mesh(G.box, PM.hut, X + 3.5, 1.2, -18, 3, 2.4, 3)); const rf = mesh(G.cone, PM.roof, X + 3.5, 3.1, -18, 4.6, 1.6, 4.6); rf.rotation.y = Math.PI / 4; p.add(rf); } }
        else if (w === 3) { for (let i = 0; i < 3; i++) { const z = -4 - i * 8 - r() * 2, x = X + side * (1.4 + r() * 4); p.add(mesh(G.cyl, PM.trunk, x, .8, z, .25, 1.6, .25)); for (let k = 0; k < 3; k++) p.add(mesh(G.cone, PM.pine, x, 2 + k * 1.1, z, 2.4 - k * .6, 2, 2.4 - k * .6)); }
          for (let i = 0; i < 2; i++) { const rk = mesh(G.rock, PM.rock, X + side * (2 + r() * 6), .3, -r() * SEG, 1 + r(), .8 + r(), 1 + r()); rk.rotation.y = r() * 3; p.add(rk); } }
        else { for (let i = 0; i < 2; i++) { const h = 10 + r() * 16, z = -6 - i * 12, x = X + side * 4.5; const b = mesh(G.box, PM.bldN, x, h / 2, z, 6, h, 10); p.add(b); }
          p.add(mesh(G.cyl, PM.pole, X - side * .4, 2.5, -12, .1, 5, .1)); p.add(mesh(G.sph, PM.lamp, X - side * .9, 5, -12, .5, .35, .5)); }
      }
    }
    // obstacles (pools per kind)
    const truckT = tex(256, 128, truckArt), bannerT = tex(256, 64, (c, w, h) => { truckArt(c, w, h); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(0, h / 2 - 14, w, 28); c.fillStyle = '#fff'; c.font = '900 22px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('JHUK KE!', w / 2, h / 2 + 1); });
    const truckM = M(0xffffff, { map: truckT }), cabM = M(0x2d8cff), tyreM = M(0x222222), woodM = M(0xa0662f), fruitM = [M(0xffa31a), M(0xe0284f), M(0x7dd34a), M(0xffe14d)], postM = M(0x555560), banM = M(0xffffff, { map: bannerT });
    function mkObs(kind) { const g = new T.Group();
      if (kind === 'low') { g.add(mesh(G.box, woodM, 0, .7, 0, 1.7, .32, 1.3)); [-.7, .7].forEach(x => { const wh = mesh(G.cyl, tyreM, x, .32, 0, .62, .14, .62); wh.rotation.z = Math.PI / 2; g.add(wh); });
        for (let i = 0; i < 9; i++) g.add(mesh(G.sph, fruitM[i % 4], (i % 3 - 1) * .45, .98 + Math.floor(i / 3) * .05, (Math.floor(i / 3) - 1) * .35, .38, .38, .38)); const h = mesh(G.box, woodM, 0, .75, .9, .12, .12, .9); h.rotation.x = .4; g.add(h); }
      else if (kind === 'high') { [-1, 1].forEach(k => g.add(mesh(G.box, postM, k * 1.05, 1.15, 0, .14, 2.3, .14))); g.add(mesh(G.box, banM, 0, 1.75, 0, 2.2, .75, .1)); }
      else { g.add(mesh(G.box, truckM, 0, 1.75, -3.4, 2.1, 2.5, 6.8)); g.add(mesh(G.box, cabM, 0, 1.3, -7.6, 2.1, 1.9, 1.6)); [[-1, -1], [1, -1], [-1, -4], [1, -4], [-1, -7.4], [1, -7.4]].forEach(([x, z]) => { const wh = mesh(G.cyl, tyreM, x * .98, .45, z, .9, .22, .9); wh.rotation.z = Math.PI / 2; g.add(wh); }); }
      merge(g); g.visible = false; scene.add(g); return g; }
    const pool = { low: [], high: [], block: [] }; for (let i = 0; i < 10; i++) { pool.low.push(mkObs('low')); pool.high.push(mkObs('high')); pool.block.push(mkObs('block')); }
    // coins: one instanced mesh
    const coinT = tex(64, 64, (c, w) => { const g = c.createRadialGradient(w * .4, w * .35, 2, w / 2, w / 2, w / 2); g.addColorStop(0, '#fff3a0'); g.addColorStop(1, '#e09a00'); c.fillStyle = g; c.fillRect(0, 0, w, w); c.fillStyle = '#a86a00'; c.font = '900 40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M', w / 2, w / 2 + 2); });
    const coinG = new T.CylinderGeometry(.36, .36, .08, 18); coinG.rotateX(Math.PI / 2);
    const coinMesh = new T.InstancedMesh(coinG, new T.MeshLambertMaterial({ color: 0xffffff, map: coinT, emissive: 0x553300 }), 260); coinMesh.instanceMatrix.setUsage(T.DynamicDrawUsage); coinMesh.count = 0; scene.add(coinMesh);
    // power-ups: glowing badge sprites
    const powT = {}; Object.keys(POWS).forEach(k => { powT[k] = tex(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 8, w / 2, w / 2, w / 2); g.addColorStop(0, POWS[k].col); g.addColorStop(.7, POWS[k].col + '99'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); c.fillStyle = '#fff'; c.font = '900 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k === 'chumbak' ? 'U' : k === 'joote' ? '↑↑' : k === 'dhaal' ? '◎' : 'x2', w / 2, w / 2 + 2); }); });
    const powS = Object.keys(POWS).map(k => { const s = new T.Sprite(new T.SpriteMaterial({ map: powT[k], fog: false })); s.scale.set(1.3, 1.3, 1); s.visible = false; s.userData.k = k; scene.add(s); return s; });
    // runners and Chacha
    const kids = [makeKid(0), makeKid(1)]; kids.forEach(k => scene.add(k.g)); const chacha = makeChacha(); scene.add(chacha.g);
    const shield = new T.Mesh(new T.SphereGeometry(1.15, 20, 14), new T.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: .25, depthWrite: false })); scene.add(shield);
    const blob = new T.Mesh(new T.CircleGeometry(.6, 18), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .28, depthWrite: false })); blob.rotation.x = -Math.PI / 2; scene.add(blob);
    function limb(m, len, w2, px2, py2) { const pv = new T.Group(); pv.position.set(px2, py2, 0); const l = mesh(G.box, m, 0, -len / 2, 0, w2, len, w2); pv.add(l); return pv; }
    function makeKid(gl) { const g = new T.Group(), body = new T.Group(); g.add(body);
      const skin = M(0xd9a27a), kam = M(gl ? 0xff6fa8 : 0x2d8cff), shal = M(gl ? 0xfff0f6 : 0xf2f2f2), shoe = M(0x333344), hij = M(gl ? 0x7a2cff : 0x2a2a2a), bag = M(gl ? 0xffd75a : 0xff7a1a);
      const legL = limb(shal, .82, .22, -.15, .86), legR = limb(shal, .82, .22, .15, .86); [legL, legR].forEach(l => { l.add(mesh(G.box, shoe, 0, -.84, -.06, .24, .12, .34)); body.add(l); });
      body.add(mesh(gl ? G.cyl : G.box, kam, 0, 1.2, 0, gl ? .62 : .6, gl ? .9 : .74, gl ? .42 : .36));
      const armL = limb(kam, .62, .16, -.4, 1.56), armR = limb(kam, .62, .16, .4, 1.56); [armL, armR].forEach(a => { a.add(mesh(G.sph, skin, 0, -.66, 0, .16, .16, .16)); body.add(a); });
      body.add(mesh(G.box, bag, 0, 1.28, .26, .44, .5, .18)); // school bag (seen from behind)
      const head = new T.Group(); head.position.set(0, 1.92, 0); body.add(head); head.add(mesh(G.sph, skin, 0, 0, 0, .46, .5, .46));
      if (gl) { // hijab: covers the whole head and neck, only the face shows
        head.add(mesh(G.sph, hij, 0, .03, .03, .54, .58, .54)); head.add(mesh(G.cyl, hij, 0, -.3, .02, .52, .34, .46));
        const face = mesh(G.sph, skin, 0, -.02, -.17, .34, .38, .22); head.add(face); }
      else { head.add(mesh(G.sph, M(0x2a1a10), 0, .1, .04, .48, .36, .48)); head.add(mesh(G.cyl, M(0xffffff), 0, .2, .02, .42, .16, .42)); }
      [-1, 1].forEach(k => head.add(mesh(G.sph, M(0x111111), k * .09, .03, -.25, .06, .07, .04)));
      return { g, body, legL, legR, armL, armR, head };
    }
    function makeChacha() { const g = new T.Group(), body = new T.Group(); g.add(body); const skin = M(0xc98e66), kurta = M(0xf4f1e8), vest = M(0x6b4a2a), beard = M(0xdedede), stick = M(0xa0662f), brush = M(0xd9b45a);
      const legL = limb(M(0xe8e4d8), .9, .24, -.17, .92), legR = limb(M(0xe8e4d8), .9, .24, .17, .92); body.add(legL, legR);
      body.add(mesh(G.cyl, kurta, 0, 1.3, 0, .74, 1.1, .5)); body.add(mesh(G.box, vest, 0, 1.55, 0, .7, .6, .46));
      const armL = limb(kurta, .7, .18, -.46, 1.78), armR = limb(kurta, .7, .18, .46, 1.78); body.add(armL, armR);
      const broom = new T.Group(); broom.position.set(0, -.68, 0); armR.add(broom); const st = mesh(G.cyl, stick, 0, .4, 0, .06, 1.7, .06); broom.add(st); const br = mesh(G.cone, brush, 0, 1.4, 0, .45, .7, .45); broom.add(br); broom.rotation.x = -1.2;
      const head = new T.Group(); head.position.set(0, 2.15, 0); body.add(head); head.add(mesh(G.sph, skin, 0, 0, 0, .5, .54, .5)); head.add(mesh(G.cyl, M(0xffffff), 0, .24, 0, .46, .18, .46)); head.add(mesh(G.sph, beard, 0, -.18, -.12, .42, .36, .3));
      [-1, 1].forEach(k => head.add(mesh(G.sph, M(0x111111), k * .1, .05, -.24, .06, .06, .04)));
      return { g, body, legL, legR, armL, armR, head, broom };
    }
    R = { T, renderer, scene, camera, hemi, sun, segs, mats, backT, backs, pool, coinMesh, powS, kids, chacha, shield, blob, canvas, mat4: new T.Matrix4(), q: new T.Quaternion(), e: new T.Euler(), v: new T.Vector3(), one: new T.Vector3(1, 1, 1), c1: new T.Color(), c2: new T.Color() };
    return R;
  }

  /* ---------- world generation ---------- */
  const laneXof = l => (l - 1) * LANE;
  function worldAt(d) { return Math.floor(Math.max(0, d) / WORLD_LEN) % WORLDS.length; }
  function placeSeg(s, z0) { s.z0 = z0; s.g.position.z = z0; const w = worldAt(-z0); if (s.w !== w) { s.w = w; s.sets.forEach((p, i) => p.visible = i === w); s.road.material = R.mats[w].road; s.gl.material = s.gr.material = R.mats[w].ground; } }
  function freeObj(kind) { return R.pool[kind].find(o => !o.visible); }
  function addObs(kind, l, z) { const m = freeObj(kind); if (!m) return; m.visible = true; m.position.set(laneXof(l), 0, z); obs.push({ kind, l, z, f: kind === 'low' ? .65 : kind === 'high' ? .1 : 0, len: kind === 'block' ? 8.4 : kind === 'low' ? 1.3 : .2, m }); }
  function addCoins(l, z, n, arc) { for (let i = 0; i < n; i++) { const zz = z - i * 1.6, k = arc ? Math.sin(i / (n - 1) * Math.PI) : 0; cns.push({ x: laneXof(l), y: .8 + k * 2.2, z: zz, l, got: false, fly: 0 }); } }
  function genRow() {
    const z = -nextRow, lvl = Math.min(1, dist / 3000), r = Math.random();
    if (nextRow < 45) { nextRow += 15; return; }
    const kinds = []; const free = rint(0, 2);
    for (let l = 0; l < 3; l++) { if (l === free) { kinds.push(null); continue; } const p = Math.random(); kinds.push(p < .35 + lvl * .2 ? (Math.random() < .5 ? 'low' : 'high') : p < .55 + lvl * .25 ? 'block' : null); }
    if (kinds.every(k => k === 'block')) kinds[free] = null;
    kinds.forEach((k, l) => { if (k) addObs(k, l, z); });
    // coins: a line in the free lane, or an arc over a cart
    const lowL = kinds.indexOf('low'); if (lowL >= 0 && Math.random() < .5) addCoins(lowL, z + 4.8, 7, true); else addCoins(free, z + 6, rint(4, 8), false);
    if (Math.random() < .08 && dist > 150) { const k = pick(Object.keys(POWS)), s = R.powS.find(p => p.userData.k === k && !p.visible); if (s) { s.visible = true; s.position.set(laneXof(free), 1.3, z - 6); pws.push({ s, k, l: free, z: z - 6 }); } }
    nextRow += Math.max(12, 22 - lvl * 9) + rnd(0, 6);
  }

  /* ---------- run ---------- */
  function startRun() {
    mode = 'run'; dist = 0; speed = 11; lane = prevLane = 1; laneX = 0; y = vy = 0; slideT = 0; coins = 0; dead = false; deadT = 0; stumbleT = 0; chachaK = 1; chachaT = 2.6; nextRow = 30; hitFlash = 0;
    obs.forEach(o => o.m.visible = false); obs = []; cns = []; pws.forEach(p => p.s.visible = false); pws = []; pw = { chumbak: 0, joote: 0, dhaal: 0, x2: 0 }; worldIdx = 0; bannerT = 2.5; tutT = 0;
    R.segs.forEach((s, i) => { s.w = -1; placeSeg(s, -i * SEG + SEG); }); R.kids.forEach((k, i) => k.g.visible = i === girl); R.chacha.g.visible = true;
    MG.setScore(0); MG.pop('Chacha: "Ruko zara, bachcho!"', '#fff', 18); AU.tone(392, .15, 'triangle', .25, 0); AU.tone(523, .2, 'triangle', .25, 0, .12);
  }
  function crash(kind) {
    if (window.__bhaagGod) return false;
    if (pw.dhaal > 0) { pw.dhaal = 0; hitFlash = 1; MG.pop('Dhaal toot gayi!', '#7fd8ff', 22); AU.noise(.3, .4, 3000, 1, 'bandpass'); MG.shake(6); return false; }
    dead = true; deadT = 0; chachaT = 9; SFX.bad(); AU.noise(.3, .5, 400, .8, 'lowpass'); MG.shake(12); MG.vibrate(60);
    const d = Math.floor(dist); setTimeout(() => { if (mode !== 'run') return; MG.pop('Chacha ne pakar liya!', '#ffd75a', 26); SFX.boing(180); }, 500);
    MG.over({ title: 'Chacha ne pakar liya!', sub: 'Woh hans rahe hain: "Phir bhaago!"', score: score(), lines: [['Doori', d + ' m'], ['Coins', coins], ['Jagah', WORLDS[worldAt(dist)].n]], again: 'Phir Bhaago', againAct: 'bh_again', delay: 1500 });
    store.set('bhaag_coins', store.get('bhaag_coins', 0) + coins); return true;
  }
  function stumble() { if (window.__bhaagGod) return; if (stumbleT > 0) { crash('stumble'); return; } stumbleT = 6; chachaT = 6; hitFlash = 1; MG.shake(5); MG.vibrate(25); AU.tone(220, .15, 'square', .14, 150); MG.pop('Oops! Chacha qareeb!', '#ffb36b', 20); }
  const score = () => Math.floor(dist) + coins * 10;
  function act(a) {
    if (mode !== 'run' || dead) return;
    if (a === 'L' || a === 'R') { const nl = clamp(lane + (a === 'L' ? -1 : 1), 0, 2); if (nl === lane) { stumble(); return; } prevLane = lane; lane = nl; AU.noise(.08, .18, 1500, 1, 'bandpass', 0, 3000); }
    else if (a === 'U') { if (y <= .01) { vy = pw.joote > 0 ? 15 : 11; slideT = 0; AU.tone(380, .15, 'triangle', .22, 760); } }
    else if (a === 'D') { if (y > .01) vy = -18; slideT = .75; AU.noise(.25, .2, 900, .8, 'lowpass'); }
  }

  function update(dt) {
    t += dt; if (!R) return; if (mode !== 'run') return;
    if (dead) { deadT += dt; return; }
    speed = Math.min(27, 11 + dist / 120); const dz = speed * dt; dist += dz; tutT += dt;
    laneX += (laneXof(lane) - laneX) * Math.min(1, dt * 14);
    vy -= (pw.joote > 0 ? 26 : 34) * dt; y = Math.max(0, y + vy * dt); if (y === 0) vy = Math.max(0, vy); slideT = Math.max(0, slideT - dt);
    Object.keys(pw).forEach(k => { if (k !== 'dhaal') pw[k] = Math.max(0, pw[k] - dt); }); stumbleT = Math.max(0, stumbleT - dt); chachaT = Math.max(0, chachaT - dt); hitFlash = Math.max(0, hitFlash - dt * 3);
    chachaK += ((chachaT > 0 ? 1 : 0) - chachaK) * Math.min(1, dt * 2);
    const zR = -dist;
    while (nextRow < dist + 140) genRow();
    // recycle segments
    for (const s of R.segs) if (s.z0 - SEG > zR + 12) { const minZ = Math.min(...R.segs.map(q => q.z0)); placeSeg(s, minZ - SEG); }
    // obstacles
    const runH = slideT > 0 ? .9 : 1.9;
    for (const o of obs) {
      if (o.z - o.len > zR + 2 || o.z < zR - 150) { if (o.z - o.len > zR + 2) { o.m.visible = false; o.dead = true; } continue; }
      const inZ = zR - .3 < o.z + o.f && zR + .3 > o.z + o.f - o.len; if (!inZ || o.hit) continue;
      const inLane = Math.abs(laneX - laneXof(o.l)) < 1.1; if (!inLane) continue;
      const atCenter = Math.abs(laneX - laneXof(o.l)) < .55;
      let hit = false; if (o.kind === 'low') hit = y < 1.05; else if (o.kind === 'high') hit = runH > 1.1 && y < 2.2; else hit = true;
      if (!hit) continue;
      if (!atCenter) { if (lane === o.l) { lane = prevLane; stumble(); } continue; } // ran into its side while changing lane: bounce back
      o.hit = true; if (crash(o.kind)) return;
    }
    obs = obs.filter(o => !o.dead);
    // coins
    const mag = pw.chumbak > 0;
    for (const cn of cns) { if (cn.got) continue; const dzc = cn.z - zR;
      if (mag && dzc < 2 && dzc > -16) cn.fly = 1;
      if (cn.fly) { const k = Math.min(1, dt * 10); cn.x += (laneX - cn.x) * k; cn.y += (y + 1 - cn.y) * k; cn.z += (zR - .4 - cn.z) * k; }
      if (Math.abs(cn.z - zR) < .8 && Math.abs(cn.x - laneX) < .8 && Math.abs(cn.y - (y + .9)) < 1.2) { cn.got = true; const n = pw.x2 > 0 ? 2 : 1; coins += n; AU.tone(1319 + (coins % 5) * 60, .06, 'square', .08); AU.tone(1976, .1, 'sine', .07, 0, .04); } }
    cns = cns.filter(cn => !cn.got && cn.z < zR + 3);
    // power-ups
    for (const p of pws) { if (p.got) continue; if (Math.abs(p.z - zR) < 1 && Math.abs(laneXof(p.l) - laneX) < 1 && y < 2.2) { p.got = true; p.s.visible = false; pw[p.k] = p.k === 'dhaal' ? 1 : POWS[p.k].d; MG.pop(POWS[p.k].n + '!', POWS[p.k].col, 26); SFX.coin(); AU.tone(660, .3, 'triangle', .2, 1320); } else if (p.z > zR + 3) { p.got = true; p.s.visible = false; } }
    pws = pws.filter(p => !p.got);
    const wi = worldAt(dist); if (wi !== worldIdx) { worldIdx = wi; bannerT = 2.6; SFX.cheer(); }
    bannerT = Math.max(0, bannerT - dt); infoT -= dt;
    if (infoT <= 0) { infoT = .25; MG.setScore(score()); MG.setInfo(Math.floor(dist) + ' m · ' + WORLDS[wi].n); }
    // footsteps
    if (y === 0 && slideT === 0 && Math.floor(t * speed * .28) !== Math.floor((t - dt) * speed * .28)) AU.knock(rnd(180, 230), .08);
  }

  /* ---------- render ---------- */
  function pose(k, run, tt, slide, air) {
    const s = Math.sin(tt), a = air ? .9 : 1.1 * run;
    k.legL.rotation.x = air ? -.7 : s * a; k.legR.rotation.x = air ? .4 : -s * a; k.armL.rotation.x = -s * a * .9; k.armR.rotation.x = s * a * .9;
    k.body.position.y = air ? 0 : Math.abs(Math.cos(tt)) * .08 * run; k.body.rotation.x = slide ? -1.1 : -.12 * run; k.body.position.z = slide ? .4 : 0; k.body.scale.y = 1;
  }
  function render3d() {
    const T = R.T, cam = R.camera, zR = -dist, wi = worldAt(dist), next = (wi + 1) % WORLDS.length, f = (dist % WORLD_LEN) / WORLD_LEN, k = mode === 'run' ? clamp((f - .9) / .1, 0, 1) : 0;
    R.c1.setHex(WORLDS[wi].sky); R.c2.setHex(WORLDS[next].sky); R.scene.background.copy(R.c1).lerp(R.c2, k);
    R.c1.setHex(WORLDS[wi].fog); R.c2.setHex(WORLDS[next].fog); R.scene.fog.color.copy(R.c1).lerp(R.c2, k);
    const night = (wi === 4 ? 1 - k : 0) + (next === 4 ? k : 0); R.hemi.intensity = .75 - night * .4; R.sun.intensity = .75 - night * .5;
    R.backs[0].material.map = R.backT[wi]; R.backs[0].material.opacity = 1 - k; R.backs[1].material.map = R.backT[next]; R.backs[1].material.opacity = k; R.backs[1].position.z = -199;
    const kid = R.kids[girl];
    if (mode === 'select') {
      R.kids.forEach((kk, i) => { kk.g.visible = true; kk.g.position.set((i ? 1 : -1) * 1.25, 0, 0); kk.g.rotation.y = Math.PI + Math.sin(t * 1.2 + i) * .25; pose(kk, i === girl ? .5 : .12, t * (i === girl ? 6 : 2), false, false); kk.g.scale.setScalar(i === girl ? 1.08 : .95); });
      const ch = R.chacha; ch.g.visible = true; ch.g.position.set(0, 0, -4.2); ch.g.rotation.y = Math.PI; pose(ch, .25, t * 3, false, false); ch.armR.rotation.x = -1.6 + Math.sin(t * 4) * .4;
      cam.position.set(0, 2.5, 7.6); cam.lookAt(0, 1.4, 0); R.shield.visible = false; R.blob.visible = false; R.coinMesh.count = 0;
    } else {
      R.kids.forEach((kk, i) => kk.g.visible = i === girl); kid.g.scale.setScalar(1);
      kid.g.position.set(laneX, y, zR); kid.g.rotation.y = 0; kid.g.rotation.z = (laneXof(lane) - laneX) * -.12;
      if (dead) { kid.body.rotation.x = Math.min(1.4, deadT * 4); kid.g.position.y = 0; } else pose(kid, 1, t * speed * .55, slideT > 0, y > .05);
      if (hitFlash > 0 && !dead) kid.g.visible = Math.floor(t * 20) % 2 === 0;
      const ch = R.chacha, cz = dead ? zR + 1.6 : zR + lerp(13, 3.4, chachaK); ch.g.visible = chachaK > .03 || dead; ch.g.position.set(dead ? laneX + 1.1 : laneX * .6 + 1.3, 0, cz); ch.g.rotation.y = 0;
      pose(ch, dead ? .2 : 1, t * 9, false, false); ch.armR.rotation.x = -2.2 + Math.sin(t * 7) * .6;
      cam.position.set(laneX * .55, 3.5 + y * .35, zR + 6.4); cam.lookAt(laneX * .55, 1.3, zR - 9);
      R.shield.visible = pw.dhaal > 0 && !dead; R.shield.position.set(laneX, y + 1.05, zR); R.shield.material.opacity = .18 + .08 * Math.sin(t * 6);
      R.blob.visible = true; R.blob.position.set(laneX, .02, zR); R.blob.scale.setScalar(1 - Math.min(.5, y * .15));
      // coins
      let n = 0; const rot = t * 3.2; for (const cn of cns) { if (cn.z < zR - 120 || n >= 260) continue; R.e.set(0, rot + cn.z * .1, 0); R.q.setFromEuler(R.e); R.v.set(cn.x, cn.y + Math.sin(t * 3 + cn.z) * .06, cn.z); R.mat4.compose(R.v, R.q, R.one); R.coinMesh.setMatrixAt(n++, R.mat4); }
      R.coinMesh.count = n; R.coinMesh.instanceMatrix.needsUpdate = true;
      for (const p of pws) p.s.position.y = 1.3 + Math.sin(t * 3) * .15;
    }
    R.renderer.render(R.scene, cam);
  }
  function draw(c) {
    if (!R) return; render3d(); c.clearRect(-20, -20, W + 40, H + 40);
    if (mode === 'select') {
      const g = c.createLinearGradient(0, H * .6, 0, H); g.addColorStop(0, 'rgba(10,20,60,0)'); g.addColorStop(1, 'rgba(10,20,60,.85)'); c.fillStyle = g; c.fillRect(0, H * .6, W, H * .4);
      txt(c, 'Mushtari Bhaag', W / 2, MG.top + 26, 30, '#ffd75a', 'center', 900); txt(c, 'Kaun bhaagega?', W / 2, MG.top + 58, 16, '#fff', 'center', 800);
      const bw = (W - 42) / 2, by = H - MG.bottom - 190; UI.btn(c, 'bh_boy', 14, by, bw, 52, 'Bilal', { sel: !girl, ghost: !!girl, px: 18 }); UI.btn(c, 'bh_girl', 28 + bw, by, bw, 52, 'Zara', { sel: !!girl, ghost: !girl, px: 18 });
      UI.btn(c, 'bh_go', 14, by + 68, W - 28, 64, 'BHAAGO!', { col: '#7dff8a', col2: '#1fbf5a', px: 24 });
      txt(c, 'Coins jama: ' + store.get('bhaag_coins', 0), W / 2, by + 154, 14, '#ffe680', 'center', 800); return;
    }
    // coins counter and power timers
    c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, 12, MG.top + 6, 104, 32, 16); c.fill(); c.fillStyle = '#ffc928'; c.beginPath(); c.arc(30, MG.top + 22, 9, 0, TAU); c.fill(); txt(c, '' + coins, 46, MG.top + 23, 17, '#fff', 'left', 900);
    let py = MG.top + 48; Object.keys(pw).forEach(k => { if (pw[k] > 0) { const P = POWS[k]; c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, 12, py, 150, 26, 13); c.fill(); c.fillStyle = P.col; rr(c, 12, py, k === 'dhaal' ? 150 : 150 * pw[k] / P.d, 26, 13); c.fill(); txt(c, P.n, 87, py + 14, 13, '#1a1a2a', 'center', 900, false); py += 32; } });
    if (bannerT > 0 && !dead) { const k = Math.min(1, bannerT * 2, (2.6 - bannerT) * 4); c.globalAlpha = k; c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, W / 2 - 130, H * .28 - 34, 260, 70, 18); c.fill(); txt(c, WORLDS[worldAt(dist)].n, W / 2, H * .28 - 8, 26, '#ffd75a', 'center', 900); txt(c, Math.floor(dist / WORLD_LEN) * WORLD_LEN + ' m', W / 2, H * .28 + 20, 14, '#fff', 'center', 800); c.globalAlpha = 1; }
    if (tutT < 6 && !dead) { c.globalAlpha = .55 + .45 * Math.sin(t * 5); txt(c, '← → lane · ↑ kood · ↓ jhuk ke', W / 2, H - MG.bottom - 40, 16, '#fff', 'center', 900); c.globalAlpha = 1; }
    if (stumbleT > 0 && !dead) { c.fillStyle = `rgba(255,120,60,${.15 + .1 * Math.sin(t * 10)})`; c.fillRect(0, 0, W, 6); c.fillRect(0, H - 6, W, 6); }
  }

  MG.register({
    id: 'bhaag', name: 'Mushtari Bhaag', sub: '3D runner, Chacha peeche!', grad: ['#ff6f3d', '#2d8cff'], need3d: true,
    music: { bpm: 140, key: 'G', scale: MAJ, prog: [0, 4, 5, 3], arp: [0, 4, 7, 12, 7, 4, 7, 4], mel: [7, 9, 7, 4, null, 4, 7, 9, 12, null, 9, 7], wave: 'square', perc: true },
    howto: ['Bachcha khud bhaagta hai. Ungli left/right ghasito = lane badlo.', 'Oopar ghasito (ya tap) = KOOD jao (thela). Neeche ghasito = JHUK KE nikal jao (banner).', 'Truck ke saamne lane badlo! Coins uthao, Chumbak, Udan Joote, Dhaal aur x2 lo.', 'Do baar thokar khai to Chacha jhaaru le kar pakar lenge (pyaar se)! Har 800 m nayi jagah.'],
    start() { init3d(); R.canvas.style.display = 'block'; R.renderer.setSize(W, H, false); R.camera.aspect = W / H; R.camera.updateProjectionMatrix(); R.segs.forEach((s, i) => { s.w = -1; placeSeg(s, -i * SEG + SEG); }); mode = 'select'; t = 0; dist = 0; obs.forEach(o => o.m.visible = false); obs = []; cns = []; pws.forEach(p => p.s.visible = false); pws = []; MG.setScore(0); MG.setInfo('Runner chuno'); if (quick || (QS.get('test') && QS.get('bhaag'))) { quick = false; startRun(); } },
    onPanel(a) { if (a === 'bh_again') { hidePanel(); quick = true; startGame(window.__mg.GAMES.find(g => g.id === 'bhaag')); } },
    update, draw,
    resize() { if (R) { R.renderer.setSize(W, H, false); R.camera.aspect = W / H; R.camera.updateProjectionMatrix(); } },
    stop() { if (R) R.canvas.style.display = 'none'; },
    onButton(id) { if (id === 'bh_boy' || id === 'bh_girl') { girl = id === 'bh_girl' ? 1 : 0; store.set('bhaag_girl', girl); } else if (id === 'bh_go') startRun(); },
    down(x, y2, id) { swipe = { x, y: y2, id, used: false, t: performance.now() }; },
    move(x, y2, id) { if (!swipe || swipe.id !== id || swipe.used) return; const dx = x - swipe.x, dy = y2 - swipe.y; if (Math.hypot(dx, dy) < 26) return; swipe.used = true; act(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'L' : 'R') : (dy < 0 ? 'U' : 'D')); },
    up(x, y2, id) { if (swipe && swipe.id === id && !swipe.used && performance.now() - swipe.t < 300 && mode === 'run') act('U'); swipe = null; },
    key(k, d) { if (!d) return; const m = { ArrowLeft: 'L', a: 'L', ArrowRight: 'R', d: 'R', ArrowUp: 'U', w: 'U', ' ': 'U', ArrowDown: 'D', s: 'D' }; if (m[k]) act(m[k]); },
    preview(c, w, h, tt) {
      const hz = h * .35, g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, hz);
      c.fillStyle = 'rgba(40,40,50,.75)'; c.beginPath(); c.moveTo(w * .42, hz); c.lineTo(w * .58, hz); c.lineTo(w, h); c.lineTo(0, h); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const z = ((i + tt * 2) % 6) / 6, z2 = z + .06; [-1, 1].forEach(k => { c.beginPath(); c.moveTo(w / 2 + k * w * .03 + k * z * z * w * .14, hz + (h - hz) * z * z); c.lineTo(w / 2 + k * w * .03 + k * z2 * z2 * w * .14, hz + (h - hz) * z2 * z2); c.stroke(); }); }
      for (let i = 0; i < 4; i++) { const z = ((i * 1.5 + tt * 2) % 6) / 6; c.fillStyle = '#ffc928'; c.beginPath(); c.arc(w / 2 + (i % 3 - 1) * z * z * w * .3, hz + (h - hz) * z * z - 8, 2 + z * 6, 0, TAU); c.fill(); }
      const bx = w / 2, by = h * .86 - Math.abs(Math.sin(tt * 5)) * 6; c.fillStyle = '#ff6fa8'; rr(c, bx - 9, by - 26, 18, 22, 5); c.fill(); c.fillStyle = '#7a2cff'; c.beginPath(); c.arc(bx, by - 32, 9, 0, TAU); c.fill(); c.fillStyle = '#fff'; rr(c, bx - 8, by - 6, 6, 10, 2); c.fill(); rr(c, bx + 2, by - 6, 6, 10, 2); c.fill();
    }
  });
  window.__bhaag = { s: () => ({ mode, dist: Math.round(dist), speed: +speed.toFixed(1), lane, y: +y.toFixed(2), slide: slideT > 0, coins, dead, obs: obs.length, cns: cns.length, pw: Object.assign({}, pw), world: WORLDS[worldAt(dist)].n }),
    start: () => startRun(), act, setDist: d => { dist = d; nextRow = d + 30; obs.forEach(o => o.m.visible = false); obs = []; cns = []; R.segs.forEach((s, i) => { s.w = -1; placeSeg(s, -d - i * SEG + SEG); }); },
    obsAhead: () => obs.filter(o => o.z < -dist).map(o => ({ kind: o.kind, l: o.l, dz: +(-dist - o.z).toFixed(1) })).sort((a, b) => a.dz - b.dz).slice(0, 6), power: k => { pw[k] = k === 'dhaal' ? 1 : POWS[k].d; },
    god: v => { window.__bhaagGod = v; }, girl: v => { girl = v; } };
})();
