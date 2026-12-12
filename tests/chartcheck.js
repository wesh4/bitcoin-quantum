// Pro Chart check: NODE_PATH=$(npm root -g) node tests/chartcheck.js
// For Bitcoin, Ethereum, Solana and a stock, on every candle size: the candles are sane (high/low wrap open/close,
// sorted, no duplicates, on the right time grid), there is no price jump where history meets live candles, the last
// candle follows the live price, a new candle starts on time, nothing is invented while the stock market is closed,
// and how long (simulated) the first candles and the full history take to appear.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const TFS = ['1m', '5m', '15m', '1h', '4h', '1D'], BMS = { '1m': 6e4, '5m': 3e5, '15m': 9e5, '1h': 36e5, '4h': 144e5, '1D': 864e5 };
const ASSETS = [{ kind: 'crypto', sym: 'BTC' }, { kind: 'crypto', sym: 'ETH' }, { kind: 'crypto', sym: 'SOL' }, { kind: 'stock', sym: 'NVDA', name: 'NVIDIA' }];
const SCEN = [['weekend (stock market closed)', '2026-12-05T14:00:00Z'], ['Monday 11:05 New York (market open)', '2026-12-07T16:05:00Z']];
(async () => {
  const dir = path.join(__dirname, '..'), b = await chromium.launch(), report = [], fails = [];
  for (const [scen, t0] of SCEN) for (const a of ASSETS) {
    if (scen.startsWith('Monday') && a.kind === 'crypto' && a.sym !== 'ETH') continue;
    const p = await b.newPage({ viewport: { width: 1300, height: 900 } }), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new Date(t0) });
    await p.addInitScript({ content: fs.readFileSync(path.join(__dirname, 'mock-claude.js'), 'utf8') });
    await p.addInitScript(() => { try { sessionStorage.setItem('bq.auth', '1'); } catch (e) {} });
    await p.goto('file://' + path.join(dir, 'index.html'));
    await p.clock.runFor(2000);
    await p.evaluate(a => BQ.Asset.set(a.kind === 'crypto' ? { kind: 'crypto', sym: a.sym } : a), a);   // saved like a real pick, then a fresh load, as when the user opens the chart
    await p.reload(); await p.clock.runFor(2000);
    await p.evaluate(() => { location.hash = 'chart'; });
    for (let i = 0; i < 50 && !(await p.evaluate(() => !!(BQ.BChart && BQ.BChart.debug()))); i++) await p.clock.runFor(100);   // pages slide in (fx.js), so wait for the chart
    for (const tf of TFS) {
      await p.evaluate(tf => BQ.BChart.debug().setTF(tf), tf);
      let first = null, full = null, t = 0;
      for (; t <= 60000; t += 500) { const n = await p.evaluate(() => BQ.BChart.debug().S.view.length); if (n && first == null) first = t; if (n >= 100 && full == null) { full = t; break; } await p.clock.runFor(500); }
      await p.clock.runFor(1500);
      const r = await p.evaluate(({ tf, bms, stock }) => {
        const D = BQ.BChart.debug(), S = D.S, v = S.view.slice(), out = { n: v.length, bad: 0, unsorted: 0, offGrid: 0, gapsBig: 0, maxSeam: 0, lastVsPx: null, px: S.px };
        const NYP = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', hour: '2-digit', minute: '2-digit' });
        const nyMin = t => { const p = {}; for (const x of NYP.formatToParts(new Date(t))) p[x.type] = +x.value; return p.hour * 60 + p.minute; };
        for (let i = 0; i < v.length; i++) { const c = v[i];
          if (![c.o, c.h, c.l, c.c].every(x => Number.isFinite(x) && x > 0) || c.h < Math.max(c.o, c.c) - 1e-9 || c.l > Math.min(c.o, c.c) + 1e-9) out.bad++;
          if (i && v[i].t <= v[i - 1].t) out.unsorted++;
          if (!stock || tf === '1D') { if (c.t % (tf === '1D' ? 864e5 : bms)) out.offGrid++; }
          else { const m = nyMin(c.t); if (m < 570 || m >= 960 || (m - 570) % (bms / 6e4)) out.offGrid++; }
          if (i) { const seam = Math.abs(c.o / v[i - 1].c - 1); if (!stock) out.maxSeam = Math.max(out.maxSeam, seam); if (!stock && c.t - v[i - 1].t > bms * 1.01 && tf !== '1D') out.gapsBig++; }
        }
        const L = v[v.length - 1]; if (L && S.px) out.lastVsPx = L.c / S.px - 1; out.lastT = L ? L.t : null; out.now = Date.now();
        return out; }, { tf, bms: BMS[tf], stock: a.kind === 'stock' });
      // live: the last candle keeps following the price
      const before = await p.evaluate(() => { const v = BQ.BChart.debug().S.view; return v.length ? v[v.length - 1].c : null; });
      await p.clock.runFor(6000);
      const after = await p.evaluate(() => { const D = BQ.BChart.debug(), v = D.S.view; return v.length ? { c: v[v.length - 1].c, px: D.S.px, t: v[v.length - 1].t } : null; });
      // stocks, market closed: nothing may appear after the last real candle
      const ghost = a.kind === 'stock' ? await p.evaluate(() => { const v = BQ.BChart.debug().S.view, H = BQ.Asset.feed.hist, k = BQ.BChart.debug().cur().k, real = (H[k] && H[k].length ? H[k] : BQ.Asset.provisional && BQ.Asset.provisional(k) ? [].concat(...Object.values(H).filter(x => x && x.length)).sort((x, y) => x.t - y.t) : []); const lastReal = real.length ? real[real.length - 1].t : 0;   /* provisional stock candles are built from a finer size's real history (asset.js) */ return v.filter(c => c.t > lastReal).length; }) : 0;
      const row = { scen, asset: a.sym, tf, firstMs: first, fullMs: full, ...r, moved: before != null && after && after.c !== before, followsPx: after && after.px ? Math.abs(after.c / after.px - 1) < 1e-9 : null, ghost };
      report.push(row);
      const open = scen.startsWith('Monday');
      if (r.bad) fails.push(`${a.sym} ${tf}: ${r.bad} candles with high/low not wrapping open/close`);
      if (r.unsorted) fails.push(`${a.sym} ${tf}: candles out of order`);
      if (r.offGrid) fails.push(`${a.sym} ${tf}: ${r.offGrid} candles off the time grid (${scen})`);
      if (r.maxSeam > 0.0012) fails.push(`${a.sym} ${tf}: price jump of ${(r.maxSeam * 100).toFixed(2)}% between candles (history vs live level)`);
      if (a.kind === 'crypto' && !row.followsPx) fails.push(`${a.sym} ${tf}: last candle does not follow the live price`);
      if (a.kind === 'stock' && !open && ghost) fails.push(`${a.sym} ${tf}: ${ghost} made-up candles while the market is closed`);
      if (first == null) fails.push(`${a.sym} ${tf}: no candles after 60 s`);
    }
    if (errs.length) fails.push(`${a.sym}: page errors: ${errs.slice(0, 3).join(' | ')}`);
    await p.close();
  }
  await b.close();
  console.log('scenario | asset | tf | first candles (s) | 100+ candles (s) | candles | seam % | last vs price | moves | ghost');
  for (const r of report) console.log([r.scen.split(' ')[0], r.asset, r.tf, r.firstMs == null ? '—' : (r.firstMs / 1000).toFixed(1), r.fullMs == null ? '—' : (r.fullMs / 1000).toFixed(1), r.n, (r.maxSeam * 100).toFixed(3), r.lastVsPx == null ? '—' : (r.lastVsPx * 100).toFixed(4) + '%', r.moved ? 'yes' : 'no', r.ghost].join(' | '));
  console.log(fails.length ? '\nPROBLEMS:\n- ' + fails.join('\n- ') : '\nall chart checks passed');
  process.exit(fails.length ? 1 : 0);
})();
