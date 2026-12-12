// Planet crews: NODE_PATH=$(npm root -g) node tests/crew.test.js
// Draws every crew with a recording 2D context: no errors with empty or full data, tiny or close up, moving or still,
// nothing at all on planets under 16 px, and what the crews show follows the data (flags, crates, sleeping agents, the clock).
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const calls = [];
const g = new Proxy({}, { get(t, k) { if (k in t) return t[k]; if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop() {} });
  if (k === 'measureText') return s => ({ width: String(s).length * 6 }); return (...a) => calls.push([k, a]); }, set(t, k, v) { t[k] = v; return true; } });
const ctx = { console, Math, Date, Object, Array, Number, String, isFinite }; ctx.window = ctx; ctx.BQ = {};
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'crew.js'), 'utf8'), ctx);
const C = ctx.BQ.Crew, ids = ['agents', 'findings', 'regimes', 'sessions', 'days', 'envs', 'perf', 'reviews', 'journal'];
const empty = { s: { agents: [], envs: [] }, fs: [], count: {}, J: {}, rg: null };
const full = { s: { agents: [{ id: 'h5' }], envs: [{ env: '5m', n: 50, dirN: 40, dirAcc: 0.6 }, { env: '15m', n: 0, dirN: 0, dirAcc: NaN }] },
  fs: [{ status: 'confirmed' }, { status: 'confirmed' }, { status: 'hypothesis' }, { status: 'failed' }], count: { days: 12, reviews: 3 }, J: { ETH: {}, SOL: {} }, rg: 'TH' };
const run = (md, r, o = {}) => { calls.length = 0; for (const id of ids) C.draw(g, { id }, 400, 300, r, 123456, md, Object.assign({ sun: [0, 0], W: 800, H: 600 }, o)); return calls.length; };
for (const md of [empty, full]) for (const r of [16, 30, 120, 400]) for (const still of [false, true]) assert(run(md, r, { still, moons: [[500, 200], [300, 100]], hop: 0.5 }) > 0, 'draws ' + r);
assert.strictEqual(run(full, 15), 0, 'nothing under 16 px');
assert.strictEqual(run(full, 120, { W: 800, H: 600, sun: [0, 0] }) > 0, true);
calls.length = 0; C.draw(g, { id: 'agents' }, 5000, 300, 120, 0, full, { W: 800, H: 600 }); assert.strictEqual(calls.length, 0, 'off-screen planets are skipped');
calls.length = 0; C.draw(g, { id: 'hub' }, 400, 300, 120, 0, full, {}); assert.strictEqual(calls.length, 0, 'no crew on the centre');
// flags follow the findings: 2 confirmed + 1 hypothesis + 1 failed = more pole strokes than none
const strokes = md => { calls.length = 0; C.draw(g, { id: 'findings' }, 400, 300, 200, 0, md, { still: true }); return calls.filter(c => c[0] === 'stroke').length; };
assert(strokes(full) > strokes(empty) + 3, 'flags for findings');
// crates follow day notes; the agents sleep (text "z") only when no agent call was scored, and only when moving
const texts = (id, md, still) => { calls.length = 0; C.draw(g, { id }, 400, 300, 200, 50000, md, { still }); return calls.filter(c => c[0] === 'fillText').map(c => c[1][0]); };
assert(texts('agents', empty, false).includes('z') && !texts('agents', full, false).includes('z'), 'agents rest only when idle');
const rects = md => { calls.length = 0; C.draw(g, { id: 'days' }, 400, 300, 200, 0, md, { still: true }); return calls.filter(c => c[0] === 'fillRect').length; };
assert(rects(full) >= rects(empty) + 9, 'one crate per day note, up to 9');
assert(texts('regimes', full, true).includes('TRENDING') && texts('regimes', full, true).includes('HIGH VOL'), 'regime board');
assert(texts('perf', full, true).includes('60%'), 'scoreboard shows the hit rate');
// patrol stays between its ends and turns around
const { patrol, sessionOf } = C._t; for (let t = 0; t < 30; t += 0.37) { const p = patrol(t, 1, 2, 0.5, 1); assert(p.a >= 1 - 1e-9 && p.a <= 2 + 1e-9); }
assert.strictEqual(patrol(0.5, 1, 2, 0.5, 1).face, 1); assert.strictEqual(patrol(3.5, 1, 2, 0.5, 1).face, -1);
assert.strictEqual(sessionOf(Date.UTC(2026, 11, 11, 3)), 'asia'); assert.strictEqual(sessionOf(Date.UTC(2026, 11, 11, 15)), 'us'); assert.strictEqual(sessionOf(Date.UTC(2026, 11, 11, 22)), 'late');
assert(C.top(15) === 0 && C.top(100) > 0 && C.below('envs', 100) > 0 && C.below('agents', 100) === 0);
console.log('crew tests passed');
