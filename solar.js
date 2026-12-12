/* Bitcoin Quantum — the Obsidian brain as a solar system (owner request, Dec 8).
   The glowing centre is the hub note (Bitcoin Quantum.md). Each planet is a folder of the brain: Agents, Findings, Regimes,
   Sessions, Days, Environments (markets), Performance (scoreboards), Reviews and the market journal. The agents that made
   calls in the chosen period orbit the Agents planet as moons. Tap a planet to fly in; + / − or pinch to zoom; drag to pan.
   What moves means something: sparks around Findings are findings formed or judged in the period, pulses from the centre
   run to folders whose notes changed in the last hour, a moon's ring is teal or coral once its agent is clearly better or
   worse than a coin flip. Every number in the panel is counted from BQ.Mem, BQ.Brain.summary, BQ.KB and the market journal;
   nothing is invented. Planet pictures are pre-rendered (tools/render_planets.py) and lit from the centre. Each planet has a crew of
   little astronauts doing that folder's job (crew.js); what they show is drawn from the same data. */
(() => {
'use strict';
const BQ = window.BQ, U = BQ.U;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fin = x => typeof x === 'number' && isFinite(x);
const pct = (a, b) => (b ? Math.round(100 * a / b) + '%' : '—');

/* world layout: the centre is (0, 0); positions match the rendered lighting, so planets keep their lit side to the centre */
const P = [
  { id: 'days', name: 'Days', folder: 'Days', x: -131.6, y: -29.8, d: 30, what: 'One note per trading day: how many forecasts were scored and how often the agents were right.' },
  { id: 'sessions', name: 'Sessions', folder: 'Sessions', x: 131.6, y: 29.8, d: 38, what: 'Asia, Europe, US and late US trading hours, and how each agent does in each.' },
  { id: 'agents', name: 'Agents', folder: 'Agents', x: -162.6, y: 101.1, d: 50, what: 'One note per forecasting agent: its record, how much the bot trusts it and what it has learned. Its moons are the agents that made calls in this period.' },
  { id: 'regimes', name: 'Regimes', folder: 'Regimes', x: 176.2, y: -91.9, d: 42, what: 'The market’s mood (trending, ranging, volatile). How each agent does in each mood.' },
  { id: 'findings', name: 'Findings', folder: 'Findings', x: 268.5, y: 96.5, d: 64, ring: 2.19, what: 'Patterns the bot noticed. Each starts as a hypothesis and is confirmed or failed only by forecasts made after it formed. The sparks in its rings are findings formed or judged in this period.' },
  { id: 'envs', name: 'Markets', folder: 'Environments', x: -268.5, y: -96.5, d: 46, what: 'The markets the bot forecasts: the 5-minute, 15-minute and day calls, and how much better than a baseline each one is.' },
  { id: 'perf', name: 'Scoreboards', folder: 'Performance', x: 0, y: -193, d: 48, what: 'Running scoreboards: the learning pipeline, the early-learning shadow test, Order Flow and Spike Guard.' },
  { id: 'reviews', name: 'Reviews', folder: 'Reviews', x: -66, y: 232.4, d: 34, what: 'Write-ups of what went right and wrong, built from the scored forecasts. Failed findings are kept as mistakes to learn from.' },
  { id: 'journal', name: 'Market journal', folder: 'Performance', x: -357.1, y: 80.7, d: 40, what: 'The bot’s reads of ETH, SOL and stocks every 6 hours, each graded 24 hours later.' },
];
const BY = {}; for (const p of P) BY[p.id] = p;
const ORB = [[140, 87], [230, 143], [310, 193], [380, 236]];
const LINKS = [['agents', 'findings'], ['regimes', 'findings'], ['sessions', 'agents'], ['days', 'reviews'], ['journal', 'perf'], ['findings', 'reviews']];
const MOONIMG = [['H5', -0.236], ['U5', -0.669], ['FR5', -0.876], ['TP15', -0.65], ['MO15', -0.354]];
const COL = [[255, 64, 56], [255, 98, 54], [255, 150, 60], [255, 190, 90], [255, 214, 140], [255, 238, 214], [120, 210, 220]];
const ENVN = { '5m': '5-Minute', '15m': '15-Minute', day: 'Day' };

const IMG = {}, base = 'img/planets/';
function img(k) { if (!IMG[k]) { const im = new Image(); im.decoding = 'async'; im.src = base + k + '.webp'; IMG[k] = im; } return IMG[k]; }

function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

/* ---------- live data ---------- */
let MD = null;
function notesBy() {
  const KB = BQ.KB, by = {}, act = {}, iso = new Date(Date.now() - 3600e3).toISOString();
  if (!KB) return { by, act };
  for (const n of KB.all()) {
    const top = String(n.p || '').split('/')[0], g = n.p === 'Bitcoin Quantum' ? 'hub' : /^Performance\/Market/.test(n.p) ? 'journal' : top;
    (by[g] || (by[g] = [])).push(n);
    if (n.updated && String(n.updated) >= iso) act[g] = (act[g] || 0) + 1;
  }
  for (const g in by) by[g].sort((a, b) => String(b.updated || '').localeCompare(String(a.updated || '')));
  return { by, act };
}
function latestRegime() {
  const L = BQ.Ledger; if (!L) return null; let best = null;
  for (const e of ['5m', '15m', 'day']) { const rows = L.done(e); for (let i = rows.length - 1; i >= 0 && i >= rows.length - 30; i--) { const f = rows[i]; if (f.rg && (!best || (f.t0 || 0) > (best.t0 || 0))) best = f; } }
  return best ? best.rg : null;
}
function model(force) {
  const now = Date.now(); if (!force && MD && now - MD.at < 4000) return MD;
  const per = S.per ? S.per() : 'day', B = BQ.Brain, M = BQ.Mem || {};
  const s = B ? B.summary(per) : { agents: [], changes: [], formed: [], conds: [], envs: [], lines: [], label: 'this period' };
  const fs = M.findings || [], nb = notesBy();
  const folderOf = p => (p.id === 'journal' ? 'journal' : p.folder);
  const count = {}; for (const p of P) count[p.id] = (nb.by[folderOf(p)] || []).length;
  let moons = s.agents.slice().sort((a, b) => b.n - a.n).slice(0, 8), moonsAll = false;
  if (!moons.length && M.cells) {   // nothing scored in the period: show each agent's all-time record instead (labelled as such)
    const AG = (BQ.E && BQ.E.AG) || {}, vf = B && B._t && B._t.verdictOf;
    moons = Object.keys(M.cells).filter(k => k.endsWith('|all')).map(k => { const [env, id] = k.split('|'), v = M.cells[k], n = v[0], hit = v[1];
      return { env, id, name: AG[id] ? AG[id].name : id, n, hit, rate: n ? hit / n : 0, z: n ? (hit / n - 0.5) / Math.sqrt(0.25 / n) : 0, verdict: vf ? vf(hit, n) : '' }; })
      .filter(a => a.n > 0).sort((a, b) => b.n - a.n).slice(0, 8);
    moonsAll = moons.length > 0;
  }
  const sparks = s.changes.map(c => c.to).concat(s.formed.map(() => 'hypothesis')).slice(0, 36);
  const J = BQ.Asset && BQ.Asset.journal && BQ.Asset.journal.doc && BQ.Asset.journal.doc.m || {};
  MD = { at: now, per, s, M, fs, nb, count, moons, moonsAll, sparks, J, rg: latestRegime(), folderOf };
  return MD;
}
function labelNum(p, md) {
  if (p.id === 'findings') return md.fs.length;
  if (p.id === 'agents') return md.count.agents;
  if (p.id === 'journal') return Object.keys(md.J).length;
  return md.count[p.id];
}

/* ---------- panel ---------- */
const row = (k, v, c) => `<div class="solr"><span>${esc(k)}</span><b class="${c || ''}">${v}</b></div>`;
const noteList = (list, n = 5) => list && list.length ? `<h5>Latest notes</h5><div class="soln">${list.slice(0, n).map(x => `<button type="button" data-act="obSel" data-p="${esc(x.p)}">${esc(x.title || x.p)}</button>`).join('')}</div>` : '';
function panelHTML(id) {
  const md = model(), s = md.s, M = md.M, fs = md.fs, L = s.label;
  const head = (kind, title, what) => `<div class="solk">${esc(kind)}</div><div class="solt">${esc(title)}</div><p class="solw">${esc(what)}</p>`;
  if (id === 'hub') {
    const g = BQ.Brain && BQ.Brain.graph && BQ.Brain.graph.nodes.length ? BQ.Brain.graph.stats() : null;
    return head('Hub note', 'The brain', 'Bitcoin Quantum.md. Every note links back here, and the bot rewrites it from its own scored forecasts.')
      + row('Notes in the brain', String(g ? g.notes : Object.values(md.nb.by).reduce((a, x) => a + x.length, 0)))
      + (g ? row('Links', String(g.links)) : '')
      + row('Resolved forecasts scored', String(M.nScored || 0))
      + row('Findings', String(fs.length))
      + row('Last saved for Obsidian', M.vaultAt ? esc(U.dur(Date.now() - M.vaultAt)) + ' ago' : 'not yet this session')
      + (s.lines.length ? `<h5>What it learned in ${esc(L)}</h5><ul class="soll">${s.lines.slice(0, 4).map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : '');
  }
  if (BQ.Brain && BQ.Brain.graph && !BQ.Brain.graph.nodes.length) BQ.Brain.graph.build();
  if (id.startsWith('moon:')) {
    const a = md.moons.find(x => x.env + '|' + x.id === id.slice(5));
    if (!a) return head('Agent', 'Not in this view', 'This agent has no scored calls in the chosen period.');
    const mine = fs.filter(f => f.id === a.id && f.env === a.env);
    return head('Agent · ' + (ENVN[a.env] || a.env), a.name, 'A moon of the Agents planet. Its ring turns teal or coral once its record is clearly better or worse than a coin flip.')
      + row(md.moonsAll ? 'Calls, all time' : 'Calls in ' + L, String(a.n)) + row('Right', pct(a.hit, a.n), a.n >= 30 && a.z >= 2.5 ? 'u' : a.n >= 30 && a.z <= -2.5 ? 'd' : '')
      + row('Verdict', esc(a.verdict))
      + row('Findings about it', `${mine.length} (${mine.filter(f => f.status === 'confirmed').length} confirmed · ${mine.filter(f => f.status === 'failed').length} failed)`)
      + noteList((md.nb.by.Agents || []).filter(n => n.title === a.name || String(n.p).endsWith('/' + a.name)), 1);
  }
  const p = BY[id]; if (!p) return '';
  const notes = md.nb.by[md.folderOf(p)] || [];
  let body = '';
  if (id === 'agents') {
    body = row('Agents with calls in ' + L, String(s.agents.length)) + row('Agent notes', String(notes.length))
      + (md.moons.length ? `<h5>Most active ${md.moonsAll ? 'of all time (none scored in ' + esc(L) + ')' : 'in ' + esc(L)}</h5><table class="solx"><tr><th>Agent</th><th>Calls</th><th>Right</th></tr>${md.moons.map(a => `<tr><td>${esc(a.name)} <small>${esc(ENVN[a.env] || a.env)}</small></td><td>${a.n}</td><td class="${a.n >= 30 && a.z >= 2.5 ? 'u' : a.n >= 30 && a.z <= -2.5 ? 'd' : ''}">${pct(a.hit, a.n)}</td></tr>`).join('')}</table>` : `<p class="soln0">No agent calls scored in ${esc(L)}.</p>`);
  } else if (id === 'findings') {
    const st = k => fs.filter(f => f.status === k).length;
    body = row('Confirmed', String(st('confirmed')), 'u') + row('Hypotheses (unverified)', String(st('hypothesis'))) + row('Failed (kept as mistakes)', String(st('failed')), 'd')
      + row('Formed or judged in ' + L, String(s.changes.length + s.formed.length))
      + (s.changes.length ? `<h5>Judged in ${esc(L)}</h5><ul class="soll">${s.changes.slice(0, 5).map(c => `<li>${esc(c.f.name)} in ${esc(c.f.cond)}: ${c.from ? esc(c.from) + ' → ' : 'new, '}${esc(c.to)}</li>`).join('')}</ul>` : '');
  } else if (id === 'regimes') {
    const rc = s.conds.filter(c => c.dim.startsWith('rg:'));
    body = row('Latest forecast’s regime', md.rg && M.dimName ? esc(M.dimName('rg:' + md.rg)) : '—') + row('Regime notes', String(notes.length))
      + (rc.length ? `<h5>Forecasts by regime, ${esc(L)}</h5>${rc.map(c => row(c.name, String(c.n))).join('')}` : '');
  } else if (id === 'sessions') {
    const sc = s.conds.filter(c => c.dim.startsWith('ss:')), now = M._t && M.dimName ? M.dimName('ss:' + M._t.session(Date.now())) : '—';
    body = row('Session now', esc(now)) + (sc.length ? `<h5>Forecasts by session, ${esc(L)}</h5>${sc.map(c => row(c.name, String(c.n))).join('')}` : '');
  } else if (id === 'days') {
    const keys = Object.keys(M.days || {}).filter(k => M.days[k].n).sort().slice(-7).reverse();
    body = row('Days on record', String(Object.keys(M.days || {}).filter(k => M.days[k].n).length))
      + (keys.length ? `<h5>Last ${keys.length} days</h5><table class="solx"><tr><th>Day</th><th>Scored</th><th>Agent calls right</th></tr>${keys.map(k => { let n = 0, h = 0; const c = M.days[k].c || {}; for (const q in c) if (q.endsWith('|all')) { n += c[q][0]; h += c[q][1]; } return `<tr><td>${k.slice(4, 6)}/${k.slice(6)}</td><td>${M.days[k].n}</td><td>${n ? pct(h, n) + ' of ' + n : '—'}</td></tr>`; }).join('')}</table>` : '');
  } else if (id === 'envs') {
    body = s.envs.length ? `<table class="solx"><tr><th>Market</th><th>Resolved</th><th>vs baseline</th><th>Direction</th></tr>${s.envs.map(e => `<tr><td>${esc(e.name)}</td><td>${e.n}</td><td class="${fin(e.skill) ? (e.skill >= 0 ? 'u' : 'd') : ''}">${fin(e.skill) ? (e.skill >= 0 ? '+' : '') + (100 * e.skill).toFixed(1) + '%' : '—'}</td><td>${fin(e.dirAcc) ? Math.round(100 * e.dirAcc) + '%' : '—'}</td></tr>`).join('')}</table><p class="soln0">${esc(L)}.</p>` : '';
  } else if (id === 'perf') {
    const sh = M.shadow ? M.shadow() : {}, n = Object.values(sh).reduce((a, r) => a + (r.n || 0), 0);
    body = row('Scoreboard notes', String(notes.length)) + row('Early-learning test', `${n} of about 300 forecasts`);
  } else if (id === 'reviews') {
    body = row('Review notes', String(notes.length)) + row('Failed findings kept as mistakes', String(fs.filter(f => f.status === 'failed').length), 'd');
  } else if (id === 'journal') {
    const ms = Object.entries(md.J);
    body = row('Markets followed', String(ms.length))
      + (ms.length ? `<table class="solx"><tr><th>Market</th><th>Reads</th><th>Range held</th></tr>${ms.map(([k, x]) => { const e = x.e || [], g = e.filter(z => z.got != null && fin(z.lo)), ins = g.filter(z => z.got >= z.lo && z.got <= z.hi).length; return `<tr><td>${esc(x.name || k)}</td><td>${e.length}</td><td>${g.length ? ins + ' of ' + g.length : 'not graded yet'}</td></tr>`; }).join('')}</table>` : '<p class="soln0">No reads yet. ETH and SOL are read every 6 hours.</p>');
  }
  return head('Folder · ' + (id === 'journal' ? 'Performance/Market' : p.folder) + '/', p.name, p.what) + body + noteList(notes);
}

/* ---------- the stage ---------- */
const S = {
  el: null, cv: null, g: null, raf: 0, W: 0, H: 0, dpr: 1, cam: { x: 0, y: 0, z: 1 }, tgt: null, sel: null, per: null,
  ro: null, io: null, vis: true, still: false, last: 0, panelKey: '', rays: [], stars: [],

  mount(el, opts = {}) {
    if (!el) return; this.unmount(); this.el = el; this.per = opts.per || null;
    el.classList.add('sol');
    const cv = this.cv = document.createElement('canvas');
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'The Obsidian brain as a solar system. The centre is the hub note; each planet is a folder. Use the buttons or tap a planet to zoom in.');
    el.appendChild(cv); this.g = cv.getContext('2d');
    const ui = document.createElement('div'); ui.className = 'solui';
    ui.innerHTML = `<div class="solc"><button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="all">Whole system</button></div>
      <div class="solhint">Tap a planet to fly in</div><div class="solp" hidden><button type="button" class="solx0" aria-label="Close">×</button><div class="solb"></div></div>
      <div class="solsr" aria-live="polite"></div><div class="solnav">${P.map(p => `<button type="button" data-p="${p.id}">${esc(p.name)}</button>`).join('')}</div>`;
    el.appendChild(ui); this.ui = ui;
    ui.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.dataset.act) return;
      if (b.dataset.z === 'in') this.zoomBy(1.5); else if (b.dataset.z === 'out') this.zoomBy(1 / 1.5); else if (b.dataset.z === 'all') this.select(null);
      else if (b.classList.contains('solx0')) this.select(null); else if (b.dataset.p) this.select(b.dataset.p);
    });
    const R = rng(5); this.rays = Array.from({ length: 46 }, (_, i) => { const a = (i % 2 ? Math.PI : 0) + (R() - 0.5) * 1.9; return { x: Math.cos(a) * 1500, y: Math.sin(a) * 1100, c: COL[Math.floor(R() * COL.length)], a: 0.08 + 0.18 * R(), w: [0.6, 0.8, 1, 1.3][Math.floor(R() * 4)], f: R() * 6 }; });
    const R2 = rng(9); this.stars = Array.from({ length: 240 }, () => ({ u: R2(), v: R2(), r: R2() < 0.1 ? 1.3 : 0.7, a: 0.15 + 0.45 * R2(), f: R2() * 6 }));
    for (const p of P) img(p.id); for (const [k] of MOONIMG) img(k);
    this.still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const size = () => { const r = el.getBoundingClientRect(); this.dpr = Math.min(2, window.devicePixelRatio || 1); this.W = r.width; this.H = r.height; cv.width = Math.round(r.width * this.dpr); cv.height = Math.round(r.height * this.dpr); cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px'; if (!this.sel) { const h = this.home(); this.cam = performance.now() < this.flyTo ? Object.assign({}, h, { z: h.z * 0.45 }) : h; } this.tgt = this.sel ? this.focus(this.sel) : this.home(); el.classList.toggle('sol-phone', r.width < 720); };
    this.flyTo = this.still ? 0 : performance.now() + 500;   // fly in from further out when the page opens (the first sizing passes keep it)
    size(); this.ro = new ResizeObserver(size); this.ro.observe(el);
    if ('IntersectionObserver' in window) { this.io = new IntersectionObserver(es => { this.vis = es.some(x => x.isIntersecting); }); this.io.observe(el); }
    this.input(cv);
    const loop = t => { this.raf = requestAnimationFrame(loop); if (!this.vis || document.hidden || t - this.last < 30) return; const dt = Math.min(0.1, (t - (this.last || t)) / 1000); this.last = t; this.step(dt); this.draw(t); };
    this.raf = requestAnimationFrame(loop);
    this.timer = setInterval(() => { model(true); this.refreshPanel(); }, 5000);
  },
  unmount() {
    cancelAnimationFrame(this.raf); clearInterval(this.timer); if (this.ro) this.ro.disconnect(); if (this.io) this.io.disconnect();
    if (this.el) { this.el.classList.remove('sol', 'sol-phone'); if (this.cv) this.cv.remove(); if (this.ui) this.ui.remove(); }
    Object.assign(this, { el: null, cv: null, ui: null, g: null, raf: 0, ro: null, io: null, last: 0, panelKey: '' });
  },
  phone() { return this.W < 720; },
  home() { const z = Math.min(this.W / 860, this.H / 600) * (this.phone() ? 1.02 : 0.96); return { x: this.phone() ? -10 : 0, y: 0, z: Math.max(0.2, z) }; },
  focus(id) {
    const md = model(), m = id.startsWith('moon:') ? this.moonPos(md).find(o => o.key === id.slice(5)) : null, p = m || (id === 'hub' ? { x: 0, y: 0, d: 70 } : BY[id]);
    if (!p) return this.home();
    const ph = this.phone(), d = (p.ring ? p.d * 1.6 : p.d) || 30;
    const vw = ph ? this.W : this.W - 360, vh = ph ? this.H * 0.5 : this.H;
    const z = Math.min(vw, vh) * (m ? 0.3 : ph ? 0.42 : 0.5) / d, fx = ph ? this.W / 2 : vw / 2, fy = ph ? this.H * 0.31 : this.H / 2;
    return { x: p.x - (fx - this.W / 2) / z, y: p.y - (fy - this.H / 2) / z, z };
  },
  select(id) {
    this.sel = id || null; this.tgt = this.sel ? this.focus(this.sel) : this.home();
    if (this.still) this.cam = Object.assign({}, this.tgt);
    const pn = this.ui && this.ui.querySelector('.solp'); if (pn) pn.hidden = !this.sel;
    this.el && this.el.classList.toggle('sol-open', !!this.sel);
    this.panelKey = ''; this.refreshPanel();
    const sr = this.ui && this.ui.querySelector('.solsr'); if (sr) sr.textContent = this.sel ? 'Showing ' + (BY[this.sel] ? BY[this.sel].name : this.sel === 'hub' ? 'the brain' : 'an agent') : 'Showing the whole system';
  },
  refreshPanel() {
    if (!this.ui || !this.sel) return; const html = panelHTML(this.sel); if (html === this.panelKey) return;
    this.panelKey = html; const b = this.ui.querySelector('.solb'); if (b) b.innerHTML = html;
  },
  zoomBy(f, sx, sy) {
    const t = this.tgt || this.cam, z = Math.max(0.15, Math.min(12, t.z * f)), cx = sx == null ? this.W / 2 : sx, cy = sy == null ? this.H / 2 : sy;
    const wx = t.x + (cx - this.W / 2) / t.z, wy = t.y + (cy - this.H / 2) / t.z;
    this.tgt = { x: wx - (cx - this.W / 2) / z, y: wy - (cy - this.H / 2) / z, z };
    if (this.still) this.cam = Object.assign({}, this.tgt);
  },
  input(cv) {
    const pts = new Map(); let drag = null, pinch = null;
    cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); cv.setPointerCapture(e.pointerId);
      if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, cam: Object.assign({}, this.tgt || this.cam), moved: 0 };
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: (this.tgt || this.cam).z }; drag = null; } });
    cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) { this.hover(e); return; } pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size === 2) { const [a, b] = [...pts.values()], r = cv.getBoundingClientRect(), d = Math.hypot(a.x - b.x, a.y - b.y); const t = this.tgt || this.cam; this.zoomBy((pinch.z * d / pinch.d) / t.z, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); return; }
      if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.hypot(dx, dy)); if (drag.moved > 4) { this.tgt = { x: drag.cam.x - dx / drag.cam.z, y: drag.cam.y - dy / drag.cam.z, z: drag.cam.z }; this.cam.x = this.tgt.x; this.cam.y = this.tgt.y; } } });
    const up = e => { const was = drag; pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
      if (was && was.moved <= 4 && pts.size === 0) { const r = cv.getBoundingClientRect(), hit = this.hit(e.clientX - r.left, e.clientY - r.top); if (hit) this.select(hit); }
      if (pts.size === 0) drag = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    // trackpad pinch (ctrl + wheel) zooms; plain scrolling keeps scrolling the page
    cv.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const r = cv.getBoundingClientRect(); this.zoomBy(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  },
  toScr(x, y) { const c = this.cam; return [this.W / 2 + (x - c.x) * c.z, this.H / 2 + (y - c.y) * c.z]; },
  moonPos(md) {
    const a = BY.agents, n = md.moons.length; return md.moons.map((m, i) => { const t = -Math.PI / 2 + i * 2 * Math.PI / Math.max(n, 1), x = a.x + 62 * Math.cos(t), y = a.y + 62 * Math.sin(t);
      return { key: m.env + '|' + m.id, m, x, y, d: 15 + Math.min(9, Math.sqrt(m.n) * 0.7), im: MOONIMG[i % MOONIMG.length] }; });
  },
  hit(sx, sy) {
    const md = model(), z = this.cam.z;
    for (const o of this.moonPos(md)) { const [x, y] = this.toScr(o.x, o.y); if (Math.hypot(sx - x, sy - y) <= Math.max(o.d * z / 2, 14)) return 'moon:' + o.key; }
    for (const p of P) { const [x, y] = this.toScr(p.x, p.y); if (Math.hypot(sx - x, sy - y) <= Math.max(p.d * z / 2, 20)) return p.id; }
    const [hx, hy] = this.toScr(0, 0); if (Math.hypot(sx - hx, sy - hy) <= Math.max(30 * z, 22)) return 'hub';
    return null;
  },
  hover(e) { const r = this.cv.getBoundingClientRect(); this.cv.style.cursor = this.hit(e.clientX - r.left, e.clientY - r.top) ? 'pointer' : 'grab'; },
  step(dt) {
    const t = this.tgt; if (!t) return; const c = this.cam, k = 1 - Math.exp(-dt * 3.2);
    c.x += (t.x - c.x) * k; c.y += (t.y - c.y) * k; c.z = Math.exp(Math.log(c.z) + (Math.log(t.z) - Math.log(c.z)) * k);
  },
  draw(t) {
    const g = this.g, W = this.W, H = this.H, z = this.cam.z, md = model(), dpr = this.dpr, still = this.still;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const [sx0, sy0] = this.toScr(0, 0);
    let bg = g.createRadialGradient(sx0, sy0, 0, sx0, sy0, Math.max(W, H) * 0.9); bg.addColorStop(0, '#1c0907'); bg.addColorStop(0.35, '#0b0506'); bg.addColorStop(1, '#050507');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // stars, with a little parallax
    for (const s of this.stars) { const x = ((s.u * W - this.cam.x * z * 0.04) % W + W) % W, y = ((s.v * H - this.cam.y * z * 0.04) % H + H) % H; g.globalAlpha = s.a * (still ? 1 : 0.75 + 0.25 * Math.sin(t / 900 + s.f)); g.fillStyle = '#fff'; g.fillRect(x, y, s.r, s.r); }
    g.globalAlpha = 1;
    // light rays into the centre (the login screen's beams)
    for (const r of this.rays) { const [x, y] = this.toScr(r.x, r.y), gr = g.createLinearGradient(x, y, sx0, sy0), a = r.a * (still ? 1 : 0.8 + 0.2 * Math.sin(t / 1300 + r.f));
      gr.addColorStop(0, `rgba(${r.c},0)`); gr.addColorStop(0.8, `rgba(${r.c},${a})`); gr.addColorStop(1, `rgba(255,240,230,${Math.min(1, a * 2)})`);
      g.strokeStyle = gr; g.lineWidth = r.w; g.beginPath(); g.moveTo(x, y); g.lineTo(sx0, sy0); g.stroke(); }
    // orbits
    g.lineWidth = 0.8; for (const [rx, ry] of ORB) { g.strokeStyle = 'rgba(255,170,90,.22)'; g.beginPath(); g.ellipse(sx0, sy0, rx * z, ry * z, 0, 0, Math.PI * 2); g.stroke(); }
    const ag = BY.agents, [ax, ay] = this.toScr(ag.x, ag.y); g.setLineDash([1, 4]); g.strokeStyle = 'rgba(255,190,90,.2)'; g.beginPath(); g.arc(ax, ay, 62 * z, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    // links between folders, with travelling light
    LINKS.forEach(([a, b], i) => { const A = BY[a], B = BY[b], [x1, y1] = this.toScr(A.x, A.y), [x2, y2] = this.toScr(B.x, B.y), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, qx = mx - (y2 - y1) * 0.25, qy = my + (x2 - x1) * 0.25;
      const gr = g.createLinearGradient(x1, y1, x2, y2); gr.addColorStop(0, 'rgba(255,98,54,.5)'); gr.addColorStop(1, 'rgba(255,214,140,.5)');
      g.strokeStyle = gr; g.lineWidth = 1; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(qx, qy, x2, y2); g.stroke();
      if (!still) { const u = ((t / 4200 + i * 0.17) % 1), px = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * qx + u * u * x2, py = (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * qy + u * u * y2; dot(g, px, py, 1.8, '255,250,244', 0.95); } });
    // pulses from the centre to folders whose notes changed in the last hour
    if (!still) P.forEach((p, i) => { if (!md.nb.act[md.folderOf(p)]) return; const [x, y] = this.toScr(p.x, p.y), u = ((t / 3000 + i * 0.29) % 1); dot(g, sx0 + (x - sx0) * u, sy0 + (y - sy0) * u, 1.6, '255,214,140', 0.9); });
    // the centre: the login screen's breathing light
    const br = still ? 1 : 1 + 0.07 * Math.sin(t / 700), R1 = 120 * z * br, sg = g.createRadialGradient(sx0, sy0, 0, sx0, sy0, R1);
    sg.addColorStop(0, 'rgba(255,250,244,1)'); sg.addColorStop(0.04, 'rgba(255,220,190,.92)'); sg.addColorStop(0.1, 'rgba(255,150,100,.6)'); sg.addColorStop(0.24, 'rgba(255,70,50,.3)'); sg.addColorStop(0.5, 'rgba(160,20,30,.08)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sg; g.beginPath(); g.arc(sx0, sy0, R1, 0, Math.PI * 2); g.fill();
    // planets, each with its crew (crew.js): little astronauts doing what the folder is for
    const moonScr = this.moonPos(md).map(o => this.toScr(o.x, o.y));
    for (const p of P) {
      const [x, y] = this.toScr(p.x, p.y), d = p.d * z, im = IMG[p.id], pi = P.indexOf(p);
      if (md.nb.act[md.folderOf(p)] && !still) { const a = 0.18 + 0.12 * Math.sin(t / 600), hg = g.createRadialGradient(x, y, d * 0.5, x, y, d * 1.1); hg.addColorStop(0, `rgba(255,190,90,${a})`); hg.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = hg; g.beginPath(); g.arc(x, y, d * 1.1, 0, Math.PI * 2); g.fill(); }
      if (im && im.complete && im.naturalWidth) { const h = d / 0.86, w = h * (im.naturalWidth / im.naturalHeight); g.drawImage(im, x - w / 2, y - h / 2, w, h); }
      else { g.fillStyle = 'rgba(255,170,110,.5)'; g.beginPath(); g.arc(x, y, d / 2, 0, Math.PI * 2); g.fill(); }
      if (p.id === 'findings' && md.sparks.length) md.sparks.forEach((st, i) => { const a = (i / md.sparks.length) * Math.PI * 2 + (still ? 0 : t / 9000), rx = d * 0.95, ry = d * 0.27, rot = -0.3, ex = rx * Math.cos(a), ey = ry * Math.sin(a);
        const c = st === 'confirmed' ? '143,227,234' : st === 'failed' ? '255,138,122' : '255,214,140'; dot(g, x + ex * Math.cos(rot) - ey * Math.sin(rot), y + ex * Math.sin(rot) + ey * Math.cos(rot), Math.max(1.2, d * 0.025), c, 0.95); });
      if (BQ.Crew) { const u = ((t / 3000 + pi * 0.29) % 1), hop = !still && md.nb.act[md.folderOf(p)] && u > 0.88 ? (u - 0.88) / 0.12 : 0;   // hop as the centre's pulse arrives
        try { BQ.Crew.draw(g, p, x, y, d / 2, t, md, { still, sun: [sx0, sy0], W, H, hop, moons: p.id === 'agents' ? moonScr : null }); } catch (e) { /* a crew never breaks the map */ } }
      if (this.sel === p.id) ring(g, x, y, Math.max(p.ring ? d * 0.62 : d / 2, d / 2 + (BQ.Crew ? BQ.Crew.top(d / 2) : 0)) + 7);
    }
    // agent moons, turned so their lit side faces the centre
    for (const o of this.moonPos(md)) {
      const [x, y] = this.toScr(o.x, o.y), d = o.d * z, im = IMG[o.im[0]], rot = Math.atan2(-o.y, -o.x) - o.im[1];
      if (im && im.complete && im.naturalWidth) { const h = d / 0.86; g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(im, -h / 2, -h / 2, h, h); g.restore(); }
      const good = o.m.n >= 30 && o.m.z >= 2.5, bad = o.m.n >= 30 && o.m.z <= -2.5;
      if (good || bad) { g.strokeStyle = good ? 'rgba(143,227,234,.9)' : 'rgba(255,138,122,.9)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, d / 2 + 3, 0, Math.PI * 2); g.stroke(); }
      if (this.sel === 'moon:' + o.key) ring(g, x, y, d / 2 + 7);
      if (z > 1.6) label(g, x, y + d / 2 + 14, o.m.name, '', 10, true);
    }
    // labels stay the same size on screen
    const ph = this.phone();
    for (const p of P) { const [x, y] = this.toScr(p.x, p.y), d = p.d * z, n = labelNum(p, md), bl = BQ.Crew ? BQ.Crew.below(p.id, d / 2) : 0; label(g, x, y + d / 2 + bl + (ph ? 12 : 16), p.name.toUpperCase(), n != null ? String(n) : '', ph ? 9 : 11, false); }
    label(g, sx0, ph ? sy0 - Math.max(30, 30 * z) : sy0 + Math.max(34, 34 * z), 'THE BRAIN', '', ph ? 9 : 11, false);   // phone: above the sun, clear of the Sessions label
    if (this.sel === 'hub') ring(g, sx0, sy0, Math.max(26, 30 * z));
  },
};
function dot(g, x, y, r, c, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r * 4); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(0.3, `rgba(${c},${a * 0.5})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 4, 0, Math.PI * 2); g.fill(); }
function ring(g, x, y, r) { g.strokeStyle = 'rgba(255,214,140,.85)'; g.lineWidth = 1; g.shadowColor = 'rgba(255,190,90,.6)'; g.shadowBlur = 10; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); g.shadowBlur = 0; }
function label(g, x, y, txt, num, px, mono) {
  g.font = `${mono ? '400' : '300'} ${px}px ${mono ? '"IBM Plex Mono",monospace' : 'Inter,"IBM Plex Sans",sans-serif'}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if ('letterSpacing' in g) g.letterSpacing = mono ? '0.5px' : `${Math.round(px * 0.22)}px`;
  const s = num ? txt + '  ' + num : txt, cw = g.canvas.width / (g.getTransform().a || 1), hw = g.measureText(s).width / 2 + 4;
  if (cw > 2 * hw) x = Math.min(cw - hw, Math.max(hw, x));                     // keep the whole label on the canvas
  g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 6; g.fillStyle = '#fff4ec'; g.fillText(s, x, y); g.shadowBlur = 0;
  if ('letterSpacing' in g) g.letterSpacing = '0px';
}

BQ.Solar = Object.assign(S, { P, model, panelHTML, _t: { labelNum, notesBy } });
})();
