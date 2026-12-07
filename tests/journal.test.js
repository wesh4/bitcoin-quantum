// Market journal: one read per 6-hour slot, graded 24h later against the real close; notes for Obsidian.
const assert = require('assert'); const saved = {};
global.document = { hidden: false }; global.setInterval = () => 0; global.localStorage = { getItem() {}, setItem() {} };
global.window = { BQ: { U: { now: () => Date.now(), fin: Number.isFinite, payload: x => x, find: () => null }, Bus: { emit() {} }, Store: { ok: true, patch: (p, i, o) => { saved[p] = o; }, get: async () => null } } };
global.BQ = window.BQ; require('../smc.js'); require('../trader.js'); require('../paths.js'); require('../asset.js');
const A = BQ.Asset, J = A.journal, H = 3600000; J.doc = { m: {} };
let s = 5, rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, c = 3000; const h1 = [];
for (let i = 0; i < 400; i++) { const o = c; c *= 1 + (rnd() - 0.5) * 0.01; h1.push({ t: Date.UTC(2026, 10, 1) + i * H, o, h: Math.max(o, c) * 1.002, l: Math.min(o, c) * 0.998, c, v: 1 }); }
const h4 = []; for (let i = 0; i + 4 <= h1.length; i += 4) { const g = h1.slice(i, i + 4); h4.push({ t: g[0].t, o: g[0].o, h: Math.max(...g.map(x => x.h)), l: Math.min(...g.map(x => x.l)), c: g[3].c, v: 4 }); }
const upTo = n => [h1.slice(0, n), h4.filter(b => b.t + 4 * H <= h1[n - 1].t + H)];
J.record('ETH', 'Ethereum', 'crypto', ...upTo(301)); J.record('ETH', 'Ethereum', 'crypto', ...upTo(302));   // same 6-hour slot
assert.strictEqual(J.doc.m.ETH.e.length, 1, 'one read per 6-hour slot');
const e0 = J.doc.m.ETH.e[0]; assert.ok(e0.px && e0.st && Number.isFinite(e0.lo) && e0.hi > e0.lo, 'read has price, structure and range');
for (let n = 306; n <= 340; n += 6) J.record('ETH', 'Ethereum', 'crypto', ...upTo(n));
const g = J.doc.m.ETH.e.filter(e => e.got != null); assert.ok(g.length >= 1, 'graded after 24h');
assert.strictEqual(g[0].got, h1.find(b => b.t === e0.t + 24 * H).c, 'graded on the close 24h later');
assert.ok(saved['assets/journal'], 'saved to the database');
const notes = A.journalNotes(); assert.ok(notes['Performance/Market - Ethereum (ETH).md'].includes('Price Paths 24h 90% range held'), 'note written');
assert.ok(/^Performance\/[A-Za-z0-9 .,'()&_\-]+\.md$/.test('Performance/Market - Ethereum (ETH).md') && notes['Performance/Markets.md'], 'hub note, safe names');
console.log('journal tests passed', J.doc.m.ETH.e.length, 'reads,', g.length, 'graded');
