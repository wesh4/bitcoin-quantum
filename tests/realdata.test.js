// Pro Chart on real connector answers (tests/fixtures/real-*.json): stock candles land on the 9:30 New York grid, the live
// candle starts where Twelve Data's next one will, and Twelve Data's ETH candles are put on Crypto.com's price level.
// Run: NODE_PATH=$(npm root -g) node tests/realdata.test.js
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'), assert = require('assert');
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/real-2026-12-08.json'), 'utf8'));
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.addInitScript({ content: fs.readFileSync(path.join(__dirname, 'mock-claude.js'), 'utf8') });
  await p.addInitScript(() => { sessionStorage.setItem('bq.auth', '1'); });
  await p.goto('file://' + path.join(__dirname, '..', 'index.html'));
  const r = await p.evaluate(FX => {
    const A = BQ.Asset, iso = t => new Date(t).toISOString().slice(0, 16);
    A.set({ kind: 'stock', sym: 'NVDA', name: 'NVIDIA' });
    const rows = A.parseRows(FX.nvda_1h_td, true);
    const at1105 = Date.parse('2026-12-08T16:05:00Z'), at0925 = Date.parse('2026-12-08T14:25:00Z');
    const out = { first: iso(rows[0].t), last: iso(rows[rows.length - 1].t), start1105: iso(A.candleStart(at1105, 36e5)), start0925: A.candleStart(at0925, 36e5), day: iso(A.candleStart(at1105, 864e5)), m5: iso(A.candleStart(at1105, 3e5)) };
    A.set({ kind: 'crypto', sym: 'ETH' }); const F = A.feed;
    F.hist['1h'] = A.parseRows(FX.eth_1h_td, false); F.histAt['1h'] = Date.now();
    F.live['1h'] = FX.eth_1h_cdc.map(x => ({ t: Date.parse(x.timestamp), o: +x.open, h: +x.high, l: +x.low, c: +x.close, v: 0 })).sort((a, b) => a.t - b.t); F.ver++;
    const v = A.bars('1h'), byT = new Map(v.map(c => [c.t, c]));
    out.ethTdFirst = iso(F.hist['1h'][0].t); out.eth2100 = byT.get(Date.parse('2026-12-08T21:00:00Z')).c; out.ethKinds = v.length; out.ratio = F.lvl['1h'].k;
    return out; }, FX);
  await b.close();
  console.log(JSON.stringify(r, null, 1));
  assert.strictEqual(r.first, '2026-12-07T19:30', 'NVDA 14:30 New York = 19:30 UTC');
  assert.strictEqual(r.last, '2026-12-08T20:30', 'NVDA 15:30 New York = 20:30 UTC');
  assert.strictEqual(r.start1105, '2026-12-08T15:30', 'at 11:05 New York the hourly candle is the 10:30 one');
  assert.ok(!Number.isFinite(r.start0925), 'no stock candle before the 9:30 open');
  assert.strictEqual(r.day, '2026-12-08T00:00', 'daily stock candle dated by the New York day');
  assert.strictEqual(r.m5, '2026-12-08T16:05', '5-minute grid');
  assert.strictEqual(r.ethTdFirst, '2026-12-08T21:00', 'Twelve Data crypto times are UTC');
  assert.strictEqual(r.eth2100, 1432.08, 'Crypto.com wins where both have the candle');
  assert.ok(r.ratio > 0.998 && r.ratio < 1, 'Twelve Data ETH sits a little above Crypto.com: scaled down by ' + r.ratio);
  console.log('real-data chart tests passed');
})();
