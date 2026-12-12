/* Bitcoin Quantum — multi-asset feed (Crypto: BTC, ETH, SOL · Stocks: any US stock or ETF).
   Bitcoin keeps its own feed (core.js), engines and learning memory, untouched. Every other asset gets this separate,
   lighter feed, so ETH or stock prices can never reach Bitcoin's agents or ledger.
   Crypto: Crypto.com live ticker and candles + Twelve Data history. Stocks: Twelve Data only, through a queue that stays
   inside the free plan (8 calls a minute, 800 a day). Stock times come back in New York time and are converted to UTC. */
(function () {
const BQ = window.BQ, U = BQ.U, MIN = 60000;
const A = BQ.Asset = {};
A.CRYPTO = [{ kind: 'crypto', sym: 'BTC', name: 'Bitcoin', cdc: 'BTC_USD', td: 'BTC/USD', pm: 'btc' },
            { kind: 'crypto', sym: 'ETH', name: 'Ethereum', cdc: 'ETH_USD', td: 'ETH/USD', pm: 'eth' },
            { kind: 'crypto', sym: 'SOL', name: 'Solana', cdc: 'SOL_USD', td: 'SOL/USD', pm: 'sol' }];
A.WATCH = ['NVDA', 'TSLA', 'AAPL', 'AMD', 'PLTR', 'MSFT', 'AMZN', 'META', 'GOOGL', 'NFLX', 'AVGO', 'COIN', 'MSTR', 'SMCI', 'INTC', 'MU',
           'SOFI', 'HOOD', 'RIVN', 'UBER', 'BAC', 'JPM', 'SPY', 'QQQ', 'IWM'];
const TFMS = { '1m': 1, '5m': 5, '15m': 15, '1h': 60, '4h': 240, '1D': 1440 };
const TDI = { '1m': '1min', '5m': '5min', '15m': '15min', '1h': '1h', '4h': '4h', '1D': '1day' };
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('bq.' + k)); localStorage.setItem('bq.' + k, JSON.stringify(v)); } catch (e) { return null; } };
const mcp = () => BQ.Feed && BQ.Feed.mcp;
const raw = r => { let p = r && r.payload !== undefined ? r.payload : r; if ((p == null || p === '') && r && Array.isArray(r.content)) { const t = r.content.find(c => c && c.type === 'text'); if (t) p = t.text; }
  if (typeof p === 'string') { const x = p.trim(); if (x[0] === '{' || x[0] === '[') { try { return JSON.parse(x); } catch (e) {} } } return p; };   // keeps Twelve Data's plain-text tables intact
const call = async (srv, tool, input) => { const m = mcp(); if (!m) throw new Error('no connector yet'); const o = { cache: false }; try { if (AbortSignal.timeout) o.signal = AbortSignal.timeout(20000); } catch (e) {} const r = await m.callTool(srv, tool, input, o); return srv === 'candles' ? raw(r) : U.payload(r); };
const text = p => typeof p === 'string' ? p : p && typeof p.text === 'string' ? p.text : p && typeof p.result === 'string' ? p.result : p;

/* ---------- Twelve Data queue: one call every 8 s at most, newest-needed first ---------- */
const Q = { list: [], busy: false, last: 0, used: 0 };
A.td = (tool, input, pri = 1, tf) => new Promise((res, rej) => { Q.list.push({ tool, input, pri, tf, res, rej }); pump(); });
// the candle size on the Pro Chart right now goes first, even if it was asked for after others (it changes as you tap sizes)
const qpri = j => j.pri + (j.tf && j.tf === A.chartTf ? 10 : 0);
function pump() {
  if (Q.busy || !Q.list.length) return; const wait = Q.last + 8000 - Date.now(); if (wait > 0) { if (!Q.timer) Q.timer = setTimeout(() => { Q.timer = 0; pump(); }, wait + 50); return; }
  Q.list.sort((a, b) => qpri(b) - qpri(a)); const j = Q.list.shift(); Q.busy = true; Q.last = Date.now(); Q.used++;
  call('candles', j.tool, j.input).then(j.res, j.rej).finally(() => { Q.busy = false; setTimeout(pump, 50); });
}
A.queueLen = () => Q.list.length;

/* ---------- FMP (Financial Modeling Prep, free plan): whole-market trending, search, quotes, daily candles ----------
   About 250 calls a day on the free plan, so the bot counts its own calls and stops at 200, then uses Twelve Data. */
const FMP = A.fmp = { off: 0, err: '' };
const today = () => new Date().toISOString().slice(0, 10);
FMP.used = () => { const b = LS('fmpBudget'); return b && b.d === today() ? b.n : 0; };
FMP.ok = () => !!mcp() && FMP.used() < 200 && Date.now() > FMP.off;
FMP.call = async (tool, input) => { if (!FMP.ok()) throw new Error('FMP unavailable'); LS('fmpBudget', { d: today(), n: FMP.used() + 1 });
  try { const r = raw(await mcp().callTool('FMP', tool, input, { cache: false })); const t = typeof r === 'string' ? r : '';
    if (/ACCESS DENIED|higher plan|limit reach|Error/i.test(t.slice(0, 200))) throw new Error(t.slice(0, 120));
    let v = r; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) {} } if (!Array.isArray(v)) v = v && (v.data || v.result) || []; FMP.err = ''; return v; }
  catch (e) { FMP.err = (e && e.message) || 'FMP error'; FMP.off = Date.now() + 10 * 60000; throw e; } };   // after an error, rest FMP for 10 minutes
const US = /^(NASDAQ|NYSE|AMEX|NYSE ?ARCA|CBOE|BATS)$/i;

/* New York wall-clock time → UTC ms (stock candles come back in exchange time) */
const NYF = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
const nyParts = t => { const o = {}; for (const p of NYF.formatToParts(new Date(t))) o[p.type] = +p.value; return o; };
A.nyToUtc = s => { const m = String(s).trim().match(/^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d)(?::(\d\d))?)?/); if (!m) return NaN;
  const g = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)); if (!m[4]) return g;
  const p = nyParts(g), wall = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second); return g - (wall - g); };
const utc = s => { const x = String(s).trim(); return Date.parse(x.replace(' ', 'T') + (x.includes(':') ? 'Z' : 'T00:00:00Z')); };
A.parseRows = (p, stock) => { p = text(p); const rows = [];
  if (typeof p === 'string' && p.trim()[0] === '{') { try { p = JSON.parse(p); } catch (e) {} }
  const ts = s => stock ? A.nyToUtc(s) : utc(s);
  if (p && typeof p === 'object' && Array.isArray(p.values)) for (const v of p.values) rows.push({ t: ts(v.datetime), o: +v.open, h: +v.high, l: +v.low, c: +v.close, v: +v.volume || 0 });
  else for (const line of String(p || '').split(/\r?\n/)) { const a = line.split(/[;,]/); if (a.length >= 5 && /^\d{4}-\d\d-\d\d/.test(a[0])) rows.push({ t: ts(a[0]), o: +a[1], h: +a[2], l: +a[3], c: +a[4], v: +a[5] || 0 }); }
  return rows.filter(b => isFinite(b.t) && b.c > 0).sort((a, b) => a.t - b.t); };
A.parseQuote = p => { p = text(p); if (p && typeof p === 'object' && p.symbol) return p;
  const L = String(p || '').trim().split(/\r?\n/); if (L.length < 2) return null; const k = L[0].split(';'), v = L[1].split(';'), o = {}; k.forEach((x, i) => { o[x] = v[i]; }); return o.symbol ? o : null; };

/* ---------- selection ---------- */
A.cur = LS('asset') || A.CRYPTO[0];
A.isBTC = () => A.cur.kind === 'crypto' && A.cur.sym === 'BTC';
A.isStock = () => A.cur.kind === 'stock';
A.label = () => A.isStock() ? A.cur.sym : A.cur.sym + '/USD';
A.dp = () => { const p = A.price() || A.cur.px; return !p ? 2 : p < 0.0001 ? 8 : p < 0.01 ? 6 : p < 10 ? 4 : 2; };   // px: a price hint from the Trading Simulator before the feed answers
A.set = a => { const n = a.kind === 'crypto' ? A.CRYPTO.find(x => x.sym === a.sym) || a : { kind: 'stock', sym: String(a.sym).toUpperCase(), name: a.name || a.sym, exch: a.exch || '', px: a.px };
  if (n.sym === A.cur.sym && n.kind === A.cur.kind) return; A.cur = n; LS('asset', n); F.reset(); BQ.Bus.emit('asset', { txt: `Now showing ${n.name} (${n.sym})` });
  if (n.kind === 'stock') setTimeout(() => { if (A.cur === n) needHist('5m'); }, 0); };   // 5-minute candles first: the other intraday sizes can be built from them while they load

/* ---------- the selected asset's feed (idle while Bitcoin is selected: Bitcoin uses core.js) ---------- */
const F = A.feed = { live: {}, hist: {}, histAt: {}, tick: null, ver: 0, at: {}, err: '' };
F.reset = () => { F.live = {}; F.hist = {}; F.histAt = {}; F.tick = null; F.ver++; F.at = {}; F.err = ''; F.lvl = {}; F.prov = {}; };
const HC = tf => 'hc.' + (A.cur.kind === 'stock' ? 's.' : 'c.') + A.cur.sym + '.' + tf;
const histSave = (tf, rows) => { try { const k = HC(tf); LS(k, { at: Date.now(), r: rows.slice(-400).map(b => [b.t, b.o, b.h, b.l, b.c, b.v || 0]) });
  const idx = (LS('hc.idx') || []).filter(x => x !== k); idx.push(k); while (idx.length > 12) { try { localStorage.removeItem('bq.' + idx.shift()); } catch (e) {} } LS('hc.idx', idx); } catch (e) {} };
const histLoad = tf => { if (F.hist[tf]) return; const c = LS(HC(tf)); if (c && c.r && Date.now() - c.at < 12 * 3600e3) { F.hist[tf] = c.r.map(a => ({ t: a[0], o: a[1], h: a[2], l: a[3], c: a[4], v: a[5] })); F.ver++; } };
A.chartTf = null;   // the candle size open on the Pro Chart: its history is fetched first
const SEC = { tick: 2000, '1m': 15000, '5m': 30000, '15m': 60000, '1h': 300000, '4h': 900000, '1D': 1800000 };
async function cryptoTick() {
  const a = A.cur, now = Date.now(); if (a.kind !== 'crypto' || a.sym === 'BTC' || !mcp()) return;
  // every request that is due goes out at once, so a freshly opened chart has its candles after one round trip
  await Promise.all(Object.keys(SEC).map(async k => { if (now - (F.at[k] || 0) < SEC[k] * (document.hidden ? 4 : 1)) return; F.at[k] = now;
    try {
      if (k === 'tick') { const d = U.find(await call('Crypto.com', 'get_ticker', { instrument_name: a.cdc }), o => o.last !== undefined); if (d && A.cur === a) { F.tick = { last: +d.last, high: +d.high, low: +d.low, chg: +d.change, vol: +d.volume_value || +d.volume || 0, t: Date.parse(d.timestamp) || now }; F.ver++; } }
      else { const p = await call('Crypto.com', 'get_candlestick', { instrument_name: a.cdc, timeframe: k }), d = U.find(p, o => Array.isArray(o.data)); if (d && A.cur === a) { F.live[k] = d.data.map(x => ({ t: Date.parse(x.timestamp), o: +x.open, h: +x.high, l: +x.low, c: +x.close, v: +x.volume || 0 })).filter(b => isFinite(b.t) && b.c > 0).sort((x, y) => x.t - y.t); F.ver++; } }
      F.err = '';
    } catch (e) { F.err = (e && e.message) || 'feed error'; F.at[k] = now - SEC[k] * 0.7; }
  }));
}
async function stockTick() {
  const a = A.cur; if (a.kind !== 'stock' || !mcp()) return; const now = Date.now(), open = A.marketOpen();
  if (FMP.ok() && now - (F.at.q || 0) > (open ? (A.chartTf ? 30000 : 2 * MIN) : 15 * MIN) && !F.qBusy && !(open && A.chartTf && now - (F.at.fq || 0) < 2 * MIN)) { F.at.fq = now; F.at.q = now; F.qBusy = true;
    FMP.call('quote', { endpoint: 'quote', symbol: a.sym }).then(r => { const q = r[0]; if (q && A.cur === a && q.price > 0) { F.tick = { last: +q.price, high: +q.dayHigh, low: +q.dayLow, chg: +q.changePercentage / 100, prev: +q.previousClose, vol: +q.volume, avgVol: NaN, name: q.name, exch: q.exchange, open: A.marketOpen(), w52: [+q.yearLow, +q.yearHigh], t: now, src: 'FMP' }; if (q.name && a.name === a.sym) a.name = q.name; F.ver++; } else throw new Error('no quote'); })
      .catch(() => { F.at.q = 0; }).finally(() => { F.qBusy = false; }); return; }
  if (now - (F.at.q || 0) > (open ? (A.chartTf ? 30000 : 60000) : 15 * MIN) && !F.qBusy) { F.at.q = now; F.qBusy = true;   // every 30 s while the Pro Chart is open (Twelve Data free plan: 8 calls a minute)
    A.td('get_quote', { symbol: a.sym }, 3).then(p => { const q = A.parseQuote(p); if (q && A.cur === a) { F.tick = { last: +q.close, high: +q.high, low: +q.low, chg: +q.percent_change / 100, prev: +q.previous_close, vol: +q.volume, avgVol: +q.average_volume, name: q.name, exch: q.exchange, open: q.is_market_open === 'true' || q.is_market_open === true, w52: [+q.fifty_two_week_low, +q.fifty_two_week_high], t: now }; if (q.name && a.name === a.sym) a.name = q.name; F.ver++; } }, e => { F.err = e.message; }).finally(() => { F.qBusy = false; }); }
}
setInterval(() => { cryptoTick().catch(() => {}); stockTick(); }, 1000);

/* history: crypto 400 candles (Twelve Data) under Crypto.com's live ones; stocks 400 candles of everything */
const STALE = tf => A.isStock() ? (A.marketOpen() ? { '1m': 2, '5m': 5, '15m': 10, '1h': 20, '4h': 60, '1D': 120 }[tf] : 240) * MIN : 30 * MIN;
function needHist(tf) { const a = A.cur; if (A.isBTC()) return; histLoad(tf); if (!mcp() || (F.histAt[tf] && Date.now() - F.histAt[tf] < STALE(tf))) return; F.histAt[tf] = Date.now();
  if (a.kind === 'stock' && tf === '1D' && FMP.ok()) { const from = new Date(Date.now() - 730 * 86400000).toISOString().slice(0, 10);
    FMP.call('chart', { endpoint: 'historical-price-eod-full', symbol: a.sym, from_date: from }).then(r => { if (A.cur !== a) return; const rows = r.map(x => ({ t: Date.parse(x.date + 'T00:00:00Z'), o: +x.open, h: +x.high, l: +x.low, c: +x.close, v: +x.volume || 0 })).filter(b => isFinite(b.t) && b.c > 0).sort((x, y) => x.t - y.t); if (rows.length) { F.hist['1D'] = rows; F.ver++; histSave('1D', rows); } else throw new Error('no candles'); })
      .catch(() => { F.histAt[tf] = 0; }); return; }
  A.td('get_time_series', { symbol: a.td || a.sym, interval: TDI[tf], outputsize: 400 }, tf === A.chartTf ? 4 : 2, tf).then(p => { if (A.cur !== a) return; const rows = A.parseRows(p, a.kind === 'stock'); if (rows.length) { F.hist[tf] = rows; F.ver++; histSave(tf, rows); } }, e => { F.err = e.message; F.histAt[tf] = Date.now() - STALE(tf) + 60000; });
}
const med = a => { const x = a.slice().sort((p, q) => p - q); return x[x.length >> 1]; };
function level(tf) {   // Twelve Data → Crypto.com price ratio, from the candles both have (stocks: Twelve Data only, ratio 1)
  const H = F.hist[tf] || [], L = F.live[tf] || []; if (A.isStock() || !H.length) return 1;
  const key = H.length + ':' + H[H.length - 1].t + ':' + L.length, c = (F.lvl || (F.lvl = {}))[tf]; if (c && c.key === key) return c.k;
  const lm = new Map(L.map(b => [b.t, b.c])), r = []; for (const b of H) { const x = lm.get(b.t); if (x > 0 && b.c > 0) r.push(x / b.c); }
  let k = r.length >= 3 ? med(r) : 1; if (!(Math.abs(k - 1) < 0.03)) k = 1;   // far apart means something else is wrong: do not bend prices
  F.lvl[tf] = { key, k }; return k; }
// Stocks: Twelve Data allows one call every 8 s, so a new candle size can take a while. Until it arrives, build it from a finer
// size already loaded (same New York session alignment as the live candles); the real history replaces it as soon as it lands.
const FINER = { '5m': ['1m'], '15m': ['5m', '1m'], '1h': ['15m', '5m'], '4h': ['1h', '15m', '5m'] };
function provisional(tf) {
  if (!A.isStock()) return null; const ms = TFMS[tf] * MIN;
  for (const f of FINER[tf] || []) { const src = F.hist[f]; if (!src || src.length < 20) continue;
    const key = A.cur.sym + ':' + f + ':' + src.length + ':' + src[src.length - 1].t, c = (F.prov || (F.prov = {}))[tf]; if (c && c.key === key) return c.rows;
    const out = new Map(); for (const b of src) { const t = A.candleStart(b.t, ms); if (!isFinite(t)) continue; const o = out.get(t);
      if (!o) out.set(t, { t, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v || 0 }); else { o.h = Math.max(o.h, b.h); o.l = Math.min(o.l, b.l); o.c = b.c; o.v += b.v || 0; } }
    const rows = [...out.values()].sort((x, y) => x.t - y.t); F.prov[tf] = { key, rows }; return rows; }
  return null;
}
A.provisional = tf => !(F.hist[tf] && F.hist[tf].length) && !!provisional(tf);
A.bars = tf => { if (A.isBTC()) return BQ.S.bars(tf); needHist(tf); const m = new Map(), k = level(tf), H = F.hist[tf] && F.hist[tf].length ? F.hist[tf] : provisional(tf) || [];
  for (const b of H) m.set(b.t, k === 1 ? b : { t: b.t, o: b.o * k, h: b.h * k, l: b.l * k, c: b.c * k, v: b.v }); for (const b of F.live[tf] || []) m.set(b.t, b);
  const v = [...m.values()].sort((x, y) => x.t - y.t);
  if (F.tick && v.length) { const L = v[v.length - 1]; if (Date.now() < L.t + TFMS[tf] * MIN) { L.c = F.tick.last; L.h = Math.max(L.h, L.c); L.l = Math.min(L.l, L.c); } }
  return v.slice(-600); };
A.candleStart = (t, ms) => { if (!A.isStock()) return Math.floor(t / ms) * ms;
  const p = nyParts(t), day = Date.UTC(p.year, p.month - 1, p.day); if (ms >= 864e5) return day;   // daily stock candles are dated by the New York day
  const o930 = A.nyToUtc(new Date(day).toISOString().slice(0, 10) + ' 09:30:00'); return t < o930 ? NaN : o930 + Math.floor((t - o930) / ms) * ms; };
A.liveNow = () => !A.isStock() || A.marketOpen();
A.closed = tf => { const ms = TFMS[tf] * MIN, now = U.now(); return A.bars(tf).filter(b => b.t + ms <= now).map(b => ({ t: b.t, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v || 0 })).slice(-400); };
A.price = () => A.isBTC() ? BQ.M.price : F.tick ? F.tick.last : (() => { const b = (F.live['1m'] || F.hist['1h'] || []); return b.length ? b[b.length - 1].c : null; })();
A.ver = () => A.isBTC() ? BQ.M.ver : F.ver;
A.tick = () => A.isBTC() ? null : F.tick;

/* US stock market hours (9:30–16:00 New York, Mon–Fri; holidays not included) */
A.marketOpen = (t = Date.now()) => { const p = nyParts(t), d = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay(), m = p.hour * 60 + p.minute; return d > 0 && d < 6 && m >= 570 && m < 960; };

/* ---------- menu data: crypto tiles, Polymarket lines, stock search, trending watchlist ---------- */
const MENU = A.menu = { tick: {}, lines: {}, at: 0, linesAt: 0, trend: null, trendAt: 0, trendBusy: false, search: { q: '', res: null, busy: false, err: '' } };
A.menuTick = async () => { const now = Date.now(); if (!mcp()) return;
  if (now - MENU.at > 10000) { MENU.at = now; for (const c of A.CRYPTO) { if (c.sym === 'BTC') continue; try { const d = U.find(await call('Crypto.com', 'get_ticker', { instrument_name: c.cdc }), o => o.last !== undefined); if (d) MENU.tick[c.sym] = { last: +d.last, chg: +d.change, high: +d.high, low: +d.low }; } catch (e) {} } }
  if (now - MENU.linesAt > 15000) { MENU.linesAt = now; for (const m of ['5m', '15m']) { try { const p = await call('Blinko line', 'get_lines', { market: m }); const L = U.find(p, o => o.lines) ; if (L) MENU.lines[m] = L.lines; } catch (e) {} } }
};
A.search = q => { q = String(q || '').trim(); if (!q) return; MENU.search = { q, res: null, busy: true, err: '' };
  if (FMP.ok()) { const tick = /^[A-Za-z.]{1,5}$/.test(q);
    FMP.call('search', { endpoint: tick ? 'search-symbol' : 'search-name', query: q, limit: 30 }).then(r => {
      const res = r.filter(x => US.test(x.exchange || '') && (!x.currency || x.currency === 'USD')).map(x => ({ sym: x.symbol, name: x.name, exch: x.exchange, type: x.exchangeFullName || '' })).slice(0, 12);
      MENU.search.res = res; MENU.search.busy = false; BQ.Bus.emit('asset.search', {}); }).catch(() => tdSearch(q)); return; }
  tdSearch(q); };
const tdSearch = q => {
  A.td('search_symbol', { symbol: q, country: 'United States', outputsize: 15 }, 4).then(p => { let r = text(p); if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { r = []; } } if (r && !Array.isArray(r)) r = r.data || [];
    MENU.search.res = (r || []).filter(x => /stock|etf/i.test(x.instrument_type || '') && (!x.country || /united states/i.test(x.country))).map(x => ({ sym: x.symbol, name: x.instrument_name, exch: x.exchange, type: x.instrument_type })).slice(0, 12); },
  e => { MENU.search.err = (e && e.message) || 'search failed'; }).finally(() => { MENU.search.busy = false; BQ.Bus.emit('asset.search', {}); }); };

/* Trending (free plan): quotes for the watchlist, one per queue slot, refreshed hourly while the market is open
   (every 6 hours when closed). Shared through the database, so other tabs and reloads reuse it. */
A.trendRefresh = async () => {
  if (MENU.trendBusy || !mcp()) return; const S = BQ.Store;
  if (!MENU.trend && S && S.ok) { try { const d = await S.get('stocks/trending'); if (d && (d.q || d.gainers)) { MENU.trend = d; MENU.trendAt = d.at || 0; } } catch (e) {} }
  const fresh = MENU.trend && MENU.trend.src === 'FMP' ? (A.marketOpen() ? 30 * MIN : 3 * 60 * MIN) : (A.marketOpen() ? 60 * MIN : 6 * 60 * MIN);
  if (Date.now() - (MENU.trendAt || 0) < fresh) return;
  if (FMP.ok()) { MENU.trendBusy = true; MENU.trendAt = Date.now();
    try { const keep = r => r.filter(x => US.test(x.exchange || '') && +x.price >= 5 && !/[.^]/.test(x.symbol)).map(x => ({ sym: x.symbol, name: x.name, price: +x.price, pct: +x.changesPercentage })).slice(0, 8);
      const g = await FMP.call('marketPerformance', { endpoint: 'biggest-gainers' }), l = await FMP.call('marketPerformance', { endpoint: 'biggest-losers' }), m = await FMP.call('marketPerformance', { endpoint: 'most-active' });
      MENU.trend = { at: Date.now(), src: 'FMP', gainers: keep(g).sort((x, y) => y.pct - x.pct), losers: keep(l).sort((x, y) => x.pct - y.pct), active: keep(m) }; MENU.trendBusy = false; BQ.Bus.emit('asset.trend', {});
      if (S && S.ok) S.patch('stocks/trending', {}, { at: MENU.trend.at, src: 'FMP', gainers: MENU.trend.gainers, losers: MENU.trend.losers, active: MENU.trend.active });
      return; } catch (e) { MENU.trendBusy = false; console.warn('[BQ trending] FMP', e); } }
  const due = A.marketOpen() ? 60 * MIN : 6 * 60 * MIN; if (MENU.trend && MENU.trend.src !== 'FMP' && Date.now() - (MENU.trend.at || 0) < due) return;
  MENU.trendBusy = true; MENU.trendAt = Date.now(); const q = Object.assign({}, MENU.trend && MENU.trend.q);
  for (const s of A.WATCH) { try { const r = A.parseQuote(await A.td('get_quote', { symbol: s }, 0)); if (r) { q[s] = { name: r.name, price: +r.close, pct: +r.percent_change, vol: +r.volume, avgVol: +r.average_volume, open: r.is_market_open === 'true' }; MENU.trend = { at: Date.now(), q }; BQ.Bus.emit('asset.trend', {}); } } catch (e) {} }
  MENU.trend = { at: Date.now(), q }; MENU.trendBusy = false; if (S && S.ok) S.patch('stocks/trending', {}, { at: MENU.trend.at, src: 'watchlist', q });
};
A.trending = () => { const T = MENU.trend; if (T && T.src === 'FMP' && T.gainers) return { at: T.at, src: 'FMP', gainers: T.gainers, losers: T.losers, active: T.active, n: 0 };
  const q = T && T.q; if (!q) return null; const L = Object.entries(q).map(([sym, x]) => ({ sym, ...x, rv: x.avgVol ? x.vol / x.avgVol : 0 })).filter(x => isFinite(x.price));
  return { at: MENU.trend.at, gainers: [...L].sort((a, b) => b.pct - a.pct).slice(0, 6), losers: [...L].sort((a, b) => a.pct - b.pct).slice(0, 6), active: [...L].sort((a, b) => b.rv - a.rv).slice(0, 6), n: L.length }; };
})();

/* ---------- search suggestions: popular US stocks and ETFs, matched by ticker, name, nickname or close spelling ----------
   Instant and free (no data calls). The real search (Twelve Data) still confirms the symbol. */
(function () {
const A = window.BQ.Asset;
A.POPULAR = `NVDA|NVIDIA|nvidia geforce;TSLA|Tesla|tesla elon musk;AAPL|Apple|iphone apple;MSFT|Microsoft|windows xbox;AMZN|Amazon|aws;GOOGL|Alphabet (Google)|google youtube;GOOG|Alphabet (Google) Class C|google;META|Meta Platforms|facebook instagram whatsapp;NFLX|Netflix|;AMD|Advanced Micro Devices|amd radeon;INTC|Intel|;AVGO|Broadcom|;TSM|Taiwan Semiconductor|tsmc;QCOM|Qualcomm|;MU|Micron Technology|;ARM|Arm Holdings|;SMCI|Super Micro Computer|supermicro;PLTR|Palantir|;SNOW|Snowflake|;CRM|Salesforce|;ORCL|Oracle|;ADBE|Adobe|;IBM|IBM|international business machines;CSCO|Cisco|;SHOP|Shopify|;UBER|Uber|;LYFT|Lyft|;ABNB|Airbnb|;DASH|DoorDash|;SPOT|Spotify|;SNAP|Snap|snapchat;PINS|Pinterest|;RDDT|Reddit|;RBLX|Roblox|;U|Unity Software|;DIS|Disney|walt disney;WBD|Warner Bros Discovery|hbo;PARA|Paramount|;CMCSA|Comcast|nbc;T|AT&T|att;VZ|Verizon|;TMUS|T-Mobile|tmobile;COIN|Coinbase|;MSTR|MicroStrategy (Strategy)|strategy saylor;HOOD|Robinhood|;SQ|Block (Square)|square cash app;PYPL|PayPal|;SOFI|SoFi Technologies|;AFRM|Affirm|;UPST|Upstart|;MARA|MARA Holdings|marathon digital;RIOT|Riot Platforms|;CLSK|CleanSpark|;IBIT|iShares Bitcoin Trust|bitcoin etf blackrock;GBTC|Grayscale Bitcoin Trust|bitcoin etf;V|Visa|;MA|Mastercard|;AXP|American Express|amex;JPM|JPMorgan Chase|chase;BAC|Bank of America|;WFC|Wells Fargo|;C|Citigroup|citi;GS|Goldman Sachs|;MS|Morgan Stanley|;SCHW|Charles Schwab|;BRK.B|Berkshire Hathaway|berkshire buffett;BLK|BlackRock|;KO|Coca-Cola|coke coca cola;PEP|PepsiCo|pepsi;MCD|McDonald's|mcdonalds;SBUX|Starbucks|;CMG|Chipotle|;WMT|Walmart|;COST|Costco|;TGT|Target|;HD|Home Depot|;LOW|Lowe's|lowes;NKE|Nike|;LULU|Lululemon|;PG|Procter & Gamble|procter gamble;JNJ|Johnson & Johnson|johnson johnson;PFE|Pfizer|;MRNA|Moderna|;LLY|Eli Lilly|lilly;NVO|Novo Nordisk|ozempic wegovy;UNH|UnitedHealth|united health;ABBV|AbbVie|;MRK|Merck|;CVS|CVS Health|;HIMS|Hims & Hers|hims hers;XOM|Exxon Mobil|exxon;CVX|Chevron|;OXY|Occidental Petroleum|;BA|Boeing|;LMT|Lockheed Martin|;RTX|RTX (Raytheon)|raytheon;GE|GE Aerospace|general electric;CAT|Caterpillar|;DE|Deere|john deere;F|Ford|ford motor;GM|General Motors|;RIVN|Rivian|;LCID|Lucid|;NIO|NIO|;XPEV|XPeng|;LI|Li Auto|;BABA|Alibaba|;JD|JD.com|;PDD|PDD (Temu)|temu pinduoduo;BIDU|Baidu|;SONY|Sony|;TM|Toyota|;GME|GameStop|game stop;AMC|AMC Entertainment|;BB|BlackBerry|;NOK|Nokia|;SPCE|Virgin Galactic|;RKLB|Rocket Lab|;ASTS|AST SpaceMobile|;IONQ|IonQ|quantum;RGTI|Rigetti Computing|quantum;QBTS|D-Wave Quantum|dwave quantum;SOUN|SoundHound AI|;BBAI|BigBear.ai|;AI|C3.ai|c3;PATH|UiPath|;NET|Cloudflare|;CRWD|CrowdStrike|;PANW|Palo Alto Networks|;ZS|Zscaler|;DDOG|Datadog|;MDB|MongoDB|;TEAM|Atlassian|;NOW|ServiceNow|;INTU|Intuit|turbotax;ZM|Zoom|;DOCU|DocuSign|;ETSY|Etsy|;EBAY|eBay|;W|Wayfair|;CHWY|Chewy|;PTON|Peloton|;DKNG|DraftKings|draft kings;PENN|PENN Entertainment|;LVS|Las Vegas Sands|;MGM|MGM Resorts|;DAL|Delta Air Lines|delta;UAL|United Airlines|;AAL|American Airlines|;LUV|Southwest Airlines|southwest;CCL|Carnival|;RCL|Royal Caribbean|;NCLH|Norwegian Cruise Line|;MAR|Marriott|;SPY|SPDR S&P 500 ETF|s&p 500 sp500;QQQ|Invesco QQQ (Nasdaq-100)|nasdaq 100;IWM|iShares Russell 2000 ETF|russell 2000 small caps;DIA|SPDR Dow Jones ETF|dow jones;VOO|Vanguard S&P 500 ETF|vanguard s&p 500;VTI|Vanguard Total Stock Market ETF|total market;TQQQ|ProShares UltraPro QQQ (3x)|3x nasdaq;SQQQ|ProShares UltraPro Short QQQ|short nasdaq;SOXL|Direxion Semiconductor Bull 3x|semiconductor 3x;ARKK|ARK Innovation ETF|cathie wood ark;GLD|SPDR Gold Shares|gold etf;SLV|iShares Silver Trust|silver etf;USO|United States Oil Fund|oil etf;TLT|iShares 20+ Year Treasury Bond ETF|bonds treasury;XLE|Energy Select Sector SPDR|energy etf;XLF|Financial Select Sector SPDR|banks etf;SMH|VanEck Semiconductor ETF|chips etf`
  .split(';').map(r => { const [sym, name, alias] = r.split('|'); return { sym, name, alias: alias || '' }; });
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const dl = (a, b) => { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; const d = []; for (let i = 0; i <= m; i++) { d[i] = [i]; } for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); } return d[m][n]; };
/* Returns up to n {sym, name, why} ranked: ticker, start of name, nickname, contains, then close spellings. */
A.suggest = (q, n = 8) => { const x = norm(q), xs = x.replace(/ /g, ''); if (!x) return [];
  const out = [];
  for (const s of A.POPULAR) { const t = s.sym.toLowerCase().replace('.', ''), nm = norm(s.name), al = norm(s.alias), words = (nm + ' ' + al).split(' ').filter(Boolean), compact = nm.replace(/ /g, '');
    let sc = 0, why = '';
    if (t === xs) { sc = 100; why = 'ticker'; }
    else if (t.startsWith(xs)) { sc = 92 - (t.length - xs.length); why = 'ticker'; }
    else if (nm.startsWith(x) || compact.startsWith(xs)) { sc = 88; why = 'name'; }
    else if (words.some(w => w.startsWith(x))) { sc = 82; why = al && norm(al).split(' ').some(w => w.startsWith(x)) && !nm.split(' ').some(w => w.startsWith(x)) ? 'also known as' : 'name'; }
    else if (xs.length >= 3 && (compact.includes(xs) || al.replace(/ /g, '').includes(xs))) { sc = 72; why = 'name'; }
    else if (xs.length >= 3) { const lim = xs.length <= 4 ? 1 : xs.length <= 7 ? 2 : 3; let best = 9;
      for (const w of [t, compact, ...words]) { if (!w) continue; best = Math.min(best, dl(xs, w), w.length > xs.length ? dl(xs, w.slice(0, xs.length)) + 0.5 : 9); }
      if (best <= lim) { sc = 60 - best * 8; why = 'close spelling'; } }
    if (!sc && x.includes(' ')) {                                   // several words: each must start a word or be a close spelling of one
      const qw = x.split(' ').filter(Boolean), ok = qw.every(w => words.some(v => v.startsWith(w) || (w.length >= 4 && dl(w, v.slice(0, w.length + 1)) <= 1) || (w.length >= 3 && dl(w, v) <= 1)));
      if (ok) { sc = 64; why = 'close spelling'; } }
    if (sc) out.push({ sym: s.sym, name: s.name, why, sc });
  }
  out.sort((a, b) => b.sc - a.sc || a.sym.length - b.sym.length); const top = out.length ? out[0].sc : 0;
  return out.filter(o => o.why !== 'close spelling' || o.sc >= top - 4).slice(0, n); };   // drop far-off spellings when a closer one exists
})();

/* ---------- Market journal: Bitcoin Quantum learning about ETH, SOL and stocks ----------
   Every 6 hours the bot records its own read of ETH and SOL (in the background), and of a stock while that stock is open
   on screen: price, Smart Money structure (1h), Chart Trader score (4h), and the Price Paths 24h 90% range. 24 hours later
   it grades that range against where the price really went, so each market builds its own record of how well the tools
   work there. Kept in the database (assets/journal) and written to Obsidian as Performance/Market - … notes by the nightly sync. */
(function () {
const BQ = window.BQ, A = BQ.Asset, U = BQ.U, MIN = 60000, H = 60 * MIN, SLOT = 6 * H, KEEP = 120;
const J = A.journal = { doc: null, loading: false, at: 0, cache: {} };
const mcp = () => BQ.Feed && BQ.Feed.mcp;
async function load() { if (J.doc || J.loading || !BQ.Store || !BQ.Store.ok) return; J.loading = true; try { J.doc = (await BQ.Store.get('assets/journal')) || {}; } catch (e) { J.doc = {}; } J.loading = false; if (!J.doc.m) J.doc.m = {}; }
const closed = (rows, ms) => rows.filter(b => b.t + ms <= U.now());
/* one read of a market from its closed 1h and 4h candles */
function read(h1, h4) {
  const r = { px: h1.length ? h1[h1.length - 1].c : null };
  try { if (BQ.SMC && h1.length >= 60) { const R = BQ.SMC.read(h1.slice(-300), 5), L = R.log.find(e => e.kind === 'BOS' || e.kind === 'CHoCH'); r.st = L ? `${L.kind} ${L.dir > 0 ? 'bullish' : 'bearish'}` : 'no break'; } } catch (e) {}
  try { if (BQ.Trader && h4.length >= 201) { const i = h4.length - 1, w0 = Math.max(0, i - 299), smc = BQ.SMC.read(h4.slice(w0), 5); smc.off = -w0; const p = BQ.Trader.score(h4, i, BQ.Trader.prep(h4), smc); if (p) { r.sc = p.score; r.side = p.side; } } } catch (e) {}
  try { if (BQ.Paths && h1.length >= 101) { const S = BQ.Paths.sim(h1, { N: 500 }); r.lo = S.q[23].p5; r.hi = S.q[23].p95; } } catch (e) {}
  return r;
}
/* record a read for market key (6-hour slots) and grade earlier reads whose 24 hours have passed */
J.record = (key, name, kind, h1, h4) => {
  if (!J.doc || h1.length < 30) return; const m = J.doc.m[key] || (J.doc.m[key] = { name, kind, e: [] }); m.name = name;
  let dirty = false; const last = h1[h1.length - 1], slot = Math.floor(last.t / SLOT) * SLOT;
  for (const e of m.e) if (e.got == null && e.t + 24 * H + H <= last.t + H) { const b = h1.find(x => x.t === e.t + 24 * H) || h1.find(x => x.t > e.t + 24 * H); if (b) { e.got = b.c; dirty = true; } }
  if (!m.e.some(e => e.slot === slot)) { const r = read(h1, h4); if (r.px) { m.e.push({ slot, t: last.t, ...r }); dirty = true; } }
  if (m.e.length > KEEP) m.e = m.e.slice(-KEEP);
  if (dirty) { m.at = Date.now(); BQ.Store.patch('assets/journal', {}, { m: { [key]: m } }); }
};
/* background: ETH and SOL every hour (Crypto.com live candles + Twelve Data history refreshed every 6 hours) */
const parse = (p, stock) => A.parseRows(p, stock);
async function crypto(c) {
  const C = J.cache[c.sym] || (J.cache[c.sym] = { h1: [], h4: [], td: 0 }), now = Date.now();
  const cdc = async tf => { const p = U.payload(await mcp().callTool('Crypto.com', 'get_candlestick', { instrument_name: c.cdc, timeframe: tf }, { cache: false })), d = U.find(p, o => Array.isArray(o.data)); return d ? d.data.map(x => ({ t: Date.parse(x.timestamp), o: +x.open, h: +x.high, l: +x.low, c: +x.close, v: +x.volume || 0 })).filter(b => isFinite(b.t) && b.c > 0) : []; };
  const merge = (a, b) => { const m = new Map(); for (const x of a) m.set(x.t, x); for (const x of b) m.set(x.t, x); return [...m.values()].sort((x, y) => x.t - y.t).slice(-500); };
  if (now - C.td > 6 * H) { C.td = now; try { C.h1 = merge(C.h1, parse(await A.td('get_time_series', { symbol: c.td, interval: '1h', outputsize: 400 }, 0))); C.h4 = merge(C.h4, parse(await A.td('get_time_series', { symbol: c.td, interval: '4h', outputsize: 400 }, 0))); } catch (e) { C.td = now - 5 * H; } }
  try { C.h1 = merge(C.h1, await cdc('1h')); C.h4 = merge(C.h4, await cdc('4h')); } catch (e) { return; }
  J.record(c.sym, c.name, 'crypto', closed(C.h1, H), closed(C.h4, 4 * H));
}
J.tick = async () => { if (!mcp() || !BQ.Store || !BQ.Store.ok) return; await load(); if (!J.doc) return;
  if (Date.now() - J.at >= H) { J.at = Date.now(); for (const c of A.CRYPTO) if (c.sym !== 'BTC') await crypto(c).catch(e => console.warn('[BQ journal]', e)); }
  if (A.isStock()) { const h1 = A.closed('1h'), h4 = A.closed('4h'); if (h1.length >= 30) J.record('stock-' + A.cur.sym, A.cur.name || A.cur.sym, 'stock', h1, h4); }
};
setInterval(() => { J.tick().catch(e => console.warn('[BQ journal]', e)); }, 60000);

/* Obsidian notes (exported with the app's memory notes; the nightly sync writes them into Performance/) */
const f = (x, d = 2) => Number.isFinite(x) ? '$' + x.toLocaleString('en-US', { minimumFractionDigits: x < 10 ? 4 : d, maximumFractionDigits: x < 10 ? 4 : d }) : '—';
const iso = t => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
const safe = s => String(s).replace(/[^A-Za-z0-9 .,'()&_\-]/g, '').trim() || 'Market';
A.journalNotes = () => { const notes = {}, m = (J.doc && J.doc.m) || {}, rows = [];
  for (const [key, x] of Object.entries(m)) {
    const e = x.e || [], g = e.filter(z => z.got != null && Number.isFinite(z.lo)), inside = g.filter(z => z.got >= z.lo && z.got <= z.hi).length;
    const sc = e.filter(z => z.got != null && Number.isFinite(z.sc) && z.sc >= 70), scRight = sc.filter(z => (z.got - z.px) * z.side > 0).length;
    const file = `Performance/Market - ${safe(x.name)} (${key.replace('stock-', '')})`, sym = key.replace('stock-', '');
    rows.push(`| [[${file}\\|${safe(x.name)}]] | ${x.kind} | ${e.length} | ${g.length ? `${inside} of ${g.length}` : '—'} | ${sc.length ? `${scRight} of ${sc.length}` : '—'} |`);
    notes[file + '.md'] = `---\ntags: [market, ${x.kind}]\nsymbol: ${sym}\nreads: ${e.length}\ngraded: ${g.length}\n---\n# ${safe(x.name)} (${sym})\n\nWritten by Bitcoin Quantum's market journal (\`asset.js\`). Every 6 hours the bot records its own read of this market; 24 hours later it checks the Price Paths range and the Chart Trader direction against where the price went. These tools were built on Bitcoin, so this note is how we find out whether they work here.\n\n## Record so far\n- Reads: ${e.length} (since ${e.length ? iso(e[0].t) : '—'})\n- Price Paths 24h 90% range held: ${g.length ? `${inside} of ${g.length} (${Math.round(100 * inside / g.length)}%; a well-sized range holds about 90%)` : 'not graded yet'}\n- Chart Trader calls at 70+ that pointed the right way 24h later: ${sc.length ? `${scRight} of ${sc.length}` : 'none yet'}\n- Too few graded reads to draw conclusions until there are at least 30.\n\n## Latest reads\n| Time | Price | Structure (1h) | Chart Trader (4h) | 24h range (90%) | 24h later |\n|---|---|---|---|---|---|\n${e.slice(-20).reverse().map(z => `| ${iso(z.t)} | ${f(z.px)} | ${z.st || '—'} | ${Number.isFinite(z.sc) ? z.sc + (z.sc >= 70 ? (z.side > 0 ? ' LONG' : ' SHORT') : ' WAIT') : '—'} | ${Number.isFinite(z.lo) ? f(z.lo) + ' – ' + f(z.hi) : '—'} | ${z.got != null ? f(z.got) + (Number.isFinite(z.lo) ? (z.got >= z.lo && z.got <= z.hi ? ' (inside)' : ' (outside)') : '') : 'pending'} |`).join('\n')}\n\nSee [[Multi-Asset]] and [[Research Findings]].\n`;
  }
  const T = A.trending && A.trending();
  if (T) notes['Performance/Market - Trending Stocks.md'] = `---\ntags: [market, stocks, trending]\n---\n# Trending stocks\n\nLast snapshot: ${iso(T.at)}. Movers among the ${A.WATCH.length} watchlist stocks and ETFs (free data plan). See [[Stocks Mode]] and [[Stock Watchlist]].\n\n## Top gainers\n${T.gainers.map(x => `- [[${x.sym}]] ${x.name || ''}: ${x.pct >= 0 ? '+' : ''}${x.pct.toFixed(2)}% at ${f(x.price)}`).join('\n')}\n\n## Top losers\n${T.losers.map(x => `- [[${x.sym}]] ${x.name || ''}: ${x.pct.toFixed(2)}% at ${f(x.price)}`).join('\n')}\n\n## Most active (volume vs average)\n${T.active.map(x => `- [[${x.sym}]] ${x.name || ''}: ${x.rv ? x.rv.toFixed(1) + '×' : '—'} normal volume`).join('\n')}\n`;
  notes['Performance/Markets.md'] = `---\ntags: [index, market]\n---\n# Markets journal\n\nBitcoin Quantum's record of how its tools do outside Bitcoin. Bitcoin itself is in [[Bitcoin Quantum]] (agents, findings, days).\n\n| Market | Kind | Reads | 24h range held | Chart Trader right |\n|---|---|---|---|---|\n${rows.join('\n') || '| _none yet_ | | | | |'}\n\n${T ? '[[Performance/Market - Trending Stocks|Trending stocks]] · ' : ''}[[Multi-Asset]] · [[Stocks Mode]] · [[Research Findings]]\n`;
  return notes;
};
})();
