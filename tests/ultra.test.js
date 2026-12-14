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
assert.ok(U.rules.every(r => r.when && r.when.includes('{u}')), 'every rule says when it buys');

// Trend gauge and crash filter: risk-on while rising, risk-off once the 30-day return turns negative, one open stretch at the end.
const Dd = []; let v = 100;
for (let i = 0; i < 240; i++) { v *= i < 200 ? 1.01 : 0.97; Dd.push({ t: i * D, o: v, h: v, l: v, c: v }); }
const G0 = U.gauge(Dd.slice(0, 200)), G1 = U.gauge(Dd);
assert.ok(G0.above50 && G0.off === false && G0.rising200 === null, 'rising: above the 50-day, risk-on, 200-day needs 220 days');
assert.ok(!G1.above50 && G1.off && G1.rising200 === true, 'after the drop: below the 50-day, risk-off, 200-day still rising');
const Z = U.offZones(Dd);
assert.strictEqual(Z.length, 1, 'one risk-off stretch');
assert.ok(Z[0].t0 > 200 * D && Z[0].t0 <= 215 * D && Z[0].t1 === 240 * D, 'it starts after the turn and runs past the last candle');
assert.strictEqual(U.gauge(Dd.slice(0, 20)).above50, undefined, 'too few candles: no gauge');

// Marks and lines: one entry per trade, one exit per closed trade, lines only for an open trade.
const X = U.replay(W, 'sma50'), mk = U.marks(X, 1000);
assert.strictEqual(mk.filter(m => m.text === 'In').length, X.trades.length, 'an entry mark per trade');
assert.strictEqual(mk.length - X.trades.length, X.trades.filter(x => x.why !== 'open').length, 'an exit mark per closed trade');
assert.ok(mk.every(m => Number.isInteger(m.time)), 'marks use whole seconds');
assert.strictEqual(U.lines(A).length, 0, 'no lines once stopped out');
const open = U.replay(B.slice(0, 80), 'sma50');
assert.ok(open.trades[0].why === 'open' && U.lines(open).length === 2 && U.lines(open)[1].p === open.trades[0].stop, 'an open trade shows its entry and stop');
console.log('ultra tests passed');
