/* Lodestar · Trading Simulator (owner request, Dec 9). Practice day trading with live prices and paper money only.
   Every session starts with $500. Long or short any crypto (Crypto.com) or US stock (Twelve Data); stop loss and take profit;
   optional leverage; a calendar of each day's wins and losses.
   Fills: crypto at the real best bid / best ask from Crypto.com; stocks at the last 1-minute price plus a modeled spread
   (at least 1 cent). Fees per side are settings. A stop fills at the first price seen past it (slippage included); a target
   fills at its level or better. Stock orders only while the US market is open. If the page was closed with positions open,
   the candles for the gap decide what was hit first (stop first when one candle touches both). Nothing here places real orders. */
(() => {
const BQ = window.BQ, U = BQ.U;
const P = BQ.Practice = {};
const LSK = 'bq.practice', MIN = 60000;
const mcp = () => BQ.Feed && BQ.Feed.mcp;
const A = () => BQ.Asset;
const fin = x => typeof x === 'number' && isFinite(x);
const pad = n => String(n).padStart(2, '0');
const dayOf = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };   // the viewer's own calendar day
const monOf = t => dayOf(t).slice(0, 7).replace('-', '');
const key = a => a.kind + ':' + a.sym;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const S = P.S = { upd: 0, ses: null, pos: [], trades: [], sessions: [], set: { start: 500, feeC: 0.05, feeS: 0, autoClose: true, feeV: 2 }, loaded: false };
const Q = P.Q = {};                    // live quotes and 1-minute bars per symbol
P.sel = null; P.pageOn = false; P.note = null;
P.CRYPTO = ['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'ADA', 'AVAX', 'LINK', 'LTC', 'SUI'];
P.STOCKS = ['NVDA', 'TSLA', 'AAPL', 'AMD', 'PLTR', 'META', 'SPY', 'QQQ', 'COIN', 'MSTR'];
const say = (txt, cls = '') => { P.note = { txt, cls, t: Date.now() }; };

/* ---------- saving: this device (instant) + the artifact's storage (kept across devices) ---------- */
function save(tr, ses) {
  S.upd = Date.now();
  try { localStorage.setItem(LSK, JSON.stringify({ upd: S.upd, ses: S.ses, pos: S.pos, set: S.set, trades: S.trades.slice(-3000), sessions: S.sessions.slice(-600) })); } catch (e) {}
  const St = BQ.Store; if (!St) return;
  St.patch('practice/state', {}, { ses: S.ses, pos: S.pos, set: S.set, upd: S.upd });
  if (tr) St.patch('practice/m-' + monOf(tr.t1), {}, { t: { [tr.id]: tr } });
  if (ses) St.patch('practice/m-' + monOf(ses.start), {}, { s: { [ses.id]: ses } });
}
// Dec 9 (owner request): crypto trades opened before the fee fix were charged the old 0.10% default instead of a real
// futures fee. Re-price them at 0.05% per side and give the difference back, once.
const FEE_FIX_T = Date.UTC(2026, 11, 10, 0, 45);
function fixOldFees() {
  const fr = 0.0005, back = {}; let n = 0;
  for (const t of S.trades) { if (t.kind !== 'crypto' || t.t0 >= FEE_FIX_T || t.why === 'Liquidated') continue;
    const f = t.qty * (t.entry + t.exit) * fr, d = t.fee - f; if (!(d > 1e-6)) continue;
    t.fee = f; t.pnl += d; t.feeFixed = d; back[t.sid] = (back[t.sid] || 0) + d; n++; save(t); }
  for (const p of S.pos) { if (p.kind !== 'crypto' || p.t >= FEE_FIX_T) continue; const f = p.qty * p.entry * fr, d = p.fee - f; if (d > 1e-6) { p.fee = f; back[p.sid] = (back[p.sid] || 0) + d; n++; } }
  for (const sid in back) { if (S.ses && S.ses.id === sid) S.ses.cash += back[sid];
    const r = S.sessions.find(x => x.id === sid); if (r && r.end) { r.pnl = (r.pnl || 0) + back[sid]; r.bal1 = (r.bal1 || 0) + back[sid]; save(null, r); } }
  S.set.feeFix = 1; save();
  if (n) { const tot = Object.values(back).reduce((a, b) => a + b, 0); say(`Fixed ${n} earlier trade${n === 1 ? '' : 's'} that were charged the old 0.10% fee: $${tot.toFixed(2)} added back.`, 'u'); }
}
async function load() {
  try { const L = JSON.parse(localStorage.getItem(LSK)); if (L) { Object.assign(S, L); S.set = Object.assign({ start: 500, feeC: 0.05, feeS: 0, autoClose: true }, L.set); } } catch (e) {}
  const St = BQ.Store;
  for (let i = 0; i < 30 && St && St.state === 'init'; i++) await U.sleep(500);
  if (St && St.ok) {
    const st = await St.get('practice/state');
    if (st && (st.upd || 0) > (S.upd || 0)) { S.ses = st.ses || null; S.pos = st.pos || []; S.set = Object.assign(S.set, st.set || {}); S.upd = st.upd; }
    const T = new Map(S.trades.map(t => [t.id, t])), SS = new Map(S.sessions.map(s => [s.id, s]));
    const now = new Date();
    for (let i = 0; i < 13; i++) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1), m = d.getFullYear() + pad(d.getMonth() + 1);
      const doc = await St.get('practice/m-' + m); if (!doc) continue;
      for (const id in doc.t || {}) if (doc.t[id]) T.set(id, doc.t[id]);
      for (const id in doc.s || {}) if (doc.s[id]) SS.set(id, Object.assign({}, SS.get(id) || {}, doc.s[id])); }
    S.trades = [...T.values()].sort((a, b) => a.t1 - b.t1); S.sessions = [...SS.values()].sort((a, b) => a.start - b.start);
  }
  if (!S.set.feeV) { if (S.set.feeC === 0.10) S.set.feeC = 0.05; S.set.feeV = 2; }   // Dec 9: the old 0.10% default becomes the futures taker fee
  if (!S.set.feeFix) fixOldFees();
  S.loaded = true;
}

/* ---------- prices ---------- */
P.quote = a => a && Q[key(a)] || null;
P.stale = a => { const q = P.quote(a); if (!q || !fin(q.last)) return true; return Date.now() - (q.got || 0) > (a.kind === 'crypto' ? 20000 : 3 * MIN); };
const halfSpread = px => Math.max(0.005, px * 0.0001);          // stocks: modeled spread, at least 1 cent wide
P.fill = (a, side) => { const q = P.quote(a); if (!q || !fin(q.last)) return null;   // side +1 buy, -1 sell
  if (a.kind === 'crypto') return side > 0 ? (q.ask || q.last) : (q.bid || q.last);
  return q.last + side * halfSpread(q.last); };
async function cryptoQuote(a) {
  const q = Q[key(a)] || (Q[key(a)] = { bars: [] });
  for (const inst of q.inst ? [q.inst] : [a.sym + '_USD', a.sym + '_USDT']) {
    try { const d = U.find(U.payload(await mcp().callTool('Crypto.com', 'get_ticker', { instrument_name: inst }, { cache: false })), o => o.last !== undefined);
      if (d && +d.last > 0) { Object.assign(q, { inst, last: +d.last, bid: +d.best_bid || +d.last, ask: +d.best_ask || +d.last, high: +d.high, low: +d.low, chg: +d.change, got: Date.now(), err: '' });
        const b = q.bars[q.bars.length - 1], t = Math.floor(Date.now() / MIN) * MIN;
        if (b && b.t === t) { b.c = q.last; b.h = Math.max(b.h, q.last); b.l = Math.min(b.l, q.last); }
        else if (b && t > b.t) q.bars.push({ t, o: q.last, h: q.last, l: q.last, c: q.last });
        return q; } } catch (e) { q.err = (e && e.message) || 'Crypto.com error'; }
  }
  if (!q.inst) q.err = 'Crypto.com has no ' + a.sym + '/USD market'; return q;
}
async function cryptoBars(a, tf = '1m') {
  const q = Q[key(a)] || (Q[key(a)] = { bars: [] }); if (!q.inst) await cryptoQuote(a); if (!q.inst) return [];
  const p = U.payload(await mcp().callTool('Crypto.com', 'get_candlestick', { instrument_name: q.inst, timeframe: tf }, { cache: false })), d = U.find(p, o => Array.isArray(o.data));
  const rows = d ? d.data.map(x => ({ t: Date.parse(x.timestamp) || +x.t, o: +x.open || +x.o, h: +x.high || +x.h, l: +x.low || +x.l, c: +x.close || +x.c })).filter(b => fin(b.t) && b.c > 0).sort((x, y) => x.t - y.t) : [];
  if (tf === '1m' && rows.length) { q.bars = rows; q.barsAt = Date.now(); }
  return rows;
}
async function stockBars(a, n) {
  const q = Q[key(a)] || (Q[key(a)] = { bars: [] });
  const rows = A().parseRows(await A().td('get_time_series', { symbol: a.sym, interval: '1min', outputsize: Math.max(3, Math.min(5000, n)) }, 3), true);
  if (!rows.length) { q.err = 'No prices for ' + a.sym + ' (check the ticker)'; return rows; }
  const m = new Map(q.bars.map(b => [b.t, b])); for (const b of rows) m.set(b.t, b);
  q.bars = [...m.values()].sort((x, y) => x.t - y.t).slice(-400);
  const L = q.bars[q.bars.length - 1]; Object.assign(q, { last: L.c, lastT: L.t, got: Date.now(), err: '', barsAt: Date.now() });
  q.bid = L.c - halfSpread(L.c); q.ask = L.c + halfSpread(L.c);
  return rows;
}
const refresh = a => a.kind === 'crypto' ? cryptoQuote(a) : stockBars(a, (Q[key(a)] && Q[key(a)].bars.length) ? 4 : 120);

/* ---------- selecting a symbol ---------- */
P.select = async (kind, sym, name) => {
  sym = String(sym || '').trim().toUpperCase().replace(/[^A-Z0-9.\-]/g, ''); if (!sym) return;
  const a = P.sel = { kind, sym, name: name || sym }; const q = Q[key(a)] || (Q[key(a)] = { bars: [] }); q.err = ''; q.loading = true;
  try { if (kind === 'crypto') { await cryptoQuote(a); if (q.inst) await cryptoBars(a); } else await stockBars(a, 120); }
  catch (e) { q.err = (e && e.message) || 'could not load prices'; }
  q.loading = false;
};

/* ---------- money ---------- */
const feeRate = kind => (kind === 'crypto' ? S.set.feeC : S.set.feeS) / 100;
P.liqPx = (side, entry, lev) => lev > 1 ? entry * (1 - side * 0.9 / lev) : null;   // close to where an exchange would force-close (90% of the margin gone)
P.mark = p => { const a = p, px = P.fill(a, -p.side); return fin(px) ? px : p.entry; };
P.upnl = p => { const px = P.mark(p); return p.side * (px - p.entry) * p.qty - px * p.qty * feeRate(p.kind); };   // after the exit fee
P.feeRate = feeRate;
P.gross = p => p.side * (P.mark(p) - p.entry) * p.qty;                       // price move only, before fees
P.be = p => { const fr = feeRate(p.kind); return (p.entry * p.qty + p.side * p.fee) / (p.qty * (1 - p.side * fr)); };   // exit price where net P&L is zero
P.equity = () => !S.ses ? 0 : S.ses.cash + S.pos.reduce((s, p) => s + p.margin + P.upnl(p), 0);
P.sesTrades = () => S.ses ? S.trades.filter(t => t.sid === S.ses.id) : [];

P.start = () => {
  if (S.ses) return say('A session is already running. End it first.', 'd');
  const t = Date.now(); S.ses = { id: 's' + uid(), start: t, bal0: +S.set.start || 500, cash: +S.set.start || 500 };
  S.sessions.push({ id: S.ses.id, start: t, bal0: S.ses.bal0 }); save(null, { id: S.ses.id, start: t, bal0: S.ses.bal0 });
  say(`Session started with $${S.ses.bal0.toFixed(2)}. Good luck.`, 'u');
};
P.end = async (why = 'Session ended') => {
  if (!S.ses) return;
  for (const p of S.pos.slice()) await P.close(p.id, why, true);
  const s = S.ses, tr = P.sesTrades(), pnl = tr.reduce((x, t) => x + t.pnl, 0);
  const rec = { id: s.id, start: s.start, end: Date.now(), bal0: s.bal0, bal1: s.cash, pnl, n: tr.length, w: tr.filter(t => t.pnl > 0).length, l: tr.filter(t => t.pnl <= 0).length };
  const i = S.sessions.findIndex(x => x.id === s.id); if (i >= 0) S.sessions[i] = rec; else S.sessions.push(rec);
  S.ses = null; save(null, rec);
  say(`Session closed: ${pnl >= 0 ? '+' : '−'}$${Math.abs(pnl).toFixed(2)} over ${tr.length} trade${tr.length === 1 ? '' : 's'}. Start a new one any time for another $${(+S.set.start || 500).toFixed(0)}.`, pnl >= 0 ? 'u' : 'd');
};

// side +1 long / -1 short. o: { usd (your money), lev, sl, tp (prices, or null) }
P.order = (side, o) => {
  const a = P.sel; if (!S.ses) return say('Start a session first: it gives you $' + (+S.set.start || 500) + ' to trade.', 'd');
  if (!a) return say('Pick a symbol first.', 'd');
  if (a.kind === 'stock' && !A().marketOpen()) return say('The US stock market is closed (open 9:30 AM–4:00 PM New York time, weekdays). Crypto trades 24/7.', 'd');
  if (P.stale(a)) return say('Waiting for a fresh price for ' + a.sym + '…', 'd');
  const lev = Math.max(1, Math.min(a.kind === 'crypto' ? 10 : 4, +o.lev || 1)), usd = +o.usd;
  if (!(usd >= 1)) return say('Enter an amount of at least $1.', 'd');
  const px = P.fill(a, side), notional = usd * lev, fee = notional * feeRate(a.kind);
  if (usd + fee > S.ses.cash + 1e-9) return say(`Not enough cash: you have $${S.ses.cash.toFixed(2)} free (amount + $${fee.toFixed(2)} fee needed).`, 'd');
  const dp = px < 1 ? 6 : px < 10 ? 4 : 2, rd = v => Math.round(v * 10 ** dp) / 10 ** dp;   // stop and target to the price's own precision
  const sl = fin(o.sl) && o.sl > 0 ? rd(o.sl) : null, tp = fin(o.tp) && o.tp > 0 ? rd(o.tp) : null;
  if (sl && side * (sl - px) >= 0) return say(`Stop loss must be ${side > 0 ? 'below' : 'above'} the entry price (${px.toFixed(px < 10 ? 4 : 2)}) for a ${side > 0 ? 'long' : 'short'}.`, 'd');
  if (tp && side * (tp - px) <= 0) return say(`Take profit must be ${side > 0 ? 'above' : 'below'} the entry price (${px.toFixed(px < 10 ? 4 : 2)}) for a ${side > 0 ? 'long' : 'short'}.`, 'd');
  const liq = P.liqPx(side, px, lev);
  if (sl && liq && side * (sl - liq) <= 0) return say(`With ${lev}× leverage you would be liquidated near ${liq.toFixed(px < 10 ? 4 : 2)} before your stop. Move the stop closer or lower the leverage.`, 'd');
  const p = { id: 'p' + uid(), sid: S.ses.id, kind: a.kind, sym: a.sym, name: a.name, inst: (Q[key(a)] || {}).inst || null, side, qty: notional / px, entry: px, lev, margin: usd, fee, sl, tp, liq, t: Date.now(), seen: Date.now() };
  S.ses.cash -= usd + fee; S.pos.push(p); save();
  say(`${side > 0 ? 'Bought (long)' : 'Sold short'} ${a.sym} at ${px.toFixed(px < 10 ? 4 : 2)} · size $${notional.toFixed(2)}${lev > 1 ? ' (' + lev + '×)' : ''} · fee $${fee.toFixed(2)}`, 'u');
  return p;
};
P.close = async (id, why = 'Closed by you', quiet, atPx, atT) => {
  const i = S.pos.findIndex(p => p.id === id); if (i < 0) return; const p = S.pos[i];
  let px = fin(atPx) ? atPx : P.fill(p, -p.side);
  if (!fin(px)) { try { await refresh(p); } catch (e) {} px = P.fill(p, -p.side); }
  if (!fin(px)) return say('No price for ' + p.sym + ' right now, so it stays open.', 'd');
  const gross = p.side * (px - p.entry) * p.qty, fee = px * p.qty * feeRate(p.kind);
  let back = p.margin + gross - fee;
  if (why === 'Liquidated' || back < 0) back = 0;                 // you can lose the margin, not more
  const pnl = back - p.margin - p.fee;
  const tr = { id: p.id, sid: p.sid, kind: p.kind, sym: p.sym, side: p.side, qty: p.qty, lev: p.lev, entry: p.entry, exit: px, sl: p.sl, tp: p.tp, t0: p.t, t1: atT || Date.now(), fee: p.fee + fee, margin: p.margin, pnl, why };
  S.pos.splice(i, 1); if (S.ses && S.ses.id === p.sid) S.ses.cash += back;
  S.trades.push(tr); save(tr);
  if (!quiet) say(`${why}: ${p.sym} ${p.side > 0 ? 'long' : 'short'} closed at ${px.toFixed(px < 10 ? 4 : 2)} · ${pnl >= 0 ? '+' : '−'}$${Math.abs(pnl).toFixed(2)}`, pnl >= 0 ? 'u' : 'd');
  if (S.ses && !S.pos.length && S.ses.cash < 1) await P.end('Out of money');
  return tr;
};
P.edit = (id, sl, tp) => {
  const p = S.pos.find(x => x.id === id); if (!p) return;
  const px = P.mark(p);
  if (sl != null && sl !== '' && !(p.side * (+sl - px) < 0)) return say(`Stop must be ${p.side > 0 ? 'below' : 'above'} the current price (${px.toFixed(px < 10 ? 4 : 2)}).`, 'd');
  if (tp != null && tp !== '' && !(p.side * (+tp - px) > 0)) return say(`Target must be ${p.side > 0 ? 'above' : 'below'} the current price (${px.toFixed(px < 10 ? 4 : 2)}).`, 'd');
  p.sl = sl === '' || sl == null ? null : +sl; p.tp = tp === '' || tp == null ? null : +tp; save();
  say(`${p.sym}: stop ${p.sl ? p.sl : 'none'}, target ${p.tp ? p.tp : 'none'}.`, 'u');
};

/* ---------- stops, targets, liquidation ---------- */
function stopOf(p) { const s = [p.sl, p.liq].filter(fin); if (!s.length) return null; return p.side > 0 ? Math.max(...s) : Math.min(...s); }
const whyStop = (p, lvl) => p.liq && lvl === p.liq && !(p.sl && (p.side > 0 ? p.sl >= p.liq : p.sl <= p.liq)) ? 'Liquidated' : 'Stop loss';
// one candle: the stop is checked first (when a candle touches both, assume the worse outcome)
function barHit(p, b, hs) {
  const st = stopOf(p);
  if (p.side > 0) {
    if (st != null && b.l <= st) return { px: Math.min(st, b.o) - hs, why: whyStop(p, st) };
    if (p.tp && b.h >= p.tp) return { px: Math.max(p.tp, b.o) - hs, why: 'Take profit' };
  } else {
    if (st != null && b.h >= st) return { px: Math.max(st, b.o) + hs, why: whyStop(p, st) };
    if (p.tp && b.l <= p.tp) return { px: Math.min(p.tp, b.o) + hs, why: 'Take profit' };
  }
  return null;
}
const closeT = t => { const n = A().nyToUtc(new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }) + ' 16:00:00'); return n; };
async function walkBars(p, bars, dt) {   // returns true when the position closed
  const hs = p.kind === 'stock' ? halfSpread(p.entry) : 0;
  for (const b of bars) {
    if (b.t + dt <= p.seen || b.t < p.t) continue;            // only candles that started after the trade opened
    if (p.kind === 'stock' && S.set.autoClose && b.t >= closeT(p.t)) { const c = bars.filter(x => x.t < closeT(p.t)).slice(-1)[0]?.c ?? b.o; await P.close(p.id, 'Market close (day trade)', false, c - p.side * hs, closeT(p.t)); return true; }
    const h = barHit(p, b, hs); if (h) { await P.close(p.id, h.why, false, h.px, b.t + dt); return true; }
  }
  return false;
}
// the page was closed (or the tab slept): look at the candles of the gap
async function catchUp(p) {
  const gap = Date.now() - p.seen; if (gap < 20000) return;
  try {
    if (p.kind === 'crypto') {
      const tf = gap <= 48 * MIN ? ['1m', MIN] : gap <= 4 * 60 * MIN ? ['5m', 5 * MIN] : gap <= 12 * 60 * MIN ? ['15m', 15 * MIN] : gap <= 48 * 60 * MIN ? ['1h', 60 * MIN] : ['4h', 240 * MIN];
      const bars = await cryptoBars(p, tf[0]); if (bars.length && await walkBars(p, bars, tf[1])) return;
    } else {
      const bars = await stockBars(p, Math.ceil(gap / MIN) + 3); if (await walkBars(p, bars, MIN)) return;
    }
    p.seen = Date.now() - 5000; save();
  } catch (e) { /* try again on the next pass */ }
}
async function check(p) {
  if (!S.pos.includes(p)) return;
  if (Date.now() - p.seen > 20000) { await catchUp(p); if (!S.pos.includes(p)) return; }
  const q = P.quote(p); if (!q || !fin(q.last)) return;
  if (p.kind === 'stock') {
    if (await walkBars(p, q.bars, MIN)) return;
    if (S.set.autoClose && !A().marketOpen() && Date.now() >= closeT(p.t)) { const L = q.bars.filter(b => b.t < closeT(p.t)).slice(-1)[0]; const c = L ? L.c : q.last; await P.close(p.id, 'Market close (day trade)', false, c - p.side * halfSpread(c), closeT(p.t)); return; }
    p.seen = q.lastT ? q.lastT + MIN : Date.now(); return;
  }
  const px = p.side > 0 ? q.bid : q.ask, st = stopOf(p);
  if (st != null && p.side * (px - st) <= 0) { await P.close(p.id, whyStop(p, st), false, px); return; }
  if (p.tp && p.side * (px - p.tp) >= 0) { await P.close(p.id, 'Take profit', false, px); return; }
  p.seen = Date.now();
}

/* ---------- loop: crypto every 2.5 s, stocks every minute (the free Twelve Data plan allows 8 calls a minute, 800 a day) ---------- */
let saveAt = 0;
async function tick() {
  if (!S.loaded || !mcp()) return;
  const now = Date.now(), want = new Map();
  if (P.sel && P.pageOn) want.set(key(P.sel), P.sel);
  for (const p of S.pos) want.set(key(p), p);
  for (const [k, a] of want) {
    const q = Q[k] || (Q[k] = { bars: [] }); if (q.busy) continue;
    const open = S.pos.some(p => key(p) === k), every = a.kind === 'crypto' ? (open || P.pageOn ? 2500 : 15000) : (A().marketOpen() || (open && S.set.autoClose) ? MIN : 10 * MIN);
    if (now - (q.at || 0) < every) continue; q.at = now; q.busy = true;
    (async () => {
      try { await refresh(a); if (a.kind === 'crypto' && P.pageOn && P.sel && key(P.sel) === k && now - (q.barsAt || 0) > 30000) await cryptoBars(a); }
      catch (e) { q.err = (e && e.message) || 'price error'; }
      for (const p of S.pos.filter(x => key(x) === k)) await check(p);
      q.busy = false;
    })();
  }
  if (S.pos.length && now - saveAt > 30000) { saveAt = now; save(); }   // keeps "last checked" current
}
P.saveSettings = () => save();
P._tick = () => tick(); P._load = () => load();   // for tests
P.boot = async () => { await load(); setInterval(() => { tick().catch(() => {}); }, 1000); };

/* ---------- calendar and stats ---------- */
P.days = () => { const m = {}; for (const t of S.trades) { const d = dayOf(t.t1), x = m[d] || (m[d] = { pnl: 0, n: 0, w: 0, l: 0, fees: 0, ses: new Set() }); x.pnl += t.pnl; x.n++; x.fees += t.fee; if (t.pnl > 0) x.w++; else x.l++; x.ses.add(t.sid); } return m; };
P.dayOf = dayOf;
P.on = d => S.trades.filter(t => dayOf(t.t1) === d).sort((a, b) => a.t1 - b.t1);
P.stats = list => { const n = list.length, W = list.filter(t => t.pnl > 0), L = list.filter(t => t.pnl <= 0), sw = W.reduce((s, t) => s + t.pnl, 0), sl = -L.reduce((s, t) => s + t.pnl, 0);
  return { n, w: W.length, l: L.length, pnl: sw - sl, wr: n ? W.length / n : null, avgW: W.length ? sw / W.length : null, avgL: L.length ? sl / L.length : null, pf: sl > 0 ? sw / sl : W.length ? Infinity : null, fees: list.reduce((s, t) => s + t.fee, 0) }; };
// US pattern-day-trader rule: 4+ same-day stock round trips in 5 business days needs $25,000 in a real margin account
P.pdt = () => { const since = Date.now() - 7 * 864e5; return S.trades.filter(t => t.kind === 'stock' && t.t1 > since && dayOf(t.t0) === dayOf(t.t1)).length; };

setTimeout(() => P.boot(), 1500);
})();
