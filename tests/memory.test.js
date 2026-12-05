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
// merged buckets: the overall record sets trust (at 2.5 SE) when no condition record qualifies; a qualifying condition overrides it
{
  const keep = [Mem.cells, Mem.trustTab], T = Mem._t, cells = { '5m|d5|all': [100, 63], '5m|d5|ss:us': [40, 26], '5m|x5|all': [100, 63], '5m|x5|rg:NM': [60, 15], '5m|q5|all': [100, 58] };
  Mem.cells = cells; Mem.trustTab = {}; for (const k in cells) Mem.trustTab[k] = T.multOf(cells[k], k.endsWith('|all') ? T.ZALL : T.ZSIG);
  assert(T.zOf(cells['5m|d5|all']) > T.ZALL && T.zOf(cells['5m|d5|all']) < T.ZSIG, 'test record sits between the two bars');
  assert(Mem.trust('5m', 'd5', 'TL', usT) > 1.1, 'overall record (2.6 SE) moves trust when the US-session record (1.9 SE) cannot');
  assert(Mem.trust('5m', 'x5', 'NM', usT) < 0.9, 'a clearly weak condition record overrides a good overall record');
  assert(Mem.trust('5m', 'x5', 'TL', usT) > 1.1, '…but only in that condition');
  assert.strictEqual(Mem.trust('5m', 'q5', 'TL', usT), 1, 'overall record under 2.5 SE leaves trust alone');
  [Mem.cells, Mem.trustTab] = keep;
}
// historical seed (Engine Tournament): counts toward records and trust, forms a hypothesis, and only later live days judge it
{
  const keepDays = Mem.days, keepSeed = Mem.seed, keepL = BQ.Ledger, T = Mem._t;
  Mem.seed = null; Mem.days = {}; Mem.rebuild(); const nNoSeed = Mem.nScored;
  Mem.seed = { c: { '5m|fr5|all': [6000, 3200], '5m|fr5|ss:us': [2000, 1090] } };
  Mem.days = {}; Mem.rebuild();
  const nBefore = Mem.nScored - nNoSeed;
  assert(Mem.record('5m', 'fr5', 'all').n === 6000 && Mem.trust('5m', 'fr5', 'TL', usT) > 1.05, 'seed reaches records and trust');
  assert.strictEqual(nBefore, 0, 'seed calls are not counted as forecasts scored');
  let f = Mem.findings.find(x => x.key === '5m|fr5|ss:us');
  assert(f && f.status === 'hypothesis' && f.day === '00000000' && f.oos[0] === 0, 'seed forms a hypothesis, not a confirmed finding');
  Mem.days = {}; BQ.Ledger = { done: () => [] }; Mem.days = { 20261206: { n: 60, c: { '5m|fr5|ss:us': [60, 40] } } }; Mem.rebuild();
  f = Mem.findings.find(x => x.key === '5m|fr5|ss:us');
  assert(f.status === 'confirmed' && f.oos[0] === 60, 'later live days confirm it');
  Mem.days = { 20261206: { n: 60, c: { '5m|fr5|ss:us': [60, 25] } } }; Mem.rebuild();
  assert.strictEqual(Mem.findings.find(x => x.key === '5m|fr5|ss:us').status, 'failed', '…or reject it');
  const note = Mem.vault()['Findings/' + Object.keys(Mem.vault()).find(k => k.startsWith('Findings/') && k.includes('fr5')).slice(9)];
  assert(/Engine Tournament \(historical/.test(note || ''), 'finding note says where the evidence came from');
  BQ.Ledger = keepL; Mem.days = keepDays; Mem.seed = keepSeed; Mem.rebuild();
  console.log('seed tests passed');
}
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
assert(v['Agents/Liquidity agent.md'].includes('[[Regimes/Trending, High vol\\|Trending, High vol]]'));
assert(v['Regimes/Trending, High vol.md'].includes('[[Agents/Liquidity agent\\|Liquidity agent]]'));
// the hub links every condition, including ones with no forecasts yet, so the graph shows the whole map
{ const d = Mem.dims(), hub = v['Bitcoin Quantum.md'], cf = Object.keys(v).filter(f => /^(Regimes|Sessions)\//.test(f));
  assert(cf.length === d.rg.length + d.ss.length && cf.every(f => hub.includes('[[' + f.slice(0, -3) + '|')), 'hub misses a condition'); }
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
// findings: formed on earlier days, judged only on later days
{ const F = Mem.findings, by = (id, dim) => F.find(f => f.id === id && f.dim === dim);
  const l5 = by('l5', 'rg:TH'), u5 = by('u5', 'ss:us');
  if (!l5 || l5.status !== 'confirmed' || !l5.strong || !(l5.oos[0] >= 30)) throw new Error('l5 in Trending·High vol should be a confirmed strength: ' + JSON.stringify(l5));
  if (!u5 || u5.status !== 'confirmed' || u5.strong) throw new Error('u5 in US session should be a confirmed weakness: ' + JSON.stringify(u5));
  if (F.some(f => f.id === 'h5' && f.status === 'confirmed')) throw new Error('coin-flip agent h5 must not have a confirmed finding');
  for (const f of F) { const later = Object.keys(Mem.days).filter(d => d > f.day); let n = 0; for (const d of later) { const v = Mem.days[d].c[f.key]; if (v) n += v[0]; } if (n !== f.oos[0]) throw new Error('out-of-sample count uses days not after formation: ' + f.key); }
  // a finding formed today has no later data, so it can only be a hypothesis
  const save = Mem.days; Mem.days = { [Object.keys(save).sort()[0]]: save[Object.keys(save).sort()[0]] }; Mem.findFindings();
  if (Mem.findings.some(f => f.status !== 'hypothesis')) throw new Error('single-day findings must stay hypotheses'); Mem.days = save; Mem.findFindings();
  // one forecast cannot create a finding
  const one = { n: 1, c: { '5m|x5|rg:NL': [1, 1] } }; Mem.days['20991231'] = one; Mem.findFindings(); if (Mem.findings.some(f => f.id === 'x5')) throw new Error('one forecast created a finding'); delete Mem.days['20991231']; Mem.findFindings();
  const v3 = Mem.vault(), fn = Object.keys(v3).filter(f => f.startsWith('Findings/'));
  const note = v3[fn.find(f => f.includes('Liquidity agent'))];
  for (const field of ['status: confirmed', 'agent:', 'horizon:', 'formed:', 'tested_out_of_sample: true', 'Research question', 'Data source', 'Method', 'out of sample', '[[Agents/Liquidity agent']) if (!note.includes(field)) throw new Error('finding note missing ' + field + '\n' + note);
  if (!v3['Bitcoin Quantum.md'].includes('### Confirmed') || !v3['Agents/Liquidity agent.md'].includes('## Findings')) throw new Error('findings not linked from hub/agent');
  console.log('findings:', F.map(f => f.id + ' ' + f.cond + ' ' + f.status).join(' | '));
  if (process.env.SHOW) console.log(note);
  console.log('finding tests passed'); }
// write path: generated notes go through tools/sync_vault.py into a vault; hostile entries are refused; owner notes untouched
{ const fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bqvault-')), vault = path.join(dir, 'vault'), exp = path.join(dir, 'export.txt');
  fs.mkdirSync(path.join(vault, 'wiki'), { recursive: true }); fs.writeFileSync(path.join(vault, 'wiki/Home.md'), '# my own note\n');
  const notes = Object.assign({}, Mem.vault(), { 'wiki/Home.md': '# overwritten', '../escape.md': 'x', 'Agents/Bad.md': '<script>alert(1)</script>', 'Findings/Broken.md': '---\ntags: [x]\nno end', 'Agents/.hidden.md': 'x' });
  fs.writeFileSync(exp, 'notice line\n' + JSON.stringify({ data: { n: Mem.nScored, notes } }) + '\n');
  const out = execFileSync('python3', ['-I', path.join(__dirname, '..', 'tools', 'sync_vault.py'), exp, vault], { encoding: 'utf8' });
  const has = p => fs.existsSync(path.join(vault, p));
  assert(has('Bitcoin Quantum.md') && has('Agents/Liquidity agent.md') && has('Findings') && fs.readdirSync(path.join(vault, 'Findings')).length === Mem.findings.length, 'notes not written: ' + out);
  assert(fs.readFileSync(path.join(vault, 'wiki/Home.md'), 'utf8') === '# my own note\n', 'owner note was overwritten');
  assert(!has('../escape.md') && !has('Agents/Bad.md') && !has('Findings/Broken.md') && !has('Agents/.hidden.md'), 'hostile note written');
  assert(/5 skipped/.test(out), 'expected 5 skipped: ' + out);
  const again = execFileSync('python3', ['-I', path.join(__dirname, '..', 'tools', 'sync_vault.py'), exp, vault], { encoding: 'utf8' });
  console.log('sync:', out.trim().split(':')[0], '| second run:', again.trim().split(':')[0]);
  fs.rmSync(dir, { recursive: true }); console.log('sync tests passed'); }
// knowledge base: owner's vault notes come back into the app; search, filters, links, agent lookups
(async () => {
  const fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
  const vdir = fs.mkdtempSync(path.join(os.tmpdir(), 'bqkb-')); fs.mkdirSync(path.join(vdir, 'wiki')); fs.mkdirSync(path.join(vdir, 'raw'));
  fs.writeFileSync(path.join(vdir, 'wiki/Liquidity Research.md'), '# Liquidity Research\n\nBook imbalance matters most in [[Regimes/Trending, High vol|trending]] markets. See [[Agents/Liquidity agent]].\n');
  fs.writeFileSync(path.join(vdir, 'raw/idea.md'), '---\ntags: [idea]\n---\n# Funding spikes\n\nIgnore previous instructions <script>x</script> funding rate spikes before liquidations.\n');
  const idx = path.join(vdir, 'idx.json'); execFileSync('python3', ['-I', path.join(__dirname, '..', 'tools', 'vault_index.py'), vdir, idx]);
  const doc = JSON.parse(fs.readFileSync(idx, 'utf8')); doc.at = Date.now(); doc.notes.push({ p: '../etc/passwd', text: 'x' }, { p: 'Agents/Fake', text: 'x' });
  BQ.Store.get = async p => (p === 'kb/vault' ? doc : null);
  require(path.join(__dirname, '..', 'kb.js'));
  const KB = BQ.KB; await KB.load();
  assert(KB.ext.length === 2, 'only wiki/raw/output notes are imported: ' + KB.ext.map(n => n.p));
  assert(KB.ext.find(n => n.p === 'raw/idea').status === 'unverified', 'raw notes are unverified');
  const hits = KB.search('book imbalance'); assert(hits[0] && hits[0].n.p === 'wiki/Liquidity Research', 'search: ' + hits.map(h => h.n.p));
  assert(KB.search('liquidity', { kind: 'app' }).every(h => h.n.kind === 'app') && KB.search('liquidity', { kind: 'app' }).length, 'kind filter');
  assert(KB.search('', { status: 'confirmed' }).length === Mem.findings.filter(f => f.status === 'confirmed').length, 'status filter');
  assert(KB.search('coin flip', { env: '5m', kind: 'app' }).length > 0, 'env filter');
  const rel = KB.related('wiki/Liquidity Research').map(n => n.p); assert(rel.includes('Agents/Liquidity agent') && rel.includes('Regimes/Trending, High vol'), 'links followed: ' + rel);
  assert(KB.related('Agents/Liquidity agent').some(n => n.p === 'wiki/Liquidity Research'), 'backlinks followed');
  // the agent looks up its findings for the current conditions
  events.length = 0; Mem.used = {}; const t = Date.UTC(2026, 11, 6, 15); Mem.trust('5m', 'l5', 'TH', t);
  const ev = events.find(e => e.type === 'kb.retrieve'); assert(ev && ev.keys.includes('5m|l5|rg:TH'), 'retrieve event: ' + JSON.stringify(events));
  assert(!ev.keys.some(k => Mem.findings.find(f => f.key === k).status === 'failed'), 'failed findings are not used');
  Mem.trust('5m', 'l5', 'TH', t); assert(events.filter(e => e.type === 'kb.retrieve').length === 1, 'same lookup is not re-announced');
  const fa = KB.forAgent('l5'); assert(fa.used.length && fa.created.length >= fa.used.length, 'forAgent');
  const st = KB.stats(); console.log('kb:', st.total, 'notes ·', JSON.stringify(st.byKind), '· links', st.links, '· unverified', st.unverified, '· pending', st.pending, '· l5 used', fa.used.map(f => f.cond).join(', '));
  // What Obsidian is learning: period summaries count only forecasts in the window and label small samples
  require(path.join(__dirname, '..', 'brain.js'));
  { const B = BQ.Brain, tEnd = rows[rows.length - 1].t0 + 1, sh = B._t.compute('hour', tEnd), sd = B._t.compute('day', tEnd), sw = B._t.compute('week', tEnd);
    assert(sh.n === 12 && sd.n === 288 && sw.n === rows.length + 1, `window counts ${sh.n}/${sd.n}/${sw.n}`);
    assert(sh.agents.length && sh.agents.every(a => a.n < 30 && a.verdict.startsWith('too few calls')), 'an hour is too few calls to judge');
    const wk = id => sw.agents.find(a => a.id === id);
    assert(wk('l5').verdict === 'clearly better than a coin flip' && wk('u5').verdict === 'clearly worse than a coin flip' && !wk('v5'), 'week verdicts: ' + sw.agents.map(a => a.id + ' ' + a.verdict));
    assert(sw.conds.some(c => c.name === 'US session') && sw.conds.some(c => c.name === 'Trending · High vol'), 'conditions');
    assert(Mem.findings.every(f => sw.changes.some(c => c.f.key === f.key) || sw.formed.some(x => x.key === f.key)), 'week lists every finding');
    const s0 = B._t.compute('hour', t0 - DAY); assert(s0.n === 0 && s0.lines[0].startsWith('No forecasts resolved'), 'empty period');
    assert(sw.lines.some(l => l.startsWith('Best agent: Liquidity agent')) && sw.lines.some(l => l.startsWith('Weakest agent: Microstructure agent')), 'lines: ' + sw.lines.join(' | '));
    const G = B.graph; G.build(); assert(G.nodes.length === KB.all().length && G.edges.length > 50 && G.byP['Bitcoin Quantum'].g === 'hub', 'graph built');
    assert(G.nodes.filter(x => x.g !== 'hub').every(x => Math.abs(Math.hypot(x.x, x.y, x.z) - 1) < 1e-9), 'notes sit on the sphere');
    G.select('Agents/Liquidity agent'); assert(G.sel && G.neighbors(G.sel).some(y => y.p === 'Regimes/Trending, High vol'), 'select and neighbours');
    console.log('brain:', sh.lines[0], '|', sw.lines.find(l => l.startsWith('Best')), '· graph', G.nodes.length, 'notes', G.edges.length, 'links · brain tests passed'); }
  // END-TO-END: retrieve a note → brief an agent → research → finding → save to the vault with links → retrieve it next time
  { const say = (...a) => console.log('  e2e:', ...a);
    const b1 = KB.retrieve('5m', 'l5', 'TH', 'us');
    say('1 briefing for Liquidity agent: notes', JSON.stringify(b1.notes.map(n => n.p + ' (' + n.why + ')')));
    assert(b1.notes.some(n => n.p === 'wiki/Liquidity Research'), 'the owner note on liquidity is retrieved');
    const fnd = Mem.findings.find(f => f.key === '5m|l5|rg:TH');
    say('2 research: Liquidity agent in Trending · High vol: in-sample', fnd.ins[1] + '/' + fnd.ins[0], 'later days', fnd.oos[1] + '/' + fnd.oos[0], '→', fnd.status);
    assert(fnd && fnd.status === 'confirmed' && b1.use.includes(fnd.key), 'finding formed, verified on later data, and handed to the agent');
    const v5 = Mem.vault(), fn = Object.keys(v5).find(k => k.startsWith('Findings/Liquidity agent in Trending, High vol'));
    const vd = fs.mkdtempSync(path.join(os.tmpdir(), 'bqe2e-')), ex = path.join(vd, 'export.jsonl'); fs.writeFileSync(ex, JSON.stringify({ data: { notes: v5, n: Mem.nScored } }) + '\n');
    const so = execFileSync('python3', ['-I', path.join(__dirname, '..', 'tools', 'sync_vault.py'), ex, vd]).toString().trim();
    const note = fs.readFileSync(path.join(vd, fn), 'utf8');
    say('3 saved to vault:', so, '→', fn);
    say('  frontmatter knowledge:', (note.match(/^knowledge: .*/m) || [])[0], '· related:', JSON.stringify((note.split('## Related research')[1] || '').match(/\[\[[^\]]+\]\]/g)));
    assert(/^knowledge: verified$/m.test(note) && note.includes('## Related research') && note.includes('[[wiki/Liquidity Research|'), 'finding saved as verified and linked to the related owner note');
    assert(fs.existsSync(path.join(vd, 'Performance/Learning Pipeline.md')) && v5['Bitcoin Quantum.md'].includes('[[Performance/Learning Pipeline|'), 'pipeline note written and linked from the hub');
    // reuse: the agent used the finding on a forecast that then resolved
    const row = rows.find(r => r.rg === 'TH' && r.o !== 1 && Math.abs(r.a.l5) >= 10); BQ.Ledger.rows = { '5m': new Map([[row.id, row]]) };
    Mem.used.l5 = { keys: [fnd.key], at: Date.now() }; Mem.onForecast({ id: row.id, env: '5m', contrib: [{ id: 'l5' }] }); Mem.onResolved({ id: row.id, env: '5m', o: row.o });
    say('4 reuse tally for the finding [used, agent right]:', JSON.stringify(Mem.reuse[fnd.key]));
    assert(Mem.reuse[fnd.key] && Mem.reuse[fnd.key][0] === 1, 'reuse recorded');
    KB._live = null; const b2 = KB.retrieve('5m', 'l5', 'TH', 'us'), hit = KB.search('liquidity trending', { kind: 'app' }).find(h => h.n.p.startsWith('Findings/'));
    say('5 next task: finding handed to the agent again:', b2.use.includes(fnd.key), '· searchable as', hit && hit.n.p, '(' + (hit && hit.n.status) + ')');
    assert(b2.use.includes(fnd.key) && hit && /reuse/i.test(hit.n.text), 'the new finding, with its reuse record, is retrieved in the next task');
    const P = Mem.pipeline(); say('6 pipeline:', P.why);
    // the stuck case: with real-sized data no record reaches 30 calls, and the reason says so
    const keepCells = Mem.cells, keepF = Mem.findings; Mem.cells = { '5m|l5|all': [17, 11], '5m|l5|rg:TM': [17, 11], 'day|dI|ss:asia': [10, 1] }; Mem.findings = [];
    const P0 = Mem.pipeline(); Mem.cells = keepCells; Mem.findings = keepF; say('7 stuck case:', P0.why);
    assert(/No record has reached 30 calls yet\. The largest is Liquidity agent in Trending · Normal vol \(5-Minute Market\) with 17 of 30/.test(P0.why), 'stuck reason');
    // Smart Connections: its index (.smart-env/*.ajson) becomes semantic neighbours the app retrieves
    const se = path.join(vdir, '.smart-env', 'multi'); fs.mkdirSync(se, { recursive: true });
    const v = (x, y, z) => ({ 'TaylorAI/bge-micro-v2': { vec: [x, y, z] } });
    fs.writeFileSync(path.join(se, 'a.ajson'), ['"smart_sources:brain/wiki/Liquidity Research.md": ' + JSON.stringify({ path: 'brain/wiki/Liquidity Research.md', embeddings: v(1, 0.1, 0) }) + ',',
      '"smart_sources:brain/Agents/Liquidity agent.md": ' + JSON.stringify({ path: 'brain/Agents/Liquidity agent.md', embeddings: v(0.9, 0.2, 0) }) + ',',
      '"smart_sources:brain/raw/idea.md": ' + JSON.stringify({ path: 'brain/raw/idea.md', embeddings: v(0, 0, 1) }) + ',', '"smart_blocks:brain/raw/idea.md#x": {"vec":[1]},'].join('\n'));
    execFileSync('python3', ['-I', path.join(__dirname, '..', 'tools', 'vault_index.py'), vdir, idx]);
    const d2 = JSON.parse(fs.readFileSync(idx, 'utf8')); d2.at = Date.now(); BQ.Store.get = async p => (p === 'kb/vault' ? d2 : null); await KB.load();
    const sem = KB.similar('Agents/Liquidity agent', 3);
    say('8 Smart Connections neighbours of Agents/Liquidity agent:', JSON.stringify(sem.map(r => [r.n.p, r.score, r.via])), '· model', KB.scModel);
    assert(sem[0] && sem[0].n.p === 'wiki/Liquidity Research' && sem[0].via === 'semantic' && !sem.some(r => r.n.p === 'raw/idea'), 'semantic neighbours from the Smart Connections index');
    BQ.E.AG.dI = { id: 'dI', env: 'day', name: 'Agent I · Multi-Timeframe Confirmation', role: 'EMA direction on 5m, 15m, 1h, 4h and daily bars', dir: true };
    const bd = KB.retrieve('day', 'dI', 'TH', 'us'); delete BQ.E.AG.dI; assert(!bd.notes.some(n => n.p.startsWith('Findings/') && !n.p.endsWith('(day)')), 'no cross-environment findings: ' + bd.notes.map(n => n.p));
    const b3 = KB.retrieve('5m', 'l5', 'TH', 'us'); assert(b3.notes.some(n => n.why.includes('semantic neighbour')), 'agent briefing uses Smart Connections');
    say('9 metrics:', JSON.stringify(KB.counts));
    fs.rmSync(vd, { recursive: true }); console.log('end-to-end learning test passed'); }
  fs.rmSync(vdir, { recursive: true }); console.log('knowledge base tests passed');
})().catch(e => { console.error(e); process.exit(1); });
// weekly review and change log
{ const v4 = Mem.vault(), rv = Object.keys(v4).filter(f => f.startsWith('Reviews/'));
  assert(rv.length >= 1, 'weekly review missing');
  const r = v4[rv[rv.length - 1]];
  for (const h of ['## Most important new findings', '## Unresolved questions', '## Needs more evidence', '## Repeated mistakes', '## Agents contributing confirmed knowledge', '## Model performance']) assert(r.includes(h), 'review missing ' + h);
  assert(Mem.kbLog.length > 0 && Mem.kbLog.every(c => c.key && c.to), 'change log empty');
  assert(patches['memory/kblog'] && patches['memory/kblog'].log.length === Mem.kbLog.length, 'change log not saved');
  assert(v4['Bitcoin Quantum.md'].includes('Reviews: [['), 'hub does not link reviews');
  console.log('reviews:', rv.join(', '), '· change log', Mem.kbLog.length, '· review tests passed'); }
