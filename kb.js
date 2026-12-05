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

const KB = BQ.KB = {
  ext: [], extAt: 0, state: 'init', note: 'The vault has not been imported yet.', _live: null, _liveAt: 0,

  /* the owner's notes, as the brain sync left them in the database */
  async load() {
    const S = BQ.Store; if (!S || !S.ok) { this.state = 'off'; this.note = 'No database: only the app’s own notes are searchable.'; return; }
    try {
      const doc = await S.get('kb/vault');
      const ok = n => n && typeof n.p === 'string' && typeof n.text === 'string' && /^(wiki|raw|output)\//.test(n.p);
      this.ext = doc && Array.isArray(doc.notes) ? doc.notes.filter(ok).slice(0, 400).map(n => Object.assign(parse(n.p, n.text, n.p.split('/')[0]), { title: String(n.title || n.p).slice(0, 200), status: String(n.status || 'reference').slice(0, 20), updated: n.updated || null })) : [];
      this.extAt = doc && doc.at || 0; this.state = 'ok';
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
  start() { this.load(); setInterval(() => this.load(), 30 * 60000); },
};
KB._t = { parse, words, plain };
})();
