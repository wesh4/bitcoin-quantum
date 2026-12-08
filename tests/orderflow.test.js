// Order flow: Spike Guard rule (on at 3× ATR, off under 1.5× ATR), window blocking, value area, level merging.
const assert = require('assert'); const MIN = 60000; let now = Date.UTC(2026, 11, 8, 12);
global.localStorage = { getItem() { return null; }, setItem() {} }; global.setInterval = () => 0;
global.window = { BQ: { U: { now: () => now, fin: Number.isFinite, usd: x => '$' + x }, Bus: { emit() {} }, M: { trades: [] }, S: {}, Store: null } }; global.BQ = window.BQ;
require('../orderflow.js'); const OF = BQ.OF;
const mk = (n, f) => { const B = []; let c = 50000; for (let i = 0; i < n; i++) { const r = f(i); B.push({ t: now - (n - i) * MIN, o: c, h: c + r / 2, l: c - r / 2, c, v: 10 }); } return B; };
let B = mk(80, () => 20); assert.strictEqual(OF.spikeOf(B).on, false, 'calm: off');
B = mk(80, i => i === 75 ? 200 : 20); let s = OF.spikeOf(B); assert.ok(s.minutes.length === 1, 'one spike minute'); assert.strictEqual(s.on, false, 'next calm minute (< 1.5× ATR) lifts the guard');
B = mk(80, i => i >= 75 ? 200 : 20); s = OF.spikeOf(B); assert.strictEqual(s.on, true, 'still wild: on');
BQ.S.m1 = () => mk(80, i => i === 77 ? 200 : 20); assert.strictEqual(OF.blocked('5m', now), true, 'window after a spike is blocked');
BQ.S.m1 = () => mk(80, () => 20); now += 20000; assert.strictEqual(OF.blocked('5m', now), false, 'calm: not blocked');
const P = OF.profile(mk(100, () => 10).map((b, i) => ({ ...b, c: 100 + (i % 10), v: i % 10 === 5 ? 50 : 1 }))); assert.ok(Math.abs(P.poc - 105) < 0.2 && P.val <= 105 && P.vah >= 105, 'value area around the heavy price');
console.log('orderflow tests passed');
