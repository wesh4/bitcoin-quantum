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
const MINREAD = 10;   // |reading| ≥ 0.10 counts as the agent taking a side (readings are stored ×100)
const PRIOR = 20;     // pseudo-forecasts at 50% that every record starts from (shrinks small samples toward "no skill")
const NMIN = 30;      // scored forecasts before a record may change trust or become a lesson
const ZSIG = 3;       // a record changes trust or becomes a lesson only when its hit rate is ≥ 3 standard errors from 50%
                      // (about 25 agents × 13 conditions are tested at once, so 2 would flag coin-flip agents by chance)
const KEEP = 120;     // days of daily summaries loaded at start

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
const multOf = v => (v && v[0] >= NMIN && Math.abs(zOf(v)) >= ZSIG ? Math.max(0.5, Math.min(1.5, 1 + 4 * (shrunk(v) - 0.5))) : 1);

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
    for (const d in this.days) { const s = this.days[d]; n += s.n; for (const k in s.c) { const v = cells[k] || (cells[k] = [0, 0]); v[0] += s.c[k][0]; v[1] += s.c[k][1]; } }
    this.cells = cells; this.nScored = n; this.at = Date.now();
    const tt = {}; for (const k in cells) tt[k] = multOf(cells[k]); this.trustTab = tt;
    this.findLessons();
    this.state = n ? 'ok' : 'empty';
    this.note = n ? `${n} resolved forecasts scored across ${Object.keys(this.days).length} day${Object.keys(this.days).length === 1 ? '' : 's'}.` : 'No resolved forecasts with a direction yet. Memory fills as forecasts resolve while the app is open.';
    if (BQ.Bus) BQ.Bus.emit('memory', { n });
  },

  /* trust multiplier for an agent now: from whichever of its current-regime and current-session records is more clearly
     different from a coin flip (1 when neither is). Taking one, not both, avoids counting the same weakness twice. */
  trust(env, id, rg, t) {
    if (!this.on()) return 1;
    const b = env + '|' + id + '|', a = this.cells[b + 'rg:' + rg], s = this.cells[b + 'ss:' + session(t || U.now())];
    const za = a ? Math.abs(zOf(a)) : 0, zs = s ? Math.abs(zOf(s)) : 0;
    return (za >= zs ? this.trustTab[b + 'rg:' + rg] : this.trustTab[b + 'ss:' + session(t || U.now())]) || 1;
  },
  record(env, id, dim) { const v = this.cells[env + '|' + id + '|' + dim]; return v ? { n: v[0], hits: v[1], rate: v[1] / v[0], shrunk: shrunk(v), z: zOf(v), mult: multOf(v) } : { n: 0, hits: 0, rate: NaN, shrunk: 0.5, z: 0, mult: 1 }; },
  dims() { return { rg: Object.keys(TRN).flatMap(t => Object.keys(VON).map(v => t + v)), ss: Object.keys(SSN) }; },
  dimName(dim) { if (dim === 'all') return 'All conditions'; const [k, v] = dim.split(':'); return k === 'rg' ? rgName(v) : SSN[v]; },

  findLessons() {
    const out = [];
    for (const k in this.cells) {
      const v = this.cells[k], [env, id, dim] = k.split('|'); if (v[0] < NMIN || dim === 'all') continue;
      const z = zOf(v); if (Math.abs(z) < ZSIG) continue;
      const a = BQ.E && BQ.E.AG[id], name = a ? a.name : id, strong = z > 0;
      out.push({ key: k, env, id, dim, name, cond: this.dimName(dim), n: v[0], rate: v[1] / v[0], z, mult: multOf(v), strong,
        txt: `${name} was right ${Math.round(100 * v[1] / v[0])}% of ${v[0]} times in ${this.dimName(dim)} (${ENVN[env]}) — ${strong ? 'trusted more' : 'trusted less'} there.` });
    }
    out.sort((a, b) => Math.abs(b.z) - Math.abs(a.z)); this.lessons = out;
    for (const l of out) if (!this.seen.has(l.key + l.strong)) { this.seen.add(l.key + l.strong); if (this.at && BQ.Bus && this.booted) BQ.Bus.emit('memory.lesson', { id: l.id, env: l.env, txt: l.txt, strong: l.strong }); }
    this.booted = true;
  },

  /* ---------- Obsidian notes: one note per agent, condition and environment, linked with [[wikilinks]] ---------- */
  vault() {
    const AG = (BQ.E && BQ.E.AG) || {}, notes = {}, d = this.dims(), pct = x => (Number.isFinite(x) ? Math.round(100 * x) + '%' : '—');
    const agentFile = a => 'Agents/' + a.name.replace(/[\\/:*?"<>|#^[\]]/g, '-'), condFile = dim => (dim.startsWith('rg:') ? 'Regimes/' : 'Sessions/') + this.dimName(dim).replace(/ · /g, ', ');
    const link = p => '[[' + p + '|' + p.split('/').pop() + ']]';
    const agents = Object.values(AG).filter(a => a.dir);
    for (const a of agents) {
      const all = this.record(a.env, a.id, 'all'), rows = ['| Condition | Forecasts | Right | Trust |', '|---|---|---|---|'];
      for (const dim of [...d.rg.map(x => 'rg:' + x), ...d.ss.map(x => 'ss:' + x)]) { const r = this.record(a.env, a.id, dim); if (r.n) rows.push(`| ${link(condFile(dim))} | ${r.n} | ${pct(r.rate)} | ×${r.mult.toFixed(2)} |`); }
      const ls = this.lessons.filter(l => l.id === a.id);
      notes[agentFile(a) + '.md'] = `---\ntags: [agent, ${a.env}]\nscored: ${all.n}\n---\n# ${a.name}\n\n${a.role}\n\nEnvironment: ${link('Environments/' + ENVN[a.env])}\n\nOverall: right ${pct(all.rate)} of ${all.n} scored forecasts.\n\n${rows.length > 2 ? rows.join('\n') : '_No scored forecasts yet._'}\n\n## Lessons\n${ls.length ? ls.map(l => '- ' + l.txt).join('\n') : '_None yet: no condition is clearly better or worse than a coin flip._'}\n`;
    }
    for (const dim of [...d.rg.map(x => 'rg:' + x), ...d.ss.map(x => 'ss:' + x)]) {
      const rs = agents.map(a => [a, this.record(a.env, a.id, dim)]).filter(([, r]) => r.n).sort((x, y) => y[1].shrunk - x[1].shrunk);
      notes[condFile(dim) + '.md'] = `---\ntags: [${dim.startsWith('rg:') ? 'regime' : 'session'}]\n---\n# ${this.dimName(dim)}\n\n${rs.length ? '| Agent | Forecasts | Right | Trust |\n|---|---|---|---|\n' + rs.map(([a, r]) => `| ${link(agentFile(a))} | ${r.n} | ${pct(r.rate)} | ×${r.mult.toFixed(2)} |`).join('\n') : '_No scored forecasts in this condition yet._'}\n`;
    }
    // daily journal: what each agent got right that day and which conditions it traded in, linked both ways
    const dayKeys = Object.keys(this.days).filter(k => this.days[k].n).sort(), recent = {}, dn = k => 'Days/' + k.slice(0, 4) + '-' + k.slice(4, 6) + '-' + k.slice(6);
    dayKeys.forEach((dk, i) => {
      const c = this.days[dk].c, cond = {}, rows = [];
      for (const k in c) { const [env, id, dim] = k.split('|'); if (dim === 'all') { const a = AG[id]; if (a && a.dir) { rows.push([a, c[k]]); (recent[id] || (recent[id] = [])).push(dk); } } else cond[dim] = (cond[dim] || 0) + c[k][0]; }
      rows.sort((x, y) => y[1][1] / y[1][0] - x[1][1] / x[1][0]);
      const nav = [i ? link(dn(dayKeys[i - 1])) : null, link('Bitcoin Quantum'), i < dayKeys.length - 1 ? link(dn(dayKeys[i + 1])) : null].filter(Boolean).join(' · ');
      notes[dn(dk) + '.md'] = `---\ntags: [day]\nscored: ${this.days[dk].n}\n---\n# ${dn(dk).slice(5)}\n\n${nav}\n\n${this.days[dk].n} resolved forecasts scored.\n\n## Agents\n| Agent | Environment | Calls | Right |\n|---|---|---|---|\n${rows.map(([a, v]) => `| ${link(agentFile(a))} | ${link('Environments/' + ENVN[a.env])} | ${v[0]} | ${pct(v[1] / v[0])} |`).join('\n')}\n\n## Conditions\n${Object.keys(cond).sort((x, y) => cond[y] - cond[x]).map(dim => `- ${link(condFile(dim))}: ${cond[dim]} agent calls`).join('\n') || '_None._'}\n`;
    });
    for (const a of agents) if (recent[a.id] && notes[agentFile(a) + '.md']) notes[agentFile(a) + '.md'] += `\n## Recent days\n${recent[a.id].slice(-7).reverse().map(dk => '- ' + link(dn(dk))).join('\n')}\n`;
    for (const env of ENVS) notes['Environments/' + ENVN[env] + '.md'] = `---\ntags: [environment]\n---\n# ${ENVN[env]}\n\n${agents.filter(a => a.env === env).map(a => '- ' + link(agentFile(a))).join('\n')}\n`;
    notes['Bitcoin Quantum.md'] = `# Bitcoin Quantum — agent memory\n\nUpdated ${new Date(this.at || Date.now()).toISOString()} · ${this.nScored} resolved forecasts scored.\n\n${ENVS.map(e => '- ' + link('Environments/' + ENVN[e])).join('\n')}\n\nBrain: [[Home]] · Days: ${dayKeys.slice(-14).reverse().map(dk => link(dn(dk))).join(' · ') || '_none yet_'}\n\n## Strongest lessons\n${this.lessons.slice(0, 15).map(l => '- ' + l.txt).join('\n') || '_None yet._'}\n\n## How this works\nAn agent is scored when it took a side (reading ≥ 0.10) on a forecast that resolved UP or DOWN. Records start from ${PRIOR} imaginary forecasts at 50%, and only change trust after ${NMIN} real ones, and only when the hit rate is at least ${ZSIG} standard errors away from 50% (so luck alone rarely moves it). Trust ranges from ×0.5 to ×1.5 and weights how much an agent counts in the agreement and confidence of each forecast; it never changes the forecast model's direction.\n`;
    return notes;
  },
  saveVault() { if (BQ.Store && BQ.Store.ok) BQ.Store.patch('memory/vault', {}, { at: Date.now(), n: this.nScored, notes: this.vault() }); this.vaultAt = Date.now(); },

  async load() {
    const S = BQ.Store; if (S && S.ok) for (const d of S.days(KEEP)) { const doc = await S.get('memory/day-' + d); if (doc && doc.c) { S.known.add('memory/day-' + d); this.days[d] = { n: doc.n || 0, c: doc.c }; } }
    this.rebuild(); this.seen = new Set(this.lessons.map(l => l.key + l.strong)); // lessons known at start are not announced again
  },
  async clear() { const S = BQ.Store; for (const d of Object.keys(this.days)) if (S) await S.del('memory/day-' + d); this.days = {}; this.seen.clear(); this.rebuild(); },
  start() {
    let t = 0; const later = () => { clearTimeout(t); t = setTimeout(() => this.rebuild(), 3000); };
    if (BQ.Bus) BQ.Bus.on(e => { if (e.type === 'resolved') later(); });
    setInterval(() => { this.rebuild(); if (!this.vaultAt || Date.now() - this.vaultAt > 10 * MIN) this.saveVault(); }, 5 * MIN);
    this.load().then(() => this.saveVault()).catch(e => console.warn('[BQ memory]', e));
  },
};
Mem._t = { score, summarize, shrunk, zOf, multOf, session, NMIN, PRIOR, ZSIG };
})();
