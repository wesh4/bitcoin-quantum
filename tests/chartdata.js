// Pro Chart data check: NODE_PATH=$(npm root -g) LWC=<lightweight-charts.standalone.production.js> node tests/chartdata.js
// Picks each asset the way a person does (Main Menu tile for coins, stock search for stocks), opens the Pro Chart and, on
// every candle size, checks that the chart shows THAT asset: the symbol and source labels, the last close against the asset's
// live price, candle spacing equal to the candle size, sane candles (high ≥ open/close ≥ low, no gaps of NaN), the newest
// candle recent enough, and the price label. Then it switches assets quickly (ETH → NVDA → SOL) and checks nothing stale
// from an earlier asset lands on the final chart. The test market prices each symbol differently (ETH ≈ 3% of BTC,
// SOL ≈ 0.13%, stocks their own level), so a chart fed the wrong symbol is off by a factor, not by a hair.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const dir = path.join(__dirname, '..');
const LWC = process.env.LWC && fs.existsSync(process.env.LWC) ? fs.readFileSync(process.env.LWC, 'utf8') : null;
const issues = []; const bad = (where, msg) => { issues.push(where + ': ' + msg); console.log('  ✗ ' + where + ': ' + msg); };
const TFMS = { '1m': 60e3, '5m': 300e3, '15m': 900e3, '1h': 3600e3, '4h': 14400e3, '1D': 864e5 };
async function open(b, vp, t0) {
  const ctx = await b.newContext(vp); const p = await ctx.newPage(); p._err = [];
  if (LWC) await p.route(/unpkg\.com\/lightweight-charts/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: LWC }));
  p.on('pageerror', e => p._err.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/fonts\.g|Failed to load resource|net::/.test(m.text())) p._err.push(m.text()); });
  await p.clock.install({ time: new Date(t0) });
  await p.addInitScript({ content: fs.readFileSync(path.join(__dirname, 'mock-claude.js'), 'utf8') });
  await p.addInitScript(() => { try { sessionStorage.setItem('bq.auth', '1'); localStorage.removeItem('bq.asset'); } catch (e) {} });
  await p.goto('file://' + path.join(dir, 'index.html')); for (let i = 0; i < 12; i++) await p.clock.runFor(5000);
  return { ctx, p };
}
const settle = async (p, ms = 1500) => { await p.clock.runFor(ms); await p.waitForTimeout(40); };
async function pick(p, a) {
  await p.evaluate(() => { location.hash = 'menu'; }); await settle(p, 1500);
  if (a.kind === 'crypto') { await p.click(`.atile[data-v="${a.sym}"]`); await settle(p, 2500); return; }
  await p.click('.mtabs button:has-text("Stocks")'); await settle(p, 800);
  await p.fill('#stk-q', a.sym); await p.press('#stk-q', 'Enter'); await settle(p, 2500);
  const btn = await p.$(`button[data-act="pickStock"][data-v="${a.sym}"]`);
  if (btn) { await btn.click(); await settle(p, 2500); } else { bad(a.sym, 'not found by the stock search; picked directly'); await p.evaluate(a => { BQ.Asset.set(a); location.hash = 'asset'; }, a); await settle(p, 2500); }
}
async function state(p) {
  return p.evaluate(() => {
    const d = BQ.BChart.debug(); if (!d) return null; const S = d.S, v = S.view || [], A = BQ.Asset, btc = A.isBTC();
    const diffs = []; for (let i = Math.max(1, v.length - 60); i < v.length; i++) diffs.push(v[i].t - v[i - 1].t);
    const mode = diffs.length ? diffs.sort((x, y) => diffs.filter(z => z === y).length - diffs.filter(z => z === x).length)[0] : null;
    const badC = v.filter(b => !(b.h >= Math.max(b.o, b.c) - 1e-9 && b.l <= Math.min(b.o, b.c) + 1e-9 && b.l > 0 && [b.o, b.h, b.l, b.c].every(Number.isFinite))).length;
    const txt = id => (document.getElementById('bk-' + id) || {}).textContent || '';
    return { sym: A.cur.sym, kind: A.cur.kind, tf: d.cur().k, n: v.length, last: v.length ? v[v.length - 1] : null, mode, badC, px: btc ? BQ.M.price : A.price(), now: Date.now(),
      label: txt('ohlcsym'), src: txt('tfsrc'), pill: (document.getElementById('apill') || {}).textContent, open: A.liveNow ? A.liveNow() : true,
      tfs: [...document.querySelectorAll('#bk-tfs button')].map(b => b.dataset.k) };
  });
}
async function checkChart(p, a, where) {
  await p.evaluate(() => { location.hash = 'chart'; }); await settle(p, 4000);
  let s = await state(p); if (!s) return bad(where, 'Pro Chart did not start');
  if (s.sym !== a.sym) bad(where, `selected ${a.sym} but the app is on ${s.sym}`);
  const wantLabel = a.kind === 'stock' ? a.sym : a.sym + 'USD'; if (s.label !== wantLabel) bad(where, `symbol label "${s.label}", expected "${wantLabel}"`);
  if (a.kind === 'stock' ? !/Twelve Data/.test(s.src) : a.sym === 'BTC' ? !/Crypto\.com/.test(s.src) : !/Crypto\.com|Twelve Data/.test(s.src)) bad(where, `source label "${s.src}"`);
  if (s.pill !== a.sym) bad(where, `asset pill shows "${s.pill}"`);
  for (const tf of s.tfs) {
    await p.click(`#bk-tfs button[data-k="${tf}"]`); let waited = 0; do { await settle(p, 1000); waited++; s = await state(p); } while (!s.n && waited < 18); const W = `${where} › ${tf}`;
    if (!s.n) { bad(W, 'no candles after 18 s'); continue; }
    if (waited > 3) console.log(`  · ${W}: first candles after ${waited} s (Twelve Data allows one call every 8 s)`);
    await settle(p, 3000); s = await state(p);
    if (s.badC) bad(W, `${s.badC} malformed candles`);
    if (s.mode !== TFMS[tf] && !(tf === '1D' && a.kind === 'stock' && s.mode >= TFMS[tf])) bad(W, `candles ${s.mode / 60000} min apart, expected ${TFMS[tf] / 60000}`);
    const off = Math.abs(s.last.c / s.px - 1); if (!(off < 0.03)) bad(W, `last close ${s.last.c.toFixed(4)} vs live price ${s.px.toFixed(4)} (${(off * 100).toFixed(1)}% off)`);
    const age = s.now - s.last.t; if (s.open && age > 3 * TFMS[tf] + 120e3) bad(W, `newest candle is ${(age / 60000).toFixed(0)} min old`);
  }
}
(async () => {
  const b = await chromium.launch(), t = Date.now();
  const ASSETS = [{ kind: 'crypto', sym: 'BTC' }, { kind: 'crypto', sym: 'ETH' }, { kind: 'crypto', sym: 'SOL' }, { kind: 'stock', sym: 'NVDA' }, { kind: 'stock', sym: 'TSLA' }]
    .filter(a => !process.env.ASSETS || process.env.ASSETS.split(',').includes(a.sym));
  const VPS = [['desk', { viewport: { width: 1300, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]].filter(v => !process.env.VP || v[0] === process.env.VP);
  for (const [tag, vp] of VPS) for (const [scen, when] of [['market open', '2026-12-07T16:05:00Z'], ['weekend', '2026-12-05T14:00:00Z']].filter(x => !process.env.SCEN || x[0] === process.env.SCEN)) {
    console.log(`\n== ${tag}, ${scen} ==`); const { ctx, p } = await open(b, vp, when);
    for (const a of ASSETS) { const W = `${tag} ${scen} ${a.sym}`; await pick(p, a); await checkChart(p, a, W); }
    // quick switching: nothing stale from earlier assets may land on the last one
    await p.evaluate(() => { BQ.Asset.set({ kind: 'crypto', sym: 'ETH' }); location.hash = 'chart'; }); await settle(p, 300);
    await p.evaluate(() => { BQ.Asset.set({ kind: 'stock', sym: 'NVDA', name: 'NVIDIA' }); location.hash = 'asset'; }); await settle(p, 300);
    await p.evaluate(() => { BQ.Asset.set({ kind: 'crypto', sym: 'SOL' }); location.hash = 'menu'; }); await settle(p, 300);
    await checkChart(p, { kind: 'crypto', sym: 'SOL' }, `${tag} ${scen} quick switch ETH→NVDA→SOL`);
    // smoke test for the Dec 11 fix (volume and indicators on, daily candles, then ranges). The original failure needed a longer
    // path (the simulator, then the Pro Chart's layer toggles): tests/clickall.js walks that path and caught it.
    try {
      await p.evaluate(() => { BQ.Asset.set({ kind: 'crypto', sym: 'BTC' }); location.hash = 'chart'; }); await settle(p, 4000);
      await p.click('#bk-indbtn'); await settle(p, 300); await p.click('#bk-indlist input[data-k="e921"]', { force: true }).catch(() => {}); await p.click('#bk-inddone').catch(() => {}); await settle(p, 800);
      if (!(await p.$eval('#bk-tgVol', e => e.checked))) { await p.click('#bk-layersbtn'); await settle(p, 300); await p.click('#bk-tgVol', { force: true }); await settle(p, 800); }
      await p.click('#bk-tfs button[data-k="1D"]'); await settle(p, 3000);
      for (const r of ['5D', '1D', '1Y', '5D']) { await p.click(`#bk-rngs button[data-r="${r}"]`, { force: true }); await settle(p, 1500); }
    } catch (e) { bad(`${tag} ${scen} volume + 1D → 5D`, e.message.split('\n')[0]); }
    for (const e of [...new Set(p._err)]) bad(`${tag} ${scen}`, 'script error: ' + e.slice(0, 200));
    await ctx.close();
  }
  await b.close();
  console.log(`\n${issues.length ? issues.length + ' problem(s)' : 'Every Pro Chart showed its own asset'} (${((Date.now() - t) / 1000).toFixed(0)} s)`);
  process.exit(issues.length ? 1 : 0);
})();
