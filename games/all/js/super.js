'use strict';
/* 14. Super Mushtari: our 2D run-and-jump game (games/super-mushtari), played inside the hub.
   The game itself is super/index.html, a copy of the standalone game with a small hub block at the end. The hub opens it
   in a full-screen iframe (works from file://, no modules) and they talk only with postMessage:
   - game -> hub: {sm:1, a:'exit'} ("Sab games" button on its title screen), {sm:1, a:'back', used} (answer to the
     Android back button), {sm:1, a:'score'|'ready', score} (total of its best level scores, for the menu card).
   - hub -> game: {mg:'back'}, {mg:'pause'}.
   The game is landscape. In the app, MGApp.orient() turns the screen to landscape while it is open. Where that is not
   possible (a phone browser held upright), the iframe is turned 90 degrees so the game still fills the screen and its
   touch buttons keep working. Progress stays in the game's own localStorage key (superMushtari1). */
(() => {
  const SRC = 'super/index.html';
  let wrap = null, fr = null;
  const touchDev = () => ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  function orient(o) { try { if (window.MGApp && MGApp.orient) MGApp.orient(o); } catch (e) {} }
  function layout() {
    if (!wrap) return;
    const w = window.innerWidth, h = window.innerHeight, rot = touchDev() && h > w * 1.05, s = wrap.style;
    if (rot) { s.width = h + 'px'; s.height = w + 'px'; s.transform = `translateX(${w}px) rotate(90deg)`; }
    else { s.width = w + 'px'; s.height = h + 'px'; s.transform = 'none'; }
  }
  function tell(m) { try { if (fr && fr.contentWindow) fr.contentWindow.postMessage(m, '*'); } catch (e) {} }
  function onMsg(e) {
    if (!fr || e.source !== fr.contentWindow) return;
    const d = e.data; if (!d || !d.sm) return;
    if (d.a === 'exit') goMenu();
    else if (d.a === 'back') { if (!d.used) goMenu(); }
    else if ((d.a === 'score' || d.a === 'ready') && +d.score > MG.best('super')) store.set('best_super', Math.round(+d.score));
  }
  function start() {
    stop();
    $('hud').classList.add('hide');
    wrap = document.createElement('div'); wrap.id = 'smwrap';
    wrap.style.cssText = 'position:fixed;left:0;top:0;z-index:2;transform-origin:0 0;background:#1b1430;overflow:hidden';
    fr = document.createElement('iframe'); fr.src = SRC; fr.title = 'Super Mushtari'; fr.setAttribute('allow', 'autoplay');
    fr.style.cssText = 'display:block;width:100%;height:100%;border:0;background:#1b1430';
    fr.onload = () => { try { fr.contentWindow.focus(); } catch (e) {} };
    wrap.appendChild(fr); document.body.appendChild(wrap);
    window.addEventListener('message', onMsg); window.addEventListener('resize', layout);
    orient('land'); layout();
  }
  function stop() {
    window.removeEventListener('message', onMsg); window.removeEventListener('resize', layout);
    if (wrap) { wrap.remove(); orient('port'); }
    wrap = null; fr = null;
  }

  /* ---- menu card preview: Mushtari runs over Karachi rooftops, collecting sitare under the kites (drawn in code) ---- */
  const SKIN = '#c98b5e';
  const circ = (c, col, x, y, r) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const poly = (c, col, p) => { c.fillStyle = col; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
  function star8(c, x, y, r, ri) { c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, d = i % 2 ? ri : r; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.closePath(); }
  function head(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    circ(c, '#201514', -3, 1, 9.2); circ(c, SKIN, 0, 0, 9);
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(4.2, -.8, 2.6, 3, 0, 0, TAU); c.fill(); circ(c, '#1d1410', 5.2, -.4, 1.5);
    c.strokeStyle = '#5a2a1e'; c.lineWidth = 1.3; c.beginPath(); c.arc(3.6, 3.2, 3.2, .25, 2.4); c.stroke();
    circ(c, 'rgba(235,110,110,.45)', 1, 3.5, 1.8);
    c.fillStyle = '#5b2a86'; c.beginPath(); c.moveTo(-9.6, -4); c.quadraticCurveTo(-9.5, -13.5, 0, -13.5); c.quadraticCurveTo(9.5, -13.5, 9.6, -4); c.closePath(); c.fill();
    c.fillStyle = '#f6c945'; c.fillRect(-9.8, -6.2, 19.6, 3); circ(c, '#bfe8ff', 0, -9.5, 1.6);
    c.restore();
  }
  function hero(c, x, y, t, air) {
    const sw = air ? 0 : Math.sin(t * 14) * .75;
    c.save(); c.translate(x, y);
    const leg = (a, col) => { c.save(); c.translate(0, -16); c.rotate(a); c.fillStyle = col; c.fillRect(-3.2, 0, 6.4, 14); c.fillStyle = '#7a4a24'; c.fillRect(-3, 13, 9, 3.2); c.restore(); };
    const arm = (a, col) => { c.save(); c.translate(0, -31); c.rotate(a); c.fillStyle = col; c.fillRect(-2.6, 0, 5.2, 11); circ(c, SKIN, 0, 12.5, 2.6); c.restore(); };
    arm(air ? -2.6 : -sw * .9, '#0f6466'); leg(air ? -.35 : -sw, '#e2dacb'); leg(air ? .55 : sw, '#f6f1e4');
    poly(c, '#177f81', [-8.5, -34, 8.5, -34, 11, -11, -11, -11]); c.fillStyle = '#f6c945'; c.fillRect(1, -34, 2.2, 11);
    arm(air ? -2.4 : sw * .9, '#177f81'); head(c, 1, -43, 1);
    c.restore();
  }
  function preview(c, w, h, t) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b6fb3'); g.addColorStop(.6, '#ff9a5a'); g.addColorStop(1, '#ffd27a');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    // kites
    [[.2, .2, '#ff5d5d'], [.78, .14, '#7dff8a']].forEach(([kx, ky, col], i) => { const x = kx * w + Math.sin(t * .8 + i) * 6, y = ky * h + Math.cos(t + i) * 4; poly(c, col, [x, y - 9, x + 7, y, x, y + 9, x - 7, y]); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y + 9); c.quadraticCurveTo(x + 8, y + 30, x - 4, y + 50); c.stroke(); });
    // far skyline and rooftops (scrolling)
    const sc = t * 46, roof = h - 30;
    c.fillStyle = 'rgba(90,40,90,.45)';
    for (let i = -1; i < 8; i++) { const bx = i * 46 - (sc * .4 % 46), bh = 26 + (i * 37 % 5) * 7; c.fillRect(bx, roof - bh - 12, 38, bh + 12); }
    for (let i = -1; i < 6; i++) {
      const bx = i * 70 - (sc % 70), bw = 58;
      c.fillStyle = i % 2 ? '#e9c9a0' : '#d9a87e'; c.fillRect(bx, roof, bw, h - roof);
      c.fillStyle = '#8a5a3c'; c.fillRect(bx - 2, roof - 3, bw + 4, 4);
      c.fillStyle = 'rgba(60,40,60,.35)'; c.fillRect(bx + 10, roof + 9, 9, 10); c.fillRect(bx + 34, roof + 9, 9, 10);
    }
    // sitare
    for (let i = 0; i < 5; i++) {
      const x = ((i * 53 - sc + 900) % (w + 40)) - 20, y = roof - 40 - (i % 3) * 14 + Math.sin(t * 3 + i) * 3;
      c.save(); c.globalAlpha = .35; circ(c, '#fff3b0', x, y, 10); c.restore();
      star8(c, x, y, 8, 6); c.fillStyle = '#ffc928'; c.fill(); c.strokeStyle = '#fff3b8'; c.lineWidth = 1.2; c.stroke();
    }
    // Mushtari: runs, and every 1.6 s jumps
    const ph = t % 1.6, air = ph > 1.05, jy = air ? Math.sin((ph - 1.05) / .55 * Math.PI) * 30 : 0;
    c.save(); c.globalAlpha = .25; c.fillStyle = '#000'; c.beginPath(); c.ellipse(w * .36, roof + 1, 12 - jy * .15, 3, 0, 0, TAU); c.fill(); c.restore();
    hero(c, w * .36, roof - jy, t, air);
  }

  MG.register({
    id: 'super', name: 'Super Mushtari', sub: 'Koodo, sitare jamaa karo', grad: ['#3fb8aa', '#5b2a86'],
    music: null,
    howto: ['Phone ko <b style="all:unset;color:#ffd75a">tircha</b> (landscape) karke khelein. Neeche baayen &#9664; &#9654; se chalo, daayen bade &#9650; se jump.',
      'Sitare jamaa karo, aam se jaan milti hai. Bakri aur kawwe ke upar kood jao, woh bhaag jaate hain.',
      'Har level ke aakhir mein Mushtari Darwaza hai. Title par "Sab games" se wapas is menu mein aa jayein.'],
    start, stop, preview,
    update() {},
    draw(c) { c.fillStyle = '#1b1430'; c.fillRect(0, 0, W, H); },
    onPause() { tell({ mg: 'pause' }); },
    onBack() { if (state !== 'game') { goMenu(); return true; } tell({ mg: 'back' }); return true; }
  });
})();
