// Mushtari Cars: our own generic car models (no real makes, badges or logos), shared by the Mushtari games.
// Load after three.js r128:  <script src="cars.js"></script>   then use window.MushtariCars.
//   MushtariCars.config({ quality: 'high' | 'low', maxAniso: 4 })      once, before the first car
//   const car = MushtariCars.make(id, { scene, paint: '#c3161d', quality: 'low' })
//       -> { g: THREE.Group (add/position this; front = local -z), body: inner group (roll/pitch it), paintMat, tailMat (set colour for brake lights),
//            wheels: [{x, z, f}], wr, ww, tk, rim, calCol, tailP, headP, hood, roof, eye, L, W, H, design }
//   const wheels = MushtariCars.wheels(scene, maxWheels)  instanced wheels for that scene; per frame: reset(), add(car, car.g.matrixWorld, spin, steer), flush()
//   MushtariCars.aoTexture() and MushtariCars.aoAdd(instancedPlaneMesh, index, car, matrixWorld, x, y, z, yaw, W, L)  contact shadow under body + tyres
// Materials are MeshPhysical (clearcoat) on high and MeshStandard on low; they look best with scene.environment set (any PMREM env map).
(function () {
'use strict';
const THREE = window.THREE; if (!THREE) { console.error('MushtariCars: load three.js first'); return; }
const CFG = { quality: 'high', maxAniso: 4, lodDist: 32 };
const clamp = (x, a, b) => x < a ? a : (x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const lin = h => new THREE.Color(h).convertSRGBToLinear();
const M4 = (x, y, z, rx, ry, rz, sx, sy, sz) => { const o = new THREE.Object3D(); o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0); o.scale.set(sx || 1, sy || 1, sz || 1); o.updateMatrix(); return o.matrix.clone(); };
function mergeG(parts) { // parts: [geometry, [r,g,b], matrix?] -> one geometry with vertex colours
  let n = 0; const gs = parts.map(p => { let g = p[0].index ? p[0].toNonIndexed() : p[0].clone(); if (p[2]) g.applyMatrix4(p[2]); if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; return [g, p[1]]; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  gs.forEach(([g, c]) => { const P = g.attributes.position.array, N = g.attributes.normal.array, k = g.attributes.position.count; pos.set(P, o * 3); nor.set(N, o * 3); for (let i = 0; i < k; i++) { col[(o + i) * 3] = c[0]; col[(o + i) * 3 + 1] = c[1]; col[(o + i) * 3 + 2] = c[2]; } o += k; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
function limb(a, b, r0, r1, col, seg) { // cylinder from point a to point b
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, L, seg || 10, 1); g.translate(0, L / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const m = new THREE.Matrix4().compose(new THREE.Vector3(a[0], a[1], a[2]), q, new THREE.Vector3(1, 1, 1));
  return [g, col, m];
}
// monotone cubic through [x, y] keys (keys with x not increasing are dropped)
function monoF(keys) {
  const k = []; for (const p of keys) if (!k.length || p[0] > k[k.length - 1][0] + 1e-4) k.push(p);
  const n = k.length, xs = k.map(p => p[0]), ys = k.map(p => p[1]);
  if (n === 1) return () => ys[0];
  const d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (Math.abs(d[i]) < 1e-9) { m[i] = 0; m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b; if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
  return x => { if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1]; let i = 0; while (x > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]; };
}
// side / plan profiles of a body from a few design numbers (metres, z from the front tip)
function carProf(S) {
  const L = S.L, W2 = S.W / 2, nr = S.noseR || .32, tr = S.tailR || .3, drop = S.roofDrop || 0;
  const top = [[0, S.noseH]], belt = [[0, S.noseH - .03]];
  if (S.zCowl > .4) { top.push([.07, lerp(S.noseH, S.hoodF, .72)], [.22, S.hoodF], [S.zCowl * .62, lerp(S.hoodF, S.hoodC, .5)]); belt.push([.22, S.hoodF - .035]); }
  top.push([S.zCowl, S.hoodC], [lerp(S.zCowl, S.zRoofF, .5), lerp(S.hoodC, S.roofH, S.wsBow || .6)], [S.zRoofF, S.roofH - .018], [S.zRoofF + .25, S.roofH], [S.zRoofR - .22, S.roofH - drop], [S.zRoofR, S.roofH - drop - .025]);
  belt.push([S.zCowl, S.beltF], [S.zRoofR, S.beltR]);
  if (S.rear === 'notch') { top.push([lerp(S.zRoofR, S.zDeck, .5), lerp(S.roofH - drop, S.deckH, .56)], [S.zDeck, S.deckH], [lerp(S.zDeck, L, .6), S.deckH + .012], [L - .05, S.deckH - .006], [L, S.tailH]); belt.push([S.zDeck, S.deckH - .03], [L - .05, S.deckH - .035], [L, S.tailH - .03]); }
  else if (S.rear === 'bed') { const bf = S.bedF || .85; top.push([lerp(S.zRoofR, S.zDeck, .5), lerp(S.roofH - drop, S.deckH, .5)], [S.zDeck - .015, S.deckH + .01], [S.zDeck + .03, bf], [L, bf]); belt.push([S.zDeck - .02, S.deckH - .03], [S.zDeck + .03, bf - .02], [L, bf - .02]); }
  else if (S.rear === 'cab') { top.push([L - .04, S.roofH - drop - .045], [L, S.roofH - drop - .08]); belt.push([L, S.beltR]); }
  else { top.push([lerp(S.zRoofR, S.zDeck, .5), lerp(S.roofH - drop, S.deckH, .5)], [S.zDeck, S.deckH], [L, S.tailH]); belt.push([S.zDeck, Math.min(S.deckH - .03, S.beltR + .02)], [L, S.tailH - .03]); }
  const tw = [[0, S.noseW - .1], [nr, W2 - .1], [S.zCowl, S.cowlW], [S.zRoofF, S.roofW], [lerp(S.zRoofF, S.zRoofR, .5), S.roofW + .012], [S.zRoofR, S.roofW], [S.zDeck, S.deckW], [L - tr, W2 - .1], [L, S.tailW - .1]];
  const half = [[0, S.noseW], [nr * .2, lerp(S.noseW, W2, .5)], [nr * .5, lerp(S.noseW, W2, .84)], [nr, W2 - .008], [L * .5, W2], [L - tr, W2 - .008], [L - tr * .5, lerp(S.tailW, W2, .84)], [L - tr * .2, lerp(S.tailW, W2, .5)], [L, S.tailW]];
  const bot = [[0, S.fl], [.28, S.cl + .06], [.55, S.cl], [L - .55, S.cl], [L - .26, S.cl + .07], [L, S.rl]];
  return { top: monoF(top), belt: monoF(belt), tw: monoF(tw), half: monoF(half), bot: monoF(bot) };
}
// texture v of the 14 section columns: 0 under-centre .. 7 belt .. 10 roof edge .. 13 top centre
const CAR_V = [0, .05, .09, .14, .29, .42, .47, .5, .61, .71, .75, .8, .9, 1];
function carSec(P, S, z) {
  const T = P.top(z), w = P.half(z), Y0b = P.bot(z), B = Math.min(P.belt(z), T - .012);
  let Y0 = Y0b; const R = S.wr + (S.gap || .04);
  for (const za of S.ax) { const dz = z - za; if (Math.abs(dz) < R) Y0 = Math.max(Y0, S.wr + Math.sqrt(R * R - dz * dz)); }
  Y0 = Math.min(Y0, B - .1);
  const tw = Math.min(P.tw(z), w - .06), cr = clamp((T - B) * .1, .01, .04) * (S.bev || 1), Te = T - cr, xb = w - .045, gb = T - B > .2 ? .014 : .004;
  const p = [[0, Y0 + .02], [Math.max(.05, w - .12), Y0], [w - .03, Y0 + .025], [w, Y0 + .09], [w + .012, Math.max(Y0b + (B - Y0b) * .42, Y0 + .12)], [w + .008, Math.max(Y0b + (B - Y0b) * .8, Y0 + .16)], [w - .012, B - Math.min(.035, (B - Y0) * .1)], [xb, B],
    [lerp(xb, tw, .5) + gb, B + (Te - B) * .5], [lerp(xb, tw, .93), B + (Te - B) * .9], [tw, Te], [tw - Math.min(.06, tw * .12) * (S.bev || 1), Te + (T - Te) * .55], [tw * .5, T - (S.crown ?? .03) * .35], [0, T]];
  for (let i = 1; i <= 6; i++) p[i][1] = Math.min(p[i][1], B - (7 - i) * .006);
  for (let i = 1; i <= 7; i++) p[i][1] = Math.max(p[i][1], p[i - 1][1] + .003);
  return p;
}
function carStations(S) {
  const L = S.L, zs = new Set(), add = z => { if (z >= 0 && z <= L) zs.add(Math.round(z * 1000) / 1000); };
  for (let z = 0; z <= L; z += .085) add(z);
  [0, .015, .04, .075, .12, .18, .25, L - .25, L - .18, L - .12, L - .075, L - .04, L - .015, L].forEach(add);
  const R = S.wr + (S.gap || .04);
  for (const za of S.ax) { add(za - R - .004); add(za - R + .004); add(za + R - .004); add(za + R + .004); for (let a = -R + .03; a < R; a += .05) add(za + a); }
  [S.zCowl, S.zRoofF, S.zRoofR, S.zDeck].forEach(z => { add(z - .02); add(z); add(z + .02); });
  return [...zs].sort((a, b) => a - b);
}
// body mesh: three creased bands per side (body, glass, top) plus flat front / rear faces mapped to the lower half of the atlas
function carBodyGeo(S, P, off) {
  const L = S.L, zs = carStations(S), secs = zs.map(z => carSec(P, S, z));
  const pos = [], uv = [], idx = [];
  for (const side of [1, -1]) for (const [c0, c1] of [[0, 7], [7, 10], [10, 13]]) {
    const base = pos.length / 3, nc = c1 - c0 + 1;
    zs.forEach((z, i) => { for (let j = c0; j <= c1; j++) { const q = secs[i][j]; pos.push(side * q[0], q[1], z - off); uv.push(z / L, .5 + .5 * CAR_V[j]); } });
    for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < nc - 1; j++) { const a = base + i * nc + j, b = a + nc, c = a + 1, d = b + 1; if (side > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal.array; for (let i = 0; i < pos.length / 3; i++) if (Math.abs(pos[i * 3]) < 1e-5) { N[i * 3] = 0; const l = Math.hypot(N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l; }
  const parts = [g], caps = {};
  for (const [si, front] of [[0, true], [zs.length - 1, false]]) {
    const s = secs[si], z = zs[si] - off, xm = Math.max(...s.map(q => q[0])), y0 = s[1][1], y1 = s[13][1], cx0 = front ? 256 : 768;
    const ring = []; for (let j = 0; j <= 13; j++) ring.push(s[j]); for (let j = 12; j >= 1; j--) ring.push([-s[j][0], s[j][1]]);
    const toUV = (x, y) => [(cx0 + x / xm * 250) / 1024, 1 - (478 - (y - y0) / (y1 - y0) * 218) / 512];
    const cp = [], cu = [], cn = [], ci = [], cy = (y0 + y1) / 2;
    [[0, cy], ...ring].forEach(([x, y]) => { cp.push(x, y, z); cu.push(...toUV(x, y)); cn.push(0, 0, front ? -1 : 1); });
    for (let k = 0; k < ring.length; k++) { const a = 1 + k, b = 1 + (k + 1) % ring.length; if (front) ci.push(0, b, a); else ci.push(0, a, b); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setAttribute('normal', new THREE.Float32BufferAttribute(cn, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2)); cg.setIndex(ci); parts.push(cg);
    caps[front ? 'f' : 'r'] = { s, xm, y0, y1, z };
  }
  return { parts, caps, secs, zs };
}
// swatches (bottom strip of the atlas) let extra parts share the body material
const CAR_SW = { paint: 0, black: 1, gblk: 2, chrome: 3, glass: 4, dark: 5, lamph: 6, refl: 7, drl: 8, lens: 9, led: 10, amber: 11, roof: 12, rail: 13, deck: 14, paintd: 15, caliper: 16, mirror: 17, white: 18 };
function geoSw(g, k, m) {
  g = g.index ? g.toNonIndexed() : g.clone(); if (m) g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count, u = new Float32Array(n * 2), a = (CAR_SW[k] * 32 + 16) / 1024, b = 1 - 496 / 512;
  for (let i = 0; i < n; i++) { u[i * 2] = a; u[i * 2 + 1] = b; }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g;
}
function mergeUV(gs) {
  let n = 0; gs = gs.map(g => { g = g.index ? g.toNonIndexed() : g; n += g.attributes.position.count; return g; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
  for (const g of gs) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('uv', new THREE.BufferAttribute(U, 2)); r.computeBoundingSphere(); return r;
}
// paints colour, roughness/metal (G/B) and emissive canvases together, in 1024x512 atlas units
function carPaint(S, B, res) {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const cv = [mk(res, res / 2), mk(res / 2, res / 4), mk(res / 2, res / 4)], X = cv.map(c => c.getContext('2d'));
  X[0].scale(res / 1024, res / 1024); X[1].scale(res / 2048, res / 2048); X[2].scale(res / 2048, res / 2048);
  const orm = M => `rgb(${Math.round((M.cc || 0) * 255)},${Math.round(M.r * 255)},${Math.round(M.m * 255)})`;
  const fill = (path, M) => X.forEach((x, k) => { x.beginPath(); path(x); x.fillStyle = k === 0 ? M.c : k === 1 ? orm(M) : (M.e || '#000'); x.fill(); });
  const line = (path, M, lw, mapOnly) => X.forEach((x, k) => { if (mapOnly && k) return; x.beginPath(); path(x); x.lineWidth = lw; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = k === 0 ? M.c : k === 1 ? orm(M) : (M.e || '#000'); x.stroke(); });
  const L = S.L, zx = z => z / L * 1024, vy = v => (1 - v) * 256;
  const rr = (x, x0, y0, w, h, r) => { if (w < 0) { x0 += w; w = -w; } if (h < 0) { y0 += h; h = -h; } r = Math.min(r, w / 2, h / 2); x.moveTo(x0 + r, y0); x.arcTo(x0 + w, y0, x0 + w, y0 + h, r); x.arcTo(x0 + w, y0 + h, x0, y0 + h, r); x.arcTo(x0, y0 + h, x0, y0, r); x.arcTo(x0, y0, x0 + w, y0, r); x.closePath(); };
  const rB = (z0, z1, v0, v1, r = 0) => x => rr(x, zx(z0), vy(v1), zx(z1) - zx(z0), vy(v0) - vy(v1), r);
  const pB = (pts, close) => x => { pts.forEach(([z, v], i) => i ? x.lineTo(zx(z), vy(v)) : x.moveTo(zx(z), vy(v))); if (close) x.closePath(); };
  const cXY = (f, a, b) => [(f ? 256 : 768) + a * 250, 478 - b * 218];
  const pC = (f, pts, one) => x => { for (const sg of one ? [1] : [1, -1]) { pts.forEach(([a, b], i) => { const [px, py] = cXY(f, sg * a, b); i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath(); } };
  const rC = (f, a0, a1, b0, b1, r = 0, one) => x => { for (const sg of one ? [1] : [1, -1]) { const [px0, py0] = cXY(f, sg * a0, b1), [px1, py1] = cXY(f, sg * a1, b0); rr(x, px0, py0, px1 - px0, py1 - py0, r); } };
  const eC = (f, a, b, ra, rb, one) => x => { for (const sg of one ? [1] : [1, -1]) { const [px, py] = cXY(f, sg * a, b); x.moveTo(px + ra * 250, py); x.ellipse(px, py, ra * 250, rb * 218, 0, 0, Math.PI * 2); } };
  // where a body column meets the flat face, in face units
  const edge = (f, v) => { const c = B.caps[f ? 'f' : 'r'], s = c.s; let j = 0; while (j < 12 && CAR_V[j + 1] < v) j++; const t = clamp((v - CAR_V[j]) / (CAR_V[j + 1] - CAR_V[j]), 0, 1); return [lerp(s[j][0], s[j + 1][0], t) / c.xm, (lerp(s[j][1], s[j + 1][1], t) - c.y0) / (c.y1 - c.y0)]; };
  const gg = X[0].createLinearGradient(0, 0, 0, 128); [[0, '#2a3d47'], [.2, '#142027'], [.4, '#090e12'], [.585, '#33454f'], [.75, '#18242b'], [1, '#05080a']].forEach(([o, c]) => gg.addColorStop(o, c));
  const M = { paint: { c: S.paint, r: Math.max(.34, S.rough ?? .2), m: Math.min(.38, S.metal ?? .45), cc: 1 }, black: { c: '#0e0e0f', r: .62, m: 0 }, gblk: { c: '#070708', r: .1, m: .15 }, chrome: { c: '#e2e6ea', r: .07, m: 1 }, glass: { c: gg, r: .03, m: .1 }, dark: { c: '#121314', r: .85, m: 0 },
    lamph: { c: '#16181c', r: .05, m: .5 }, refl: { c: '#d3d9e0', r: .1, m: .95 }, drl: { c: '#f6f9ff', r: .05, m: 0, e: '#ffffff' }, lens: { c: '#6e0408', r: .05, m: .1, e: '#300000' }, led: { c: '#ff3a26', r: .05, m: 0, e: '#ff2414' }, amber: { c: '#e68510', r: .06, m: .1, e: '#140900' },
    roof: { c: S.roofCol || S.paint, r: .14, m: .3, cc: 1 }, rail: { c: '#a3a9b0', r: .28, m: .85 }, deck: { c: '#3a3631', r: .75, m: .1 }, paintd: { c: S.paintD || S.paint, r: .32, m: .3, cc: .5 }, caliper: { c: '#ffffff', r: .3, m: .2 }, mirror: { c: '#aeb7c1', r: .02, m: 1 }, white: { c: '#e9ebee', r: .06, m: 0 },
    seam: { c: 'rgba(0,0,0,.6)', r: .4, m: 0 }, seamL: { c: 'rgba(255,255,255,.16)', r: .4, m: 0 }, grille: { c: '#08090a', r: .45, m: .2 } };
  const sm = (pts, w = 2.2) => { line(pB(pts), M.seam, w, true); };
  fill(x => x.rect(0, 0, 1024, 512), M.paint);
  { const x = X[0], g = x.createLinearGradient(0, vy(.36), 0, vy(.08)); g.addColorStop(0, 'rgba(30,24,18,0)'); g.addColorStop(1, 'rgba(30,24,18,.42)'); x.fillStyle = g; x.fillRect(0, vy(.36), 1024, vy(.08) - vy(.36));
    const h = x.createLinearGradient(0, vy(.47), 0, vy(.42)); h.addColorStop(0, 'rgba(255,255,255,0)'); h.addColorStop(.5, 'rgba(255,255,255,.13)'); h.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = h; x.fillRect(0, vy(.47), 1024, vy(.42) - vy(.47)); }
  Object.entries(CAR_SW).forEach(([k, i]) => fill(x => x.rect(i * 32, 480, 32, 32), M[k] || M.paint));
  // ---- body sides
  fill(rB(0, L, 0, .095), M.dark);
  const R = S.wr + (S.gap || .04);
  if (S.clad) {
    fill(rB(0, L, .09, .2), M.black);
    for (const za of S.ax) fill(x => { x.moveTo(zx(za - R - .1), vy(.09)); x.lineTo(zx(za - R - .1), vy(.24)); x.bezierCurveTo(zx(za - R * .6), vy(.42), zx(za + R * .6), vy(.42), zx(za + R + .1), vy(.24)); x.lineTo(zx(za + R + .1), vy(.09)); x.closePath(); }, M.black);
    fill(rB(0, .5, .09, .3, 6), M.black); fill(rB(L - .42, L, .09, .28, 6), M.black);
  } else { line(pB([[.5, .11], [L - .45, .11]]), M.seam, 1.6, true); }
  const sd = S.side || [];
  sd.forEach(([z0, z1], i) => fill(i === sd.length - 1 && S.dloRise ? pB([[z0, .5], [z1 - .05, .5 + S.dloRise * .8], [z1, .5 + S.dloRise], [z1, .705], [z0, .705]], true) : rB(z0, z1, .5, .705, 6), M.glass));
  if (S.dloRise) { const z0 = sd[sd.length - 1][0], z1 = sd[sd.length - 1][1]; fill(pB([[z0, .488], [z1, .488 + S.dloRise], [z1, .5 + S.dloRise], [z0, .5]], true), S.chromeBelt ? M.chrome : M.black); }
  for (let i = 0; i < sd.length - 1; i++) fill(rB(sd[i][1] - .004, sd[i + 1][0] + .004, .49, .72), S.bPillar === 'paint' ? M.paint : M.gblk);
  if (sd.length) { fill(rB(sd[0][0], sd[sd.length - 1][1], .488, .503), S.chromeBelt ? M.chrome : M.black); if (S.chromeFrame) fill(rB(sd[0][0], sd[sd.length - 1][1], .704, .714), M.chrome); }
  // windscreen, cowl, wipers
  fill(rB(S.zCowl, S.zRoofF, .8, 1), M.glass); fill(rB(S.zCowl, S.zRoofF, .8, .826), M.gblk); fill(rB(S.zCowl, S.zCowl + .035, .8, 1), M.gblk);
  if (S.zCowl > .4) fill(rB(S.zCowl - .075, S.zCowl + .004, .76, 1), M.black);
  line(pB([[S.zCowl + .035, .83], [S.zCowl + .09, .985]]), M.black, 4);
  const rw = S.rear === 'cab' ? null : [S.zRoofR, S.zDeck];
  if (S.roofCol) { fill(rB(S.zRoofF - .012, rw ? rw[0] + .012 : L, .7, 1), M.roof); fill(rB(S.zCowl, rw ? rw[1] : L, .705, .8), M.roof); }
  if (rw) { fill(rB(rw[0], rw[1], .8, 1), M.glass); fill(rB(rw[0], rw[1], .8, .826), M.gblk); fill(rB(rw[0], rw[0] + .03, .8, 1), M.gblk); fill(rB(rw[1] - .03, rw[1], .8, 1), M.gblk); if (S.rear !== 'bed') fill(rB(rw[0] + .008, rw[0] + .028, .955, 1), M.lens); if (S.rear === 'hatch') line(pB([[rw[1] - .05, .985], [rw[1] - .14, .86]]), M.black, 4); }
  if (S.sunroof) fill(rB(S.zRoofF + .22, S.zRoofF + .82, .845, 1, 5), M.glass);
  if (S.rear === 'bed') fill(rB(S.zDeck + .02, L, .5, 1), M.deck);
  if (S.tonneau) { fill(rB(S.zDeck + .02, L - .01, .72, 1), M.black); line(pB([[S.zDeck + .02, .755], [L - .01, .755]]), M.seamL, 2, true); }
  // shut lines, handles, repeaters
  (S.seams || []).forEach(z => sm([[z, .11], [z, .5]]));
  (S.handles || []).forEach(z => { fill(rB(z - .14, z, .425, .452, 3), S.chromeHandle ? M.chrome : M.paintd); line(pB([[z - .14, .421], [z, .421]]), M.seam, 1.4, true); });
  if (S.zCowl > .4) { sm([[S.lamp.len * .85, .605], [S.zCowl - .08, .63]]); sm([[.13, .64], [.13, 1]], 1.8); }
  if (S.rear === 'notch') { sm([[rw[1] + .03, .6], [L - .08, .6]]); sm([[rw[1] + .03, .6], [rw[1] + .03, 1]]); }
  if (S.rear === 'hatch') { sm([[L - .14, .2], [L - .14, .7]]); sm([[rw[0] - .02, .74], [rw[0] - .02, 1]]); }
  fill(rB(S.ax[0] + R + .12, S.ax[0] + R + .19, .44, .462, 3), M.amber);
  // headlamps (wrap-around part)
  const Lm = S.lamp;
  if (Lm.len > .02) {
    const z1 = Lm.len, v0 = Lm.v0, v1 = Lm.v1, sw = Lm.kind === 'swept' || Lm.kind === 'slim';
    fill(pB(sw ? [[0, v0], [z1 * .5, v0 + (v1 - v0) * .3], [z1, v1 - .02], [z1, v1], [0, v1]] : [[0, v0], [z1, v0], [z1, v1], [0, v1]], true), M.lamph);
    if (Lm.kind === 'round') fill(x => { x.ellipse(zx(z1 * .4), vy((v0 + v1) / 2), zx(z1 * .38), (vy(v0) - vy(v1)) * .42, 0, 0, Math.PI * 2); }, M.refl);
    else fill(rB(.012, z1 * .42, v0 + (v1 - v0) * .3, v1 - (v1 - v0) * .12, 6), M.refl);
    line(pB(sw ? [[.012, v0 + .014], [z1 * .5, v0 + (v1 - v0) * .3 + .012], [z1 * .92, v1 - .025]] : [[.012, v0 + .012], [z1 * .9, v0 + .012]]), M.drl, Lm.kind === 'slim' ? 5 : 3.5);
    fill(rB(z1 * .72, z1 * .95, v1 - (v1 - v0) * .45, v1 - .006, 2), M.amber);
  }
  const Tl = S.tail;
  if (Tl && Tl.len > .02) {
    const z0 = L - Tl.len;
    fill(pB(Tl.kind === 'wrap' ? [[L, Tl.v0], [z0 + Tl.len * .35, Tl.v0 + (Tl.v1 - Tl.v0) * .3], [z0, Tl.v1 - .012], [z0, Tl.v1], [L, Tl.v1]] : [[L, Tl.v0], [z0, Tl.v0], [z0, Tl.v1], [L, Tl.v1]], true), M.lens);
    line(pB([[L - .012, Tl.v0 + (Tl.v1 - Tl.v0) * .5], [z0 + .05, Tl.v0 + (Tl.v1 - Tl.v0) * .72]]), M.led, 3.5);
    fill(rB(L - Tl.len * .45, L - .01, Tl.v0 + .005, Tl.v0 + (Tl.v1 - Tl.v0) * .3), M.white);
  }
  // ---- front face
  const F = true, Rr = false;
  fill(pC(F, [[0, -.02], [1.05, -.02], [1.05, .085], [0, .085]]), M.black);
  const gi = S.grille || {}, ik = S.intake;
  if (ik) { fill(pC(F, [[0, ik.b0], [ik.a, ik.b0], [ik.a * .93, ik.b1], [0, ik.b1]]), M.grille); if (ik.side) fill(pC(F, [[.74, .1], [.95, .12], [.93, .34], [.78, .3]]), M.grille); }
  const grillePath = gi.k === 'big' || gi.k === 'bold' ? rC(F, -gi.a, gi.a, gi.b0, gi.b1, 14, true) : gi.k === 'hex' ? pC(F, [[0, gi.b0], [gi.a, gi.b0 + .04], [gi.a * .92, gi.b1], [0, gi.b1]]) : gi.k === 'smile' ? pC(F, [[0, gi.b0], [gi.a * .8, gi.b0], [gi.a, gi.b1], [0, gi.b1 - .04]]) : rC(F, -gi.a, gi.a, gi.b0, gi.b1, 10, true);
  if (gi.k && gi.k !== 'flat') {
    fill(grillePath, M.grille);
    // mesh / bars inside the grille (colour only)
    const x = X[0]; x.save(); x.beginPath(); grillePath(x); x.clip();
    if (gi.k === 'hex' || gi.k === 'smile') { x.fillStyle = '#26282c'; for (let yy = 0; yy < 240; yy += 9) for (let xx = 0; xx < 512; xx += 11) { x.beginPath(); x.arc(xx + ((yy / 9) % 2) * 5.5, 256 + yy, 2.6, 0, 7); x.fill(); } }
    else if (gi.k === 'slats') { x.fillStyle = '#3a3c40'; for (let yy = 0; yy < 240; yy += 8) x.fillRect(0, 256 + yy, 512, 3); }
    else { const nb = gi.k === 'bars' ? 3 : 4; for (let i = 0; i < nb; i++) { const b = lerp(gi.b0, gi.b1, (i + .7) / (nb + .4)), [, py] = cXY(F, 0, b); x.fillStyle = gi.k === 'bold' ? '#1a1b1e' : '#c9ced4'; x.fillRect(0, py - (gi.k === 'bars' ? 3 : 6), 512, gi.k === 'bars' ? 6 : 12); } }
    x.restore();
    // chrome bars are real chrome in the roughness / metal layer too
    if (gi.k === 'big' || gi.k === 'bars') { const y = X[1]; y.save(); y.beginPath(); grillePath(y); y.clip(); y.fillStyle = orm(M.chrome); const nb = gi.k === 'bars' ? 3 : 4; for (let i = 0; i < nb; i++) { const b = lerp(gi.b0, gi.b1, (i + .7) / (nb + .4)), [, py] = cXY(F, 0, b); y.fillRect(0, py - (gi.k === 'bars' ? 3 : 6), 512, gi.k === 'bars' ? 6 : 12); } y.restore(); }
    if (gi.k === 'bars' || gi.k === 'big' || gi.frame || gi.k === 'bold') line(grillePath, M.chrome, gi.k === 'big' ? 9 : gi.k === 'bold' ? 8 : 4);
  }
  if (gi.slot) fill(rC(F, -gi.slot, gi.slot, .64, .73, 8, true), M.grille);
  if (S.skid) fill(pC(F, [[0, .015], [.42, .015], [.36, .1], [0, .1]]), M.rail);
  if (S.fbar) fill(rC(F, -S.lamp.inner - .02, S.lamp.inner + .02, S.fbar - .018, S.fbar + .018, 4, true), M.chrome);
  if (S.splitter) fill(pC(F, [[0, -.02], [.98, -.02], [.95, .03], [0, .03]]), M.gblk);
  if (S.fog) { fill(eC(F, .78, .2, .07, .07), M.black); fill(eC(F, .78, .2, .045, .05), M.refl); }
  // face part of the headlamps
  if (Lm.kind !== 'none') {
    const eT = edge(F, Lm.v1), eB = edge(F, Lm.v0), ai = Lm.inner;
    let lp;
    if (Lm.kind === 'round') lp = eC(F, (ai + eT[0]) / 2 + .03, (eT[1] + eB[1]) / 2, (eT[0] - ai) / 2 + .02, (eT[1] - eB[1]) / 2 + .02);
    else if (Lm.kind === 'rect' || Lm.kind === 'box') lp = rC(F, ai, Math.max(eT[0], eB[0]) + .02, eB[1], eT[1], Lm.kind === 'box' ? 10 : 4);
    else lp = pC(F, [[eT[0] + .02, eT[1] + .01], [ai, eT[1] - .015], [ai + .04, eB[1] + (eT[1] - eB[1]) * .45], [eB[0] + .02, eB[1]]]);
    fill(lp, M.lamph);
    const pa = lerp(ai, eT[0], .3), pb = lerp(eB[1], eT[1], .55);
    if (Lm.kind === 'round' || Lm.kind === 'rect') { fill(eC(F, lerp(ai, eT[0], .45), pb, .085, .085), M.refl); fill(eC(F, lerp(ai, eT[0], .45), pb, .03, .03), M.white); }
    else { fill(eC(F, pa, pb, .055, .06), M.refl); fill(eC(F, lerp(ai, eT[0], .65), pb, .05, .055), M.refl); }
    line(Lm.kind === 'slim' ? pC(F, [[ai + .02, eT[1] - .04], [eT[0], eT[1] - .02], [eT[0], eB[1] + .03]]) : pC(F, [[ai + .04, eB[1] + .04], [eB[0], eB[1] + .03]]), M.drl, Lm.kind === 'slim' ? 6 : 4);
    if (Lm.kind === 'box') line(rC(F, ai, Math.max(eT[0], eB[0]) + .02, eB[1], eT[1], 10, true), M.chrome, 4);
  }
  // number plate recess
  fill(rC(F, -.3, .3, S.fplateB - .085, S.fplateB + .085, 6, true), M.black);
  // ---- rear face
  fill(pC(Rr, [[0, -.02], [1.05, -.02], [1.05, .13], [0, .13]]), S.rear === 'bed' ? M.paint : M.black);
  if (S.diffuser) { const x = X[0]; for (let i = -3; i <= 3; i++) { const [px, py] = cXY(Rr, i * .12, .12); x.fillStyle = '#26272a'; x.fillRect(px - 2, py, 4, 26); } }
  fill(eC(Rr, .84, .2, .05, .022), M.lens);
  if (S.rear === 'cab') { fill(rC(Rr, -.62, .62, .64, .9, 10, true), M.glass); }
  if (S.rear === 'bed') { line(rC(Rr, -.93, .93, .16, .97, 4, true), M.seam, 2.4, true); fill(rC(Rr, -.13, .13, .82, .89, 4, true), M.black); }
  if (S.rear === 'notch') line(pC(Rr, [[0, .64], [.88, .64], [.92, 1.02]], true), M.seam, 2.2, true);
  if (S.rear === 'hatch') line(pC(Rr, [[0, .3], [.8, .3], [.86, 1.02]], true), M.seam, 2.2, true);
  if (Tl) {
    const eT = edge(Rr, Tl.v1), eB = edge(Rr, Tl.v0), ai = Tl.inner;
    const tp = Tl.kind === 'vert' ? rC(Rr, ai, 1.02, eB[1], eT[1], 6) : Tl.kind === 'small' ? rC(Rr, ai, Math.max(eT[0], eB[0]) + .02, eB[1], eT[1], 3) : pC(Rr, [[eT[0] + .02, eT[1] + .01], [ai, eT[1] - .01], [ai + .05, eB[1] + .02], [eB[0] + .02, eB[1]]]);
    fill(tp, M.lens);
    if (Tl.bar) fill(rC(Rr, -ai - .02, ai + .02, eT[1] - .055, eT[1] - .02, 3, true), M.lens);
    line(Tl.kind === 'vert' ? pC(Rr, [[ai + .06, eB[1] + .06], [ai + .06, eT[1] - .06]]) : pC(Rr, [[ai + .05, (eT[1] + eB[1]) / 2], [eT[0], (eT[1] + eB[1]) / 2 + .02]]), M.led, 4);
    fill(rC(Rr, ai + .06, ai + .2, eB[1] + .02, eB[1] + (eT[1] - eB[1]) * .35, 2), M.white);
  }
  if (S.chromeTail) fill(rC(Rr, -(S.tail.inner), S.tail.inner, S.rplateB + .1, S.rplateB + .13, 2, true), M.chrome);
  fill(rC(Rr, -.3, .3, S.rplateB - .085, S.rplateB + .085, 6, true), M.black);
  return cv;
}
// number plates: our own text only
const CAR_PLATES = ['MUSHTARI', 'MUSHTARI', 'MUSHTARI', 'MUSHTARI', 'MUSHTARI', 'MUSHTARI', 'MUSHTARI', 'MUSHTARI', 'MUSHTARI'];
let plateM = null;
function plateMat() {
  if (plateM) return plateM;
  const tex = (function () {
  const c = document.createElement('canvas'); c.width = 512; c.height = 640; const x = c.getContext('2d');
  CAR_PLATES.forEach((t, i) => {
    const ox = (i % 2) * 256, oy = Math.floor(i / 2) * 128;
    for (const r of [0, 64]) { const y = oy + r; x.fillStyle = '#f4f5f2'; x.fillRect(ox + 2, y + 2, 252, 60); x.strokeStyle = '#111'; x.lineWidth = 3; x.strokeRect(ox + 5, y + 5, 246, 54); x.fillStyle = '#121212'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 34px Arial, sans-serif'; x.fillText(t, ox + 128, y + (t === 'MUSHTARI' ? 32 : 27)); x.font = '700 10px Arial, sans-serif'; if (t !== 'MUSHTARI') x.fillText('MUSHTARI', ox + 128, y + 52); }
  });
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
})();
plateM = new THREE.MeshStandardMaterial({ map: tex, color: new THREE.Color(.62, .62, .62), roughness: .55, metalness: 0, envMapIntensity: .5 }); return plateM;
}
// a player's own number plate: the same atlas layout with the custom text in every slot (one material per text)
const plateMats = {};
function plateMatText(t) {
  t = String(t || '').toUpperCase().slice(0, 9); if (!t) return plateMat(); if (plateMats[t]) return plateMats[t];
  const c = document.createElement('canvas'); c.width = 512; c.height = 640; const x = c.getContext('2d');
  for (let i = 0; i < 10; i++) { const ox = (i % 2) * 256, oy = Math.floor(i / 2) * 128;
    for (const r of [0, 64]) { const y = oy + r; x.fillStyle = '#f4f5f2'; x.fillRect(ox + 2, y + 2, 252, 60); x.strokeStyle = '#111'; x.lineWidth = 3; x.strokeRect(ox + 5, y + 5, 246, 54); x.fillStyle = '#121212'; x.textAlign = 'center'; x.textBaseline = 'middle';
      let fs = 34; x.font = `800 ${fs}px Arial, sans-serif`; while (x.measureText(t).width > 228 && fs > 16) { fs -= 2; x.font = `800 ${fs}px Arial, sans-serif`; } x.fillText(t, ox + 128, y + (t === 'MUSHTARI' ? 32 : 27)); x.font = '700 10px Arial, sans-serif'; if (t !== 'MUSHTARI') x.fillText('MUSHTARI', ox + 128, y + 51); } }
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
  return plateMats[t] = new THREE.MeshStandardMaterial({ map: tex, color: new THREE.Color(.62, .62, .62), roughness: .55, metalness: 0, envMapIntensity: .5 });
}
function carSetPlate(car, t) { if (car && car.plateMesh) car.plateMesh.material = t ? plateMatText(t) : plateMat(); }
function carPlateGeo(i, rearRow) {
  const g = new THREE.PlaneGeometry(.52, .118), u = g.attributes.uv.array, ox = (i % 2) * 256, oy = Math.floor(i / 2) * 128 + (rearRow ? 64 : 0);
  for (let k = 0; k < u.length; k += 2) { u[k] = (ox + 2 + u[k] * 252) / 512; u[k + 1] = 1 - (oy + 2 + (1 - u[k + 1]) * 60) / 640; }
  return g;
}
// ---- wheels: lathe tyres with sidewalls, spoked rims, brake discs and calipers (instanced, axis along x, unit size)
function lathe(pts, seg) { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); g.rotateZ(-Math.PI / 2); return g; }
const CAR_TK = { lp: .64, mp: .60, hp: .52 };   // rim radius / tyre radius (thick rubber sidewalls)
function carTyreGeo(r0) {
  const sw = [[.975, .4], [.94, .475], [lerp(r0, 1, .55), .525], [r0 + .06, .495], [r0 + .015, .45], [r0, .43]], tc = [.032, .032, .035], sc = [.05, .05, .054];
  const tread = [[.975, -.4], [1, -.31], [1, -.2], [.975, -.19], [.975, -.15], [1, -.14], [1, -.03], [.975, -.02], [.975, .02], [1, .03], [1, .14], [.975, .15], [.975, .19], [1, .2], [1, .31], [.975, .4]];
  return mergeG([[lathe(tread, 30), tc], [lathe(sw, 30), sc], [lathe(sw.map(([a, b]) => [a, -b]).reverse(), 30), sc]]);
}
function carRimGeo(type) {
  const P = [], sil = type === 'alloyB' ? [.13, .135, .15] : [.66, .68, .72], dk = [.03, .03, .033];
  P.push([lathe([[.56, .37], [.6, .4], [.62, .43], [.6, .45], [.57, .445]], 30), type === 'steel' ? [.07, .07, .075] : sil]);
  P.push([lathe([[.575, .37], [.575, -.4]], 24), dk]);
  P.push([new THREE.CircleGeometry(.575, 24).rotateY(Math.PI / 2).translate(-.1, 0, 0), [.06, .06, .065]]);
  if (type === 'steel') {
    P.push([lathe([[.57, .3], [.45, .33], [.25, .36], [.12, .37]], 24), [.05, .05, .055]]);
    P.push([lathe([[.54, .38], [.44, .41], [.22, .435], [.001, .445]], 24), [.7, .72, .75]]);
    for (let k = 0; k < 8; k++) P.push([new THREE.BoxGeometry(.012, .16, .035).translate(0, .33, 0), [.08, .08, .085], M4(.432, 0, 0, k / 8 * Math.PI * 2)]);
  } else {
    const n = type === 'alloyB' ? 10 : type === 'alloyC' ? 6 : 5, wd = type === 'alloyB' ? .045 : type === 'alloyC' ? .11 : type === 'alloyD' ? .04 : .05, twin = type === 'alloyA' || type === 'alloyD';
    for (let k = 0; k < n; k++) for (const o of twin ? (type === 'alloyD' ? [-.15, 0, .15] : [-.085, .085]) : [0]) P.push([new THREE.BoxGeometry(.06, .45, wd).translate(0, .355, 0), sil, M4(.37, 0, 0, k / n * Math.PI * 2 + o)]);
    P.push([new THREE.CylinderGeometry(.16, .18, .1, 18).rotateZ(Math.PI / 2).translate(.36, 0, 0), sil]);
    P.push([new THREE.CylinderGeometry(.075, .075, .03, 16).rotateZ(Math.PI / 2).translate(.415, 0, 0), [.2, .21, .23]]);
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; P.push([new THREE.CylinderGeometry(.018, .018, .03, 6).rotateZ(Math.PI / 2).translate(.415, Math.cos(a) * .115, Math.sin(a) * .115), [.75, .76, .78]]); }
  }
  return mergeG(P);
}
// one wheel set per scene: instanced tyres (3 profiles), rims (5 styles), discs and calipers
const cwQ = new THREE.Quaternion(), cwE = new THREE.Euler(0, 0, 0, 'YXZ'), cwP = new THREE.Vector3(), cwS = new THREE.Vector3(), cwM = new THREE.Matrix4(), cwM2 = new THREE.Matrix4();
const RIMS = ['alloyA', 'alloyB', 'alloyC', 'alloyD', 'steel'];
let wheelGeos = null;
function wheels(scene, n) {
  n = n || 160;
  if (!wheelGeos) {
    wheelGeos = { disc: mergeG([[new THREE.CylinderGeometry(.5, .5, .035, 28).rotateZ(Math.PI / 2).translate(.1, 0, 0), [.34, .34, .36]], [new THREE.CylinderGeometry(.2, .2, .1, 16).rotateZ(Math.PI / 2).translate(.13, 0, 0), [.2, .2, .21]]]),
      cal: mergeG([[new THREE.BoxGeometry(.1, .24, .15), [1, 1, 1], M4(.17, .3, .28, -.75)]]), tyre: {}, rim: {} };
    for (const k in CAR_TK) wheelGeos.tyre[k] = carTyreGeo(CAR_TK[k]);
    RIMS.forEach(t => { wheelGeos.rim[t] = carRimGeo(t); });
  }
  const W = { im: {}, n: {} };
  const mt = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: .9, envMapIntensity: .6 }), mr = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .85, roughness: .28, envMapIntensity: 1.3 }), md = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .7, roughness: .4 });
  const mk = (geo, mat, col) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; if (col) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); if (scene) scene.add(m); return m; };
  for (const k in CAR_TK) W.im['tyre_' + k] = mk(wheelGeos.tyre[k], mt);
  W.im.disc = mk(wheelGeos.disc, md); W.im.cal = mk(wheelGeos.cal, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .3, roughness: .4 }), true);
  RIMS.forEach(t => { W.im[t] = mk(wheelGeos.rim[t], mr); });
  const put = (k, m) => { const im = W.im[k], i = W.n[k]; if (i >= n) return -1; im.setMatrixAt(i, m); W.n[k] = i + 1; return i; };
  W.reset = () => { for (const k in W.im) W.n[k] = 0; };
  // car: a carMake() result; mw: its group's matrixWorld; spin: wheel angle (rad); steer: front wheel yaw (rad)
  W.add = (cm, mw, spin, steer) => {
    for (const w of cm.wheels) {
      const left = w.x < 0, yaw = (w.f ? steer : 0) + (left ? Math.PI : 0), rk = cm.wr * CAR_TK[cm.tk] / .6;
      cwP.set(w.x, cm.wr, w.z); cwS.set(cm.ww, cm.wr, cm.wr);
      cwE.set(left ? spin : -spin, yaw, 0, 'YXZ'); cwQ.setFromEuler(cwE); cwM.compose(cwP, cwQ, cwS); cwM2.multiplyMatrices(mw, cwM);
      put('tyre_' + cm.tk, cwM2); cwS.set(cm.ww, rk, rk); cwM.compose(cwP, cwQ, cwS); cwM2.multiplyMatrices(mw, cwM); put(cm.rim, cwM2);
      cwE.set(0, yaw, 0, 'YXZ'); cwQ.setFromEuler(cwE); cwM.compose(cwP, cwQ, cwS); cwM2.multiplyMatrices(mw, cwM);
      put('disc', cwM2); const ci = put('cal', cwM2); if (ci >= 0) W.im.cal.setColorAt(ci, cm.calCol);
    }
  };
  W.flush = () => { for (const k in W.im) { const im = W.im[k]; im.count = W.n[k]; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } };
  W.reset(); return W;
}
// ---- the 9 designs (metres; z from the front tip)
// body templates for the procedural fallback mesh and the plate / lamp / seat helpers (metres; z from the front tip)
const CAR_BASE = {
  // 4.60 x 1.78 x 1.45, wb 2.70, 205/55 R16: conservative 3-box
  sedan: { L: 4.6, W: 1.78, H: 1.45, wr: .316, tyreW: .205, rimK: 'mp', gap: .035, axF: .93, axR: 3.63, rim: 'alloyA', noseH: .7, hoodF: .8, hoodC: .93, zCowl: 1.5, zRoofF: 2.22, roofH: 1.45, roofDrop: .02, zRoofR: 3.06, zDeck: 3.72, deckH: 1.06, tailH: 1.0, rear: 'notch', wsBow: .64, crown: .04,
    beltF: .9, beltR: 1.02, noseW: .66, tailW: .66, roofW: .6, cowlW: .76, deckW: .72, cl: .16, fl: .26, rl: .36, noseR: .4, tailR: .36, side: [[1.55, 2.46], [2.56, 3.2]], seams: [1.5, 2.51, 3.27], handles: [2.34, 3.13], mirZ: 1.64,
    lamp: { kind: 'swept', len: .46, v0: .46, v1: .67, inner: .3 }, tail: { kind: 'wrap', len: .38, v0: .44, v1: .6, inner: .42 }, grille: { k: 'hex', a: .3, b0: .36, b1: .58, frame: true }, intake: { a: .6, b0: .04, b1: .15 }, fog: true, fbar: .64, warp: { p: .085, e: .035, l: .012, h: .045, pr: .14, er: .05, lr: .015, k: .018 }, fplateB: .26, rplateB: .52, chromeBelt: true, chromeHandle: true, chromeTail: true, fin: true,
    paint: '#ecebe6', metal: .25, rough: .17 },
  // 4.70 x 1.80 x 1.42, wb 2.73, 225/40 R18: low nose, long sloping fastback roof into a short deck
  fast: { L: 4.7, W: 1.8, H: 1.42, wr: .32, tyreW: .225, rimK: 'lp', gap: .03, axF: .97, axR: 3.7, rim: 'alloyB', cal: '#c0141c', noseH: .6, hoodF: .7, hoodC: .88, zCowl: 1.58, zRoofF: 2.32, roofH: 1.42, roofDrop: .05, zRoofR: 3.28, zDeck: 4.22, deckH: 1.0, tailH: .97, rear: 'notch', wsBow: .64, crown: .05,
    beltF: .88, beltR: .99, noseW: .56, tailW: .66, roofW: .6, cowlW: .74, deckW: .72, cl: .13, fl: .21, rl: .33, noseR: .38, tailR: .3, side: [[1.63, 2.52], [2.62, 3.62]], dloRise: .03, seams: [1.58, 2.57, 3.62], handles: [2.4, 3.22], mirZ: 1.72,
    lamp: { kind: 'slim', len: .64, v0: .46, v1: .63, inner: .34 }, tail: { kind: 'wrap', len: .34, v0: .45, v1: .57, inner: .45, bar: true }, grille: { k: 'hex', a: .5, b0: .18, b1: .42, frame: true }, intake: { a: .62, b0: .04, b1: .13, side: true }, fplateB: .3, rplateB: .4, warp: { p: 0.156, e: 0.096, l: .04, h: .03, pr: .18, er: .07, lr: .02, k: .02 }, spoiler: 'lip', exhaust: 2, splitter: true, diffuser: true,
    paint: '#1f4e8c', metal: .7, rough: .14 },
  // 4.50 x 1.85 x 1.70, wb 2.68, 225/60 R18: boxy-modern crossover with cladding and rails
  cross: { L: 4.5, W: 1.85, H: 1.7, wr: .364, tyreW: .225, rimK: 'mp', gap: .045, axF: .93, axR: 3.61, rim: 'alloyA', noseH: .84, hoodF: .96, hoodC: 1.08, zCowl: 1.38, zRoofF: 2.08, roofH: 1.67, roofDrop: .02, zRoofR: 3.82, zDeck: 4.36, deckH: 1.16, tailH: 1.08, rear: 'hatch', crown: .03,
    beltF: 1.08, beltR: 1.16, noseW: .68, tailW: .76, roofW: .7, cowlW: .8, deckW: .7, cl: .2, fl: .38, rl: .45, noseR: .36, tailR: .3, side: [[1.44, 2.38], [2.48, 3.2], [3.28, 3.9]], seams: [1.4, 2.43, 3.24], handles: [2.28, 3.08], mirZ: 1.54,
    lamp: { kind: 'slim', len: .46, v0: .55, v1: .7, inner: .4 }, tail: { kind: 'wrap', len: .3, v0: .5, v1: .66, inner: .5, bar: true }, grille: { k: 'hex', a: .5, b0: .2, b1: .6, frame: true }, intake: { a: .5, b0: .06, b1: .16 }, skid: true, fog: true, warp: { p: 0.117, e: 0.072, l: .03, h: .04, pr: .12, er: .05, lr: .02, k: 0 }, fplateB: .34, rplateB: .45, clad: true, rails: 'black', fin: true, spoiler: 'roof',
    paint: '#5f748e', metal: .55, rough: .19 },
  // 4.95 x 1.98 x 1.92, wb 2.85, 285/60 R18: full-size body-on-frame, tall flat bonnet, upright screen, square shoulders
  suv4: { L: 4.95, W: 1.98, H: 1.92, wr: .4, tyreW: .285, rimK: 'hp', gap: .06, axF: .95, axR: 3.8, rim: 'alloyC', noseH: 1.08, hoodF: 1.19, hoodC: 1.25, zCowl: 1.7, zRoofF: 2.16, roofH: 1.92, roofDrop: .0, zRoofR: 4.8, zDeck: 4.92, deckH: 1.34, tailH: 1.3, rear: 'hatch', wsBow: .52, crown: .03, bev: 1.3,
    beltF: 1.3, beltR: 1.36, noseW: .88, tailW: .9, roofW: .87, cowlW: .91, deckW: .87, cl: .24, fl: .48, rl: .54, noseR: .22, tailR: .16, side: [[1.76, 2.68], [2.78, 3.66], [3.76, 4.68]], seams: [1.7, 2.73, 3.71], handles: [2.58, 3.46], mirZ: 1.84,
    lamp: { kind: 'box', len: .3, v0: .5, v1: .7, inner: .56 }, tail: { kind: 'vert', len: .16, v0: .3, v1: .66, inner: .76 }, grille: { k: 'big', a: .56, b0: .36, b1: .86 }, intake: { a: .5, b0: .06, b1: .2 }, fog: true, fbar: .78, skid: true, warp: { p: 0.065, e: 0.048, l: .04, h: .02, pr: .06, er: .02, lr: .03, k: 0 }, flare: .04, fplateB: .3, rplateB: .55, chromeBelt: true, chromeHandle: true, chromeTail: true, rails: 'chrome', steps: true, spare: true,
    paint: '#c8bc9e', metal: .55, rough: .15 },
  // 5.30 x 1.85 x 1.80, wb 3.08, 265/65 R17: high bonnet, 4 doors, 1.5 m open bed, high clearance
  dcab: { L: 5.3, W: 1.85, H: 1.8, wr: .388, tyreW: .265, rimK: 'hp', gap: .07, axF: .92, axR: 4.0, rim: 'alloyC', noseH: 1.06, hoodF: 1.14, hoodC: 1.21, zCowl: 1.64, zRoofF: 2.24, roofH: 1.8, roofDrop: .01, zRoofR: 3.6, zDeck: 3.74, deckH: 1.22, tailH: 1.18, rear: 'bed', crown: .03, bev: .8,
    beltF: 1.21, beltR: 1.25, noseW: .78, tailW: .88, roofW: .74, cowlW: .8, deckW: .87, cl: .27, fl: .52, rl: .6, noseR: .22, tailR: .08, side: [[1.7, 2.62], [2.72, 3.5]], seams: [1.64, 2.67, 3.55, 3.74], handles: [2.52, 3.36], mirZ: 1.78,
    lamp: { kind: 'box', len: .32, v0: .5, v1: .7, inner: .64 }, tail: null, bedF: .86, grille: { k: 'bold', a: .58, b0: .4, b1: .8 }, intake: { a: .4, b0: .1, b1: .24 }, fog: true, skid: true, warp: { p: 0.065, e: 0.04, l: .03, h: .02, pr: 0, er: 0, lr: 0, k: 0 }, flare: .04, fplateB: .3, rplateB: .3, clad: true, steps: true, sportsBar: true,
    paint: '#4a5058', metal: .6, rough: .18 },
  // 3.40 x 1.47 x 1.50 (shown a touch taller), wb 2.36, 145/80 R13: tall-boy kei box, short bonnet, near-vertical tailgate
  kei: { L: 3.4, W: 1.47, H: 1.56, wr: .28, tyreW: .145, rimK: 'hp', gap: .03, axF: .56, axR: 2.92, rim: 'alloyA', noseH: .74, hoodF: .83, hoodC: .93, zCowl: .8, zRoofF: 1.42, roofH: 1.56, roofDrop: .01, zRoofR: 3.22, zDeck: 3.35, deckH: 1.03, tailH: .97, rear: 'hatch', wsBow: .58, crown: .03, bev: 1.3,
    beltF: .92, beltR: .97, noseW: .55, tailW: .66, roofW: .62, cowlW: .64, deckW: .62, cl: .15, fl: .28, rl: .34, noseR: .26, tailR: .14, side: [[.88, 1.68], [1.78, 2.58], [2.65, 3.13]], seams: [.84, 1.73, 2.61], handles: [1.58, 2.46], mirZ: .98,
    lamp: { kind: 'round', len: .36, v0: .44, v1: .64, inner: .5 }, tail: { kind: 'vert', len: .1, v0: .42, v1: .72, inner: .72 }, grille: { k: 'smile', a: .46, b0: .12, b1: .42, slot: .3 }, warp: { p: 0.098, e: 0.056, l: .02, h: .03, pr: .08, er: .03, lr: .01, k: 0 }, fplateB: .28, rplateB: .45, spoiler: 'roof',
    paint: '#c3161d', metal: .25, rough: .17 },
  // 3.95 x 1.50 x 1.85, cab-over mini loader: flat front, narrow track, small wheels, drop-side bed
  loader: { L: 1.46, Ltot: 3.95, W: 1.5, H: 1.85, wr: .27, tyreW: .145, rimK: 'hp', gap: .04, track: 1.28, axF: .62, axR: 2.78, rim: 'steel', noseH: 1.0, hoodF: 1.02, hoodC: 1.04, zCowl: .1, zRoofF: .5, roofH: 1.85, zRoofR: 1.36, zDeck: 1.46, deckH: 1.78, tailH: 1.77, rear: 'cab', wsBow: .55, crown: .03, bev: 1.8,
    beltF: 1.02, beltR: 1.06, noseW: .64, tailW: .7, roofW: .64, cowlW: .68, deckW: .64, cl: .3, fl: .34, rl: .42, noseR: .2, tailR: .08, side: [[.14, 1.1]], seams: [.07, 1.14], handles: [1.04], mirZ: .12, mirRound: true, bPillar: 'paint',
    lamp: { kind: 'rect', len: .05, v0: .3, v1: .42, inner: .52 }, tail: null, grille: { k: 'slats', a: .3, b0: .62, b1: .8 }, warp: { p: 0.046, e: 0.02, l: 0, h: 0, pr: 0, er: 0, lr: 0, k: 0 }, fplateB: .2, rplateB: .4, deckBed: true,
    paint: '#e9e7df', metal: .1, rough: .3 }
};
// ---- the 9 designs (v3): sizes, axles and wheels match the Blender bodies in carbodies.js / carbodies-lod.js
const CAR_V3 = {
  shaheen: ['sedan', { L: 4.63, W: 1.78, H: 1.44, wr: .317, tyreW: .215, rimK: 'mp', gap: .032, axF: .935, axR: 3.635, track: 1.53, rim: 'alloyA', paint: '#ecebe6' }],
  raftaar: ['fast', { L: 4.68, W: 1.80, H: 1.40, wr: .323, tyreW: .235, rimK: 'mp', gap: .03, axF: .95, axR: 3.685, track: 1.55, rim: 'alloyB', paint: '#1f4e8c' }],
  badshah: ['cross', { L: 4.66, W: 1.865, H: 1.66, wr: .371, tyreW: .235, rimK: 'mp', gap: .035, axF: .92, axR: 3.675, track: 1.62, rim: 'alloyC', paint: '#2b2d33' }],
  dala: ['dcab', { L: 5.33, W: 1.855, H: 1.875, wr: .388, tyreW: .265, rimK: 'hp', gap: .04, axF: .93, axR: 4.015, track: 1.54, rim: 'alloyC', paint: '#e9e7df' }],
  pahalwan: ['suv4', { L: 4.985, W: 1.98, H: 1.925, wr: .40, tyreW: .265, rimK: 'hp', gap: .04, axF: .89, axR: 3.74, track: 1.66, rim: 'alloyC', paint: '#c9ccd0' }],
  bulbul: ['kei', { L: 3.86, W: 1.735, H: 1.445, wr: .31, tyreW: .185, rimK: 'lp', gap: .03, axF: .73, axR: 3.18, track: 1.55, rim: 'alloyA', paint: '#c3161d' }],
  chhotu: ['kei', { L: 3.395, W: 1.475, H: 1.49, wr: .281, tyreW: .145, rimK: 'lp', gap: .03, axF: .58, axR: 2.96, track: 1.30, rim: 'steel', paint: '#d9dadc' }],
  jeeta: ['loader', { L: 1.42, Ltot: 3.395, W: 1.475, H: 1.765, wr: .275, tyreW: .145, rimK: 'mp', gap: .035, axF: .62, axR: 2.46, track: 1.25, rim: 'steel', paint: '#f2f2ee' }],
  police: ['sedan', { L: 4.63, W: 1.78, H: 1.44, wr: .317, tyreW: .215, rimK: 'mp', gap: .032, axF: .935, axR: 3.635, track: 1.53, rim: 'steel', paint: '#f2f2f0', zRoofF: 2.5, zRoofR: 3.3 }]
};
function carAdapt(B, D) {   // template scaled to the new length / height, then the real sizes
  const S = JSON.parse(JSON.stringify(B)), kz = D.L / B.L, kh = D.H / B.H;
  for (const k of ['zCowl', 'zRoofF', 'zRoofR', 'zDeck', 'mirZ']) if (S[k] != null) S[k] *= kz;
  for (const k of ['side', 'seams', 'handles']) if (S[k]) S[k] = JSON.parse(JSON.stringify(S[k]), (kk, v) => typeof v === 'number' ? v * kz : v);
  for (const k of ['noseH', 'hoodF', 'hoodC', 'roofH', 'deckH', 'tailH', 'beltF', 'beltR', 'cl', 'fl', 'rl', 'bedF']) if (S[k] != null) S[k] *= kh;
  if (S.lamp) S.lamp.len *= kz; if (S.tail) S.tail.len *= kz;
  delete S.lift; delete S.cal; delete S.spoiler; delete S.exhaust;
  return Object.assign(S, D);
}
const CAR_SPECS = {}; for (const id in CAR_V3) CAR_SPECS[id] = carAdapt(CAR_BASE[CAR_V3[id][0]], CAR_V3[id][1]);
// build (once per design) the merged body geometry, textures and extra parts
const carDesigns = {};
function carDesign(id, paint, q) {
  q = q || CFG.quality; const key = id + '|' + (paint || '') + '|' + q;
  if (carDesigns[key]) return carDesigns[key];
  const S = paint ? Object.assign({}, CAR_SPECS[id], { paint }) : CAR_SPECS[id], idx = Object.keys(CAR_SPECS).indexOf(id), Lt = S.Ltot || S.L, off = Lt / 2, W2 = S.W / 2;
  S.ax = [S.axF, S.axR].filter(z => z < S.L + S.wr);
  const P = carProf(S), B = carBodyGeo(S, P, off), parts = B.parts.slice(), gz = z => z - off;
  const sec = z => carSec(P, S, z);
  // arch liners (inward facing half rings) and floor pan
  const archR = S.wr + (S.gap || .04) + .006;
  for (const za of [S.axF, S.axR]) for (const sd of [1, -1]) {
    const w = za < S.L ? P.half(za) : W2 - .02, pos = [], n = 14;
    for (let i = 0; i <= n; i++) { const a = -.15 + (Math.PI + .3) * i / n, y = S.wr + Math.sin(a) * archR, z = gz(za) - Math.cos(a) * archR; pos.push([sd * (w - .01), y, z], [sd * (w - .32), y, z]); }
    const g = new THREE.BufferGeometry(), pa = [], ia = []; pos.forEach(p => pa.push(...p));
    for (let i = 0; i < n; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; if (sd > 0) ia.push(a, b, c, b, d, c); else ia.push(a, c, b, b, c, d); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pa, 3)); g.setIndex(ia); g.computeVertexNormals(); parts.push(geoSw(g, 'dark'));
  }
  parts.push(geoSw(new THREE.BoxGeometry(S.W - .36, .05, Math.abs(S.axR - S.axF) - archR * 2 + .1), 'dark', M4(0, S.cl + .03, gz((S.axF + S.axR) / 2))));
  // mirrors
  { const z = S.mirZ, s = sec(z), x0 = s[6][0], y = s[7][1] + .05, col = S.mirRound ? 'black' : (S.mirCol || 'paint');
    for (const sd of [1, -1]) {
      parts.push(geoSw(new THREE.BoxGeometry(.1, .035, .07), 'black', M4(sd * (x0 + .02), y - .015, gz(z) + .02)));
      if (S.mirRound) { parts.push(geoSw(new THREE.CylinderGeometry(.07, .07, .05, 14).rotateX(Math.PI / 2), 'black', M4(sd * (x0 + .1), y + .06, gz(z) + .04))); parts.push(geoSw(new THREE.CircleGeometry(.06, 14), 'mirror', M4(sd * (x0 + .1), y + .06, gz(z) + .066))); }
      else {
        const hg = new THREE.BoxGeometry(.21, .105, .085, 3, 2, 2), hp = hg.attributes.position;
        for (let k = 0; k < hp.count; k++) { const hx = hp.getX(k) / .105, hz = hp.getZ(k); const fr = hz < 0 ? 1 : 0; hp.setY(k, hp.getY(k) * (1 - .25 * fr - .12 * Math.abs(hx) ** 2)); hp.setZ(k, hz * (1 - .35 * Math.abs(hx) ** 3) - fr * .02 * (1 - hx * hx)); hp.setX(k, hp.getX(k) * (hz < 0 ? .92 : 1)); }
        hg.computeVertexNormals();
        parts.push(geoSw(hg, col, M4(sd * (x0 + .14), y + .05, gz(z) + .05, 0, sd * .1, 0)));
        parts.push(geoSw(new THREE.BoxGeometry(.09, .026, .05), 'black', M4(sd * (x0 + .04), y + .02, gz(z) + .045)));
        parts.push(geoSw(new THREE.PlaneGeometry(.18, .082), 'mirror', M4(sd * (x0 + .14), y + .05, gz(z) + .094, 0, sd * .1, 0)));
      }
    } }
  const roofY = S.roofH - (S.roofDrop || 0) * .5;
  if (S.fin) parts.push(geoSw(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), S.roofCol ? 'roof' : 'paint', M4(0, roofY - .02, gz(S.zRoofR - .18), 0, 0, 0, .035, .06, .13)));
  if (S.rails) for (const sd of [1, -1]) { const k = S.rails === 'chrome' ? 'rail' : 'black'; parts.push(geoSw(new THREE.BoxGeometry(.04, .04, S.zRoofR - S.zRoofF - .2), k, M4(sd * (S.roofW - .07), roofY + .05, gz((S.zRoofF + S.zRoofR) / 2)))); for (const z of [S.zRoofF + .12, S.zRoofR - .1]) parts.push(geoSw(new THREE.BoxGeometry(.05, .06, .1), 'black', M4(sd * (S.roofW - .07), roofY + .02, gz(z)))); }
  if (S.spoiler === 'lip') parts.push(geoSw(new THREE.BoxGeometry(1.25, .025, .1), 'gblk', M4(0, S.deckH + .02, gz(S.L - .08), -.25)));
  if (S.spoiler === 'wing') { const y = S.deckH, z = gz(S.L - .2); for (const sd of [1, -1]) parts.push(geoSw(new THREE.BoxGeometry(.035, .2, .12), 'gblk', M4(sd * .5, y + .09, z + .02, -.15))); parts.push(geoSw(new THREE.BoxGeometry(1.52, .03, .28), 'gblk', M4(0, y + .2, z + .03, .1))); for (const sd of [1, -1]) parts.push(geoSw(new THREE.BoxGeometry(.02, .1, .32), 'gblk', M4(sd * .76, y + .19, z + .03))); }
  if (S.spoiler === 'roof') parts.push(geoSw(new THREE.BoxGeometry(S.roofW * 2 - .08, .035, .22), S.roofCol ? 'roof' : 'paint', M4(0, roofY - .04, gz(S.zRoofR + .06), .12)));
  if (S.exhaust) for (const sd of [1, -1]) parts.push(geoSw(new THREE.CylinderGeometry(.045, .045, .12, 12).rotateX(Math.PI / 2), 'chrome', M4(sd * .45, S.rl + .05, gz(S.L) + .02)));
  if (S.steps) for (const sd of [1, -1]) parts.push(geoSw(new THREE.BoxGeometry(.17, .04, S.axR - S.axF - archR * 2 - .1), S.rails === 'chrome' ? 'rail' : 'black', M4(sd * (W2 - .07), S.cl + .1, gz((S.axF + S.axR) / 2))));
  if (S.bumpers) for (const [z, f] of [[0, -1], [S.L, 1]]) { parts.push(geoSw(new THREE.BoxGeometry(S.W - .06, .12, .07), 'black', M4(0, (f < 0 ? S.fl : S.rl) + .07, gz(z) + f * .008 + (f < 0 ? .03 : -.03)))); parts.push(geoSw(new THREE.BoxGeometry(S.W - .08, .025, .075), 'chrome', M4(0, (f < 0 ? S.fl : S.rl) + .1, gz(z) + f * .01 + (f < 0 ? .03 : -.03)))); }
  if (S.gutters) for (const sd of [1, -1]) parts.push(geoSw(new THREE.BoxGeometry(.025, .025, S.zRoofR - S.zRoofF + .1), 'chrome', M4(sd * (S.roofW + .005), S.roofH - .035, gz((S.zRoofF + S.zRoofR) / 2))));
  if (S.sportsBar) { const z = gz(S.zDeck + .28), y = S.deckH; const tube = (a, b) => { const [lg, , lm] = limb(a, b, .035, .035, null, 8); parts.push(geoSw(lg, 'rail', lm)); }; for (const sd of [1, -1]) tube([sd * .8, y, z], [sd * .72, y + .42, z + .1]); tube([-.72, y + .42, z + .1], [.72, y + .42, z + .1]); }
  if (S.spare) { const sg = new THREE.CylinderGeometry(S.wr * .92, S.wr * .92, .2, 22).rotateX(Math.PI / 2); parts.push(geoSw(sg, 'black', M4(0, S.tailH + .12, gz(S.L) + .1))); parts.push(geoSw(new THREE.CylinderGeometry(S.wr * .6, S.wr * .6, .21, 18).rotateX(Math.PI / 2), 'paint', M4(0, S.tailH + .12, gz(S.L) + .1))); }
  if (S.rear === 'bed') {
    const bf = S.bedF || .85, z0 = S.zDeck + .02, zl = S.L - z0, zc = gz(z0 + zl / 2), hh = S.deckH - bf + .04, xw = P.half(z0 + zl / 2) - .035;
    for (const sd of [1, -1]) {
      parts.push(geoSw(new THREE.BoxGeometry(.07, hh, zl), 'paint', M4(sd * xw, bf - .02 + hh / 2, zc)));
      parts.push(geoSw(new THREE.BoxGeometry(.1, .035, zl), 'black', M4(sd * xw, S.deckH + .035, zc)));
      parts.push(geoSw(new THREE.BoxGeometry(.06, .3, .03), 'lens', M4(sd * (xw + .005), S.deckH - .2, gz(S.L) + .004)));
    }
    parts.push(geoSw(new THREE.BoxGeometry(xw * 2 - .07, hh - .02, .06), 'paint', M4(0, bf - .02 + hh / 2, gz(S.L) - .03)));
    parts.push(geoSw(new THREE.BoxGeometry(.3, .05, .02), 'black', M4(0, S.deckH - .1, gz(S.L) + .003)));
    parts.push(geoSw(new THREE.BoxGeometry(xw * 2 - .1, .02, zl - .08), 'deck', M4(0, bf + .005, zc)));
    for (let k = 1; k < 6; k++) parts.push(geoSw(new THREE.BoxGeometry(.04, .025, zl - .1), 'dark', M4(-xw + .05 + k * (xw * 2 - .1) / 6, bf + .015, zc)));
  }
  if (S.rear === 'bed') { parts.push(geoSw(new THREE.BoxGeometry(S.W - .1, .1, .14), 'chrome', M4(0, S.rl + .02, gz(S.L) + .05))); parts.push(geoSw(new THREE.BoxGeometry(.12, .12, .1), 'black', M4(0, S.rl - .06, gz(S.L) + .1))); }
  // the mini pickup's cargo deck
  if (S.deckBed) {
    const z0 = S.L + .05, z1 = Lt - .02, zc = gz((z0 + z1) / 2), zl = z1 - z0, fy = .8;
    parts.push(geoSw(new THREE.BoxGeometry(S.W, .07, zl), 'deck', M4(0, fy - .035, zc)));
    for (const sd of [1, -1]) {
      parts.push(geoSw(new THREE.BoxGeometry(.04, .34, zl), 'paint', M4(sd * (W2 - .02), fy + .17, zc)));
      for (const y of [.08, .2]) parts.push(geoSw(new THREE.BoxGeometry(.046, .03, zl - .04), 'paintd', M4(sd * (W2 - .02), fy + y, zc)));
      for (let z = z0 + .3; z < z1; z += .55) { parts.push(geoSw(new THREE.BoxGeometry(.05, .34, .05), 'black', M4(sd * (W2 - .02), fy + .17, gz(z)))); parts.push(geoSw(new THREE.BoxGeometry(.035, .55, .035), 'rail', M4(sd * (W2 - .03), fy + .62, gz(z)))); }
      for (const y of [.62, .88]) parts.push(geoSw(new THREE.BoxGeometry(.035, .035, zl), 'rail', M4(sd * (W2 - .03), fy + y, zc)));
      parts.push(geoSw(new THREE.BoxGeometry(.08, .16, .5), 'black', M4(sd * (W2 - .15), .5, gz(S.axR))));
      parts.push(geoSw(new THREE.BoxGeometry(.2, .22, .02), 'black', M4(sd * (W2 - .2), .32, gz(S.axR + .38))));
    }
    parts.push(geoSw(new THREE.BoxGeometry(S.W, .36, .04), 'paint', M4(0, fy + .18, gz(z1))));
    parts.push(geoSw(new THREE.BoxGeometry(S.W - .1, .03, .045), 'paintd', M4(0, fy + .12, gz(z1))));
    for (const x of [-W2 + .03, W2 - .03, 0]) parts.push(geoSw(new THREE.BoxGeometry(.035, .9, .035), 'rail', M4(x, fy + .45, gz(z0 + .02))));
    parts.push(geoSw(new THREE.BoxGeometry(S.W, .035, .035), 'rail', M4(0, fy + .88, gz(z0 + .02))));
    for (const sd of [1, -1]) { parts.push(geoSw(new THREE.BoxGeometry(.06, .12, zl + .1), 'black', M4(sd * .4, .62, zc))); parts.push(geoSw(new THREE.BoxGeometry(.16, .1, .05), 'lens', M4(sd * (W2 - .16), fy + .26, gz(z1) + .025))); }
    parts.push(geoSw(new THREE.BoxGeometry(S.W - .2, .1, .08), 'black', M4(0, .5, gz(z1) + .02)));
  }
  const geo = mergeUV(parts);
  // textures
  const res = q === 'low' ? 512 : 1024, cv = carPaint(S, B, res);
  const tx = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = Math.min(4, CFG.maxAniso); return t; };
  const ormT = tx(cv[1]), MC = q === 'low' ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial, mat = new MC({ map: tx(cv[0], true), roughnessMap: ormT, metalnessMap: ormT, emissiveMap: tx(cv[2], true), emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 1.2, roughness: 1, metalness: 1, envMapIntensity: .75 });
  if (mat.isMeshPhysicalMaterial) { mat.clearcoat = 1; mat.clearcoatRoughness = .025; mat.clearcoatMap = ormT; }
  // plates and brake-light strips
  const cf = B.caps.f, cr = B.caps.r, capY = (c, b) => c.y0 + b * (c.y1 - c.y0);
  const plates = [];
  { const g = carPlateGeo(idx, false); g.rotateY(Math.PI); g.translate(0, capY(cf, S.fplateB), cf.z - .006); plates.push(g); }
  if (S.deckBed) { const g = carPlateGeo(idx, true); g.translate(0, .97, gz(Lt) + .025); plates.push(g); }
  else { const g = carPlateGeo(idx, true); g.translate(0, capY(cr, S.rplateB), cr.z + .006); plates.push(g); }
  const plateGeo = mergeUV(plates.map(g => { if (!g.attributes.normal) g.computeVertexNormals(); return g; }));
  const tails = [], Tl = S.tail;
  if (S.deckBed) for (const sd of [1, -1]) tails.push(new THREE.BoxGeometry(.12, .035, .01).translate(sd * (W2 - .16), .8 + .27, gz(Lt) + .048));
  else if (S.rear === 'bed') { const xw = P.half(S.L - .4) - .035; for (const sd of [1, -1]) tails.push(new THREE.BoxGeometry(.035, .2, .01).translate(sd * (xw + .005), S.deckH - .2, gz(S.L) + .022)); }
  else if (Tl) {
    const eT = carEdge(B, false, Tl.v1), eB = carEdge(B, false, Tl.v0), xm = cr.xm;
    for (const sd of [1, -1]) {
      if (Tl.kind === 'vert') tails.push(new THREE.BoxGeometry(.03, (eT[1] - eB[1]) * (cr.y1 - cr.y0) * .7, .01).translate(sd * (Tl.inner + .06) * xm, capY(cr, (eT[1] + eB[1]) / 2), cr.z + .005));
      else tails.push(new THREE.BoxGeometry((eT[0] - Tl.inner) * xm * .75, .024, .01).translate(sd * (Tl.inner + eT[0]) / 2 * xm, capY(cr, (eT[1] + eB[1]) / 2 + .02), cr.z + .005));
    }
  }
  const tailGeo = tails.length ? mergeG(tails.map(g => [g, [1, 1, 1]])) : null;
  const WF = carWarpFn(S);
  if (WF) { carWarpGeo(geo, WF); carWarpGeo(plateGeo, WF); if (tailGeo) carWarpGeo(tailGeo, WF); }
  const wx = S.track ? S.track / 2 : W2 - S.tyreW / 2 - .012;
  const d = { S, geo, mat, plateGeo, tailGeo, wheels: [[-wx, gz(S.axF), 1], [wx, gz(S.axF), 1], [-wx, gz(S.axR), 0], [wx, gz(S.axR), 0]].map(([x, z, f]) => ({ x, z, f })),
    wr: S.wr, ww: S.tyreW, tk: S.rimK || 'mp', rim: S.rim, calCol: S.cal ? lin(S.cal) : new THREE.Color(.09, .09, .1), L: Lt, off,
    tailP: S.deckBed ? [W2 - .16, 1.07, gz(Lt) + .05] : S.rear === 'bed' ? [P.half(S.L - .4) - .03, S.deckH - .2, gz(S.L) + .05] : [(Tl ? (Tl.inner + carEdge(B, false, Tl.v1)[0]) / 2 : .7) * cr.xm, capY(cr, Tl ? (carEdge(B, false, Tl.v1)[1] + carEdge(B, false, Tl.v0)[1]) / 2 : .7), cr.z + .05],
    headP: [(S.lamp.inner + .2) * cf.xm, capY(cf, (carEdge(B, true, S.lamp.v1)[1] + carEdge(B, true, S.lamp.v0)[1]) / 2), cf.z - .03],
    hood: [0, P.top(S.zCowl * .5) + .05, gz(S.zCowl * .5)], roof: S.roofH, eye: [-.36, S.beltF + .32, gz(S.zCowl + .55)] };
  if (WF) for (const k of ['tailP', 'headP']) { const r = WF(...d[k]); d[k] = r; }
  d.lift = S.lift || 0; if (d.lift) for (const k of ['tailP', 'headP', 'hood', 'eye']) d[k][1] += d.lift;
  // high quality: swap in the Blender body when carbodies.js is loaded (falls back to the procedural mesh)
  // v3 Blender bodies: full mesh (carbodies.js) for 'high' / 'med', the light LOD (carbodies-lod.js) for 'low' and for far cars
  const BB = q !== 'low' && window.MushtariCarBodies && window.MushtariCarBodies[id];
  const BL = window.MushtariCarBodiesLod && window.MushtariCarBodiesLod[id];
  const useMeta = H => {   // plates, brake lamps and head lamps where the Blender body has them
    if (!H || !H.plates) return;
    const pl = H.plates.map(p => { const g = carPlateGeo(idx, !p[2]); if (p[2]) g.rotateY(Math.PI); g.translate(0, p[0], p[1] + (p[2] ? -.004 : .004)); if (!g.attributes.normal) g.computeVertexNormals(); return g; });
    d.plateGeo = mergeUV(pl);
    if (H.tp) { d.tailGeo = mergeG([1, -1].map(sd => [new THREE.BoxGeometry(.13, .03, .012).translate(sd * H.tp[0], H.tp[1], H.tp[2] + .004), [1, 1, 1]])); d.tailP = [H.tp[0], H.tp[1], H.tp[2] + .05]; }
    if (H.hp) d.headP = [H.hp[0], H.hp[1], H.hp[2] - .03];
  };
  if (BB) try {
    const r = carBodyDecode(BB), bm = carBodyMats(), mv = mat.clone(); mv.vertexColors = true;
    const gm = mat.clone(); gm.transparent = true; gm.opacity = .97; gm.depthWrite = false; gm.emissiveIntensity = 0; gm.envMapIntensity = .85; gm.color.setRGB(.75, .8, .85); if (gm.isMeshPhysicalMaterial) gm.clearcoat = 0;
    if (r.H.v >= 3) useMeta(r.H);
    else { d.plateGeo = d.plateGeo.clone(); const pp = d.plateGeo.attributes.position; for (let i = 0; i < pp.count; i++) pp.setZ(i, pp.getZ(i) + (pp.getZ(i) < 0 ? -.016 : .016)); }
    d.geo = r.geo; d.mats = r.names.map(nm => nm === 'Body' ? mv : nm === 'Glass' ? gm : bm[nm] || mv); d.bodyMat = mv; d.blender = r.tris;
    if (BL) { const rl = carBodyDecode(BL); rl.geo.clearGroups(); d.lodGeo = rl.geo; d.lodTris = rl.tris; }
  } catch (e) { console.warn('car body', id, e); }
  else if (BL) try {   // low quality: the LOD body as one mesh (paint and dark parts come from the atlas swatches in its uv)
    const r = carBodyDecode(BL); r.geo.clearGroups(); useMeta(r.H);
    const mv = mat.clone(); mv.vertexColors = true; d.geo = r.geo; d.bodyMat = mv; d.mat = mv; d.blender = r.tris;
  } catch (e) { console.warn('car lod', id, e); }
  carDesigns[key] = d; return d;
}
// ---- Blender bodies (carbodies.js: window.MushtariCarBodies[id] = base64 of a compact quantised mesh) ----
// header json + positions u16x3 + normals i8x3 + uv u16x2 + baked AO u8 + indices; groups name the materials
let bodyMats = null;
function carBodyMats() {
  if (bodyMats) return bodyMats;
  const P = THREE.MeshPhysicalMaterial, c = (r, g, b) => new THREE.Color(r, g, b);
  bodyMats = {
    Glass: new P({ color: c(.004, .006, .008), roughness: .02, metalness: .1, transparent: true, opacity: .9, envMapIntensity: .9, depthWrite: false }),
    Frit: new THREE.MeshStandardMaterial({ color: c(.008, .008, .009), roughness: .3, metalness: 0, envMapIntensity: 1.2 }),
    Lens: new P({ color: c(.9, .92, .95), roughness: .02, metalness: 0, transparent: true, opacity: .16, envMapIntensity: 2.2, depthWrite: false, clearcoat: 1, clearcoatRoughness: .01 }),
    LensRed: new P({ color: c(.55, .015, .01), roughness: .03, metalness: 0, transparent: true, opacity: .42, envMapIntensity: 1.8, depthWrite: false, clearcoat: 1, clearcoatRoughness: .02 }),
    Interior: new THREE.MeshStandardMaterial({ color: c(.008, .008, .009), roughness: .95, metalness: 0, vertexColors: true, envMapIntensity: .15 }),
    Trim: new THREE.MeshStandardMaterial({ color: c(.016, .016, .018), roughness: .55, metalness: .1, vertexColors: true }),
    Chrome: new THREE.MeshStandardMaterial({ color: c(.85, .86, .88), roughness: .08, metalness: 1, envMapIntensity: 1.6 }),
    Stripe: new THREE.MeshStandardMaterial({ color: c(.012, .035, .16), roughness: .3, metalness: .3, vertexColors: true })
  };
  for (const m of Object.values(bodyMats)) if (m.transparent) { m.userData.glass = true; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; }
  return bodyMats;
}
function carBodyDecode(b64) {
  const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const dv = new DataView(u8.buffer), hl = dv.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + hl))), n = H.nv;
  let o = 4 + hl; const q = new Uint16Array(u8.buffer.slice(o, o + n * 6)); o += n * 6;
  const nq = new Int8Array(u8.buffer.slice(o, o + n * 3)); o += n * 3;
  const uq = new Uint16Array(u8.buffer.slice(o, o + n * 4)); o += n * 4;
  const aq = u8.subarray(o, o + n); o += n; o += (4 - o % 4) % 4;
  const nIdx = H.groups.reduce((s, g) => s + g.count, 0), idx = H.it === 2 ? new Uint16Array(u8.buffer.slice(o, o + nIdx * 2)) : new Uint32Array(u8.buffer.slice(o, o + nIdx * 4));
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) { pos[i * 3 + k] = H.lo[k] + q[i * 3 + k] / 65535 * H.sc[k]; nor[i * 3 + k] = nq[i * 3 + k] / 127; }
    uv[i * 2] = uq[i * 2] / 65535; uv[i * 2 + 1] = uq[i * 2 + 1] / 65535; const a = Math.pow(aq[i] / 255, 1.25); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = a;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  H.groups.forEach((gr, i) => g.addGroup(gr.start, gr.count, i)); g.computeBoundingSphere();
  return { geo: g, names: H.groups.map(gr => gr.m), tris: nIdx / 3, H };
}
// shape warp shared with the Blender builder (blend/build_car.py): curves the flat front and rear faces
function carWarpFn(S) {
  const w = S.warp; if (!w || CFG.noWarp) return null;
  const L = S.L, Lt = S.Ltot || L, off = Lt / 2, W2 = S.W / 2, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const Lf = .9, Lr = .8, cab = S.rear === 'cab' || S.rear === 'bed';
  return (x, y, z) => {
    const zz = z + off, xn = Math.min(1, Math.abs(x) / W2); let dz = 0, dy = 0;
    const tf = clamp(1 - zz / Lf, 0, 1), wf = tf * tf * (3 - 2 * tf);
    if (wf > 0) { const hn = (y - S.fl) / Math.max(.1, S.noseH - S.fl); dz += wf * (w.p * Math.pow(xn, 2.2) + w.e * sm(.45, 1.1, hn) - w.l * (1 - sm(0, .22, hn))); dy -= wf * w.h * sm(.5, 1.2, hn); }
    if (!cab) { const tr = clamp(1 - (L - zz) / Lr, 0, 1), wr = tr * tr * (3 - 2 * tr);
      if (wr > 0) { const hn = (y - S.rl) / Math.max(.1, S.tailH - S.rl); dz -= wr * (w.pr * Math.pow(xn, 2.2) + w.er * sm(.55, 1.1, hn) - w.lr * (1 - sm(0, .22, hn))); dy += wr * w.k * sm(.85, 1.02, hn) * (S.rear === 'notch' ? 1 : 0); } }
    return [x, y + dy, z + dz];
  };
}
function carWarpGeo(g, f) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, r[0], r[1], r[2]); } p.needsUpdate = true; g.computeBoundingSphere(); }
function carEdge(B, f, v) { const c = B.caps[f ? 'f' : 'r'], s = c.s; let j = 0; while (j < 12 && CAR_V[j + 1] < v) j++; const t = clamp((v - CAR_V[j]) / (CAR_V[j + 1] - CAR_V[j]), 0, 1); return [lerp(s[j][0], s[j + 1][0], t) / c.xm, (lerp(s[j][1], s[j + 1][1], t) - c.y0) / (c.y1 - c.y0)]; }
// one car instance (shares geometry and material with others of the same design / colour / quality)
// opts: { scene, paint: '#rrggbb', quality: 'low' | 'high' }
function carMake(id, opts) {
  opts = opts || {}; const d = carDesign(id, opts.paint, opts.quality), g = new THREE.Group(); g.rotation.order = 'YXZ';
  const body = new THREE.Group(); g.add(body);
  const inner = new THREE.Group(); inner.position.y = d.lift; body.add(inner);
  const bodyMesh = new THREE.Mesh(d.geo, d.mats || d.mat), plateMesh = new THREE.Mesh(d.plateGeo, opts.plate ? plateMatText(opts.plate) : plateMat());
  if (d.lodGeo && opts.lod !== false) {   // far away the light LOD body (one draw call, same paint material) replaces the full one
    const lod = new THREE.LOD(); lod.addLevel(bodyMesh, 0); lod.addLevel(new THREE.Mesh(d.lodGeo, d.bodyMat), CFG.lodDist || 32); inner.add(lod);
  } else inner.add(bodyMesh);
  inner.add(plateMesh);
  const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, .06, .04) });
  if (d.tailGeo) inner.add(new THREE.Mesh(d.tailGeo, tailMat));
  if (opts.scene) opts.scene.add(g);
  return { id, g, body, inner, bodyMesh, plateMesh, paintMat: d.bodyMat || d.mat, tailMat, wheels: d.wheels, wr: d.wr, ww: d.ww, tk: d.tk, rim: d.rim, calCol: d.calCol, tailP: d.tailP, headP: d.headP, hood: d.hood, roof: d.roof, eye: d.eye, L: d.L, W: d.S.W, H: d.S.H, design: d };
}
let aoT = null;
function aoTexture() { if (aoT) return aoT; aoT = (function () { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.filter = 'blur(9px)'; x.fillStyle = '#000'; x.beginPath(); x.moveTo(30, 18); x.arcTo(110, 18, 110, 110, 18); x.arcTo(110, 110, 18, 110, 18); x.arcTo(18, 110, 18, 18, 18); x.arcTo(18, 18, 110, 18, 18); x.fill(); const t = new THREE.CanvasTexture(c); return t; })(); return aoT; }
const aoV = new THREE.Vector3(), aoD = new THREE.Object3D();
// dark footprint plus one blob per tyre; returns the next instance index
function carAOAdd(im, k, cm, mw, x, y, z, yaw, W, L) {
  if (k + 5 > im.instanceMatrix.count) return k;
  aoD.position.set(x, y + .035, z); aoD.rotation.set(0, yaw, 0); aoD.scale.set(W * 1.08, 1, L * 1.02); aoD.updateMatrix(); im.setMatrixAt(k++, aoD.matrix);
  for (const w of cm.wheels) { aoV.set(w.x, 0, w.z).applyMatrix4(mw); aoD.position.set(aoV.x, aoV.y + .04, aoV.z); aoD.scale.set(cm.ww * 2.1, 1, cm.wr * 1.5); aoD.updateMatrix(); im.setMatrixAt(k++, aoD.matrix); }
  return k;
}

// profile data for the offline Blender body builder (stations, cross-sections, spec)
function carDump(id) {
  const S = CAR_SPECS[id]; S.ax = [S.axF, S.axR].filter(z => z < S.L + S.wr);
  const P = carProf(S), L = S.L, set = new Set(carStations(S)), add = z => { if (z >= 0 && z <= L) set.add(Math.round(z * 1000) / 1000); };
  (S.seams || []).forEach(z => { add(z - .006); add(z + .006); });
  (S.side || []).forEach(([a, b]) => { add(a); add(b); add(a - .03); add(b + .03); });
  [S.zCowl, S.zRoofF, S.zRoofR, S.zDeck, S.lamp && S.lamp.len, S.tail && L - S.tail.len, S.mirZ].forEach(z => z != null && add(z));
  const zs = [...set].sort((a, b) => a - b);
  return { id, S, zs, secs: zs.map(z => carSec(P, S, z)), V: CAR_V, half: zs.map(z => P.half(z)), top: zs.map(z => P.top(z)), belt: zs.map(z => P.belt(z)) };
}
window.MushtariCars = {
  version: '3.1', ids: Object.keys(CAR_SPECS), specs: CAR_SPECS, plates: CAR_PLATES, setPlate: carSetPlate, plateMat: plateMatText,
  config(o) { Object.assign(CFG, o || {}); return CFG; },
  design: carDesign, make: carMake, wheels, aoTexture, aoAdd: carAOAdd, _dump: carDump
};
})();
