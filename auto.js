/* Lodestar · Autopilot (owner decision, Dec 10 2026: "full autonomy").
   Two halves:
   1. Research Lab (this file, in the app, every 10 minutes): mines every resolved forecast for conditions the agent memory
      does not track (weekend, late calls, agreement, volatility third, crowd mood from the hourly feed) plus the bot's own
      record by regime and session. Walk-forward: a pattern forms on earlier days and is judged only on later days.
      It also makes the bench decisions from each agent's last 14 days, and writes a compact digest to auto/lab.
   2. The hourly research agent (tools/autoresearch.py, run by a scheduled Claude task) reads auto/lab, adds news and social
      sentiment (auto/feed), tests strategy settings on Binance history once a day (auto/policy: params), and writes it all
      into the Obsidian vault under Research/.
   Hard limits the research cannot widen:
     - bench: a 5m/15m directional agent stops counting (trust 0) but keeps running and being scored, so it can earn its
       way back; never more than half of an environment's directional agents at once.
     - condition trust: a confirmed pattern nudges an agent's trust ×0.85 or ×1.15 in that condition; total stays ×0.5–×1.5.
     - params: the fade agents' cut-off (th) and look-back (n), each within ×0.5–×2 of the tested default.
   The owner's controls live in auto/owner (written only by the app): a master switch, and per-change "undo" locks that last
   7 days. Code is never changed by any of this. */
(() => {
const BQ = window.BQ, U = BQ.U;
const A = BQ.Auto = { pol: null, own: { off: false, locks: {} }, feed: null, at: 0 };
const cl = (v, a, b) => Math.min(b, Math.max(a, v));
const fin = x => typeof x === 'number' && isFinite(x);
const locked = k => { const t = A.own.locks && A.own.locks[k]; return fin(t) && t > Date.now(); };
A.on = () => !A.own.off;

/* ---------- Research Lab ---------- */
const NB = 40, ZB = 3;     // a pattern forms at ≥ 40 calls and ≥ 3 standard errors from 50% (many conditions are tested at once)
const NO = 30, ZO = 2;     // …and is confirmed only by ≥ 30 LATER calls that are again ≥ 2 SE the same way (failed if they lean the other way)
const KEEPD = 60;          // days of lab summaries loaded at start
const BN = 60, BZ = -2.5, UZ = -1.5;   // bench at ≥ 60 calls in 14 days and ≤ −2.5 SE; un-bench once the 14-day record is above −1.5 SE
const L = A.lab = { days: {}, found: [], agents: {}, log: [], cut: {}, st: {}, cm: {}, n: 0, at: 0 };
const zOf = v => (v && v[0] ? (v[1] / v[0] - 0.5) / Math.sqrt(0.25 / v[0]) : 0);
const pct = v => (v && v[0] ? Math.round(100 * v[1] / v[0]) + '%' : '—');
const isWE = t => { const d = new Date(t).getUTCDay(); return d === 0 || d === 6; };
const ssOf = t => { const h = new Date(t).getUTCHours(); return h < 7 ? 'asia' : h < 13 ? 'eu' : h < 21 ? 'us' : 'late'; };
const DN = { 'wk:we': 'Weekends', 'wk:wd': 'Weekdays', 'late:y': 'Late calls (window already running)', 'late:n': 'Calls at the window start',
  'ag:lo': 'Agents split (2 or fewer agree)', 'ag:hi': 'Agents agree (4 or more)', 'vb:lo': 'Quiet market (lowest volatility third)',
  'vb:mid': 'Middle volatility third', 'vb:hi': 'Busy market (highest volatility third)', 'sn:bull': 'Crowd bullish (social sentiment)',
  'sn:neu': 'Crowd neutral (social sentiment)', 'sn:bear': 'Crowd bearish (social sentiment)', all: 'All conditions' };
A.dimName = dim => DN[dim] || (BQ.Mem && BQ.Mem.dimName ? BQ.Mem.dimName(dim) : dim) || dim;
A.agName = id => (id === 'ens' ? 'Lodestar itself (the combined call)' : ((BQ.E && BQ.E.AG[id]) || {}).name || id);
// crowd mood from the hourly feed, only while fresh (3 hours)
A.snNow = () => { const s = A.feed && A.feed.sn; return s && fin(A.feed.at) && Date.now() - A.feed.at < 3 * 3600e3 && /^(bull|neu|bear)$/.test(s.label) ? s.label : null; };

function vbCuts(rows) { const s = rows.map(f => f.sg).filter(fin).sort((a, b) => a - b); return s.length < 30 ? null : [s[Math.floor(s.length / 3)], s[Math.floor(2 * s.length / 3)]]; }
function dimsOf(f, cut) {
  const d = ['wk:' + (isWE(f.t0) ? 'we' : 'wd'), 'late:' + (f.late ? 'y' : 'n')];
  if (fin(f.ag)) { if (f.ag <= 2) d.push('ag:lo'); else if (f.ag >= 4) d.push('ag:hi'); }
  if (cut && fin(f.sg)) d.push('vb:' + (f.sg <= cut[0] ? 'lo' : f.sg <= cut[1] ? 'mid' : 'hi'));
  if (/^(bull|neu|bear)$/.test(f.sn || '')) d.push('sn:' + f.sn);
  return d;
}
// cells "env|agent|dim" → [calls, right]; "ens" is the bot's own combined call (scored on dirHit), also by regime and session
function cellsOf(rows, cut) {
  const c = {}, AG = (BQ.E && BQ.E.AG) || {}, add = (k, h) => { const v = c[k] || (c[k] = [0, 0]); v[0]++; v[1] += h; };
  for (const f of rows) {
    if (f.st !== 'done' || (f.o !== 0 && f.o !== 2)) continue;
    const up = f.o === 0, ds = dimsOf(f, cut);
    if (typeof f.dirHit === 'boolean') { const h = f.dirHit ? 1 : 0, b = f.env + '|ens|'; add(b + 'all', h); for (const d of ds) add(b + d, h); if (f.rg) add(b + 'rg:' + f.rg, h); add(b + 'ss:' + ssOf(f.t0), h); }
    for (const id in f.a || {}) { const r = f.a[id]; if (!(Math.abs(r) >= 10)) continue; const a = AG[id]; if (a && !a.dir) continue; const h = (r > 0) === up ? 1 : 0, b = f.env + '|' + id + '|'; for (const d of ds) add(b + d, h); }
  }
  return c;
}
function note(txt) { L.log.push({ at: Date.now(), txt }); if (L.log.length > 60) L.log.splice(0, L.log.length - 60); }

function findPatterns() {
  const dks = Object.keys(L.days).sort(), cum = {}, born = {}, out = [];
  for (const dk of dks) for (const k in L.days[dk]) { if (k.endsWith('|all')) continue; const x = L.days[dk][k], v = cum[k] || (cum[k] = [0, 0]); v[0] += x[0]; v[1] += x[1]; if (!born[k] && v[0] >= NB && Math.abs(zOf(v)) >= ZB) born[k] = { day: dk, ins: v.slice(), s: Math.sign(zOf(v)) }; }
  for (const k in born) {
    const b = born[k], oos = [0, 0]; for (const dk of dks) if (dk > b.day) { const v = L.days[dk][k]; if (v) { oos[0] += v[0]; oos[1] += v[1]; } }
    const zo = zOf(oos) * b.s, st = oos[0] < NO ? 'hypothesis' : zo >= ZO ? 'confirmed' : zo <= 0 ? 'failed' : 'hypothesis';
    const [env, id, dim] = k.split('|'); out.push({ k, env, id, dim, st, day: b.day, s: b.s, ins: b.ins, oos });
  }
  const rank = { confirmed: 0, hypothesis: 1, failed: 2 }; out.sort((x, y) => rank[x.st] - rank[y.st] || Math.abs(zOf(y.ins)) - Math.abs(zOf(x.ins)));
  for (const f of out) { const was = L.st[f.k], d = `${A.agName(f.id)} (${f.env}) · ${A.dimName(f.dim)}: ${f.s > 0 ? 'strong' : 'weak'}, right ${pct(f.ins)} of ${f.ins[0]}`;
    if (!was) note('New pattern spotted — ' + d + '. Waiting for later forecasts to test it.');
    else if (was !== f.st) note(`Pattern ${f.st === 'confirmed' ? 'CONFIRMED' : f.st === 'failed' ? 'failed' : 'back to testing'} — ${d}; later forecasts: right ${pct(f.oos)} of ${f.oos[0]}.`);
    L.st[f.k] = f.st; }
  L.found = out;
  // confirmed patterns the engines can check live (weekend/weekday, crowd mood) nudge trust in that condition
  const cm = {}; for (const f of out) if (f.st === 'confirmed' && f.id !== 'ens' && /^(wk|sn):/.test(f.dim)) cm[f.env + '|' + f.id + '|' + f.dim] = f.s > 0 ? 1.15 : 0.85;
  L.cm = cm;
}

function rec14(env, id) { const M = BQ.Mem, v = [0, 0]; if (!M || !M.days) return v; const ok = new Set(BQ.Store.days(14)); for (const d in M.days) if (ok.has(d)) { const x = M.days[d].c && M.days[d].c[env + '|' + id + '|all']; if (x) { v[0] += x[0]; v[1] += x[1]; } } return v; }
function decide() {
  const AG = (BQ.E && BQ.E.AG) || {}, next = {}, now = Date.now();
  for (const id in AG) {
    const a = AG[id]; if (!a.dir || !/^(5m|15m)$/.test(a.env)) continue;
    const v = rec14(a.env, id), z = zOf(v), p = L.agents[id];
    if (p && p.bench) {
      if (z > UZ) note(`${a.name} un-benched: its 14-day record recovered to ${pct(v)} of ${v[0]} calls.`);
      else next[id] = Object.assign({}, p, { n: v[0], r: v[1] / v[0] });
    } else if (v[0] >= BN && z <= BZ) {
      next[id] = { bench: true, at: now, n: v[0], r: v[1] / v[0], why: `Right ${pct(v)} of ${v[0]} calls over the last 14 days, ${(-z).toFixed(1)} standard errors worse than a coin flip` };
      note(`${a.name} benched: ${next[id].why}. It keeps running and being scored; it comes back once its record recovers.`);
    }
  }
  L.agents = next; BS = benchSet();
}

let dirty = false;
function mine() {
  const Lg = BQ.Ledger; if (!Lg || !Lg.done) return;
  const byDay = {}; let n = 0;
  for (const env of ['5m', '15m', 'day']) { const rows = Lg.done(env); L.cut[env] = vbCuts(rows); for (const f of rows) { const dk = U.dayKey(f.t0); ((byDay[dk] = byDay[dk] || {})[env] = byDay[dk][env] || []).push(f); n++; } }
  for (const dk in byDay) {
    const c = {}; for (const env in byDay[dk]) Object.assign(c, cellsOf(byDay[dk][env], L.cut[env]));
    if (JSON.stringify(L.days[dk] || {}) !== JSON.stringify(c)) { L.days[dk] = c; dirty = true; if (BQ.Store.ok && Object.keys(c).length) BQ.Store.patch('auto/day-' + dk, { day: dk }, { c }); }
  }
  L.n = n;
}
A.run = () => {
  const before = JSON.stringify(L.log.slice(-1)), bench0 = JSON.stringify(Object.keys(L.agents).sort());
  mine(); findPatterns(); decide(); L.at = Date.now();
  if (dirty || JSON.stringify(L.log.slice(-1)) !== before || JSON.stringify(Object.keys(L.agents).sort()) !== bench0 || !L.saved || Date.now() - L.saved > 30 * 60000) { dirty = false; saveLab(); }
};
// the compact digest the hourly research agent reads (kept small: one db_get)
A.digest = () => {
  const AG = (BQ.E && BQ.E.AG) || {}, rec = {};
  for (const id in AG) { const a = AG[id]; if (a.dir) rec[a.env + '|' + id] = rec14(a.env, id); }
  const ens = {}; for (const env of ['5m', '15m', 'day']) { const v = [0, 0]; for (const dk of BQ.Store.days(14)) { const x = L.days[dk] && L.days[dk][env + '|ens|all']; if (x) { v[0] += x[0]; v[1] += x[1]; } } ens[env] = v; }
  const keep = L.found.filter(f => f.st === 'confirmed').concat(L.found.filter(f => f.st === 'hypothesis').slice(0, 30), L.found.filter(f => f.st === 'failed').slice(0, 10));
  return { at: Date.now(), v: 1, n: L.n, days: Object.keys(L.days).length, ens, rec,
    found: keep.map(f => [f.k, f.st, f.day, f.s, f.ins[0], f.ins[1], f.oos[0], f.oos[1]]),
    bench: Object.entries(L.agents).filter(([, r]) => r.bench).map(([id, r]) => ({ id, env: (AG[id] || {}).env, name: (AG[id] || {}).name || id, at: r.at, n: r.n, r: r.r, why: r.why, undone: locked('a:' + id) })),
    log: L.log.slice(-40), names: Object.fromEntries(Object.values(AG).filter(a => a.dir).map(a => [a.id, a.name])) };
};
function saveLab() { if (!BQ.Store || !BQ.Store.ok) return; L.saved = Date.now(); try { BQ.Store.patch('auto/lab', {}, A.digest()); } catch (e) {} }

/* ---------- applying it ---------- */
function benchSet() {
  const AG = (BQ.E && BQ.E.AG) || {}, by = {};
  for (const id in L.agents) { const r = L.agents[id], a = AG[id]; if (!r || !r.bench || locked('a:' + id) || !a || !a.dir || !/^(5m|15m)$/.test(a.env)) continue; (by[a.env] = by[a.env] || []).push(id); }
  const out = new Set();
  for (const env in by) { const total = Object.values(AG).filter(a => a.env === env && a.dir).length; if (by[env].length <= Math.floor(total / 2)) by[env].forEach(id => out.add(id)); }
  return out;
}
let BS = new Set();
A.benched = id => A.on() && BS.has(id);
// multiplier on top of the agent's own memory trust (0 = benched); t = forecast time, for condition patterns
A.w = (env, id, t) => {
  if (!A.on()) return 1; if (BS.has(id)) return 0; if (locked('a:' + id)) return 1;
  const wk = 'wk:' + (isWE(t || Date.now()) ? 'we' : 'wd'), sn = A.snNow();
  return L.cm[env + '|' + id + '|' + wk] || (sn && L.cm[env + '|' + id + '|sn:' + sn]) || 1;
};
A.trust = (m, env, id, t) => { const w = A.w(env, id, t); return w === 0 ? 0 : w === 1 ? m : cl(m * w, 0.5, 1.5); };
// a fade agent's setting, kept inside ×0.5–×2 of its tested default (set by the daily strategy test)
A.param = (id, k, def) => { if (!A.on() || !A.pol) return def; const r = (A.pol.params || {})[id]; if (!r || !fin(r[k]) || locked('p:' + id)) return def; const v = cl(r[k], def * 0.5, def * 2); return k === 'n' ? Math.round(v) : v; };

/* ---------- owner controls ---------- */
async function saveOwner() { try { await BQ.Store.patch('auto/owner', {}, { off: !!A.own.off, locks: A.own.locks || {}, at: Date.now() }); } catch (e) {} }
A.setOff = off => { A.own.off = !!off; BS = benchSet(); saveOwner(); };
A.undo = key => { A.own.locks = Object.assign({}, A.own.locks, { [key]: Date.now() + 7 * 864e5 }); BS = benchSet(); saveOwner(); };      // 'a:<id>' or 'p:<id>'
A.undoAll = () => { const Lk = Object.assign({}, A.own.locks), until = Date.now() + 7 * 864e5; for (const id in L.agents) Lk['a:' + id] = until; for (const k in L.cm) Lk['a:' + k.split('|')[1]] = until; for (const id in (A.pol && A.pol.params) || {}) Lk['p:' + id] = until; A.own.locks = Lk; BS = benchSet(); saveOwner(); };
A.allowAgain = key => { const Lk = Object.assign({}, A.own.locks); delete Lk[key]; A.own.locks = Lk; BS = benchSet(); saveOwner(); };
A.locked = locked;
// active changes, for the app's Autopilot card
A.active = () => {
  const out = [], AG = (BQ.E && BQ.E.AG) || {}, nm = id => (AG[id] ? AG[id].name : id);
  for (const id in L.agents) { const r = L.agents[id]; if (!r || !r.bench) continue;
    out.push({ key: 'a:' + id, id, name: nm(id), what: BS.has(id) ? 'Benched (still scored in the background)' : locked('a:' + id) ? 'Bench undone by you' : 'Bench not applied (would bench over half its group)', why: r.why, at: r.at, live: BS.has(id) }); }
  for (const f of L.found) { const key = f.env + '|' + f.id + '|' + f.dim; if (!L.cm[key] || L.agents[f.id]) continue;
    out.push({ key: 'a:' + f.id, id: f.id, name: nm(f.id), what: locked('a:' + f.id) ? 'Trust change undone by you' : `Trust ×${L.cm[key].toFixed(2)} on ${A.dimName(f.dim).toLowerCase()}`, why: `Confirmed pattern: right ${pct(f.ins)} of ${f.ins[0]} when found, then ${pct(f.oos)} of ${f.oos[0]} later`, at: 0, live: !locked('a:' + f.id) }); }
  for (const id in (A.pol && A.pol.params) || {}) { const r = A.pol.params[id]; if (!r) continue;
    out.push({ key: 'p:' + id, id, name: nm(id), what: locked('p:' + id) ? 'Setting change undone by you' : Object.entries(r).filter(([k]) => k === 'th' || k === 'n').map(([k, v]) => (k === 'th' ? 'cut-off ' : 'look-back ') + (k === 'n' ? Math.round(v) + ' min' : (+v).toFixed(4))).join(', '), why: r.why, at: r.at, live: !locked('p:' + id) }); }
  return out.sort((a, b) => (b.at || 0) - (a.at || 0));
};

/* ---------- loading: owner/policy/feed every 5 minutes, the lab every 10 ---------- */
async function load() {
  const St = BQ.Store; if (!St || !St.ok) return;
  try { const o = await St.get('auto/owner'); if (o) A.own = { off: !!o.off, locks: o.locks || {} }; } catch (e) {}
  try { const p = await St.get('auto/policy'); if (p) A.pol = p; } catch (e) {}
  try { const f = await St.get('auto/feed'); if (f) A.feed = f; } catch (e) {}
  A.at = Date.now(); BS = benchSet();
}
A.load = load;
async function boot() {
  const St = BQ.Store; if (!St || !St.ok) return;
  try { const d = await St.get('auto/lab'); if (d) { if (Array.isArray(d.log)) L.log = d.log.slice(-60); for (const b of d.bench || []) if (b && b.id) L.agents[b.id] = { bench: true, at: b.at, n: b.n, r: b.r, why: b.why }; for (const f of d.found || []) if (Array.isArray(f)) L.st[f[0]] = f[1]; } } catch (e) {}
  const ds = St.days(KEEPD), ps = ds.map(dk => 'auto/day-' + dk), docs = St.getMany ? await St.getMany(ps) : await Promise.all(ps.map(x => St.get(x).catch(() => null)));
  ds.forEach((dk, i) => { const doc = docs[i]; if (doc && doc.c) { if (St.known) St.known.add('auto/day-' + dk); L.days[dk] = doc.c; } });
  BS = benchSet();
}
A._boot = boot;
(async () => {
  for (let i = 0; i < 60 && (!BQ.Store || BQ.Store.state === 'init'); i++) await U.sleep(500);
  await load(); await boot();
  setInterval(() => load().catch(() => {}), 5 * 60000);
  for (let i = 0; i < 120 && !(BQ.Mem && BQ.Mem.at); i++) await U.sleep(1000);   // after agent memory has loaded its days
  try { A.run(); } catch (e) { console.warn('[BQ autopilot]', e); }
  setInterval(() => { try { A.run(); } catch (e) { console.warn('[BQ autopilot]', e); } }, 10 * 60000);
})();
})();
