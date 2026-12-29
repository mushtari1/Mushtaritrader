/* Mushtari Gmail gate + visitor/download list (owner 2026-12-30: "Gmail zarori rakho"; "mujhe kaise pata chalega kis kis
   bande ne kholi hai, kis kis bande ne application install ki hai"; "form nahi banana"; then "Haan FormSubmit lagao").
   - Asks every visitor for a Gmail once (saved on the phone), then lets them in. Search robots are never stopped.
   - Each NEW Gmail and each APK download (once per person, app and day) is emailed to the owner through FormSubmit
     (formsubmit.co, free; the first email asks the owner to press "Activate" once).
   - The owner's address (or the random code FormSubmit gives after activation) lives ONLY in /gate-config.js, which
     the owner edits himself. While it still holds the placeholder, the gate stays OFF.
   - Visit counts and downloads (without Gmail) also go to Google Analytics, see below. */
(function () {
  var to = String(window.MUSHTARI_FORMSUBMIT_TO || "").trim();
  var FS = { to: /^[^\s]+$/.test(to) && to.indexOf("YAHAN") < 0 ? to : "" };
  var KEY = "mt_gmail", QKEY = "mt_gate_queue", SKEY = "mt_gate_sent";
  var ua = navigator.userAgent || "";
  var inApp = location.protocol === "file:" || /; wv\)/.test(ua) || /MushtariApp/.test(ua);
  var isBot = /bot|crawl|spider|slurp|lighthouse|headless|facebookexternalhit|whatsapp|preview/i.test(ua);
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function appName(href) {
    var f = (href.split("/").pop() || "").replace(/\.apk.*$/i, "").replace(/-/g, " ");
    return f || "App";
  }
  function pageName() { return inApp ? "App: " + (document.title || "").slice(0, 60) : (location.host + location.pathname); }
  function device() { return (/Android/i.test(ua) ? "Android" : /iPhone|iPad/i.test(ua) ? "iPhone" : "Computer") + (inApp ? " (app)" : ""); }
  function queue() { try { return JSON.parse(ls(QKEY) || "[]"); } catch (e) { return []; } }
  function save(q) { ls(QKEY, JSON.stringify(q.slice(-30))); }
  var busy = false;
  function flush() {
    if (busy || !FS.to || !navigator.onLine) return;
    var q = queue(); if (!q.length) return; busy = true;
    var r = q[0];
    fetch("https://formsubmit.co/ajax/" + encodeURIComponent(FS.to), {
      method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ _subject: "Mushtari: " + r.k + (r.a ? " - " + r.a : "") + " - " + r.g, _template: "table", _captcha: "false",
        Gmail: r.g, Kaam: r.k, App: r.a || "-", Page: r.p, Device: r.d, Waqt: r.t })
    }).then(function (res) { busy = false; if (res.ok || res.status === 400) { save(queue().slice(1)); flush(); } })
      .catch(function () { busy = false; });
  }
  function log(kaam, app) {
    var g = ls(KEY); if (!g) return;
    var sent = {}; try { sent = JSON.parse(ls(SKEY) || "{}"); } catch (e) {}
    var tag = kaam === "Download" ? "dl|" + app + "|" + today() : kaam;
    if (sent[tag]) return; sent[tag] = 1; ls(SKEY, JSON.stringify(sent));
    var q = queue(); q.push({ g: g, k: kaam, a: app || "", p: pageName(), d: device(), t: new Date().toLocaleString("en-GB", { timeZone: "Asia/Karachi" }) + " PKT" });
    save(q); flush();
  }
  // every APK link = one "Download" row (pages that re-click a hidden link for the same app within 3 s count once)
  var lastDl = {};
  function freshDl(name) { var t = Date.now(); if (lastDl[name] && t - lastDl[name] < 3000) return false; lastDl[name] = t; return true; }
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest("a[href]"); if (!a) return;
    var h = a.getAttribute("href") || ""; if (!/\.apk(\?|#|$)/i.test(h)) return;
    var n = appName(h); if (!freshDl(n)) return;
    log("Download", n);
    try { if (window.gtag) window.gtag("event", "app_download", { app_name: n, page_path: location.pathname, transport_type: "beacon" }); } catch (err) {}
  }, true);
  window.addEventListener("online", flush);

  // Google Analytics (same property as the home page, G-G9FX4MCWSB): load it on pages that do not have it yet
  // (TV, games) and count every APK click as the event "app_download" with the app's name. No Gmail goes to Google.
  var GA = "G-G9FX4MCWSB";
  if (!window.gtag && /^https?:$/.test(location.protocol) && !document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date()); window.gtag("config", GA);
    var gs = document.createElement("script"); gs.async = true; gs.src = "https://www.googletagmanager.com/gtag/js?id=" + GA;
    (document.head || document.documentElement).appendChild(gs);
  }

  function showGate() {
    var css = "#mtg{position:fixed;inset:0;z-index:2147483647;background:rgba(6,10,20,.96);display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
      "#mtg .b{background:#111a2e;border:1px solid #d4af37;border-radius:18px;max-width:420px;width:100%;padding:26px 22px;color:#f3f4f6;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.5)}" +
      "#mtg h2{margin:0 0 6px;font-size:22px;color:#f5d36b}#mtg p{margin:6px 0 14px;font-size:15px;line-height:1.45;color:#d1d5db}" +
      "#mtg input{width:100%;box-sizing:border-box;padding:14px;border-radius:12px;border:1px solid #475569;background:#0b1220;color:#fff;font-size:17px;outline:none}" +
      "#mtg input:focus{border-color:#d4af37}#mtg button{margin-top:12px;width:100%;padding:14px;border:0;border-radius:12px;background:#d4af37;color:#111;font-weight:800;font-size:17px}" +
      "#mtg .e{color:#fca5a5;font-size:14px;min-height:18px;margin-top:8px}#mtg small{display:block;margin-top:12px;font-size:12px;color:#94a3b8;line-height:1.4}#mtg a{color:#f5d36b}";
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var d = document.createElement("div"); d.id = "mtg";
    d.innerHTML = '<div class="b" role="dialog" aria-modal="true" aria-labelledby="mtgt"><h2 id="mtgt">Khush aamdeed 👋</h2>' +
      '<p>Mushtari ki saari apps aur games <b>bilkul free</b> hain. Aage barhne ke liye apni <b>Gmail</b> likhein.</p>' +
      '<input id="mtgi" type="email" inputmode="email" autocomplete="email" placeholder="aap@gmail.com" aria-label="Gmail">' +
      '<div class="e" id="mtge"></div><button id="mtgb" type="button">Aage chalein</button>' +
      '<small>Aap ki Gmail sirf is liye li ja rahi hai ke hamein pata chale kitne log site kholte aur app download karte hain, aur kabhi kabhi nayi app ki khabar dene ke liye. Yeh kisi aur ko nahi di jayegi. <a href="https://mushtaritrader.com/privacy.html" target="_blank" rel="noopener">Privacy</a></small></div>';
    document.body.appendChild(d); document.documentElement.style.overflow = "hidden";
    var i = d.querySelector("#mtgi"), er = d.querySelector("#mtge");
    function go() {
      var v = (i.value || "").trim().toLowerCase();
      if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(v)) { er.textContent = "Sahi Gmail likhein, jaise: naam123@gmail.com"; i.focus(); return; }
      ls(KEY, v); d.remove(); document.documentElement.style.overflow = ""; log("Naya banda (site kholi)", "");
    }
    d.querySelector("#mtgb").addEventListener("click", go);
    i.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
    setTimeout(function () { try { i.focus(); } catch (e) {} }, 300);
  }
  function start() { if (!FS.to || isBot) return; if (ls(KEY)) flush(); else showGate(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.MushtariGate = { log: log, flush: flush };
})();
