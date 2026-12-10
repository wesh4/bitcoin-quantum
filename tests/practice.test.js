// Trading Simulator engine: NODE_PATH=$(npm root -g) node tests/practice.test.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
let now = Date.UTC(2026, 11, 9, 15, 0), quote = { last: 100, bid: 99.9, ask: 100.1 }, candles = [], tdRows = [], open = true;
const store = {};
const ctx = { console, Math, JSON, Date: class extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } }, setTimeout: () => 0, setInterval: () => 0, isFinite, Number, String, Map, Set, Promise, Object, Array, Infinity, NaN, parseFloat,
  localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } } };
ctx.window = ctx;
ctx.BQ = { U: { find: (o, f) => (function find(o, d = 0) { if (!o || typeof o !== 'object' || d > 5) return null; if (f(o)) return o; for (const k in o) { const r = find(o[k], d + 1); if (r) return r; } return null; })(o), payload: r => r, sleep: () => Promise.resolve() },
  Store: { state: 'off', ok: false, patch() {}, get: async () => null },
  Feed: { mcp: { callTool: async (srv, tool, i) => {
    if (tool === 'get_ticker') { if (/^(NOPE)/.test(i.instrument_name)) return {}; return { data: [{ instrument_name: i.instrument_name, last: quote.last, best_bid: quote.bid, best_ask: quote.ask, high: 0, low: 0, change: 0, timestamp: new Date(now).toISOString() }] }; }
    if (tool === 'get_candlestick') return { data: candles.map(c => ({ timestamp: new Date(c.t).toISOString(), open: c.o, high: c.h, low: c.l, close: c.c })) };
    return {}; } } },
  Asset: { marketOpen: () => open, nyToUtc: s => { const [d, t] = s.split(' '); return Date.parse(d + 'T' + t + 'Z') + 5 * 3600e3; }, parseRows: r => r, td: async () => tdRows } };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'practice.js'), 'utf8'), ctx);
const P = ctx.BQ.Practice, S = P.S, near = (a, b, e = 1e-6) => assert(Math.abs(a - b) < e, `${a} ≠ ${b}`);
(async () => {
  await P._load(); P.pageOn = true;   // the simulator page is open
  near(S.set.feeC, 0.05);   // default: futures taker fee
  S.set.feeC = 0.10;        // the numbers below use 0.10% per side
  // 1) no session → no orders; start gives $500
  await P.select('crypto', 'ETH'); P.order(1, { usd: 100, lev: 1 }); assert(/Start a session/.test(P.note.txt));
  P.start(); near(S.ses.cash, 500);
  // 2) long at the ask, fee 0.10% per side
  let p = P.order(1, { usd: 100, lev: 1, sl: 98, tp: 105 }); near(p.entry, 100.1); near(p.qty, 100 / 100.1); near(p.fee, 0.1); near(S.ses.cash, 399.9);
  // wrong-side stop is refused
  P.order(1, { usd: 10, lev: 1, sl: 101 }); assert(/below the entry/.test(P.note.txt));
  // 3) price falls through the stop: fills at the bid seen (slippage), money returns
  now += 3000; quote = { last: 97.5, bid: 97.4, ask: 97.6 }; await P._tick(); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r));
  assert.strictEqual(S.pos.length, 0, 'stop should close'); let t = S.trades[S.trades.length - 1]; assert.strictEqual(t.why, 'Stop loss'); near(t.exit, 97.4);
  const gross = (97.4 - 100.1) * (100 / 100.1), exitFee = 97.4 * (100 / 100.1) * 0.001; near(t.pnl, gross - 0.1 - exitFee); near(S.ses.cash, 500 + t.pnl);
  // 4) short with take profit fills at the ask once ask ≤ target
  now += 3000; quote = { last: 100, bid: 99.9, ask: 100.1 }; await P._tick(); await new Promise(r => setImmediate(r));
  p = P.order(-1, { usd: 50, lev: 2, tp: 99 }); if (!p) console.log('NOTE', P.note); near(p.entry, 99.9); near(p.qty, 100 / 99.9); near(p.liq, 99.9 * 1.45);
  now += 3000; quote = { last: 98.9, bid: 98.8, ask: 98.95 }; await P._tick(); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r));
  t = S.trades[S.trades.length - 1]; assert.strictEqual(t.why, 'Take profit'); near(t.exit, 98.95); assert(t.pnl > 0);
  // 5) leverage: liquidation loses the margin, no more
  now += 3000; quote = { last: 100, bid: 99.9, ask: 100.1 }; await P._tick(); await new Promise(r => setImmediate(r));
  const cash0 = S.ses.cash; p = P.order(1, { usd: 40, lev: 10 }); near(p.liq, 100.1 * 0.91);
  now += 3000; quote = { last: 80, bid: 79.9, ask: 80.1 }; await P._tick(); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r));
  t = S.trades[S.trades.length - 1]; assert.strictEqual(t.why, 'Liquidated'); near(t.pnl, -40 - 0.4); near(S.ses.cash, cash0 - 40.4);
  // 6) page closed: candles decide; a candle that touches both stop and target counts as the stop
  now += 3000; quote = { last: 100, bid: 99.9, ask: 100.1 }; await P._tick(); await new Promise(r => setImmediate(r));
  p = P.order(1, { usd: 50, lev: 1, sl: 99, tp: 101 }); const t0 = now;
  candles = [{ t: Math.ceil(t0 / 60000) * 60000, o: 100, h: 100.5, l: 99.5, c: 100 }, { t: Math.ceil(t0 / 60000) * 60000 + 60000, o: 100, h: 101.5, l: 98.5, c: 100 }];
  now = t0 + 10 * 60000; await P._tick(); for (let i = 0; i < 4; i++) await new Promise(r => setImmediate(r));
  t = S.trades[S.trades.length - 1]; assert.strictEqual(t.why, 'Stop loss'); near(t.exit, 99); assert.strictEqual(t.t1, candles[1].t + 60000);
  // gap through the stop fills at the candle's open
  now += 3000; quote = { last: 100, bid: 99.9, ask: 100.1 }; await P._tick(); await new Promise(r => setImmediate(r));
  p = P.order(1, { usd: 50, lev: 1, sl: 99 }); const t1 = now; candles = [{ t: Math.ceil(t1 / 60000) * 60000, o: 97, h: 97.2, l: 96.5, c: 97 }];
  now = t1 + 5 * 60000; await P._tick(); for (let i = 0; i < 4; i++) await new Promise(r => setImmediate(r));
  t = S.trades[S.trades.length - 1]; near(t.exit, 97);
  // 7) stocks: modeled spread, blocked when closed, closed at 4 PM New York
  open = false; await P.select('stock', 'NVDA'); P.order(1, { usd: 50 }); assert(/market is closed/.test(P.note.txt));
  open = true; const day0 = Date.UTC(2026, 11, 9, 20, 50); now = day0; tdRows = [{ t: day0 - 60000, o: 180, h: 180, l: 180, c: 180 }];
  await P.select('stock', 'NVDA'); p = P.order(1, { usd: 90, lev: 1 }); near(p.entry, 180 + Math.max(0.005, 180 * 1e-4)); near(p.fee, 0);
  open = false; now = Date.UTC(2026, 11, 9, 21, 5); tdRows = [{ t: Date.UTC(2026, 11, 9, 20, 59), o: 181, h: 181, l: 181, c: 181 }, { t: Date.UTC(2026, 11, 9, 21, 0), o: 182, h: 182, l: 182, c: 182 }];
  P.S.pos[0].seen = now - 1000; await P._tick(); for (let i = 0; i < 6; i++) await new Promise(r => setImmediate(r));
  t = S.trades[S.trades.length - 1]; assert.strictEqual(t.why, 'Market close (day trade)'); near(t.exit, 181 - Math.max(0.005, 181 * 1e-4)); assert.strictEqual(S.pos.length, 0);
  // break-even: closing exactly there nets zero
  open = true; await P.select('crypto', 'ETH');
  now += 3000; quote = { last: 100, bid: 99.9, ask: 100.1 }; await P._tick(); await new Promise(r => setImmediate(r));
  for (const sd of [1, -1]) { const q0 = P.order(sd, { usd: 100, lev: 3 }), be = P.be(q0); quote = { last: be, bid: be, ask: be }; P.Q['crypto:ETH'].bid = be; P.Q['crypto:ETH'].ask = be; P.Q['crypto:ETH'].got = now;
    near(P.upnl(q0) - q0.fee, 0, 1e-9); const tr = await P.close(q0.id); near(tr.pnl, 0, 1e-9); quote = { last: 100, bid: 99.9, ask: 100.1 }; Object.assign(P.Q['crypto:ETH'], quote); }
  // 8) end session: recorded; calendar and stats add up
  const n = S.trades.length, sum = S.trades.reduce((s, x) => s + x.pnl, 0); await P.end(); assert.strictEqual(S.ses, null);
  const ses = S.sessions[S.sessions.length - 1]; near(ses.pnl, sum); near(ses.bal1, 500 + sum, 1e-6); assert.strictEqual(ses.n, n);
  const D = P.days(), tot = Object.values(D).reduce((s, x) => s + x.pnl, 0); near(tot, sum);
  const st = P.stats(S.trades); assert.strictEqual(st.n, n); near(st.pnl, sum);
  // 9) unknown coin
  await P.select('crypto', 'NOPE'); assert(/no NOPE/.test(P.quote({ kind: 'crypto', sym: 'NOPE' }).err));
  // 10) saved to this device
  assert(JSON.parse(store['bq.practice']).trades.length === n);
  console.log('practice tests passed');
})().catch(e => { console.error(e); process.exit(1); });

// old-fee repair: trades opened before the fix at 0.10% are re-priced at 0.05% once, and the money comes back
(async () => {
  const st = { 'bq.practice': JSON.stringify({ upd: 1, ses: { id: 's1', start: 0, bal0: 500, cash: 498 }, pos: [], set: { start: 500, feeC: 0.10, feeS: 0, autoClose: true }, sessions: [{ id: 's1', start: 0, bal0: 500 }],
    trades: [{ id: 't1', sid: 's1', kind: 'crypto', sym: 'BTC', side: 1, qty: 0.01, lev: 3, entry: 50000, exit: 50100, t0: Date.UTC(2026, 11, 10, 0, 10), t1: Date.UTC(2026, 11, 10, 0, 20), fee: 0.01 * (50000 + 50100) * 0.001, margin: 166.67, pnl: 1 - 0.01 * 100100 * 0.001, why: 'Closed by you' }] }) };
  const c2 = Object.assign({}, ctx, { localStorage: { getItem: k => st[k] || null, setItem: (k, v) => { st[k] = v; } } }); c2.window = c2; c2.BQ = Object.assign({}, ctx.BQ); delete c2.BQ.Practice;
  vm.createContext(c2); vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'practice.js'), 'utf8'), c2); const Q = c2.BQ.Practice; await Q._load();
  const tr = Q.S.trades[0]; near(tr.fee, 0.01 * 100100 * 0.0005); near(tr.pnl, 1 - 0.01 * 100100 * 0.0005); near(Q.S.ses.cash, 498 + 0.01 * 100100 * 0.0005); near(Q.S.set.feeC, 0.05);
  const again = Q.S.ses.cash; await Q._load(); near(Q.S.ses.cash, again);   // only once
  console.log('fee repair tests passed');
})().catch(e => { console.error(e); process.exit(1); });
