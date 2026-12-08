// Run: NODE_PATH=$(npm root -g) node tests/simulate.js [screenshot dir] — runs the whole app on a simulated market for ~23 minutes
// (fast-forwarded clock), then plants a strong track record to check that agent memory reaches the live engines.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
(async () => {
  const dir = path.join(__dirname, '..'), S = process.argv[2] || require('os').tmpdir(), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1300, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if ((m.type() === 'error' || /\[BQ/.test(m.text())) && !/fonts\.g|Failed to load resource/.test(m.text())) errs.push(m.type() + ': ' + m.text().slice(0, 200)); });
  await p.clock.install({ time: new Date('2026-12-05T14:00:00Z') });
  await p.addInitScript({ content: fs.readFileSync(path.join(__dirname, 'mock-claude.js'), 'utf8') });
  await p.addInitScript(() => { try { sessionStorage.setItem('bq.auth', '1'); } catch (e) {} });   // past the passcode gate (fx.js)
  // an open 5-minute forecast saved by an earlier session: it must resolve after loading (the database returns read-only documents)
  await p.addInitScript(() => { const t0 = Date.parse('2026-12-05T13:50:00Z'), id = '5m-' + t0; window.__db['ledger/5m-20261205'] = { env: '5m', day: '20261205', f: { [id]: { id, env: '5m', t0, t1: t0 + 300000, iss: t0 + 3000, late: false, s: 1, b: 0.0004, p: [0.4, 0.2, 0.4], p0: [0.4, 0.2, 0.4], pb: 0.5, mu: 0, sg: 0.002, nu: 5, d: 0, cf: 40, cf0: 40, rg: 'NM', a: { l5: 40 }, x: [], rv: [], st: 'open' } } }; });
  const TOURFIX = JSON.parse(require('fs').readFileSync(path.join(__dirname, 'tournament-fixture.json'), 'utf8'));
  await p.addInitScript(fx => { window.__db['kb/tournament'] = fx.kb; window.__db['memory/seed'] = fx.seed; window.__db['kb/strategylab'] = fx.lab; window.__db['kb/chartrader'] = fx.chartrader; window.__db['kb/paths'] = fx.paths; }, TOURFIX);
  await p.goto('file://' + path.join(dir, 'index.html'));
  for (let i = 0; i < 280; i++) { await p.clock.runFor(5000); }   // ~22 minutes of simulated market
  console.log(await p.evaluate(() => JSON.stringify({ feed: BQ.Feed.state, note: BQ.Feed.note, ready: BQ.M.ready, m1: BQ.M.m1.length, price: BQ.M.price, ticks: BQ.E.ticks, calls: BQ.Feed.calls, errs: BQ.Feed.errs })));
  console.log((errs.length ? errs.slice(0,8).join("\n") : "noerr"));
  const r = await p.evaluate(() => { const E = BQ.E, L = BQ.Ledger; return {
    old5: (BQ.Ledger.rows['5m'].get('5m-' + Date.parse('2026-12-05T13:50:00Z')) || {}).st, err5: BQ.E.E5.err || null,
    feed: BQ.Feed.state, e5: E.E5.cur && (E.E5.cur.waiting || { conf: E.E5.cur.conf, conf0: E.E5.cur.conf0, rg: E.E5.cur.regime && E.E5.cur.regime.code }),
    e15: E.E15.cur && (E.E15.cur.waiting || { conf: E.E15.cur.conf, conf0: E.E15.cur.conf0 }), day: E.ED.cur && (E.ED.cur.waiting || { conf: E.ED.cur.conf, hz0: E.ED.hz && [E.ED.hz[0].conf, E.ED.hz[0].conf0] }),
    ledger: ['5m', '15m', 'day'].map(e => e + ' ' + L.list(e).length + ' issued / ' + L.done(e).length + ' done'), withCf0: L.list('5m').filter(f => f.cf0 !== undefined).length + '/' + L.list('5m').length,
    fade: ['fr5', 'fg5', 'fr15', 'fg15'].map(id => id + ': ' + (E.AG[id] ? E.AG[id].out.txt : 'MISSING')), fadeInLedger: [...BQ.Ledger.rows['5m'].values()].filter(f => f.a && 'fr5' in f.a).length, mem: BQ.Mem.note, memDocs: Object.keys(window.__db).filter(k => k.startsWith('memory/')), trustSample: E.E5.agents.filter(a => a.dir).map(a => a.id + ' ×' + E.trust('5m', a.id, E.E5.cur.regime ? E.E5.cur.regime.code : 'NM').toFixed(2)).join(' ') }; });
  console.log(JSON.stringify(r, null, 1));
  const bf = await p.evaluate(() => { const B = BQ.Backfill, m = BQ.M.m1, j = m.findIndex(b => !b.bf); const seam = j > 0 ? Math.abs(Math.log(m[j].o / m[j - 1].c)) : NaN; return { state: B.state, note: B.note, filled: B.n, scale: B.scale, seamJump: seam }; });
  console.log('backfill:', JSON.stringify(bf));
  if (!(bf.filled > 500)) errs.push('backfill filled too few bars');
  if (!(Math.abs(bf.scale * 1.0017 - 1) < 0.0005)) errs.push('backfill price level not matched to Crypto.com');
  if (!(bf.seamJump < 0.004)) errs.push('price jump at the backfill seam');
  // inject a strong track record to prove trust reaches the live engines
  const r2 = await p.evaluate(() => { const rg = BQ.E.E5.cur.regime.code; BQ.Mem.days['20991231'] = { n: 400, c: { ['5m|l5|rg:' + rg]: [400, 300] } }; BQ.Mem.rebuild(); BQ.E.tick(); const c = BQ.E.E5.cur; return { trustL5: BQ.E.trust('5m', 'l5', rg).toFixed(2), conf: c.conf, conf0: c.conf0, lessons: BQ.Mem.lessons.length }; });
  console.log('after injected record:', JSON.stringify(r2));
  await p.evaluate(() => { location.hash = 'agents'; }); await p.clock.runFor(2000);
  await p.screenshot({ path: path.join(S, 'agents-live.png'), fullPage: false });
  await p.evaluate(() => { location.hash = 'smc'; }); await p.clock.runFor(6000);
  const smc = await p.evaluate(() => ({ read: document.querySelector('#smc-read').innerText.split('\n').slice(0, 14), log: document.querySelector('#smc-log').innerText.split('\n').slice(0, 5) }));
  console.log('smart money:', JSON.stringify(smc, null, 1)); await p.screenshot({ path: path.join(S, 'smc.png'), fullPage: true });
  await p.evaluate(() => { location.hash = 'trader'; }); await p.clock.runFor(9000);
  const ct = await p.evaluate(() => ({ now: document.querySelector('#ct-now').innerText.split('\n').slice(0, 8), bt: document.querySelector('#ct-bt').innerText.split('\n').slice(0, 6), desk: document.querySelector('#ct-desk').innerText.split('\n').slice(0, 4) }));
  console.log('chart trader:', JSON.stringify(ct, null, 1)); await p.screenshot({ path: path.join(S, 'trader.png'), fullPage: true });
  await p.evaluate(() => { location.hash = 'paths'; }); await p.clock.runFor(6000);
  const pa = await p.evaluate(() => ({ top: document.querySelector('#pa-top').innerText.split('\n').slice(0, 8), plan: document.querySelector('#pa-plan').innerText.split('\n').slice(0, 8), bt: document.querySelector('#pa-bt').innerText.split('\n').slice(0, 8) }));
  console.log('price paths:', JSON.stringify(pa, null, 1)); await p.screenshot({ path: path.join(S, 'paths.png'), fullPage: true });
  await p.evaluate(() => { location.hash = 'flow'; }); await p.clock.runFor(6000);
  const flow = await p.evaluate(() => ({ snaps: BQ.Flow.snaps.length, walls: BQ.Flow.biggest().length, events: BQ.Flow.events.slice(0, 3), wallsTxt: document.querySelector('#fl-walls').innerText.split('\n').slice(0, 4), log: document.querySelector('#fl-log').innerText.split('\n').slice(0, 3), oi: document.querySelector('#fl-oin').innerText }));
  console.log('order flow:', JSON.stringify(flow, null, 1)); await p.screenshot({ path: path.join(S, 'flow.png'), fullPage: true });
  await p.evaluate(() => { location.hash = 'vs'; }); await p.clock.runFor(6000);
  await p.evaluate(() => document.querySelector('[data-act="vsPlay"]').click()); await p.clock.runFor(3000);
  const vs = await p.evaluate(() => ({ note: document.querySelector('#vs-note').innerText, leg: document.querySelector('#vs-legend').innerText, ret: document.querySelector('#vs-ret').innerText.split('\n').slice(0, 3), cor: document.querySelector('#vs-cor').innerText.split('\n').slice(0, 3), date: document.querySelector('#vs-date').innerText }));
  console.log('bitcoin vs markets:', JSON.stringify(vs, null, 1)); await p.screenshot({ path: path.join(S, 'vs.png'), fullPage: true });
  await p.evaluate(() => { location.hash = 'sim'; }); await p.clock.runFor(1000);
  await p.evaluate(() => document.querySelector('[data-act="simNew"]').click()); await p.clock.runFor(3000);
  await p.evaluate(() => document.querySelector('[data-act="simPlay"]').click()); await p.clock.runFor(1000);
  await p.evaluate(() => { document.querySelector('[data-act="simSl"][data-v="1"]').click(); document.querySelector('[data-act="simBuy"]').click(); }); await p.clock.runFor(12000);
  await p.evaluate(() => document.querySelector('[data-act="simSell"]').click()); await p.clock.runFor(10000);
  await p.evaluate(() => document.querySelector('[data-act="simSpd"][data-v="1000"]').click()); await p.clock.runFor(90000);
  const sim = await p.evaluate(() => ({ ctl: document.querySelector('#sim-ctl').innerText, acct: document.querySelector('#sim-acct').innerText.split('\n'), fills: document.querySelector('#sim-fills').innerText.split('\n').slice(0, 6), read: (document.querySelector('#sim-read') || {}).innerText }));
  console.log('session replay:', JSON.stringify(sim, null, 1)); await p.screenshot({ path: path.join(S, 'sim.png'), fullPage: true });
  await p.evaluate(() => { location.hash = 'pm'; }); await p.clock.runFor(4000);
  const pm = await p.evaluate(() => ({ state: BQ.PM.state, note: BQ.PM.note, s5: BQ.PM.stats('5m'), s15: BQ.PM.stats('15m'), cells: document.querySelectorAll('.pmc').length, l5: document.querySelector('#pm-l5').innerText.split('\n').slice(0, 14), score: document.querySelector('#pm-score').innerText.split('\n').slice(0, 4), docs: Object.keys(window.__db).filter(k => k.startsWith('pm/')) }));
  console.log('prediction markets:', JSON.stringify(pm, null, 1));
  await p.screenshot({ path: path.join(S, 'pm.png'), fullPage: true });
  await p.evaluate(() => { location.hash = 'tour'; }); await p.clock.runFor(3000);
  await p.evaluate(() => document.querySelector('[data-act="trChk"]').click()); await p.clock.runFor(3000);
  const tour = await p.evaluate(() => ({ prom: document.querySelector('#tr-prom').innerText.split('\n').slice(0, 6), chk: document.querySelector('#tr-chk').innerText.split('\n').slice(0, 6), board: document.querySelector('#tr-board').innerText.split('\n').slice(0, 4), lab: document.querySelector('#tr-lab').innerText.split('\n').slice(0, 10), seedRec: BQ.Mem.record('5m', 'fr5', 'all') }));
  console.log('tournament page:', JSON.stringify(tour, null, 1));
  await p.screenshot({ path: path.join(S, 'tournament.png'), fullPage: true });
  // multi-asset: main menu, ETH, stock search, NVDA, Pro Chart on each, trending
  await p.evaluate(() => { location.hash = 'menu'; }); await p.clock.runFor(14000);
  console.log('menu crypto:', JSON.stringify(await p.evaluate(() => document.querySelector('#mn-crypto').innerText.split('\n').slice(0, 12))));
  await p.screenshot({ path: path.join(S, 'menu-crypto.png'), fullPage: true });
  await p.evaluate(() => document.querySelector('[data-act="pickCrypto"][data-v="ETH"]').click()); await p.clock.runFor(70000);
  console.log('ETH overview:', JSON.stringify(await p.evaluate(() => ({ hash: location.hash, top: document.querySelector('#as-top').innerText.split('\n'), read: document.querySelector('#as-read').innerText.split('\n').slice(0, 10), btc: BQ.M.price, eth: BQ.Asset.price() }))));
  await p.screenshot({ path: path.join(S, 'asset-eth.png'), fullPage: true });
  await p.evaluate(() => { location.hash = 'chart'; }); await p.clock.runFor(8000);
  console.log('ETH chart:', JSON.stringify(await p.evaluate(() => ({ sym: (document.querySelector('#bk-ohlcsym') || {}).textContent, src: (document.querySelector('#bk-tfsrc') || {}).textContent, view: BQ.BChart.debug && BQ.BChart.debug() ? 1 : 0 }))));
  await p.screenshot({ path: path.join(S, 'chart-eth.png'), fullPage: true });
  await p.evaluate(() => { location.hash = 'smc'; }); await p.clock.runFor(4000); await p.screenshot({ path: path.join(S, 'smc-eth.png'), fullPage: true });
  await p.evaluate(() => { location.hash = 'menu'; }); await p.clock.runFor(1500);
  await p.evaluate(() => document.querySelector('[data-act="menuTab"][data-v="stocks"]').click()); await p.clock.runFor(1500);
  await p.evaluate(() => { document.querySelector('#stk-q').value = 'nvidia'; document.querySelector('[data-act="stkSearch"]').click(); }); await p.clock.runFor(20000);
  console.log('stock search:', JSON.stringify(await p.evaluate(() => document.querySelector('#mn-search').innerText.split('\n').slice(0, 8))));
  await p.clock.runFor(240000);
  console.log('trending:', JSON.stringify(await p.evaluate(() => document.querySelector('#mn-trend').innerText.split('\n').slice(0, 14))));
  await p.screenshot({ path: path.join(S, 'menu-stocks.png'), fullPage: true });
  await p.evaluate(() => document.querySelector('[data-act="pickStock"]').click()); await p.clock.runFor(90000);
  console.log('stock overview:', JSON.stringify(await p.evaluate(() => ({ cur: BQ.Asset.cur, top: document.querySelector('#as-top').innerText.split('\n'), read: document.querySelector('#as-read').innerText.split('\n').slice(0, 10), more: document.querySelector('#as-more').innerText.split('\n').slice(0, 10) }))));
  await p.screenshot({ path: path.join(S, 'asset-stock.png'), fullPage: true });
  await p.evaluate(() => { location.hash = 'chart'; }); await p.clock.runFor(30000);
  console.log('stock chart:', JSON.stringify(await p.evaluate(() => ({ sym: (document.querySelector('#bk-ohlcsym') || {}).textContent, src: (document.querySelector('#bk-tfsrc') || {}).textContent }))));
  await p.screenshot({ path: path.join(S, 'chart-stock.png'), fullPage: true });
  await p.evaluate(() => { location.hash = 'trader'; }); await p.clock.runFor(70000);
  console.log('stock trader:', JSON.stringify(await p.evaluate(() => document.querySelector('#ct-now').innerText.split('\n').slice(0, 6))));
  await p.evaluate(() => { location.hash = 'brain'; }); await p.clock.runFor(4000);
  console.log('early learning:', JSON.stringify(await p.evaluate(() => ({ slot: document.querySelector('#ob-early').innerText.split('\n').slice(0, 6), cfE: [...BQ.Ledger.rows['5m'].values()].slice(-3).map(f => [f.cf, f.cf0, f.cfE]), note: Object.keys(BQ.Mem.vault()).filter(k => k.includes('Early')) }))));
  console.log('btc untouched:', JSON.stringify(await p.evaluate(() => ({ btc: BQ.M.price, e5: BQ.E.E5.cur && !!BQ.E.E5.cur.conf, ledger5: BQ.Ledger.rows['5m'].size }))));
  console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].slice(0, 15).join('\n') : 'no errors'); await b.close();
})();
