// Chart trader: no look-ahead (score at i is unchanged when later candles are added) and resolve() R math.
global.window = { BQ: {} }; global.BQ = window.BQ; require('../smc.js'); require('../trader.js');
const assert = require('assert'), T = BQ.Trader; let s = 7, rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
const B = []; let c = 50000; for (let i = 0; i < 420; i++) { const o = c; c *= 1 + (rnd() - 0.5) * 0.02; B.push({ t: i * 14400000, o, h: Math.max(o, c) * (1 + rnd() * 0.004), l: Math.min(o, c) * (1 - rnd() * 0.004), c, v: 1 }); }
const a = T.run(B.slice(0, 350), 300), b = T.run(B, 300).filter(p => p.i < 350);
assert.deepStrictEqual(a.map(p => [p.score, p.side]), b.map(p => [p.score, p.side]), 'score changed when future candles were added');
const P = { i: 0, side: 1, entry: 100, stop: 90, t1: 110, t2: 120 }, mk = (h, l, cl) => ({ h, l, c: cl });
assert.ok(Math.abs(T.resolve([mk(100, 100, 100), mk(105, 89, 95)], P).r - (-1 - 0.0006 * 10)) < 1e-9, 'stop');
assert.ok(Math.abs(T.resolve([mk(100, 100, 100), mk(111, 99, 110), mk(121, 101, 120)], P).r - (1.5 - 0.006)) < 1e-9, 'both targets');
assert.ok(Math.abs(T.resolve([mk(100, 100, 100), mk(111, 99, 110), mk(109, 99, 100)], P).r - (0.5 - 0.006)) < 1e-9, 'T1 then stop at entry');
console.log('trader tests passed');
