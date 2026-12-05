// Stand-in for window.claude: simulated BTC market (Crypto.com shapes) + in-memory artifact database.
(() => {
  const T0 = Date.now(); let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
  const px = {}; // minute → close, random walk with mild trend regimes
  const priceAtMin = m => { if (px[m] !== undefined) return px[m]; const base = Math.floor(T0 / 60000) - 3000; let k = m; while (k > base && px[k - 1] === undefined) k--; let p = px[k - 1] ?? 97000; for (let j = k; j <= m; j++) { p *= Math.exp(0.0008 * gauss() + 0.00004 * Math.sin(j / 90)); px[j] = p; } return px[m]; };
  const now = () => Date.now(), iso = t => new Date(t).toISOString();
  const candles = (tfMin, n) => { const end = Math.floor(now() / (tfMin * 60000)) * tfMin; const out = []; for (let i = n - 1; i >= 0; i--) { const s = end - i * tfMin; let o = priceAtMin(s - 1), h = o, l = o, c = o; for (let j = 0; j < tfMin; j++) { const q = priceAtMin(s + j); h = Math.max(h, q); l = Math.min(l, q); c = q; } out.push({ timestamp: iso(s * 60000), open: o, high: h, low: l, close: c, volume: 5 + 20 * rnd(), volume_usd: 1e6 }); } return out; };
  const last = () => priceAtMin(Math.floor(now() / 60000)) * (1 + 0.0002 * gauss());
  const tf = { '1m': 1, '5m': 5, '15m': 15, '30m': 30, '1h': 60, '4h': 240, '1D': 1440 };
  const tools = {
    get_ticker: i => { const p = last(); return { data: [{ instrument_name: i.instrument_name, last: p, best_bid: p - 1, best_ask: p + 1, high: p * 1.01, low: p * 0.99, change: 0.01, volume: 1000, open_interest: i.instrument_name.includes('PERP') ? 5000 : undefined, timestamp: iso(now()) }] }; },
    get_trades: () => ({ data: Array.from({ length: 150 }, (_, k) => ({ timestamp: iso(now() - k * 300), price: last(), qty: 0.01 + rnd() * 0.3, side: rnd() < 0.5 ? 'BUY' : 'SELL' })) }),
    get_book: () => { const p = last(); return { data: [{ bids: Array.from({ length: 50 }, (_, k) => [p - 1 - k * 2, 0.1 + rnd()]), asks: Array.from({ length: 50 }, (_, k) => [p + 1 + k * 2, 0.1 + rnd()]) }] }; },
    get_candlestick: i => { const m = tf[i.timeframe] || 1; return { data: candles(m, m === 1 ? 300 : 300) }; },
    get_time_series: () => ({ values: [] }),
    'get-crypto-news': () => ({ news: [] }),
  };
  const mcp = { callTool: async (srv, tool, input) => { await new Promise(r => setTimeout(r, 20)); const f = tools[tool]; if (!f) throw Object.assign(new Error('no tool ' + tool), { code: 'tool_error' }); return { payload: JSON.parse(JSON.stringify(f(input || {}))) }; } };
  const store = window.__db = {};
  const merge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else a[k] = b[k]; } return a; };
  const db = { doc: p => ({ get: async () => ({ exists: p in store, data: () => JSON.parse(JSON.stringify(store[p])) }), set: async d => { store[p] = JSON.parse(JSON.stringify(d)); }, update: async d => { store[p] = merge(store[p] || {}, JSON.parse(JSON.stringify(d))); }, delete: async () => { delete store[p]; } }) };
  window.claude = { use: async k => (k === 'mcp' ? mcp : k === 'db' ? db : null) };
})();
