// Solar-system brain: panels are built only from real data (empty state says so), moons come from scored agents,
// labels count notes per folder, and zoom/focus keep the chosen planet on screen.
const assert = require('assert');
const now = Date.now(), iso = t => new Date(t).toISOString();
const notes = [
  { p: 'Bitcoin Quantum', title: 'Bitcoin Quantum', updated: iso(now) },
  { p: 'Agents/Mean-revert', title: 'Mean-revert', updated: iso(now - 600e3) },
  { p: 'Agents/Momentum', title: 'Momentum', updated: iso(now - 86400e3) },
  { p: 'Findings/F1', title: 'F1', updated: iso(now - 86400e3) },
  { p: 'Performance/Market - Ethereum (ETH)', title: 'Ethereum', updated: iso(now - 86400e3) },
  { p: 'Performance/Learning Pipeline', title: 'Learning Pipeline', updated: iso(now - 86400e3) },
];
const agents = [{ env: '5m', id: 'h5', name: 'Mean-revert', n: 40, hit: 30, rate: 0.75, z: 3.16, verdict: 'clearly better than a coin flip' },
  { env: '15m', id: 'mo', name: 'Momentum', n: 12, hit: 4, rate: 0.33, z: -1.15, verdict: 'too few calls to tell (12 of 30)' }];
global.window = { BQ: {
  U: { dur: ms => Math.round(ms / 60000) + ' min', now: () => now },
  KB: { all: () => notes },
  Mem: { findings: [{ id: 'h5', env: '5m', status: 'confirmed' }, { id: 'mo', env: '15m', status: 'failed' }, { id: 'x', env: 'day', status: 'hypothesis' }],
    nScored: 812, days: { 20261208: { n: 20, c: { '5m|h5|all': [10, 7], '5m|h5|rg:up': [4, 3] } } }, dimName: d => d, _t: { session: () => 'us' }, shadow: () => ({ '5m': { n: 40 } }) },
  Brain: { summary: () => ({ label: 'the last 24 hours', agents, changes: [{ t: now, f: { name: 'Mean-revert', cond: 'US session' }, from: 'hypothesis', to: 'confirmed' }], formed: [], conds: [{ dim: 'ss:us', name: 'US session', n: 9 }], envs: [{ name: '5-Minute Market', n: 20, skill: 0.04, dirAcc: 0.55 }], lines: ['Twenty forecasts resolved.'] }),
    graph: { nodes: [], build() {}, stats: () => ({ notes: 6, links: 5 }) } },
  Asset: { journal: { doc: { m: { ETH: { name: 'Ethereum', e: [{ got: 10, lo: 9, hi: 11 }, { got: null }] } } } } },
} };
global.BQ = window.BQ; global.Image = class { constructor() { this.complete = false; } };
require('../solar.js');
const S = BQ.Solar, md = S.model(true);
assert.strictEqual(md.count.agents, 2, 'agent notes counted');
assert.strictEqual(md.count.journal, 1, 'market notes go to the journal planet');
assert.strictEqual(md.count.perf, 1, 'other Performance notes stay on Scoreboards');
assert.ok(md.nb.act.Agents === 1 && !md.nb.act.Findings, 'activity = notes changed in the last hour');
assert.strictEqual(md.moons.length, 2, 'one moon per agent with calls');
assert.deepStrictEqual(md.sparks, ['confirmed'], 'sparks = findings judged in the period');
const fp = S.panelHTML('findings'); assert.ok(/Confirmed[\s\S]*>1</.test(fp) && /Failed[\s\S]*>1</.test(fp), 'finding counts');
const ap = S.panelHTML('agents'); assert.ok(ap.includes('Mean-revert') && ap.includes('75%') && ap.includes('class="u"'), 'agents table marks clearly-better agent');
const mp = S.panelHTML('moon:5m|h5'); assert.ok(mp.includes('1 confirmed'), 'moon panel shows its findings');
const dp = S.panelHTML('days'); assert.ok(dp.includes('70% of 10'), 'day record from the |all cells only');
const jp = S.panelHTML('journal'); assert.ok(jp.includes('1 of 1'), 'journal grades');
assert.ok(S.panelHTML('hub').includes('812'), 'hub shows scored forecasts');
assert.ok(!/undefined|NaN/.test([fp, ap, mp, dp, jp, S.panelHTML('regimes'), S.panelHTML('sessions'), S.panelHTML('envs'), S.panelHTML('perf'), S.panelHTML('reviews')].join('')), 'no undefined/NaN in any panel');
// camera: focusing a planet puts it inside the visible area
Object.assign(S, { W: 1200, H: 700 }); for (const p of S.P) { const c = S.focus(p.id); S.cam = c; const [x, y] = S.toScr(p.x, p.y); assert.ok(x > 0 && x < S.W - 360 && y > 0 && y < S.H, p.id + ' on screen'); }
Object.assign(S, { W: 380, H: 560 }); const c = S.focus('findings'); S.cam = c; const [x, y] = S.toScr(268.5, 96.5); assert.ok(y < 560 * 0.5, 'phone: planet above the bottom sheet');
const h = S.home(); assert.ok(h.z > 0.2 && h.z < 1, 'phone overview fits');
console.log('solar tests passed');
