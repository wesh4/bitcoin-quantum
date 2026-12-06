// Order-flow wall tracking: a wall that vanishes before price reaches it is "pulled"; one price trades through is "filled".
const assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const events = [], subs = [];
const BQ = { U: { MIN: 60000 }, M: { book: null, trades: [] }, S: { m1: () => [] },
  Bus: { on: f => subs.push(f), emit: (type, d) => events.push({ type, ...d }) } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'flow.js'), 'utf8'), { window: { BQ }, console });
const lv = (from, step, n, big) => Array.from({ length: n }, (_, i) => { const p = from + step * i; return [p, big && big[p] !== undefined ? big[p] : 0.5]; });
let t = 1e12;
function book(bigBid, bigAsk, mid = 60000) {
  t += 2000; BQ.M.book = { t, mid, bids: lv(mid - 5, -5, 50, bigBid), asks: lv(mid + 5, 5, 50, bigAsk) };
  subs.forEach(f => f({ type: 'feed', key: 'book' }));
}
// a 20 BTC bid wall at 59,900 stands for 30 s, then disappears while price stays at 60,000 -> pulled
for (let i = 0; i < 15; i++) book({ 59900: 20 }, {});
assert.strictEqual(BQ.Flow.biggest()[0].p, 59900, 'wall found');
BQ.M.trades = [{ t: t - 1000, p: 60000, q: 0.1, s: 1 }];
book({}, {});
assert.strictEqual(BQ.Flow.events[0].kind, 'pulled', 'vanished before price got there: pulled');
assert(events.some(e => e.type === 'flow.wall' && /pulled/.test(e.txt)), 'announced on the bus');
// an ask wall at 60,100 is eaten: price trades up through it -> traded through
for (let i = 0; i < 15; i++) book({}, { 60100: 25 });
BQ.M.trades.push({ t, p: 60105, q: 3, s: 1 });
book({}, {}, 60110);
assert.strictEqual(BQ.Flow.events[0].kind, 'filled', 'price reached it: traded through');
// a wall that only flickers (under 10 s) is ignored
const n = BQ.Flow.events.length; book({ 59800: 30 }, {}); book({ 59800: 30 }, {}); book({}, {});
assert.strictEqual(BQ.Flow.events.length, n, 'flicker ignored');
console.log('flow tests passed');
