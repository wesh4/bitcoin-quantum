// Ultra Chart engine: a stop on every trade, a gap through the stop fills at the open, one trade at a time, scorecard adds up.
global.window = { BQ: {} }; global.BQ = window.BQ; require('../ultra.js');
const assert = require('assert'), U = BQ.Ultra, D = 864e5;

// 80 days of steady gains, then a gap far below the stop.
const B = []; let p = 100;
for (let i = 0; i < 80; i++) { p *= 1.01; B.push({ t: i * D, o: p / 1.005, h: p * 1.004, l: p / 1.01, c: p }); }
B.push({ t: 80 * D, o: p * 0.5, h: p * 0.51, l: p * 0.48, c: p * 0.49 });
const A = U.replay(B, 'sma50');
assert.strictEqual(A.trades.length, 1, 'one trade');
const T = A.trades[0];
assert.strictEqual(T.why, 'stop');
assert.strictEqual(T.p1, B[80].o, 'a gap through the stop fills at the open');
assert.ok(T.p1 < T.stop && T.stop < T.p0, 'stop below the entry');

// A seeded random walk: every rule keeps the invariants, and the same candles give the same answer.
let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, W = []; let q = 30000;
for (let i = 0; i < 900; i++) { const o = q; q *= Math.exp((rnd() - 0.48) * 0.06); W.push({ t: i * D, o, h: Math.max(o, q) * (1 + rnd() * 0.02), l: Math.min(o, q) * (1 - rnd() * 0.02), c: q }); }
for (const r of U.rules) {
  const X = U.replay(W, r.id), Y = U.replay(W, r.id);
  assert.deepStrictEqual(X.card, Y.card, r.id + ': deterministic');
  X.trades.forEach((x, i) => {
    assert.ok(x.stop < x.p0 && x.size > 0 && x.size <= 1, r.id + ': stop below entry, size within the account');
    if (x.why === 'stop') assert.ok(x.p1 <= x.stop, r.id + ': stopped at or below the stop');
    if (i) assert.ok(x.t0 > X.trades[i - 1].t1, r.id + ': one trade at a time');
  });
  if (X.trades.length) assert.strictEqual(X.card.worst, Math.min(...X.trades.map(x => x.ret)), r.id + ': worst trade');
  assert.ok(X.card.win >= 0 && X.card.win <= 1 && X.card.dd >= 0 && X.card.dd < 1, r.id + ': card in range');
}
assert.ok(U.search.funnel.every((f, i, a) => !i || (f[1] <= a[i - 1][1] && f[2] <= a[i - 1][2])), 'funnel only shrinks');
console.log('ultra tests passed');
