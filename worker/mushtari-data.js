// Mushtari Data Worker: real exchange candles WITH volume for the Alpha Engine on mushtaritrader.com
// Paste this whole file into a NEW Cloudflare Worker named "mushtari-data" and press Deploy.
// Live at https://mushtari-data.mushtaritrader.workers.dev (Binance, OKX and Bybit refuse Cloudflare servers; the site adds Binance from the browser).
// No keys or secrets are needed. It does not touch the "mushtari-ai" Worker.
//
// GET /candles?asset=<key>&tf=<5M|15M|1H|4H|1D>
//   gold silver oil brent dxy ndx spx dji  -> Yahoo futures (COMEX / NYMEX / CME / CBOT contract volume)
//   btc                                     -> Binance + Coinbase + OKX + Kraken + Bybit: price averaged, volume added up
// Answer: { asset, tf, src, exchanges, candles: [{ t (seconds), o, h, l, c, v }], ts }

const ORIGINS = ['https://mushtaritrader.com', 'https://www.mushtaritrader.com'];
const YAHOO = {
  gold:   { s: 'GC=F',     ex: 'COMEX' },
  silver: { s: 'SI=F',     ex: 'COMEX' },
  oil:    { s: 'CL=F',     ex: 'NYMEX' },
  brent:  { s: 'BZ=F',     ex: 'NYMEX' },
  dxy:    { s: 'DX-Y.NYB', ex: 'ICE index (no volume)' },
  ndx:    { s: 'NQ=F',     ex: 'CME' },
  spx:    { s: 'ES=F',     ex: 'CME' },
  dji:    { s: 'YM=F',     ex: 'CBOT' }
};
const TF = {
  '5M':  { y: '5m',  r: '5d',  min: 5 },
  '15M': { y: '15m', r: '5d',  min: 15 },
  '1H':  { y: '60m', r: '1mo', min: 60 },
  '4H':  { y: '60m', r: '3mo', min: 240, group: 4 },
  '1D':  { y: '1d',  r: '2y',  min: 1440 }
};
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; MushtariData/1.0)', 'Accept': 'application/json' };

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin'
  };
}
const json = (obj, req, status = 200, maxAge = 30) => new Response(JSON.stringify(obj), {
  status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=' + maxAge, ...cors(req) }
});
async function getJSON(url, headers = UA) {
  const r = await fetch(url, { headers, cf: { cacheTtl: 20, cacheEverything: true } });
  if (!r.ok) throw new Error(new URL(url).host + ' ' + r.status);
  return r.json();
}

// ---------- Yahoo futures ----------
async function yahoo(key, tf) {
  const m = YAHOO[key], t = TF[tf];
  let j = null, err = '';
  for (const host of ['query1.finance.yahoo.com', 'query2.finance.yahoo.com']) {
    try { j = await getJSON(`https://${host}/v8/finance/chart/${encodeURIComponent(m.s)}?interval=${t.y}&range=${t.r}&includePrePost=true`); break; }
    catch (e) { err = e.message; }
  }
  const res = j && j.chart && j.chart.result && j.chart.result[0];
  if (!res || !res.timestamp) throw new Error('yahoo ' + m.s + ' ' + err);
  const q = res.indicators.quote[0];
  let c = res.timestamp.map((ts, i) => ({ t: ts, o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i], v: q.volume[i] || 0 }))
    .filter(k => k.o != null && k.h != null && k.l != null && k.c != null);
  if (t.group) c = group(c, t.min * 60);
  return { candles: c.slice(-300), src: 'Yahoo ' + m.s, exchanges: [m.ex] };
}
function group(c, sec) {
  const out = [];
  c.forEach(k => {
    const b = Math.floor(k.t / sec) * sec, last = out[out.length - 1];
    if (last && last.t === b) { last.h = Math.max(last.h, k.h); last.l = Math.min(last.l, k.l); last.c = k.c; last.v += k.v; }
    else out.push({ t: b, o: k.o, h: k.h, l: k.l, c: k.c, v: k.v });
  });
  return out;
}

// ---------- BTC from several exchanges ----------
const BTC = {
  Binance: async m => (await getJSON(`https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=${m < 60 ? m + 'm' : m === 60 ? '1h' : m === 240 ? '4h' : '1d'}&limit=300`))
    .map(k => [k[0] / 1000, +k[1], +k[2], +k[3], +k[4], +k[5]]),
  Coinbase: async m => {
    const g = { 5: 300, 15: 900, 60: 3600, 1440: 86400 }[m]; if (!g) throw new Error('tf');
    return (await getJSON(`https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=${g}`)).map(k => [k[0], k[3], k[2], k[1], k[4], k[5]]);
  },
  OKX: async m => (await getJSON(`https://www.okx.com/api/v5/market/candles?instId=BTC-USDT&bar=${m < 60 ? m + 'm' : m === 60 ? '1H' : m === 240 ? '4H' : '1Dutc'}&limit=300`)).data
    .map(k => [k[0] / 1000, +k[1], +k[2], +k[3], +k[4], +k[5]]),
  Kraken: async m => { const j = await getJSON(`https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=${m}`); const r = Object.values(j.result).find(Array.isArray); return r.map(k => [k[0], +k[1], +k[2], +k[3], +k[4], +k[6]]); },
  Bybit: async m => (await getJSON(`https://api.bybit.com/v5/market/kline?category=spot&symbol=BTCUSDT&interval=${m < 1440 ? m : 'D'}&limit=300`)).result.list
    .map(k => [k[0] / 1000, +k[1], +k[2], +k[3], +k[4], +k[5]])
};
async function btc(tf) {
  const m = TF[tf].min;
  const names = Object.keys(BTC);
  const got = await Promise.allSettled(names.map(n => BTC[n](m)));
  const ok = [], maps = [];
  got.forEach((g, i) => { if (g.status === 'fulfilled' && g.value.length > 50) { ok.push(names[i]); maps.push(new Map(g.value.map(k => [k[0], k]))); } });
  if (!ok.length) throw new Error('koi exchange jawab nahi de raha');
  // only candles that every answering exchange has, so the added-up volume is fair
  const times = [...maps[0].keys()].filter(t => maps.every(mp => mp.has(t))).sort((a, b) => a - b);
  const candles = times.map(t => {
    const ks = maps.map(mp => mp.get(t)), n = ks.length, avg = i => ks.reduce((s, k) => s + k[i], 0) / n;
    return { t, o: avg(1), h: avg(2), l: avg(3), c: avg(4), v: ks.reduce((s, k) => s + k[5], 0) };
  });
  return { candles: candles.slice(-300), src: 'BTC: ' + ok.join(' + '), exchanges: ok };
}

export default {
  async fetch(req) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
    const u = new URL(req.url);
    if (u.pathname === '/' || u.pathname === '/health') return json({ ok: true, routes: ['/candles?asset=btc|gold|silver|oil|brent|dxy|ndx|spx|dji&tf=5M|15M|1H|4H|1D'] }, req);
    if (u.pathname !== '/candles') return json({ error: 'not found' }, req, 404);
    const asset = (u.searchParams.get('asset') || '').toLowerCase(), tf = (u.searchParams.get('tf') || '15M').toUpperCase();
    if (!TF[tf] || !(asset === 'btc' || YAHOO[asset])) return json({ error: 'bad asset/tf' }, req, 400);
    try {
      const r = asset === 'btc' ? await btc(tf) : await yahoo(asset, tf);
      return json({ asset, tf, ...r, ts: new Date().toISOString() }, req);
    } catch (e) {
      return json({ error: String(e.message || e) }, req, 502, 5);
    }
  }
};
