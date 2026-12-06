// smc.js must reproduce joshyattridge/smart-money-concepts (Python) on the same candles.
// Reference made with the Python library on 4 days of BTC 15-minute candles, swing length 10, with its forced
// first/last-candle swings removed (the port leaves those out on purpose; see smc.js).
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const win = {}; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'smc.js'), 'utf8'), { window: win });
const S = win.SMC, { B, ref } = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'smc-case.json')));
const near = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) <= Math.abs(b[i]) * 1e-6 + 1e-6);
const sw = S.swings(B, 10), bc = S.bosChoch(B, sw), ob = S.ob(B, sw), fv = S.fvg(B), lq = S.liquidity(B, sw);
const got = { swings: sw.map(s => s.i), bos: bc.filter(e => e.bos).map(e => e.i), choch: bc.filter(e => e.choch).map(e => e.i), bclevel: bc.map(e => e.level),
  ob: ob.map(o => o.i), obtop: ob.map(o => o.top), fvg: fv.map(g => g.i), fvgmit: fv.map(g => g.mit), liq: lq.map(q => q.i), liqlevel: lq.map(q => q.level), swept: lq.map(q => q.swept) };
for (const k in ref) assert(near(got[k], ref[k]), k + ' differs from the Python library');
// no hindsight: nothing is reported before the candle that confirmed it
const R = S.read(B, 10); for (const s of R.swings) assert(s.known >= s.i + 10); for (const e of R.log) assert(e.k < B.length);
console.log('smc tests passed (' + Object.keys(ref).length + ' outputs match the Python library)');
