/* Bitcoin Quantum — Quantum City. A visualization layer over the real agents and engines.
   Characters are the existing agents in BQ.E.AG (no duplicates). They move only in response to real events on BQ.Bus:
   forecast issuance (agents deliver their readings to the forecast model, which reports to Central Command), checkpoint
   revisions, resolutions, model retraining, memory lessons, signal changes, errors, feed, backfill, storage and headline traffic.
   Look: an architect's scale model on a board, lit by the trading clock — the sun follows the real UTC hour, windows glow at
   night in proportion to each department's real activity. Native Canvas 2D isometric, no dependencies. */
(() => {
'use strict';
const BQ = window.BQ, E = BQ.E, U = BQ.U, Bus = BQ.Bus, M = BQ.M, AG = E.AG;
const TAU = Math.PI * 2, ab = Math.abs, cl = (v, a, b) => Math.max(a, Math.min(b, v));
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
const rnd = (s, k) => (hash(s + ':' + k) % 10007) / 10007;
const fmtS = x => (Number.isFinite(x) ? (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(2) : '—');
const pct = x => (Number.isFinite(x) ? Math.round(x * 100) + '%' : '—');

/* ---------- departments, homes and processes ---------- */
const DEPTS = [
  { k: 'pred', name: 'Forecasting Research', col: '#a78bfa', i: 0, j: 0, style: 'tower', blurb: '5- and 15-minute forecast models and the agents that feed them short-horizon direction.' },
  { k: 'res', name: 'Research Institute', col: '#7c9cff', i: 1, j: 0, style: 'institute', blurb: 'Persistence, fractal and regime research: Hurst exponents, variance ratios, Hidden Markov regimes and Wasserstein drift.' },
  { k: 'mac', name: 'Macro Research', col: '#3ee0c8', i: 2, j: 0, style: 'observatory', blurb: 'Macro intelligence: live Bitcoin headlines (CoinGecko), scheduled US releases and derivatives positioning.' },
  { k: 'data', name: 'Data Center', col: '#9fb6c9', i: 3, j: 0, style: 'datacenter', blurb: 'Where data enters and is kept: live BTC_USD and BTCUSD-PERP data from your Crypto.com connector, the Twelve Data history backfill and writes to the artifact database.' },
  { k: 'vol', name: 'Volatility Research', col: '#ff5d8f', i: 0, j: 1, style: 'lab', blurb: 'GARCH, realized and range-based volatility, ATR and squeeze detection for every horizon.' },
  { k: 'cmd', name: 'Central Command', col: '#27d3f5', i: 1, j: 1, style: 'hq', blurb: 'The orchestrator, the master clock that runs every engine each second. Forecast models report here.' },
  { k: 'ops', name: 'Agent Operations Center', col: '#e879f9', i: 2, j: 1, style: 'ops', blurb: 'Agent memory: scores every agent by market regime and trading session, sets how much each one is trusted, and records lessons. The bars on the roof are each agent’s trust right now.' },
  { k: 'liq', name: 'Liquidity Analysis', col: '#20d49a', i: 3, j: 1, style: 'twin', blurb: 'Order book, trade flow, microprice, Hawkes excitation, VPIN and Kyle’s lambda.' },
  { k: 'opt', name: 'Options Exchange', col: '#f5c542', i: 0, j: 2, style: 'exchange', blurb: 'Statistical volatility surface, SABR fit and Dupire local volatility. No agents live here: the surface engine runs when Options Analytics is open.' },
  { k: 'val', name: 'Model Validation Center', col: '#c4f25a', i: 1, j: 2, style: 'validation', blurb: 'Forecast ledger and resolution, calibration audits, anomaly detection and walk-forward model checks.' },
  { k: 'kb', name: 'Knowledge Center', col: '#f0abfc', i: 3, j: 2, style: 'library', blurb: 'The Obsidian brain. Findings formed from agent records and tested on later forecasts, the owner’s vault notes brought back in by the brain sync, and every lookup an agent makes before its reading is weighed. Built in the park.' },
  { k: 'day', name: 'Day-Trading Floor', col: '#ff9f43', i: 2, j: 2, style: 'floor', blurb: 'Intraday trend, momentum, volume profile, VWAP, support and resistance, sessions and the day-trading forecast.' },
];
const PARK = { i: 3, j: 2 };
const D = Object.fromEntries(DEPTS.map(d => [d.k, d]));
const HOME = { d5: 'pred', dm15: 'pred', fr5: 'pred', fg5: 'pred', fr15: 'pred', fg15: 'pred', mo15: 'pred', pd15: 'pred', vc15: 'pred', dA: 'day', dB: 'day', dC: 'day', dD: 'day', dE: 'day', dG: 'day', dI: 'day', dJ: 'day', v5: 'vol', vf15: 'vol', dF: 'vol', l5: 'liq', u5: 'liq', la15: 'liq', h5: 'res', tp15: 'res', sr15: 'res', dH: 'mac', x5: 'val', fv15: 'val' };
const MODELS = new Set(['d5', 'dm15', 'dJ']);
const PROCS = [
  { id: 'orch', dept: 'cmd', name: 'Orchestrator · master clock', at: [5.9, 6.0], desc: 'Runs all three engines and every agent once a second (E.tick).' },
  { id: 'feed', dept: 'data', name: 'Crypto.com uplink', at: [6.3, 2.0], desc: 'Live BTC_USD and BTCUSD-PERP data through your Crypto.com connector.' },
  { id: 'backfill', dept: 'data', name: 'Twelve Data backfill', at: [2.2, 6.3], desc: 'Fills missing one-minute history from your Twelve Data connector, price-matched to Crypto.com.' },
  { id: 'store', dept: 'data', name: 'Artifact database', at: [6.3, 6.3], desc: 'Saves the forecast ledger, settings, paper trades and agent memory.' },
  { id: 'news', dept: 'mac', name: 'CoinGecko newswire', at: [6.6, 6.4], desc: 'Bitcoin headlines through your CoinGecko connector.' },
  { id: 'kb', dept: 'kb', name: 'Obsidian brain', at: [6.4, 6.4], desc: 'Findings (hypothesis → confirmed or failed on later data), the vault notes imported from Obsidian, and agent lookups.' },
  { id: 'memory', dept: 'ops', name: 'Agent memory', at: [6.4, 6.4], desc: 'Scores each agent by regime and session from resolved forecasts and sets its trust.' },
  { id: 'opt', dept: 'opt', name: 'Surface engine', at: [6.2, 6.2], keys: ['opt'], desc: 'Builds the statistical vol surface, SABR and Dupire grids (runs while Options Analytics is open).' },
  { id: 'volc', dept: 'vol', name: 'Volatility engine', at: [6.6, 6.6], keys: ['vol', 'g1m', 'g5m', 'g30', 'rvh1m'], desc: 'GARCH fits and volatility analytics.' },
  { id: 'liqc', dept: 'liq', name: 'Flow engine', at: [6.6, 6.6], keys: ['liq', 'hawkes', 'vpin'], desc: 'Hawkes, VPIN and liquidity analytics.' },
  { id: 'lab', dept: 'res', name: 'Model lab', at: [6.6, 6.6], keys: ['models', 'h5H', 'vr5', 'hmm15'], desc: 'Hurst surface, MF-DFA, variance ratio and HMM fits.' },
  { id: 'analog', dept: 'pred', name: 'Analog engine', at: [3.4, 7.0], keys: ['analog15'], desc: 'Nearest-neighbour analog search for the 15-minute market.' },
  { id: 'mc', dept: 'day', name: 'Monte Carlo & Fokker–Planck', at: [7.0, 7.0], keys: ['daymc', 'dayfp', 'sr', 'sess'], desc: 'Path simulation for high/low of day, density evolution, zones and session stats.' },
  { id: 'ledger', dept: 'val', name: 'Forecast ledger', at: [6.4, 6.4], keys: ['st-'], desc: 'Stores, resolves and scores every forecast.' },
];
const PR = Object.fromEntries(PROCS.map(p => [p.id, p]));
const FEEDTO = { trades: 'liq', book: 'liq', c1m: 'pred', c5m: 'pred', c15m: 'day', c30m: 'vol', c1h: 'res', c4h: 'day', c1D: 'day', perp: 'mac' };
const ENVN = { '5m': '5-minute', '15m': '15-minute', day: 'day-trading' };
const ENVC = { '5m': '#27d3f5', '15m': '#a78bfa', day: '#ff9f43' };
const ENG = env => ({ '5m': E.E5, '15m': E.E15, day: E.ED }[env]);
const regimeOf = env => { try { if (env === 'day') return E.regimeDay ? E.regimeDay() : null; const en = ENG(env); return en && en.cur && en.cur.regime ? en.cur.regime.code : null; } catch (e) { return null; } };
const trustOf = ca => { const rg = regimeOf(ca.a.env); return rg && E.trust ? E.trust(ca.a.env, ca.id, rg) : 1; };

/* ---------- geometry: 4×3 blocks of 8 tiles, 2-tile roads, world 42×32 ---------- */
const WX = 42, WY = 32, CX = WX / 2, CY = WY / 2;
const blkIJ = (i, j) => ({ x: 2 + i * 10, y: 2 + j * 10 });
const blk = k => { const d = D[k]; return blkIJ(d.i, d.j); };
const loc = (k, lx, ly) => { const b = blk(k); return { x: b.x + lx, y: b.y + ly }; };
const corner = k => { const b = blk(k); return { x: b.x + 9, y: b.y + 9 }; };
const entry = k => loc(k, 7.7, 7.7);
const SLOTS = [[5.7, 1.1], [5.7, 2.4], [5.7, 3.7], [7.1, 1.1], [7.1, 2.4], [7.1, 3.7], [1.1, 5.8], [2.4, 5.8], [3.7, 5.8], [1.1, 7.1], [2.4, 7.1]];
const VISIT = [[1.0, 0.1], [0.1, 1.0], [0.9, 0.9], [-0.7, 1.0], [1.0, -0.7], [1.6, 0.5], [0.5, 1.6], [1.5, 1.5]];

/* ---------- roster: the real agents ---------- */
const C = BQ.City = { agents: {}, list: [], comms: [], packets: [], flashes: {}, procs: {}, sel: null, follow: false, stats: { trips: 0 }, batch: {} };
const deptN = {};
for (const id of Object.keys(HOME)) {
  const a = AG[id]; if (!a) continue; const dk = HOME[id], n = deptN[dk] = (deptN[dk] || 0); deptN[dk]++;
  const s = SLOTS[n % SLOTS.length], home = loc(dk, s[0] + 0.45, s[1] + 0.35), h = hash(id);
  const ca = { id, a, dept: dk, desk: loc(dk, s[0], s[1]), home, pos: { ...home }, path: [], q: [], trip: null, phase: 'home', dwellUntil: 0, doneUntil: 0, bubble: null, walk: 0, v: 0, hist: [], histAt: 0, done: 0,
    look: { col: ENVC[a.env] || '#9aa4b2', tone: 0.78 + ((h >> 3) % 5) * 0.09, h: 0.93 + ((h >> 7) % 5) * 0.035, hair: (h >> 11) % 4, seed: (h % 1000) / 160 } };
  C.agents[id] = ca; C.list.push(ca);
}
for (const p of PROCS) C.procs[p.id] = { ...p, lastAt: 0, n: 0, ms: 0, txt: '', hist: [] };
C.orch = { id: 'orch', pos: loc('cmd', 5.9 + 0.5, 6.0 + 0.3), look: { col: '#e8eef5', tone: 1, h: 1.06, hair: 3, seed: 1.3 } };
const visitN = {};
function visitSpot(anchorId) {
  const ca = C.agents[anchorId], pr = PR[anchorId], base = ca ? { x: ca.desk.x, y: ca.desk.y } : loc(pr.dept, pr.at[0], pr.at[1]);
  const k = (visitN[anchorId] = ((visitN[anchorId] || 0) + 1) % VISIT.length), o = VISIT[k];
  const dk = ca ? ca.dept : pr.dept, b = blk(dk);
  return { x: cl(base.x + o[0], b.x + 0.3, b.x + 7.9), y: cl(base.y + o[1], b.y + 0.3, b.y + 7.9), dept: dk };
}
function route(from, fromDept, to, toDept) {
  if (fromDept === toDept) return [to];
  const ea = entry(fromDept), ca = corner(fromDept), cb = corner(toDept), eb = entry(toDept);
  return [ea, ca, { x: cb.x, y: ca.y }, cb, eb, to];
}

/* ---------- trips (visualizing real data flow) ---------- */
function trip(id, t) {
  const ca = C.agents[id]; if (!ca) return; t.req = Date.now();
  ca.q.push(t); if (ca.q.length > 3) ca.q.shift();
}
function startNext(ca, now) {
  while (ca.q.length) {
    const t = ca.q[0]; if (t.notBefore && now < t.notBefore) return; ca.q.shift();
    if (now - t.req > 90000) continue; // stale: the data flow happened long ago
    const spot = visitSpot(t.to); ca.trip = Object.assign(t, { spot }); ca.path = route(ca.pos, ca.dept, spot, spot.dept); ca.phase = 'go'; return;
  }
}
function comm(from, to, txt, env) { C.comms.unshift({ t: Date.now(), from, to, txt, env }); if (C.comms.length > 300) C.comms.length = 300; }
function bubble(id, txt, kind, ms) { const ca = id === 'orch' ? C.orch : C.agents[id]; if (ca) ca.bubble = { txt, kind: kind || 'info', until: Date.now() + (ms || 5000) }; }
function flash(k, col, ms) { C.flashes[k] = { col, until: Date.now() + (ms || 1500), at: Date.now() }; }
function packet(fromDept, toDept, col, edge) {
  if (C.packets.length > 40) return;
  const a = edge ? { x: WX + 1, y: corner(toDept).y } : corner(fromDept), b = corner(toDept), pts = [a, { x: b.x, y: a.y }, b, entry(toDept)];
  C.packets.push({ pts, seg: 0, f: 0, col, born: Date.now() });
}
const nameOf = id => (id === 'orch' ? 'Orchestrator' : AG[id] ? AG[id].name : PR[id] ? PR[id].name : id);
const callTxt = p => (p ? `UP ${pct(p[0])} · N ${pct(p[1])} · DOWN ${pct(p[2])}` : '');
const lastPkt = {};
const touch = (id, txt, ms) => { const p = C.procs[id]; p.lastAt = Date.now(); p.n++; if (txt != null) p.txt = txt; if (ms != null) { p.ms = ms; p.hist.push(ms); if (p.hist.length > 40) p.hist.shift(); } return p; };
Bus.on(e => {
  const now = Date.now();
  switch (e.type) {
    case 'forecast': {
      const m = e.model; if (!m || !C.agents[m]) break;
      if (e.env === 'day') { const b = C.batch.day; if (b && now - b.t < 4000) { b.h.push(e.lbl || e.h); const tr = C.agents.dJ.q.find(t => t === b.trip) || (C.agents.dJ.trip === b.trip ? b.trip : null); if (tr) tr.msg = `Day forecasts issued: ${b.h.join(', ')}`; comm('dJ', 'orch', `${e.lbl || e.h} forecast ${callTxt(e.p)} · conf ${e.conf}`, 'day'); break; } }
      let far = 0;
      for (const c of e.contrib || []) { if (!C.agents[c.id] || c.id === m) continue; trip(c.id, { kind: 'deliver', to: m, env: e.env, msg: `${fmtS(c.s)} → ${AG[m].name.split(' · ').pop()}` }); comm(c.id, m, `reading ${fmtS(c.s)} (confidence ${pct(c.c)}) for the ${ENVN[e.env]} forecast`, e.env); far = Math.max(far, 1); }
      const tr = { kind: 'report', to: 'orch', env: e.env, msg: e.env === 'day' ? `Day forecasts issued: ${e.lbl || e.h}` : `${e.env} forecast: ${e.call}`, notBefore: now + (far ? 9000 : 500) };
      trip(m, tr); comm(m, 'orch', `${e.env === 'day' ? (e.lbl || e.h) : ENVN[e.env]} forecast ${callTxt(e.p)}${e.call ? ' · call ' + e.call : ''} · conf ${e.conf}`, e.env);
      if (e.env === 'day') C.batch.day = { t: now, h: [e.lbl || e.h], trip: tr };
      flash('pred-beacon', D[HOME[m]].col, 2500); break;
    }
    case 'revise': if (e.model) bubble(e.model, `${e.k}% checkpoint · UP ${pct(e.p[0])}`, 'report', 6000); break;
    case 'resolved': { const res = ['UP', 'NEUTRAL', 'DOWN'][e.o]; flash('val', e.win ? '#20d49a' : '#ff4d6a', 2500); touch('ledger', `${e.env}${e.h ? ' ' + e.h : ''} resolved ${res}`);
      if (e.env === '15m') bubble('fv15', `Audit: 15m result ${res} (${e.win ? 'beat' : 'missed'} baseline)`, 'report', 6000); break; }
    case 'train': if (e.model && C.agents[e.model]) { const msg = e.env === 'day' ? `Retrained ${e.trained} of 7 horizons` : `Walk-forward check${Number.isFinite(e.bss) && e.nVal ? ' · BSS ' + (e.bss >= 0 ? '+' : '') + e.bss.toFixed(3) : ''}`; trip(e.model, { kind: 'validate', to: 'ledger', env: e.env, msg }); comm(e.model, 'ledger', `retrained (${e.nHist != null ? e.nHist + ' history rows, ' : ''}${e.nLed} resolved forecasts)`, e.env); } break;
    case 'agent.signal': bubble(e.id, `reading ${fmtS(e.s)}`, 'report', 5000); break;
    case 'agent.error': bubble(e.id, 'Calculation error', 'err', 15000); break;
    case 'agent.ok': bubble(e.id, 'Recovered', 'ok', 4000); break;
    case 'memory': touch('memory', `${e.n} resolved forecasts scored`); flash('ops', D.ops.col, 1500); break;
    case 'memory.lesson': if (C.agents[e.id]) { const msg = e.strong ? 'Lesson: trusted more here' : 'Lesson: trusted less here'; trip(e.id, { kind: 'learn', to: 'memory', env: e.env, msg }); comm(e.id, 'memory', e.txt || msg, e.env); }
      touch('memory', e.txt || 'new lesson'); flash('ops', e.strong ? '#20d49a' : '#ff4d6a', 3000); break;
    // the Obsidian brain: real lookups, new findings, verdicts on later data, vault imports
    case 'kb.retrieve': if (C.agents[e.id]) { const n = (e.keys || []).length; trip(e.id, { kind: 'retrieve', to: 'kb', env: e.env, msg: `Looked up ${n} finding${n === 1 ? '' : 's'} for these conditions` }); touch('kb', `${nameOf(e.id).split(' · ').pop()} looked up ${n} finding${n === 1 ? '' : 's'}`); } break;
    case 'kb.finding': if (C.agents[e.id]) { trip(e.id, { kind: 'finding', to: 'kb', env: e.env, msg: e.status === 'hypothesis' ? 'New hypothesis filed' : 'New finding filed (' + e.status + ')' }); } touch('kb', 'new ' + (e.status === 'hypothesis' ? 'hypothesis' : e.status + ' finding') + ' filed'); flash('kb', D.kb.col, 2500); break;
    case 'kb.validate': { const ok = e.status === 'confirmed', bad = e.status === 'failed'; if (C.agents[e.id] && (ok || bad)) trip(e.id, { kind: 'judged', to: 'ledger', env: e.env, msg: ok ? 'Finding confirmed on later data' : 'Finding contradicted by later data' });
      touch('kb', `finding ${e.from} → ${e.status}`); flash('kb', ok ? '#20d49a' : bad ? '#ff4d6a' : D.kb.col, 3000); break; }
    case 'kb.index': touch('kb', `${e.n} vault notes indexed · ${e.live} app notes`); if (e.n) packet('data', 'kb', D.kb.col); flash('kb', D.kb.col, 1500); break;
    case 'feed': {
      const k = e.key || ''; if (k.startsWith('news-')) { touch('news'); break; }
      touch('feed', k, e.ms); const to = FEEDTO[k]; if (to && (!lastPkt[k] || now - lastPkt[k] > 1500)) { lastPkt[k] = now; packet('data', to, D[to].col); } break;
    }
    case 'news': { touch('news', `${e.n} new headline${e.n === 1 ? '' : 's'}`); packet(null, 'mac', D.mac.col, true); flash('mac', D.mac.col, 2500); bubble('dH', `${e.n} new headline${e.n === 1 ? '' : 's'}`, 'report', 6000); comm('news', 'dH', `${e.n} new Bitcoin headline${e.n === 1 ? '' : 's'} from CoinGecko`, 'day'); break; }
    case 'feed.err': flash('data', '#ff4d6a', 2000); C.procs.feed.txt = `${e.key} failed (${e.code})`; break;
    case 'news.err': flash('mac', '#ff4d6a', 2000); C.procs.news.txt = `failed (${e.code})`; break;
    case 'backfill': touch('backfill', `${e.n} one-minute bars filled`); flash('data', D.data.col, 2500); if (e.n) { packet('data', 'pred', D.pred.col); packet('data', 'day', D.day.col); } break;
    case 'backfill.err': flash('data', '#ff4d6a', 2500); C.procs.backfill.txt = `failed (${e.code})`; break;
    case 'store': touch('store', String(e.path || '').split('/')[0] + ' saved'); break;
    case 'compute': { const k = e.key || ''; for (const p of PROCS) if (p.keys && p.keys.some(x => (x.endsWith('-') ? k.startsWith(x) : k === x))) touch(p.id, `${k} · ${e.ms} ms`, e.ms); break; }
    default: break;
  }
});

/* ---------- agent state (derived from the real agent and engine state) ---------- */
const WORK = { res: 'Researching', val: 'Analyzing', vol: 'Analyzing', liq: 'Analyzing', mac: 'Researching' };
function stateOf(ca, now) {
  const a = ca.a, en = ENG(a.env);
  if (ca.phase === 'go' || ca.phase === 'back') return 'Walking';
  if (ca.phase === 'at') return ca.trip.kind === 'retrieve' || ca.trip.kind === 'finding' ? 'Researching' : ca.trip.kind === 'learn' || ca.trip.kind === 'judged' ? 'Learning' : ca.trip.kind === 'report' || ca.trip.kind === 'validate' ? 'Reporting' : 'Communicating';
  if (a.out.err) return 'Error';
  if (!a.ranAt) return 'Offline';
  if (now - a.ranAt > 20000) return 'Idle';
  if ((en && en.cur && en.cur.waiting) || /^Waiting for data/.test(a.out.txt || '')) return 'Waiting';
  if (ca.doneUntil > now) return 'Completed';
  if (ca.bubble && ca.bubble.kind === 'report' && ca.bubble.until > now) return 'Reporting';
  return MODELS.has(ca.id) ? 'Thinking' : WORK[ca.dept] || 'Working';
}
C.stateOf = id => { const ca = C.agents[id]; return ca ? stateOf(ca, Date.now()) : '—'; };
const ACTIVE = new Set(['Walking', 'Communicating', 'Reporting', 'Learning', 'Thinking', 'Researching', 'Analyzing', 'Working', 'Completed']);
const TRIPTXT = { deliver: t => 'Delivering its reading to ' + nameOf(t.to), report: () => 'Reporting to the Orchestrator', validate: () => 'Walk-forward validation at the Forecast ledger', learn: () => 'Reviewing its track record at Agent memory', retrieve: () => 'Looking up its findings at the Knowledge Center', finding: () => 'Filing a new finding at the Knowledge Center', judged: () => 'Its finding was judged on later data' };
C.taskOf = id => {
  const ca = C.agents[id]; if (!ca) return ''; const a = ca.a, en = ENG(a.env), st = stateOf(ca, Date.now());
  if (ca.trip && ca.phase !== 'home') return `${(TRIPTXT[ca.trip.kind] || TRIPTXT.report)(ca.trip)} — ${ca.trip.msg}`;
  if (st === 'Waiting') return (en && en.cur && en.cur.waiting) || 'Waiting for data';
  if (st === 'Idle' || st === 'Offline') return 'Not running (no recent engine cycle)';
  if (st === 'Error') return a.out.txt;
  const w = en && en.cur && en.cur.t0 && a.env !== 'day' ? `${U.hm(en.cur.t0)}–${U.hm(en.cur.t1)} window: ` : a.env === 'day' ? 'Rolling intraday horizons: ' : '';
  return w + a.role;
};
C.trustOf = id => { const ca = C.agents[id]; return ca ? trustOf(ca) : 1; };
C.summary = () => {
  const now = Date.now(), st = C.list.map(ca => stateOf(ca, now)), cnt = s => st.filter(x => x === s).length;
  const open = ['5m', '15m', 'day'].map(env => [...(BQ.Ledger ? BQ.Ledger.rows[env].values() : [])].filter(f => f.st === 'open').length);
  const fErr = BQ.Feed.state === 'blocked' || BQ.Feed.state === 'approval' ? 1 : 0, nErr = BQ.News && (BQ.News.state === 'blocked' || BQ.News.state === 'approval') ? 1 : 0;
  return { total: C.list.length, active: st.filter(s => ACTIVE.has(s)).length, idle: cnt('Idle') + cnt('Offline'), waiting: cnt('Waiting'), errors: cnt('Error') + fErr + nErr,
    done: (Bus.counts.forecast || 0) + (Bus.counts.resolved || 0) + (Bus.counts.train || 0) + (Bus.counts.compute || 0), forecasts: Bus.counts.forecast || 0, resolved: Bus.counts.resolved || 0, trains: Bus.counts.train || 0, computes: Bus.counts.compute || 0,
    open, tickAt: E.tickAt || 0, ticks: E.ticks || 0, walking: cnt('Walking'), comm: cnt('Communicating') + cnt('Reporting') + cnt('Learning') };
};
C.deptAgents = k => C.list.filter(ca => ca.dept === k);
C.deptProcs = k => PROCS.filter(p => p.dept === k).map(p => C.procs[p.id]);
C.D = D; C.DEPTS = DEPTS; C.HOME = HOME; C.nameOf = nameOf; C.PR = PR; C.ENVC = ENVC;

/* ---------- simulation ---------- */
const SPEED = 3.0; // tiles per second at cruise
function pathLeft(ca) { let d = 0, p = ca.pos; for (const t of ca.path) { d += Math.hypot(t.x - p.x, t.y - p.y); p = t; } return d; }
function step(dt, now) {
  for (const ca of C.list) {
    if (ca.phase === 'home' && !ca.trip) startNext(ca, now);
    if (ca.phase === 'go' || ca.phase === 'back') {
      const rem = pathLeft(ca), tgt = SPEED * cl(rem / 0.9, 0.35, 1); ca.v += (tgt - ca.v) * Math.min(1, dt * 5); // ease in and out
      let left = Math.max(0.2, ca.v) * dt;
      while (left > 0 && ca.path.length) {
        const t = ca.path[0], dx = t.x - ca.pos.x, dy = t.y - ca.pos.y, d = Math.hypot(dx, dy);
        if (d <= left) { ca.pos.x = t.x; ca.pos.y = t.y; ca.path.shift(); left -= d; } else { ca.pos.x += dx / d * left; ca.pos.y += dy / d * left; ca.dir = [dx / d, dy / d]; left = 0; }
      }
      ca.walk += dt * 3.2 * ca.v;
      if (!ca.path.length) {
        ca.v = 0;
        if (ca.phase === 'go') { ca.phase = 'at'; ca.dwellUntil = now + 4200; bubble(ca.id, ca.trip.msg, ca.trip.kind === 'deliver' ? 'comm' : ca.trip.kind === 'learn' || ca.trip.kind === 'judged' ? (/more|confirmed/.test(ca.trip.msg) ? 'ok' : 'err') : ca.trip.kind === 'retrieve' || ca.trip.kind === 'finding' ? 'comm' : 'report', 4200); if (ca.trip.to === 'orch') bubble('orch', `${nameOf(ca.id).split(' · ').pop()}: ${ca.trip.msg}`, 'comm', 4200); }
        else { ca.phase = 'home'; ca.trip = null; ca.doneUntil = now + 2500; ca.done++; C.stats.trips++; }
      }
    } else if (ca.phase === 'at' && now >= ca.dwellUntil) { ca.phase = 'back'; ca.path = route(ca.pos, ca.trip.spot.dept, ca.home, ca.dept); }
    if (now - ca.histAt > 2000 && ca.a.out.at) { ca.histAt = now; ca.hist.push(ca.a.out.s); if (ca.hist.length > 40) ca.hist.shift(); }
  }
  for (const p of C.packets) { const a = p.pts[p.seg], b = p.pts[p.seg + 1]; if (!b) { p.dead = 1; continue; } const d = Math.hypot(b.x - a.x, b.y - a.y) || 1e-6; p.f += dt * 9 / d; while (p.f >= 1 && p.pts[p.seg + 1]) { p.f -= 1; p.seg++; if (!p.pts[p.seg + 1]) { p.dead = 1; break; } } }
  C.packets = C.packets.filter(p => !p.dead && now - p.born < 15000);
}

/* ---------- light: the sun follows the real UTC hour ---------- */
const SESS = h => (h < 7 ? 'Asia session' : h < 13 ? 'Europe session' : h < 21 ? 'US session' : 'Late session');
const L = { day: 1, ux: 0, uy: -1, k: 0.6, sh: 0.3, h: 12, label: '' };
function hexRGB(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
const mixC = (a, b, t) => { const A = hexRGB(a), B = hexRGB(b); return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]; };
const rgbS = (c, f, al) => { const r = cl(Math.round(c[0] * f), 0, 255), gg = cl(Math.round(c[1] * f), 0, 255), b = cl(Math.round(c[2] * f), 0, 255); return al == null ? `rgb(${r},${gg},${b})` : `rgba(${r},${gg},${b},${al})`; };
let PAL = {};
function light(now) {
  const d = new Date(now), h = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600, el = Math.sin((h - 6) / 24 * TAU);
  const day = cl(el * 2.4 + 0.3, 0, 1), src = el >= 0 ? h : (h + 12) % 24, th = Math.PI + (src - 6) / 12 * Math.PI, alt = Math.asin(cl(ab(el), 0.12, 1));
  Object.assign(L, { h, day, ux: Math.cos(th), uy: Math.sin(th), k: cl(Math.cos(alt) / Math.sin(alt), 0.35, 2.0) * 0.8, sh: 0.1 + 0.26 * day, label: `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC · ${SESS(h)} · ${day > 0.66 ? 'daylight' : day > 0.1 ? (h < 12 ? 'dawn' : 'dusk') : 'night'}` });
  const t = day;
  PAL = { clay: mixC('#3d4252', '#e7e0d3', t), clayWarm: mixC('#423f4a', '#e9dcc8', t), board: mixC('#1b1d23', '#8f8a7e', t), lot: mixC('#23262e', '#a9a394', t), plaza: mixC('#2a2d36', '#c4bdae', t),
    road: mixC('#15171c', '#5f5d58', t), walk: mixC('#2b2e37', '#b9b2a3', t), grass: mixC('#1d2a24', '#7d9468', t), tree: mixC('#22352c', '#5f7d4d', t), wood: mixC('#2e2119', '#6b4a32', t), water: mixC('#18243a', '#7fa3b8', t),
    glow: '#ffc979', bg0: mixC('#07080a', '#15130f', t), bg1: mixC('#0c0d11', '#221f1a', t) };
}
const lambert = (nx, ny) => 0.66 + 0.34 * Math.max(0, nx * L.ux + ny * L.uy) * (0.4 + 0.6 * L.day) - (0.08 * (1 - L.day));

/* ---------- view & projection ---------- */
const TW = 44, TH = 22, ZH = 22;
const V = { z: 1, ox: 0, oy: 0, rot: 0, tz: 1, tox: 0, toy: 0, W: 0, H: 0, dpr: 1, fitted: false };
function rot(x, y) { let dx = x - CX, dy = y - CY; for (let k = 0; k < V.rot; k++) { const t = dx; dx = -dy; dy = t; } return [dx + CX, dy + CY]; }
function rv(nx, ny) { for (let k = 0; k < V.rot; k++) { const t = nx; nx = -ny; ny = t; } return [nx, ny]; }
function P(x, y, z) { const [rx, ry] = rot(x, y); return [V.ox + (rx - ry) * TW / 2 * V.z, V.oy + ((rx + ry) * TH / 2 - (z || 0) * ZH) * V.z]; }
const depth = (x, y) => { const [rx, ry] = rot(x, y); return rx + ry; };
function fit(center) {
  const z = Math.min(V.W / 1760, V.H / 1060), z0 = V.W < 640 ? Math.max(z * 1.3, 0.36) : z * 1.3;
  V.tz = V.z = z0; const c = center || { x: CX, y: CY }; const [rx, ry] = rot(c.x, c.y);
  V.tox = V.ox = V.W / 2 - (rx - ry) * TW / 2 * z0; V.toy = V.oy = V.H / 2 - ((rx + ry) * TH / 2 - 1.6 * ZH) * z0 + (V.W < 640 ? 24 : 0);
}
function zoomAt(f, sx, sy) { const nz = cl(V.tz * f, 0.2, 3); const k = nz / V.tz; V.tox = sx - (sx - V.tox) * k; V.toy = sy - (sy - V.toy) * k; V.tz = nz; }
function centerOn(x, y) { const [rx, ry] = rot(x, y); V.tox = V.W / 2 - (rx - ry) * TW / 2 * V.tz; V.toy = V.H / 2 - (rx + ry) * TH / 2 * V.tz; }

/* ---------- drawing primitives ---------- */
let g = null;
function path(pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
function poly(pts, fill, stroke, lw) { path(pts); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1; g.stroke(); } }
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function line(a, b, col, w) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
/* draw on a building face with a pixel-space transform: origin top-left, x along the wall, y down the wall */
function onFace(A, B, z0, z1, fn) {
  if (P(B.x, B.y, z1)[0] < P(A.x, A.y, z1)[0]) { const t = A; A = B; B = t; } // keep text reading left to right
  const a1 = P(A.x, A.y, z1), b1 = P(B.x, B.y, z1), a0 = P(A.x, A.y, z0);
  const ux = b1[0] - a1[0], uy = b1[1] - a1[1], vx = a0[0] - a1[0], vy = a0[1] - a1[1], lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy); if (lu < 2 || lv < 2) return;
  g.save(); g.setTransform(V.dpr * ux / lu, V.dpr * uy / lu, V.dpr * vx / lv, V.dpr * vy / lv, V.dpr * a1[0], V.dpr * a1[1]); fn(lu, lv); g.restore();
}
const NRM = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const frontFace = () => [0, 1, 2, 3].find(e => rv(NRM[e][0], NRM[e][1])[0] === 1);
/* a clay or glass volume. opt: glass (hex), win (ribbon windows), act (0..1 real activity, drives the night glow), screen, screenFace */
function box(x0, y0, x1, y1, z0, z1, opt) {
  opt = opt || {}; const c4 = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], base = opt.clay || PAL.clay, gl = opt.glass ? hexRGB(opt.glass) : null;
  for (let e = 0; e < 4; e++) {
    const [nx, ny] = rv(NRM[e][0], NRM[e][1]); if (nx + ny <= 0.01) continue;
    const A = { x: c4[e][0], y: c4[e][1] }, B = { x: c4[(e + 1) % 4][0], y: c4[(e + 1) % 4][1] }, f = lambert(NRM[e][0], NRM[e][1]) * (nx > ny ? 1 : 0.9);
    const face = [P(A.x, A.y, z0), P(B.x, B.y, z0), P(B.x, B.y, z1), P(A.x, A.y, z1)];
    if (gl) {
      const glow = (1 - L.day) * (0.25 + 0.75 * (opt.act || 0));
      const gr = g.createLinearGradient(face[3][0], face[3][1], face[0][0], face[0][1]);
      gr.addColorStop(0, rgbS(gl, f * (0.55 + 0.35 * L.day) + glow * 0.5, 0.92)); gr.addColorStop(1, rgbS(gl, f * (0.3 + 0.25 * L.day) + glow * 0.3, 0.95));
      path(face); g.fillStyle = gr; g.fill();
      onFace(A, B, z0, z1, (w, h) => { const n = Math.max(2, Math.round(w / (8 * V.z + 3))); g.strokeStyle = `rgba(255,255,255,${0.1 + 0.12 * L.day})`; g.lineWidth = 1; for (let i = 1; i < n; i++) { g.beginPath(); g.moveTo(i * w / n, 0); g.lineTo(i * w / n, h); g.stroke(); } g.fillStyle = `rgba(255,255,255,${0.08 + 0.1 * L.day})`; g.beginPath(); g.moveTo(w * 0.15, 0); g.lineTo(w * 0.32, 0); g.lineTo(w * 0.12, h); g.lineTo(0, h); g.lineTo(0, h * 0.6); g.closePath(); g.fill(); });
    } else {
      poly(face, rgbS(base, f));
      if (opt.win) onFace(A, B, z0, z1, (w, h) => windows(w, h, opt, e));
    }
    if (opt.screen && e === opt.screenFace % 4) onFace(A, B, z0, z1, opt.screen);
    line(face[0], face[3], `rgba(0,0,0,${0.08 + 0.06 * L.day})`, 1);
  }
  const top = c4.map(c => P(c[0], c[1], z1));
  poly(top, gl ? rgbS(gl, 0.75 + 0.25 * L.day, 0.95) : rgbS(base, 1.02 + 0.06 * L.day));
  g.strokeStyle = `rgba(255,255,255,${0.18 + 0.32 * L.day})`; g.lineWidth = Math.max(0.6, 0.9 * V.z); path(top); g.stroke();
  return top;
}
/* ribbon windows: dark glass by day; at night a share of them glows warm, set by the department's real activity */
function windows(w, h, opt, e) {
  const fl = Math.max(1, Math.round(h / (11 * V.z + 3))), rh = h / fl, cols = Math.max(1, Math.floor(w / (7 * V.z + 3))), cw = w / cols, act = opt.act || 0, night = 1 - L.day;
  for (let r = 0; r < fl; r++) {
    const y = r * rh + rh * 0.3, hh = rh * 0.42;
    g.fillStyle = `rgba(28,36,46,${0.55 + 0.3 * L.day})`; g.fillRect(w * 0.06, y, w * 0.88, hh);
    if (night > 0.05) for (let q = 0; q < cols; q++) { const s = rnd(opt.seed + e, r * 131 + q); if (s < 0.12 + act * 0.78) { g.fillStyle = rgba(PAL.glow, night * (0.45 + 0.5 * ((s * 7) % 1))); g.fillRect(Math.max(w * 0.06, q * cw + 1), y, cw - 2, hh); } }
  }
}
/* vertical cylinder; the iso image of a circle of radius r is an axis-aligned ellipse */
function cyl(cx, cy, r, z0, z1, opt) {
  opt = opt || {}; const b = P(cx, cy, z0), t = P(cx, cy, z1), rx = r * TW / Math.SQRT2 * V.z, ry = r * TH / Math.SQRT2 * V.z, base = opt.glass ? hexRGB(opt.glass) : (opt.clay || PAL.clay);
  const gr = g.createLinearGradient(b[0] - rx, 0, b[0] + rx, 0), sx = L.ux - L.uy; // screen-space sun side
  const lo = 0.6, hi = 0.66 + 0.34 * (0.4 + 0.6 * L.day), glow = opt.glass ? (1 - L.day) * (0.25 + 0.75 * (opt.act || 0)) * 0.4 : 0, al = opt.glass ? 0.93 : null;
  gr.addColorStop(0, rgbS(base, (sx < 0 ? hi : lo) + glow, al)); gr.addColorStop(0.5, rgbS(base, (hi + lo) / 2 + 0.05 + glow, al)); gr.addColorStop(1, rgbS(base, (sx < 0 ? lo : hi) + glow, al));
  g.beginPath(); g.moveTo(b[0] - rx, b[1]); g.ellipse(b[0], b[1], rx, ry, 0, Math.PI, 0, true); g.lineTo(t[0] + rx, t[1]); g.ellipse(t[0], t[1], rx, ry, 0, 0, Math.PI, true); g.closePath(); g.fillStyle = gr; g.fill();
  if (opt.bands) { g.strokeStyle = opt.glass ? 'rgba(255,255,255,0.18)' : `rgba(28,36,46,${0.5 + 0.3 * L.day})`; for (let k = 1; k <= opt.bands; k++) { const z = z0 + (z1 - z0) * k / (opt.bands + 1), c = P(cx, cy, z); g.lineWidth = Math.max(1, 2.2 * V.z); g.beginPath(); g.ellipse(c[0], c[1], rx, ry, 0, 0, Math.PI); g.stroke(); if (!opt.glass && L.day < 0.9) { g.strokeStyle = rgba(PAL.glow, (1 - L.day) * (0.2 + 0.7 * (opt.act || 0))); g.beginPath(); g.ellipse(c[0], c[1], rx, ry, 0, 0.2, Math.PI - 0.2); g.stroke(); g.strokeStyle = `rgba(28,36,46,${0.5 + 0.3 * L.day})`; } } }
  g.beginPath(); g.ellipse(t[0], t[1], rx, ry, 0, 0, TAU); g.fillStyle = rgbS(base, 1.02 + 0.06 * L.day, al); g.fill(); g.strokeStyle = `rgba(255,255,255,${0.18 + 0.3 * L.day})`; g.lineWidth = Math.max(0.6, 0.9 * V.z); g.stroke();
  return { t, rx, ry };
}
function dome(cx, cy, z, r, col, act) {
  const c = P(cx, cy, z), rx = r * TW / Math.SQRT2 * V.z, ry = r * TH / Math.SQRT2 * V.z, hz = r * ZH * 0.95 * V.z, glow = (1 - L.day) * (0.2 + 0.8 * act);
  const gr = g.createRadialGradient(c[0] - rx * 0.35 * (L.ux - L.uy), c[1] - hz * 0.7, 1, c[0], c[1] - hz * 0.3, rx * 1.1); const gc = hexRGB(col);
  gr.addColorStop(0, rgbS(gc, 0.95 + 0.3 * L.day + glow, 0.95)); gr.addColorStop(1, rgbS(gc, 0.35 + 0.25 * L.day + glow * 0.5, 0.95));
  g.beginPath(); g.ellipse(c[0], c[1], rx, ry, 0, 0, Math.PI); g.ellipse(c[0], c[1], rx, hz, 0, Math.PI, TAU); g.closePath(); g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 1; for (let k = -1; k <= 1; k++) { g.beginPath(); g.ellipse(c[0], c[1], rx * (0.45 + 0.27 * (k + 1)) * 0.6, hz, 0, Math.PI, TAU); g.stroke(); }
}
const placed = [];
const hitsRect = r => placed.some(q => r.x < q.x + q.w && r.x + r.w > q.x && r.y < q.y + q.h && r.y + r.h > q.y);
function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
/* placard: a small cream card with a coloured dot, like the labels pinned to an architectural model */
function placard(txt, x, y, col, size, avoid, kind) {
  g.font = `600 ${size}px "IBM Plex Sans",system-ui,sans-serif`; const dot = col ? size * 0.95 : 0, w = g.measureText(txt).width + size * 1.1 + dot, h = size * 1.75;
  const r = { x: x - w / 2, y: y - h, w, h };
  if (avoid) { const q = { x: r.x - 2, y: r.y - 2, w: r.w + 4, h: r.h + 4 }; if (hitsRect(q)) return null; placed.push(q); }
  const dark = kind === 'dark';
  g.fillStyle = 'rgba(0,0,0,0.28)'; rr(r.x + 1, r.y + 2, w, h, 4); g.fill();
  g.fillStyle = dark ? 'rgba(22,22,26,0.92)' : '#f3eee4'; rr(r.x, r.y, w, h, 4); g.fill();
  if (col) { g.fillStyle = col; g.beginPath(); g.arc(r.x + size * 0.55 + dot * 0.3, r.y + h / 2, size * 0.3, 0, TAU); g.fill(); }
  g.fillStyle = dark ? '#f1ede6' : '#211f1b'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(txt, r.x + size * 0.55 + dot, r.y + h / 2 + 0.5);
  return r;
}
function spark(vals, w, h, col) { if (vals.length < 2) return; g.beginPath(); vals.forEach((v, i) => { const x = i / (vals.length - 1) * w, y = h / 2 - cl(v, -1, 1) * h * 0.42; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.strokeStyle = col; g.lineWidth = 1.2; g.stroke(); }

/* ---------- live data screens on buildings (real values only) ---------- */
function bars3(p, w, h) { const cols = ['#20d49a', '#8a94a6', '#ff4d6a']; const bw = w / 3; for (let i = 0; i < 3; i++) { const v = p ? p[i] : 0, bh = v * h * 0.8; g.fillStyle = cols[i]; g.fillRect(i * bw + bw * 0.2, h - bh - h * 0.06, bw * 0.6, bh); } }
function screenBg(w, h) { g.fillStyle = '#0d1013'; g.fillRect(w * 0.08, h * 0.12, w * 0.84, h * 0.6); g.strokeStyle = `rgba(255,255,255,${0.12 + 0.2 * L.day})`; g.lineWidth = 1; g.strokeRect(w * 0.08, h * 0.12, w * 0.84, h * 0.6); g.translate(w * 0.1, h * 0.14); return [w * 0.8, h * 0.56]; }
function txt(t, x, y, size, col, align) { g.font = `600 ${size}px "IBM Plex Mono",monospace`; g.fillStyle = col; g.textAlign = align || 'left'; g.textBaseline = 'top'; g.fillText(t, x, y); }
const INK = '#ece6da';
const SCREENS = {
  cmd: (w, h) => { const [W, H] = screenBg(w, h), px = M.px.slice(-180).map(p => p.p); if (px.length > 2) { const lo = Math.min(...px), hi = Math.max(...px), s = px.map(v => (hi > lo ? (v - lo) / (hi - lo) : 0.5) * 2 - 1); spark(s, W, H * 0.8, D.cmd.col); } if (Number.isFinite(M.price)) txt(U.usd(M.price), 2, H * 0.72, Math.max(7, H * 0.2), INK); },
  pred: (w, h) => { const [W, H] = screenBg(w, h), a = E.E5.cur, b = E.E15.cur; g.save(); bars3(a && a.P, W / 2 - 4, H); g.translate(W / 2 + 4, 0); bars3(b && b.P, W / 2 - 4, H); g.restore(); txt('5m', 2, 1, Math.max(6, H * 0.16), ENVC['5m']); txt('15m', W / 2 + 6, 1, Math.max(6, H * 0.16), ENVC['15m']); },
  day: (w, h) => { const [W, H] = screenBg(w, h), hz = E.ED.hz || []; hz.slice(0, 7).forEach((z, i) => { const bw = W / 7, e = z.P ? z.P[0] - z.P[2] : 0; g.fillStyle = e >= 0 ? '#20d49a' : '#ff4d6a'; const bh = cl(ab(e) * 4, 0.04, 1) * H * 0.45; g.fillRect(i * bw + bw * 0.2, e >= 0 ? H / 2 - bh : H / 2, bw * 0.6, bh); }); g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(0, H / 2, W, 1); },
  vol: (w, h) => { const [, H] = screenBg(w, h), o = AG.v5 && AG.v5.out; txt('σ 5m', 2, 1, Math.max(6, H * 0.18), D.vol.col); txt(o && Number.isFinite(o.sig) ? (o.sig * 100).toFixed(3) + '%' : '—', 2, H * 0.36, Math.max(7, H * 0.3), INK); },
  liq: (w, h) => { const [W, H] = screenBg(w, h), s = AG.l5 ? AG.l5.out.s : 0; g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(0, H * 0.45, W, H * 0.12); g.fillStyle = s >= 0 ? '#20d49a' : '#ff4d6a'; const bw = ab(s) * W / 2; g.fillRect(s >= 0 ? W / 2 : W / 2 - bw, H * 0.45, bw, H * 0.12); txt('Book ' + fmtS(s), 2, 1, Math.max(6, H * 0.18), D.liq.col); },
  res: (w, h) => { const [, H] = screenBg(w, h), o = AG.h5 && AG.h5.out; txt('Hurst', 2, 1, Math.max(6, H * 0.18), D.res.col); txt(o && Number.isFinite(o.H) ? o.H.toFixed(3) : '—', 2, H * 0.36, Math.max(7, H * 0.3), INK); },
  mac: (w, h) => { const [, H] = screenBg(w, h), m = BQ.News && BQ.News.on() ? BQ.News.metrics() : null; txt('News 1h', 2, 1, Math.max(6, H * 0.18), D.mac.col); txt(m && m.has ? m.n60 + ' · ' + m.level : '—', 2, H * 0.36, Math.max(7, H * 0.26), INK); },
  val: (w, h) => { const [W, H] = screenBg(w, h), rows = BQ.Ledger ? [...BQ.Ledger.rows['5m'].values()].filter(f => f.st === 'done').slice(-12) : []; rows.forEach((f, i) => { g.fillStyle = f.win ? '#20d49a' : '#ff4d6a'; g.beginPath(); g.arc((i + 0.5) * W / 12, H * 0.55, Math.max(1.2, Math.min(W / 30, H * 0.14)), 0, TAU); g.fill(); }); txt('5m scored', 2, 1, Math.max(6, H * 0.18), D.val.col); },
  data: (w, h) => { const [, H] = screenBg(w, h), f = C.procs.feed; txt('Feed', 2, 1, Math.max(6, H * 0.18), D.data.col); txt(f.n ? `${f.n} calls · ${f.ms || 0} ms` : '—', 2, H * 0.36, Math.max(7, H * 0.26), INK); },
  opt: (w, h, now) => { const [W, H] = screenBg(w, h), t = `BTC ${Number.isFinite(M.price) ? U.usd(M.price) : '—'}   5m ${E.E5.cur && E.E5.cur.call || '—'}   15m ${E.E15.cur && E.E15.cur.call || '—'}   DAY ${E.ED.cur && E.ED.cur.assess || '—'}   `; g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.font = `600 ${Math.max(7, H * 0.38)}px "IBM Plex Mono",monospace`; const tw = g.measureText(t).width, off = (now / 30) % tw; g.fillStyle = D.opt.col; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(t + t, -off, H / 2); g.restore(); },
};

/* ---------- buildings: static massing per style (lot coordinates), drawn as clay with coloured glass ---------- */
/* part: [type, ...]  b = box [x0,y0,x1,y1,z0,z1,flags]  c = cylinder [cx,cy,r,z0,z1,flags]  flags: g glass, w windows, s screen */
const MASS = {
  tower: [['b', 0, 0, 4, 4, 0, 3, 'ws'], ['b', 0.5, 0.5, 3.5, 3.5, 3, 6.2, 'w'], ['b', 1, 1, 3, 3, 6.2, 8.2, 'g']],
  institute: [['b', 0, 0, 4.4, 4.4, 0, 1.8, 'ws'], ['b', 0.6, 0.6, 3.8, 3.8, 1.8, 3.4, 'w'], ['b', 1.2, 1.2, 3.2, 3.2, 3.4, 4.6, 'g']],
  observatory: [['b', 0, 0, 4.2, 4.2, 0, 2.4, 'ws'], ['c', 2.1, 2.1, 1.5, 2.4, 2.9, '']],
  datacenter: [['b', 0, 0, 4.6, 3.4, 0, 1.7, 'ws'], ['b', 0.3, 3.4, 2.4, 4.4, 0, 1.1, 'w']],
  lab: [['b', 0, 0, 4.2, 4.2, 0, 2.8, 'ws']],
  hq: [['b', 0, 0, 4.4, 4.4, 0, 2.2, 'w'], ['b', 0.6, 0.6, 3.8, 3.8, 2.2, 6.0, 'gs'], ['b', 1.1, 1.1, 3.3, 3.3, 6.0, 6.5, '']],
  ops: [['c', 2.2, 2.2, 2.1, 0, 2.6, 'w'], ['c', 2.2, 2.2, 1.7, 2.6, 3.6, 'g']],
  twin: [['b', 0, 0, 1.8, 4.2, 0, 4.8, 'ws'], ['b', 2.4, 0, 4.2, 4.2, 0, 3.8, 'w'], ['b', 1.8, 1.4, 2.4, 2.6, 2.4, 2.9, 'g']],
  exchange: [['b', 0, 0, 4.4, 4.4, 0, 3.0, 'w'], ['b', -0.05, -0.05, 4.45, 4.45, 3.0, 3.45, 'S'], ['b', 0.4, 0.4, 4.0, 4.0, 3.45, 4.2, 'g']],
  validation: [['b', 0, 0, 4.2, 4.2, 0, 2.6, 'ws'], ['b', 1.0, 1.0, 3.2, 3.2, 2.6, 3.4, 'g']],
  floor: [['b', 0, 0, 4.6, 4.6, 0, 1.9, 'ws']],
  library: [['b', 0, 0, 4.0, 4.0, 0, 1.6, 'ws'], ['c', 2.0, 2.0, 1.5, 1.6, 3.0, 'g']],
};
const HEIGHT = { tower: 10.4, institute: 5.8, observatory: 4.2, datacenter: 3.6, lab: 4.3, hq: 7.4, ops: 4.6, twin: 4.8, exchange: 4.2, validation: 4.4, floor: 2.4, library: 4.4 };
const ORIGIN = k => { const b = blk(k); return { X0: b.x + 0.6, Y0: b.y + 0.6 }; };
function deptAct(k, now) { const ag = C.deptAgents(k); const n = ag.filter(ca => ACTIVE.has(stateOf(ca, now))).length; return ag.length ? n / ag.length : PROCS.some(p => p.dept === k && now - C.procs[p.id].lastAt < 60000) ? 0.7 : 0.08; }
/* shadows: the base footprint plus its copy shifted away from the sun by height × k, unioned into one fill */
function hull(p) { p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); } for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); } up.pop(); lo.pop(); return lo.concat(up); }
function inPoly(x, y, pts) { let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins; } return ins; }
function shadowPts(fp, z0, z1) { const ox = -L.ux * L.k, oy = -L.uy * L.k, pts = []; for (const [x, y] of fp) { pts.push(P(x + ox * z0, y + oy * z0, 0)); pts.push(P(x + ox * z1, y + oy * z1, 0)); } return hull(pts); }
const ring12 = (cx, cy, r) => Array.from({ length: 12 }, (_, i) => [cx + r * Math.cos(i * TAU / 12), cy + r * Math.sin(i * TAU / 12)]);
function addShadow(pts) { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
function shadows(now) {
  g.beginPath();
  for (const d of DEPTS) { const { X0, Y0 } = ORIGIN(d.k); for (const p of MASS[d.style]) { if (p[0] === 'b') addShadow(shadowPts([[X0 + p[1], Y0 + p[2]], [X0 + p[3], Y0 + p[2]], [X0 + p[3], Y0 + p[4]], [X0 + p[1], Y0 + p[4]]], 0, p[6])); else addShadow(shadowPts(ring12(X0 + p[1], Y0 + p[2], p[3]), 0, p[5])); }
    if (d.style === 'lab') addShadow(shadowPts(ring12(X0 + 2.1, Y0 + 2.1, 1.1), 0, 4.2)); if (d.style === 'tower') addShadow(shadowPts([[X0 + 1.95, Y0 + 1.95], [X0 + 2.05, Y0 + 2.05]], 0, 10.4)); }
  for (const t of TREES) addShadow(shadowPts(ring12(t.x, t.y, 0.32 * t.s), 0, 1.2 * t.s));
  for (const ca of C.list) addShadow(shadowPts([[ca.desk.x - 0.35, ca.desk.y - 0.25], [ca.desk.x + 0.35, ca.desk.y - 0.25], [ca.desk.x + 0.35, ca.desk.y + 0.25], [ca.desk.x - 0.35, ca.desk.y + 0.25]], 0, 0.5));
  g.fillStyle = `rgba(18,14,10,${L.sh})`; g.fill('nonzero');
}
function building(d, now, hits) {
  const { X0, Y0 } = ORIGIN(d.k), col = d.col, act = deptAct(d.k, now), fl = C.flashes[d.k], ff = frontFace(), sc = (w, h) => SCREENS[d.k] && SCREENS[d.k](w, h, now);
  const parts = MASS[d.style];
  for (const p of parts) {
    const f = p[p.length - 1], opt = { act, seed: d.k, glass: f.includes('g') ? col : null, win: f.includes('w') };
    if (f.includes('s')) { opt.screen = sc; opt.screenFace = ff; } if (f.includes('S')) { opt.screen = (w, h) => SCREENS.opt(w, h, now); opt.screenFace = ff; opt.clay = PAL.clayWarm; }
    if (p[0] === 'b') box(X0 + p[1], Y0 + p[2], X0 + p[3], Y0 + p[4], p[5], p[6], opt); else cyl(X0 + p[1], Y0 + p[2], p[3], p[4], p[5], Object.assign(opt, { bands: opt.win ? 2 : 0 }));
  }
  DECOR[d.style] && DECOR[d.style](X0, Y0, col, now, act);
  if (fl && fl.until > now) { const a = cl((fl.until - now) / 1500, 0, 1), t = P(X0 + 2.2, Y0 + 2.2, 0.02); g.fillStyle = rgba(fl.col, 0.2 * a); g.beginPath(); g.ellipse(t[0], t[1], 80 * V.z, 40 * V.z, 0, 0, TAU); g.fill(); }
  const fp = [[X0, Y0], [X0 + 4.6, Y0], [X0 + 4.6, Y0 + 4.6], [X0, Y0 + 4.6]], H = HEIGHT[d.style];
  hits.blds.push({ k: d.k, hull: hull(fp.map(p => P(p[0], p[1], 0)).concat(fp.map(p => P(p[0], p[1], H)))) });
  return { lp: P(X0 + 2.2, Y0 + 2.2, H + 0.6), d };
}
/* decorations: each moves only on real state — beacon on forecasts, uplink and fans on feed calls, dish on headlines, trust bars from agent memory */
const age = id => Date.now() - (C.procs[id].lastAt || 0);
const DECOR = {
  tower: (X0, Y0, col, now) => { const a = P(X0 + 2, Y0 + 2, 8.2), b = P(X0 + 2, Y0 + 2, 10.4), fl = C.flashes['pred-beacon'], on = fl && fl.until > now; line(a, b, rgbS(PAL.clay, 0.85), Math.max(1, 1.8 * V.z)); g.fillStyle = on ? '#fff' : rgba(col, 0.75); g.beginPath(); g.arc(b[0], b[1], (on ? 4.5 : 2.6) * V.z, 0, TAU); g.fill(); if (on) { g.strokeStyle = rgba(col, 0.6 * (fl.until - now) / 2500); g.lineWidth = 1.5; g.beginPath(); g.arc(b[0], b[1], (6 + (now - fl.at) / 50) * V.z, 0, TAU); g.stroke(); } },
  institute: (X0, Y0, col, now) => { const live = age('lab') < 60000, c = P(X0 + 2.2, Y0 + 2.2, 4.6); g.save(); g.translate(c[0], c[1] - 8 * V.z); g.scale(1, 0.42); g.strokeStyle = rgbS(PAL.clay, 0.8); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 26 * V.z, 0, TAU); g.stroke(); if (live) { const a = now / 1600; g.fillStyle = col; g.beginPath(); g.arc(Math.cos(a) * 26 * V.z, Math.sin(a) * 26 * V.z, 3.4 * V.z, 0, TAU); g.fill(); } g.restore(); },
  observatory: (X0, Y0, col, now, act) => { dome(X0 + 2.1, Y0 + 2.1, 2.9, 1.25, col, act); const fl = C.flashes.mac, on = fl && fl.until > now, t = P(X0 + 3.6, Y0 + 0.6, 3.6), b = P(X0 + 3.6, Y0 + 0.6, 2.4); line(b, t, rgbS(PAL.clay, 0.8), 2 * V.z); g.save(); g.translate(t[0], t[1]); g.rotate(-0.5 + (age('news') < 120000 ? Math.sin(now / 5000) * 0.35 : 0)); g.fillStyle = rgbS(PAL.clay, 1); g.beginPath(); g.ellipse(0, 0, 13 * V.z, 6.5 * V.z, 0, 0, Math.PI); g.closePath(); g.fill(); g.strokeStyle = rgba(col, 0.8); g.lineWidth = 1; g.stroke(); g.restore(); if (on) { g.strokeStyle = rgba(col, 0.7); for (let k = 1; k < 3; k++) { g.beginPath(); g.arc(t[0], t[1] - 5 * V.z, (7 * k + (now - fl.at) / 60) * V.z, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } } },
  datacenter: (X0, Y0, col, now) => {
    const spin = age('feed') < 5000; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const c = P(X0 + 0.9 + i * 1.4, Y0 + 0.9 + j * 1.5, 1.7); g.fillStyle = rgbS(PAL.clay, 0.78); g.beginPath(); g.ellipse(c[0], c[1], 13 * V.z, 6.5 * V.z, 0, 0, TAU); g.fill(); g.strokeStyle = rgbS(PAL.clay, 0.55); g.lineWidth = Math.max(1, 1.4 * V.z); const a0 = spin ? now / 140 + i + j : i + j; for (let k = 0; k < 3; k++) { const a = a0 + k * TAU / 3; g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[0] + Math.cos(a) * 11 * V.z, c[1] + Math.sin(a) * 5.5 * V.z); g.stroke(); } }
    const b = P(X0 + 4.1, Y0 + 3.9, 1.1), t = P(X0 + 4.1, Y0 + 3.9, 4.0), ag = age('feed'); line(b, t, rgbS(PAL.clay, 0.85), 1.6 * V.z); line(P(X0 + 3.85, Y0 + 3.9, 3.0), P(X0 + 4.35, Y0 + 3.9, 3.0), rgbS(PAL.clay, 0.85), 1.2 * V.z);
    if (ag < 1200) { g.strokeStyle = rgba(col, 1 - ag / 1200); g.lineWidth = 1.5; for (let k = 1; k <= 2; k++) { g.beginPath(); g.arc(t[0], t[1], (4 + k * 5 + ag / 80) * V.z, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } }
    g.fillStyle = ag < 1200 ? '#fff' : rgba(col, 0.8); g.beginPath(); g.arc(t[0], t[1], 2.4 * V.z, 0, TAU); g.fill();
  },
  lab: (X0, Y0, col, now, act) => dome(X0 + 2.1, Y0 + 2.1, 2.8, 1.45, col, act),
  hq: (X0, Y0, col, now) => { const c = P(X0 + 2.2, Y0 + 2.2, 6.5), ag = now - (E.tickAt || 0), pulse = ag < 500 ? 1 - ag / 500 : 0; g.save(); g.translate(c[0], c[1]); g.scale(1, 0.5); g.strokeStyle = rgba(col, 0.35 + 0.5 * pulse); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, (16 + 6 * pulse) * V.z, 0, TAU); g.stroke(); g.restore(); const t = P(X0 + 2.2, Y0 + 2.2, 7.4); line(c, t, rgbS(PAL.clay, 0.85), 1.4 * V.z); g.fillStyle = ag < 2500 ? rgba(col, 0.6 + 0.4 * pulse) : 'rgba(140,140,150,0.6)'; g.beginPath(); g.arc(t[0], t[1], 2.4 * V.z, 0, TAU); g.fill(); },
  ops: (X0, Y0, col, now) => { // one bar per agent, height = its trust multiplier in the current regime (agent memory)
    const n = C.list.length, cz = 3.6; C.list.forEach((ca, i) => { const tr = trustOf(ca), a = i / n * TAU, x = X0 + 2.2 + Math.cos(a) * 1.25, y = Y0 + 2.2 + Math.sin(a) * 1.25; ca._ops = { x, y }; }); const order = C.list.slice().sort((p, q) => depth(p._ops.x, p._ops.y) - depth(q._ops.x, q._ops.y));
    for (const ca of order) { const tr = trustOf(ca), b = P(ca._ops.x, ca._ops.y, cz), t = P(ca._ops.x, ca._ops.y, cz + 0.25 + (tr - 0.5) * 1.1), c = tr > 1.02 ? '#4cc38a' : tr < 0.98 ? '#e0645c' : rgbS(PAL.clay, 0.9); line(b, t, c, Math.max(1.5, 3 * V.z)); }
    if (age('memory') < 2500) { const c = P(X0 + 2.2, Y0 + 2.2, cz); g.strokeStyle = rgba(col, 0.6); g.lineWidth = 1.5; g.beginPath(); g.ellipse(c[0], c[1], (20 + (2500 - age('memory')) / 80) * V.z, (10 + (2500 - age('memory')) / 160) * V.z, 0, 0, TAU); g.stroke(); }
  },
  twin: () => {},
  exchange: () => {},
  validation: (X0, Y0, col, now) => { const fl = C.flashes.val, on = fl && fl.until > now, c = P(X0 + 2.1, Y0 + 2.1, 4.2), k = on ? fl.col : rgbS(PAL.clay, 0.95); g.strokeStyle = k; g.lineWidth = 3.4 * V.z; g.lineCap = 'round'; g.beginPath(); g.moveTo(c[0] - 9 * V.z, c[1]); g.lineTo(c[0] - 3 * V.z, c[1] + 6 * V.z); g.lineTo(c[0] + 10 * V.z, c[1] - 8 * V.z); g.stroke(); g.lineCap = 'butt'; },
  library: (X0, Y0, col, now) => { // the brain: one node per kind of note, linked; size = how many notes of that kind; pulses on real brain events
    const K = BQ.KB, st = K && K.state !== 'init' ? K.stats() : null, kinds = ['app', 'wiki', 'raw', 'output'], z = 3.2, cx = X0 + 2.0, cy = Y0 + 2.0;
    const pts = kinds.map((k, i) => { const a = i / kinds.length * TAU + 0.4, n = st ? st.byKind[k] || 0 : 0; return { p: P(cx + Math.cos(a) * 1.0, cy + Math.sin(a) * 1.0, z + 0.6), n }; }), top = P(cx, cy, z + 1.1);
    const ag = age('kb'), lit = ag < 2500 ? 1 - ag / 2500 : 0;
    for (const q of pts) line(q.p, top, rgba(col, 0.35 + 0.5 * lit), Math.max(1, 1.4 * V.z));
    for (const q of pts) { g.fillStyle = q.n ? rgba(col, 0.85) : rgbS(PAL.clay, 0.7); g.beginPath(); g.arc(q.p[0], q.p[1], (1.6 + Math.min(3, Math.log1p(q.n))) * V.z, 0, TAU); g.fill(); }
    g.fillStyle = lit ? '#fff' : rgba(col, 0.95); g.beginPath(); g.arc(top[0], top[1], (2.6 + 2 * lit) * V.z, 0, TAU); g.fill();
  },
  floor: (X0, Y0) => { for (let i = 0; i < 7; i++) { const hz = E.ED.hz && E.ED.hz[i], e = hz && hz.P ? hz.P[0] - hz.P[2] : 0, x = X0 + 0.6 + i * 0.55, y = Y0 + 2.3, b = P(x, y, 1.9), t = P(x, y, 1.9 + 0.15 + cl(ab(e) * 6, 0, 1.2)); line(b, t, e >= 0 ? '#3fbf8a' : '#e0645c', Math.max(2, 4 * V.z)); } },
};

/* ---------- environment: board, roads, trees, lamps, park ---------- */
const TREES = [], LAMPS = [];
(() => {
  const spots = [[0.25, 7.75], [4.9, 7.8], [7.8, 0.25], [7.8, 4.9]];
  for (const d of DEPTS) { const b = blk(d.k); spots.forEach((s, n) => { if (rnd(d.k, n) < 0.8) TREES.push({ x: b.x + s[0], y: b.y + s[1], s: 0.8 + rnd(d.k, n + 9) * 0.45, k: d.k + n }); }); }
  const pb = blkIJ(PARK.i, PARK.j); for (let n = 0; n < 16; n++) { const x = pb.x + 0.6 + rnd('park', n) * 6.8, y = pb.y + 0.6 + rnd('park', n + 50) * 6.8; if (Math.hypot(x - pb.x - 6.4, y - pb.y - 6.4) < 1.4 || (x - pb.x < 5.4 && y - pb.y < 5.4)) continue; TREES.push({ x, y, s: 0.8 + rnd('park', n + 99) * 0.6, k: 'p' + n }); }
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 3; j++) LAMPS.push({ x: i * 10 + 1 - 0.85, y: j * 10 + 1 - 0.85 });
})();
function board() {
  const e0 = -0.7, ex = WX + 0.7, ey = WY + 0.7, T = 1.2;
  const sh = P(CX, CY, -T); g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(sh[0], sh[1] + 30 * V.z, (WX + WY) * TW * 0.42 * V.z, (WX + WY) * TH * 0.42 * V.z, 0, 0, TAU); g.fill();
  const c4 = [[e0, e0], [ex, e0], [ex, ey], [e0, ey]];
  for (let e = 0; e < 4; e++) { const [nx, ny] = rv(NRM[e][0], NRM[e][1]); if (nx + ny <= 0.01) continue; const A = c4[e], B = c4[(e + 1) % 4]; const face = [P(A[0], A[1], -T), P(B[0], B[1], -T), P(B[0], B[1], 0), P(A[0], A[1], 0)]; poly(face, rgbS(PAL.wood, lambert(NRM[e][0], NRM[e][1]) * (nx > ny ? 1 : 0.85)));
    onFace({ x: A[0], y: A[1] }, { x: B[0], y: B[1] }, -T, 0, (w, h) => { g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(0, h * k / 4 + Math.sin(k) * 2); g.bezierCurveTo(w * 0.3, h * k / 4 - 3, w * 0.6, h * k / 4 + 3, w, h * k / 4); g.stroke(); } g.fillStyle = '#f3eee4'; g.font = `600 ${cl(9 * V.z, 7, 11)}px "IBM Plex Mono",monospace`; g.textBaseline = 'middle'; g.textAlign = 'right'; if (e === frontFace() && w > 200) g.fillText('QUANTUM CITY · 1:500', w - 14, h / 2); }); }
  poly(c4.map(c => P(c[0], c[1], 0)), rgbS(PAL.road, 1));
  g.strokeStyle = `rgba(255,255,255,${0.1 + 0.25 * L.day})`; g.lineWidth = 1; path(c4.map(c => P(c[0], c[1], 0))); g.stroke();
  // lots with a pavement rim and road markings
  const lots = DEPTS.map(d => blk(d.k)).concat([blkIJ(PARK.i, PARK.j)]);
  for (const b of lots) { poly([P(b.x - 0.15, b.y - 0.15), P(b.x + 8.15, b.y - 0.15), P(b.x + 8.15, b.y + 8.15), P(b.x - 0.15, b.y + 8.15)], rgbS(PAL.walk, 1)); poly([P(b.x, b.y), P(b.x + 8, b.y), P(b.x + 8, b.y + 8), P(b.x, b.y + 8)], rgbS(PAL.lot, 1)); }
  g.setLineDash([6 * V.z, 8 * V.z]); g.strokeStyle = `rgba(240,232,210,${0.18 + 0.3 * L.day})`; g.lineWidth = Math.max(0.8, 1.1 * V.z);
  for (let k = 0; k <= 4; k++) { const a = P(k * 10 + 1, 0), b = P(k * 10 + 1, WY); line(a, b, g.strokeStyle, g.lineWidth); }
  for (let k = 0; k <= 3; k++) { const a = P(0, k * 10 + 1), b = P(WX, k * 10 + 1); line(a, b, g.strokeStyle, g.lineWidth); }
  g.setLineDash([]);
  // park: lawn and pond (no department, not clickable)
  const pb = blkIJ(PARK.i, PARK.j); poly([P(pb.x + 0.3, pb.y + 0.3), P(pb.x + 7.7, pb.y + 0.3), P(pb.x + 7.7, pb.y + 7.7), P(pb.x + 0.3, pb.y + 7.7)], rgbS(PAL.grass, 1));
  const pc = P(pb.x + 6.4, pb.y + 6.4, 0); g.fillStyle = rgbS(PAL.water, 1); g.beginPath(); g.ellipse(pc[0], pc[1], 1.0 * TW / Math.SQRT2 * V.z, 0.8 * TH / Math.SQRT2 * V.z, 0, 0, TAU); g.fill(); g.strokeStyle = `rgba(255,255,255,${0.15 + 0.25 * L.day})`; g.stroke();
  // lawns in each lot corner
  for (const d of DEPTS) { const b = blk(d.k); poly([P(b.x + 0.1, b.y + 5.2), P(b.x + 0.6, b.y + 5.2), P(b.x + 0.6, b.y + 7.9), P(b.x + 0.1, b.y + 7.9)], rgbS(PAL.grass, 0.95)); poly([P(b.x + 5.2, b.y + 0.1), P(b.x + 7.9, b.y + 0.1), P(b.x + 7.9, b.y + 0.6), P(b.x + 5.2, b.y + 0.6)], rgbS(PAL.grass, 0.95)); }
}
function treeDraw(t) {
  const s = t.s * V.z, b = P(t.x, t.y, 0), f = lambert(-0.7, -0.7), c1 = rgbS(PAL.tree, 0.85 + 0.1 * rnd(t.k, 1)), c2 = rgbS(PAL.tree, 1.08 * f + 0.1);
  line(b, [b[0], b[1] - 10 * s], rgbS(PAL.wood, 1), Math.max(1, 2 * s));
  g.fillStyle = c1; g.beginPath(); g.arc(b[0], b[1] - 15 * s, 8 * s, 0, TAU); g.fill();
  g.fillStyle = c2; g.beginPath(); g.arc(b[0] - 2 * s * (L.uy - L.ux) * 0.5, b[1] - 18 * s, 5.5 * s, 0, TAU); g.fill();
}
function lampDraw(l, now) {
  const b = P(l.x, l.y, 0), t = P(l.x, l.y, 1.1), night = 1 - L.day; line(b, t, rgbS(PAL.clay, 0.55), Math.max(1, 1.3 * V.z));
  if (night > 0.1) { const gr = g.createRadialGradient(b[0], b[1], 0, b[0], b[1], 34 * V.z); gr.addColorStop(0, rgba(PAL.glow, 0.28 * night)); gr.addColorStop(1, rgba(PAL.glow, 0)); g.fillStyle = gr; g.beginPath(); g.ellipse(b[0], b[1], 34 * V.z, 17 * V.z, 0, 0, TAU); g.fill(); }
  g.fillStyle = night > 0.1 ? rgba(PAL.glow, 0.5 + 0.5 * night) : rgbS(PAL.clay, 1); g.beginPath(); g.arc(t[0], t[1], 2.2 * V.z, 0, TAU); g.fill();
}

/* ---------- desks, consoles, characters ---------- */
function desk(ca, now) {
  const x = ca.desk.x, y = ca.desk.y; box(x - 0.35, y - 0.25, x + 0.35, y + 0.25, 0, 0.32, { clay: PAL.clayWarm });
  const p = P(x, y, 0.32), w = 15 * V.z, h = 10 * V.z, st = stateOf(ca, now), on = ACTIVE.has(st) && ca.phase === 'home';
  g.fillStyle = '#121518'; g.fillRect(p[0] - w / 2, p[1] - h - 4 * V.z, w, h); g.fillStyle = rgbS(PAL.clay, 0.7); g.fillRect(p[0] - 1, p[1] - 4 * V.z, 2, 4 * V.z);
  if (V.z > 0.5 && ca.hist.length > 1 && on) { g.save(); g.translate(p[0] - w / 2 + 1, p[1] - h - 4 * V.z + 1); spark(ca.hist, w - 2, h - 2, ca.a.out.s >= 0 ? '#3fdc9f' : '#ff6b7f'); g.restore(); }
  if (on && L.day < 0.6) { g.fillStyle = rgba(ENVC[ca.a.env], 0.12 * (1 - L.day)); g.beginPath(); g.ellipse(p[0], p[1] + 2 * V.z, 16 * V.z, 7 * V.z, 0, 0, TAU); g.fill(); }
}
function consoleP(pr, now) {
  const q = loc(pr.dept, pr.at[0], pr.at[1]), col = D[pr.dept].col, ag = now - (C.procs[pr.id].lastAt || 0), live = pr.id === 'orch' ? now - (E.tickAt || 0) < 2500 : ag < 60000;
  box(q.x - 0.28, q.y - 0.28, q.x + 0.28, q.y + 0.28, 0, 0.65, { clay: PAL.clayWarm });
  const t = P(q.x, q.y, 0.65); g.fillStyle = live ? (ag < 1500 || pr.id === 'orch' ? '#ffffff' : col) : 'rgba(120,124,135,0.7)'; g.beginPath(); g.arc(t[0], t[1] - 3 * V.z, (live ? 3 : 2.2) * V.z, 0, TAU); g.fill();
  if (live) { g.strokeStyle = rgba(col, 0.4); g.lineWidth = 1; g.beginPath(); g.arc(t[0], t[1] - 3 * V.z, (6 + (ag < 1500 ? ag / 150 : 0)) * V.z, 0, TAU); g.stroke(); }
  return { x: t[0], y: t[1], pr, live };
}
const STCOL = { Error: '#ff4d6a', Waiting: '#f5c542', Idle: '#7b8494', Offline: '#5b6270', Completed: '#20d49a', Communicating: '#27d3f5', Reporting: '#c4f25a', Learning: '#e879f9', Walking: '#ece6da', Thinking: '#a78bfa', Researching: '#7c9cff', Analyzing: '#3ee0c8', Working: '#ece6da' };
/* a painted scale-model figure: environment colour, walk cycle when walking, typing arms at the desk, a raised arm when talking */
function figure(x, y, look, st, walk, now, sel, dim) {
  const s = Math.max(0.42, V.z) * 1.15 * look.h, walking = st === 'Walking', talk = st === 'Communicating' || st === 'Reporting' || st === 'Learning', typing = ['Working', 'Researching', 'Analyzing', 'Thinking'].includes(st);
  const sw = walking ? Math.sin(walk * TAU) : 0, bob = walking ? ab(Math.cos(walk * TAU)) * 1.3 * s : Math.sin(now / 900 + look.seed) * 0.35 * s, err = st === 'Error' && Math.floor(now / 300) % 2;
  const sho = { x: (-L.ux + L.uy) * L.k * 6 * s, y: (-L.ux - L.uy) * L.k * 3 * s };
  g.fillStyle = `rgba(18,14,10,${L.sh + 0.1})`; g.beginPath(); g.ellipse(x + sho.x * 0.6, y + sho.y * 0.6, 5.5 * s, 2.4 * s, 0, 0, TAU); g.fill();
  const rc = sel ? '#ffffff' : STCOL[st] || '#ece6da'; g.strokeStyle = rgba(rc.length === 7 ? rc : '#ece6da', sel ? 1 : 0.75); g.lineWidth = sel ? 2 : 1.3; g.beginPath(); g.ellipse(x, y, 8 * s, 3.6 * s, 0, 0, TAU); g.stroke();
  g.globalAlpha = dim ? 0.55 : 1; g.lineCap = 'round';
  const body = hexRGB(look.col), dark = rgbS(body, 0.42 * look.tone), cloth = err ? '#ff4d6a' : rgbS(body, look.tone * (0.75 + 0.25 * L.day) + 0.08), hip = y - 9 * s - bob;
  line([x - 1.6 * s, hip], [x - 1.6 * s + sw * 3 * s, y - (sw > 0 ? sw * 1.5 * s : 0)], dark, 2.4 * s);
  line([x + 1.6 * s, hip], [x + 1.6 * s - sw * 3 * s, y - (sw < 0 ? -sw * 1.5 * s : 0)], dark, 2.4 * s);
  g.fillStyle = cloth; rr(x - 4 * s, hip - 9.5 * s, 8 * s, 10.5 * s, 3 * s); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.16)'; rr(x - 4 * s, hip - 9.5 * s, 3 * s, 10.5 * s, 2 * s); g.fill();
  const sh = hip - 8 * s, typ = typing ? Math.sin(now / 110 + look.seed * 3) * 1.1 * s : 0, arm = rgbS(body, look.tone * 0.85);
  line([x - 4.3 * s, sh], [x - 5 * s - (walking ? sw * 2.5 * s : 0) + (typing ? 2 * s : 0), sh + 7 * s - (typing ? 2.5 * s + typ : 0)], arm, 2 * s);
  if (talk) line([x + 4.3 * s, sh], [x + 7 * s, sh - 5 * s + Math.sin(now / 260) * 1.2 * s], arm, 2 * s);
  else line([x + 4.3 * s, sh], [x + 5 * s + (walking ? sw * 2.5 * s : 0) - (typing ? 2 * s : 0), sh + 7 * s - (typing ? 2.5 * s - typ : 0)], arm, 2 * s);
  const hy = hip - 13.5 * s; g.fillStyle = '#efe4d2'; g.beginPath(); g.arc(x, hy, 3.7 * s, 0, TAU); g.fill();
  g.fillStyle = ['#2b2420', '#6d4a30', '#d9cdb7', rgbS(body, 0.5)][look.hair];
  if (look.hair === 3) { g.beginPath(); g.arc(x, hy - 0.6 * s, 3.9 * s, Math.PI, TAU); g.fill(); g.fillRect(x - 3.9 * s, hy - 1 * s, 7.8 * s + 2 * s, 1.2 * s); }
  else { g.beginPath(); g.arc(x, hy - 0.4 * s, 3.8 * s, Math.PI * 1.05, Math.PI * 1.95); g.fill(); }
  g.lineCap = 'butt'; g.globalAlpha = 1; return hy - 5 * s;
}
function statusTag(x, y, st, name, showName, force) {
  const t = showName ? `${name} · ${st.toLowerCase()}` : st, size = cl(10 * Math.sqrt(V.z), 8.5, 12);
  return placard(t, x, y - 3, STCOL[st] || '#ece6da', size, !force, 'dark');
}
function speech(x, y, b, now) {
  if (!b || b.until < now) return; const a = cl((b.until - now) / 600, 0, 1), col = b.kind === 'err' ? '#ff4d6a' : b.kind === 'ok' ? '#20d49a' : b.kind === 'comm' ? '#27d3f5' : '#c4f25a';
  g.globalAlpha = a; const size = cl(10.5 * Math.sqrt(V.z), 9, 12.5), r = placard(b.txt.length > 46 ? b.txt.slice(0, 45) + '…' : b.txt, x, y - 24, col, size, true);
  if (r) { g.fillStyle = '#f3eee4'; g.beginPath(); g.moveTo(x - 4, r.y + r.h - 0.5); g.lineTo(x + 4, r.y + r.h - 0.5); g.lineTo(x, r.y + r.h + 5); g.closePath(); g.fill(); }
  g.globalAlpha = 1;
}

/* ---------- frame ---------- */
let cv = null, stage = null, raf = 0, last = 0, hits = { agents: [], blds: [], procs: [] }, ro = null;
const overlay = [];
function draw(now) {
  const W = V.W, H = V.H; g.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); light(now);
  const bg = g.createRadialGradient(W * 0.5, H * 0.45, 0, W * 0.5, H * 0.5, Math.max(W, H) * 0.8); bg.addColorStop(0, rgbS(PAL.bg1, 1)); bg.addColorStop(1, rgbS(PAL.bg0, 1)); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  board(); shadows(now);
  // packets: data moving along the roads from the Data Center
  for (const p of C.packets) { const a = p.pts[p.seg], b = p.pts[p.seg + 1]; if (!b) continue; const x = a.x + (b.x - a.x) * p.f, y = a.y + (b.y - a.y) * p.f, q = P(x, y, 0.12), r = Math.max(0.6, V.z); g.fillStyle = rgba(p.col, 0.25); g.beginPath(); g.ellipse(q[0], q[1], 7 * r, 3.5 * r, 0, 0, TAU); g.fill(); g.fillStyle = p.col; g.beginPath(); g.ellipse(q[0], q[1] - 1, 3 * r, 1.8 * r, 0, 0, TAU); g.fill(); }
  // depth-sorted scene
  const items = [], labels = []; hits = { agents: [], blds: [], procs: [] }; overlay.length = 0;
  for (const d of DEPTS) { const b = blk(d.k); items.push({ d: depth(b.x + 2.8, b.y + 2.8), f: () => labels.push(building(d, now, hits)) }); }
  for (const t of TREES) items.push({ d: depth(t.x, t.y), f: () => treeDraw(t) });
  for (const l of LAMPS) items.push({ d: depth(l.x, l.y), f: () => lampDraw(l, now) });
  for (const ca of C.list) { items.push({ d: depth(ca.desk.x, ca.desk.y) - 0.01, f: () => desk(ca, now) }); items.push({ d: depth(ca.pos.x, ca.pos.y), f: () => agentDraw(ca, now) }); }
  for (const pr of PROCS) { const q = loc(pr.dept, pr.at[0], pr.at[1]); items.push({ d: depth(q.x, q.y), f: () => hits.procs.push(consoleP(pr, now)) }); }
  items.push({ d: depth(C.orch.pos.x, C.orch.pos.y) + 0.01, f: () => orchDraw(now) });
  items.sort((a, b) => a.d - b.d); for (const it of items) it.f();
  // communication arcs (only while an agent is at its destination)
  for (const ca of C.list) if (ca.phase === 'at' && ca.trip) { const tgt = ca.trip.to === 'orch' ? C.orch.pos : C.agents[ca.trip.to] ? C.agents[ca.trip.to].pos : (() => { const pr = PR[ca.trip.to]; return loc(pr.dept, pr.at[0], pr.at[1]); })(); const a = P(ca.pos.x, ca.pos.y, 1.0), b = P(tgt.x, tgt.y, 1.0), m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 26 * V.z]; g.setLineDash([3, 4]); g.lineDashOffset = -now / 40; g.strokeStyle = rgba(ENVC[ca.a.env], 0.85); g.lineWidth = 1.6; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(m[0], m[1], b[0], b[1]); g.stroke(); g.setLineDash([]); }
  // department placards first, then agent tags and speech by priority
  placed.length = 0;
  for (const l of labels) { const r = placard(l.d.name, l.lp[0], l.lp[1], l.d.col, cl(11 * Math.sqrt(V.z), 9, 13.5), false); placed.push(r); hits.blds.find(h => h.k === l.d.k).lab = r; }
  overlay.sort((a, b) => a.pri - b.pri || b.y - a.y); for (const o of overlay) o.f();
  // the trading clock that lights the model
  const lab = W < 520 ? L.label.split(' · ').slice(0, 2).join(' · ') : L.label; g.font = '600 11px "IBM Plex Mono",monospace'; const tw = g.measureText(lab).width + 30; g.fillStyle = 'rgba(14,14,16,0.78)'; rr(10, 10, tw, 24, 6); g.fill();
  g.fillStyle = L.day > 0.1 ? '#f5c542' : '#b9c3d6'; g.beginPath(); g.arc(22, 22, 4, 0, TAU); g.fill(); g.fillStyle = '#ece6da'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(lab, 32, 22.5);
  const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.78); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.38)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
}
const shortName = a => a.name.replace(/^Agent [A-J] · /, '').replace(/ (agent|Agent)$/, '');
function agentDraw(ca, now) {
  const st = stateOf(ca, now), p = P(ca.pos.x, ca.pos.y, 0), sel = C.sel && C.sel.t === 'a' && C.sel.id === ca.id;
  const top = figure(p[0], p[1], ca.look, st, ca.walk, now, sel, st === 'Idle' || st === 'Offline');
  hits.agents.push({ id: ca.id, x: p[0], y: p[1] - 12 * Math.max(0.42, V.z), r: Math.max(12, 15 * V.z) });
  const show = sel || V.z >= 1.1, notable = st !== (MODELS.has(ca.id) ? 'Thinking' : WORK[ca.dept] || 'Working');
  const pri = sel ? 0 : st === 'Error' ? 1 : ca.phase === 'at' ? 2 : st === 'Walking' ? 4 : notable ? 3 : 5;
  if (V.z >= 0.75 || notable || sel) overlay.push({ pri, y: p[1], f: () => { if (sel || V.z >= 0.6 || ca.phase === 'at' || st === 'Error') speech(p[0], top - 8, ca.bubble, now); statusTag(p[0], top, st, shortName(ca.a), show, sel); } });
}
function orchDraw(now) {
  const o = C.orch, p = P(o.pos.x, o.pos.y, 0), live = now - (E.tickAt || 0) < 2500, st = live ? 'Working' : 'Idle', sel = C.sel && C.sel.t === 'o';
  const top = figure(p[0], p[1], o.look, st, 0, now, sel, !live);
  hits.agents.push({ id: 'orch', x: p[0], y: p[1] - 12 * Math.max(0.42, V.z), r: Math.max(12, 15 * V.z) });
  overlay.push({ pri: sel ? 0 : 2, y: p[1], f: () => { speech(p[0], top - 8, o.bubble, now); if (V.z >= 0.6 || sel) statusTag(p[0], top, st, 'Orchestrator', true, sel); } });
}

/* ---------- loop, input and mounting ---------- */
function loop(ts) {
  raf = 0; if (!cv) return;
  if (document.hidden) { setTimeout(() => { if (cv && !raf) raf = requestAnimationFrame(loop); }, 500); return; }
  raf = requestAnimationFrame(loop); if (ts - last < 33) return; const dt = Math.min(0.1, (ts - last) / 1000 || 0.033); last = ts;
  const now = Date.now(); step(dt, now);
  const k = 1 - Math.pow(0.001, dt); V.z += (V.tz - V.z) * k; V.ox += (V.tox - V.ox) * k; V.oy += (V.toy - V.oy) * k;
  if (C.follow && C.sel && C.sel.t === 'a') { const ca = C.agents[C.sel.id]; if (ca) centerOn(ca.pos.x, ca.pos.y); }
  const t0 = performance.now(); try { draw(now); } catch (e) { console.warn('[BQ city]', e); } const ms = performance.now() - t0; C.drawMs = C.drawMs ? C.drawMs * 0.9 + ms * 0.1 : ms;
}
function size() { if (!cv) return; const r = stage.getBoundingClientRect(); V.W = r.width; V.H = r.height; V.dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(V.W * V.dpr); cv.height = Math.round(V.H * V.dpr); if (!V.fitted && V.W > 0) { fit(); V.fitted = true; } }
function pick(x, y) {
  let best = null; for (const h of hits.agents) { const d = Math.hypot(x - h.x, y - h.y); if (d < h.r * 1.6 && (!best || d < best.d)) best = { d, id: h.id }; }
  if (best) return best.id === 'orch' ? { t: 'o', id: 'orch' } : { t: 'a', id: best.id };
  for (const h of hits.blds) if (h.lab && x >= h.lab.x && x <= h.lab.x + h.lab.w && y >= h.lab.y && y <= h.lab.y + h.lab.h) return { t: 'b', id: h.k };
  for (const h of hits.blds.slice().reverse()) if (inPoly(x, y, h.hull)) return { t: 'b', id: h.k };
  return null;
}
C.select = (s, focus) => {
  C.sel = s; if (!s) C.follow = false;
  if (s && focus) { if (V.tz < 0.85) V.tz = 0.85; if (s.t === 'a' && C.agents[s.id]) centerOn(C.agents[s.id].pos.x, C.agents[s.id].pos.y); else if (s.t === 'o') centerOn(C.orch.pos.x, C.orch.pos.y); else if (s.t === 'b') { const b = blk(s.id); centerOn(b.x + 4, b.y + 4); } }
  if (C.onSelect) C.onSelect(s);
};
C.toggleFollow = () => { C.follow = !C.follow && !!(C.sel && C.sel.t === 'a'); if (C.onSelect) C.onSelect(C.sel); };
C.light = () => ({ ...L });
C.mount = el => {
  stage = el; cv = el.querySelector('canvas'); g = cv.getContext('2d'); V.fitted = false; size();
  ro = new ResizeObserver(() => { const w = V.W; size(); if (ab(w - V.W) > 40) fit(); }); ro.observe(el);
  const pts = new Map(); let drag = null, pinch = null, moved = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.offsetX, y: e.offsetY }); moved = 0; if (pts.size === 1) drag = { x: e.offsetX, y: e.offsetY, ox: V.tox, oy: V.toy }; else if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: V.tz }; drag = null; } });
  cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    if (pinch && pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); zoomAt((pinch.z * d / pinch.d) / V.tz, (a.x + b.x) / 2, (a.y + b.y) / 2); moved = 99; }
    else if (drag) { const dx = e.offsetX - drag.x, dy = e.offsetY - drag.y; moved = Math.max(moved, Math.hypot(dx, dy)); if (moved > (e.pointerType === 'mouse' ? 4 : 12)) { C.follow = false; V.tox = drag.ox + dx; V.toy = drag.oy + dy; V.ox = V.tox; V.oy = V.toy; } } });
  const up = e => { const was = pts.has(e.pointerId); pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (was && moved <= (e.pointerType === 'mouse' ? 4 : 12) && pts.size === 0) C.select(pick(e.offsetX, e.offsetY), e.pointerType !== 'mouse'); if (pts.size === 0) drag = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); pinch = null; drag = null; });
  cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.offsetX, e.offsetY); }, { passive: false });
  el.querySelectorAll('[data-qc]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.qc;
    if (k === 'in') zoomAt(1.25, V.W / 2, V.H / 2); else if (k === 'out') zoomAt(0.8, V.W / 2, V.H / 2); else if (k === 'home') { C.follow = false; fit(); }
    else if (k === 'rl' || k === 'rr') { const cx = V.W / 2, cy = V.H / 2, z = V.tz; const wx = (cx - V.tox) / z, wy = (cy - V.toy) / z, rxmry = wx / (TW / 2), rxpry = wy / (TH / 2), rx = (rxmry + rxpry) / 2, ry = (rxpry - rxmry) / 2; let dx = rx - CX, dy = ry - CY; for (let i = 0; i < (4 - V.rot) % 4; i++) { const t = dx; dx = -dy; dy = t; } V.rot = (V.rot + (k === 'rr' ? 1 : 3)) % 4; centerOn(dx + CX, dy + CY); V.ox = V.tox; V.oy = V.toy; }
  }));
  if (!raf) raf = requestAnimationFrame(loop);
};
C.unmount = () => { if (raf) cancelAnimationFrame(raf); raf = 0; if (ro) ro.disconnect(); ro = null; cv = null; stage = null; g = null; };
C.isMounted = () => !!cv;
})();
