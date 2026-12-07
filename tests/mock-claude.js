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
    get_candlestick: i => { const m = tf[i.timeframe] || 1; return { data: candles(m, m >= 60 ? 49 : 300) }; },   // the live feed gives only ~49 candles of 1h/4h
    // Twelve Data shape: semicolon text, newest first, ~0.17% above Crypto.com like the real feeds
    get_time_series: i => {
      if ((i.interval === '1h' || i.interval === '4h') && i.symbol === 'BTC/USD') { const m = tf[i.interval], rows = ['datetime;open;high;low;close;volume']; for (const c of candles(m, i.outputsize || 30).reverse()) rows.push([c.timestamp.slice(0, 19).replace('T', ' '), c.open, c.high, c.low, c.close, 10].join(';')); return rows.join('\n'); }
      if (i.interval === '1day') { const rows = ['datetime;open;high;low;close;volume']; let p = 100, sd2 = [...String(i.symbol)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 1000; const r2 = () => ((sd2 = (sd2 * 16807 + 11) % 2147483647) / 2147483647); const out = [];
        for (let d = 0; d < (i.outputsize || 30); d++) { p *= Math.exp(0.012 * (r2() - 0.5) * 2 + 0.0003); const t = Math.floor(now() / 86400000) * 86400000 - d * 86400000, wd = new Date(t).getUTCDay(); if (i.symbol !== 'BTC/USD' && (wd === 0 || wd === 6)) continue; out.push([new Date(t).toISOString().slice(0, 10), p, p, p, p, 1000].join(';')); } return rows.concat(out).join('\n'); }
      if (i.interval === '5min' && i.start_date) { const a = Date.parse(i.start_date + 'T00:00:00Z'), b = Date.parse(i.end_date + 'T23:55:00Z'), rows = ['datetime;open;high;low;close']; let p = 60000; for (let t = b; t >= a; t -= 300000) { const o = p, c = p * Math.exp(0.0015 * gauss()); p = o; rows.push([new Date(t).toISOString().slice(0, 19).replace('T', ' '), c, Math.max(o, c) * 1.0004, Math.min(o, c) * 0.9996, o].join(';')); p = c; } return rows.join('\n'); } const end = Math.floor(now() / 60000) - 1, rows = ['datetime;open;high;low;close']; for (let m = end; m > end - (i.outputsize || 30); m--) { const k = 1.0017, o = priceAtMin(m - 1) * k, c = priceAtMin(m) * k; rows.push([new Date(m * 60000).toISOString().slice(0, 19).replace('T', ' '), o, Math.max(o, c), Math.min(o, c), c].join(';')); } return { result: rows.join('\n') }; },
    'get-crypto-news': () => ({ news: [] }),
    // Polymarket US line (Blinko line connector): window, price to beat at the window's open, odds leaning with the price
    get_line: i => { const w = i.market === '15m' ? 15 : 5, t0 = Math.floor(now() / (w * 60000)) * w * 60000, ptb = priceAtMin(t0 / 60000 - 1), p = last(), pp = priceAtMin(t0 / 60000 - w - 1);
      const up = Math.max(0.03, Math.min(0.97, 0.5 + (p - ptb) / ptb * 400)); return { asset: 'btc', market: i.market, window_start: iso(t0), window_end: iso(t0 + w * 60000), seconds_left: Math.round((t0 + w * 60000 - now()) / 1000), price: p, price_to_beat: ptb, price_to_beat_status: 'official (Polymarket US)', up_price: up, down_price: 1 - up, up_chance: up, market_open: true, previous: { price_to_beat: pp, settlement_price: ptb, result: ptb > pp ? 'UP' : 'DOWN' } }; },
  };
  const mcp = { callTool: async (srv, tool, input) => { await new Promise(r => setTimeout(r, 20)); const f = tools[tool]; if (!f) throw Object.assign(new Error('no tool ' + tool), { code: 'tool_error' }); return { payload: JSON.parse(JSON.stringify(f(input || {}))) }; } };
  const store = window.__db = {};
  const deepFreeze = o => { if (o && typeof o === 'object') { Object.freeze(o); for (const k in o) deepFreeze(o[k]); } return o; }; // like the real artifact database: documents come back read-only
  const merge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else a[k] = b[k]; } return a; };
  const db = { doc: p => ({ get: async () => ({ exists: p in store, data: () => deepFreeze(JSON.parse(JSON.stringify(store[p]))) }), set: async d => { store[p] = JSON.parse(JSON.stringify(d)); }, update: async d => { store[p] = merge(store[p] || {}, JSON.parse(JSON.stringify(d))); }, delete: async () => { delete store[p]; } }) };
  window.claude = { use: async k => (k === 'mcp' ? mcp : k === 'db' ? db : null) };
})();
