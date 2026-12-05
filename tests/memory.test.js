// Run: node tests/memory.test.js — checks agent memory scoring, trust and Obsidian notes on simulated history.
'use strict';
const assert = require('assert');
const path = require('path');
const DAY = 86400000, MIN = 60000;
const patches = {}, events = [];
globalThis.BQ = {
  cfg: { memory: { on: true } },
  U: { MIN, DAY, HOUR: 3600000, now: () => Date.now(), dayKey: t => new Date(t).toISOString().slice(0, 10).replace(/-/g, '') },
  E: { AG: {
    l5: { id: 'l5', env: '5m', name: 'Liquidity agent', role: 'Order book', dir: true },
    u5: { id: 'u5', env: '5m', name: 'Microstructure agent', role: 'Flow', dir: true },
    h5: { id: 'h5', env: '5m', name: 'Hurst agent', role: 'Persistence', dir: true },
    v5: { id: 'v5', env: '5m', name: 'Volatility agent', role: 'Vol', dir: false },
  } },
  Store: { ok: true, known: new Set(), patch: (p, i, d) => { patches[p] = d; }, get: async () => null, del: async () => {}, days: () => [] },
  Bus: { emit: (type, d) => events.push({ type, ...d }), on: () => {} },
};
// simulated ledger: l5 right 70% in Trending · High vol, coin flip elsewhere; u5 right 30% in the US session; h5 always a coin flip
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rows = [], t0 = Date.UTC(2026, 11, 1);
for (let i = 0; i < 1500; i++) {
  const t = t0 + i * 5 * MIN, up = rnd() < 0.5, rg = ['TH', 'NM', 'RL'][i % 3], hr = new Date(t).getUTCHours(), us = hr >= 13 && hr < 21;
  const side = (p) => (rnd() < p ? (up ? 1 : -1) : (up ? -1 : 1)) * 40;
  rows.push({ env: '5m', id: '5m-' + t, t0: t, st: 'done', o: rnd() < 0.1 ? 1 : up ? 0 : 2, rg,
    a: { l5: side(rg === 'TH' ? 0.7 : 0.5), u5: side(us ? 0.3 : 0.5), h5: side(0.5), v5: 50 } });
}
BQ.Ledger = { done: env => (env === '5m' ? rows : []) };
require(path.join(__dirname, '..', 'memory.js'));
const Mem = BQ.Mem; Mem.rebuild();

const l5th = Mem.record('5m', 'l5', 'rg:TH'), u5us = Mem.record('5m', 'u5', 'ss:us'), h5 = Mem.record('5m', 'h5', 'all');
console.log('l5 in TH', l5th.n, l5th.rate.toFixed(3), '×' + l5th.mult.toFixed(2));
console.log('u5 in US', u5us.n, u5us.rate.toFixed(3), '×' + u5us.mult.toFixed(2));
console.log('h5 all  ', h5.n, h5.rate.toFixed(3), '×' + h5.mult.toFixed(2));
assert(l5th.rate > 0.64 && l5th.mult > 1.2, 'skilled agent should earn trust');
assert(u5us.rate < 0.36 && u5us.mult < 0.8, 'poor agent should lose trust');
assert(Math.abs(h5.rate - 0.5) < 0.05, 'coin-flip agent stays near 50%');
assert.strictEqual(Mem.record('5m', 'v5', 'all').n, 0, 'non-directional agents are not scored');
// neutral outcomes are skipped
const neutral = rows.filter(f => f.o === 1).length; assert.strictEqual(Mem.nScored, rows.length - neutral);
// trust: regime + session combined, and switch off
const usT = Date.UTC(2026, 11, 2, 15), asiaT = Date.UTC(2026, 11, 2, 3);
assert(Mem.trust('5m', 'l5', 'TH', asiaT) > 1.1);
assert(Mem.trust('5m', 'u5', 'NM', usT) < 0.95);
assert(Math.abs(Mem.trust('5m', 'h5', 'NM', usT) - 1) < 0.15, 'coin-flip agent keeps roughly neutral trust');
BQ.cfg.memory.on = false; assert.strictEqual(Mem.trust('5m', 'l5', 'TH', asiaT), 1); BQ.cfg.memory.on = true;
// small samples never move trust
const few = { env: '5m', t0, st: 'done', o: 0, rg: 'TL', a: { h5: 40 } }; BQ.Ledger = { done: env => (env === '5m' ? rows.concat([few]) : []) }; Mem.rebuild();
assert.strictEqual(Mem.record('5m', 'h5', 'rg:TL').mult, 1);
// lessons: the two real effects are found; the coin-flip agent produces none
const ids = new Set(Mem.lessons.map(l => l.id + '|' + l.dim));
console.log('lessons:', Mem.lessons.map(l => l.txt));
assert(ids.has('l5|rg:TH') && ids.has('u5|ss:us'));
assert(!Mem.lessons.some(l => l.id === 'h5'), 'no false lesson for the coin-flip agent');
// daily summaries are persisted
assert(Object.keys(patches).some(p => p.startsWith('memory/day-')));
// Obsidian notes link agents and conditions
const v = Mem.vault(), files = Object.keys(v);
assert(files.includes('Agents/Liquidity agent.md') && files.includes('Regimes/Trending, High vol.md') && files.includes('Bitcoin Quantum.md'));
assert(v['Agents/Liquidity agent.md'].includes('[[Regimes/Trending, High vol|Trending, High vol]]'));
assert(v['Regimes/Trending, High vol.md'].includes('[[Agents/Liquidity agent|Liquidity agent]]'));
assert(!files.some(f => f.includes('Volatility agent')), 'non-directional agents get no note');
console.log('notes:', files.length, '· all memory tests passed');
// daily journal notes link agents, conditions and neighbouring days
{ const v2 = Mem.vault(), days = Object.keys(v2).filter(f => f.startsWith('Days/')).sort(), d1 = v2[days[1]];
  if (days.length < 5 || !/^Days\/\d{4}-\d\d-\d\d\.md$/.test(days[0])) throw new Error('day notes missing: ' + days);
  if (!d1.includes('[[' + days[0].slice(0, -3) + '|') || !d1.includes('[[Agents/') || !d1.includes('[[Regimes/') || !d1.includes('[[Sessions/')) throw new Error('day note not linked:\n' + d1);
  if (!Object.entries(v2).some(([f, t]) => f.startsWith('Agents/') && t.includes('## Recent days') && t.includes('[[Days/'))) throw new Error('agent notes do not link days');
  if (!v2['Bitcoin Quantum.md'].includes('[[Home]]') || !v2['Bitcoin Quantum.md'].includes('[[Days/')) throw new Error('hub does not link brain/days');
  if (process.env.SHOW) console.log(d1);
  console.log('day notes:', days.length, '· journal tests passed'); }
