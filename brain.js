/* Bitcoin Quantum — "What Obsidian is learning".
   1. summary(period): what the bot learned in the last hour, 24 hours or 7 days, from resolved forecasts in the ledger, agent
      scores, findings changes (BQ.Mem.kbLog), retrievals (kb.retrieve events) and notes in the brain (BQ.KB). Nothing is
      invented: every line is a count or a rate from those sources, with small samples called what they are.
   2. A live 3D graph of the brain drawn as an orbital battle station: each note is a light on the hull, each [[link]] a beam
      over the surface, the hub note is the glowing core. Drag to turn it, tap a light to open the note.
   Note text is data: it is only shown escaped (by the page) and never run or followed. */
(() => {
'use strict';
const root = typeof window !== 'undefined' ? window : globalThis;
const BQ = root.BQ, U = BQ.U;
const ENVS = ['5m', '15m', 'day'];
const ENVN = { '5m': '5-Minute Market', '15m': '15-Minute Market', day: 'Day-Trading Terminal' };
const SPAN = { hour: 3600e3, day: 86400e3, week: 7 * 86400e3 };
const LBL = { hour: 'the last hour', day: 'the last 24 hours', week: 'the last 7 days' };
const NMIN = 30, ZSIG = 2.5;   // these verdicts judge an agent's overall record, as memory.js does at ZALL
const fin = x => typeof x === 'number' && isFinite(x);
const zOf = (hit, n) => (n ? (hit / n - 0.5) / Math.sqrt(0.25 / n) : 0);
const verdictOf = (hit, n) => { const z = zOf(hit, n); return n < NMIN ? `too few calls to tell (${n} of ${NMIN})` : z >= ZSIG ? 'clearly better than a coin flip' : z <= -ZSIG ? 'clearly worse than a coin flip' : 'not clearly different from a coin flip'; };

/* ---------- what it learned in a period ---------- */
let cache = {};
function summary(per = 'day', now = Date.now()) {
  const M = BQ.Mem || {}, ver = (M.at || 0) + ':' + ((M.kbLog || []).length) + ':' + (BQ.KB ? BQ.KB.extAt : 0), c = cache[per];
  if (c && c.ver === ver && now - c.at < 10000) return c.s;
  const s = compute(per, now); cache[per] = { at: now, ver, s }; return s;
}
function compute(per, now) {
  const t0 = now - (SPAN[per] || SPAN.day), L = BQ.Ledger, M = BQ.Mem, T = M && M._t, AG = (BQ.E && BQ.E.AG) || {}, KB = BQ.KB;
  const out = { per, t0, t1: now, label: LBL[per] || LBL.day, n: 0, envs: [], agents: [], conds: [], changes: [], formed: [], retrievals: [], notes: [], lines: [] };
  if (L && T) {
    const ag = {}, cond = {};
    for (const env of ENVS) {
      const rows = L.done(env).filter(f => { const t = f.t1 || f.t0; return t >= t0 && t <= now; });
      let br = 0, br0 = 0, nb = 0, dirN = 0, dirHit = 0;
      for (const f of rows) {
        if (!f.late && fin(f.br) && fin(f.br0)) { br += f.br; br0 += f.br0; nb++; }
        if (Array.isArray(f.p) && (f.o === 0 || f.o === 2)) { dirN++; if ((f.p[0] > f.p[2]) === (f.o === 0)) dirHit++; }
        const ss = 'ss:' + T.session(f.t0); cond[ss] = (cond[ss] || 0) + 1;
        if (f.rg && M.dimName('rg:' + f.rg)) cond['rg:' + f.rg] = (cond['rg:' + f.rg] || 0) + 1;
        for (const [k, h] of T.score(f)) { const [e, id, dim] = k.split('|'); if (dim !== 'all') continue; const g = ag[e + '|' + id] || (ag[e + '|' + id] = { env: e, id, name: AG[id] ? AG[id].name : id, n: 0, hit: 0 }); g.n++; g.hit += h; }
      }
      out.envs.push({ env, name: ENVN[env], n: rows.length, nb, skill: nb && br0 ? 1 - br / br0 : NaN, dirN, dirAcc: dirN ? dirHit / dirN : NaN });
      out.n += rows.length;
    }
    out.agents = Object.values(ag).map(g => Object.assign(g, { rate: g.hit / g.n, z: zOf(g.hit, g.n), verdict: verdictOf(g.hit, g.n) })).sort((a, b) => b.n - a.n || b.rate - a.rate);
    out.conds = Object.keys(cond).map(d => ({ dim: d, name: M.dimName(d), n: cond[d] })).sort((a, b) => b.n - a.n);
  }
  if (M) {
    const fs = M.findings || [], byKey = k => fs.find(f => f.key === k);
    out.changes = (M.kbLog || []).filter(c => c.t >= t0 && c.t <= now).map(c => { const f = byKey(c.key); return f ? { t: c.t, f, from: c.from, to: c.to } : null; }).filter(Boolean).reverse();
    if (per !== 'hour') { const dk = U.dayKey(t0); out.formed = fs.filter(f => f.day >= dk && !out.changes.some(c => c.f.key === f.key)); }
  }
  if (BQ.Bus && BQ.Bus.log) out.retrievals = BQ.Bus.log.filter(e => e.type === 'kb.retrieve' && e.t >= t0 && e.t <= now);
  if (KB) { const iso = new Date(t0).toISOString(); out.notes = KB.all().filter(n => n.updated && String(n.updated) >= iso && n.kind !== 'app' || (n.kind === 'app' && /^Days\//.test(n.p) && n.p.slice(5).replace(/-/g, '') >= U.dayKey(t0))).slice(0, 40); }
  out.lines = sentences(out);
  return out;
}
function sentences(s) {
  const pc = x => Math.round(100 * x) + '%', L = [];
  if (!s.n) L.push(`No forecasts resolved in ${s.label}. The bot only learns while the app is open: forecasts are scored after their window closes.`);
  else L.push(`In ${s.label} the bot scored ${s.n} resolved forecast${s.n === 1 ? '' : 's'}: ${s.envs.filter(e => e.n).map(e => `${e.n} in the ${e.name}`).join(', ')}.`);
  for (const e of s.envs) if (e.nb) L.push(`${e.name}: probabilities ${e.skill >= 0 ? 'beat' : 'did worse than'} the no-edge baseline by ${Math.abs(100 * e.skill).toFixed(1)}% (Brier skill, ${e.nb} forecasts)${fin(e.dirAcc) ? `; the direction was right ${pc(e.dirAcc)} of ${e.dirN} times` : ''}.`);
  const ok = s.agents.filter(a => a.n >= 5);
  if (ok.length) {
    const best = ok.slice().sort((a, b) => b.rate - a.rate)[0], worst = ok.slice().sort((a, b) => a.rate - b.rate)[0];
    L.push(`Best agent: ${best.name} was right ${pc(best.rate)} of ${best.n} calls (${best.verdict}).`);
    if (worst !== best) L.push(`Weakest agent: ${worst.name} was right ${pc(worst.rate)} of ${worst.n} calls (${worst.verdict}).`);
  }
  if (s.conds.length) L.push(`Market conditions it learned in: ${s.conds.slice(0, 4).map(c => `${c.name} (${c.n})`).join(', ')}.`);
  if (s.changes.length || s.formed.length) {
    for (const c of s.changes.slice(0, 6)) L.push(c.from ? `Finding judged: ${c.f.name} in ${c.f.cond} went from ${c.from} to ${c.to}.` : `New finding (${c.to}): ${c.f.name} ${c.f.strong ? 'does better' : 'does worse'} in ${c.f.cond}.`);
    for (const f of s.formed.slice(0, 6)) L.push(`Finding formed: ${f.name} ${f.strong ? 'does better' : 'does worse'} in ${f.cond} (${f.status}).`);
  } else L.push(`No findings formed or changed in ${s.label}. A finding needs ${NMIN} calls in one condition, then ${NMIN} more on later days to be judged.`);
  if (s.retrievals.length) { const by = {}; for (const r of s.retrievals) by[r.id] = (by[r.id] || 0) + 1; const top = Object.keys(by).sort((a, b) => by[b] - by[a])[0], AG = (BQ.E && BQ.E.AG) || {};
    L.push(`Agents looked up their own findings ${s.retrievals.length} time${s.retrievals.length === 1 ? '' : 's'} this session (most: ${AG[top] ? AG[top].name : top}).`); }
  if (s.notes.length) L.push(`${s.notes.length} note${s.notes.length === 1 ? '' : 's'} in the brain changed: ${s.notes.slice(0, 5).map(n => n.title).join(', ')}${s.notes.length > 5 ? '…' : ''}.`);
  return L;
}

/* ---------- the brain as an orbital station ---------- */
const GROUPS = ['Environments', 'Agents', 'Findings', 'Regimes', 'Sessions', 'Performance', 'Reviews', 'Days', 'wiki', 'raw', 'output'];
const COL = { hub: '#ff5a4e', Environments: '#3ee0c8', Agents: '#27d3f5', Findings: '#f5c542', Regimes: '#a78bfa', Sessions: '#ff9f43', Performance: '#20d49a', Reviews: '#f0abfc', Days: '#b6c2d1', wiki: '#ffffff', raw: '#ff4d6a', output: '#60a5fa' };
const NAME = { hub: 'Hub (core)', Environments: 'Environments', Agents: 'Agents', Findings: 'Findings', Regimes: 'Regimes', Sessions: 'Sessions', Performance: 'Performance', Reviews: 'Reviews', Days: 'Days', wiki: 'Wiki (your notes)', raw: 'Raw inbox', output: 'Output' };
const groupOf = n => n.p === 'Bitcoin Quantum' ? 'hub' : COL[n.p.split('/')[0]] ? n.p.split('/')[0] : 'wiki';

function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
function sph(i, n) { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963229728653; return { x: r * Math.cos(a), y, z: r * Math.sin(a) }; }

const G = {
  nodes: [], edges: [], byP: {}, sel: null, hov: null, yaw: 0.6, pitch: -0.32, vy: 0, ty: null, tp: null, zoom: 1,
  el: null, cv: null, raf: 0, ro: null, W: 0, H: 0, dpr: 1, pulses: [], builtAt: 0, unsub: null, onSelect: null,

  build() {
    const KB = BQ.KB; if (!KB) return;
    const all = KB.all().slice(0, 600), nodes = all.map(n => ({ n, p: n.p, g: groupOf(n), deg: 0 }));
    const order = g => (g === 'hub' ? -1 : GROUPS.indexOf(g));
    nodes.sort((a, b) => order(a.g) - order(b.g) || a.p.localeCompare(b.p));
    const byP = {}; for (const x of nodes) { byP[x.p] = x; const b = x.p.split('/').pop(); if (!byP[b]) byP[b] = x; }
    const surf = nodes.filter(x => x.g !== 'hub');
    surf.forEach((x, i) => Object.assign(x, sph(i, surf.length)));
    for (const x of nodes) if (x.g === 'hub') Object.assign(x, { x: 0, y: 0, z: 0 });
    const edges = [], seen = new Set();
    for (const a of nodes) for (const l of a.n.links) { const b = byP[l]; if (!b || b === a) continue; const k = a.p < b.p ? a.p + '\n' + b.p : b.p + '\n' + a.p; if (seen.has(k)) continue; seen.add(k); edges.push([a, b]); a.deg++; b.deg++; }
    // suggested connections: notes close in content (or Smart Connections neighbours) that are not linked; drawn dashed, never written as links
    let sim = 0; for (const a of nodes) { if (a.g === 'hub' || a.g === 'Days') continue; for (const r of KB.similar(a.p, 2, 0.35)) { const b = byP[r.n.p]; if (!b || b === a || b.g === 'Days') continue; const k = a.p < b.p ? a.p + '\n' + b.p : b.p + '\n' + a.p; if (seen.has(k)) continue; seen.add(k); edges.push([a, b, r.via]); sim++; } }
    this.nSim = sim;
    const keep = this.sel && byP[this.sel.p];
    Object.assign(this, { nodes, edges, byP, builtAt: Date.now(), sel: keep || null });
  },
  stats() { const by = {}; for (const x of this.nodes) by[x.g] = (by[x.g] || 0) + 1; return { notes: this.nodes.length, links: this.edges.length - (this.nSim || 0), similar: this.nSim || 0, by }; },
  neighbors(x) { return x ? this.edges.filter(e => e[0] === x || e[1] === x).map(e => (e[0] === x ? e[1] : e[0])) : []; },
  select(p) {
    const x = p ? this.byP[p] : null; this.sel = x || null;
    if (x && x.g !== 'hub') { const r = Math.hypot(x.x, x.z) || 1e-6; this.ty = Math.atan2(-x.x, x.z); this.tp = Math.atan2(x.y, r); }
    if (this.onSelect) this.onSelect(this.sel);
  },
  pulse(from, n = 6) { const x = typeof from === 'string' ? this.byP[from] : from; if (!x) return; for (const b of this.neighbors(x).slice(0, n)) this.pulses.push({ a: x, b, t: performance.now() }); if (this.pulses.length > 80) this.pulses.splice(0, this.pulses.length - 80); },

  mount(el) {
    if (!el) return; this.unmount(); this.el = el; this.build();
    const cv = this.cv = document.createElement('canvas'); cv.setAttribute('aria-label', 'The Obsidian brain as a 3D station: each light is a note, each beam a link. Drag to turn, tap a light to open it.'); cv.setAttribute('role', 'img'); el.appendChild(cv);
    const R = rng(11); this.stars = Array.from({ length: 220 }, () => ({ x: R(), y: R(), r: R() < 0.1 ? 1.4 : 0.7, a: 0.25 + 0.6 * R(), f: R() * 6 }));
    this.hull = Array.from({ length: 420 }, (_, i) => { const p = sph(i, 420); const j = R(); return { x: p.x + (j - 0.5) * 0.04, y: p.y, z: p.z + (R() - 0.5) * 0.04, a: 0.15 + 0.5 * R() }; });
    const size = () => { const r = el.getBoundingClientRect(); this.dpr = Math.min(2, window.devicePixelRatio || 1); this.W = r.width; this.H = r.height; cv.width = Math.round(r.width * this.dpr); cv.height = Math.round(r.height * this.dpr); cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px'; };
    size(); this.ro = new ResizeObserver(size); this.ro.observe(el);
    this.still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let drag = null;
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId }; cv.setPointerCapture(e.pointerId); this.ty = this.tp = null; });
    cv.addEventListener('pointermove', e => {
      const b = cv.getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top;
      if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; this.yaw += dx * 0.008; this.vy = dx * 0.008; this.pitch = Math.max(-1.3, Math.min(1.3, this.pitch + dy * 0.008)); }
      else { const h = this.hit(mx, my); if (h !== this.hov) { this.hov = h; cv.style.cursor = h ? 'pointer' : 'grab'; } }
    });
    const up = e => { if (!drag) return; const b = cv.getBoundingClientRect(); if (drag.moved < 6) { const h = this.hit(e.clientX - b.left, e.clientY - b.top); this.select(h ? h.p : null); } drag = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { drag = null; });
    cv.addEventListener('pointerleave', () => { this.hov = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); this.zoom = Math.max(0.6, Math.min(1.8, this.zoom * (e.deltaY > 0 ? 0.92 : 1.08))); }, { passive: false });
    const AG = () => (BQ.E && BQ.E.AG) || {}, agentNode = id => { const a = AG()[id]; return a ? this.byP['Agents/' + a.name.replace(/[\\/:*?"<>|#^[\]]/g, '-')] : null; };
    if (BQ.Bus) this.unsub = BQ.Bus.on(e => {
      if (e.type === 'kb.retrieve' || e.type === 'kb.finding' || e.type === 'kb.validate') this.pulse(agentNode(e.id), 8);
      else if (e.type === 'resolved') { const d = this.byP['Days/' + new Date().toISOString().slice(0, 10)]; this.pulse(d || this.byP['Bitcoin Quantum'], 4); }
      else if (e.type === 'kb.index' || e.type === 'memory') this.builtAt = 0;
    });
    let last = performance.now();
    const loop = t => { this.raf = requestAnimationFrame(loop); if (document.hidden) return; const dt = Math.min(64, t - last); last = t; this.frame(t, dt); };
    this.raf = requestAnimationFrame(loop);
  },
  unmount() { cancelAnimationFrame(this.raf); this.raf = 0; if (this.ro) this.ro.disconnect(); this.ro = null; if (this.unsub) this.unsub(); this.unsub = null; if (this.cv) this.cv.remove(); this.cv = null; this.el = null; },

  /* rotate (yaw about the vertical axis, then pitch) and project with a little perspective */
  proj(x, y, z) {
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
    const R = this.R, k = 3.2 / (3.2 - z2);
    return { x: this.cx + x1 * R * k, y: this.cy - y2 * R * k, z: z2, k };
  },
  hit(mx, my) {
    let best = null, bd = 18 * 18;
    for (const x of this.nodes) { const q = x.q; if (!q || (q.z < -0.05 && x.g !== 'hub')) continue; const d = (q.x - mx) ** 2 + (q.y - my) ** 2; if (d < bd) { bd = d; best = x; } }
    return best;
  },
  frame(t, dt) {
    if (!this.cv) return;
    if (Date.now() - this.builtAt > 30000) this.build();
    const g = this.cv.getContext('2d'), W = this.W, H = this.H; if (!W || !H) return;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    // motion: ease toward a selected note, else drift (and keep a little spin after a drag)
    if (this.ty != null) { let d = this.ty - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * 0.08; this.pitch += (this.tp - this.pitch) * 0.08; if (Math.abs(d) < 0.002 && Math.abs(this.tp - this.pitch) < 0.002) this.ty = this.tp = null; }
    else if (!this.still) { this.vy *= 0.95; this.yaw += this.vy * 0.2 + (this.sel ? 0 : 0.00012 * dt); }
    this.cx = W / 2; this.cy = H / 2; this.R = Math.min(W, H) * 0.36 * this.zoom;
    const R = this.R, cx = this.cx, cy = this.cy;
    // space
    g.fillStyle = '#020306'; g.fillRect(0, 0, W, H);
    const neb = g.createRadialGradient(W * 0.8, H * 0.15, 0, W * 0.8, H * 0.15, W * 0.7); neb.addColorStop(0, 'rgba(70,40,120,0.22)'); neb.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = neb; g.fillRect(0, 0, W, H);
    for (const s of this.stars) { g.globalAlpha = s.a * (this.still ? 1 : 0.75 + 0.25 * Math.sin(t / 900 + s.f)); g.fillStyle = '#dfe8ff'; g.fillRect(s.x * W, s.y * H, s.r, s.r); }
    g.globalAlpha = 1;
    for (const x of this.nodes) x.q = this.proj(x.x, x.y, x.z);
    const sel = this.sel, hov = this.hov, near = new Set(this.neighbors(sel || hov)); if (sel) near.add(sel); if (hov) near.add(hov);
    const focus = near.size > 0;
    // far side of the brain, seen through the hull
    this.drawEdges(g, e => e[0].q.z < 0 && e[1].q.z < 0, 0.06, near, focus);
    for (const x of this.nodes) if (x.g !== 'hub' && x.q.z < 0) this.dot(g, x, 0.28, near, focus);
    // the core: the hub note
    const hub = this.byP['Bitcoin Quantum'], pul = this.still ? 1 : 0.85 + 0.15 * Math.sin(t / 420);
    const core = g.createRadialGradient(cx, cy, 0, cx, cy, R * 0.55 * pul); core.addColorStop(0, 'rgba(255,120,90,0.95)'); core.addColorStop(0.18, 'rgba(255,70,60,0.55)'); core.addColorStop(1, 'rgba(255,40,40,0)');
    g.fillStyle = core; g.beginPath(); g.arc(cx, cy, R * 0.55 * pul, 0, 7); g.fill();
    // hull: a translucent steel sphere, lit from the upper left
    const hull = g.createRadialGradient(cx - R * 0.45, cy - R * 0.5, R * 0.1, cx, cy, R * 1.05);
    hull.addColorStop(0, 'rgba(176,186,198,0.62)'); hull.addColorStop(0.45, 'rgba(96,104,116,0.55)'); hull.addColorStop(0.85, 'rgba(32,36,44,0.62)'); hull.addColorStop(1, 'rgba(10,12,16,0.75)');
    g.fillStyle = hull; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    // panel lines: latitudes are fixed, longitudes turn with the hull
    g.lineWidth = 0.7;
    for (let la = -75; la <= 75; la += 15) if (la) this.ring(g, la, 'rgba(10,12,16,0.45)', 0.8);
    for (let lo = 0; lo < 360; lo += 20) this.meridian(g, lo, 'rgba(10,12,16,0.32)');
    // the equatorial trench, with a lit upper edge
    this.ring(g, -2.2, 'rgba(4,5,8,0.85)', 5); this.ring(g, 2.4, 'rgba(210,220,235,0.28)', 1);
    // hull lights (windows), front side only
    for (const h of this.hull) { const q = this.proj(h.x, h.y, h.z); if (q.z < 0.08) continue; g.globalAlpha = h.a * q.z; g.fillStyle = '#ffe7b8'; g.fillRect(q.x, q.y, 1.1, 1.1); }
    g.globalAlpha = 1;
    // rim light and shadow side
    const rim = g.createRadialGradient(cx + R * 0.35, cy + R * 0.4, R * 0.2, cx, cy, R * 1.02); rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(0.75, 'rgba(0,0,0,0.25)'); rim.addColorStop(1, 'rgba(120,170,255,0.22)');
    g.fillStyle = rim; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    // beams to the core from notes linked with the hub (faint unless in focus)
    if (hub) for (const x of this.neighbors(hub)) { const on = near.has(x) && near.has(hub); if (!on && x.q.z < 0) continue; g.strokeStyle = on ? 'rgba(255,110,90,0.85)' : 'rgba(255,90,70,0.12)'; g.lineWidth = on ? 1.6 : 0.8; g.beginPath(); g.moveTo(cx, cy); g.lineTo(x.q.x, x.q.y); g.stroke(); }
    // near side: arcs over the surface and the note lights
    this.drawEdges(g, e => e[0].q.z >= 0 || e[1].q.z >= 0, 0.2, near, focus);
    for (const x of this.nodes) if (x.g !== 'hub' && x.q.z >= 0) this.dot(g, x, 1, near, focus);
    // learning pulses travelling along links
    const now = performance.now(); this.pulses = this.pulses.filter(p => now - p.t < 1400);
    for (const p of this.pulses) { const u = (now - p.t) / 1400, a = this.arc(p.a, p.b, u); g.fillStyle = '#fff'; g.shadowColor = COL[p.a.g]; g.shadowBlur = 12; g.beginPath(); g.arc(a.x, a.y, 2.6, 0, 7); g.fill(); g.shadowBlur = 0; }
    // labels: the selected or hovered note and its links, else the best-connected notes in front
    const lab = focus ? [...near] : this.nodes.filter(x => x.g !== 'hub' && x.q.z > 0.35).sort((a, b) => b.deg - a.deg).slice(0, 7);
    g.font = '600 11px Inter, system-ui, sans-serif'; g.textBaseline = 'middle';
    for (const x of lab) { const q = x.g === 'hub' ? { x: cx, y: cy } : x.q, txt = x.n.title.length > 34 ? x.n.title.slice(0, 33) + '…' : x.n.title, w = g.measureText(txt).width;
      const lx = Math.min(W - w - 8, Math.max(4, q.x + 9)), ly = Math.max(10, Math.min(H - 10, q.y - 10));
      g.fillStyle = 'rgba(2,3,6,0.72)'; g.fillRect(lx - 4, ly - 8, w + 8, 16); g.fillStyle = x === sel ? '#fff' : COL[x.g]; g.fillText(txt, lx, ly); }
    // read-out
    g.font = '500 10px "IBM Plex Mono", ui-monospace, monospace'; g.fillStyle = 'rgba(160,255,200,0.75)'; g.textBaseline = 'top';
    const fs = (BQ.Mem && BQ.Mem.findings) || [];
    g.fillText(`NOTES ${this.nodes.length}  ·  LINKS ${this.edges.length - (this.nSim || 0)}  ·  SIMILAR ${this.nSim || 0}  ·  FINDINGS ${fs.length} (${fs.filter(f => f.status === 'confirmed').length} CONFIRMED)`, 10, 10);
    g.fillText(`SCORED ${(BQ.Mem && BQ.Mem.nScored) || 0}  ·  ${this.still ? 'MOTION REDUCED' : 'DRAG TO TURN · SCROLL TO ZOOM'}`, 10, 24);
  },
  /* an arc from a to b that rises above the hull */
  arc(a, b, u) {
    if (a.g === 'hub' || b.g === 'hub') { const o = a.g === 'hub' ? b : a, q = o.q; return { x: this.cx + (q.x - this.cx) * u, y: this.cy + (q.y - this.cy) * u }; }
    let mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, mz = (a.z + b.z) / 2; const l = Math.hypot(mx, my, mz) || 1, lift = 1.12 + 0.18 * Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) / 2;
    const c = this.proj(mx / l * lift, my / l * lift, mz / l * lift), v = 1 - u;
    return { x: v * v * a.q.x + 2 * v * u * c.x + u * u * b.q.x, y: v * v * a.q.y + 2 * v * u * c.y + u * u * b.q.y, c };
  },
  drawEdges(g, pick, alpha, near, focus) {
    for (const e of this.edges) {
      const [a, b] = e; if (a.g === 'hub' || b.g === 'hub' || !pick(e)) continue;
      const on = near.has(a) && near.has(b) && (near.has(this.sel) ? (a === this.sel || b === this.sel) : (a === this.hov || b === this.hov));
      g.globalAlpha = (on ? 0.95 : focus ? alpha * 0.35 : alpha) * (e[2] ? 0.8 : 1); g.strokeStyle = e[2] ? (e[2] === 'semantic' ? '#e9d5ff' : '#9fb3c8') : COL[a.g]; g.lineWidth = on ? 1.8 : 0.8; g.setLineDash(e[2] ? [3, 4] : []);
      const m = this.arc(a, b, 0.5).c; g.beginPath(); g.moveTo(a.q.x, a.q.y); g.quadraticCurveTo(m.x, m.y, b.q.x, b.q.y); g.stroke();
    }
    g.globalAlpha = 1; g.setLineDash([]);
  },
  dot(g, x, alpha, near, focus) {
    const q = x.q, r = (2 + Math.min(5, Math.sqrt(x.deg))) * q.k, c = COL[x.g], a = alpha * (focus && !near.has(x) ? 0.35 : 1);
    const gl = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 3.2); gl.addColorStop(0, c); gl.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = a * 0.55; g.fillStyle = gl; g.beginPath(); g.arc(q.x, q.y, r * 3.2, 0, 7); g.fill();
    g.globalAlpha = a; g.fillStyle = x === this.sel ? '#fff' : c; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill();
    if (x === this.sel) { g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); g.arc(q.x, q.y, r + 4, 0, 7); g.stroke(); }
    g.globalAlpha = 1;
  },
  ring(g, lat, col, w) { // a latitude line, near side only
    const ph = lat * Math.PI / 180, y = Math.sin(ph), r = Math.cos(ph); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); let pen = false;
    for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2, q = this.proj(r * Math.cos(a), y, r * Math.sin(a)); if (q.z < 0) { pen = false; continue; } if (pen) g.lineTo(q.x, q.y); else { g.moveTo(q.x, q.y); pen = true; } }
    g.stroke();
  },
  meridian(g, lon, col) {
    const a = lon * Math.PI / 180; g.strokeStyle = col; g.lineWidth = 0.7; g.beginPath(); let pen = false;
    for (let i = 0; i <= 48; i++) { const ph = -Math.PI / 2 + i / 48 * Math.PI, q = this.proj(Math.cos(ph) * Math.cos(a), Math.sin(ph), Math.cos(ph) * Math.sin(a)); if (q.z < 0) { pen = false; continue; } if (pen) g.lineTo(q.x, q.y); else { g.moveTo(q.x, q.y); pen = true; } }
    g.stroke();
  },
};

BQ.Brain = { summary, graph: G, COL, NAME, groupOf, _t: { compute, sentences, verdictOf } };
})();
