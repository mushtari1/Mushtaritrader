'use strict';
/* 13. Mushtari Bhaag: a 3-lane endless runner (three.js r128). Swipe left/right to change lane, up to jump, down to slide.
   Thela (jump), banner (slide) and trucks (change lane). Coins, power-ups (Chumbak, Udan Joote, Dhaal, x2) and a new
   place every 800 m: Purana Bazaar, Sahil, Khet, Pahaar, Raat ka Shehar. Runners: Bilal, or Zara in a hijab.
   A friendly Chacha with a broom runs behind you; stumble twice and he catches you. Low-poly models built in code. */
(() => {
  const LANE = 2.3, SEG = 24, NSEG = 8, WORLD_LEN = 800;
  const WORLDS = [
    { n: 'Purana Bazaar', top: 0x4a9ae0, hor: 0xffe0b0, sky: 0x9fd8ff, fog: 0xcfe9ff, ground: 0xc9b089, road: 0x55555e, back: 0 },
    { n: 'Sahil', top: 0x2f9af0, hor: 0xfff0c8, sky: 0x7fd0ff, fog: 0xc6ecff, ground: 0xf2d79b, road: 0x6a6a70, back: 1 },
    { n: 'Khet', top: 0x56aef0, hor: 0xffe8b8, sky: 0xa6e4ff, fog: 0xd8f4ff, ground: 0x7cc35a, road: 0x7a6a55, back: 2 },
    { n: 'Pahaar', top: 0x6a9ad0, hor: 0xf0e6e0, sky: 0xb7d4f0, fog: 0xdfe9f5, ground: 0x8c8a7a, road: 0x5d5a58, back: 3 },
    { n: 'Raat ka Shehar', top: 0x050820, hor: 0x3a2a70, sky: 0x141a44, fog: 0x1e2557, ground: 0x2a2e40, road: 0x2c2c36, back: 4 }];
  const POWS = { chumbak: { n: 'Chumbak', d: 10, col: '#ff4d6d' }, joote: { n: 'Udan Joote', d: 10, col: '#7dff8a' }, dhaal: { n: 'Dhaal', d: 0, col: '#7fd8ff' }, x2: { n: 'Coins x2', d: 15, col: '#ffd75a' } };
  let R_POSE = null, gfxHigh = store.get('bhaag_gfx', 1) ? 1 : 0, fpsAcc = 0, fpsN = 0, quick = false, R = null, mode = 'select', girl = store.get('bhaag_girl', 1) ? 1 : 0, t = 0;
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
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(gfxHigh ? Math.min(DPR, 1.35) : 1); renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(62, W / H, 2.6, 300); scene.add(camera);
    scene.fog = new T.Fog(0xcfe9ff, 40, 150); scene.background = new T.Color(0x9fd8ff);
    const hemi = new T.HemisphereLight(0xffffff, 0x887766, .75), sun = new T.DirectionalLight(0xffffff, .75); sun.position.set(-4, 10, 6); scene.add(hemi, sun, sun.target);
    sun.castShadow = !!gfxHigh; sun.shadow.mapSize.set(512, 512); sun.shadow.autoUpdate = true; Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 9, bottom: -7, near: 2, far: 30 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .02;
    const skyMat = new T.ShaderMaterial({ uniforms: { top: { value: new T.Color(0x4a9ae0) }, hor: { value: new T.Color(0xffe0b0) } }, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying float vY; void main(){ vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying float vY; void main(){ float k = pow(clamp(vY*1.6+0.05,0.0,1.0),0.7); vec3 c = mix(hor, top, k); c += vec3(1.0,0.85,0.6)*0.12*pow(1.0-abs(vY),8.0); gl_FragColor = vec4(c,1.0); }' });
    const sky = new T.Mesh(new T.SphereGeometry(280, 24, 12), skyMat); sky.renderOrder = -1; scene.add(sky);
    const glowT = tex(64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,240,200,.6)'); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
    const glow = (col, x, y2, z, s2) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: glowT, color: col, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); sp.position.set(x, y2, z); sp.scale.set(s2, s2, 1); return sp; };
    const parts = []; for (let i = 0; i < 48; i++) { const sp = glow(0xffd75a, 0, -50, 0, .3); sp.visible = false; scene.add(sp); parts.push({ sp, t: 9, life: 1 }); }
    function spark(x, y2, z, col, n, dust) { for (let i = 0; i < n; i++) { const q = parts.find(o => o.t >= o.life); if (!q) return; q.t = 0; q.life = dust ? .5 : .6 + Math.random() * .3; q.sp.visible = true; q.sp.material.color.setHex(col); q.sp.material.blending = dust ? T.NormalBlending : T.AdditiveBlending; q.sp.material.opacity = dust ? .5 : 1; q.sp.position.set(x, y2, z); q.v = [(Math.random() - .5) * (dust ? .8 : 2.2), (dust ? .4 : 1.2) + Math.random() * (dust ? .5 : 1.5), (Math.random() - .5) * (dust ? .4 : 1.2) + (dust ? 1.2 : 0)]; q.s0 = dust ? .32 : .16; } }
    function stepParts(dt) { for (const q of parts) { if (q.t >= q.life) continue; q.t += dt; if (q.t >= q.life) { q.sp.visible = false; continue; } q.sp.position.x += q.v[0] * dt; q.sp.position.y += q.v[1] * dt; q.sp.position.z += q.v[2] * dt; q.v[1] -= 3 * dt; const k = 1 - q.t / q.life; q.sp.scale.setScalar(q.s0 * (.6 + k)); q.sp.material.opacity = k * (q.sp.material.blending === T.NormalBlending ? .32 : .9); } }
    const M = (c, o) => new T.MeshLambertMaterial(Object.assign({ color: c }, o || {})), B = (w, h, d) => new T.BoxGeometry(w, h, d);
    const G = { box: B(1, 1, 1), cyl: new T.CylinderGeometry(.5, .5, 1, 12), cone: new T.ConeGeometry(.5, 1, 10), sph: new T.SphereGeometry(.5, 14, 10), rock: new T.DodecahedronGeometry(.6, 0), plane: new T.PlaneGeometry(1, 1) };
    // bake a static group into one mesh per material (far fewer draw calls on phones)
    function merge(grp, cast) {
      grp.updateMatrixWorld(true); const inv = new T.Matrix4().copy(grp.matrixWorld).invert(), by = new Map();
      grp.traverse(o => { if (!o.isMesh) return; const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(g); });
      grp.children.filter(o => o.isMesh || o.isGroup).forEach(o => grp.remove(o));
      by.forEach((gs, mat) => { const out = new T.BufferGeometry(); ['position', 'normal', 'uv'].forEach(a => { let n = 0; gs.forEach(g => n += g.attributes[a] ? g.attributes[a].array.length : g.attributes.position.count * (a === 'uv' ? 2 : 3)); const arr = new Float32Array(n); let off = 0;
          gs.forEach(g => { const at = g.attributes[a]; if (at) arr.set(at.array, off); off += at ? at.array.length : g.attributes.position.count * (a === 'uv' ? 2 : 3); g.dispose(); }); out.setAttribute(a, new T.BufferAttribute(arr, a === 'uv' ? 2 : 3)); });
        out.computeBoundingSphere(); const mm = new T.Mesh(out, mat); mm.castShadow = !!cast; mm.receiveShadow = false; grp.add(mm); });
      return grp;
    }
    const mesh = (g, m, x, y2, z, sx, sy, sz) => { const o = new T.Mesh(g, m); o.position.set(x, y2, z); o.scale.set(sx, sy, sz); return o; };
    // backdrops, parented to the camera; two cross-fade between places
    const backT = [0, 1, 2, 3, 4].map(backdrop), backs = [0, 1].map(() => { const m = new T.Mesh(G.plane, new T.MeshBasicMaterial({ map: backT[0], transparent: true, fog: false, depthWrite: false })); m.scale.set(420, 105, 1); m.position.set(0, 18, -200); camera.add(m); return m; });
    // materials per place
    // ---- realistic surfaces: value noise, asphalt, dirt, plaster ----
    const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
    const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v); };
    const fbm = (x, y, o = 4) => { let a = 0, f = 1, amp = .5; for (let i = 0; i < o; i++) { a += amp * vnoise(x * f, y * f); f *= 2.03; amp *= .5; } return a; };
    function noiseTex(w, h, fn) { return tex(w, h, (c) => { const im = c.createImageData(w, h), d = im.data; for (let y2 = 0; y2 < h; y2++) for (let x2 = 0; x2 < w; x2++) { const v = fn(x2, y2), i = (y2 * w + x2) * 4; d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255; } c.putImageData(im, 0, 0); }); }
    const asphaltT = (() => { const t2 = noiseTex(128, 512, (x2, y2) => { const n = fbm(x2 * .06, y2 * .06), gr = hash(x2, y2) * 38, patch = fbm(x2 * .012 + 7, y2 * .012) > .62 ? -14 : 0, tyre = Math.exp(-Math.pow(((x2 % 43) - 21) / 7, 2)) * 10;
        const v = 120 + (n - .5) * 50 + gr - 19 + patch - tyre; return [v, v, v * 1.02]; });
      const c = t2.image.getContext('2d'); c.strokeStyle = 'rgba(30,30,32,.55)'; c.lineWidth = 1;
      for (let k = 0; k < 7; k++) { let x2 = hash(k, 3) * 128, y2 = hash(k, 9) * 512; c.beginPath(); c.moveTo(x2, y2); for (let j = 0; j < 9; j++) { x2 += (hash(k, j) - .5) * 14; y2 += 4 + hash(j, k) * 9; c.lineTo(x2, y2); } c.stroke(); } // cracks
      for (let k = 0; k < 4; k++) { const g2 = c.createRadialGradient(0, 0, 1, 0, 0, 14); g2.addColorStop(0, 'rgba(20,20,24,.35)'); g2.addColorStop(1, 'rgba(20,20,24,0)'); c.save(); c.translate(hash(k, 5) * 128, hash(k, 6) * 512); c.scale(1, 1.8); c.fillStyle = g2; c.fillRect(-14, -14, 28, 28); c.restore(); } // oil stains
      c.fillStyle = 'rgba(70,70,72,.35)'; c.fillRect(30, 200, 36, 60); c.fillStyle = 'rgba(150,150,150,.2)'; c.fillRect(80, 390, 30, 44); // repair patches
      t2.needsUpdate = true; return t2; })();
    const dirtT = noiseTex(128, 128, (x2, y2) => { const n = fbm(x2 * .08, y2 * .08), g2 = hash(x2, y2) * 30; const v = 150 + (n - .5) * 90 + g2 - 15; return [v, v * .97, v * .9]; }); dirtT.wrapS = dirtT.wrapT = T.RepeatWrapping; dirtT.repeat.set(10, 6);
    const plasterT = (() => { const t2 = noiseTex(128, 128, (x2, y2) => { const n = fbm(x2 * .05, y2 * .05), stain = Math.max(0, fbm(x2 * .02 + 3, y2 * .09) - .55) * 160, damp = y2 > 100 ? (y2 - 100) * 1.4 : 0;
        const v = 225 + (n - .5) * 40 + hash(x2, y2) * 14 - stain - damp; return [v, v * .97, v * .93]; });
      const c = t2.image.getContext('2d'); for (let k = 0; k < 3; k++) { const bx = hash(k, 1) * 100, by = hash(k, 2) * 90, bw = 14 + hash(k, 4) * 18, bh = 10 + hash(k, 7) * 12; // fallen plaster shows brick
        c.fillStyle = 'rgba(150,80,60,.85)'; c.fillRect(bx, by, bw, bh); c.strokeStyle = 'rgba(200,190,170,.9)'; c.lineWidth = .6; for (let yy = by; yy < by + bh; yy += 3) { c.beginPath(); c.moveTo(bx, yy); c.lineTo(bx + bw, yy); c.stroke(); for (let xx = bx + ((yy / 3) % 2) * 3; xx < bx + bw; xx += 6) { c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + 3); c.stroke(); } } }
      t2.needsUpdate = true; t2.wrapS = t2.wrapT = T.RepeatWrapping; return t2; })();
    const tint = (hx, k) => new T.Color(hx).multiplyScalar(k);
    const mats = WORLDS.map(w => ({ road: M(0xffffff, { map: asphaltT, color: tint(w.road, 1.55) }), ground: M(0xffffff, { map: dirtT, color: tint(w.ground, 1.12) }) }));
    const lineM = M(0xd6d4cc), curbM = M(0xb8b2a6, { map: plasterT });
    const awnT = tex(64, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#e8e0cc' : '#8c3a32'; c.fillRect(i * 8, 0, 8, h); } const g2 = c.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(60,40,20,.05)'); g2.addColorStop(1, 'rgba(60,40,20,.35)'); c.fillStyle = g2; c.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { c.fillStyle = 'rgba(40,30,20,.12)'; c.fillRect(Math.random() * w, Math.random() * h, 1, 1 + Math.random() * 3); } });
    const winT = tex(64, 128, (c, w, h) => { c.fillStyle = '#1a2050'; c.fillRect(0, 0, w, h); for (let yy = 6; yy < h; yy += 16) for (let xx = 6; xx < w; xx += 14) { c.fillStyle = Math.random() < .55 ? (Math.random() < .5 ? '#ffd36e' : '#9fe3ff') : '#262c60'; c.fillRect(xx, yy, 8, 9); } });
    winT.wrapS = winT.wrapT = T.RepeatWrapping;
    const NAMES = [['MUSHTARI KIRYANA', '#7a2a2a'], ['CHACHA CHAI KHANA', '#24466e'], ['SITARA KAPRA HOUSE', '#4a3a66'], ['SHAHI MITHAI', '#8a5a1a'], ['NOOR JUICE CORNER', '#2a5a3a'], ['ZAIQA TIKKA HOUSE', '#6a2a22']];
    const FAC = NAMES.map(([nm, col], k) => new T.MeshLambertMaterial({ map: tex(512, 236, (c, w, h) => {
      c.fillStyle = ['#d8c8ac', '#c9c0ae', '#d6c6a8', '#cbbfb0', '#d2c2a6', '#c8b8a0'][k]; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${Math.random() < .6 ? '60,45,30' : '255,250,240'},${.04 + Math.random() * .06})`; c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); }
      c.fillStyle = col; rr(c, 14, 10, w - 28, 52, 8); c.fill(); c.strokeStyle = '#c9a24a'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#efe6cf'; c.font = '800 28px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nm, w / 2, 38);
      for (let i = 0; i < 5; i++) { const rx = 20 + Math.random() * (w - 40), g3 = c.createLinearGradient(0, 60, 0, 60 + 30 + Math.random() * 40); g3.addColorStop(0, 'rgba(110,60,20,.45)'); g3.addColorStop(1, 'rgba(110,60,20,0)'); c.fillStyle = g3; c.fillRect(rx, 60, 3 + Math.random() * 4, 70); } // rust streaks
      for (let i = 0; i < 400; i++) { c.fillStyle = 'rgba(30,20,10,.1)'; c.fillRect(14 + Math.random() * (w - 28), 10 + Math.random() * 52, 2, 1); } // weathered paint
      const g = c.createLinearGradient(0, 74, 0, h); g.addColorStop(0, '#2a1a12'); g.addColorStop(1, '#4a3020'); c.fillStyle = g; c.fillRect(40, 74, w - 80, h - 74);
      const goods = ['#b04a3a', '#c9a24a', '#4a6a8a', '#6a8a4a', '#c07a3a', '#8a6a8a', '#d8d0c0', '#6a4a2a'];
      for (let row = 0; row < 3; row++) { c.fillStyle = '#8a5a32'; c.fillRect(48, 112 + row * 38, w - 96, 5); for (let x = 54; x < w - 60; x += 15) { c.fillStyle = goods[(x + row * 3 + k) % goods.length]; rr(c, x, 86 + row * 38, 11, 25 - (x % 3) * 3, 3); c.fill(); } }
      c.fillStyle = '#7a5032'; c.fillRect(40, h - 34, w - 80, 34); c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(40, h - 34, w - 80, 4);
      c.fillStyle = '#9aa0a8'; c.fillRect(40, 66, w - 80, 14); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1; for (let y = 68; y < 80; y += 3) { c.beginPath(); c.moveTo(40, y); c.lineTo(w - 40, y); c.stroke(); }
      c.fillStyle = '#9a8a74'; c.fillRect(0, 66, 40, h); c.fillRect(w - 40, 66, 40, h); const gd = c.createLinearGradient(0, h - 50, 0, h); gd.addColorStop(0, 'rgba(60,45,30,0)'); gd.addColorStop(1, 'rgba(60,45,30,.4)'); c.fillStyle = gd; c.fillRect(0, h - 50, w, 50); }) }));
    const UPF = [0, 1, 2].map(k => new T.MeshLambertMaterial({ map: tex(512, 200, (c, w, h) => {
      c.fillStyle = ['#d6c2a2', '#c2c4bc', '#cdb8a8'][k]; c.fillRect(0, 0, w, h); for (let i = 0; i < 2200; i++) { c.fillStyle = `rgba(${Math.random() < .6 ? '60,45,30' : '255,250,240'},${.04 + Math.random() * .06})`; c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); }
      for (let i = 0; i < 6; i++) { const rx = Math.random() * w, g3 = c.createLinearGradient(0, 0, 0, h); g3.addColorStop(0, 'rgba(70,55,40,.0)'); g3.addColorStop(1, 'rgba(70,55,40,.3)'); c.fillStyle = g3; c.fillRect(rx, 20, 6 + Math.random() * 10, h); } // damp streaks
      for (let i = 0; i < 3; i++) { const x = 40 + i * 160, y = 40; c.fillStyle = '#5a3a22'; rr(c, x - 6, y - 6, 112, 112, 10); c.fill(); const g = c.createLinearGradient(0, y, 0, y + 100); g.addColorStop(0, '#8aa4b4'); g.addColorStop(1, '#3a4a58'); c.fillStyle = g; rr(c, x, y, 100, 100, 6); c.fill();
        c.fillStyle = ['#7a3a32', '#b08a4a', '#4a6a5a'][(i + k) % 3]; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 22, y + 50, x + 8, y + 100); c.lineTo(x, y + 100); c.fill(); c.beginPath(); c.moveTo(x + 100, y); c.quadraticCurveTo(x + 78, y + 50, x + 92, y + 100); c.lineTo(x + 100, y + 100); c.fill();
        c.strokeStyle = '#5a3a22'; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 50, y); c.lineTo(x + 50, y + 100); c.stroke(); }
      c.strokeStyle = '#3a3a44'; c.lineWidth = 4; c.beginPath(); c.moveTo(20, 160); c.lineTo(w - 20, 160); c.stroke(); for (let x = 24; x < w - 20; x += 16) { c.beginPath(); c.moveTo(x, 160); c.lineTo(x, 196); c.stroke(); } }) }));
    const PM = { shop: [0xd8c8ac, 0xb9c2b4, 0xd6bf9c, 0xc4b4ac, 0xcdb29a].map(c => M(c, { map: plasterT })), awn: M(0xffffff, { map: awnT }), trunk: M(0x8a5a32), leaf: M(0x2fa04a), palm: M(0x3fae55), sand: M(0xf2d79b), sea: M(0x2a8fd6), umb: [M(0xff5f7a), M(0xffd75a), M(0x5fa8ff)], wheat: M(0xe8c25a), hut: M(0xc98a52), roof: M(0x9c3b2a), pine: M(0x2f6b3c), rock: M(0x8f8a80), snow: M(0xffffff), bld: M(0xffffff, { map: winT }), bldN: new T.MeshBasicMaterial({ map: winT }), lamp: new T.MeshBasicMaterial({ color: 0xffe9a0 }), pole: M(0x444450), bulb: [0xffe0a0, 0xffc0a0, 0xfff4d8, 0xffd890].map(c => new T.MeshBasicMaterial({ color: c })) };
    // segments: road, ground and a prop set for each place (only one shown)
    const segs = [];
    for (let s = 0; s < NSEG; s++) {
      const g = new T.Group(); scene.add(g); const road = mesh(G.box, mats[0].road, 0, -.05, -SEG / 2, LANE * 3 + .6, .1, SEG); road.receiveShadow = true; g.add(road);
      const gl = mesh(G.box, mats[0].ground, -LANE * 1.5 - 20.3, -.12, -SEG / 2, 40, .1, SEG), gr = mesh(G.box, mats[0].ground, LANE * 1.5 + 20.3, -.12, -SEG / 2, 40, .1, SEG); gl.receiveShadow = gr.receiveShadow = true; g.add(gl, gr);
      const deco = new T.Group(); [-1, 1].forEach(k => deco.add(mesh(G.box, curbM, k * (LANE * 1.5 + .3), .06, -SEG / 2, .4, .22, SEG)));
      for (let d = 0; d < 4; d++) [-.5, .5].forEach(k => deco.add(mesh(G.box, lineM, k * LANE, .01, -3 - d * 6, .12, .02, 2.6))); g.add(merge(deco));
      const sets = [0, 1, 2, 3, 4].map(w => { const p = new T.Group(); p.visible = false; g.add(p); props(w, p, s); return merge(p); });
      segs.push({ g, road, gl, gr, sets, z0: 0, w: -1 });
    }
    function props(w, p, s) {
      const r = (() => { let a = (s * 131 + w * 977) % 2147483647 || 1; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
      for (const side of [-1, 1]) {
        const X = side * (LANE * 1.5 + 2.2);
        if (w === 0) { for (let i = 0; i < 3; i++) { const z = -4 - i * 8, up2 = r() < .6, h = up2 ? 6.4 : 3.4, x = X + side * 2.4, si = (i * 2 + s + (side > 0 ? 3 : 0)) % FAC.length; p.add(mesh(G.box, PM.shop[si % 5], x, h / 2, z, 4.2, h, 7.4));
            const fa = mesh(G.plane, FAC[si], X + side * .3 - side * .02 + side * -.01, 1.7, z, 7.2, 3.3, 1); fa.position.x = x - side * 2.11; fa.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; p.add(fa);
            if (up2) { const uf = mesh(G.plane, UPF[(si + 1) % UPF.length], x - side * 2.11, 4.9, z, 7.2, 2.8, 1); uf.rotation.y = fa.rotation.y; p.add(uf); }
            const a = mesh(G.box, PM.awn, x - side * 2.75, 3.15, z, 1.3, .07, 6.8); a.rotation.z = side * .38; p.add(a); }
          if (side < 0) for (let i = 0; i < 6; i++) { const bx = (i - 2.5) * 1.5, by = 5.4 - Math.abs(i - 2.5) * .28; p.add(mesh(G.sph, PM.bulb[i % 4], bx, by, -12, .13, .13, .13)); p.add(glow([0xffd27a, 0xffb08a, 0xfff0c0, 0xffc46a][i % 4], bx, by, -12, .42)); } }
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
          p.add(mesh(G.cyl, PM.pole, X - side * .4, 2.5, -12, .1, 5, .1)); p.add(mesh(G.sph, PM.lamp, X - side * .9, 5, -12, .5, .35, .5)); p.add(glow(0xffd88a, X - side * .9, 4.9, -12, 1.3)); }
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
      merge(g, true); g.visible = false; scene.add(g); return g; }
    const pool = { low: [], high: [], block: [] }; for (let i = 0; i < 10; i++) { pool.low.push(mkObs('low')); pool.high.push(mkObs('high')); pool.block.push(mkObs('block')); }
    // coins: one instanced mesh
    const coinT = tex(64, 64, (c, w) => { const g = c.createRadialGradient(w * .4, w * .35, 2, w / 2, w / 2, w / 2); g.addColorStop(0, '#fff3a0'); g.addColorStop(1, '#e09a00'); c.fillStyle = g; c.fillRect(0, 0, w, w); c.fillStyle = '#a86a00'; c.font = '900 40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M', w / 2, w / 2 + 2); });
    const coinG = new T.CylinderGeometry(.36, .36, .08, 18); coinG.rotateX(Math.PI / 2);
    const coinMesh = new T.InstancedMesh(coinG, new T.MeshPhongMaterial({ color: 0xffffff, map: coinT, emissive: 0x3a2200, specular: 0xfff0b0, shininess: 90 }), 260); coinMesh.instanceMatrix.setUsage(T.DynamicDrawUsage); coinMesh.count = 0; scene.add(coinMesh);
    // power-ups: glowing badge sprites
    const powT = {}; Object.keys(POWS).forEach(k => { powT[k] = tex(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 8, w / 2, w / 2, w / 2); g.addColorStop(0, POWS[k].col); g.addColorStop(.7, POWS[k].col + '99'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); c.fillStyle = '#fff'; c.font = '900 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k === 'chumbak' ? 'U' : k === 'joote' ? '↑↑' : k === 'dhaal' ? '◎' : 'x2', w / 2, w / 2 + 2); }); });
    const powS = Object.keys(POWS).map(k => { const s = new T.Sprite(new T.SpriteMaterial({ map: powT[k], fog: false })); s.scale.set(1.3, 1.3, 1); s.visible = false; s.userData.k = k; scene.add(s); return s; });
    // runners and Chacha
    /* ---------- procedural humans: tapered lathe limbs with knee/elbow/ankle joints, hands, faces, cloth ---------- */
    const SM = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .82, metalness: 0 }, o || {}));
    const gcache = {};
    function capG(r1, r2, len) { const k = r1 + ':' + r2 + ':' + len; if (gcache[k]) return gcache[k]; const pts = [], n = 6; // capsule from +r1 down to -(len + r2)
      for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI / 2; pts.push(new T.Vector2(Math.max(.0001, Math.cos(a) * r2), -len + Math.sin(a) * r2)); }
      for (let i = 1; i <= n; i++) { const a = i / n * Math.PI / 2; pts.push(new T.Vector2(Math.max(.0001, Math.cos(a) * r1), Math.sin(a) * r1)); }
      return gcache[k] = new T.LatheGeometry(pts, 16); }
    function latheG(prof) { return new T.LatheGeometry(prof.slice().sort((p, q) => p[1] - q[1]).map(p => new T.Vector2(p[0], p[1])), 20); } // bottom-to-top so normals face out
    const sphG = new T.SphereGeometry(1, 20, 14);
    const part = (g, m, x, y2, z, sx = 1, sy = 1, sz = 1) => { const o = new T.Mesh(g, m); o.position.set(x, y2, z); o.scale.set(sx, sy, sz); o.castShadow = true; return o; };
    const joint = (parent, x, y2, z) => { const j = new T.Group(); j.position.set(x, y2, z); parent.add(j); return j; };
    function human(o) { // o: {skin, shirt, trouser, shoe, long (kameez length), girl, hijab, chacha, scale}
      const g = new T.Group(), sk = SM(o.skin, { roughness: .6 }), sh = SM(o.shirt), tr = SM(o.trouser), sho = SM(o.shoe, { roughness: .5 }), dark = SM(0x161010, { roughness: .4 }), white = SM(0xffffff, { roughness: .3 });
      const TH2 = .37, SH2 = .36, hipY = TH2 + SH2 + .1, hips = joint(g, 0, hipY, 0), J = { g, hips };
      [['L', -1], ['R', 1]].forEach(([s, sd]) => { // legs: loose shalwar, knee, ankle, rounded shoe
        const th = joint(hips, sd * .095, 0, 0); th.add(part(capG(.092, .078, TH2), tr, 0, 0, 0));
        const kn = joint(th, 0, -TH2, 0); kn.add(part(capG(.074, .06, SH2), tr, 0, 0, 0));
        const an = joint(kn, 0, -SH2 - .02, 0); an.add(part(sphG, sho, 0, -.05, -.05, .075, .055, .135)); an.add(part(sphG, SM(0xeeeeee), 0, -.095, -.05, .072, .012, .13));
        J['th' + s] = th; J['kn' + s] = kn; J['an' + s] = an; });
      const torso = joint(hips, 0, 0, 0); J.torso = torso; // kameez: tapered body (slightly flattened front-to-back)
      const body = part(latheG([[.0001, .62], [.07, .61], [.16, .58], [.21, .52], [.22, .38], [.2, .2], [.19, .06], [.2, 0]]), sh, 0, 0, 0, 1, 1, .78); torso.add(body);
      if (o.chacha) torso.add(part(latheG([[.0001, .6], [.12, .6], [.225, .53], [.235, .36], [.215, .14], [.21, .1]]), SM(0x5a3a22), 0, 0, 0, 1, 1, .82)); // waistcoat
      // kameez hem / skirt hangs from the hips and sways with the run
      const skirt = joint(hips, 0, .02, 0); J.skirt = skirt; const hem = o.long; skirt.add(part(latheG([[.205, 0], [.225, -hem * .4], [.25, -hem * .8], [.262, -hem]]), sh, 0, 0, 0, 1, 1, .84));
      
      [['L', -1], ['R', 1]].forEach(([s, sd]) => { // arms: sleeve, elbow, forearm, hand with thumb
        const ua = joint(torso, sd * .235, .54, 0); ua.rotation.z = sd * .1; ua.add(part(capG(.062, .052, .25), sh, 0, 0, 0)); ua.add(part(sphG, sh, -sd * .02, .005, 0, .085, .07, .075)); // rounded shoulder
        const el = joint(ua, 0, -.25, 0); el.add(part(capG(.05, .042, .2), sh, 0, 0, 0)); el.add(part(capG(.036, .03, .03), sk, 0, -.2, 0));
        const hd = joint(el, 0, -.25, 0); hd.add(part(sphG, sk, 0, -.03, 0, .045, .062, .03)); hd.add(part(sphG, sk, sd * -.03, -.01, -.02, .018, .03, .018));
        J['ua' + s] = ua; J['el' + s] = el; J['hd' + s] = hd; });
      const neck = joint(torso, 0, .6, 0); neck.add(part(capG(.05, .05, .05), sk, 0, .05, 0));
      const head = joint(neck, 0, .2, 0); J.head = head; head.add(part(sphG, sk, 0, 0, 0, .135, .155, .14));
      // face: eyes (white + iris + highlight), brows, nose, smile, cheeks
      [-1, 1].forEach(sd => { head.add(part(sphG, white, sd * .047, .018, -.117, .025, .02, .012)); head.add(part(sphG, dark, sd * .047, .016, -.126, .013, .014, .006)); head.add(part(sphG, white, sd * .043, .022, -.131, .004, .004, .002));
        const br = part(sphG, SM(o.hijab ? 0x2a1a10 : 0x1e140c), sd * .05, .058, -.122, .028, .007, .008); br.rotation.z = sd * -.15; head.add(br);
        head.add(part(sphG, SM(0xff8a80, { transparent: true, opacity: .35 }), sd * .075, -.03, -.108, .025, .016, .01)); });
      head.add(part(sphG, SM(shade3(o.skin, -.08)), 0, -.015, -.138, .018, .025, .016));
      const mouth = part(new T.TorusGeometry(.028, .006, 6, 12, Math.PI), SM(0x8a2a2a), 0, -.058, -.128); mouth.rotation.z = Math.PI; head.add(mouth);
      if (o.hijab) { // hijab: a hood that covers all the hair, ears and neck; only the face opening shows. Plus a drape over the shoulders.
        const hj = SM(o.hijab, { side: T.DoubleSide, roughness: .9 }), gap = 1.5;
        head.add(part(new T.SphereGeometry(1, 28, 18, Math.PI * 1.5 + gap / 2, Math.PI * 2 - gap, 0, Math.PI), hj, 0, .004, .01, .158, .178, .162));
        head.add(part(new T.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI * .36), hj, 0, .006, .006, .16, .18, .164)); // over the forehead
        head.add(part(new T.SphereGeometry(1, 28, 8, 0, Math.PI * 2, Math.PI * .74, Math.PI * .26), hj, 0, -.004, .004, .16, .18, .162)); // under the chin
        const drape = part(latheG([[.1, .13], [.175, .07], [.24, 0], [.255, -.1], [.25, -.2]]), hj, 0, -.08, .005, 1, 1, .86); neck.add(drape); J.drape = drape;
        const pin = part(sphG, SM(0xffd75a, { metalness: .6, roughness: .3 }), .1, -.12, -.12, .012, .012, .012); head.add(pin);
      } else {
        const hair = part(new T.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * .5), SM(o.chacha ? 0x9a9a9a : 0x24160c, { roughness: .95 }), 0, .02, .012, .142, .16, .148); hair.rotation.x = -.25; head.add(hair);
        [-1, 1].forEach(sd => head.add(part(sphG, sk, sd * .132, -.005, .005, .022, .038, .02)));
        if (o.chacha) { head.add(part(new T.CylinderGeometry(.125, .13, .07, 24), white, 0, .135, .01)); // topi
          head.add(part(sphG, SM(0xe4e4e4, { roughness: 1 }), 0, -.1, -.06, .12, .1, .09)); head.add(part(sphG, SM(0xe4e4e4, { roughness: 1 }), 0, -.045, -.128, .05, .012, .012)); } // beard + moustache
      }
      if (o.bag) { torso.add(part(new T.BoxGeometry(.3, .34, .14), SM(o.bag), 0, .36, .19)); [-1, 1].forEach(sd => torso.add(part(capG(.014, .014, .3), SM(shade3(o.bag, -.3)), sd * .12, .58, .1))); }
      g.scale.setScalar(o.scale || 1); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return J;
    }
    function shade3(hex, k) { const c = new T.Color(hex); return k > 0 ? c.lerp(new T.Color(0xffffff), k).getHex() : c.multiplyScalar(1 + k).getHex(); }
    function makeKid(gl) { return human(gl ? { skin: 0xe0ad86, shirt: 0xe2508a, trouser: 0xfff0f6, shoe: 0x9a3a6a, long: .5, hijab: 0x6a2cc8, trim: 0xffd75a, bag: 0xffc43a, scale: .98 }
      : { skin: 0xc98e66, shirt: 0x2a7ad8, trouser: 0xf2f2f2, shoe: 0x2a2a34, long: .32, trim: 0xffffff, bag: 0xff7a1a, scale: 1 }); }
    function makeChacha() { const J = human({ skin: 0xb98058, shirt: 0xf6f2e6, trouser: 0xece6d6, shoe: 0x4a3020, long: .62, chacha: 1, trim: 0xd8d0b8, scale: 1.2 });
      const broom = new T.Group(); broom.position.set(0, -.05, 0); J.hdR.add(broom); broom.add(part(capG(.02, .02, 1.1), SM(0xa0662f), 0, .55, 0)); const br = part(new T.ConeGeometry(.09, .34, 12, 1, true), SM(0xd9b45a, { side: T.DoubleSide, roughness: 1 }), 0, -.62, 0); broom.add(br); broom.rotation.x = -.4; J.broom = broom; return J; }
    // run cycle and poses (angles in radians; legs swing forward with +x, knees fold with -x, elbows with +x)
    const POSE = { run(p) { const s = Math.sin(p), s2 = Math.sin(p + Math.PI); return { hip: .03 * Math.abs(Math.cos(p)) - .015, lean: -.2, twist: .16 * s,
        thL: .82 * s, thR: .82 * s2, knL: -(.12 + 1.15 * (.5 + .5 * Math.cos(p + .8))), knR: -(.12 + 1.15 * (.5 + .5 * Math.cos(p + Math.PI + .8))), anL: .25 * Math.sin(p + .5) - .05, anR: .25 * Math.sin(p + Math.PI + .5) - .05,
        uaL: -.75 * s, uaR: -.75 * s2, elL: 1.2 + .3 * s, elR: 1.2 + .3 * s2, skirt: .22 + .08 * Math.sin(p * 2), head: .12 }; },
      jump(k) { return { hip: 0, lean: -.08, twist: 0, thL: 1.15, thR: -.35, knL: -1.5, knR: -1.0, anL: .3, anR: .2, uaL: 2.3, uaR: 2.1, elL: .5, elR: .5, skirt: .5, head: -.05 }; },
      slide() { return { hip: -.42, lean: .95, twist: 0, thL: 1.45, thR: 1.3, knL: -.25, knR: -.45, anL: -.3, anR: -.3, uaL: -.7, uaR: -.7, elL: .3, elR: .3, skirt: -.2, head: -.6 }; },
      fall() { return { hip: -.2, lean: -1.25, twist: 0, thL: -.3, thR: .2, knL: -.6, knR: -1.0, anL: 0, anR: 0, uaL: 2.2, uaR: 1.9, elL: .2, elR: .2, skirt: .6, head: .4 }; },
      idle(p) { return { hip: 0, lean: 0, twist: .05 * Math.sin(p), thL: 0, thR: 0, knL: -.04, knR: -.04, anL: 0, anR: 0, uaL: .05 * Math.sin(p), uaR: -.05 * Math.sin(p), elL: .25, elR: .25, skirt: .04 * Math.sin(p * 2), head: .02 * Math.sin(p) }; } };
    function applyPose(J, P, k) { const L = (o, ax, v) => { o.rotation[ax] += (v - o.rotation[ax]) * k; };
      J.hips.position.y += ((.83 + P.hip) - J.hips.position.y) * k; L(J.torso, 'x', P.lean); L(J.torso, 'y', P.twist); L(J.hips, 'y', -P.twist * .6);
      L(J.thL, 'x', P.thL); L(J.thR, 'x', P.thR); L(J.knL, 'x', P.knL); L(J.knR, 'x', P.knR); L(J.anL, 'x', P.anL); L(J.anR, 'x', P.anR);
      L(J.uaL, 'x', P.uaL); L(J.uaR, 'x', P.uaR); L(J.elL, 'x', P.elL); L(J.elR, 'x', P.elR); L(J.skirt, 'x', P.skirt); L(J.head, 'x', P.head); L(J.head, 'y', -P.twist * .7); }
    R_POSE = { POSE, applyPose };
    const kids = [makeKid(0), makeKid(1)]; kids.forEach(k => scene.add(k.g)); const chacha = makeChacha(); scene.add(chacha.g);
    const shield = new T.Mesh(new T.SphereGeometry(1.15, 20, 14), new T.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: .25, depthWrite: false })); scene.add(shield);
    const blob = new T.Mesh(new T.CircleGeometry(.6, 18), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .28, depthWrite: false })); blob.rotation.x = -Math.PI / 2; scene.add(blob);
    function glbChar(gltf, oldJ) { // realistic Blender-made character (skinned GLB with Run/Jump/Slide/Fall/Idle/Wave)
      const g = new T.Group(), inner = gltf.scene; inner.rotation.y = Math.PI; g.add(inner);
      inner.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; o.material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0, skinning: !!o.isSkinnedMesh }); } });
      const mixer = new T.AnimationMixer(inner), acts = {};
      gltf.animations.forEach(c => { const a = mixer.clipAction(c); if (c.name === 'Fall') { a.setLoop(T.LoopOnce); a.clampWhenFinished = true; } acts[c.name] = a; });
      const J = { glb: true, g, mixer, acts, cur: '', play(n, ts) { const a = acts[n]; if (!a) return; if (J.cur !== n) { const o = acts[J.cur]; a.reset(); a.play(); if (o) a.crossFadeFrom(o, n === 'Fall' ? .12 : .18, false); J.cur = n; } a.timeScale = ts == null ? 1 : ts; } };
      g.visible = oldJ.g.visible; g.position.copy(oldJ.g.position); scene.remove(oldJ.g); scene.add(g); J.play('Idle'); return J; }
    function loadGLB() {
      const add = src => new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
      (T.GLTFLoader ? Promise.resolve() : add('js/vendor/GLTFLoader.js')).then(() => window.BHAAG_GLB ? 0 : add('js/bhaag_models.js')).then(() => {
        const ld = new T.GLTFLoader(), dec = b64 => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
        ['bilal', 'zara', 'chacha'].forEach((n, k) => ld.parse(dec(window.BHAAG_GLB[n]), '', gl => { if (k < 2) R.kids[k] = glbChar(gl, R.kids[k]); else R.chacha = glbChar(gl, R.chacha); R.glbN = (R.glbN || 0) + 1; }, e => console.warn('bhaag glb', e)));
      }).catch(e => console.warn('bhaag models not loaded, using built-in runners', e)); }
    R = { T, renderer, scene, camera, hemi, sun, loadGLB, sky, skyMat, spark, stepParts, phase: 0, segs, mats, backT, backs, pool, coinMesh, powS, kids, chacha, shield, blob, canvas, mat4: new T.Matrix4(), q: new T.Quaternion(), e: new T.Euler(), v: new T.Vector3(), one: new T.Vector3(1, 1, 1), c1: new T.Color(), c2: new T.Color() };
    loadGLB();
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
  function setGfx(v, auto) { gfxHigh = v ? 1 : 0; if (!auto) store.set('bhaag_gfx', gfxHigh); if (R) { R.renderer.setPixelRatio(gfxHigh ? Math.min(DPR, 1.35) : 1); R.renderer.setSize(W, H, false); R.sun.castShadow = !!gfxHigh; } }
  function startRun() { fpsAcc = 0; fpsN = 0;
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
    if (gfxHigh && dist > 60 && !window.__bhaagHigh) { fpsAcc += dt; fpsN++; if (fpsAcc > 6) { if (fpsN / fpsAcc < 26) { setGfx(0, 1); MG.pop('Graphics LOW (tez chalne ke liye)', '#fff', 16); } fpsAcc = 0; fpsN = 0; } }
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
      if (o.z + o.f - o.len > zR + 1 || o.z < zR - 150) { if (o.z + o.f - o.len > zR + 1) { o.m.visible = false; o.dead = true; } continue; }
      const inZ = zR - .3 < o.z + o.f && zR + .3 > o.z + o.f - o.len; if (!inZ || o.hit) continue;
      const inLane = Math.abs(laneX - laneXof(o.l)) < 1.1; if (!inLane) continue;
      const atCenter = Math.abs(laneX - laneXof(o.l)) < .55;
      let hit = false; if (o.kind === 'low') hit = y < 1.05; else if (o.kind === 'high') hit = runH > 1.1 && y < 2.2; else hit = true;
      if (!hit) continue;
      if (!atCenter) { if (lane === o.l) { lane = prevLane; stumble(); } continue; } // ran into its side while changing lane: bounce back
      o.hit = true; if (crash(o.kind)) return;
      if (o.kind === 'block') { o.m.visible = false; o.dead = true; R.spark(laneXof(o.l), 1.5, zR - 1, 0xfff0c0, 14); R.spark(laneXof(o.l), 1, zR - 1, 0xb0a090, 8, true); } // shield (or god) smashes the truck away: never run through it
    }
    obs = obs.filter(o => !o.dead);
    // coins
    const mag = pw.chumbak > 0;
    for (const cn of cns) { if (cn.got) continue; const dzc = cn.z - zR;
      if (mag && dzc < 2 && dzc > -16) cn.fly = 1;
      if (cn.fly) { const k = Math.min(1, dt * 10); cn.x += (laneX - cn.x) * k; cn.y += (y + 1 - cn.y) * k; cn.z += (zR - .4 - cn.z) * k; }
      if (Math.abs(cn.z - zR) < .8 && Math.abs(cn.x - laneX) < .8 && Math.abs(cn.y - (y + .9)) < 1.2) { cn.got = true; const n = pw.x2 > 0 ? 2 : 1; coins += n; R.spark(cn.x, cn.y, cn.z, 0xffd75a, 4); AU.tone(1319 + (coins % 5) * 60, .06, 'square', .08); AU.tone(1976, .1, 'sine', .07, 0, .04); } }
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
  function render3d() {
    const T = R.T, cam = R.camera, zR = -dist, wi = worldAt(dist), next = (wi + 1) % WORLDS.length, f = (dist % WORLD_LEN) / WORLD_LEN, k = mode === 'run' ? clamp((f - .9) / .1, 0, 1) : 0;
    R.skyMat.uniforms.top.value.setHex(WORLDS[wi].top).lerp(R.c2.setHex(WORLDS[next].top), k); R.skyMat.uniforms.hor.value.setHex(WORLDS[wi].hor).lerp(R.c2.setHex(WORLDS[next].hor), k);
    R.scene.fog.color.copy(R.skyMat.uniforms.hor.value); R.scene.background = null;
    const night = (wi === 4 ? 1 - k : 0) + (next === 4 ? k : 0); R.hemi.intensity = .8 - night * .42; R.sun.intensity = .8 - night * .55;
    R.backs[0].material.map = R.backT[wi]; R.backs[0].material.opacity = 1 - k; R.backs[1].material.map = R.backT[next]; R.backs[1].material.opacity = k; R.backs[1].position.z = -199;
    const kid = R.kids[girl], P = R_POSE, now2 = performance.now() / 1000, rdt = Math.min(.05, now2 - (R.lastT || now2)); R.lastT = now2; R.stepParts(rdt);
    const wantNear = mode === 'select' ? .3 : 2.6; if (cam.near !== wantNear) { cam.near = wantNear; cam.updateProjectionMatrix(); }
    if (mode === 'select') {
      R.kids.forEach((kk, i) => { kk.g.visible = true; kk.g.position.set((i ? 1 : -1) * .78, 0, 0); kk.g.rotation.set(0, Math.PI + (i ? -.3 : .3) + Math.sin(t * 1.2 + i) * .06, 0);
        if (kk.glb) { kk.play(i === girl ? 'Wave' : 'Idle'); kk.mixer.update(rdt); return; }
        const pz = P.POSE.idle(t * 2 + i); if (i === girl) { pz.uaR = 2.75; pz.elR = .45 + .4 * Math.sin(t * 8); pz.twist = .08; pz.head = -.05; } P.applyPose(kk, pz, .18); });
      const ch = R.chacha; ch.g.visible = true; ch.g.position.set(0, 0, -2.4); ch.g.rotation.set(0, Math.PI, 0);
      if (ch.glb) { ch.play('Idle'); ch.mixer.update(rdt); } else { const cp = P.POSE.idle(t * 1.5); cp.uaR = .9 + Math.sin(t * 2.5) * .2; cp.elR = 1.1; P.applyPose(ch, cp, .18); }
      cam.position.set(0, 1.35, 4.5); cam.lookAt(0, 1.0, 0); R.sun.position.set(-4, 10, 6); R.sun.target.position.set(0, 0, 0);
      R.shield.visible = false; R.blob.visible = false; R.coinMesh.count = 0;
    } else {
      R.kids.forEach((kk, i) => kk.g.visible = i === girl);
      kid.g.position.set(laneX, y, zR); kid.g.rotation.set(0, 0, (laneXof(lane) - laneX) * -.1);
      const air = y > .05; R.phase += rdt * (8 + speed * .32);
      const rate = (8 + speed * .32) / (2 * Math.PI);
      if (kid.glb) { kid.play(dead ? 'Fall' : slideT > 0 ? 'Slide' : air ? 'Jump' : 'Run', dead || slideT > 0 || air ? 1 : rate); kid.mixer.update(rdt); }
      else { const pz = dead ? P.POSE.fall() : slideT > 0 ? P.POSE.slide() : air ? P.POSE.jump() : P.POSE.run(R.phase); P.applyPose(kid, pz, dead || slideT > 0 || air ? .22 : .55); }
      if (dead) kid.g.position.y = 0;
      const st = Math.sin(R.phase) > 0; if (!air && !dead && slideT === 0 && gfxHigh && st !== R.lastStep) { R.lastStep = st; R.spark(laneX + (st ? .1 : -.1), .1, zR + .2, [0xc8b090, 0xf2d79b, 0x8c7a5a, 0xa09080, 0x404050][wi], 2, true); }
      if (hitFlash > 0 && !dead) kid.g.visible = Math.floor(t * 20) % 2 === 0;
      const ch = R.chacha, cz = dead ? zR + 1.8 : zR + lerp(10, 3.0, chachaK); ch.g.visible = dead || cz < zR + 4.6; // only once he is in front of the camera (no stray broom at the screen edge) ch.g.position.set(dead ? laneX + 1.1 : laneX * .6 + 1.3, 0, cz); ch.g.rotation.set(0, 0, 0);
      if (ch.glb) { ch.play(dead ? 'Idle' : 'Run', dead ? 1 : rate * .9); if (ch.g.visible) ch.mixer.update(rdt); }
      else { const cp = dead ? P.POSE.idle(t * 2) : P.POSE.run(R.phase * .9 + 1); cp.uaR = 2.0 + Math.sin(t * 7) * .5; cp.elR = .6; P.applyPose(ch, cp, .45); }
      // keep the camera out of trucks: lift above any truck that overlaps the camera in depth and sideways (lane changes, after a hit)
      const cx = laneX * .55, cz2 = zR + 6.4; let lift = 0;
      for (const o of obs) { if (o.kind !== 'block' || !o.m.visible) continue; const z1 = o.z + o.f + 2.2, z0 = o.z + o.f - o.len - 2.2; if (cz2 < z0 || cz2 - 3 > z1) continue; if (Math.abs(laneXof(o.l) - cx) < 2.1) lift = Math.max(lift, 1.4); }
      R.camLift = (R.camLift || 0) + (lift - (R.camLift || 0)) * Math.min(1, rdt * 6);
      cam.position.set(cx, 3.5 + y * .35 + R.camLift, cz2); cam.lookAt(cx, 1.3 - R.camLift * .3, zR - 9);
      R.sun.position.set(laneX - 5, 13, zR + 3); R.sun.target.position.set(laneX, 0, zR - 5);
      R.shield.visible = pw.dhaal > 0 && !dead; R.shield.position.set(laneX, y + 1.05, zR); R.shield.material.opacity = .18 + .08 * Math.sin(t * 6);
      R.blob.visible = !gfxHigh; R.blob.position.set(laneX, .02, zR); R.blob.scale.setScalar(1 - Math.min(.5, y * .15));
      let n = 0; const rot = t * 3.2; for (const cn of cns) { if (cn.z < zR - 120 || n >= 260) continue; R.e.set(0, rot + cn.z * .1, 0); R.q.setFromEuler(R.e); R.v.set(cn.x, cn.y + Math.sin(t * 3 + cn.z) * .06, cn.z); R.mat4.compose(R.v, R.q, R.one); R.coinMesh.setMatrixAt(n++, R.mat4); }
      R.coinMesh.count = n; R.coinMesh.instanceMatrix.needsUpdate = true;
      for (const p of pws) p.s.position.y = 1.3 + Math.sin(t * 3) * .15;
    }
    R.sky.position.copy(cam.position);
    R.renderer.render(R.scene, cam);
  }
  function draw(c) {
    if (!R) return; render3d(); c.clearRect(-20, -20, W + 40, H + 40);
    if (mode === 'select') {
      const g = c.createLinearGradient(0, H * .6, 0, H); g.addColorStop(0, 'rgba(10,20,60,0)'); g.addColorStop(1, 'rgba(10,20,60,.85)'); c.fillStyle = g; c.fillRect(0, H * .6, W, H * .4);
      txt(c, 'Mushtari Bhaag', W / 2, MG.top + 26, 30, '#ffd75a', 'center', 900); txt(c, 'Kaun bhaagega?', W / 2, MG.top + 58, 16, '#fff', 'center', 800);
      const bw = (W - 42) / 2, by = H - MG.bottom - 190; UI.btn(c, 'bh_boy', 14, by, bw, 52, 'Bilal', { sel: !girl, ghost: !!girl, px: 18 }); UI.btn(c, 'bh_girl', 28 + bw, by, bw, 52, 'Zara', { sel: !!girl, ghost: !girl, px: 18 });
      UI.btn(c, 'bh_go', 14, by + 68, W - 28, 64, 'BHAAGO!', { col: '#7dff8a', col2: '#1fbf5a', px: 24 });
      txt(c, 'Coins jama: ' + store.get('bhaag_coins', 0), W / 2, by + 154, 14, '#ffe680', 'center', 800); UI.btn(c, 'bh_gfx', W - 132, MG.top + 74, 118, 34, 'Graphics: ' + (gfxHigh ? 'HIGH' : 'LOW'), { ghost: true, px: 12, r: 12 }); return;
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
    onButton(id) { if (id === 'bh_gfx') { setGfx(!gfxHigh); return; } if (id === 'bh_boy' || id === 'bh_girl') { girl = id === 'bh_girl' ? 1 : 0; store.set('bhaag_girl', girl); } else if (id === 'bh_go') startRun(); },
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
    god: v => { window.__bhaagGod = v; }, R: () => R, addObs: (k, l, dz) => addObs(k, l, -dist - dz), camInside: () => { const c = R.camera.position; return obs.some(o => o.kind === 'block' && o.m.visible && Math.abs(c.x - laneXof(o.l)) < 1.1 && c.y < 3.05 && c.z < o.z + o.f + .1 && c.z > o.z + o.f - o.len - .1); }, girl: v => { girl = v; } };
})();
