// Early learning (shadow): ramps from 15 forecasts, capped, equals the normal rule past the bar; scoreboard counts.
global.window = { BQ: { U: { now: () => Date.now(), dayKey: t => new Date(t).toISOString().slice(0, 10).replace(/-/g, '') }, cfg: { paper: { '5m': { conf: 40, edge: 0.06 } } } } }; global.BQ = window.BQ;
const assert = require('assert'); const src = require('fs').readFileSync(__dirname + '/../memory.js', 'utf8');
const m = src.match(/const NEARLY = 15;[\s\S]*?\n const multOf|const NEARLY = 15;[\s\S]*?const multOf = \(v, zMin = ZSIG\) => \(.*?\);/)[0];
const PRIOR = 20, NMIN = 30, ZSIG = 3, ZALL = 2.5, ZHYP = 2; const shrunk = v => (v[1] + PRIOR / 2) / (v[0] + PRIOR), zOf = v => (v[0] ? (v[1] / v[0] - 0.5) / Math.sqrt(0.25 / v[0]) : 0);
const { multEarly, multOf } = new Function('PRIOR', 'NMIN', 'ZSIG', 'ZALL', 'ZHYP', 'shrunk', 'zOf', m + '\nreturn { multEarly, multOf };')(PRIOR, NMIN, ZSIG, ZALL, ZHYP, shrunk, zOf);
assert.strictEqual(multEarly([10, 10]), 1, 'nothing under 15');
assert.strictEqual(multEarly([15, 9]), 1, 'weak evidence: no nudge');
const a = multEarly([15, 13]); assert.ok(a > 1 && a <= 1.15 + 1e-9, 'strong at 15: small nudge ≤ 15% (' + a + ')');
const b = multEarly([25, 20]); assert.ok(b > a && b <= 1.30 + 1e-9, 'grows with evidence ≤ 30%');
const c = multEarly([25, 5]); assert.ok(c < 1 && c >= 0.70 - 1e-9, 'works downward too');
assert.strictEqual(multEarly([40, 34]), multOf([40, 34]), 'past the bar = normal rule');
assert.strictEqual(multOf([20, 18]), 1, 'normal rule unchanged under 30');
console.log('early-learning tests passed', a.toFixed(3), b.toFixed(3), c.toFixed(3));
