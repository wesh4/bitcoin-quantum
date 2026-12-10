// Autopilot + Research Lab: NODE_PATH=$(npm root -g) node tests/auto.test.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const docs = {}, DAY = 864e5, dayKey = t => new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
const ctx = { console, Math, JSON, Date, Object, Set, Map, Array, isFinite, Promise, setInterval: () => 0 };
ctx.window = ctx;
const AG = {}; const ag = (id, env, dir = true) => AG[id] = { id, env, dir, name: 'Agent ' + id };
['a1', 'a2', 'a3', 'a4', 'a5'].forEach(id => ag(id, '15m')); ag('m1', '15m', false); ['d1', 'd2'].forEach(id => ag(id, 'day')); ['f1', 'f2'].forEach(id => ag(id, '5m'));
const rows = { '5m': [], '15m': [], day: [] }, memDays = {};
ctx.BQ = { U: { sleep: () => Promise.resolve(), dayKey }, E: { AG }, Ledger: { done: env => rows[env] },
  Mem: { days: memDays, at: 0, dimName: d => d },
  Store: { state: 'ok', ok: true, known: new Set(), days: (n, from) => { const out = [], t = Math.floor((from || Date.now()) / DAY) * DAY; for (let i = 0; i < n; i++) out.push(dayKey(t - i * DAY)); return out; },
    get: async k => docs[k] || null, patch: async (k, m, d) => { docs[k] = Object.assign({}, docs[k], d); } } };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'auto.js'), 'utf8'), ctx);
const A = ctx.BQ.Auto, L = A.lab, near = (a, b) => assert(Math.abs(a - b) < 1e-9, a + ' ≠ ' + b);
const setMem = recs => { for (const k in memDays) delete memDays[k]; const d = dayKey(Date.now()); memDays[d] = { n: 1, c: recs }; };
(async () => {
  await new Promise(r => setImmediate(r));
  assert.strictEqual(A.w('15m', 'a1'), 1); assert.strictEqual(A.param('fr15', 'th', 0.05), 0.05);   // nothing learned: no change

  // bench: a 15m agent right 35 of 100 over 14 days (−3 SE) is benched; day agents and non-directional agents never are
  setMem({ '15m|a1|all': [100, 35], '15m|a2|all': [100, 50], 'day|d1|all': [200, 40], '15m|m1|all': [200, 40] });
  A.run();
  assert(A.benched('a1') && !A.benched('a2') && !A.benched('d1') && !A.benched('m1')); assert.strictEqual(A.w('15m', 'a1'), 0);
  assert(/benched/.test(L.log[L.log.length - 1].txt)); assert(docs['auto/lab'].bench.length === 1 && docs['auto/lab'].bench[0].id === 'a1');
  // stays benched at −2 SE (hysteresis), comes back above −1.5 SE
  setMem({ '15m|a1|all': [100, 40] }); A.run(); assert(A.benched('a1'));
  setMem({ '15m|a1|all': [100, 46] }); A.run(); assert(!A.benched('a1')); assert(/un-benched/.test(L.log[L.log.length - 1].txt));
  // never more than half of a group (5 directional 15m agents → at most 2)
  setMem({ '15m|a1|all': [100, 30], '15m|a2|all': [100, 30], '15m|a3|all': [100, 30] }); A.run();
  assert(!A.benched('a1') && !A.benched('a2') && !A.benched('a3'));
  assert(A.active().some(x => /over half/.test(x.what)));
  setMem({ '15m|a1|all': [100, 30], '15m|a2|all': [100, 30] }); A.run(); assert(A.benched('a1') && A.benched('a2'));
  // owner undo locks it for 7 days; allow again lifts it; master switch; undo all
  A.undo('a:a1'); assert(!A.benched('a1') && A.benched('a2')); assert(docs['auto/owner'].locks['a:a1'] > Date.now() + 6 * DAY);
  A.allowAgain('a:a1'); assert(A.benched('a1'));
  A.setOff(true); assert.strictEqual(A.w('15m', 'a1'), 1); assert.strictEqual(docs['auto/owner'].off, true);
  A.setOff(false); assert(A.benched('a1'));
  A.undoAll(); assert(!A.benched('a1') && !A.benched('a2'));
  A.own.locks = {}; setMem({}); A.run(); assert(!A.benched('a1'));

  // params from the daily strategy test: ×0.5–×2 of the default
  docs['auto/policy'] = { params: { fr15: { th: 0.5, n: 10 } } }; await A.load();
  near(A.param('fr15', 'th', 0.05), 0.1); assert.strictEqual(A.param('fr15', 'n', 70), 35);

  // patterns, walk-forward: a5 is right 80% on weekdays in the first days, then judged only on later days
  const mk = (t0, a5, up) => ({ st: 'done', env: '15m', t0, o: up ? 0 : 2, dirHit: true, late: false, ag: 3, sg: 0.003, rg: 'NM', a: { a5 } });
  let day0 = Date.UTC(2026, 10, 2);   // a Monday
  const fill = (d, n, rate) => { for (let i = 0; i < n; i++) rows['15m'].push(mk(day0 + d * DAY + i * 9e5, i < n * rate ? 50 : -50, true)); };
  fill(0, 60, 0.8);                                     // forms the pattern (60 calls, 80%)
  A.run(); let f = L.found.find(x => x.k === '15m|a5|wk:wd');
  assert(f && f.st === 'hypothesis' && f.s === 1, 'pattern forms'); assert(/New pattern/.test(L.log.map(x => x.txt).join('\n')));
  fill(1, 40, 0.75);                                    // later day agrees → confirmed
  A.run(); f = L.found.find(x => x.k === '15m|a5|wk:wd'); assert.strictEqual(f.st, 'confirmed');
  assert(/CONFIRMED/.test(L.log[L.log.length - 1].txt) || L.log.some(x => /CONFIRMED/.test(x.txt)));
  // a confirmed weekday pattern nudges trust ×1.15 on weekdays only, inside 0.5–1.5
  const wd = Date.UTC(2026, 11, 9), we = Date.UTC(2026, 11, 12);
  near(A.w('15m', 'a5', wd), 1.15); near(A.w('15m', 'a5', we), 1); near(A.trust(1.4, '15m', 'a5', wd), 1.5);
  // a pattern that fails on later days
  rows['15m'] = []; L.days = {}; L.st = {}; day0 = Date.UTC(2026, 10, 9);
  fill(0, 60, 0.8); fill(1, 60, 0.3); A.run(); f = L.found.find(x => x.k === '15m|a5|wk:wd'); assert.strictEqual(f.st, 'failed'); near(A.w('15m', 'a5', wd), 1);
  // ensemble record and crowd mood
  assert(L.days[dayKey(day0)]['15m|ens|all'][0] === 60);
  A.feed = { at: Date.now(), sn: { label: 'bull' } }; assert.strictEqual(A.snNow(), 'bull');
  A.feed = { at: Date.now() - 4 * 3600e3, sn: { label: 'bull' } }; assert.strictEqual(A.snNow(), null);
  // digest is compact JSON
  const dg = A.digest(), sz = JSON.stringify(dg).length; assert(sz < 20000 && Array.isArray(dg.found) && dg.rec['15m|a1']);
  console.log('auto tests passed (digest ' + sz + ' bytes)');
})().catch(e => { console.error(e); process.exit(1); });
