// Ultra chart check: NODE_PATH=$(npm root -g) LWC=<lightweight-charts.standalone.production.js> node tests/ultracheck.js [screenshot dir]
// Opens the Pro Chart and switches to the Ultra chart, on desk and phone. Checks that the scorecard renders, the replay's marks
// reach the chart, every rule can be picked, daily candles are labelled as the tested setup, Ethereum and a stock work, the
// BLINKO chart is left with no Ultra marks afterwards, and nothing logs an error.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const dir = path.join(__dirname, '..'), shots = process.argv[2] || null;
const LWC = process.env.LWC && fs.existsSync(process.env.LWC) ? fs.readFileSync(process.env.LWC, 'utf8') : null;
const issues = []; const bad = (where, msg) => { issues.push(where + ': ' + msg); console.log('  ✗ ' + where + ': ' + msg); };
const T0 = '2026-12-09T16:00:00Z';   // a Wednesday with the US market open
async function open(b, vp) {
  const ctx = await b.newContext(vp); const p = await ctx.newPage(); p._err = [];
  if (LWC) await p.route(/unpkg\.com\/lightweight-charts/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: LWC }));
  p.on('pageerror', e => p._err.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/fonts\.g|Failed to load resource|net::/.test(m.text())) p._err.push(m.text()); });
  await p.clock.install({ time: new Date(T0) });
  await p.addInitScript({ content: fs.readFileSync(path.join(__dirname, 'mock-claude.js'), 'utf8') });
  await p.addInitScript(() => { try { sessionStorage.setItem('bq.auth', '1'); localStorage.removeItem('bq.asset'); } catch (e) {} });
  await p.goto('file://' + path.join(dir, 'index.html')); for (let i = 0; i < 12; i++) await p.clock.runFor(5000);
  return { ctx, p };
}
const settle = async (p, ms = 1500) => { await p.clock.runFor(ms); await p.waitForTimeout(40); };
const look = p => p.evaluate(() => {
  const d = BQ.BChart.debug(), mk = d && d.S.mkSig ? JSON.parse(d.S.mkSig) : [], ul = document.querySelector('.ulhost .ul'), w = document.querySelector('.chwrap');
  return { n: d ? ((BQ.BChart.hist && BQ.BChart.hist(d.cur().k)) || []).length : 0, mode: w ? w.className : '', panel: !!ul, txt: ul ? ul.innerText : '', on: (document.querySelector('.ul-rules .on') || {}).textContent || '', tf: d && d.cur().k,
    marks: mk.filter(m => m.text === 'In' || /^Stop |^[+-]\d/.test(m.text || '')).length, hooks: !!(BQ.BChart.extMarks || BQ.BChart.extZones || BQ.BChart.extLines) };
});
async function toChart(p) { await p.evaluate(() => { location.hash = 'chart'; }); await settle(p, 3500); }
async function pick(p, sym, stock) {
  await p.evaluate(() => { location.hash = 'menu'; }); await settle(p, 1500);
  if (!stock) { await p.click('.mtabs button:has-text("Crypto")'); await settle(p, 800); await p.click(`.atile[data-v="${sym}"]`); await settle(p, 2500); return; }
  await p.click('.mtabs button:has-text("Stocks")'); await settle(p, 800);
  await p.fill('#stk-q', sym); await p.press('#stk-q', 'Enter'); await settle(p, 2500);
  await p.click(`button[data-act="pickStock"][data-v="${sym}"]`); await settle(p, 2500);
}
(async () => {
  const b = await chromium.launch();
  for (const [name, vp] of [['desk', { viewport: { width: 1360, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
    const { ctx, p } = await open(b, vp); console.log('== ' + name);
    await toChart(p);
    await p.click('[data-act="chMode"][data-v="ultra"]'); await settle(p, 6000);
    let s = await look(p);
    if (!/ch-ultra/.test(s.mode) || !s.panel) bad(name, 'the Ultra chart did not open (' + s.mode + ')');
    if (s.tf !== '1D') bad(name, 'the Ultra chart should open on daily candles, not ' + s.tf);
    if (!/same test as the Survivor Search/.test(s.txt)) bad(name, 'daily candles are not labelled as the tested setup');
    if (/the gauge needs 51/.test(s.txt)) bad(name, 'the trend gauge has too few daily candles');
    if (!/Trades\s+[1-9]/.test(s.txt)) bad(name, 'no trades replayed on the daily chart (' + (s.txt.match(/Not enough[^.]*/) || ['?'])[0] + ')');
    else if (!s.marks) bad(name, 'the replay has trades but no marks reached the chart');
    console.log('   BTC', s.tf, '· marks', s.marks, '·', (s.txt.match(/Trades[\s\S]{0,160}/) || [s.txt.slice(0, 160)])[0].replace(/\s+/g, ' '));
    for (const id of ['sma20up', 'x5_20', 'mom14', 'v3', 'sma50']) {
      await p.click(`[data-act="ulRule"][data-v="${id}"]`); await settle(p, 800);
      const t = await look(p), want = await p.evaluate(id => BQ.Ultra.rules.find(r => r.id === id).name, id);
      if (t.on.trim() !== want) bad(name, `picked ${id} but "${t.on}" is highlighted`);
    }
    await p.evaluate(() => BQ.BChart.debug().setTF('1h')); await settle(p, 4000); s = await look(p);
    if (!/1h candles: untested/.test(s.txt)) bad(name, 'hourly candles are not labelled untested');
    console.log('   BTC 1h · marks', s.marks, '·', (s.txt.match(/Trades[\s\S]{0,60}/) || [''])[0].replace(/\s+/g, ' '));
    await p.evaluate(() => BQ.BChart.debug().setTF('1D')); await settle(p, 3000);
    if (shots) await p.screenshot({ path: path.join(shots, `ultra-${name}.png`), fullPage: true });
    for (const [sym, stock] of [['ETH', false], ['NVDA', true]]) {
      await pick(p, sym, stock); await toChart(p); s = await look(p);
      for (let i = 0; i < 12 && !/Trades\s+[1-9]/.test(s.txt); i++) { await settle(p, 2500); s = await look(p); }   // daily history arrives through the 8-second data queue
      if (!s.panel || !s.txt.includes(sym)) bad(name, sym + ': the Ultra chart did not follow the asset');
      if (!/follow Bitcoin/.test(s.txt)) bad(name, sym + ': the desk card should say the agents follow Bitcoin');
      if (!/Trades\s+[1-9]/.test(s.txt)) bad(name, `${sym}: no trades replayed on its ${s.tf} chart (${s.n} candles)`);
      console.log('  ', sym, s.tf, s.n, 'candles · marks', s.marks, '·', (s.txt.match(/Trades[\s\S]{0,80}/) || [s.txt.slice(0, 80)])[0].replace(/\s+/g, ' '));
    }
    await pick(p, 'BTC', false); await toChart(p);
    await p.click('[data-act="chMode"][data-v="blinko"]'); await settle(p, 3000); s = await look(p);
    if (s.hooks || s.marks || s.panel) bad(name, 'Ultra layers left on the BLINKO chart');
    if (p._err.length) bad(name, 'errors: ' + [...new Set(p._err)].slice(0, 5).join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(issues.length ? issues.length + ' issue(s)' : 'Ultra chart checks passed');
  process.exit(issues.length ? 1 : 0);
})();
