/* Bitcoin Quantum — Quantum City. A visualization layer over the real agents and engines.
   Characters are the existing agents in BQ.E.AG (no duplicates). They move only in response to real events on BQ.Bus:
   forecast issuance (agents deliver their readings to the forecast model, which reports to Central Command), checkpoint
   revisions, resolutions, model retraining, signal changes, errors, feed and headline traffic. Native Canvas 2D isometric. */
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
  { k: 'pred', name: 'Prediction Tower', col: '#a78bfa', i: 0, j: 0, style: 'tower', blurb: '5- and 15-minute forecast models and the agents that feed them short-horizon direction.' },
  { k: 'res', name: 'Research Institute', col: '#7c9cff', i: 1, j: 0, style: 'institute', blurb: 'Persistence, fractal and regime research: Hurst exponents, variance ratios, Hidden Markov regimes and Wasserstein drift.' },
  { k: 'mac', name: 'Macro Observatory', col: '#3ee0c8', i: 2, j: 0, style: 'observatory', blurb: 'Macro intelligence: live Bitcoin headlines (CoinGecko), scheduled US releases and derivatives positioning.' },
  { k: 'vol', name: 'Volatility Lab', col: '#ff5d8f', i: 0, j: 1, style: 'lab', blurb: 'GARCH, realized and range-based volatility, ATR and squeeze detection for every horizon.' },
  { k: 'cmd', name: 'Central Command', col: '#27d3f5', i: 1, j: 1, style: 'hq', blurb: 'The orchestrator (the master clock that runs every engine each second) and the Crypto.com data uplink. Forecast models report here.' },
  { k: 'liq', name: 'Liquidity Center', col: '#20d49a', i: 2, j: 1, style: 'twin', blurb: 'Order book, trade flow, microprice, Hawkes excitation, VPIN and Kyle’s lambda.' },
  { k: 'opt', name: 'Options Exchange', col: '#f5c542', i: 0, j: 2, style: 'exchange', blurb: 'Statistical volatility surface, SABR fit and Dupire local volatility. No agents live here: the surface engine runs when Options Analytics is open.' },
  { k: 'val', name: 'Validation Center', col: '#c4f25a', i: 1, j: 2, style: 'validation', blurb: 'Forecast ledger and resolution, calibration audits, anomaly detection and walk-forward model checks.' },
  { k: 'day', name: 'Day-Trading Floor', col: '#ff9f43', i: 2, j: 2, style: 'floor', blurb: 'Intraday trend, momentum, volume profile, VWAP, support and resistance, sessions and the day-trading forecast.' },
];
const D = Object.fromEntries(DEPTS.map(d => [d.k, d]));
const HOME = { d5: 'pred', dm15: 'pred', mo15: 'pred', pd15: 'pred', vc15: 'pred', dA: 'day', dB: 'day', dC: 'day', dD: 'day', dE: 'day', dG: 'day', dI: 'day', dJ: 'day', v5: 'vol', vf15: 'vol', dF: 'vol', l5: 'liq', u5: 'liq', la15: 'liq', h5: 'res', tp15: 'res', sr15: 'res', dH: 'mac', x5: 'val', fv15: 'val' };
const MODELS = new Set(['d5', 'dm15', 'dJ']);
const PROCS = [
  { id: 'orch', dept: 'cmd', name: 'Orchestrator · master clock', at: [5.9, 6.0], desc: 'Runs all three engines and every agent once a second (E.tick).' },
  { id: 'feed', dept: 'cmd', name: 'Crypto.com uplink', at: [6.9, 4.4], desc: 'Live BTC_USD and BTCUSD-PERP data through your Crypto.com connector.' },
  { id: 'news', dept: 'mac', name: 'CoinGecko newswire', at: [6.6, 6.4], desc: 'Bitcoin headlines through your CoinGecko connector.' },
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
const ENG = env => ({ '5m': E.E5, '15m': E.E15, day: E.ED }[env]);

/* ---------- geometry: 3×3 blocks of 8 tiles, 2-tile roads, world 32×32 ---------- */
const blk = k => { const d = D[k]; return { x: 2 + d.i * 10, y: 2 + d.j * 10 }; };
const loc = (k, lx, ly) => { const b = blk(k); return { x: b.x + lx, y: b.y + ly }; };
const corner = k => { const b = blk(k); return { x: b.x + 9, y: b.y + 9 }; };
const entry = k => loc(k, 7.7, 7.7);
const SLOTS = [[5.7, 1.1], [5.7, 2.4], [5.7, 3.7], [7.1, 1.1], [7.1, 2.4], [7.1, 3.7], [1.1, 5.8], [2.4, 5.8], [3.7, 5.8], [1.1, 7.1], [2.4, 7.1]];
const VISIT = [[1.0, 0.1], [0.1, 1.0], [0.9, 0.9], [-0.7, 1.0], [1.0, -0.7], [1.6, 0.5], [0.5, 1.6], [1.5, 1.5]];

/* ---------- roster: the real agents ---------- */
const C = BQ.City = { agents: {}, list: [], comms: [], packets: [], motes: [], flashes: {}, procs: {}, sel: null, follow: false, stats: { trips: 0 }, batch: {} };
const deptN = {};
for (const id of Object.keys(HOME)) {
  const a = AG[id]; if (!a) continue; const dk = HOME[id], n = deptN[dk] = (deptN[dk] || 0); deptN[dk]++;
  const s = SLOTS[n % SLOTS.length], home = loc(dk, s[0] + 0.45, s[1] + 0.35), h = hash(id);
  const ca = { id, a, dept: dk, desk: loc(dk, s[0], s[1]), home, pos: { ...home }, path: [], q: [], trip: null, phase: 'home', dwellUntil: 0, doneUntil: 0, bubble: null, walk: 0, hist: [], histAt: 0, done: 0,
    look: { body: ['#34456b', '#4b3f6e', '#2d5a60', '#5a4636', '#3b5a3a', '#5a3b52', '#3a5272', '#4a4a5e', '#553a3a', '#2f4f4f'][h % 10], head: (h >> 4) % 2, ant: (h >> 6) % 4, acc: `hsl(${(h >> 9) % 360},85%,65%)`, cap: (h >> 12) % 3 } };
  C.agents[id] = ca; C.list.push(ca);
}
for (const p of PROCS) C.procs[p.id] = { ...p, lastAt: 0, n: 0, ms: 0, txt: '' };
C.orch = { id: 'orch', pos: loc('cmd', 5.9 + 0.5, 6.0 + 0.3), look: { body: '#1d3b52', head: 1, ant: 3, acc: '#27d3f5', cap: 0 } };
const visitN = {};
function visitSpot(anchorId) {
  const ca = C.agents[anchorId], p = ca ? ca.desk : null, pr = PR[anchorId], base = ca ? { x: p.x, y: p.y } : (() => { const q = loc(pr.dept, pr.at[0], pr.at[1]); return q; })();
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
  const a = edge ? { x: 33, y: corner(toDept).y } : corner(fromDept), b = corner(toDept), pts = [a, { x: b.x, y: a.y }, b, entry(toDept)];
  C.packets.push({ pts, seg: 0, f: 0, col, born: Date.now() });
}
const nameOf = id => (id === 'orch' ? 'Orchestrator' : AG[id] ? AG[id].name : PR[id] ? PR[id].name : id);
const callTxt = p => (p ? `UP ${pct(p[0])} · N ${pct(p[1])} · DOWN ${pct(p[2])}` : '');
const lastPkt = {};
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
    case 'resolved': { const res = ['UP', 'NEUTRAL', 'DOWN'][e.o]; flash('val', e.win ? '#20d49a' : '#ff4d6a', 2500); const p = C.procs.ledger; p.lastAt = now; p.n++; p.txt = `${e.env}${e.h ? ' ' + e.h : ''} resolved ${res}`;
      if (e.env === '15m') bubble('fv15', `Audit: 15m result ${res} (${e.win ? 'beat' : 'missed'} baseline)`, 'report', 6000); break; }
    case 'train': if (e.model && C.agents[e.model]) { const msg = e.env === 'day' ? `Retrained ${e.trained} of 7 horizons` : `Walk-forward check${Number.isFinite(e.bss) && e.nVal ? ' · BSS ' + (e.bss >= 0 ? '+' : '') + e.bss.toFixed(3) : ''}`; trip(e.model, { kind: 'validate', to: 'ledger', env: e.env, msg }); comm(e.model, 'ledger', `retrained (${e.nHist != null ? e.nHist + ' history rows, ' : ''}${e.nLed} resolved forecasts)`, e.env); } break;
    case 'agent.signal': bubble(e.id, `reading ${fmtS(e.s)}`, 'report', 5000); break;
    case 'agent.error': bubble(e.id, 'Calculation error', 'err', 15000); break;
    case 'agent.ok': bubble(e.id, 'Recovered', 'ok', 4000); break;
    case 'memory.lesson': bubble(e.id, e.strong ? 'Lesson: trusted more here' : 'Lesson: trusted less here', e.strong ? 'ok' : 'err', 9000); flash('res', e.strong ? '#20d49a' : '#ff4d6a', 3000); break;
    case 'feed': {
      const k = e.key || ''; if (k.startsWith('news-')) { const p = C.procs.news; p.lastAt = now; p.n++; break; }
      const p = C.procs.feed; p.lastAt = now; p.n++; p.ms = e.ms; p.txt = k;
      const to = FEEDTO[k]; if (to && (!lastPkt[k] || now - lastPkt[k] > 1500)) { lastPkt[k] = now; packet('cmd', to, D[to].col); } break;
    }
    case 'news': { const p = C.procs.news; p.lastAt = now; p.n++; p.txt = `${e.n} new headline${e.n === 1 ? '' : 's'}`; packet(null, 'mac', '#3ee0c8', true); flash('mac', '#3ee0c8', 2500); bubble('dH', `${e.n} new headline${e.n === 1 ? '' : 's'}`, 'report', 6000); comm('news', 'dH', `${e.n} new Bitcoin headline${e.n === 1 ? '' : 's'} from CoinGecko`, 'day'); break; }
    case 'feed.err': flash('cmd', '#ff4d6a', 2000); C.procs.feed.txt = `${e.key} failed (${e.code})`; break;
    case 'news.err': flash('mac', '#ff4d6a', 2000); C.procs.news.txt = `failed (${e.code})`; break;
    case 'compute': { const k = e.key || ''; for (const p of PROCS) if (p.keys && p.keys.some(x => (x.endsWith('-') ? k.startsWith(x) : k === x))) { const q = C.procs[p.id]; q.lastAt = now; q.n++; q.ms = e.ms; q.txt = `${k} · ${e.ms} ms`; } break; }
    default: break;
  }
});

/* ---------- agent state (derived from the real agent and engine state) ---------- */
const WORK = { res: 'Researching', val: 'Analyzing', vol: 'Analyzing', liq: 'Analyzing', mac: 'Researching' };
function stateOf(ca, now) {
  const a = ca.a, en = ENG(a.env);
  if (ca.phase === 'go' || ca.phase === 'back') return 'Walking';
  if (ca.phase === 'at') return ca.trip.kind === 'report' || ca.trip.kind === 'validate' ? 'Reporting' : 'Communicating';
  if (a.out.err) return 'Error';
  if (!a.ranAt) return 'Offline';
  if (now - a.ranAt > 20000) return 'Idle';
  if ((en && en.cur && en.cur.waiting) || /^Waiting for data/.test(a.out.txt || '')) return 'Waiting';
  if (ca.doneUntil > now) return 'Completed';
  if (ca.bubble && ca.bubble.kind === 'report' && ca.bubble.until > now) return 'Reporting';
  return MODELS.has(ca.id) ? 'Thinking' : WORK[ca.dept] || 'Working';
}
C.stateOf = id => { const ca = C.agents[id]; return ca ? stateOf(ca, Date.now()) : '—'; };
const ACTIVE = new Set(['Walking', 'Communicating', 'Reporting', 'Thinking', 'Researching', 'Analyzing', 'Working', 'Completed']);
C.taskOf = id => {
  const ca = C.agents[id]; if (!ca) return ''; const a = ca.a, en = ENG(a.env), st = stateOf(ca, Date.now());
  if (ca.trip && ca.phase !== 'home') return `${ca.trip.kind === 'deliver' ? 'Delivering its reading to ' + nameOf(ca.trip.to) : ca.trip.kind === 'report' ? 'Reporting to the Orchestrator' : 'Walk-forward validation at the Forecast ledger'} — ${ca.trip.msg}`;
  if (st === 'Waiting') return (en && en.cur && en.cur.waiting) || 'Waiting for data';
  if (st === 'Idle' || st === 'Offline') return 'Not running (no recent engine cycle)';
  if (st === 'Error') return a.out.txt;
  const w = en && en.cur && en.cur.t0 && a.env !== 'day' ? `${U.hm(en.cur.t0)}–${U.hm(en.cur.t1)} window: ` : a.env === 'day' ? 'Rolling intraday horizons: ' : '';
  return w + a.role;
};
C.summary = () => {
  const now = Date.now(), st = C.list.map(ca => stateOf(ca, now)), cnt = s => st.filter(x => x === s).length;
  const open = ['5m', '15m', 'day'].map(env => [...(BQ.Ledger ? BQ.Ledger.rows[env].values() : [])].filter(f => f.st === 'open').length);
  const fErr = BQ.Feed.state === 'blocked' || BQ.Feed.state === 'approval' ? 1 : 0, nErr = BQ.News && (BQ.News.state === 'blocked' || BQ.News.state === 'approval') ? 1 : 0;
  return { total: C.list.length, active: st.filter(s => ACTIVE.has(s)).length, idle: cnt('Idle') + cnt('Offline'), waiting: cnt('Waiting'), errors: cnt('Error') + fErr + nErr,
    done: (Bus.counts.forecast || 0) + (Bus.counts.resolved || 0) + (Bus.counts.train || 0) + (Bus.counts.compute || 0), forecasts: Bus.counts.forecast || 0, resolved: Bus.counts.resolved || 0, trains: Bus.counts.train || 0, computes: Bus.counts.compute || 0,
    open, tickAt: E.tickAt || 0, ticks: E.ticks || 0, walking: cnt('Walking'), comm: cnt('Communicating') + cnt('Reporting') };
};
C.deptAgents = k => C.list.filter(ca => ca.dept === k);
C.deptProcs = k => PROCS.filter(p => p.dept === k).map(p => C.procs[p.id]);
C.D = D; C.DEPTS = DEPTS; C.HOME = HOME; C.nameOf = nameOf; C.PR = PR;

/* ---------- simulation ---------- */
const SPEED = 3.2; // tiles per second
function step(dt, now) {
  for (const ca of C.list) {
    if (ca.phase === 'home' && !ca.trip) startNext(ca, now);
    if (ca.phase === 'go' || ca.phase === 'back') {
      let left = SPEED * dt;
      while (left > 0 && ca.path.length) {
        const t = ca.path[0], dx = t.x - ca.pos.x, dy = t.y - ca.pos.y, d = Math.hypot(dx, dy);
        if (d <= left) { ca.pos.x = t.x; ca.pos.y = t.y; ca.path.shift(); left -= d; } else { ca.pos.x += dx / d * left; ca.pos.y += dy / d * left; ca.dir = dx - dy; left = 0; }
      }
      ca.walk += dt * 9;
      if (!ca.path.length) {
        if (ca.phase === 'go') { ca.phase = 'at'; ca.dwellUntil = now + 4200; bubble(ca.id, ca.trip.msg, ca.trip.kind === 'deliver' ? 'comm' : 'report', 4200); if (ca.trip.to === 'orch') bubble('orch', `${nameOf(ca.id).split(' · ').pop()}: ${ca.trip.msg}`, 'comm', 4200); }
        else { ca.phase = 'home'; ca.trip = null; ca.doneUntil = now + 2500; ca.done++; C.stats.trips++; }
      }
    } else if (ca.phase === 'at' && now >= ca.dwellUntil) { ca.phase = 'back'; ca.path = route(ca.pos, ca.trip.spot.dept, ca.home, ca.dept); }
    if (now - ca.histAt > 2000 && ca.a.out.at) { ca.histAt = now; ca.hist.push(ca.a.out.s); if (ca.hist.length > 40) ca.hist.shift(); }
  }
  for (const p of C.packets) { const a = p.pts[p.seg], b = p.pts[p.seg + 1]; if (!b) { p.dead = 1; continue; } const d = Math.hypot(b.x - a.x, b.y - a.y) || 1e-6; p.f += dt * 11 / d; while (p.f >= 1 && p.pts[p.seg + 1]) { p.f -= 1; p.seg++; if (!p.pts[p.seg + 1]) { p.dead = 1; break; } } }
  C.packets = C.packets.filter(p => !p.dead && now - p.born < 15000);
  // ambient motes: density follows each department's real activity
  for (const d of DEPTS) {
    const act = C.list.filter(ca => ca.dept === d.k && ACTIVE.has(stateOf(ca, now))).length + (C.procs && PROCS.some(p => p.dept === d.k && now - C.procs[p.id].lastAt < 5000) ? 1 : 0);
    if (Math.random() < dt * (0.2 + act * 0.35) && C.motes.length < 140) { const b = blk(d.k); C.motes.push({ x: b.x + 0.6 + Math.random() * 4, y: b.y + 0.6 + Math.random() * 4, z: 1 + Math.random() * 3, vz: 0.35 + Math.random() * 0.5, life: 0, max: 3 + Math.random() * 3, col: d.col }); }
  }
  for (const m of C.motes) { m.z += m.vz * dt; m.life += dt; }
  C.motes = C.motes.filter(m => m.life < m.max);
}

/* ---------- view & projection ---------- */
const TW = 44, TH = 22, ZH = 22;
const V = { z: 1, ox: 0, oy: 0, rot: 0, tz: 1, tox: 0, toy: 0, W: 0, H: 0, dpr: 1, fitted: false };
function rot(x, y) { let dx = x - 16, dy = y - 16; for (let k = 0; k < V.rot; k++) { const t = dx; dx = -dy; dy = t; } return [dx + 16, dy + 16]; }
function rv(nx, ny) { for (let k = 0; k < V.rot; k++) { const t = nx; nx = -ny; ny = t; } return [nx, ny]; }
function P(x, y, z) { const [rx, ry] = rot(x, y); return [V.ox + (rx - ry) * TW / 2 * V.z, V.oy + ((rx + ry) * TH / 2 - (z || 0) * ZH) * V.z]; }
const depth = (x, y) => { const [rx, ry] = rot(x, y); return rx + ry; };
function fit(center) {
  const z = Math.min(V.W / 1480, V.H / 900), z0 = V.W < 640 ? Math.max(z * 1.25, 0.46) : z * 1.22;
  V.tz = V.z = z0; const c = center || { x: 16, y: 16 }; const [rx, ry] = rot(c.x, c.y);
  V.tox = V.ox = V.W / 2 - (rx - ry) * TW / 2 * z0; V.toy = V.oy = V.H / 2 - ((rx + ry) * TH / 2 - 4.6 * ZH) * z0;
}
function zoomAt(f, sx, sy) { const nz = cl(V.tz * f, 0.25, 3); const k = nz / V.tz; V.tox = sx - (sx - V.tox) * k; V.toy = sy - (sy - V.toy) * k; V.tz = nz; }
function centerOn(x, y) { const [rx, ry] = rot(x, y); V.tox = V.W / 2 - (rx - ry) * TW / 2 * V.tz; V.toy = V.H / 2 - (rx + ry) * TH / 2 * V.tz; }

/* ---------- drawing primitives ---------- */
let g = null;
function poly(pts, fill, stroke, lw) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1; g.stroke(); } }
function shade(hex, f) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255; r = cl(Math.round(r * f), 0, 255); gg = cl(Math.round(gg * f), 0, 255); b = cl(Math.round(b * f), 0, 255); return `rgb(${r},${gg},${b})`; }
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
/* draw on a building face with a pixel-space transform: origin top-left, x along the wall, y down the wall */
function onFace(A, B, z0, z1, fn) {
  if (P(B.x, B.y, z1)[0] < P(A.x, A.y, z1)[0]) { const t = A; A = B; B = t; } // keep text reading left to right
  const a1 = P(A.x, A.y, z1), b1 = P(B.x, B.y, z1), a0 = P(A.x, A.y, z0);
  const ux = b1[0] - a1[0], uy = b1[1] - a1[1], vx = a0[0] - a1[0], vy = a0[1] - a1[1], lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy); if (lu < 2 || lv < 2) return;
  g.save(); g.setTransform(V.dpr * ux / lu, V.dpr * uy / lu, V.dpr * vx / lv, V.dpr * vy / lv, V.dpr * a1[0], V.dpr * a1[1]); fn(lu, lv); g.restore();
}
const NRM = [[0, -1], [1, 0], [0, 1], [-1, 0]];
function box(x0, y0, x1, y1, z0, z1, col, opt) {
  opt = opt || {}; const now = opt.now, c4 = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], N = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (let e = 0; e < 4; e++) {
    const [nx, ny] = rv(N[e][0], N[e][1]); if (nx + ny <= 0.01) continue;
    const A = { x: c4[e][0], y: c4[e][1] }, B = { x: c4[(e + 1) % 4][0], y: c4[(e + 1) % 4][1] }, lit = nx > ny ? 0.62 : 0.42;
    poly([P(A.x, A.y, z0), P(B.x, B.y, z0), P(B.x, B.y, z1), P(A.x, A.y, z1)], shade(opt.base || '#1a2433', lit + 0.3));
    if (opt.win) onFace(A, B, z0, z1, (w, h) => {
      const cols = Math.max(1, Math.floor(w / (9 * V.z + 2))), rows = Math.max(1, Math.floor(h / (10 * V.z + 2))), cw = w / cols, rh = h / rows, act = opt.act || 0.3;
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
        const hs = rnd(opt.seed + e, r * 97 + q), on = hs < 0.25 + act * 0.6;
        const pulse = on ? 0.55 + 0.45 * Math.sin(now / 1400 + hs * 40) * (hs > 0.8 ? 1 : 0.15) : 0;
        g.fillStyle = on ? rgba(col, 0.35 + 0.5 * pulse) : 'rgba(10,16,28,0.85)'; g.fillRect(q * cw + cw * 0.22, r * rh + rh * 0.25, cw * 0.56, rh * 0.5);
      }
    });
    if (opt.screen && e === opt.screenFace % 4) onFace(A, B, z0, z1, opt.screen);
    // neon edge
    const p0 = P(A.x, A.y, z1), p1 = P(B.x, B.y, z1); g.strokeStyle = rgba(col, 0.55); g.lineWidth = Math.max(0.8, 1.2 * V.z); g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke();
  }
  const top = c4.map(c => P(c[0], c[1], z1)); poly(top, shade(opt.base || '#1a2433', 1.05), rgba(col, 0.8), Math.max(1, 1.4 * V.z));
  return top;
}
const placed = [];
const hitsRect = (r) => placed.some(q => r.x < q.x + q.w && r.x + r.w > q.x && r.y < q.y + q.h && r.y + r.h > q.y);
function label(txt, x, y, col, size, bg, avoid) {
  g.font = `600 ${size}px "IBM Plex Sans",system-ui,sans-serif`; const w = g.measureText(txt).width + size * 0.9, h = size * 1.55;
  if (avoid) { const r = { x: x - w / 2 - 2, y: y - h - 2, w: w + 4, h: h + 4 }; if (hitsRect(r)) return null; placed.push(r); }
  g.fillStyle = bg || 'rgba(5,8,14,0.78)'; rr(x - w / 2, y - h, w, h, h / 2); g.fill(); g.strokeStyle = rgba(col, 0.6); g.lineWidth = 1; g.stroke();
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y - h / 2 + 0.5); return { x: x - w / 2, y: y - h, w, h };
}
function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function spark(vals, w, h, col) { if (vals.length < 2) return; g.beginPath(); vals.forEach((v, i) => { const x = i / (vals.length - 1) * w, y = h / 2 - cl(v, -1, 1) * h * 0.42; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.strokeStyle = col; g.lineWidth = 1.2; g.stroke(); }

/* ---------- live data screens on buildings (real values only) ---------- */
function bars3(p, w, h) { const cols = ['#20d49a', '#8a94a6', '#ff4d6a']; const bw = w / 3; for (let i = 0; i < 3; i++) { const v = p ? p[i] : 0, bh = v * h * 0.8; g.fillStyle = cols[i]; g.fillRect(i * bw + bw * 0.2, h - bh - h * 0.06, bw * 0.6, bh); } }
function screenBg(w, h, col) { g.fillStyle = 'rgba(3,8,16,0.92)'; g.fillRect(w * 0.08, h * 0.12, w * 0.84, h * 0.6); g.strokeStyle = rgba(col, 0.7); g.lineWidth = 1; g.strokeRect(w * 0.08, h * 0.12, w * 0.84, h * 0.6); g.translate(w * 0.1, h * 0.14); return [w * 0.8, h * 0.56]; }
function txt(t, x, y, size, col, align) { g.font = `600 ${size}px "IBM Plex Mono",monospace`; g.fillStyle = col; g.textAlign = align || 'left'; g.textBaseline = 'top'; g.fillText(t, x, y); }
const SCREENS = {
  cmd: (w, h) => { const [W, H] = screenBg(w, h, D.cmd.col), px = M.px.slice(-180).map(p => p.p); if (px.length > 2) { const lo = Math.min(...px), hi = Math.max(...px), s = px.map(v => (hi > lo ? (v - lo) / (hi - lo) : 0.5) * 2 - 1); spark(s, W, H * 0.8, D.cmd.col); } if (Number.isFinite(M.price)) txt(U.usd(M.price), 2, H * 0.72, Math.max(7, H * 0.2), '#e8eef5'); },
  pred: (w, h) => { const [W, H] = screenBg(w, h, D.pred.col), a = E.E5.cur, b = E.E15.cur; g.save(); bars3(a && a.P, W / 2 - 4, H); g.translate(W / 2 + 4, 0); bars3(b && b.P, W / 2 - 4, H); g.restore(); txt('5m', 2, 1, Math.max(6, H * 0.16), '#27d3f5'); txt('15m', W / 2 + 6, 1, Math.max(6, H * 0.16), '#a78bfa'); },
  day: (w, h) => { const [W, H] = screenBg(w, h, D.day.col), hz = E.ED.hz || []; hz.slice(0, 7).forEach((z, i) => { const bw = W / 7, e = z.P ? z.P[0] - z.P[2] : 0; g.fillStyle = e >= 0 ? '#20d49a' : '#ff4d6a'; const bh = cl(ab(e) * 4, 0.04, 1) * H * 0.45; g.fillRect(i * bw + bw * 0.2, e >= 0 ? H / 2 - bh : H / 2, bw * 0.6, bh); }); g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(0, H / 2, W, 1); },
  vol: (w, h) => { const [W, H] = screenBg(w, h, D.vol.col), o = AG.v5 && AG.v5.out; txt('σ 5m', 2, 1, Math.max(6, H * 0.18), D.vol.col); txt(o && Number.isFinite(o.sig) ? (o.sig * 100).toFixed(3) + '%' : '—', 2, H * 0.36, Math.max(7, H * 0.3), '#e8eef5'); },
  liq: (w, h) => { const [W, H] = screenBg(w, h, D.liq.col), s = AG.l5 ? AG.l5.out.s : 0; g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(0, H * 0.45, W, H * 0.12); g.fillStyle = s >= 0 ? '#20d49a' : '#ff4d6a'; const bw = ab(s) * W / 2; g.fillRect(s >= 0 ? W / 2 : W / 2 - bw, H * 0.45, bw, H * 0.12); txt('BOOK ' + fmtS(s), 2, 1, Math.max(6, H * 0.18), D.liq.col); },
  res: (w, h) => { const [W, H] = screenBg(w, h, D.res.col), o = AG.h5 && AG.h5.out; txt('HURST', 2, 1, Math.max(6, H * 0.18), D.res.col); txt(o && Number.isFinite(o.H) ? o.H.toFixed(3) : '—', 2, H * 0.36, Math.max(7, H * 0.3), '#e8eef5'); },
  mac: (w, h) => { const [W, H] = screenBg(w, h, D.mac.col), m = BQ.News && BQ.News.on() ? BQ.News.metrics() : null; txt('NEWS 1H', 2, 1, Math.max(6, H * 0.18), D.mac.col); txt(m && m.has ? m.n60 + ' · ' + m.level : '—', 2, H * 0.36, Math.max(7, H * 0.26), '#e8eef5'); },
  val: (w, h) => { const [W, H] = screenBg(w, h, D.val.col), rows = BQ.Ledger ? [...BQ.Ledger.rows['5m'].values()].filter(f => f.st === 'done').slice(-12) : []; rows.forEach((f, i) => { g.fillStyle = f.win ? '#20d49a' : '#ff4d6a'; g.beginPath(); g.arc((i + 0.5) * W / 12, H * 0.55, Math.max(1.2, Math.min(W / 30, H * 0.14)), 0, TAU); g.fill(); }); txt('5m SCORED', 2, 1, Math.max(6, H * 0.18), D.val.col); },
  opt: (w, h, now) => { const [W, H] = screenBg(w, h, D.opt.col), t = `BTC ${Number.isFinite(M.price) ? U.usd(M.price) : '—'}   5m ${E.E5.cur && E.E5.cur.call || '—'}   15m ${E.E15.cur && E.E15.cur.call || '—'}   DAY ${E.ED.cur && E.ED.cur.assess || '—'}   `; g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.font = `600 ${Math.max(7, H * 0.38)}px "IBM Plex Mono",monospace`; const tw = g.measureText(t).width, off = (now / 30) % tw; g.fillStyle = D.opt.col; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(t + t, -off, H / 2); g.restore(); },
};

/* ---------- buildings ---------- */
function deptAct(k, now) { const ag = C.deptAgents(k); const n = ag.filter(ca => ACTIVE.has(stateOf(ca, now))).length; return ag.length ? n / ag.length : PROCS.some(p => p.dept === k && now - C.procs[p.id].lastAt < 60000) ? 0.6 : 0.08; }
function building(d, now, hits) {
  const b = blk(d.k), col = d.col, act = deptAct(d.k, now), fl = C.flashes[d.k], seed = d.k, base = '#141d2b', X0 = b.x + 0.6, Y0 = b.y + 0.6, sc = (w, h) => SCREENS[d.k] && SCREENS[d.k](w, h, now);
  const o = (x0, y0, x1, y1, z0, z1, extra) => box(X0 + x0, Y0 + y0, X0 + x1, Y0 + y1, z0, z1, col, Object.assign({ win: true, act, seed, now, base }, extra || {}));
  const front = [0, 1, 2, 3].find(e => rv(NRM[e][0], NRM[e][1])[0] === 1); let top;
  switch (d.style) {
    case 'tower': o(0, 0, 4, 4, 0, 3, { screen: sc, screenFace: front }); o(0.5, 0.5, 3.5, 3.5, 3, 6); top = o(1, 1, 3, 3, 6, 8.2); spire(X0 + 2, Y0 + 2, 8.2, 10.4, col, now, C.flashes['pred-beacon']); break;
    case 'hq': o(0, 0, 4.2, 4.2, 0, 2.6); top = o(0.6, 0.6, 3.6, 3.6, 2.6, 5.4, { screen: sc, screenFace: front }); holo(X0 + 2.1, Y0 + 2.1, 5.6, col, now); antenna(X0 + 0.9, Y0 + 0.9, 5.4, 7.2, col, now, C.procs.feed.lastAt); break;
    case 'floor': top = o(0, 0, 4.6, 4.6, 0, 1.9, { screen: sc, screenFace: front }); roofPanels(X0, Y0, 4.6, 1.9, col, now); break;
    case 'lab': top = o(0, 0, 4.2, 4.2, 0, 2.8, { screen: sc, screenFace: front }); dome(X0 + 2.1, Y0 + 2.1, 2.8, 1.5, col, now, act); break;
    case 'twin': o(0, 0, 1.8, 4.2, 0, 4.6, { screen: sc, screenFace: front }); o(2.4, 0, 4.2, 4.2, 0, 3.6); top = o(1.8, 1.4, 2.4, 2.6, 2.4, 2.9, { win: false }); break;
    case 'exchange': top = o(0, 0, 4.4, 4.4, 0, 3.0); o(-0.05, -0.05, 4.45, 4.45, 3.0, 3.45, { win: false, screen: (w, h) => SCREENS.opt(w, h, now), screenFace: front }); o(0.4, 0.4, 4.0, 4.0, 3.45, 4.2); break;
    case 'validation': top = o(0, 0, 4.2, 4.2, 0, 2.6, { screen: sc, screenFace: front }); o(1.0, 1.0, 3.2, 3.2, 2.6, 3.4); checkSign(X0 + 2.1, Y0 + 2.1, 3.4, col, now, C.flashes.val); break;
    case 'institute': o(0, 0, 4.4, 4.4, 0, 1.8, { screen: sc, screenFace: front }); o(0.6, 0.6, 3.8, 3.8, 1.8, 3.4); top = o(1.2, 1.2, 3.2, 3.2, 3.4, 4.8); ring(X0 + 2.2, Y0 + 2.2, 5.3, 1.3, col, now); break;
    case 'observatory': top = o(0, 0, 4.2, 4.2, 0, 2.4, { screen: sc, screenFace: front }); dish(X0 + 2.1, Y0 + 2.1, 2.4, col, now, C.flashes.mac); break;
    default: top = o(0, 0, 4, 4, 0, 3);
  }
  if (fl && fl.until > now) { const a = (fl.until - now) / 1500; const t = P(X0 + 2.1, Y0 + 2.1, 0.02); g.fillStyle = rgba(fl.col, 0.18 * cl(a, 0, 1)); g.beginPath(); g.ellipse(t[0], t[1], 70 * V.z, 35 * V.z, 0, 0, TAU); g.fill(); }
  // hit polygon: hull of footprint and roof
  const pts = [[X0, Y0], [X0 + 4.4, Y0], [X0 + 4.4, Y0 + 4.4], [X0, Y0 + 4.4]], H = { tower: 8.2, hq: 5.4, floor: 1.9, lab: 4.3, twin: 4.6, exchange: 4.2, validation: 3.4, institute: 4.8, observatory: 3.6 }[d.style] || 3;
  hits.blds.push({ k: d.k, hull: hull(pts.map(p => P(p[0], p[1], 0)).concat(pts.map(p => P(p[0], p[1], H)))) });
  const lp = P(X0 + 2.2, Y0 + 2.2, H + (d.style === 'tower' ? 2.6 : d.style === 'observatory' ? 1.3 : 0.9));
  return { lp, d };
}
function spire(x, y, z0, z1, col, now, fl) { const a = P(x, y, z0), b = P(x, y, z1); g.strokeStyle = rgba(col, 0.9); g.lineWidth = 2 * V.z; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); const on = fl && fl.until > now; g.fillStyle = on ? '#ffffff' : rgba(col, 0.5 + 0.4 * Math.sin(now / 600)); g.beginPath(); g.arc(b[0], b[1], (on ? 5 : 3) * V.z, 0, TAU); g.fill(); if (on) { g.strokeStyle = rgba(col, 0.6); g.beginPath(); g.arc(b[0], b[1], (8 + (now - fl.at) / 60) * V.z, 0, TAU); g.stroke(); } }
function antenna(x, y, z0, z1, col, now, last) { const a = P(x, y, z0), b = P(x, y, z1); g.strokeStyle = 'rgba(200,220,240,0.7)'; g.lineWidth = 1.4 * V.z; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); const age = now - (last || 0); if (age < 1200) { g.strokeStyle = rgba(col, 1 - age / 1200); g.lineWidth = 1.5; for (let k = 1; k <= 2; k++) { g.beginPath(); g.arc(b[0], b[1], (4 + k * 5 + age / 80) * V.z, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } } g.fillStyle = age < 1200 ? '#fff' : rgba(col, 0.7); g.beginPath(); g.arc(b[0], b[1], 2.4 * V.z, 0, TAU); g.fill(); }
function holo(x, y, z, col, now) { const c = P(x, y, z), age = now - (E.tickAt || 0), pulse = age < 400 ? 1 - age / 400 : 0; g.save(); g.translate(c[0], c[1]); g.scale(1, 0.5); for (let k = 0; k < 3; k++) { g.strokeStyle = rgba(col, 0.25 + 0.15 * k + 0.4 * pulse); g.lineWidth = 1.5; g.setLineDash([6 * V.z, 5 * V.z]); g.lineDashOffset = -now / (30 + k * 20) * (k % 2 ? 1 : -1); g.beginPath(); g.arc(0, 0, (22 + k * 9) * V.z, 0, TAU); g.stroke(); } g.setLineDash([]); g.restore(); g.fillStyle = rgba(col, 0.25 + 0.5 * pulse); g.beginPath(); g.arc(c[0], c[1] - 10 * V.z, (5 + 3 * pulse) * V.z, 0, TAU); g.fill(); }
function roofPanels(x, y, s, z, col, now) { for (let i = 0; i < 3; i++) { const p = P(x + 0.8 + i * 1.4, y + 2.3, z), hz = E.ED.hz && E.ED.hz[i * 2], e = hz && hz.P ? hz.P[0] - hz.P[2] : 0, h = (6 + cl(ab(e) * 120, 0, 18)) * V.z; g.fillStyle = e >= 0 ? 'rgba(32,212,154,0.75)' : 'rgba(255,77,106,0.75)'; g.fillRect(p[0] - 3 * V.z, p[1] - h, 6 * V.z, h); } }
function dome(x, y, z, r, col, now, act) { const c = P(x, y, z), rx = r * TW / 2 * V.z * 0.9, ry = rx * 0.9; const gr = g.createRadialGradient(c[0], c[1] - ry * 0.6, 2, c[0], c[1] - ry * 0.3, rx); gr.addColorStop(0, rgba(col, 0.35 + 0.3 * act)); gr.addColorStop(1, 'rgba(20,30,50,0.55)'); g.fillStyle = gr; g.beginPath(); g.ellipse(c[0], c[1], rx, ry, 0, Math.PI, TAU); g.fill(); g.strokeStyle = rgba(col, 0.7); g.lineWidth = 1; g.stroke(); g.beginPath(); g.ellipse(c[0], c[1], rx, ry * 0.35, 0, 0, TAU); g.stroke(); }
function checkSign(x, y, z, col, now, fl) { const c = P(x, y, z + 0.8), on = fl && fl.until > now, k = on ? fl.col : col; g.strokeStyle = rgba(k, on ? 1 : 0.75); g.lineWidth = 3.5 * V.z; g.lineCap = 'round'; g.beginPath(); g.moveTo(c[0] - 9 * V.z, c[1]); g.lineTo(c[0] - 3 * V.z, c[1] + 6 * V.z); g.lineTo(c[0] + 10 * V.z, c[1] - 8 * V.z); g.stroke(); g.lineCap = 'butt'; }
function ring(x, y, z, r, col, now) { const c = P(x, y, z); g.save(); g.translate(c[0], c[1]); g.scale(1, 0.45); g.strokeStyle = rgba(col, 0.7); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * 20 * V.z, 0, TAU); g.stroke(); const a = now / 1800; g.fillStyle = col; g.beginPath(); g.arc(Math.cos(a) * r * 20 * V.z, Math.sin(a) * r * 20 * V.z, 3 * V.z, 0, TAU); g.fill(); g.restore(); }
function dish(x, y, z, col, now, fl) { const b = P(x, y, z), t = P(x, y, z + 1.0), on = fl && fl.until > now, ang = now / 4000; g.strokeStyle = 'rgba(200,220,240,0.6)'; g.lineWidth = 2 * V.z; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(t[0], t[1]); g.stroke(); g.save(); g.translate(t[0], t[1]); g.rotate(Math.sin(ang) * 0.5 - 0.4); g.fillStyle = on ? rgba(col, 0.6) : 'rgba(170,200,220,0.35)'; g.strokeStyle = rgba(col, 0.9); g.beginPath(); g.ellipse(0, 0, 18 * V.z, 9 * V.z, 0, 0, Math.PI); g.closePath(); g.fill(); g.stroke(); g.restore(); if (on) { g.strokeStyle = rgba(col, 0.7); for (let k = 1; k < 3; k++) { g.beginPath(); g.arc(t[0], t[1] - 6 * V.z, (8 * k + (now - fl.at) / 50) * V.z, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); } } }
function hull(p) { p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); } for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); } up.pop(); lo.pop(); return lo.concat(up); }
function inPoly(x, y, pts) { let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins; } return ins; }

/* ---------- desks, consoles, characters ---------- */
function desk(ca, now) {
  const x = ca.desk.x, y = ca.desk.y; box(x - 0.35, y - 0.25, x + 0.35, y + 0.25, 0, 0.32, D[ca.dept].col, { base: '#202b3c' });
  const p = P(x, y, 0.32), w = 15 * V.z, h = 10 * V.z, st = stateOf(ca, now), on = ACTIVE.has(st) && ca.phase === 'home';
  g.fillStyle = on ? 'rgba(4,10,20,0.95)' : 'rgba(10,14,22,0.9)'; g.fillRect(p[0] - w / 2, p[1] - h - 4 * V.z, w, h); g.strokeStyle = rgba(D[ca.dept].col, on ? 0.9 : 0.3); g.lineWidth = 1; g.strokeRect(p[0] - w / 2, p[1] - h - 4 * V.z, w, h);
  if (V.z > 0.5 && ca.hist.length > 1) { g.save(); g.translate(p[0] - w / 2 + 1, p[1] - h - 4 * V.z + 1); spark(ca.hist, w - 2, h - 2, ca.a.out.s >= 0 ? '#20d49a' : '#ff4d6a'); g.restore(); }
}
function consoleP(pr, now) {
  const q = loc(pr.dept, pr.at[0], pr.at[1]), col = D[pr.dept].col, age = now - (C.procs[pr.id].lastAt || 0), live = pr.id === 'orch' ? now - (E.tickAt || 0) < 2500 : age < 60000;
  box(q.x - 0.3, q.y - 0.3, q.x + 0.3, q.y + 0.3, 0, 0.7, col, { base: '#1c2838' });
  const t = P(q.x, q.y, 0.7); g.fillStyle = live ? (age < 1500 || pr.id === 'orch' ? '#ffffff' : col) : 'rgba(120,130,150,0.5)'; g.beginPath(); g.arc(t[0], t[1] - 3 * V.z, (live ? 3.2 : 2.2) * V.z, 0, TAU); g.fill();
  if (live) { g.strokeStyle = rgba(col, 0.35); g.beginPath(); g.arc(t[0], t[1] - 3 * V.z, (6 + 2 * Math.sin(now / 300)) * V.z, 0, TAU); g.stroke(); }
  return { x: t[0], y: t[1], pr, live };
}
const STICON = { Walking: '›', Working: '⌨', Researching: '⌕', Analyzing: '∿', Thinking: '…', Communicating: '⇄', Waiting: '⧗', Reporting: '▤', Completed: '✓', Error: '!', Idle: 'z', Offline: '○' };
const STCOL = { Error: '#ff4d6a', Waiting: '#f5c542', Idle: '#6b7686', Offline: '#4b5563', Completed: '#20d49a', Communicating: '#27d3f5', Reporting: '#c4f25a', Walking: '#e8eef5' };
function figure(x, y, look, st, walk, now, sel, dim) {
  const s = Math.max(0.35, V.z), lg = Math.sin(walk) * 3 * s, bob = st === 'Walking' ? ab(Math.sin(walk)) * 1.2 * s : 0, err = st === 'Error' && Math.floor(now / 300) % 2;
  g.globalAlpha = dim ? 0.55 : 1;
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x, y, 7 * s, 3.2 * s, 0, 0, TAU); g.fill();
  if (sel) { g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, 10 * s, 4.6 * s, 0, 0, TAU); g.stroke(); }
  const by = y - bob; g.fillStyle = shade(look.body, 0.8);
  g.fillRect(x - 3.2 * s, by - 7 * s, 2.4 * s, 7 * s + (st === 'Walking' ? lg * 0.3 : 0)); g.fillRect(x + 0.8 * s, by - 7 * s, 2.4 * s, 7 * s - (st === 'Walking' ? lg * 0.3 : 0));
  g.fillStyle = err ? '#ff4d6a' : look.body; rr(x - 5 * s, by - 17 * s, 10 * s, 11 * s, 3 * s); g.fill();
  g.fillStyle = look.acc; g.fillRect(x - 3.8 * s, by - 13 * s, 7.6 * s, 1.4 * s);
  const typing = ['Working', 'Researching', 'Analyzing', 'Thinking'].includes(st), arm = typing ? Math.sin(now / 90 + x) * 1.2 * s : st === 'Communicating' || st === 'Reporting' ? -5 * s : lg * 0.4;
  g.fillStyle = shade(look.body, 1.2); g.fillRect(x - 6.8 * s, by - 15 * s + (typing ? arm : 0), 2 * s, 7 * s); g.fillRect(x + 4.8 * s, by - 15 * s + (st === 'Communicating' || st === 'Reporting' ? arm : typing ? -arm : -lg * 0.4), 2 * s, 7 * s);
  const hy = by - 23 * s; g.fillStyle = shade(look.body, 1.45);
  if (look.head) { rr(x - 5 * s, hy - 4.5 * s, 10 * s, 9 * s, 2.5 * s); g.fill(); } else { g.beginPath(); g.arc(x, hy, 5 * s, 0, TAU); g.fill(); }
  g.fillStyle = st === 'Idle' || st === 'Offline' ? 'rgba(120,130,150,0.6)' : look.acc; rr(x - 3.8 * s, hy - 1.6 * s, 7.6 * s, 2.8 * s, 1.2 * s); g.fill();
  if (look.cap === 1) { g.fillStyle = shade(look.body, 0.7); g.fillRect(x - 5.5 * s, hy - 6 * s, 11 * s, 2 * s); }
  g.strokeStyle = look.acc; g.lineWidth = 1;
  if (look.ant === 1 || look.ant === 2) { g.beginPath(); g.moveTo(x + (look.ant === 2 ? -2 : 0) * s, hy - 4.5 * s); g.lineTo(x + (look.ant === 2 ? -3 : 0) * s, hy - 9 * s); if (look.ant === 2) { g.moveTo(x + 2 * s, hy - 4.5 * s); g.lineTo(x + 3 * s, hy - 9 * s); } g.stroke(); }
  if (look.ant === 3) { g.save(); g.translate(x, hy - 8 * s); g.scale(1, 0.35); g.beginPath(); g.arc(0, 0, 5 * s, 0, TAU); g.restore(); g.stroke(); }
  g.globalAlpha = 1; return hy - 6 * s;
}
function statusPill(x, y, st, name, showName, col, force) {
  const icon = STICON[st] || '•', c = STCOL[st] || col; const t = showName ? `${icon} ${name} · ${st}` : `${icon} ${st}`;
  const size = cl(10 * Math.sqrt(V.z), 8.5, 12.5); return label(t, x, y - 3, c, size, null, !force);
}
function speech(x, y, b, now) {
  if (!b || b.until < now) return; const a = cl((b.until - now) / 600, 0, 1), col = b.kind === 'err' ? '#ff4d6a' : b.kind === 'ok' ? '#20d49a' : b.kind === 'comm' ? '#27d3f5' : '#c4f25a';
  g.globalAlpha = a; const size = cl(10.5 * Math.sqrt(V.z), 9, 13); const r = label(b.txt.length > 46 ? b.txt.slice(0, 45) + '…' : b.txt, x, y - 22, '#e8eef5', size, 'rgba(8,14,24,0.92)', true);
  if (r) { g.strokeStyle = col; g.lineWidth = 1.4; rr(r.x, r.y, r.w, r.h, r.h / 2); g.stroke(); } g.globalAlpha = 1;
}

/* ---------- frame ---------- */
let cv = null, stage = null, raf = 0, last = 0, hits = { agents: [], blds: [], procs: [] }, ro = null;
function draw(now) {
  const W = V.W, H = V.H; g.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#03060c'); sky.addColorStop(0.55, '#07101c'); sky.addColorStop(1, '#0a1524'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // ground
  poly([P(-1, -1), P(33, -1), P(33, 33), P(-1, 33)], '#0a121d', 'rgba(39,211,245,0.15)', 1);
  for (const d of DEPTS) { const b = blk(d.k); poly([P(b.x, b.y), P(b.x + 8, b.y), P(b.x + 8, b.y + 8), P(b.x, b.y + 8)], '#0d1724', rgba(d.col, 0.25), 1); if (V.z > 0.55) { g.strokeStyle = rgba(d.col, 0.06); g.lineWidth = 1; for (let k = 1; k < 8; k++) { let a = P(b.x + k, b.y), c = P(b.x + k, b.y + 8); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); a = P(b.x, b.y + k); c = P(b.x + 8, b.y + k); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.stroke(); } } }
  g.setLineDash([5 * V.z, 7 * V.z]); g.lineDashOffset = -now / 60; g.strokeStyle = 'rgba(39,211,245,0.22)'; g.lineWidth = Math.max(1, 1.3 * V.z);
  for (let k = 0; k < 4; k++) { const c0 = k * 10 + 1; let a = P(c0, 0), b = P(c0, 32); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); a = P(0, c0); b = P(32, c0); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  g.setLineDash([]);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const p = P(i * 10 + 1, j * 10 + 1); g.fillStyle = 'rgba(39,211,245,0.35)'; g.beginPath(); g.ellipse(p[0], p[1], 4 * V.z, 2 * V.z, 0, 0, TAU); g.fill(); }
  // packets (on the ground plane)
  for (const p of C.packets) { const a = p.pts[p.seg], b = p.pts[p.seg + 1]; if (!b) continue; const x = a.x + (b.x - a.x) * p.f, y = a.y + (b.y - a.y) * p.f, q = P(x, y, 0.15); g.fillStyle = p.col; g.beginPath(); g.arc(q[0], q[1], 3 * Math.max(0.6, V.z), 0, TAU); g.fill(); g.fillStyle = rgba(p.col, 0.25); g.beginPath(); g.arc(q[0], q[1], 7 * Math.max(0.6, V.z), 0, TAU); g.fill(); }
  // depth-sorted scene
  const items = [];
  for (const d of DEPTS) { const b = blk(d.k); items.push({ d: depth(b.x + 2.8, b.y + 2.8), f: () => labels.push(building(d, now, hits)) }); }
  for (const ca of C.list) { items.push({ d: depth(ca.desk.x, ca.desk.y) - 0.01, f: () => desk(ca, now) }); items.push({ d: depth(ca.pos.x, ca.pos.y), f: () => agentDraw(ca, now) }); }
  for (const pr of PROCS) { const q = loc(pr.dept, pr.at[0], pr.at[1]); items.push({ d: depth(q.x, q.y), f: () => hits.procs.push(consoleP(pr, now)) }); }
  items.push({ d: depth(C.orch.pos.x, C.orch.pos.y) + 0.01, f: () => orchDraw(now) });
  const labels = []; hits = { agents: [], blds: [], procs: [] }; overlay.length = 0;
  items.sort((a, b) => a.d - b.d); for (const it of items) it.f();
  // motes
  for (const m of C.motes) { const q = P(m.x, m.y, m.z), a = Math.sin(Math.PI * m.life / m.max); g.fillStyle = rgba(m.col, 0.5 * a); g.fillRect(q[0], q[1], 2 * Math.max(0.6, V.z), 2 * Math.max(0.6, V.z)); }
  // communication beams
  for (const ca of C.list) if (ca.phase === 'at' && ca.trip) { const tgt = ca.trip.to === 'orch' ? C.orch.pos : C.agents[ca.trip.to] ? C.agents[ca.trip.to].pos : (() => { const pr = PR[ca.trip.to]; return loc(pr.dept, pr.at[0], pr.at[1]); })(); const a = P(ca.pos.x, ca.pos.y, 0.9), b = P(tgt.x, tgt.y, 0.9); g.setLineDash([4, 4]); g.lineDashOffset = -now / 40; g.strokeStyle = rgba(D[ca.dept].col, 0.9); g.lineWidth = 1.6; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]); }
  // department labels
  placed.length = 0;
  for (const l of labels) { const r = label(l.d.name.toUpperCase(), l.lp[0], l.lp[1], l.d.col, cl(11 * Math.sqrt(V.z), 9, 14)); placed.push(r); hits.blds.find(h => h.k === l.d.k).lab = r; }
  overlay.sort((a, b) => a.pri - b.pri || b.y - a.y); for (const o of overlay) o.f();
  // vignette
  const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
}
const overlay = [];
function agentDraw(ca, now) {
  const st = stateOf(ca, now), p = P(ca.pos.x, ca.pos.y, 0), sel = C.sel && C.sel.t === 'a' && C.sel.id === ca.id;
  const top = figure(p[0], p[1], ca.look, st, ca.walk, now, sel, st === 'Idle' || st === 'Offline');
  hits.agents.push({ id: ca.id, x: p[0], y: p[1] - 12 * Math.max(0.35, V.z), r: Math.max(12, 15 * V.z) });
  const short = ca.a.name.replace(/^Agent [A-J] · /, '').replace(/ (agent|Agent)$/, '');
  const show = sel || V.z >= 1.1, notable = st !== (MODELS.has(ca.id) ? 'Thinking' : WORK[ca.dept] || 'Working');
  const pri = sel ? 0 : st === 'Error' ? 1 : ca.phase === 'at' ? 2 : st === 'Walking' ? 4 : notable ? 3 : 5;
  if (V.z >= 0.75 || notable || sel) overlay.push({ pri, y: p[1], f: () => { if (sel || V.z >= 0.6 || ca.phase === 'at' || st === 'Error') speech(p[0], top - 8, ca.bubble, now); statusPill(p[0], top, st, short, show, D[ca.dept].col, sel); } });
}
function orchDraw(now) {
  const o = C.orch, p = P(o.pos.x, o.pos.y, 0), live = now - (E.tickAt || 0) < 2500, st = live ? 'Working' : 'Idle', sel = C.sel && C.sel.t === 'o';
  const top = figure(p[0], p[1], o.look, st, 0, now, sel, !live);
  hits.agents.push({ id: 'orch', x: p[0], y: p[1] - 12 * Math.max(0.35, V.z), r: Math.max(12, 15 * V.z) });
  overlay.push({ pri: sel ? 0 : 2, y: p[1], f: () => { speech(p[0], top - 8, o.bubble, now); if (V.z >= 0.6 || sel) statusPill(p[0], top, live ? 'Working' : 'Idle', 'Orchestrator', true, D.cmd.col, sel); } });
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
  if (s && focus) { if (V.tz < 0.85) V.tz = 0.85; if (s.t === 'a' && C.agents[s.id]) centerOn(C.agents[s.id].pos.x, C.agents[s.id].pos.y); else if (s.t === 'b') { const b = blk(s.id); centerOn(b.x + 4, b.y + 4); } }
  if (C.onSelect) C.onSelect(s);
};
C.toggleFollow = () => { C.follow = !C.follow && !!(C.sel && C.sel.t === 'a'); if (C.onSelect) C.onSelect(C.sel); };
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
    else if (k === 'rl' || k === 'rr') { const cx = V.W / 2, cy = V.H / 2, z = V.tz; const wx = (cx - V.tox) / z, wy = (cy - V.toy) / z, rxmry = wx / (TW / 2), rxpry = wy / (TH / 2), rx = (rxmry + rxpry) / 2, ry = (rxpry - rxmry) / 2; let dx = rx - 16, dy = ry - 16; for (let i = 0; i < (4 - V.rot) % 4; i++) { const t = dx; dx = -dy; dy = t; } V.rot = (V.rot + (k === 'rr' ? 1 : 3)) % 4; centerOn(dx + 16, dy + 16); V.ox = V.tox; V.oy = V.toy; }
  }));
  if (!raf) raf = requestAnimationFrame(loop);
};
C.unmount = () => { if (raf) cancelAnimationFrame(raf); raf = 0; if (ro) ro.disconnect(); ro = null; cv = null; stage = null; g = null; };
C.isMounted = () => !!cv;
})();
