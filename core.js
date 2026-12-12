/* Bitcoin Quantum — shared live data infrastructure: Crypto.com feed, market state, storage */
(() => {
'use strict';
const BQ = window.BQ = window.BQ || {};
const Q = BQ.Q;
const U = BQ.U = {};
const MIN = U.MIN = 60000, HOUR = U.HOUR = 3600000, DAY = U.DAY = 86400000;

/* ---------- utilities ---------- */
U.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
U.clockOffset = 0;
U.now = () => Date.now() + U.clockOffset;
U.floorT = (t, ms) => Math.floor(t / ms) * ms;
U.sleep = ms => new Promise(r => setTimeout(r, ms));
U.fin = x => typeof x === 'number' && isFinite(x);
U.num = (x, d = 2) => (U.fin(x) ? x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—');
U.usd = (x, d = 2) => (U.fin(x) ? (x < 0 ? '−$' : '$') + U.num(Math.abs(x), d) : '—');
U.pct = (x, d = 1) => (U.fin(x) ? (x * 100).toFixed(d) + '%' : '—');
U.spct = (x, d = 2) => (U.fin(x) ? (x >= 0 ? '+' : '−') + Math.abs(x * 100).toFixed(d) + '%' : '—');
U.bps = (x, d = 1) => (U.fin(x) ? (x * 1e4).toFixed(d) + ' bps' : '—');
U.sbps = (x, d = 1) => (U.fin(x) ? (x >= 0 ? '+' : '−') + Math.abs(x * 1e4).toFixed(d) + ' bps' : '—');
U.sgn = (x, d = 2) => (U.fin(x) ? (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(d) : '—');
U.compact = x => { if (!U.fin(x)) return '—'; const a = Math.abs(x); return a >= 1e9 ? (x / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (x / 1e6).toFixed(2) + 'M' : a >= 1e3 ? (x / 1e3).toFixed(1) + 'k' : x.toFixed(a < 10 ? 2 : 0); };
const tf2 = new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const tf1 = new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const df1 = new Intl.DateTimeFormat([], { month: 'short', day: 'numeric' });
U.time = t => (U.fin(t) ? tf2.format(new Date(t)) : '—');
U.hm = t => (U.fin(t) ? tf1.format(new Date(t)) : '—');
U.date = t => (U.fin(t) ? df1.format(new Date(t)) : '—');
U.dur = ms => { if (!U.fin(ms)) return '—'; const s = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60; return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}:${String(ss).padStart(2, '0')}`; };
U.ago = t => (U.fin(t) ? U.dur(U.now() - t) + ' ago' : 'never');
U.dayKey = t => new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
const tzF = {};
U.tzOff = (tz, t) => {
  const f = tzF[tz] || (tzF[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
  const o = {}; for (const p of f.formatToParts(new Date(t))) o[p.type] = p.value;
  return Date.UTC(+o.year, +o.month - 1, +o.day, +o.hour % 24, +o.minute, +o.second) - Math.floor(t / 1000) * 1000;
};
const sessCache = new Map();
U.sessions = t => {
  const d0 = U.floorT(t, DAY); if (sessCache.has(d0)) return sessCache.get(d0);
  const dt = new Date(d0), y = dt.getUTCFullYear(), m = dt.getUTCMonth(), d = dt.getUTCDate();
  const lon = Date.UTC(y, m, d, 8, 0) - U.tzOff('Europe/London', Date.UTC(y, m, d, 8, 0));
  const nyo = Date.UTC(y, m, d, 9, 30) - U.tzOff('America/New_York', Date.UTC(y, m, d, 14, 30));
  const nyc = Date.UTC(y, m, d, 16, 0) - U.tzOff('America/New_York', Date.UTC(y, m, d, 21, 0));
  const s = [
    { id: 'asia', name: 'Asia', t0: d0, t1: lon }, { id: 'eu', name: 'Europe', t0: lon, t1: nyo },
    { id: 'us', name: 'US', t0: nyo, t1: nyc }, { id: 'late', name: 'Late US', t0: nyc, t1: d0 + DAY }];
  sessCache.set(d0, s); return s;
};
U.sessionAt = t => U.sessions(t).find(s => t >= s.t0 && t < s.t1) || U.sessions(t)[0];
U.bsearch = (arr, t) => { let lo = 0, hi = arr.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; const v = arr[m].t; if (v === t) return m; if (v < t) lo = m + 1; else hi = m - 1; } return -(lo + 1); };
U.lastBefore = (arr, t) => { let lo = 0, hi = arr.length - 1, ans = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m].t <= t) { ans = m; lo = m + 1; } else hi = m - 1; } return ans; };
U.band = hMin => (BQ.cfg.band0 / 1e4) * Math.sqrt(hMin / 5);
U.largestRem = (ps, d = 1) => { // integer-percent display that sums to exactly 100
  const f = 10 ** d, raw = ps.map(p => p * 100 * f), fl = raw.map(Math.floor); let rem = 100 * f - fl.reduce((a, b) => a + b, 0);
  raw.map((r, i) => [r - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rem > 0) { fl[i]++; rem--; } });
  return fl.map(x => (x / f).toFixed(d));
};

/* ---------- settings ---------- */
const DEF = {
  band0: 2, speed: 'fast', news: { on: true }, backfill: { on: true }, memory: { on: true },
  paper: { notional: 1000, fee: 5, '5m': { auto: true, edge: 0.06, conf: 40 }, '15m': { auto: true, edge: 0.06, conf: 40 }, day: { auto: true, edge: 0.08, conf: 40 } },
};
BQ.cfg = JSON.parse(JSON.stringify(DEF));
const deepMerge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) { if (!a[k] || typeof a[k] !== 'object') a[k] = {}; deepMerge(a[k], b[k]); } else a[k] = b[k]; } return a; };
U.deepMerge = deepMerge;
try { const s = localStorage.getItem('bq.cfg'); if (s) deepMerge(BQ.cfg, JSON.parse(s)); } catch (e) { /* storage unavailable */ }
let cfgTimer = 0;
BQ.saveCfg = () => {
  try { localStorage.setItem('bq.cfg', JSON.stringify(BQ.cfg)); } catch (e) { /* ignore */ }
  clearTimeout(cfgTimer); cfgTimer = setTimeout(() => { if (Store.ok && !Store.ro) Store.db.doc('config/settings').set(JSON.parse(JSON.stringify(BQ.cfg))).catch(e => Store.err(e)); }, 900);
};
BQ.resetCfg = () => { BQ.cfg = JSON.parse(JSON.stringify(DEF)); BQ.saveCfg(); };

/* ---------- market state ---------- */
const M = BQ.M = {
  ready: false, price: NaN, last: NaN, bid: NaN, ask: NaN, bidSz: NaN, askSz: NaN, tickTs: 0, t24: null,
  perp: null, oiHist: [], book: null, bookHist: [], trades: [], tradeGaps: 0, tradeSeen: 0, tLastTs: 0, tSeen: new Map(),
  px: [], m1: [], c: {}, ver: 0, loadedArchiveDays: 0, firstLive: 0,
};
const vol = b => Math.max(b.v || 0, b.lv || 0);
U.vol = vol;
function newBar(t) { return { t, o: NaN, h: -Infinity, l: Infinity, c: NaN, v: 0, lv: 0, bv: 0, sv: 0, n: 0, imbS: 0, imbN: 0, api: 0, ct: 0, live: 1 }; }
function barAt(t) {
  const mt = U.floorT(t, MIN), a = M.m1, last = a[a.length - 1];
  if (last && last.t === mt) return last;
  if (!last || mt > last.t) { const b = newBar(mt); a.push(b); return b; }
  const i = U.bsearch(a, mt); if (i >= 0) return a[i];
  if (mt < U.now() - 10 * MIN) return null;
  const b = newBar(mt); a.splice(-(i + 1), 0, b); return b;
}
function touch(b, t, p) { if (!U.fin(b.o)) b.o = p; if (p > b.h) b.h = p; if (p < b.l) b.l = p; if (t >= b.ct) { b.c = p; b.ct = t; } }
function trimArr(a, keepFromT) { let i = 0; while (i < a.length && a[i].t < keepFromT) i++; if (i > 0) a.splice(0, i); }

/* ---------- payload parsing ---------- */
function loose(s) { if (typeof s !== 'string') return s; try { return JSON.parse(s); } catch (e) { /* fall through */ } const i = s.indexOf('{'), j = s.lastIndexOf('}'); if (i >= 0 && j > i) { try { return JSON.parse(s.slice(i, j + 1)); } catch (e) { /* ignore */ } } return null; }
function payload(r) {
  let p = r && r.payload !== undefined ? r.payload : r;
  p = loose(p);
  if ((!p || typeof p !== 'object') && r && Array.isArray(r.content)) { const t = r.content.find(c => c && c.type === 'text'); if (t) p = loose(t.text); }
  return p;
}
function find(o, pred, d = 0) { if (!o || typeof o !== 'object' || d > 5) return null; if (pred(o)) return o; for (const k in o) { const r = find(o[k], pred, d + 1); if (r) return r; } return null; }
U.payload = payload; U.find = find;
const bad = what => Object.assign(new Error('Unexpected ' + what + ' data from Crypto.com'), { code: 'tool_error' });

/* ---------- handlers ---------- */
const offs = [];
function onTicker(p, sent) {
  const d = find(p, o => o.last !== undefined && (o.best_bid !== undefined || o.high !== undefined)); if (!d) throw bad('ticker');
  const ts = Date.parse(d.timestamp) || Date.now();
  offs.push(ts - (sent + Date.now()) / 2); if (offs.length > 15) offs.shift();
  const med = Q.median(offs); if (Math.abs(med) < 10 * MIN) U.clockOffset = med;
  if (!(+d.last > 0)) throw bad('ticker');
  M.last = M.price = +d.last; M.bid = +d.best_bid; M.ask = +d.best_ask; M.bidSz = +d.best_bid_size; M.askSz = +d.best_ask_size;
  M.t24 = { h: +d.high, l: +d.low, v: +d.volume, vq: +d.volume_value, chg: +d.change };
  M.tickTs = ts;
  const lp = M.px[M.px.length - 1];
  if (!lp || ts > lp.t) M.px.push({ t: ts, p: M.last });
  if (M.px.length > 6000) M.px.splice(0, M.px.length - 6000);
  const b = barAt(ts); if (b) touch(b, ts, M.last);
  if (!M.ready) { M.ready = true; M.firstLive = ts; }
  M.ver++;
}
function onPerp(p) {
  const d = find(p, o => o.last !== undefined && o.open_interest !== undefined); if (!d) throw bad('perp');
  const t = Date.parse(d.timestamp) || U.now();
  M.perp = { last: +d.last, oi: +d.open_interest, t, bid: +d.best_bid, ask: +d.best_ask, chg: +d.change };
  M.oiHist.push({ t, oi: +d.open_interest, p: +d.last, s: M.price }); trimArr(M.oiHist, t - 8 * HOUR);
}
function onBook(p) {
  const d = find(p, o => Array.isArray(o.bids) && Array.isArray(o.asks)); if (!d) throw bad('order book');
  const lv = x => Array.isArray(x) ? [+x[0], +x[1]] : [+x.price, +x.qty];
  const bids = d.bids.map(lv).filter(x => x[0] > 0 && x[1] > 0).sort((a, b) => b[0] - a[0]);
  const asks = d.asks.map(lv).filter(x => x[0] > 0 && x[1] > 0).sort((a, b) => a[0] - b[0]);
  if (!bids.length || !asks.length) return;
  const t = Date.parse(d.timestamp) || U.now(), bb = bids[0], ba = asks[0], mid = (bb[0] + ba[0]) / 2;
  const dep = (side, bps) => { let s = 0; for (const [px, q] of side) { if (Math.abs(px - mid) / mid * 1e4 <= bps) s += q; } return s; };
  let wb = 0, wa = 0; for (const [px, q] of bids) wb += q * Math.exp(-(mid - px) / mid * 1e4 / 5); for (const [px, q] of asks) wa += q * Math.exp(-(px - mid) / mid * 1e4 / 5);
  const micro = (bb[0] * ba[1] + ba[0] * bb[1]) / (bb[1] + ba[1]);
  const prev = M.book; let ofi = 0;
  if (prev) { const pb = prev.bids[0], pa = prev.asks[0]; ofi = (bb[0] >= pb[0] ? bb[1] : 0) - (bb[0] <= pb[0] ? pb[1] : 0) - (ba[0] <= pa[0] ? ba[1] : 0) + (ba[0] >= pa[0] ? pa[1] : 0); }
  const bk = { t, bids, asks, mid, spread: ba[0] - bb[0], sbps: (ba[0] - bb[0]) / mid * 1e4, d10b: dep(bids, 10), d10a: dep(asks, 10), d25b: dep(bids, 25), d25a: dep(asks, 25), imb1: (bb[1] - ba[1]) / (bb[1] + ba[1]), imbW: (wb - wa) / (wb + wa || 1), micro, ofi };
  M.book = bk;
  M.bookHist.push({ t, mid, sbps: bk.sbps, imb1: bk.imb1, imbW: bk.imbW, d10: bk.d10b + bk.d10a, d25: bk.d25b + bk.d25a, micro, ofi, l1: bb[1] + ba[1] });
  trimArr(M.bookHist, t - 90 * MIN);
  const b = barAt(t); if (b) { b.imbS += bk.imbW; b.imbN++; }
  if (!U.fin(M.price)) M.price = mid;
}
function onTrades(p) {
  let list = Array.isArray(p) ? p : (find(p, o => Array.isArray(o.data) && (!o.data.length || o.data[0].side !== undefined)) || {}).data;
  if (!Array.isArray(list)) throw bad('trades');
  const asc = list.map(x => ({ t: Date.parse(x.timestamp), p: +x.price, q: +x.qty, s: String(x.side).toLowerCase() === 'buy' ? 1 : -1 })).filter(x => U.fin(x.t) && x.p > 0 && x.q > 0);
  if (!asc.length) return;
  if (asc[0].t > asc[asc.length - 1].t) asc.reverse();
  const prevMax = M.tLastTs, seen = M.tSeen, cnt = new Map(), fresh = [];
  if (prevMax && asc[0].t > prevMax) M.tradeGaps++;
  for (const tr of asc) {
    if (tr.t < prevMax) continue;
    if (tr.t === prevMax) { const k = tr.p + '|' + tr.q + '|' + tr.s; const c = (cnt.get(k) || 0) + 1; cnt.set(k, c); if (c <= (seen.get(k) || 0)) continue; }
    fresh.push(tr);
  }
  const newMax = asc[asc.length - 1].t;
  if (newMax > prevMax) { const ms = new Map(); for (const tr of asc) if (tr.t === newMax) { const k = tr.p + '|' + tr.q + '|' + tr.s; ms.set(k, (ms.get(k) || 0) + 1); } M.tLastTs = newMax; M.tSeen = ms; }
  else if (newMax === prevMax) { for (const [k, c] of cnt) if (c > (seen.get(k) || 0)) seen.set(k, c); }
  for (const tr of fresh) { M.trades.push(tr); const b = barAt(tr.t); if (b) { touch(b, tr.t, tr.p); b.lv += tr.q; if (tr.s > 0) b.bv += tr.q; else b.sv += tr.q; b.n++; } }
  M.tradeSeen += fresh.length;
  if (M.trades.length > 5000) M.trades.splice(0, M.trades.length - 5000);
  const lt = M.trades[M.trades.length - 1];
  if (lt && (!U.fin(M.price) || lt.t >= M.tickTs)) { M.price = lt.p; }
  if (fresh.length) M.ver++;
}
function normCandles(p) {
  let list = Array.isArray(p) ? p : (find(p, o => Array.isArray(o.data) && (!o.data.length || o.data[0].open !== undefined)) || {}).data;
  if (!Array.isArray(list)) throw bad('candle');
  return list.map(x => ({ t: Date.parse(x.timestamp), o: +x.open, h: +x.high, l: +x.low, c: +x.close, v: +x.volume || 0, vq: +x.volume_usd || 0 }))
    .filter(x => U.fin(x.t) && x.o > 0 && x.c > 0).sort((a, b) => a.t - b.t);
}
function onCandles(tf, p) {
  const list = normCandles(p);
  if (tf === '1m') mergeM1(list); else M.c[tf] = list;
  M.ver++;
}
function mergeM1(list) {
  const now = U.now();
  for (const c of list) {
    const i = U.bsearch(M.m1, c.t), fin = c.t + MIN <= now - 4000;
    if (i < 0) { const b = newBar(c.t); Object.assign(b, { o: c.o, h: c.h, l: c.l, c: c.c, v: c.v, vq: c.vq, api: 1, live: 0, bv: null, sv: null, fin: fin ? 1 : 0, ct: fin ? c.t + MIN : 0 }); M.m1.splice(-(i + 1), 0, b); }
    else {
      const b = M.m1[i];
      if (fin) { Object.assign(b, { o: c.o, h: c.h, l: c.l, c: c.c, v: c.v, vq: c.vq, api: 1, fin: 1 }); }
      else { b.o = c.o; b.h = Math.max(b.h, c.h); b.l = Math.min(b.l, c.l); b.v = c.v; b.vq = c.vq; b.api = 1; if (!U.fin(b.c)) b.c = c.c; }
    }
  }
  if (M.m1.length > 20000) M.m1.splice(0, M.m1.length - 20000);
  Store.archiveBars();
}

/* ---------- connector scheduler ---------- */
const SPEED = { fast: 1, normal: 1.7, saver: 3 };
const I = (n, extra) => () => Object.assign({ instrument_name: n }, extra || {});
/* ---------- event bus: real engine, feed and agent events (drives Quantum City; nothing is synthesized) ---------- */
const QUIET = { feed: 1, compute: 1, store: 1 };
const Bus = BQ.Bus = {
  log: [], subs: new Set(), n: 0, counts: {},
  emit(type, d) {
    const e = Object.assign({ type, t: Date.now(), i: ++this.n }, d || {}); this.counts[type] = (this.counts[type] || 0) + 1;
    if (!QUIET[type]) { this.log.unshift(e); if (this.log.length > 400) this.log.length = 400; }
    for (const f of this.subs) { try { f(e); } catch (x) { console.warn('[BQ bus]', x); } }
    return e;
  },
  on(f) { this.subs.add(f); return () => this.subs.delete(f); },
};

const Feed = BQ.Feed = {
  server: 'Crypto.com', state: 'boot', note: 'Starting…', code: '', mcp: null, inflight: 0, max: 3,
  calls: 0, errs: 0, lat: 0, okAt: 0, timer: 0, log: [],
  srcs: {
    ticker: { tool: 'get_ticker', input: I('BTC_USD'), every: 1000, on: onTicker },
    trades: { tool: 'get_trades', input: I('BTC_USD', { count: 150 }), every: 1500, on: onTrades },
    book: { tool: 'get_book', input: I('BTC_USD', { depth: 50 }), every: 2000, on: onBook },
    c1m: { tool: 'get_candlestick', input: I('BTC_USD', { timeframe: '1m' }), every: 10000, on: p => onCandles('1m', p) },
    perp: { tool: 'get_ticker', input: I('BTCUSD-PERP'), every: 6000, on: onPerp },
    c5m: { tool: 'get_candlestick', input: I('BTC_USD', { timeframe: '5m' }), every: 30000, on: p => onCandles('5m', p) },
    c15m: { tool: 'get_candlestick', input: I('BTC_USD', { timeframe: '15m' }), every: 120000, on: p => onCandles('15m', p) },
    c30m: { tool: 'get_candlestick', input: I('BTC_USD', { timeframe: '30m' }), every: 300000, on: p => onCandles('30m', p) },
    c1h: { tool: 'get_candlestick', input: I('BTC_USD', { timeframe: '1h' }), every: 300000, on: p => onCandles('1h', p) },
    c4h: { tool: 'get_candlestick', input: I('BTC_USD', { timeframe: '4h' }), every: 900000, on: p => onCandles('4h', p) },
    c1D: { tool: 'get_candlestick', input: I('BTC_USD', { timeframe: '1D' }), every: 1800000, on: p => onCandles('1D', p) },
  },
  order: ['ticker', 'trades', 'book', 'c1m', 'c5m', 'c15m', 'c1h', 'c30m', 'c4h', 'c1D', 'perp'],
  set(state, note, code) { this.state = state; this.note = note || ''; this.code = code || ''; },
  async start() {
    if (!(window.claude && typeof window.claude.use === 'function')) { this.set('nomcp', 'This view cannot reach your connectors. Open Lodestar on claude.ai or in the Claude app.'); return; }
    let mcp = null;
    try { mcp = await Promise.race([window.claude.use('mcp'), U.sleep(11000).then(() => null)]); } catch (e) { mcp = null; }
    if (!mcp) { this.set('nomcp', 'Connector access is not available in this view. Open Lodestar from your artifacts on claude.ai or in the Claude app.'); return; }
    this.mcp = mcp; this.first();
  },
  async first() {
    this.set('connecting', 'Asking Crypto.com for the first BTC quote…');
    try { await this.run('ticker'); this.set('live'); this.max = 3; setTimeout(() => { this.max = 2; }, 8000); if (!this.timer) this.timer = setInterval(() => this.pump(), 200); }
    catch (e) { this.fail(e, 'ticker', true); }
  },
  async run(key) {
    const s = this.srcs[key]; s.busy = true; this.inflight++; const sent = Date.now(); this.calls++;
    try {
      const opts = { cache: false }; try { if (AbortSignal.timeout) opts.signal = AbortSignal.timeout(15000); } catch (e) { /* older runtime */ }
      const r = await this.mcp.callTool(this.server, s.tool, s.input(), opts);
      const dt = Date.now() - sent; this.lat = this.lat ? this.lat * 0.85 + dt * 0.15 : dt;
      s.on(payload(r), sent); s.fails = 0; s.ok = Date.now(); s.err = ''; this.okAt = Date.now(); Bus.emit('feed', { key, ms: dt });
      if (this.state !== 'live') this.set('live');
    } finally { s.busy = false; this.inflight--; }
  },
  pump() {
    if (this.state === 'blocked' || this.state === 'approval' || !this.mcp) return;
    const now = Date.now(), mult = (SPEED[BQ.cfg.speed] || 1) * (document.hidden ? 4 : 1);
    for (const k of this.order) {
      if (this.inflight >= this.max) break;
      const s = this.srcs[k]; if (s.busy || now < (s.until || 0) || now - (s.last || 0) < s.every * mult) continue;
      s.last = now; this.run(k).catch(e => this.fail(e, k));
    }
    if (this.okAt && now - this.okAt > 20000 && this.state === 'live') this.set('stale', 'Crypto.com is slow to answer — retrying');
  },
  fail(e, key, first) {
    const code = (e && e.code) || 'upstream_error', s = this.srcs[key]; this.errs++; Bus.emit('feed.err', { key, code });
    this.log.unshift({ t: Date.now(), key, code, msg: String((e && e.message) || code).slice(0, 160) }); this.log.length = Math.min(this.log.length, 30);
    if (s) { s.fails = (s.fails || 0) + 1; s.err = code; }
    const hard = { needs_reauth: 'Crypto.com needs to be reconnected. Reconnect it in claude.ai Settings → Connectors, then tap Retry.', server_not_connected: 'Crypto.com isn’t connected for this account. Add it in claude.ai Settings → Connectors, then tap Retry.', selection_required: 'Choose which Crypto.com connector to use when Claude asks, then tap Retry.', not_in_manifest: 'Crypto.com was turned off for this page. Allow it, then tap Retry.', blocked_by_policy: 'Your organization’s policy blocks Crypto.com for this page.', consent_required: 'Allow Crypto.com for this page, then tap Retry.', server_not_found: 'The Crypto.com connector is no longer available.', not_granted: 'This view has no connector access.', capability_disabled: 'This view has no connector access.', capability_removed: 'This view has no connector access.', user_changed: 'The signed-in account changed. Reload the page.' };
    if (hard[code]) { this.set('blocked', hard[code], code); return; }
    if (code === 'approval_required') { this.set('approval', 'Lodestar needs your OK to read live BTC data from Crypto.com.', code); return; }
    const wait = Math.min(30000, Math.max(800, (e && e.retryAfterMs) || 1200) * 2 ** Math.min(5, (s && s.fails) || 1));
    if (s) s.until = Date.now() + wait;
    if (first) { this.set('connecting', 'Crypto.com did not answer (' + code + '). Retrying…', code); setTimeout(() => { if (this.state === 'connecting') this.first(); }, wait); }
  },
  retry() { if (this.mcp) this.first(); else this.start(); },
  age() { return M.tickTs ? U.now() - M.tickTs : Infinity; },
};


/* ---------- history backfill: Twelve Data 1-minute BTC/USD candles (your "candles" connector) fill gaps the Crypto.com feed cannot reach
   (it returns only 50 candles per request). Backfilled bars carry prices only (volume unknown = 0) and never overwrite Crypto.com bars. */
const Backfill = BQ.Backfill = {
  server: 'candles', state: 'idle', note: '', n: 0, at: 0, busy: false,
  async run(force) {
    if (this.busy || !Feed.mcp || !(BQ.cfg.backfill && BQ.cfg.backfill.on)) return;
    if (!force && this.at && Date.now() - this.at < 20 * MIN) return;
    this.busy = true; this.state = 'loading'; this.note = 'Loading 1-minute history…';
    try {
      const r = await Feed.mcp.callTool(this.server, 'get_time_series', { symbol: 'BTC/USD', interval: '1min', outputsize: 1200 }, { cache: false });
      const tx = r && Array.isArray(r.content) && r.content.find(c => c && c.type === 'text');
      let p = r && typeof r.payload === 'string' ? r.payload : tx ? tx.text : r && r.payload !== undefined ? r.payload : r;
      if (p && typeof p === 'object' && typeof p.text === 'string') p = p.text; if (p && typeof p === 'object' && typeof p.result === 'string') p = p.result;
      const rows = []; const txt = String(p || '');
      for (const line of txt.split(/\r?\n/)) { const a = line.split(/[;,]/); if (a.length < 5 || !/^\d{4}-\d\d-\d\d/.test(a[0])) continue; const t = Date.parse(a[0].trim().replace(' ', 'T') + 'Z'), o = +a[1], h = +a[2], l = +a[3], c = +a[4]; if (U.fin(t) && o > 0 && h > 0 && l > 0 && c > 0) rows.push({ t, o, h, l, c }); }
      if (!rows.length) { const j = find(typeof p === 'string' ? (() => { try { return JSON.parse(p); } catch (e) { return null; } })() : p, o => Array.isArray(o.values)); if (j) for (const v of j.values) { const t = Date.parse(String(v.datetime).replace(' ', 'T') + 'Z'); if (U.fin(t)) rows.push({ t, o: +v.open, h: +v.high, l: +v.low, c: +v.close }); } }
      if (!rows.length) throw Object.assign(new Error('No candles in the answer'), { code: 'tool_error' });
      // Twelve Data averages several exchanges, so its level differs slightly from Crypto.com's (about 0.2%). Match it using the
      // minutes both sources have, so the seam between filled-in and live bars is not mistaken for a price jump.
      const rat = []; for (const c of rows) { const i = U.bsearch(M.m1, c.t); const b = i >= 0 ? M.m1[i] : null; if (b && b.api && !b.bf && U.fin(b.c) && b.c > 0) rat.push(b.c / c.c); }
      rat.sort((x, y) => x - y); const k = rat.length >= 5 ? rat[rat.length >> 1] : 1;
      if (Math.abs(k - 1) >= 0.03) throw Object.assign(new Error('Twelve Data and Crypto.com prices disagree by ' + (100 * Math.abs(k - 1)).toFixed(1) + '%; history not filled'), { code: 'tool_error' });
      if (k !== 1) for (const c of rows) { c.o *= k; c.h *= k; c.l *= k; c.c *= k; }
      this.scale = k; this.overlap = rat.length;
      const now = U.now(); let got = 0;
      for (const c of rows) { if (c.t + MIN > now - 60000) continue; const i = U.bsearch(M.m1, c.t); if (i >= 0) continue; const b = newBar(c.t); Object.assign(b, { o: c.o, h: c.h, l: c.l, c: c.c, v: 0, vq: 0, api: 0, bf: 1, live: 0, bv: null, sv: null, fin: 1, ct: c.t + MIN }); M.m1.splice(-(i + 1), 0, b); got++; }
      if (got) { M.ver++; if (M.m1.length > 20000) M.m1.splice(0, M.m1.length - 20000); }
      this.n += got; this.at = Date.now(); this.state = 'ok'; this.note = `${got} one-minute bars filled from Twelve Data` + (this.overlap >= 5 ? ` (prices matched to Crypto.com over ${this.overlap} shared minutes, ×${k.toFixed(4)})` : ''); Bus.emit('backfill', { n: got, total: rows.length });
    } catch (e) { const code = (e && e.code) || 'error'; this.state = 'error'; this.at = Date.now(); this.note = ({ server_not_connected: 'The Twelve Data (“candles”) connector is not connected', consent_required: 'Allow the Twelve Data connector to backfill history', approval_required: 'Allow the Twelve Data connector to backfill history', not_in_manifest: 'Twelve Data backfill is turned off for this page' })[code] || 'History backfill failed (' + code + ')'; Bus.emit('backfill.err', { code }); }
    finally { this.busy = false; }
  },
};

/* ---------- series access (shared, cached by data version) ---------- */
const TFMIN = { '1m': 1, '5m': 5, '15m': 15, '30m': 30, '1h': 60, '4h': 240, '1D': 1440 };
const S = BQ.S = { cache: {}, TFMIN };
S.m1 = () => {
  const k = 'm1'; const c = S.cache[k]; if (c && c.ver === M.ver) return c.v;
  const v = []; for (const b of M.m1) { if (!U.fin(b.o) || !U.fin(b.c) || !(b.h >= b.l)) continue; v.push({ t: b.t, o: b.o, h: b.h, l: b.l, c: b.c, v: vol(b), bv: b.bv, sv: b.sv, n: b.n, imb: b.imbN ? b.imbS / b.imbN : (U.fin(b.imb) ? b.imb : null), live: b.live, bf: b.bf }); }
  S.cache[k] = { ver: M.ver, v }; return v;
};
S.bars = tf => {
  if (tf === '1m') return S.m1();
  const c = S.cache[tf]; if (c && c.ver === M.ver) return c.v;
  const mins = TFMIN[tf], ms = mins * MIN, now = U.now(), map = new Map();
  for (const b of (M.c[tf] || [])) map.set(b.t, Object.assign({ src: 'api' }, b));
  let cur = null; const agg = [];
  for (const b of S.m1()) {
    const t = U.floorT(b.t, ms);
    if (!cur || cur.t !== t) { cur = { t, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v, bv: b.bv || 0, sv: b.sv || 0, nb: 1, first: b.t, src: 'm1' }; agg.push(cur); }
    else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; cur.bv += b.bv || 0; cur.sv += b.sv || 0; cur.nb++; }
  }
  for (const a of agg) {
    const isCur = a.t + ms > now, complete = a.first === a.t && (isCur ? true : a.nb >= mins * 0.9);
    if (!complete) continue;
    if (isCur || !map.has(a.t)) map.set(a.t, a);
    else { const api = map.get(a.t); api.bv = a.bv; api.sv = a.sv; }
  }
  const v = [...map.values()].sort((a, b) => a.t - b.t);
  S.cache[tf] = { ver: M.ver, v }; return v;
};
S.segments = (bars, dt) => { const out = []; let cur = []; for (const b of bars) { if (cur.length && b.t - cur[cur.length - 1].t > dt * 1.5) { out.push(cur); cur = []; } cur.push(b); } if (cur.length) out.push(cur); return out; };
S.lastSeg = (bars, dt) => { let i = bars.length - 1; while (i > 0 && bars[i].t - bars[i - 1].t <= dt * 1.5) i--; return bars.slice(i); };
S.stitch = (fine, coarse) => { const f = S.bars(fine), c = S.bars(coarse); if (!f.length) return c.map(b => Object.assign({ dur: TFMIN[coarse] * MIN }, b)); const t0 = f[0].t; return c.filter(b => b.t + TFMIN[coarse] * MIN <= t0).map(b => Object.assign({ dur: TFMIN[coarse] * MIN }, b)).concat(f.map(b => Object.assign({ dur: TFMIN[fine] * MIN }, b))); };
S.priceAt = t => { const i = U.lastBefore(M.px, t); return i >= 0 ? M.px[i].p : NaN; };
S.retOver = ms => { const p0 = S.priceAt(U.now() - ms); return U.fin(p0) && U.fin(M.price) && p0 > 0 ? Math.log(M.price / p0) : NaN; };
S.subRets = (stepMs, spanMs) => { // returns from live price samples on a regular grid
  const now = U.now(), out = []; let prev = NaN;
  for (let t = now - spanMs; t <= now; t += stepMs) { const p = S.priceAt(t); if (U.fin(prev) && U.fin(p) && M.px.length && M.px[0].t <= t - stepMs) out.push(Math.log(p / prev)); prev = p; }
  return out;
};
S.flow = ms => { const t0 = U.now() - ms; let b = 0, s = 0, n = 0; for (let i = M.trades.length - 1; i >= 0; i--) { const tr = M.trades[i]; if (tr.t < t0) break; if (tr.s > 0) b += tr.q; else s += tr.q; n++; } return { b, s, n, imb: b + s > 0 ? (b - s) / (b + s) : 0, vol: b + s }; };
S.dayOpenT = t => U.floorT(t, DAY);
S.histDays = () => { const a = S.m1(); return a.length ? (a[a.length - 1].t - a[0].t) / DAY : 0; };

/* ---------- persistent storage (artifact database) ---------- */
const Store = BQ.Store = {
  db: null, ok: false, ro: false, state: 'init', note: 'Connecting to storage…', pend: new Map(), busy: new Set(), known: new Set(), archived: new Set(), writes: 0, errors: 0,
  async init() {
    if (!(window.claude && typeof window.claude.use === 'function')) { this.state = 'off'; this.note = 'Saving history needs Claude storage, which this view does not have. Forecasts are kept for this visit only.'; return; }
    try { this.db = await Promise.race([window.claude.use('db'), U.sleep(10000).then(() => null)]); } catch (e) { this.db = null; }
    if (!this.db) { this.state = 'off'; this.note = 'Storage is not available in this view. Forecasts are kept for this visit only.'; return; }
    this.ok = true; this.state = 'ok'; this.note = 'Forecast history and the 1-minute archive are saved to this artifact.';
    setInterval(() => this.flush(), 7000);
  },
  err(e) {
    const c = (e && e.code) || 'unavailable'; this.errors++;
    if (c === 'invalid_argument') { this.ro = true; this.state = 'ro'; this.note = 'This viewer cannot save history (view-only access). Forecasts are kept for this visit only.'; }
    else if (c === 'quota_exceeded') { this.state = 'full'; this.note = 'Artifact storage is full. Clear old history in Settings to keep saving.'; }
    else if (c === 'revoked') { this.ok = false; this.state = 'off'; this.note = 'Storage access ended for this view.'; }
    else this.note = 'Storage hiccup (' + c + ') — will retry.';
  },
  patch(path, init, patch) { if (!this.ok || this.ro) return; let p = this.pend.get(path); if (!p) { p = { init, patch: {} }; this.pend.set(path, p); } deepMerge(p.patch, patch); },
  async flush() {
    if (!this.ok || this.ro) return;
    for (const [path, p] of [...this.pend]) {
      if (this.busy.has(path)) continue; this.pend.delete(path); this.busy.add(path);
      (async () => {
        try {
          const ref = this.db.doc(path);
          if (!this.known.has(path)) { const s = await ref.get(); if (!s.exists) await ref.set(Object.assign({}, p.init, p.patch)); else await ref.update(p.patch); this.known.add(path); }
          else await ref.update(p.patch);
          this.writes++; Bus.emit('store', { path });
        } catch (e) { this.err(e); if (e && (e.code === 'unavailable' || !e.code)) { const q = this.pend.get(path); if (q) deepMerge(p.patch, q.patch); this.pend.set(path, p); } }
        finally { this.busy.delete(path); }
      })();
    }
  },
  // several documents at once, a few requests in flight instead of one after another (start-up loads use it: much quicker to load)
  async getMany(paths, conc = 6) { const out = new Array(paths.length).fill(null); if (!this.ok || !paths.length) return out; let i = 0;
    const worker = async () => { while (i < paths.length) { const k = i++; out[k] = await this.get(paths[k]); } };
    await Promise.all(Array.from({ length: Math.min(conc, paths.length) }, worker)); return out; },
  async get(path) { if (!this.ok) return null; try { const s = await this.db.doc(path).get(); return s.exists ? JSON.parse(JSON.stringify(s.data())) : null; /* the database returns read-only documents; callers update what they load (ledger, paper trades) */ } catch (e) { this.err(e); return null; } },
  async del(path) { if (!this.ok || this.ro) return; try { await this.db.doc(path).delete(); this.known.delete(path); } catch (e) { this.err(e); } },
  days(n, from) { const out = []; const t = U.floorT(from || U.now(), DAY); for (let i = 0; i < n; i++) out.push(U.dayKey(t - i * DAY)); return out; },
  archiveBars() {
    if (!this.ok || this.ro) return; const now = U.now(), patches = {};
    for (let i = M.m1.length - 1; i >= 0; i--) {
      const b = M.m1[i]; if (b.t > now - 2 * MIN) continue; if (b.t < now - 3 * HOUR) break;
      if (!b.fin || this.archived.has(b.t) || !U.fin(b.o)) continue;
      const day = U.dayKey(b.t), hhmm = new Date(b.t).toISOString().slice(11, 16).replace(':', '');
      const r = x => Math.round(x * 100) / 100, q = x => Math.round(x * 1e5) / 1e5;
      (patches[day] = patches[day] || {})[hhmm] = [r(b.o), r(b.h), r(b.l), r(b.c), q(vol(b)), b.live ? q(b.bv || 0) : null, b.live ? q(b.sv || 0) : null, b.n || 0, b.imbN ? Math.round(b.imbS / b.imbN * 1000) / 1000 : null];
      this.archived.add(b.t);
    }
    for (const day in patches) this.patch('candles/m1-' + day, { day }, { c: patches[day] });
  },
  async loadArchive(nDays) {
    if (!this.ok) return 0; let got = 0;
    const days = this.days(nDays), docs = await this.getMany(days.map(day => 'candles/m1-' + day));
    for (const [di, day] of days.entries()) {
      const d = docs[di]; if (!d || !d.c) continue; this.known.add('candles/m1-' + day);
      const y = +day.slice(0, 4), mo = +day.slice(4, 6) - 1, dd = +day.slice(6, 8);
      for (const hhmm in d.c) {
        const a = d.c[hhmm]; if (!Array.isArray(a) || a.length < 5) continue;
        const t = Date.UTC(y, mo, dd, +hhmm.slice(0, 2), +hhmm.slice(2, 4)); this.archived.add(t);
        const i = U.bsearch(M.m1, t); if (i >= 0) continue;
        const b = newBar(t); Object.assign(b, { o: a[0], h: a[1], l: a[2], c: a[3], v: a[4], bv: a[5], sv: a[6], n: a[7] || 0, imb: a[8], api: a[4] === 0 ? 0 : 1, bf: a[4] === 0 ? 1 : 0, fin: 1, live: a[5] !== null && a[5] !== undefined ? 1 : 0, ct: t + MIN });
        if (b.live) { b.lv = 0; }
        M.m1.splice(-(i + 1), 0, b); got++;
      }
    }
    M.ver++; M.loadedArchiveDays = nDays; return got;
  },
};
BQ.boot = async () => {
  Feed.start();
  setInterval(() => { if (Feed.state === 'live' && M.m1.length > 20) Backfill.run(); }, 5000);
  if (BQ.News) BQ.News.start();
  await Store.init();
  if (Store.ok) {
    const s = await Store.get('config/settings'); if (s) { deepMerge(BQ.cfg, s); try { localStorage.setItem('bq.cfg', JSON.stringify(BQ.cfg)); } catch (e) { /* ignore */ } }
    await Store.loadArchive(4);
    if (BQ.Ledger) await BQ.Ledger.load();
    if (BQ.News) await BQ.News.load();
  }
  if (BQ.Mem) BQ.Mem.start();
  if (BQ.KB) BQ.KB.start();
};
})();
