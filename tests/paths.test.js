// Price paths: deterministic, no drift, band widths grow with the horizon, plan odds add up.
global.window = { BQ: {} }; global.BQ = window.BQ; require('../paths.js');
const assert = require('assert'), P = BQ.Paths; let s = 3, rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
const B = []; let c = 90000; for (let i = 0; i < 400; i++) { c *= 1 + (rnd() - 0.5) * 0.01; B.push({ t: i * 3600000, c }); }
const A = P.sim(B), A2 = P.sim(B); assert.deepStrictEqual(A.q, A2.q, 'same candles, same fan');
assert.ok(A.q[47].p95 - A.q[47].p5 > A.q[0].p95 - A.q[0].p5, 'fan widens');
assert.ok(Math.abs(A.q[47].p50 / A.p0 - 1) < 0.01, 'median near the start (no drift)');
const pl = P.plan(A, 1, A.p0 * 0.98, A.p0 * 1.02); assert.ok(Math.abs(pl.win + pl.loss + pl.open - 1) < 1e-9 && pl.win > 0.3 && pl.win < 0.7, 'symmetric plan near even');
console.log('paths tests passed');
