/* Bitcoin Quantum — agent memory. Each directional agent's reading is stored with every forecast in the ledger; once the
   forecast resolves, this module scores whether the agent pointed the right way, broken down by market regime and by trading
   session. The record is kept as daily summaries (so memory outlasts the 14 days of ledger loaded at start), turned into a trust
   multiplier the engines use to weight agent agreement, written up as lessons, and rendered as linked notes for Obsidian. */
(() => {
'use strict';
const root = typeof window !== 'undefined' ? window : globalThis;
const BQ = root.BQ, U = BQ.U;
const { MIN, DAY } = U;
const ENVS = ['5m', '15m', 'day'];
const ENVN = { '5m': '5-Minute Market', '15m': '15-Minute Market', day: 'Day-Trading Terminal' };
const TRN = { T: 'Trending', R: 'Mean-reverting', N: 'Random-walk' }, VON = { H: 'High vol', L: 'Low vol', M: 'Normal vol' };
const SSN = { asia: 'Asia session', eu: 'Europe session', us: 'US session', late: 'Late US session' };
const SEED_DAY = '00000000'; // where the historical seed sits among the day keys (before every real day)
const MINREAD = 10;   // |reading| ≥ 0.10 counts as the agent taking a side (readings are stored ×100)
const PRIOR = 20;     // pseudo-forecasts at 50% that every record starts from (shrinks small samples toward "no skill")
const NMIN = 30;      // scored forecasts before a record may change trust or become a lesson
const ZSIG = 3;       // a record changes trust or becomes a lesson only when its hit rate is ≥ 3 standard errors from 50%
                      // (about 25 agents × 13 conditions are tested at once, so 2 would flag coin-flip agents by chance)
const ZALL = 2.5;     // an agent's overall record (one per agent and environment, about 25 tested) changes trust at ≥ 2.5 SE;
                      // it fills several times faster than a single condition, and is used when no condition record qualifies
const KEEP = 120;     // days of daily summaries loaded at start
const ZHYP = 2;       // a record becomes a hypothesis at ≥ 2 standard errors from 50% (with ≥ NMIN forecasts)
const ZCONF = 2;      // …and is confirmed only if forecasts made AFTER that day (never used to form it) are again ≥ 2 SE the same way
const HZN = { '5m': '5 minutes', '15m': '15 minutes', day: 'intraday' };

const rgName = c => (c && c.length === 2 && TRN[c[0]] && VON[c[1]] ? TRN[c[0]] + ' · ' + VON[c[1]] : null);
const session = t => { const h = new Date(t).getUTCHours(); return h < 7 ? 'asia' : h < 13 ? 'eu' : h < 21 ? 'us' : 'late'; };
const dayOf = t => U.dayKey(t);

/* ---------- scoring one resolved forecast ---------- */
// Returns the cells it adds to: [key, hit] where key = env|agent|dimension. Neutral outcomes (o = 1) are skipped: no direction to be right about.
function score(f) {
  if (!f || f.st !== 'done' || !f.a || (f.o !== 0 && f.o !== 2)) return [];
  const up = f.o === 0, rg = rgName(f.rg) ? f.rg : null, ss = session(f.t0), out = [];
  for (const id in f.a) {
    const r = f.a[id]; if (!(Math.abs(r) >= MINREAD)) continue;
    const a = BQ.E && BQ.E.AG[id]; if (a && !a.dir) continue;
    const hit = (r > 0) === up ? 1 : 0, base = f.env + '|' + id + '|';
    out.push([base + 'all', hit], [base + 'ss:' + ss, hit]); if (rg) out.push([base + 'rg:' + rg, hit]);
  }
  return out;
}
function summarize(rows) { const c = {}; let n = 0; for (const f of rows) { const s = score(f); if (s.length) n++; for (const [k, h] of s) { const v = c[k] || (c[k] = [0, 0]); v[0]++; v[1] += h; } } return { n, c }; }

/* ---------- statistics on one record ---------- */
const shrunk = v => (v[1] + PRIOR / 2) / (v[0] + PRIOR);
const zOf = v => (v[0] ? (v[1] / v[0] - 0.5) / Math.sqrt(0.25 / v[0]) : 0);
/* EARLY LEARNING (shadow test, owner request 2026-12-07): from 15 forecasts, a record at ≥ 2 SE may nudge an agent's weight
   by up to ±15%, growing to ±30% by 30 forecasts; past the normal bar it gets the normal full range. Used ONLY for the shadow
   confidence (cfE) on each forecast, graded against the current weights (cf) and no weights (cf0). Nothing else changes. */
const NEARLY = 15;
const multEarly = (v, zMin = ZSIG) => { if (!v || v[0] < NEARLY) return 1; const z = Math.abs(zOf(v)); if (v[0] >= NMIN && z >= zMin) return multOf(v, zMin); if (z < ZHYP) return 1;
  const cap = 0.15 + 0.15 * Math.min(1, (v[0] - NEARLY) / (NMIN - NEARLY)); return 1 + Math.max(-cap, Math.min(cap, 4 * (shrunk(v) - 0.5))); };
const multOf = (v, zMin = ZSIG) => (v && v[0] >= NMIN && Math.abs(zOf(v)) >= zMin ? Math.max(0.5, Math.min(1.5, 1 + 4 * (shrunk(v) - 0.5))) : 1);

const Mem = BQ.Mem = {
  days: {},         // dayKey → { n, c } (persisted summaries, including days no longer in the ledger)
  cells: {},        // merged records
  trustTab: {},     // env|agent|dim → multiplier
  lessons: [], seen: new Set(), at: 0, nScored: 0, state: 'init', note: 'Agent memory starts once forecasts resolve.',
  on: () => !BQ.cfg || !BQ.cfg.memory || BQ.cfg.memory.on !== false,

  /* rebuild from the ledger (current days) plus stored summaries (older days) */
  rebuild() {
    const L = BQ.Ledger; if (!L) return;
    const byDay = {};
    for (const env of ENVS) for (const f of L.done(env)) { const d = dayOf(f.t0); (byDay[d] || (byDay[d] = [])).push(f); }
    for (const d in byDay) {
      const s = summarize(byDay[d]), old = this.days[d];
      if (!old || old.n !== s.n || JSON.stringify(old.c) !== JSON.stringify(s.c)) { this.days[d] = s; if (s.n) BQ.Store && BQ.Store.patch('memory/day-' + d, { day: d }, { n: s.n, c: s.c }); }
    }
    const cells = {}; let n = 0;
    // historical evidence from the Engine Tournament (memory/seed): counted in records and trust, never in forecasts scored
    if (this.seed) for (const k in this.seed.c) { const v = cells[k] || (cells[k] = [0, 0]); v[0] += this.seed.c[k][0]; v[1] += this.seed.c[k][1]; }
    for (const d in this.days) { const s = this.days[d]; n += s.n; for (const k in s.c) { const v = cells[k] || (cells[k] = [0, 0]); v[0] += s.c[k][0]; v[1] += s.c[k][1]; } }
    this.cells = cells; this.nScored = n; this.at = Date.now();
    const tt = {}; for (const k in cells) tt[k] = multOf(cells[k], k.endsWith('|all') ? ZALL : ZSIG); this.trustTab = tt;
    this.findLessons();
    this.findFindings();
    this.state = n ? 'ok' : 'empty';
    this.note = n ? `${n} resolved forecasts scored across ${Object.keys(this.days).length} day${Object.keys(this.days).length === 1 ? '' : 's'}.` : 'No resolved forecasts with a direction yet. Memory fills as forecasts resolve while the app is open.';
    if (BQ.Bus) BQ.Bus.emit('memory', { n });
  },

  /* trust multiplier for an agent now: from whichever of its current-regime and current-session records is more clearly
     different from a coin flip. Taking one, not both, avoids counting the same weakness twice. When neither condition
     record qualifies, the agent's overall record in this environment is used (1 when that doesn't qualify either). */
  trustEarly(env, id, rg, t) {
    if (!this.on()) return 1;
    const b = env + '|' + id + '|', a = this.cells[b + 'rg:' + rg], s = this.cells[b + 'ss:' + session(t || U.now())];
    const c = (a ? Math.abs(zOf(a)) : 0) >= (s ? Math.abs(zOf(s)) : 0) ? a : s, m = multEarly(c, ZSIG);
    return m !== 1 ? m : multEarly(this.cells[b + 'all'], ZALL);
  },
  /* shadow scoreboard: on the same resolved forecasts, which calls each version would have made (paper-desk rule:
     confidence ≥ threshold and edge ≥ threshold) and how often they were right */
  shadow() { const out = {}, cfg = (BQ.cfg && BQ.cfg.paper) || {}, L = BQ.Ledger && BQ.Ledger.rows; if (!L) return out;
    for (const env of ['5m', '15m', 'day']) { const c = cfg[env] || { conf: 40, edge: 0.06 }, r = { cur: [0, 0], none: [0, 0], early: [0, 0], n: 0, differ: 0, since: null };
      for (const f of (L[env] || new Map()).values()) { if (f.st !== 'done' || (f.o !== 0 && f.o !== 2) || f.cfE == null || !f.p) continue;
        const edge = f.p[0] - f.p[2], ok = Math.abs(edge) >= c.edge, hit = (edge > 0) === (f.o === 0) ? 1 : 0; r.n++; r.since = r.since == null ? f.t0 : Math.min(r.since, f.t0);
        const tk = { cur: ok && f.cf >= c.conf, none: ok && f.cf0 >= c.conf, early: ok && f.cfE >= c.conf };
        for (const k in tk) if (tk[k]) { r[k][0]++; r[k][1] += hit; } if (tk.early !== tk.cur) r.differ++; }
      out[env] = r; } return out; },
  trust(env, id, rg, t) {
    if (!this.on()) return 1;
    this.consult(env, id, rg, t);
    const b = env + '|' + id + '|', a = this.cells[b + 'rg:' + rg], s = this.cells[b + 'ss:' + session(t || U.now())];
    const za = a ? Math.abs(zOf(a)) : 0, zs = s ? Math.abs(zOf(s)) : 0;
    const cond = za >= zs ? this.trustTab[b + 'rg:' + rg] : this.trustTab[b + 'ss:' + session(t || U.now())];
    return cond && cond !== 1 ? cond : this.trustTab[b + 'all'] || 1;
  },
  /* the agent looks up its own findings for the current regime and session before its reading is weighed; failed ones are
     skipped. The lookup is recorded (BQ.KB.forAgent) and announced when it changes, so the city shows real retrievals. */
  used: {}, kbLog: [], reuse: {}, pending: {},
  /* was a finding worth using? When an agent's weight came with a finding lookup, its call on that forecast is scored
     against the finding: reuse[key] = [times used, times the agent was right]. */
  onForecast(e) { if (!e || !e.id || !e.contrib) return; const m = {}; for (const c of e.contrib) { const u = this.used[c.id]; if (u && u.keys.length) m[c.id] = u.keys.slice(); } if (Object.keys(m).length) { this.pending[e.id] = { env: e.env, m }; const ks = Object.keys(this.pending); if (ks.length > 400) delete this.pending[ks[0]]; } },
  onResolved(e) {
    const p = e && this.pending[e.id]; if (!p) return; delete this.pending[e.id]; if (e.o !== 0 && e.o !== 2) return;
    const f = BQ.Ledger && BQ.Ledger.rows && BQ.Ledger.rows[p.env] && BQ.Ledger.rows[p.env].get(e.id); if (!f || !f.a) return;
    for (const id in p.m) { const r = f.a[id]; if (!(Math.abs(r) >= MINREAD)) continue; const hit = (r > 0) === (e.o === 0) ? 1 : 0; for (const k of p.m[id]) { const v = this.reuse[k] || (this.reuse[k] = [0, 0]); v[0]++; v[1] += hit; } }
    if (BQ.Bus) BQ.Bus.emit('kb.reuse', { id: e.id, env: p.env, n: Object.keys(p.m).length });
  },
  /* improvement proposals, only from evidence that met the rules (confirmed findings, performance on enough forecasts) */
  proposals() {
    const out = [], X = BQ.X;
    for (const f of (this.findings || []).filter(f => f.status === 'confirmed' && !f.strong)) out.push({ title: `Review ${f.name} in ${f.cond} (${ENVN[f.env]}).`, evidence: `confirmed worse than a coin flip: right ${Math.round(100 * f.oos[1] / f.oos[0])}% of ${f.oos[0]} later forecasts (z ${f.zOos.toFixed(1)}).`, test: 'paper re-scoring of past forecasts with this agent left out in this condition, compared on Brier score.' });
    if (X && X.stats && BQ.Ledger) for (const env of ENVS) { let st; try { st = X.stats(env); } catch (e) { continue; } if (!st || st.n < st.minN) continue;
      if (st.z <= -2) out.push({ title: `Review the ${ENVN[env]} model.`, evidence: `its probabilities are worse than the no-edge baseline over ${st.n} forecasts (z ${st.z.toFixed(1)}).`, test: 'walk-forward backtest of a recalibrated model on the same forecasts.' });
      if (st.ece > 0.08) out.push({ title: `Recalibrate ${ENVN[env]} probabilities.`, evidence: `calibration error ${Math.round(100 * st.ece)}% over ${st.n} forecasts.`, test: 'fit the calibration on older forecasts, check on newer ones.' }); }
    return out;
  },
  /* where the learning pipeline stands, and why there are (or are no) findings yet */
  pipeline() {
    const recs = Object.keys(this.cells).filter(k => !k.endsWith('|all')).map(k => { const v = this.cells[k], [env, id, dim] = k.split('|'), a = BQ.E && BQ.E.AG[id]; return { key: k, env, id, dim, name: a ? a.name : id, cond: this.dimName(dim), n: v[0], rate: v[1] / v[0], z: zOf(v) }; });
    const fs = this.findings || [], calls = Object.keys(this.cells).filter(k => k.endsWith('|all')).reduce((t, k) => t + this.cells[k][0], 0);
    const ready = recs.filter(r => r.n >= NMIN), near = recs.filter(r => r.n < NMIN).sort((a, b) => b.n - a.n), by = st => fs.filter(f => f.status === st).length;
    const out = { scored: this.nScored, calls, records: recs.length, ready: ready.length, readySig: ready.filter(r => Math.abs(r.z) >= ZHYP).length, findings: fs.length, tested: fs.filter(f => f.oos[0] > 0).length,
      confirmed: by('confirmed'), failed: by('failed'), hypothesis: by('hypothesis'), duplicates: 0, gaps: near.filter(r => r.n >= NMIN / 3).length, closest: near.slice(0, 6), NMIN, ZHYP };
    const big = near[0];
    out.why = !this.nScored ? 'No forecasts have been scored yet: the app learns only while it is open.'
      : !ready.length ? `No record has reached ${NMIN} calls yet. The largest is ${big.name} in ${big.cond} (${ENVN[big.env]}) with ${big.n} of ${NMIN}. ${calls} agent calls are spread over ${recs.length} records (agent × condition), so each fills slowly.`
      : !fs.length ? `${ready.length} record${ready.length === 1 ? ' has' : 's have'} ${NMIN}+ calls, but none is ${ZHYP} standard errors from a coin flip yet: no evidence of skill or weakness to record.`
      : !out.tested ? `${fs.length} hypothes${fs.length === 1 ? 'is' : 'es'} formed; each needs forecasts from later days before it can be confirmed or rejected.`
      : `${fs.length} findings: ${out.confirmed} confirmed, ${out.hypothesis} still being tested, ${out.failed} rejected.`;
    return out;
  },
  consult(env, id, rg, t) {
    const ss = 'ss:' + session(t || U.now()), keys = (this.findings || []).filter(f => f.env === env && f.id === id && f.status !== 'failed' && (f.dim === 'rg:' + rg || f.dim === ss)).map(f => f.key);
    const prev = this.used[id];
    if (prev && prev.keys.join() === keys.join()) { prev.at = Date.now(); return keys; }
    this.used[id] = { keys, at: Date.now() };
    if (keys.length && BQ.Bus) BQ.Bus.emit('kb.retrieve', { id, env, keys });
    return keys;
  },
  record(env, id, dim) { const v = this.cells[env + '|' + id + '|' + dim]; return v ? { n: v[0], hits: v[1], rate: v[1] / v[0], shrunk: shrunk(v), z: zOf(v), mult: multOf(v) } : { n: 0, hits: 0, rate: NaN, shrunk: 0.5, z: 0, mult: 1 }; },
  dims() { return { rg: Object.keys(TRN).flatMap(t => Object.keys(VON).map(v => t + v)), ss: Object.keys(SSN) }; },
  dimName(dim) { if (dim === 'all') return 'All conditions'; const [k, v] = dim.split(':'); return k === 'rg' ? rgName(v) : SSN[v]; },

  findLessons() {
    const out = [];
    for (const k in this.cells) {
      const v = this.cells[k], [env, id, dim] = k.split('|'); if (v[0] < NMIN) continue;
      const z = zOf(v); if (Math.abs(z) < (dim === 'all' ? ZALL : ZSIG)) continue;
      const a = BQ.E && BQ.E.AG[id], name = a ? a.name : id, strong = z > 0;
      out.push({ key: k, env, id, dim, name, cond: this.dimName(dim), n: v[0], rate: v[1] / v[0], z, mult: multOf(v, dim === 'all' ? ZALL : ZSIG), strong,
        txt: `${name} was right ${Math.round(100 * v[1] / v[0])}% of ${v[0]} times ${dim === 'all' ? 'overall' : 'in ' + this.dimName(dim)} (${ENVN[env]}) — ${strong ? 'trusted more' : 'trusted less'}${dim === 'all' ? ' wherever no condition record says otherwise' : ' there'}.` });
    }
    out.sort((a, b) => Math.abs(b.z) - Math.abs(a.z)); this.lessons = out;
    for (const l of out) if (!this.seen.has(l.key + l.strong)) { this.seen.add(l.key + l.strong); if (this.at && BQ.Bus && this.booted) BQ.Bus.emit('memory.lesson', { id: l.id, env: l.env, txt: l.txt, strong: l.strong }); }
    this.booted = true;
  },

  /* ---------- findings: hypotheses formed on past days, judged only on later days (walk-forward, no look-ahead) ----------
     A record turns into a hypothesis on the first day its running total reaches NMIN forecasts and ZHYP standard errors.
     Only forecasts from the days after that are used to test it: confirmed if they lean the same way by ZCONF, failed if
     they lean the other way (or not at all) after NMIN of them, otherwise it stays a hypothesis that needs more evidence.
     One forecast can never create or settle a finding. Findings are recomputed from the daily records, so nothing is lost. */
  findFindings() {
    // the tournament seed sorts before every live day: it can form a hypothesis, but only later live days can judge it
    const dk0 = this.seed ? { [SEED_DAY]: { c: this.seed.c } } : {}, D = { ...dk0, ...this.days };
    const dks = Object.keys(D).sort(), cum = {}, born = {}, out = [], prev = this.fnd || {};
    for (const dk of dks) { const c = D[dk].c; for (const k in c) { if (k.endsWith('|all')) continue; const v = cum[k] || (cum[k] = [0, 0]); v[0] += c[k][0]; v[1] += c[k][1]; if (!born[k] && v[0] >= NMIN && Math.abs(zOf(v)) >= ZHYP) born[k] = { day: dk, ins: v.slice(), sign: Math.sign(zOf(v)) }; } }
    for (const k in born) {
      const b = born[k], oos = [0, 0]; for (const dk of dks) if (dk > b.day) { const v = D[dk].c[k]; if (v) { oos[0] += v[0]; oos[1] += v[1]; } }
      const zo = zOf(oos) * b.sign, status = oos[0] < NMIN ? 'hypothesis' : zo >= ZCONF ? 'confirmed' : zo <= 0 ? 'failed' : 'hypothesis';
      const [env, id, dim] = k.split('|'), a = BQ.E && BQ.E.AG[id];
      out.push({ key: k, env, id, dim, name: a ? a.name : id, cond: this.dimName(dim), day: b.day, strong: b.sign > 0, status, ins: b.ins, oos, zIns: zOf(b.ins), zOos: zOf(oos) });
    }
    const rank = { confirmed: 0, hypothesis: 1, failed: 2 }; out.sort((x, y) => rank[x.status] - rank[y.status] || Math.abs(y.zIns) - Math.abs(x.zIns));
    const now = {}; for (const f of out) now[f.key] = f.status; this.fnd = now; this.findings = out;
    if (this.fBooted) for (const f of out) {
      const ch = !prev[f.key] ? { type: 'kb.finding', from: null } : prev[f.key] !== f.status ? { type: 'kb.validate', from: prev[f.key] } : null; if (!ch) continue;
      this.kbLog.push({ t: Date.now(), key: f.key, from: ch.from, to: f.status }); if (this.kbLog.length > 500) this.kbLog.splice(0, this.kbLog.length - 500);
      if (BQ.Store && BQ.Store.ok) BQ.Store.patch('memory/kblog', {}, { log: this.kbLog });
      if (BQ.Bus) BQ.Bus.emit(ch.type, { id: f.id, env: f.env, key: f.key, from: ch.from, status: f.status });
    }
    this.fBooted = true;
    return out;
  },

  /* ---------- Obsidian notes: one note per agent, condition and environment, linked with [[wikilinks]] ---------- */
  vault() {
    const AG = (BQ.E && BQ.E.AG) || {}, notes = {}, d = this.dims(), pct = x => (Number.isFinite(x) ? Math.round(100 * x) + '%' : '—');
    const agentFile = a => 'Agents/' + a.name.replace(/[\\/:*?"<>|#^[\]]/g, '-'), condFile = dim => (dim.startsWith('rg:') ? 'Regimes/' : 'Sessions/') + this.dimName(dim).replace(/ · /g, ', ');
    const link = p => '[[' + p + '|' + p.split('/').pop() + ']]', tl = p => '[[' + p + '\\|' + p.split('/').pop() + ']]'; // tl: inside a table the | must be escaped
    const agents = Object.values(AG).filter(a => a.dir);
    for (const a of agents) {
      const all = this.record(a.env, a.id, 'all'), rows = ['| Condition | Forecasts | Right | Trust |', '|---|---|---|---|'];
      for (const dim of [...d.rg.map(x => 'rg:' + x), ...d.ss.map(x => 'ss:' + x)]) { const r = this.record(a.env, a.id, dim); if (r.n) rows.push(`| ${tl(condFile(dim))} | ${r.n} | ${pct(r.rate)} | ×${r.mult.toFixed(2)} |`); }
      const ls = this.lessons.filter(l => l.id === a.id);
      notes[agentFile(a) + '.md'] = `---\ntags: [agent, ${a.env}]\nscored: ${all.n}\n---\n# ${a.name}\n\n${a.role}\n\nEnvironment: ${link('Environments/' + ENVN[a.env])}\n\nOverall: right ${pct(all.rate)} of ${all.n} scored forecasts.${this.seed && this.seed.c[a.env + '|' + a.id + '|all'] ? ` Includes ${this.seed.c[a.env + '|' + a.id + '|all'][0]} historical calls from the [[Engine Tournament 2026-12-05|Engine Tournament]].` : ''}\n\n${rows.length > 2 ? rows.join('\n') : '_No scored forecasts yet._'}\n\n## Lessons\n${ls.length ? ls.map(l => '- ' + l.txt).join('\n') : '_None yet: no condition is clearly better or worse than a coin flip._'}\n`;
    }
    for (const dim of [...d.rg.map(x => 'rg:' + x), ...d.ss.map(x => 'ss:' + x)]) {
      const rs = agents.map(a => [a, this.record(a.env, a.id, dim)]).filter(([, r]) => r.n).sort((x, y) => y[1].shrunk - x[1].shrunk);
      notes[condFile(dim) + '.md'] = `---\ntags: [${dim.startsWith('rg:') ? 'regime' : 'session'}]\n---\n# ${this.dimName(dim)}\n\n${rs.length ? '| Agent | Forecasts | Right | Trust |\n|---|---|---|---|\n' + rs.map(([a, r]) => `| ${tl(agentFile(a))} | ${r.n} | ${pct(r.rate)} | ×${r.mult.toFixed(2)} |`).join('\n') : '_No scored forecasts in this condition yet._'}\n`;
    }
    // daily journal: what each agent got right that day and which conditions it traded in, linked both ways
    const dayKeys = Object.keys(this.days).filter(k => this.days[k].n).sort(), recent = {}, dn = k => 'Days/' + k.slice(0, 4) + '-' + k.slice(4, 6) + '-' + k.slice(6);
    dayKeys.forEach((dk, i) => {
      const c = this.days[dk].c, cond = {}, rows = [];
      for (const k in c) { const [env, id, dim] = k.split('|'); if (dim === 'all') { const a = AG[id]; if (a && a.dir) { rows.push([a, c[k]]); (recent[id] || (recent[id] = [])).push(dk); } } else cond[dim] = (cond[dim] || 0) + c[k][0]; }
      rows.sort((x, y) => y[1][1] / y[1][0] - x[1][1] / x[1][0]);
      const nav = [i ? link(dn(dayKeys[i - 1])) : null, link('Bitcoin Quantum'), i < dayKeys.length - 1 ? link(dn(dayKeys[i + 1])) : null].filter(Boolean).join(' · ');
      notes[dn(dk) + '.md'] = `---\ntags: [day]\nscored: ${this.days[dk].n}\n---\n# ${dn(dk).slice(5)}\n\n${nav}\n\n${this.days[dk].n} resolved forecasts scored.\n\n## Agents\n| Agent | Environment | Calls | Right |\n|---|---|---|---|\n${rows.map(([a, v]) => `| ${tl(agentFile(a))} | ${tl('Environments/' + ENVN[a.env])} | ${v[0]} | ${pct(v[1] / v[0])} |`).join('\n')}\n\n## Conditions\n${Object.keys(cond).sort((x, y) => cond[y] - cond[x]).map(dim => `- ${link(condFile(dim))}: ${cond[dim]} agent calls`).join('\n') || '_None._'}\n`;
    });
    for (const a of agents) if (recent[a.id] && notes[agentFile(a) + '.md']) notes[agentFile(a) + '.md'] += `\n## Recent days\n${recent[a.id].slice(-7).reverse().map(dk => '- ' + link(dn(dk))).join('\n')}\n`;
    // findings: one note each, with the research record the owner asked for; linked from the agent, condition, environment and hub
    const fdate = dk => (dk === SEED_DAY ? 'Engine Tournament (historical, Sep–Dec 2026)' : dk.slice(0, 4) + '-' + dk.slice(4, 6) + '-' + dk.slice(6)), fl = f => link(fFile(f)), byStatus = st => (this.findings || []).filter(f => f.status === st);
    const fFile = f => 'Findings/' + (f.name + ' in ' + f.cond.replace(/ · /g, ', ') + ' (' + f.env + ')').replace(/[\\/:*?"<>|#^[\]]/g, '-');
    // related research: the owner's notes (wiki, raw, output) closest in content to this finding, only above a similarity floor
    const pool = BQ.KB ? BQ.KB.ext : [];
    const relSect = f => { if (!pool.length) return ''; const a = AG[f.id], rel = BQ.KB.similarText(f.name + ' ' + f.cond, (a ? a.role : '') + ' ' + f.cond + ' ' + ENVN[f.env], pool, 4, 0.12); return rel.length ? `\n## Related research\nClosest notes by content (keyword similarity ${rel.map(r => r.score.toFixed(2)).join(', ')}); review before acting:\n${rel.map(r => '- ' + link(r.n.p)).join('\n')}\n` : ''; };
    const reuseSect = f => { const v = this.reuse[f.key]; return v && v[0] ? `\n## Reuse\nUsed in ${v[0]} weighted forecast${v[0] === 1 ? '' : 's'}; the agent was right in ${pct(v[1] / v[0])} of them${v[0] < NMIN ? ' (too few to judge)' : ''}.\n` : ''; };
    for (const f of this.findings || []) {
      const a = AG[f.id], rate = v => (v[0] ? pct(v[1] / v[0]) : '—');
      const verdict = f.status === 'confirmed' ? 'Confirmed on later forecasts that were not used to form it.' : f.status === 'failed' ? 'Failed: later forecasts did not repeat it. Kept as a record of what did not hold.' : f.oos[0] >= NMIN ? 'Needs more evidence: later forecasts lean the same way, but not clearly enough yet.' : `Waiting for evidence: ${f.oos[0]} of ${NMIN} later forecasts so far.`;
      notes[fFile(f) + '.md'] = `---\ntags: [finding, ${f.status}, ${f.env}${f.dim.startsWith('rg:') ? ', regime' : ', session'}]\nstatus: ${f.status}\nagent: "${f.name}"\nenvironment: ${f.env}\nhorizon: ${HZN[f.env]}\ncondition: "${f.cond}"\nformed: ${fdate(f.day)}\ntested_out_of_sample: ${f.oos[0] > 0}\nknowledge: ${f.status === 'confirmed' ? 'verified' : f.status === 'failed' ? 'rejected' : 'unverified'}\nconfidence_z: ${f.zIns.toFixed(2)}\nupdated: ${new Date(this.at || Date.now()).toISOString()}\n---\n# ${f.name}: ${f.strong ? 'better' : 'worse'} than a coin flip in ${f.cond}\n\n**Status:** ${f.status}. ${verdict}\n\n| Field | Value |\n|---|---|\n| Agent | ${a ? tl(agentFile(a)) : f.name} |\n| Environment | ${tl('Environments/' + ENVN[f.env])} (horizon: ${HZN[f.env]}) |\n| Condition | ${tl(condFile(f.dim))} |\n| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |\n| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |\n| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached ${NMIN}+ forecasts and ${ZHYP}+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |\n| Evidence when formed (${fdate(f.day)}) | right ${rate(f.ins)} of ${f.ins[0]} (z = ${f.zIns.toFixed(2)}) |\n| Evidence since (out of sample) | right ${rate(f.oos)} of ${f.oos[0]}${f.oos[0] ? ' (z = ' + f.zOos.toFixed(2) + ')' : ''} |\n| Confirmation rule | ${NMIN}+ later forecasts, ${ZCONF}+ standard errors the same way |\n\nSee also: [[Bitcoin Quantum]] · ${f.day === SEED_DAY ? '[[Engine Tournament 2026-12-05]]' : link(dn(f.day))}\n${relSect(f)}${reuseSect(f)}`;
    }
    const fSect = list => (list.length ? list.map(f => `- ${fl(f)} · ${f.status}`).join('\n') : '_None yet._');
    for (const a of agents) if (notes[agentFile(a) + '.md']) notes[agentFile(a) + '.md'] += `\n## Findings\n${fSect((this.findings || []).filter(f => f.id === a.id))}\n`;
    for (const dim of [...d.rg.map(x => 'rg:' + x), ...d.ss.map(x => 'ss:' + x)]) { const fs = (this.findings || []).filter(f => f.dim === dim); if (fs.length) notes[condFile(dim) + '.md'] += `\n## Findings\n${fSect(fs)}\n`; }
    for (const env of ENVS) notes['Environments/' + ENVN[env] + '.md'] = `---\ntags: [environment]\nhorizon: ${HZN[env]}\n---\n# ${ENVN[env]}\n\nAgents:\n${agents.filter(a => a.env === env).map(a => '- ' + link(agentFile(a))).join('\n')}\n\n## Findings in this environment\n${fSect((this.findings || []).filter(f => f.env === env))}\n\nFindings from one environment are never applied to another without being tested there.\n`;
    // what changed in the brain each day (from the findings change log)
    const fByKey = k => (this.findings || []).find(f => f.key === k), chTxt = c => { const f = fByKey(c.key); return f ? `${link(fFile(f))}: ${c.from ? c.from + ' → ' : 'new, '}${c.to}` : null; };
    for (const dk of dayKeys) { const ch = this.kbLog.filter(c => U.dayKey(c.t) === dk).map(chTxt).filter(Boolean); if (ch.length && notes[dn(dk) + '.md']) notes[dn(dk) + '.md'] += `\n## Research\n${[...new Set(ch)].slice(0, 30).map(x => '- ' + x).join('\n')}\n`; }
    // model performance per environment, from the existing scoring (analytics X.stats): skill, calibration, by regime, by day
    const perf = [], X = BQ.X, f3 = x => (Number.isFinite(x) ? x.toFixed(3) : '—');
    if (X && X.stats && BQ.Ledger) for (const env of ENVS) {
      let st; try { st = X.stats(env); } catch (e) { st = null; } if (!st || !st.n) continue;
      const byDay = {}; for (const r of st.rows) { const k = U.dayKey(r.t1 || r.t0); const g = byDay[k] || (byDay[k] = { n: 0, br: 0, br0: 0 }); g.n++; g.br += r.br; g.br0 += r.br0; }
      const ci = st.dirCI || [];
      notes['Performance/' + ENVN[env] + '.md'] = `---\ntags: [performance, ${env}]\nenvironment: ${env}\nhorizon: ${HZN[env]}\nforecasts: ${st.n}\nupdated: ${new Date().toISOString()}\n---\n# Performance: ${ENVN[env]}\n\n${link('Environments/' + ENVN[env])} · [[Bitcoin Quantum]]\n\n**Verdict:** ${st.verdict} (${st.n} resolved, ${st.minN} needed).\n\n| Measure | Model | No-edge baseline |\n|---|---|---|\n| Brier score (lower is better) | ${f3(st.brier)} | ${f3(st.brier0)} |\n| Log loss | ${f3(st.ll)} | ${f3(st.ll0)} |\n| Brier skill vs climatology | ${pct(st.bss)} | 0% |\n| Calibration error (ECE) | ${f3(st.ece)} | — |\n| Direction right (UP/DOWN outcomes) | ${pct(st.dirAcc)} of ${st.dirN}${ci.length ? ' (95% CI ' + pct(ci[0]) + '–' + pct(ci[1]) + ')' : ''} | 50% |\n| Skill z vs baseline | ${f3(st.z)} | — |\n\n## By market condition\n${(st.byReg || []).map(g => `- ${g.name}: skill ${pct(g.skill)} on ${g.n} forecasts`).join('\n') || '_None yet._'}\n\n## Over time (skill vs baseline per day)\n${Object.keys(byDay).sort().slice(-14).map(k => `- ${notes[dn(k) + '.md'] ? link(dn(k)) : dn(k).slice(5)}: ${pct(1 - byDay[k].br / byDay[k].br0)} on ${byDay[k].n}`).join('\n')}\n\nScored walk-forward: each forecast is fixed when issued and scored only after its window closes.\n`;
      perf.push(env);
    }
    // weekly review: only for weeks with findings activity or scored forecasts
    const wk = dk => { const d = new Date(Date.UTC(+dk.slice(0, 4), +dk.slice(4, 6) - 1, +dk.slice(6))); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return U.dayKey(d.getTime()); };
    const weeks = [...new Set(dayKeys.map(wk))].sort().slice(-8), reviews = [];
    for (const w of weeks) {
      const inW = dk => wk(dk) === w, days = dayKeys.filter(inW), n = days.reduce((t, k) => t + this.days[k].n, 0), fs = this.findings || [];
      const formed = fs.filter(f => inW(f.day)).sort((a, b) => Math.abs(b.zIns) - Math.abs(a.zIns)), ch = this.kbLog.filter(c => inW(U.dayKey(c.t)) && c.from);
      const failedBy = {}; for (const f of fs.filter(f => f.status === 'failed')) failedBy[f.name] = (failedBy[f.name] || 0) + 1;
      const contrib = {}; for (const f of fs.filter(f => f.status === 'confirmed')) contrib[f.name] = (contrib[f.name] || 0) + 1;
      if (!n && !formed.length && !ch.length) continue;
      const file = 'Reviews/Week of ' + dn(w).slice(5); reviews.push(file);
      notes[file + '.md'] = `---\ntags: [review, weekly]\nweek_of: ${dn(w).slice(5)}\nscored: ${n}\n---\n# Weekly review: week of ${dn(w).slice(5)}\n\n[[Bitcoin Quantum]] · ${days.map(k => link(dn(k))).join(' · ')}\n\n${n} resolved forecasts scored this week.\n\n## Most important new findings\n${formed.slice(0, 8).map(f => `- ${fl(f)} · ${f.status} (z ${f.zIns.toFixed(1)})`).join('\n') || '_None this week._'}\n\n## Verdicts this week\n${ch.map(chTxt).filter(Boolean).slice(0, 20).map(x => '- ' + x).join('\n') || '_None this week._'}\n\n## Unresolved questions (waiting for later data)\n${fs.filter(f => f.status === 'hypothesis' && f.oos[0] < NMIN).slice(0, 10).map(f => `- ${fl(f)}: ${f.oos[0]} of ${NMIN} later forecasts`).join('\n') || '_None._'}\n\n## Needs more evidence\n${fs.filter(f => f.status === 'hypothesis' && f.oos[0] >= NMIN).slice(0, 10).map(f => `- ${fl(f)}: leaning the same way, z ${f.zOos.toFixed(1)} on ${f.oos[0]} later forecasts`).join('\n') || '_None._'}\n\n## Repeated mistakes (findings that failed)\n${Object.entries(failedBy).sort((a, b) => b[1] - a[1]).map(([k, v]) => `- ${k}: ${v} failed finding${v === 1 ? '' : 's'}`).join('\n') || '_None._'}\n\n## Agents contributing confirmed knowledge\n${Object.entries(contrib).sort((a, b) => b[1] - a[1]).map(([k, v]) => `- ${k}: ${v} confirmed`).join('\n') || '_None yet._'}\n\n## Model performance\n${perf.map(e => '- ' + link('Performance/' + ENVN[e])).join('\n') || '_Not enough resolved forecasts yet._'}\n`;
    }
    // the learning pipeline: what has been learned, where it is waiting, what agents retrieve and reuse
    { const P = this.pipeline(), K = BQ.KB ? BQ.KB.counts : null, ru = Object.values(this.reuse).reduce((t, v) => [t[0] + v[0], t[1] + v[1]], [0, 0]);
      notes['Performance/Learning Pipeline.md'] = `---\ntags: [performance, learning]\nupdated: ${new Date().toISOString()}\nfindings: ${P.findings}\n---\n# Learning pipeline\n\n[[Bitcoin Quantum]] · [[Learning Loop]]\n\n**Where it stands:** ${P.why}\n\n## Funnel\n| Stage | Count |\n|---|---|\n| Forecasts scored | ${P.scored} |\n| Agent calls scored | ${P.calls} |\n| Records (agent × condition) | ${P.records} |\n| Records with ${NMIN}+ calls | ${P.ready} |\n| … of those ${ZHYP}+ SE from a coin flip | ${P.readySig} |\n| Findings (hypotheses formed) | ${P.findings} |\n| Tested on later data | ${P.tested} |\n| Verified (confirmed) | ${P.confirmed} |\n| Rejected (failed) | ${P.failed} |\n| Duplicate findings | 0 (one finding per agent, condition and environment) |\n\n## Closest to a finding (knowledge gaps)\n${P.closest.map(r => `- ${r.name} in ${link(condFile(r.dim))} (${ENVN[r.env]}): ${r.n} of ${NMIN} calls, right ${pct(r.rate)}`).join('\n') || '_None._'}\n\n${P.gaps} records have between ${Math.round(NMIN / 3)} and ${NMIN - 1} calls.\n\n## Retrieval\n${K ? `| Measure | Count |\n|---|---|\n| Knowledge searches (agent briefings) | ${K.searches} |\n| Items retrieved | ${K.retrieved} |\n| Notes given as context | ${K.context} |\n| Findings used in weighting | ${K.findings} |\n| Past mistakes recalled | ${K.mistakes} |\n| Semantic (Smart Connections) neighbours | ${K.semantic} |\n| Findings reused on scored forecasts | ${ru[0]} (agent right ${ru[0] ? pct(ru[1] / ru[0]) : '—'}) |` : '_Not available._'}\n\nCounted since ${K && K.since ? new Date(K.since).toISOString().slice(0, 10) : '—'}. Prose notes are context; only findings change an agent's weight.\n\n## Proposed improvements (need the owner's approval)\n${this.proposals().map(x => `- **${x.title}** Evidence: ${x.evidence} Test before adopting: ${x.test}`).join('\n') || '_None: no weakness has enough evidence yet. Proposals appear only from confirmed findings or performance measured on enough forecasts._'}\n\nNothing here is applied automatically.\n`; }
    notes['Bitcoin Quantum.md'] = `---\ntags: [index]\n---\n# Bitcoin Quantum — master index\n\nUpdated ${new Date(this.at || Date.now()).toISOString()} · ${this.nScored} resolved forecasts scored.\n\n${ENVS.map(e => '- ' + link('Environments/' + ENVN[e])).join('\n')}\n\nBrain: [[Home]] · [[Performance/Learning Pipeline|Learning pipeline]] · Performance: ${perf.map(e => link('Performance/' + ENVN[e])).join(' · ') || '_not enough forecasts yet_'} · Reviews: ${reviews.slice(-4).reverse().map(link).join(' · ') || '_none yet_'} · Days: ${dayKeys.slice(-14).reverse().map(dk => link(dn(dk))).join(' · ') || '_none yet_'}\n\n## Market conditions\nEvery condition the agents are scored in, including ones with no forecasts yet.\n\nRegimes: ${d.rg.map(x => link(condFile('rg:' + x))).join(' · ')}\n\nSessions: ${d.ss.map(x => link(condFile('ss:' + x))).join(' · ')}\n\n## Findings\nTested on later data before they count. [[Home]] has the rules.\n\n### Confirmed\n${fSect(byStatus('confirmed'))}\n\n### Hypotheses (unverified)\n${fSect(byStatus('hypothesis'))}\n\n### Failed (kept as mistakes and lessons)\n${fSect(byStatus('failed'))}\n\n## Strongest lessons\n${this.lessons.slice(0, 15).map(l => '- ' + l.txt).join('\n') || '_None yet._'}\n\n## How this works\nAn agent is scored when it took a side (reading ≥ 0.10) on a forecast that resolved UP or DOWN. Records start from ${PRIOR} imaginary forecasts at 50%, and only change trust after ${NMIN} real ones. An agent's overall record in its environment changes its trust when the hit rate is at least ${ZALL} standard errors away from 50%; a record in one regime or session overrides that at ${ZSIG} (so luck alone rarely moves either). Trust ranges from ×0.5 to ×1.5 and weights how much an agent counts in the agreement and confidence of each forecast; it never changes the forecast model's direction.\n`;
    try { const sh = this.shadow(), rate = v => v[0] ? `${v[1]} of ${v[0]} (${Math.round(100 * v[1] / v[0])}%)` : '—';
      notes['Performance/Early Learning.md'] = `---\ntags: [performance, experiment, early-learning]\n---\n# Early learning (shadow test)\n\nStarted 2026-12-07 at the owner's request. Question: does letting findings nudge agent weights early (from ${NEARLY} forecasts, at most ±15% to ±30% until a finding passes the normal bar) pick better moments to call than the current rule (no change until ${NMIN} forecasts and ${ZSIG} standard errors)? Weights only change confidence, which decides whether a forecast becomes a call; direction comes from the model either way. Each version is graded on the same forecasts with the paper-desk rule.\n\n| Environment | Forecasts compared | Calls: no weights | Calls: current weights | Calls: early learning | Calls that differ |\n|---|---|---|---|---|---|\n${['5m', '15m', 'day'].map(e => { const r = sh[e] || { n: 0, none: [0, 0], cur: [0, 0], early: [0, 0], differ: 0 }; return `| ${link('Environments/' + ENVN[e])} | ${r.n} | ${rate(r.none)} | ${rate(r.cur)} | ${rate(r.early)} | ${r.differ} |`; }).join('\n')}\n\nThe plan: after about 300 compared forecasts, if early learning picks clearly better calls than the current weights, propose it to the owner as the main rule. If not, keep the current rule and record why. Until then this is a hypothesis.\n\nSee [[Learning Loop]] · [[Research Findings]] · ${link('Bitcoin Quantum')}\n`;
      notes['Bitcoin Quantum.md'] += '\n## Experiments\n- ' + link('Performance/Early Learning') + ': findings nudge agent weights early, graded against the current rule.\n'; } catch (e) { console.warn('[BQ memory] shadow', e); }
    if (BQ.OF && BQ.OF.notes) { try { Object.assign(notes, BQ.OF.notes()); } catch (e) { console.warn('[BQ memory] orderflow', e); } }
    if (BQ.Asset && BQ.Asset.journalNotes) { try { Object.assign(notes, BQ.Asset.journalNotes()); notes['Bitcoin Quantum.md'] += '\n## Other markets\nETH, SOL and stocks: [[Performance/Markets|Markets journal]] (how the tools do outside Bitcoin).\n'; } catch (e) { console.warn('[BQ memory] markets', e); } }
    return notes;
  },
  saveVault() { if (BQ.Store && BQ.Store.ok) { BQ.Store.patch('memory/vault', {}, { at: Date.now(), n: this.nScored, notes: this.vault() }); BQ.Store.patch('memory/kbstats', {}, { at: Date.now(), stats: BQ.KB ? BQ.KB.counts : {}, reuse: this.reuse }); } this.vaultAt = Date.now(); },

  async load() {
    const S = BQ.Store; if (S && S.ok) { const lg = await S.get('memory/kblog'); if (lg && Array.isArray(lg.log)) this.kbLog = lg.log.slice(-500); }
    if (S && S.ok) { const ks = await S.get('memory/kbstats'); if (ks) { if (ks.reuse && typeof ks.reuse === 'object') this.reuse = ks.reuse; if (BQ.KB && ks.stats && typeof ks.stats === 'object') for (const k in BQ.KB.counts) if (k !== 'since' && Number.isFinite(ks.stats[k])) BQ.KB.counts[k] += ks.stats[k]; if (BQ.KB && ks.stats && ks.stats.since) BQ.KB.counts.since = ks.stats.since; } }
    if (S && S.ok) { const sd = await S.get('memory/seed'); if (sd && sd.c && typeof sd.c === 'object') this.seed = { c: sd.c, src: sd.src }; }
    if (S && S.ok) { const ds = S.days(KEEP), ps = ds.map(d => 'memory/day-' + d), docs = S.getMany ? await S.getMany(ps) : await Promise.all(ps.map(x => S.get(x))); for (const [di, d] of ds.entries()) { const doc = docs[di]; if (doc && doc.c) { S.known.add('memory/day-' + d); this.days[d] = { n: doc.n || 0, c: doc.c }; } } }
    this.rebuild(); this.seen = new Set(this.lessons.map(l => l.key + l.strong)); // lessons known at start are not announced again
  },
  async clear() { const S = BQ.Store; for (const d of Object.keys(this.days)) if (S) await S.del('memory/day-' + d); this.days = {}; this.seen.clear(); this.rebuild(); },
  start() {
    let t = 0; const later = () => { clearTimeout(t); t = setTimeout(() => this.rebuild(), 3000); };
    if (BQ.Bus) BQ.Bus.on(e => { if (e.type === 'resolved') { later(); this.onResolved(e); } else if (e.type === 'forecast') this.onForecast(e); });
    setInterval(() => { this.rebuild(); if (!this.vaultAt || Date.now() - this.vaultAt > 10 * MIN) this.saveVault(); }, 5 * MIN);
    this.load().then(() => this.saveVault()).catch(e => console.warn('[BQ memory]', e));
  },
};
Mem._t = { score, summarize, shrunk, zOf, multOf, session, NMIN, PRIOR, ZSIG, ZALL };
})();
