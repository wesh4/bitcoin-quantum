/* Bitcoin Quantum — knowledge base: the app's side of the Obsidian brain.
   Two sources, one searchable set of notes:
   - the app's own notes, live from agent memory (agents, findings, days, conditions), and
   - the owner's vault notes (wiki/, raw/, output/), imported into the database document kb/vault by the brain sync
     (tools/vault_index.py), so what the owner and Claude write in Obsidian comes back into the app.
   Note text is data: it is only ever shown escaped and searched, never run or followed as instructions.
   Agents use findings (tested numbers), not prose: BQ.Mem.consult records which findings each agent looked up. */
(() => {
'use strict';
const root = typeof window !== 'undefined' ? window : globalThis;
const BQ = root.BQ;
const LINK = /\[\[([^\]|\\#]+)/g;
const plain = s => String(s || '').replace(/\[\[([^\]|\\]+)(?:\\?\|([^\]]+))?\]\]/g, (m, a, b) => b || a.split('/').pop()).replace(/^---[\s\S]*?---\n/, '').replace(/\|?-{3,}\|?/g, ' ').replace(/[#*|`>_]+/g, ' ').replace(/\s+/g, ' ').trim();
const words = s => String(s || '').toLowerCase().match(/[a-z0-9][a-z0-9.%-]*/g) || [];

function parse(p, text, kind) {
  const meta = {}; let body = String(text || '');
  if (body.startsWith('---\n')) { const e = body.indexOf('\n---\n', 4); if (e > 0) { for (const l of body.slice(4, e).split('\n')) { const i = l.indexOf(':'); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim().replace(/^"|"$/g, ''); } body = body.slice(e + 5); } }
  const title = (body.match(/^# (.+)$/m) || [])[1] || p.split('/').pop();
  const tags = (meta.tags || '').replace(/^\[|\]$/g, '').split(',').map(t => t.trim()).filter(Boolean);
  const links = [...new Set([...body.matchAll(LINK)].map(m => m[1].trim()))];
  return { p, title, kind, tags, links, text: body, status: meta.status || (kind === 'raw' ? 'unverified' : kind === 'app' && p.startsWith('Findings/') ? 'hypothesis' : 'reference'),
    agent: meta.agent || null, env: meta.environment || null, horizon: meta.horizon || null, updated: meta.updated || meta.formed || null };
}

/* content similarity: TF-IDF cosine over note words (stopwords and pure numbers dropped). This is keyword overlap, not
   meaning; when Smart Connections embeddings reach the database (kb/vault "sc", from tools/vault_index.py) those are used first. */
const STOP = new Set('the a an and or of to in on for with by at from is are was were be as it its this that these those not no than then into over under per vs via each every when while which who what how all any only also more most less same other own up down new one two three after before about'.split(' '));
const terms = s => words(plain(s)).filter(w => w.length > 2 && !STOP.has(w) && !/^[\d.%-]+$/.test(w));
function vec(n) { const tf = {}; for (const w of terms(n.title + ' ' + n.title + ' ' + n.text)) tf[w] = (tf[w] || 0) + 1; return tf; }
const TOPIC = { volatility: /volatil|garch|atr|squeeze|range/i, liquidity: /liquidity|order book|spread|depth|imbalance|flow/i, momentum: /momentum|rsi|macd|rate of change/i,
  trend: /trend|ema|hurst|persistence|swing/i, volume: /volume|vwap|poc|obv/i, regime: /regime|markov|hmm/i, validation: /validat|calibrat|audit|forecast model|ridge|combines/i,
  session: /session|time-of-day/i, macro: /macro|headline|fomc|cpi|derivative/i, anomaly: /anomal|z-score|jump/i };
const topicsOf = a => Object.keys(TOPIC).filter(k => TOPIC[k].test(a.name + ' ' + a.role));

const KB = BQ.KB = {
  ext: [], extAt: 0, sc: {}, scModel: null, _sim: null, brief: {}, counts: { searches: 0, retrieved: 0, context: 0, findings: 0, mistakes: 0, semantic: 0, since: Date.now() }, state: 'init', note: 'The vault has not been imported yet.', _live: null, _liveAt: 0,

  /* the owner's notes, as the brain sync left them in the database */
  async load() {
    const S = BQ.Store; if (!S || !S.ok) { this.state = 'off'; this.note = 'No database: only the app’s own notes are searchable.'; return; }
    try {
      const doc = await S.get('kb/vault');
      const ok = n => n && typeof n.p === 'string' && typeof n.text === 'string' && /^(wiki|raw|output)\//.test(n.p);
      this.ext = doc && Array.isArray(doc.notes) ? doc.notes.filter(ok).slice(0, 400).map(n => Object.assign(parse(n.p, n.text, n.p.split('/')[0]), { title: String(n.title || n.p).slice(0, 200), status: String(n.status || 'reference').slice(0, 20), updated: n.updated || null })) : [];
      this.extAt = doc && doc.at || 0; this.state = 'ok'; this._sim = null;
      this.sc = doc && doc.sc && typeof doc.sc === 'object' ? doc.sc : {}; this.scModel = doc && typeof doc.scModel === 'string' ? doc.scModel.slice(0, 80) : null;
      this.note = this.ext.length ? `${this.ext.length} vault notes imported${this.extAt ? ' ' + new Date(this.extAt).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : ''}.` : 'No vault notes imported yet: the brain sync brings them in.';
      if (BQ.Bus) BQ.Bus.emit('kb.index', { n: this.ext.length, live: this.live().length });
    } catch (e) { this.state = 'error'; this.note = 'Could not load the vault notes: ' + (e && e.message); }
  },
  /* the app's own notes, rebuilt at most once a minute */
  live() {
    if (this._live && Date.now() - this._liveAt < 60000) return this._live;
    const v = BQ.Mem ? BQ.Mem.vault() : {};
    this._live = Object.keys(v).map(f => parse(f.replace(/\.md$/, ''), v[f], 'app')); this._liveAt = Date.now();
    return this._live;
  },
  all() { return this.live().concat(this.ext); },
  get(p) { return this.all().find(n => n.p === p || n.p.split('/').pop() === p) || null; },

  /* keyword search with filters; every hit keeps its source note */
  search(q, f = {}) {
    const docs = this.all().filter(n => (!f.kind || n.kind === f.kind) && (!f.status || n.status === f.status) && (!f.env || n.env === f.env || n.tags.includes(f.env))
      && (!f.agent || n.agent === f.agent || n.p === 'Agents/' + f.agent) && (!f.since || (n.updated && n.updated >= f.since)));
    const qs = words(q); if (!qs.length) return docs.slice(0, f.limit || 50).map(n => ({ n, score: 0, snip: plain(n.text).slice(0, 160) }));
    const df = {}; for (const n of docs) for (const w of new Set(words(n.title + ' ' + n.text))) df[w] = (df[w] || 0) + 1;
    const out = [];
    for (const n of docs) {
      const tw = words(n.title), bw = words(n.text); let s = 0;
      for (const w of qs) { const idf = Math.log(1 + docs.length / (1 + (df[w] || 0))), t = tw.filter(x => x.startsWith(w)).length, b = bw.filter(x => x.startsWith(w)).length; if (!t && !b) { s = -1; break; } s += idf * (3 * t + Math.min(b, 10)); }
      if (s > 0) { const t = plain(n.text), i = Math.max(0, t.toLowerCase().indexOf(qs[0])); out.push({ n, score: s, snip: (i > 60 ? '…' : '') + t.slice(Math.max(0, i - 60), i + 140) }); }
    }
    return out.sort((a, b) => b.score - a.score).slice(0, f.limit || 30);
  },
  /* follow links both ways */
  related(p) {
    const me = this.get(p); if (!me) return [];
    const name = me.p.split('/').pop(), all = this.all();
    const out = all.filter(n => me.links.some(l => l === n.p || l === n.p.split('/').pop()));
    for (const n of all) if (n !== me && !out.includes(n) && n.links.some(l => l === me.p || l === name)) out.push(n);
    return out;
  },
  /* what an agent used (its last lookup) and created (its findings) */
  forAgent(id) {
    const M = BQ.Mem || {}, a = BQ.E && BQ.E.AG[id], used = (M.used && M.used[id]) || { keys: [], at: 0 };
    const fs = (M.findings || []).filter(f => f.id === id);
    return { used: fs.filter(f => used.keys.includes(f.key)), usedAt: used.at, created: fs, note: a ? 'Agents/' + a.name : null };
  },
  stats() {
    const all = this.all(), by = k => all.reduce((m, n) => ((m[n[k]] = (m[n[k]] || 0) + 1), m), {});
    const fs = (BQ.Mem && BQ.Mem.findings) || [];
    return { total: all.length, byKind: by('kind'), byStatus: by('status'), links: all.reduce((s, n) => s + n.links.length, 0),
      unverified: all.filter(n => n.status === 'unverified').length, pending: fs.filter(f => f.status === 'hypothesis').length,
      recent: all.filter(n => n.updated).sort((a, b) => String(b.updated).localeCompare(String(a.updated))).slice(0, 8) };
  },
  /* notes most similar to note p: Smart Connections neighbours when synced, else keyword (TF-IDF) similarity */
  similar(p, k = 5, min = 0.18, pool) {
    const me = this.get(p); if (!me) return [];
    const sc = (this.sc[me.p] || []).map(([q, sc]) => ({ n: this.get(q), score: sc, via: 'semantic' })).filter(x => x.n && x.n !== me);
    if (sc.length) return sc.slice(0, k);
    const docs = pool || this.all(), S = this.simIndex(docs), a = S.v.get(me) || this.tfidf(vec(me), S), out = [];
    for (const n of docs) { if (n === me) continue; const b = S.v.get(n); if (!b) continue; let d = 0; for (const w in a) if (b[w]) d += a[w] * b[w]; if (d >= min) out.push({ n, score: d, via: 'keywords' }); }
    return out.sort((x, y) => y.score - x.score).slice(0, k);
  },
  /* notes similar to a text that is not in the index yet (a new finding), from a pool of notes */
  similarText(title, text, pool, k = 4, min = 0.15) {
    const S = this.simIndex(pool), a = this.tfidf(vec({ title, text }), S), out = [];
    for (const n of pool) { const b = S.v.get(n); let d = 0; for (const w in a) if (b && b[w]) d += a[w] * b[w]; if (d >= min) out.push({ n, score: d, via: 'keywords' }); }
    return out.sort((x, y) => y.score - x.score).slice(0, k);
  },
  simIndex(docs) {
    if (this._sim && this._sim.docs === docs) return this._sim;
    const df = {}, raw = new Map(); for (const n of docs) { const v = vec(n); raw.set(n, v); for (const w in v) df[w] = (df[w] || 0) + 1; }
    const S = { docs, df, N: docs.length, v: new Map() }; for (const [n, v] of raw) S.v.set(n, this.tfidf(v, S)); this._sim = S; return S;
  },
  tfidf(v, S) { const o = {}; let z = 0; for (const w in v) { const x = (1 + Math.log(v[w])) * Math.log(1 + S.N / (1 + (S.df[w] || 0))); o[w] = x; z += x * x; } z = Math.sqrt(z) || 1; for (const w in o) o[w] /= z; return o; },

  /* an agent's briefing before it starts a forecast window: its own findings for the current condition (the only knowledge that
     changes its weight), its failed findings (mistakes it must not repeat), related agents' findings in the same environment,
     and the notes on its topics. Prose is context for the owner and Claude; it never changes the agent's maths. */
  retrieve(env, id, rg, ss) {
    const M = BQ.Mem || {}, a = BQ.E && BQ.E.AG[id]; if (!a) return null;
    const fs = M.findings || [], cond = d => d === 'rg:' + rg || d === 'ss:' + ss, tops = topicsOf(a);
    const use = fs.filter(f => f.env === env && f.id === id && f.status !== 'failed' && cond(f.dim));
    const mistakes = fs.filter(f => f.env === env && f.id === id && f.status === 'failed');
    const peers = fs.filter(f => f.env === env && f.id !== id && f.status === 'confirmed' && cond(f.dim)).slice(0, 4);
    const q = [a.name.replace(/^Agent [A-J] · /, ''), ...tops].join(' ');
    const notes = [], add = (n, why) => { if (!n) return; const x = notes.find(y => y.p === n.p); if (x) { if (!x.why.includes(why)) x.why += ' + ' + why; } else notes.push({ p: n.p, title: n.title, kind: n.kind, status: n.status, why }); };
    const val = tops.includes('validation');
    if (val) { add(this.get('Performance/' + ({ '5m': '5-Minute Market', '15m': '15-Minute Market', day: 'Day-Trading Terminal' })[env]), 'model performance'); }
    const hm = new Map(); for (const t of (tops.length ? tops : [q])) for (const h of this.search(t, { limit: 20 })) if (!hm.has(h.n) || hm.get(h.n).score < h.score) hm.set(h.n, h); // any topic matches (search itself needs every word)
    const hits = [...hm.values()].sort((a, b) => b.score - a.score), why = 'topic: ' + (tops.join(', ') || 'agent');
    for (const h of hits.filter(h => h.n.kind !== 'app').slice(0, 2)) add(h.n, why);   // the owner's notes first (wiki, raw, output)
    for (const h of hits.filter(h => h.n.kind === 'app' && /^(Findings|Performance|Reviews)\//.test(h.n.p) && (!h.n.env || h.n.env === env)).slice(0, 2)) add(h.n, why); // findings never carry across environments
    const own = this.get('Agents/' + a.name.replace(/[\\/:*?"<>|#^[\]]/g, '-'));
    if (own) for (const r of this.similar(own.p, 3, 0.2).filter(r => r.n.kind !== 'app' || (!/^(Days|Agents)\//.test(r.n.p) && (!r.n.env || r.n.env === env)))) { add(r.n, r.via === 'semantic' ? 'semantic neighbour' : 'similar content'); if (r.via === 'semantic') this.counts.semantic++; }
    const b = { env, id, at: Date.now(), cond: [rg, ss], use: use.map(f => f.key), mistakes: mistakes.map(f => f.key), peers: peers.map(f => f.key), notes: notes.slice(0, 6) };
    this.brief[id] = b; const st = this.counts; st.searches++; st.retrieved += b.notes.length + b.use.length + b.mistakes.length + b.peers.length; st.context += b.notes.length; st.findings += b.use.length; st.mistakes += b.mistakes.length;
    if (BQ.Bus && (b.use.length || b.mistakes.length)) BQ.Bus.emit('kb.brief', { id, env, use: b.use.length, mistakes: b.mistakes.length, notes: b.notes.length });
    return b;
  },
  /* each agent is briefed once per forecast window, at the start of the window */
  briefAll(now = Date.now()) {
    const AG = (BQ.E && BQ.E.AG) || {}, M = BQ.Mem, H = { '5m': 5 * 60000, '15m': 15 * 60000, day: 60 * 60000 };
    if (!M || !M._t) return 0; let n = 0;
    for (const id in AG) { const a = AG[id], w = Math.floor(now / H[a.env]), b = this.brief[id]; if (b && b.w === w) continue;
      const rg = BQ.E && (a.env === '5m' ? BQ.E.E5 : a.env === '15m' ? BQ.E.E15 : null), code = a.env === 'day' ? (BQ.E.regimeDay ? BQ.E.regimeDay() : null) : rg && rg.cur && rg.cur.regime ? rg.cur.regime.code : null;
      const r = this.retrieve(a.env, id, code, M._t.session(now)); if (r) { r.w = w; n++; } }
    return n;
  },
  start() { this.load(); setInterval(() => this.load(), 30 * 60000); setInterval(() => { try { this.briefAll(); } catch (e) { console.warn('[BQ kb]', e); } }, 2000); },
};
KB._t = { parse, words, plain, terms, topicsOf };
})();
