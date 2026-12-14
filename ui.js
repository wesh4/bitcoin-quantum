/* Bitcoin Quantum — views, routing and the master UI clock */
(() => {
'use strict';
const BQ = window.BQ, Q = BQ.Q, U = BQ.U, M = BQ.M, S = BQ.S, E = BQ.E, X = BQ.X, Ch = BQ.Ch, AG = E.AG, L = BQ.Ledger;
const { MIN, HOUR, DAY } = U;
const esc = U.esc, cl = Q.clamp, ab = Math.abs, ln = Math.log, fin = U.fin;
const $ = (s, r = document) => r.querySelector(s);
const st = env => E.cached('st-' + env, 3000, () => X.stats(env));
const ENVN = { '5m': '5-Minute Market', '15m': '15-Minute Market', day: 'Day-Trading Terminal' };
const pal = Ch.pal;

/* ---------- components ---------- */
const K = {
  tile: (lbl, val, sub, cls = '') => `<div class="tile ${cls}"><span>${esc(lbl)}</span><b>${esc(val)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`,
  tileH: (lbl, html, sub, cls = '') => `<div class="tile ${cls}"><span>${esc(lbl)}</span><b>${html}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`,
  kv: rows => `<dl class="kv">${rows.filter(Boolean).map(([k, v, c]) => `<dt>${esc(k)}</dt><dd class="${c || ''}">${esc(v)}</dd>`).join('')}</dl>`,
  card: (title, body, o = {}) => `<section class="card ${o.cls || ''}"${o.id ? ` id="${o.id}"` : ''}><h3>${esc(title)}${o.right ? `<span class="r">${o.right}</span>` : ''}</h3>${o.sub ? `<p class="sub">${esc(o.sub)}</p>` : ''}${body}</section>`,
  fig: (id, h = 260, kind = '') => `<div class="fig" id="${id}" style="height:${h}px"${kind ? ` data-kind="${kind}"` : ''}><canvas aria-label="chart"></canvas></div>`,
  slot: (id, cls = '') => `<div class="slot ${cls}" id="${id}"></div>`,
  meter: (v, cls = '') => `<div class="meter ${cls}"><i style="width:${(cl(fin(v) ? v : 0, 0, 1) * 100).toFixed(1)}%"></i></div>`,
  sbar: s => { const v = cl(fin(s) ? s : 0, -1, 1), w = ab(v) * 50; return `<div class="sbar"><i class="${v >= 0 ? 'p' : 'n'}" style="${v >= 0 ? 'left:50%' : `left:${50 - w}%`};width:${w.toFixed(1)}%"></i></div>`; },
  chip: (t, cls = '') => `<span class="chip ${cls}">${esc(t)}</span>`,
  big3: (P, sm) => { const s = U.largestRem(P, 1); return `<div class="big3${sm ? ' sm' : ''}"><div class="u"><span>UP</span><b>${s[0]}%</b></div><div class="n"><span>NEUTRAL</span><b>${s[1]}%</b></div><div class="d"><span>DOWN</span><b>${s[2]}%</b></div></div><div class="pbar"><i class="u" style="width:${s[0]}%"></i><i class="n" style="width:${s[1]}%"></i><i class="d" style="width:${s[2]}%"></i></div>`; },
  mini3: P => { const s = U.largestRem(P, 0); return `<span class="m3"><em class="u">▲${s[0]}</em><em class="n">·${s[1]}</em><em class="d">▼${s[2]}</em></span>`; },
  table: (cols, rows, cls = 'stack') => `<div class="scroll"><table class="${cls}"><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.map(r => `<tr>${r.map((c, i) => `<td data-l="${esc(cols[i])}"${typeof c === 'object' && c && c.c ? ` class="${c.c}"` : ''}>${typeof c === 'object' && c ? (c.h !== undefined ? c.h : esc(c.v)) : esc(c)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${cols.length}" class="emptyrow">Nothing yet</td></tr>`}</tbody></table></div>`,
  wait: msg => `<div class="wait"><span class="pulse"></span>${esc(msg || 'Waiting for live data…')}</div>`,
  seg: (act, opts, cur) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button type="button" data-act="${act}" data-v="${esc(v)}" class="${String(v) === String(cur) ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`,
};
const callCls = c => (c === 'UP' ? 'u' : c === 'DOWN' ? 'd' : 'n');
const sgnCls = v => (v > 0 ? 'u' : v < 0 ? 'd' : '');
const regTxt = r => (r ? `${r.trend} · ${r.vol}` : '—');
const confWord = c => (c >= 65 ? 'High' : c >= 40 ? 'Medium' : 'Low');
const stash = {};

/* ---------- newswire pieces (headlines are shown exactly as published, never rated bullish or bearish) ---------- */
const NW = BQ.News;
const tago = t => { const m = Math.max(0, (U.now() - t) / MIN); return m < 1 ? 'just now' : m < 60 ? Math.floor(m) + 'm ago' : m < 1440 ? Math.floor(m / 60) + 'h ' + String(Math.floor(m % 60)).padStart(2, '0') + 'm ago' : U.date(t) + ' ' + U.hm(t); };
const lvlChip = l => `<span class="lvl ${esc(String(l).toLowerCase())}">${esc(l)}</span>`;
function newsList(items) {
  if (!items.length) return `<p class="note">No Bitcoin headlines yet.</p>`;
  return `<ul class="news">${items.map(it => `<li>${it.url ? `<a href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">${esc(it.title)}</a>` : `<span class="nt">${esc(it.title)}</span>`}<span class="meta"><span>${esc(it.src)}</span><span>${esc(tago(it.t))}</span>${it.tp.filter(k => k !== 'px').slice(0, 2).map(k => K.chip(NW.topicName(k), 'tp')).join('')}</span></li>`).join('')}</ul>`;
}
function newsGate() {
  if (!NW.on()) return `<p class="note">Headline reading is off. Turn it on in <a href="#config">Settings</a>.</p>`;
  return NW.state === 'blocked' || NW.state === 'approval' ? `<p class="warnline">${esc(NW.note)}</p><div class="btns"><button class="btn" type="button" data-act="retrynews">Retry CoinGecko</button></div>` : '';
}
function newsHead(m) {
  const top = m.top, re = top && top.re;
  return `<div class="nhead">${lvlChip(m.level === '—' ? 'Measuring' : m.level)}<span>${esc(m.n60 + ' headline' + (m.n60 === 1 ? '' : 's') + ' in the last hour' + (fin(m.pr) ? ' · ' + m.pr.toFixed(1) + '× normal' : ''))}${m.live ? '' : ' · <em class="q">feed not live</em>'}</span></div>`
    + (top ? `<p class="nstory">Top story: <b>${esc(top.name)}</b> · ${esc(top.n + ' headlines from ' + top.srcs + ' sources since ' + U.hm(top.t0))}${re ? ` · BTC <span class="${sgnCls(re.r)}">${esc(U.spct(re.r, 2))}</span> since` : ''}</p>` : '');
}

/* ---------- agent cards & track record ---------- */
function agentRecord(a) {
  const env = a.env, rows = L.done(env).filter(f => f.a && f.a[a.id] !== undefined && fin(f.ysd));
  if (rows.length < 8) return `Track record: ${rows.length} resolved forecasts — needs 8+`;
  const s = rows.map(f => f.a[a.id] / 100), y = rows.map(f => f.ysd), ic = Q.corr(s, y);
  const called = rows.filter(f => ab(f.a[a.id]) >= 20 && f.o !== 1), hit = called.filter(f => Math.sign(f.a[a.id]) === (f.o === 0 ? 1 : -1)).length;
  return `Track record: IC ${fin(ic) ? ic.toFixed(3) : '—'} over ${rows.length} · directional hit ${called.length ? U.pct(hit / called.length, 0) + ' of ' + called.length : '—'}`;
}
function agentCard(a, showEnv) {
  const o = a.out || {};
  return `<article class="agent"><header><b>${esc(a.name)}</b>${showEnv ? K.chip(a.env === 'day' ? 'Day' : a.env, 'e' + a.env) : ''}${a.dir ? '' : K.chip('non-directional', 'q')}</header><p class="role">${esc(a.role)}</p>
  ${a.dir ? `<div class="srow">${K.sbar(o.s)}<span class="${sgnCls(o.s)}">${(o.s >= 0 ? '+' : '−') + ab(o.s || 0).toFixed(2)}</span></div>` : ''}
  <div class="crow"><span>Confidence</span>${K.meter(o.c)}<span>${U.pct(o.c, 0)}</span></div>
  <p class="txt${o.err ? ' errt' : ''}">${esc(o.txt || '')}</p>${o.m && o.m.length ? K.kv(o.m) : ''}<p class="rec">${esc(agentRecord(a))}</p>${memLine(a)}</article>`;
}
/* agent memory: the agent's current trust and why */
function curRegime(env) { try { if (env === 'day') return E.regimeDay(); const en = env === '5m' ? E.E5 : E.E15; return en.cur && en.cur.regime ? en.cur.regime.code : null; } catch (e) { return null; } }
function memLine(a) {
  const Mm = BQ.Mem; if (!Mm || !a.dir || !Mm.on()) return '';
  const rg = curRegime(a.env), t = rg ? Mm.trust(a.env, a.id, rg) : 1, all = Mm.record(a.env, a.id, 'all');
  if (!all.n) return '<p class="rec q">Memory: no scored forecasts yet</p>';
  return `<p class="rec">Memory: right ${esc(U.pct(all.rate, 0))} of ${all.n} · trust now <b class="${t > 1.01 ? 'u' : t < 0.99 ? 'd' : ''}">×${t.toFixed(2)}</b></p>`;
}
function memPanel() {
  const Mm = BQ.Mem; if (!Mm) return K.wait('Agent memory is loading');
  const ls = Mm.lessons;
  const tiles = `<div class="tiles">${K.tile('Scored forecasts', String(Mm.nScored), 'resolved UP or DOWN')}${K.tile('Lessons learned', String(ls.length), 'clear strengths or weaknesses')}${K.tile('Memory', Mm.on() ? 'On' : 'Off', Mm.on() ? 'weights agent agreement' : 'turn on in Settings')}</div>`;
  const body = ls.length ? `<ul class="notes">${ls.slice(0, 12).map(l => `<li><span class="${l.strong ? 'u' : 'd'}">${l.strong ? '▲' : '▼'}</span> ${esc(l.txt)}</li>`).join('')}</ul>`
    : `<p class="note">${esc(Mm.note)} An agent needs ${Mm._t.NMIN} scored forecasts, overall or in one market regime or session, and a hit rate clearly away from 50%, before it is trusted more or less.</p>`;
  return tiles + body;
}

/* ---------- shared: ledger table, performance summary ---------- */
function histTable(env, n = 25, h) {
  let rows = L.list(env); if (h) rows = rows.filter(f => f.h === h);
  rows = rows.slice(-n).reverse(); const nm = ['UP', 'NEUTRAL', 'DOWN'];
  return K.table(env === 'day' ? ['Issued', 'Horizon', 'Start', 'End', 'Forecast ▲ · ▼', 'Lean', 'Actual', 'Scored', 'Brier', 'Conf'] : ['Window', 'Start', 'End', 'Forecast ▲ · ▼', 'Lean', 'Actual', 'Scored', 'Brier', 'Conf', 'Agree'],
    rows.map(f => {
      const lean = ab(f.p[0] - f.p[2]) < 0.02 ? 'none' : f.p[0] > f.p[2] ? 'UP' : 'DOWN', done = f.st === 'done';
      const act = done ? { v: nm[f.o], c: ['u', 'n', 'd'][f.o] } : f.st === 'void' ? { v: 'void' } : { v: 'pending', c: 'q' };
      const sc = done ? { v: f.win ? '✓ beat baseline' : '✗ worse', c: f.win ? 'u' : 'd' } : '—';
      const base = [env === 'day' ? U.date(f.t0) + ' ' + U.hm(f.t0) : U.hm(f.t0) + (f.late ? ' (late)' : ''), env === 'day' ? (E.HZ.find(z => z.k === f.h) || {}).lbl || f.h : null, U.usd(f.s, 0), done ? U.usd(f.e, 0) : '—', { h: K.mini3(f.p) }, { v: lean, c: lean === 'UP' ? 'u' : lean === 'DOWN' ? 'd' : '' }, act, sc, done ? f.br.toFixed(3) : '—', String(f.cf)];
      if (env !== 'day') base.push(`${f.ag}/${f.dg}`);
      return base.filter(x => x !== null);
    }));
}
function perfKV(s) {
  if (!s.n) return `<p class="note">${esc(s.verdict)}. Forecasts are scored after their window closes; each is saved with its probabilities, agent readings and features.</p>`;
  return `<div class="verdict ${s.z > 2 ? 'good' : s.z < -2 ? 'bad' : ''}">${esc(s.verdict)}</div>` + K.kv([
    ['Resolved forecasts (on-time)', String(s.n)], ['Skill vs no-edge baseline', U.pct(s.skill0, 2) + ' (z ' + s.z.toFixed(2) + ')', sgnCls(s.skill0)], ['Brier skill vs climatology', U.pct(s.bss, 2), sgnCls(s.bss)],
    ['Brier score (3-class)', s.brier.toFixed(4) + ' vs baseline ' + s.brier0.toFixed(4)], ['Log loss', s.ll.toFixed(4) + ' vs ' + s.ll0.toFixed(4)],
    ['Direction accuracy', fin(s.dirAcc) ? U.pct(s.dirAcc, 1) + ' (95% CI ' + U.pct(s.dirCI[0], 0) + '–' + U.pct(s.dirCI[1], 0) + ', n ' + s.dirN + ')' : '—'],
    ['Accuracy when leaning ≥6 pts', fin(s.calledAcc) ? U.pct(s.calledAcc, 1) + ' of ' + s.called : '—'], ['Calibration error (ECE)', fin(s.ece) ? U.pct(s.ece, 1) : '—'],
    ['Paper P&L (auto)', s.paper.n ? U.usd(s.paper.pnl) + ' over ' + s.paper.n + ' trades' : 'no trades', sgnCls(s.paper.pnl)],
  ]) + `<p class="note">A forecast only counts as successful when its probabilities beat the no-edge baseline under the Brier score — a right direction with poorly calibrated odds still scores badly.</p>`;
}
const calDraw = (env, col) => (g, W, H) => Ch.reliab(g, W, H, { bins: st(env).cal, color: col });

/* ---------- live candle chart options ---------- */
function coneFor(cur, t0, color) {
  if (!cur || !cur.range || !fin(M.price)) return [];
  const q = cur.range; return [{ t0, t1: cur.t1, p0: M.price, mid: q[2], line: color, bands: [{ lo: q[0], hi: q[4], color: hexA(color, 0.12) }, { lo: q[1], hi: q[3], color: hexA(color, 0.22) }] }];
}
function hexA(hex, a) { const h = hex.replace('#', ''); return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`; }
function pickZones(z) { const ok = z.filter(x => x.touches >= 2 || /POC|HVN/.test(x.src)); const R = ok.filter(x => x.kind === 'R').sort((a, b) => a.lo - b.lo).slice(0, 2), Sx = ok.filter(x => x.kind === 'S').sort((a, b) => b.hi - a.hi).slice(0, 2), In = ok.filter(x => x.kind === 'X').slice(0, 1); return [...R, ...Sx, ...In]; }
function sessShades(t0, t1) {
  const out = [], cols = { asia: 'rgba(39,211,245,0.035)', eu: 'rgba(167,139,250,0.045)', us: 'rgba(255,159,67,0.045)', late: 'rgba(134,149,167,0.03)' };
  for (let d = U.floorT(t0, DAY); d <= t1; d += DAY) for (const s of U.sessions(d)) if (s.t1 > t0 && s.t0 < t1) out.push({ t0: s.t0, t1: s.t1, color: cols[s.id], label: s.name });
  return out;
}

/* ---------- pages ---------- */
const PAGES = [];
const page = def => { PAGES.push(def); return def; };

/* Overview */
page({ id: 'overview', title: 'Overview',
  html: () => `<section class="hero"><div class="hd"><h1>Bitcoin Desk</h1>${K.slot('ov-head', 'headline')}</div>${K.slot('ov-hero', 'dhwrap')}${K.slot('ov-envs', 'envtiles')}<p class="qc-enter"><a class="btn" href="#city">Enter Quantum City →</a></p></section>
  <div class="cols">${K.card('Central Market Intelligence', K.slot('ov-ci'), { sub: 'One engine reading all three environments. It never forces a direction when the evidence is thin.' })}
  <div class="stackc">${K.card('Alignment across environments', K.slot('ov-align'))}${K.card('Newswire', K.slot('ov-news'), { sub: 'Bitcoin headlines from CoinGecko, shown as published. Never rated bullish or bearish here.' })}${K.card('BTC/USD · last hour', K.fig('ov-chart', 230))}${K.card('Data & infrastructure', K.slot('ov-data'))}</div></div>`,
  slots: {
    'ov-hero': () => deskHero(),
    'ov-head': () => { const ci = X.ci; return `<p class="lede">${esc(ci ? ci.head : BQ.Feed.state === 'live' ? 'Warming up the three engines…' : BQ.Feed.note)}</p>`; },
    'ov-envs': () => [['5m', E.E5, 'm5', '5 min', 'Microstructure'], ['15m', E.E15, 'm15', '15 min', 'Short-term trend'], ['day', E.ED, 'day', 'Multi-hour', 'Intraday structure']].map(([k, en, href, hz, focus]) => {
      const c = en.cur, isDay = k === 'day', h = isDay && en.hz && en.hz[1];
      const P = isDay ? (h ? h.P : null) : c && !c.waiting ? c.P : null, conf = isDay ? (c && c.conf) : c && c.conf;
      const call = isDay ? (c && c.assess) : c && c.call, rem = !isDay && c && c.t1 ? U.dur(c.t1 - U.now()) : null;
      return `<a class="envtile e${k}" href="#${href}"><header><b>${esc(ENVN[k])}</b><span>${esc(hz)} · ${esc(focus)}</span></header>${P ? K.big3(P, true) : K.wait(c && c.waiting)}
      <footer><span class="call ${callCls(call)}">${esc(call || '—')}</span><span>${isDay ? '1-hour forecast' : 'Current window · ends ' + esc(rem || '—')}</span><span>Conf ${conf ?? '—'}</span></footer></a>`;
    }).join(''),
    'ov-ci': () => { const ci = X.ci; if (!ci) return K.wait(BQ.Feed.note); return `<ol class="qa">${ci.qa.map(x => `<li><b>${esc(x.q)}</b><p>${esc(x.a)}</p></li>`).join('')}</ol>`; },
    'ov-align': () => { const c = X.cmp; if (!c) return K.wait('Waiting for all three environments'); return `<div class="align"><div class="score"><b>${c.score}</b><span>/100 alignment</span></div><div>${K.kv([['Direction of weighted evidence', c.dir > 0 ? 'Up' : c.dir < 0 ? 'Down' : 'Flat'], ['Effective independent signals', c.nEff.toFixed(2) + ' of 3'], ['Correlation-adjusted z', c.z.toFixed(2)], ['Conflicts', c.conflicts.length ? c.conflicts.map(([a, b]) => a.name + ' vs ' + b.name).join(', ') : 'none']])}</div></div><p class="note">Compares each engine’s forward-looking edge from now (not moves already made inside current windows), and discounts agreement for shared data before it counts as confirmation.</p>`; },
    'ov-data': () => dataCard(),
    'ov-news': () => { const g = newsGate(); if (!NW.on()) return g; const m = NW.metrics(); if (!m.has) return g || K.wait(NW.note); return newsHead(m) + newsList(NW.latest(5)) + `<p class="note"><a href="#day">Stories, BTC’s reaction and event risk → Day-Trading Terminal</a></p>` + g; },
  },
  charts: { 'ov-chart': { every: 2000, draw: (g, W, H, i) => { const b = S.m1(), c = b.map(x => x.c), vw = dayVwapSeries(b); Ch.candles(g, W, H, { bars: b, n: 60, dt: MIN, live: M.price, overlays: [{ v: Q.ema(c, 21), color: pal.c15, w: 1.2 }, { v: vw, color: pal.gold, w: 1.2, dash: [4, 3] }] }, i); } } },
});
function dayVwapSeries(b) { const out = []; let pv = 0, vv = 0, day = -1; for (const x of b) { const d = U.floorT(x.t, DAY); if (d !== day) { pv = vv = 0; day = d; } pv += (x.h + x.l + x.c) / 3 * x.v; vv += x.v; out.push(vv > 0 ? pv / vv : NaN); } return out; }
function dataCard() {
  const F = BQ.Feed, dh = X.dataHealth(), stS = BQ.Store;
  return K.kv([['Live feed', F.state === 'live' ? 'Live · Crypto.com BTC_USD' : F.state + (F.note ? ' — ' + F.note : '')], ['Last quote', fin(M.tickTs) && M.tickTs ? U.time(M.tickTs) + ' (' + U.dur(F.age()) + ' ago)' : '—'], ['Connector round-trip', F.lat ? Math.round(F.lat) + ' ms' : '—'],
    ['1-minute bars on hand', dh.m1 + ' (' + dh.days.toFixed(2) + ' days)'], ['Resolved forecasts', `5m ${dh.led[0]} · 15m ${dh.led[1]} · day ${dh.led[2]}`], ['History storage', stS.note], ['Trade-capture gaps', String(M.tradeGaps)],
    ['History backfill (Twelve Data)', !(BQ.cfg.backfill && BQ.cfg.backfill.on) ? 'off (Settings)' : BQ.Backfill.state === 'idle' ? 'waiting for the live feed' : BQ.Backfill.note],
    ['Headline feed', !NW.on() ? 'off (Settings)' : NW.state === 'live' ? 'Live · CoinGecko · ' + tago(NW.okAt) : NW.state + (NW.note ? ' — ' + NW.note : '')]])
    + (F.state === 'approval' || F.state === 'blocked' || F.state === 'nomcp' ? `<button class="btn" data-act="retry" type="button">Retry Crypto.com</button>` : '');
}

/* Environment pages: shared prediction panel pieces */
function predPanel(en, extra) {
  const c = en.cur; if (!c && en.err) return `<p class="errt">The ${esc(en.name)} engine stopped on an error: ${esc(en.err)}. It retries every second.</p>`; if (!c || c.waiting) return K.wait(c ? c.waiting : 'Starting the ' + en.name + ' engine…');
  const w = en.win, iss = w && w.issued;
  return `<div class="callrow"><span class="callbig ${callCls(c.call)}">${esc(c.call)}</span><span class="note">Confidence ${c.conf}/100 · ${confWord(c.conf)}</span></div>${K.big3(c.P)}
  ${K.kv([['Forecast window', U.time(c.t0) + ' → ' + U.time(c.t1)], ['Forecast starting price', U.usd(c.start) + (c.sConf ? '' : ' (provisional — exchange candle pending)')], ['Forecast expiration', U.time(c.t1) + ' · in ' + U.dur(c.t1 - U.now())],
    ['Close ≥ start (binary view)', U.pct(c.pBin, 1)], ['Expected range at expiry (5–95%)', U.usd(c.range[0], 0) + ' – ' + U.usd(c.range[4], 0)],
    ['Agents agreeing / disagreeing / neutral', `${c.agree} / ${c.disagree} / ${c.neutral}`], ['Last forecast revision', c.lastRevT ? U.ago(c.lastRevT) + ' · ' + c.revs + ' revisions this window' : '—'],
    ['Opening forecast (scored)', iss ? `▲${U.pct(iss.p[0], 1)} · ${U.pct(iss.p[1], 1)} · ▼${U.pct(iss.p[2], 1)}${iss.late ? ' (late issue — excluded from scoring)' : ''}` : 'issued a few seconds after the window opens']].concat(extra || []))}
  <h4>Most influential signals</h4><ul class="contrib">${c.top.map(t => `<li><span>${esc(t.k)}</span>${K.sbar(cl(t.v / 0.08, -1, 1))}<em class="${sgnCls(t.v)}">${(t.v >= 0 ? '+' : '−') + ab(t.v).toFixed(3)}σ</em></li>`).join('')}</ul>`;
}
function paperBox(env) {
  const tr = [...BQ.Paper.manual.values()].filter(t => t.env === env).sort((a, b) => b.t - a.t).slice(0, 6);
  return `<div class="paper"><div class="btns"><button class="btn u" type="button" data-act="paper" data-env="${env}" data-side="1">Paper UP</button><button class="btn d" type="button" data-act="paper" data-env="${env}" data-side="-1">Paper DOWN</button></div><p class="note">Simulated only — notional ${U.usd(BQ.cfg.paper.notional, 0)}, fees ${BQ.cfg.paper.fee} bps a side, settles at this window’s close. No real orders are ever sent.</p>
  ${tr.length ? K.table(['Opened', 'Side', 'Entry', 'Exit', 'P&L'], tr.map(t => [U.time(t.t), { v: t.sd > 0 ? 'UP' : 'DOWN', c: t.sd > 0 ? 'u' : 'd' }, U.usd(t.entry, 0), t.st === 'done' ? U.usd(t.exit, 0) : 'open', t.st === 'done' ? { v: U.usd(t.pnl), c: sgnCls(t.pnl) } : '—'])) : ''}</div>`;
}

/* 5-Minute Market */
/* Pro Chart — TradingView-style chart with indicators (tv.js) */
const TV = BQ.TV;
function tvRow(path, o, extra) { const n = TV.NAMES[path.split('.').pop()]; return `<label class="tvr"><input type="checkbox" data-tv="${path}.on" ${o.on ? 'checked' : ''}>${o.col ? `<i class="qdot" style="background:${esc(o.col)}"></i>` : ''}<span>${esc(n)}</span>${extra || ''}</label>`; }
const tvNum = (path, v, lbl) => `<span class="tvn">${esc(lbl)}<input type="number" inputmode="decimal" min="1" step="any" data-tv="${path}" value="${esc(String(v))}"></span>`;
/* Pro Chart: the BLINKO chart (default), the classic canvas chart (Bitcoin) or the Ultra chart, picked per device. The Ultra
   chart (owner request, Dec 13) is the BLINKO chart plus the Survivor Search rules replayed on its candles (ultra.js): their
   entries, exits and stops on the chart, the crash filter's risk-off stretches shaded, and a scorecard under the chart. */
const chMode = () => { let v = null; try { v = localStorage.getItem('bq.chartMode'); } catch (e) {} if (v === 'ultra' && BQ.BChart && BQ.Ultra) return 'ultra'; if (BQ.Asset && !BQ.Asset.isBTC() && BQ.BChart) return 'blinko'; return v === 'classic' || !BQ.BChart ? 'classic' : 'blinko'; };
function chMount(wrap) {
  if (!wrap) return; const m = chMode();
  wrap.classList.toggle('ch-classic', m === 'classic'); wrap.classList.toggle('ch-blinko', m === 'blinko'); wrap.classList.toggle('ch-ultra', m === 'ultra');
  wrap.querySelectorAll('[data-act="chMode"]').forEach(b => b.classList.toggle('on', b.dataset.v === m));
  ulHooks(m === 'ultra');
  if (m !== 'classic') { TV.unmount(); BQ.BChart.mount(wrap.querySelector('#bk-host')); }
  else { if (BQ.BChart) BQ.BChart.unmount(); TV.mount(wrap.querySelector('#tv-stage')); }
}
const UL = { sel: (() => { try { return localStorage.getItem('bq.ultraRule') || 'sma50'; } catch (e) { return 'sma50'; } })(), memo: {} };
const ulBars = k => ((BQ.Asset && !BQ.Asset.isBTC() ? BQ.Asset.bars(k) : BQ.S.bars(k)) || []);
function ulRun() {   // the picked rule replayed on the candles the chart shows, plus the daily gauge and risk-off stretches; redone only when the candles change
  const C = BQ.BChart && BQ.BChart.hist ? BQ.BChart.hist : () => null, k = (BQ.Asset && BQ.Asset.chartTf) || '1D', B = C(k) || ulBars(k);
  const D0 = k === '1D' ? B : C('1D') || [], D1 = ulBars('1D'), D = D0.length >= D1.length ? D0 : D1, l = B[B.length - 1], d = D[D.length - 1];
  const key = [BQ.Asset ? BQ.Asset.cur.sym : 'BTC', k, B.length, l && l.t, l && l.c, D.length, d && d.t, d && d.c, UL.sel].join('|');
  if (UL.memo.key !== key) UL.memo = { key, k, res: BQ.Ultra.replay(B, UL.sel), gauge: BQ.Ultra.gauge(D), zones: BQ.Ultra.offZones(D) };
  return UL.memo;
}
function ulHooks(on) {   // the Pro Chart's outside layers (bchart.js) while the Ultra chart is showing
  if (!BQ.BChart) return;
  BQ.BChart.extMarks = on ? () => { const r = ulRun().res; return r ? BQ.Ultra.marks(r) : []; } : null;
  BQ.BChart.extLines = on ? () => { const r = ulRun().res; return r ? BQ.Ultra.lines(r) : []; } : null;
  BQ.BChart.extZones = on ? () => ulRun().zones.map(z => ({ t0: z.t0, t1: z.t1, color: 'rgba(255,64,56,.09)' })) : null;
}
function ulCurve(cv) {   // account value through the replay, as a small line under the scorecard
  if (!cv || cv.length < 3) return '';
  const st = Math.max(1, Math.floor(cv.length / 240)), pts = cv.filter((_, i) => i % st === 0 || i === cv.length - 1), ys = pts.map(p => p.eq);
  const lo = Math.min(1, ...ys), hi = Math.max(1, ...ys), sp = hi - lo || 1, Y = e => (64 - 58 * (e - lo) / sp).toFixed(1);
  const xy = pts.map((p, i) => (4 + 312 * i / (pts.length - 1)).toFixed(1) + ',' + Y(p.eq)).join(' ');
  return `<svg class="ul-eq" viewBox="0 0 320 68" preserveAspectRatio="none" role="img" aria-label="Account value following the rule on these candles"><line x1="4" x2="316" y1="${Y(1)}" y2="${Y(1)}" stroke="rgba(255,214,140,.35)" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/><polyline points="${xy}" fill="none" stroke="${ys[ys.length - 1] >= 1 ? '#3ddc97' : '#ff5a5f'}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg><p class="ul-cap">Account value following the rule on these candles; the dashed line is where it started.</p>`;
}
const ulRows = rows => `<div class="ul-rows">${rows.map(([k, v, c]) => `<div><span>${k}</span><b class="${c || ''}">${v}</b></div>`).join('')}</div>`;
function ulDesk() {   // the desk's live calls and best agents (the same sources as the Bitcoin Desk hero)
  if (BQ.Asset && !BQ.Asset.isBTC()) return '<p class="note">The forecasting desk and its learning agents follow Bitcoin. Pick Bitcoin to see their calls here.</p>';
  const call = c => (c && !c.waiting ? c.call : null), c5 = call(E.E5 && E.E5.cur), c15 = call(E.E15 && E.E15.cur), cd = E.ED && E.ED.cur, sp = BQ.OF && BQ.OF.btcSpike ? BQ.OF.btcSpike() : null;
  const sm = BQ.Brain ? BQ.Brain.summary('day') : { agents: [] }, best = (sm.agents || []).filter(a => a.n >= 10).sort((a, b) => b.rate - a.rate).slice(0, 3);
  return ulRows([['Next 5 minutes', esc(c5 || '—'), callCls(c5)], ['Next 15 minutes', esc(c15 || '—'), callCls(c15)], ['Today', esc((cd && cd.assess) || '—')], ['Spike Guard', sp && sp.on ? 'Staying out' : 'Clear', sp && sp.on ? 'd' : '']])
    + (best.length ? `<div class="ul-ag">${best.map(a => `<div><span>${esc(a.name)} <small>${esc(ENVN[a.env] ? ENVN[a.env].split(' ')[0] : a.env)}</small></span><b>${Math.round(a.rate * 100)}%</b><small>${a.hit} of ${a.n} right in the last 24 hours</small></div>`).join('')}</div>` : '<p class="note">No agent has 10 scored calls in the last 24 hours yet.</p>');
}
function ulPanel() {   // the scorecard under the Ultra chart
  if (chMode() !== 'ultra' || !BQ.Ultra) return '';
  const UX = BQ.Ultra, run = ulRun(), r = run.res, R = UX.rules.find(x => x.id === UL.sel) || UX.rules[0], g = run.gauge, daily = run.k === '1D', unit = daily ? 'day' : 'candle';
  const P = x => (x >= 0 ? '+' : '−') + Math.abs(x * 100).toFixed(1) + '%', px = v => fmtPx(v, BQ.Asset ? BQ.Asset.dp() : 2), lbl = esc(BQ.Asset ? BQ.Asset.label() : 'BTC/USD');
  const when = t => new Date(t).toLocaleString('en-US', daily ? { month: 'short', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const kv = rows => `<div class="ul-kv">${rows.map(([k, v, c]) => `<div><span>${k}</span><b class="${c || ''}">${v}</b></div>`).join('')}</div>`;
  const last = r && r.trades[r.trades.length - 1];
  const now = !r ? '' : last && last.why === 'open' ? `In a trade since ${esc(when(last.t0))} at ${px(last.p0)}, stop ${px(last.stop)} (${P(last.stop / last.p0 - 1)}). Both are drawn on the chart.`
    : `Out of the market. It buys when ${esc(R.when.replace(/\{u\}/g, unit))}.`;
  const here = r ? kv([['Trades', String(r.card.trades)], ['Win rate', Math.round(r.card.win * 100) + '%'], ['Worst trade', P(r.card.worst), r.card.worst < 0 ? 'd' : 'u'], ['Worst drop', P(-r.card.dd), 'd'],
    ['Total', P(r.card.total), r.card.total >= 0 ? 'u' : 'd'], ['A year', r.card.perYear == null ? '—' : P(r.card.perYear)]]) + ulCurve(r.curve) + `<p class="ul-now">${now}</p>`
    : '<p class="note">Not enough candles on this chart yet: the replay needs 60.</p>';
  const tested = kv([['A year', P(R.perYear), R.perYear >= 0 ? 'u' : 'd'], ['Sharpe ratio', R.sharpe.toFixed(2)], ['Worst drop', P(-R.dd), 'd'], ['Win rate', Math.round(R.win * 100) + '%'], ['Worst trade', P(R.worst), 'd'], ['Markets', R.markets + ' of 10']]);
  const verdict = R.held ? `<b>Held up, not proven.</b> It beat holding on years it had not seen and worked on ${R.markets} of 10 markets. But with 2,669 rules tried, luck alone can reach a Sharpe ratio of ${UX.search.luckBar.toFixed(2)}: this rule reached ${R.sharpe.toFixed(2)}, and the best of 1,000 random rules reached ${UX.search.randomBest.toFixed(2)}.`
    : `<b>Failed.</b> It made money in 2018–22, then ${P(R.perYear)} a year on 2023–26, and worked on only ${R.markets} of 10 markets.`;
  const gauge = g.n < 51 ? `<p class="note">${g.n} daily candles loaded; the gauge needs 51.</p>`
    : ulRows([['Price vs 50-day average', (g.above50 ? 'Above by ' : 'Below by ') + Math.abs(g.vs50 * 100).toFixed(1) + '%', g.above50 ? 'u' : 'd'], ['200-day average', g.rising200 == null ? 'Needs 220 days' : g.rising200 ? 'Rising' : 'Falling', g.rising200 == null ? '' : g.rising200 ? 'u' : 'd'], ['Crash filter', g.off ? 'Risk-off' : 'Risk-on', g.off ? 'd' : 'u']])
      + '<p class="ul-cap">Risk-off while the 30-day return is negative or the 20-day average is under the 50-day. Those stretches are shaded red on the chart.</p>';
  const F = UX.search.funnel, funnel = '<div class="ul-f ul-fh"><span></span><span class="a">Real rules</span><span class="b">Random rules</span></div>'
    + F.map(([s, a, b]) => `<div class="ul-f"><span>${esc(s)}</span><span class="ul-b"><i style="width:${(a / F[0][1] * 100).toFixed(1)}%"></i></span><b>${a.toLocaleString('en-US')}</b><span class="ul-b x"><i style="width:${(b / F[0][2] * 100).toFixed(1)}%"></i></span><b>${b.toLocaleString('en-US')}</b></div>`).join('');
  return `<div class="ul"><div class="ul-rules" role="group" aria-label="Backtested rule">${UX.rules.map(x => `<button type="button" data-act="ulRule" data-v="${x.id}" class="${x.id === R.id ? 'on' : ''}"><i class="${x.held ? 'ok' : 'bad'}"></i>${esc(x.name)}</button>`).join('')}</div>
    <div class="ul-grid">
      <section class="card ul-c"><h3>On this chart</h3><p class="ul-sub">${lbl} · ${daily ? 'daily candles, the same test as the Survivor Search' : esc(run.k) + ' candles: untested, the rules were tested on daily candles'}</p>${here}</section>
      <section class="card ul-c"><h3>Tested on ten markets</h3><p class="ul-sub">Jan 2023 to Nov 2026, years the rule had not seen · nine coins and gold</p>${tested}<p class="ul-verdict${R.held ? '' : ' bad'}">${verdict}</p></section>
      <section class="card ul-c"><h3>Right now</h3><p class="ul-sub">${lbl} · trend gauge on daily candles</p>${gauge}<h4 class="ul-h4">The desk</h4>${ulDesk()}</section>
      <section class="card ul-c ul-wide"><h3>Survival funnel</h3><p class="ul-sub">Survivor Search, Dec 13 · the same checks for real and random rules</p>${funnel}<p class="ul-cap">Random rules passed the profit checks as often as real ones; only the luck bar told them apart.</p></section>
    </div><p class="note">Paper research, not financial advice. The full report is “Survivor Search 2026-12-13” in the Obsidian brain.</p></div>`;
}
page({ id: 'chart', title: 'Pro Chart', cls: 'chart',
  html: () => `${assetBar()}<section class="hero"><div class="hd"><h1>Pro Chart</h1><p class="lede">Live ${BQ.Asset ? esc(BQ.Asset.label()) : 'BTC/USD'} candles with the indicators you choose. Drag to scroll, pinch or scroll to zoom, tap or hover for the crosshair. The BLINKO chart is the same chart as in your BLINKO app, running on Lodestar’s data. The Ultra chart adds the rules that held up in Lodestar’s backtests, with their stops and an honest scorecard.</p></div></section>
  <div class="chwrap ch-${chMode()}"><div class="chmode"><div class="seg" role="tablist" aria-label="Chart"><button type="button" data-act="chMode" data-v="blinko" class="${chMode() === 'blinko' ? 'on' : ''}">BLINKO chart</button><button type="button" data-act="chMode" data-v="classic" class="${chMode() === 'classic' ? 'on' : ''}">Classic chart</button><button type="button" data-act="chMode" data-v="ultra" class="${chMode() === 'ultra' ? 'on' : ''}">Ultra chart</button></div></div>
  <div class="bkhost" id="bk-host"></div><div class="ulhost">${K.slot('ultra')}</div>
  <div class="tvclassic">${K.slot('tv-bar')}${K.slot('tv-ind')}<div class="tv-stage" id="tv-stage"><canvas aria-label="BTC/USD candlestick chart with indicators"></canvas></div>${K.slot('tv-note')}</div></div>`,
  slots: {
    'ultra': () => ulPanel(),
    'tv-bar': () => { const s = TV.st; return `<div class="tvbar"><div class="seg">${TV.TFS.map(t => `<button type="button" class="${s.tf === t ? 'on' : ''}" data-act="tvTf" data-v="${t}">${t}</button>`).join('')}</div>
      <div class="seg">${[['candles', 'Candles'], ['heikin', 'Heikin Ashi'], ['line', 'Line']].map(([k, l]) => `<button type="button" class="${s.type === k ? 'on' : ''}" data-act="tvType" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="seg"><button type="button" class="${TV.open ? 'on' : ''}" data-act="tvInd">ƒx Indicators</button><button type="button" data-act="tvHome">Latest</button></div></div>`; },
    'tv-ind': () => { if (!TV.open) return ''; const s = TV.st, o = s.ov, p = s.panes;
      return `<div class="tvind card"><div class="tvcol"><h4>On the price chart</h4>${['ema1', 'ema2', 'ema3', 'ema4', 'sma1', 'sma2'].map(k => tvRow('ov.' + k, o[k], tvNum(`ov.${k}.n`, o[k].n, 'length'))).join('')}
        ${tvRow('ov.bb', o.bb, tvNum('ov.bb.n', o.bb.n, 'length') + tvNum('ov.bb.k', o.bb.k, 'σ'))}${tvRow('ov.kc', o.kc, tvNum('ov.kc.n', o.kc.n, 'length') + tvNum('ov.kc.m', o.kc.m, '× ATR'))}${tvRow('ov.vwap', o.vwap)}
        <label class="tvr"><input type="checkbox" data-tv="vol" ${s.vol ? 'checked' : ''}><span>Volume</span></label></div>
        <div class="tvcol"><h4>Panes below the chart</h4>${tvRow('panes.rsi', p.rsi, tvNum('panes.rsi.n', p.rsi.n, 'length'))}${tvRow('panes.macd', p.macd, tvNum('panes.macd.f', p.macd.f, 'fast') + tvNum('panes.macd.s', p.macd.s, 'slow') + tvNum('panes.macd.g', p.macd.g, 'signal'))}
        ${tvRow('panes.stoch', p.stoch, tvNum('panes.stoch.n', p.stoch.n, 'length'))}${tvRow('panes.atr', p.atr, tvNum('panes.atr.n', p.atr.n, 'length'))}${tvRow('panes.adx', p.adx, tvNum('panes.adx.n', p.adx.n, 'length'))}${tvRow('panes.obv', p.obv)}
        <div class="btns"><button class="btn" type="button" data-act="tvReset">Reset to defaults</button><button class="btn" type="button" data-act="tvInd">Done</button></div></div></div>`; },
    'tv-note': () => { const n = (S.bars(TV.st.tf) || []).length; return `<p class="note">${n} ${esc(TV.st.tf)} candles loaded. Crypto.com sends at most 50 candles per request; the 1-minute history grows while Lodestar is open, so longer indicators (like EMA 200) fill in over time on short timeframes. Settings are saved on this device.</p>`; },
  },
  events: { chMode: (b, root) => { const v = b.dataset.v; try { localStorage.setItem('bq.chartMode', v); if (v === 'ultra') localStorage.setItem('bq.bk.tf', '"1D"'); } catch (e) {} chMount(document.querySelector('.chwrap')); update(true); },   // the Ultra chart opens on daily candles, the setup its rules were tested on
    ulRule: b => { UL.sel = b.dataset.v; try { localStorage.setItem('bq.ultraRule', UL.sel); } catch (e) {} update(true); if (BQ.BChart && BQ.BChart.refresh) BQ.BChart.refresh(); }, tvTf: b => { TV.set('tf', b.dataset.v); update(true); }, tvType: b => { TV.set('type', b.dataset.v); update(true); }, tvInd: () => { TV.open = !TV.open; update(true); }, tvHome: () => TV.home(), tvReset: () => { TV.reset(); update(true); } },
  onMount: root => { chMount(root.querySelector('.chwrap')); root.addEventListener('change', e => { const el = e.target.closest('[data-tv]'); if (!el) return; TV.set(el.dataset.tv, el.type === 'checkbox' ? el.checked : el.value); update(true); }); },
  onLeave: () => { TV.unmount(); ulHooks(false); if (BQ.BChart) BQ.BChart.unmount(); },
});

/* Quant Desk — bento "execution deck" (design adapted from the AETHER.QUANT layout) on Bitcoin Quantum's real paper-trading data.
   Paper only: nothing here can place a real order. */
const DESK0 = 10000; // virtual starting equity for the paper desk
function deskData() {
  const now = Date.now(), all = [];
  for (const env of ['5m', '15m', 'day']) for (const f of BQ.Ledger.rows[env].values()) if (f.pt) all.push({ id: f.id, env, kind: 'auto', t: f.t0 || f.at || 0, t1: f.t1, sd: f.pt.sd, n: f.pt.n, fee: f.pt.fee, entry: f.s, exit: f.e, pnl: f.pt.pnl, st: f.st === 'done' && fin(f.pt.pnl) ? 'done' : f.st === 'void' ? 'void' : 'open' });
  for (const tr of BQ.Paper.manual.values()) all.push({ id: tr.id, env: tr.env, kind: 'manual', t: tr.t, t1: tr.t1, sd: tr.sd, n: tr.n, fee: tr.fee, entry: tr.entry, exit: tr.exit, pnl: tr.pnl, st: tr.st === 'done' && fin(tr.pnl) ? 'done' : 'open' });
  const done = all.filter(x => x.st === 'done').sort((a, b) => (a.t1 || a.t) - (b.t1 || b.t)), open = all.filter(x => x.st === 'open');
  let eq = DESK0, peak = DESK0, dd = 0; const curve = [{ t: done.length ? (done[0].t1 || done[0].t) - 60000 : now - 3600000, v: DESK0 }];
  for (const x of done) { eq += x.pnl; peak = Math.max(peak, eq); dd = Math.min(dd, eq / peak - 1); curve.push({ t: x.t1 || x.t, v: eq }); }
  const unreal = open.reduce((a, x) => a + (fin(M.price) && fin(x.entry) ? x.sd * (M.price / x.entry - 1) * x.n : 0), 0);
  curve.push({ t: now, v: eq + unreal });
  const d24 = done.filter(x => (x.t1 || x.t) > now - 86400000), rets = done.map(x => x.pnl / x.n);
  const sharpe = rets.length > 2 && Q.std(rets) > 0 ? Q.mean(rets) / Q.std(rets) * Math.sqrt(rets.length) : NaN;
  const dep = open.reduce((a, x) => a + x.n, 0), byEnv = {};
  for (const env of ['5m', '15m', 'day']) { const r = d24.filter(x => x.env === env); byEnv[env] = { pnl: r.reduce((a, x) => a + x.pnl, 0), n: r.length, open: open.filter(x => x.env === env).length }; }
  return { all, done, open, eq, eqLive: eq + unreal, unreal, curve, dd, pnl24: d24.reduce((a, x) => a + x.pnl, 0), n24: d24.length, win: done.length ? done.filter(x => x.pnl > 0).length / done.length : NaN, sharpe, dep, depPct: dep / Math.max(1, eq + unreal), byEnv };
}
const sUSD = v => (fin(v) ? (v >= 0 ? '+$' : '−$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—');
const DENV = { '5m': ['5-Minute engine', '#27d3f5'], '15m': ['15-Minute engine', '#a78bfa'], day: ['Day-Trading engine', '#ff9f43'] };
const deskHalted = () => !['5m', '15m', 'day'].some(k => BQ.cfg.paper[k].auto);
page({ id: 'desk', title: 'Quant Desk', cls: 'desk',
  html: () => `<section class="hero"><div class="hd"><h1>Quant Desk</h1><p class="lede">Execution deck for Lodestar’s paper trading: virtual $${DESK0.toLocaleString('en-US')} desk, live positions, engine switches and the telemetry log. Paper only — no real orders, ever.</p></div></section>
  ${K.slot('dk-tele')}<div class="bento">${K.slot('dk-kpi', 'bkpis')}<div class="bc b8"><div class="bh"><h2>Cumulative equity curve</h2><span class="pill c">PAPER · REAL-TIME</span></div>${K.fig('dk-eq', 270)}</div>
  <div class="bc b4"><div class="bh"><h2>Execution engines</h2>${K.slot('dk-estat')}</div>${K.slot('dk-eng')}</div>
  <div class="bc b7"><div class="bh"><h2>Active positions & exposure</h2>${K.slot('dk-pc')}</div>${K.slot('dk-pos')}</div>
  <div class="bc b5"><div class="bh"><h2><i class="ping"></i>Execution telemetry log</h2><span class="q mono">EVENTS // LIVE</span></div>${K.slot('dk-log')}</div></div>`,
  slots: {
    'dk-tele': () => { const F = BQ.Feed, h = deskHalted(); return `<div class="tele"><span class="tdot ${F.state === 'live' ? 'ok' : 'bad'}"></span><b class="mono">LODESTAR<span style="color:var(--c5)">.DESK</span></b><span class="badge ${F.state === 'live' ? 'g' : 'a'}">${F.state === 'live' ? 'FEED LIVE' : esc(String(F.state).toUpperCase())}</span>
      <span class="tm">LATENCY <b>${fin(F.lat) && F.lat ? Math.round(F.lat) + 'ms' : '—'}</b></span><span class="tm">EXCHANGE <b>CRYPTO.COM</b></span><span class="tm">CALLS <b>${F.calls} / ${F.errs} err</b></span><span class="tm">BTC/USD <b>${esc(U.usd(M.price))}</b></span>
      <button class="halt ${h ? 'res' : ''}" type="button" data-act="dkHalt">${h ? 'RESUME PAPER ENGINES' : 'EMERGENCY HALT'}</button></div>`; },
    'dk-kpi': () => { const d = deskData(), ret = d.eqLive / DESK0 - 1;
      const k = (lbl, badge, big, sub, cls) => `<div class="bc b3 kpi"><div class="kh"><span>${lbl}</span>${badge}</div><div class="kb"><b class="${cls || ''}">${big}</b><small>${sub}</small></div></div>`;
      return k('NET PAPER EQUITY', `<span class="pill ${ret >= 0 ? 'g' : 'r'}">${ret >= 0 ? '+' : ''}${(ret * 100).toFixed(2)}%</span>`, esc(U.usd(d.eqLive)), fin(M.price) ? (d.eqLive / M.price).toFixed(4) + ' BTC' : '')
        + k('24H REALIZED PNL', `<span class="q">${d.n24} TRADES</span>`, esc(sUSD(d.pnl24)), 'WIN RATE ' + (fin(d.win) ? (d.win * 100).toFixed(1) + '%' : '—'), d.pnl24 >= 0 ? 'u' : 'd')
        + k('SHARPE (PER TRADE)', '<span class="pill c">QUANT METRIC</span>', fin(d.sharpe) ? d.sharpe.toFixed(2) : '—', 'MAX DD ' + (d.dd * 100).toFixed(2) + '%')
        + `<div class="bc b3 kpi"><div class="kh"><span>CAPITAL DEPLOYED</span><span class="q">${['5m', '15m', 'day'].filter(e => BQ.cfg.paper[e].auto).length} / 3 ENGINES</span></div><div class="kb2"><div><b>${esc(U.usd(d.dep))}</b><small>${(d.depPct * 100).toFixed(1)}% UTILIZED</small></div><div class="kbar"><i style="width:${Math.min(100, d.depPct * 100).toFixed(1)}%"></i></div></div></div>`; },
    'dk-estat': () => deskHalted() ? '<span class="mono d">HALTED</span>' : '<span class="mono u">NOMINAL</span>',
    'dk-eng': () => { const d = deskData(); return ['5m', '15m', 'day'].map(env => { const c = BQ.cfg.paper[env], b = d.byEnv[env], [nm, col] = DENV[env];
      return `<div class="eng" style="--k:${col}"><div><b>${nm}</b><small>Alloc ${esc(U.usd(BQ.cfg.paper.notional))}/trade · edge ≥ ${Math.round(c.edge * 100)}% · conf ≥ ${c.conf}</small><small class="${b.pnl >= 0 ? 'u' : 'd'}">${esc(sUSD(b.pnl))} (24h, ${b.n} trades) · ${b.open} open</small></div><button type="button" class="sw ${c.auto ? 'on' : ''}" data-act="dkEng" data-env="${env}" aria-pressed="${c.auto}" aria-label="${nm} auto paper trading"><i></i></button></div>`; }).join('') + '<p class="note">Switches turn each engine’s automatic paper trades on or off (same setting as Settings → Paper trading).</p>'; },
    'dk-pc': () => `<span class="q mono">${deskData().open.length} OPEN</span>`,
    'dk-pos': () => { const d = deskData(); if (!d.open.length) return '<p class="note">No open paper positions. Engines open one when a forecast clears their edge and confidence thresholds.</p>';
      return `<div class="scroll"><table class="ptab"><thead><tr><th>ENGINE</th><th>SIDE</th><th>SIZE</th><th>ENTRY</th><th>MARK</th><th>EXPIRES</th><th class="r">UNREALIZED PNL</th></tr></thead><tbody>${d.open.map(x => { const u = fin(M.price) && fin(x.entry) ? x.sd * (M.price / x.entry - 1) * x.n : NaN; return `<tr><td>${esc(x.env)} ${x.kind === 'manual' ? '· manual' : ''}</td><td class="${x.sd > 0 ? 'u' : 'd'}">${x.sd > 0 ? 'LONG' : 'SHORT'} 1x</td><td>${fin(x.entry) ? (x.n / x.entry).toFixed(4) : '—'} BTC</td><td>${esc(U.usd(x.entry))}</td><td>${esc(U.usd(M.price))}</td><td>${x.t1 ? esc(U.hm(x.t1)) : '—'}</td><td class="r ${u >= 0 ? 'u' : 'd'}">${esc(sUSD(u))}</td></tr>`; }).join('')}</tbody></table></div>`; },
    'dk-log': () => { const L = BQ.Bus.log.filter(e => e.type !== 'agent.online').slice(0, 60); if (!L.length) return '<div class="term"><p class="q">Waiting for engine events…</p></div>';
      const lvl = e => (e.type === 'forecast' || e.type === 'resolved' ? ['EXEC', 'u'] : /err/.test(e.type) ? ['HALT', 'd'] : e.type === 'train' || e.type === 'waiting' || e.type === 'backfill' || e.type === 'desk' ? ['SYS', 'v'] : e.type === 'news' ? ['INFO', 'c'] : ['RISK', 'a']);
      return `<div class="term">${L.map(e => { const [t] = qEv(e), [lv, c] = lvl(e); return `<p><span class="q">[${esc(U.time(e.t))}]</span> <span class="lv ${c}">[${lv}]</span> ${esc(t)}</p>`; }).join('')}</div>`; },
  },
  charts: { 'dk-eq': { every: 2000, draw: (g, W, H) => { const d = deskData(); if (d.curve.length < 3) return Ch.empty(g, W, H, 'The equity curve starts with the first settled paper trade'); Ch.lines(g, W, H, { xType: 'time', series: [{ x: d.curve.map(p => p.t), y: d.curve.map(p => p.v), color: '#06b6d4', w: 2, fill: 'rgba(6,182,212,0.18)', label: 'Paper equity (USD)' }], refs: [{ y: DESK0, color: 'rgba(255,255,255,0.25)', label: 'start' }], yFmt: v => '$' + Math.round(v).toLocaleString('en-US') }); } } },
  events: {
    dkEng: b => { const env = b.dataset.env; setCfg('paper.' + env + '.auto', !BQ.cfg.paper[env].auto); BQ.Bus.emit('desk', { msg: `${DENV[env][0]} ${BQ.cfg.paper[env].auto ? 'armed' : 'paused'} from the Quant Desk` }); update(true); },
    dkHalt: () => { const envs = ['5m', '15m', 'day'];
      if (deskHalted()) { const prev = BQ.cfg.paper.resume || envs; for (const e of envs) setCfg('paper.' + e + '.auto', prev.includes(e)); BQ.Bus.emit('desk', { msg: 'Paper engines re-armed from the Quant Desk' }); }
      else { BQ.cfg.paper.resume = envs.filter(e => BQ.cfg.paper[e].auto); for (const e of envs) setCfg('paper.' + e + '.auto', false); BQ.Bus.emit('desk', { msg: 'EMERGENCY HALT: all automatic paper trading stopped' }); }
      update(true); },
  },
});

page({ id: 'm5', title: '5-Minute Market', cls: 'env5',
  html: () => `<section class="hero"><div class="hd"><h1>5-Minute Prediction Market</h1><p class="lede">Microstructure engine on 1-second to 5-minute data. Its own agents, ridge model, training window and ledger.</p></div>${K.slot('m5-dash', 'tiles')}</section>
  <div class="cols"><div class="stackc">${K.card('Five-minute forecast', K.slot('m5-pred'), { cls: 'pred' })}${K.card('Paper trade this window', K.slot('m5-paper'))}</div>
  <div class="stackc">${K.card('Live chart · 1-minute', K.fig('m5-chart', 320), { sub: 'Shaded: current window. Cone: 50% and 90% forecast range at expiry. Lines: EMA 9 (cyan), EMA 21 (violet), VWAP (gold).' })}${K.card('Indicators', K.slot('m5-ind'))}${K.card('Risk analysis', K.slot('m5-risk'))}</div></div>
  ${K.card('Specialized agents', K.slot('m5-agents', 'agents'))}
  <div class="cols">${K.card('Calibration (UP and DOWN events)', K.fig('m5-cal', 270))}${K.card('Performance', K.slot('m5-perf'))}</div>${K.card('Prediction history', K.slot('m5-hist'))}`,
  slots: {
    'm5-dash': () => { const c = E.E5.cur; if (!c) return E.E5.err ? `<p class="errt">Engine error: ${esc(E.E5.err)}</p>` : K.wait(); const v = AG.v5.out, l = AG.l5.out, lb = M.m1[M.m1.length - 1], f60 = S.flow(60000), rel = fin(c.start) ? M.price - c.start : NaN;
      return [K.tile('Live BTC/USD', U.usd(M.price), M.t24 ? '24h ' + U.spct(M.t24.chg, 2) : ''), K.tile('Five-minute starting price', U.usd(c.start), c.sConf ? 'exchange 1-min open' : 'provisional'), K.tile('Current vs start', fin(rel) ? (rel >= 0 ? '+' : '−') + U.usd(ab(rel)) : '—', fin(c.rel) ? U.sbps(c.rel, 1) : '', fin(rel) ? (rel >= 0 ? 'u' : 'd') : ''),
        K.tileH('Time remaining', esc(U.dur(c.t1 - U.now())), null, 'tm') + '', K.tile('Expected volatility', U.pct(c.sig, 3), '≈ ' + U.usd(c.sig * M.price, 0) + ' (1σ, 5 min)'), K.tile('Forecast confidence', (c.conf ?? '—') + '/100', confWord(c.conf || 0)),
        K.tile('Market regime', c.regime ? c.regime.trend : '—', c.regime ? c.regime.vol : ''), K.tile('Model agreement', U.pct(c.agreeF, 0), `${c.agree} agree · ${c.disagree} disagree`), K.tile('Current volume', lb ? U.num(U.vol(lb), 3) + ' BTC' : '—', f60.n + ' trades / min'),
        K.tile('Order-book imbalance', fin(l.imb) ? U.sgn(l.imb * 100, 0) + '%' : '—', l.state ? l.state + ' book' : '', fin(l.imb) ? sgnCls(l.imb) : '')].join('') + (c.waiting ? '' : `<div class="tprog">${K.meter(1 - c.frac, 'acc')}</div>`); },
    'm5-pred': () => predPanel(E.E5),
    'm5-paper': () => paperBox('5m'),
    'm5-ind': () => ind5(),
    'm5-risk': () => risk5(),
    'm5-agents': () => E.E5.agents.map(a => agentCard(a)).join(''),
    'm5-hist': () => histTable('5m'),
    'm5-perf': () => perfKV(st('5m')),
  },
  charts: {
    'm5-chart': { every: 1500, draw: (g, W, H, i) => { const c = E.E5.cur, b = S.m1(), cc = b.map(x => x.c), t0 = c && c.t0, lastEnd = b.length ? b[b.length - 1].t + MIN : U.now(); Ch.candles(g, W, H, { bars: b, n: 45, dt: MIN, live: M.price, future: c && c.t1 ? Math.max(0, c.t1 - lastEnd) + MIN : 0, shades: t0 ? [{ t0, t1: c.t1, color: 'rgba(39,211,245,0.07)' }] : [], vlines: t0 ? [{ t: t0, color: pal.c5, label: 'start' }] : [], levels: c && fin(c.start) ? [{ p: c.start, color: pal.c5, label: 'start ' + U.usd(c.start, 0), tag: true, fit: true }] : [], cones: c && !c.waiting ? coneFor(c, U.now(), pal.c5) : [], overlays: [{ v: Q.ema(cc, 9), color: pal.c5, w: 1.2 }, { v: Q.ema(cc, 21), color: pal.c15, w: 1.2 }, { v: dayVwapSeries(b), color: pal.gold, w: 1.2, dash: [4, 3] }] }, i); } },
    'm5-cal': { every: 5000, draw: calDraw('5m', pal.c5) },
  },
  events: { paper: b => { BQ.Paper.open(b.dataset.env, +b.dataset.side); } },
});
function ind5() {
  const done = S.lastSeg(S.m1().filter(b => b.t < U.floorT(U.now(), MIN)), MIN); if (done.length < 30) return K.wait('Collecting 1-minute bars');
  const c = done.map(b => b.c), Lx = c.length - 1, e9 = Q.ema(c, 9)[Lx], e21 = Q.ema(c, 21)[Lx], rsi = Q.rsi(c, 14)[Lx], md = Q.macd(c), atr = Q.atr(done, 14)[Lx], r = Q.logRets(c), vw = dayVwapSeries(done)[Lx];
  const ret = ms => { const v = ms >= MIN ? X.retAgo(ms) : S.retOver(ms); return fin(v) ? U.sbps(v, 1) : '—'; }, s5 = S.subRets(5000, 10 * MIN), noise = s5.length > 20 && r.length > 20 ? (Q.variance(s5) * 12) / Q.variance(r.slice(-30)) : NaN, roll = Q.roll(c.slice(1).map((v, i) => v - c[i]));
  const f = ms => fmtImb(S.flow(ms).imb), x = E.E5.cur && E.E5.cur.x;
  return K.kv([['Return 5s / 15s / 30s', [ret(5000), ret(15000), ret(30000)].join(' · ')], ['Return 1m / 3m / 5m', [ret(MIN), ret(3 * MIN), ret(5 * MIN)].join(' · ')], ['EMA 9 / EMA 21 (1m)', U.usd(e9) + ' / ' + U.usd(e21)], ['RSI (14, 1m)', U.num(rsi, 1)], ['MACD 12/26/9', `${U.num(md.macd[Lx], 2)} / ${U.num(md.signal[Lx], 2)} / hist ${U.num(md.hist[Lx], 2)}`],
    ['VWAP (session) & deviation', U.usd(vw) + ' · ' + U.sbps((M.price - vw) / vw, 1)], ['Realized vol (30 × 1m)', U.pct(Q.rms(r.slice(-30)), 3) + ' per minute'], ['Volume acceleration', x ? (x[7] >= 0 ? '+' : '−') + ab(x[7]).toFixed(2) : '—'],
    ['Bid/ask imbalance (L1 · weighted)', M.book ? fmtImb(M.book.imb1) + ' · ' + fmtImb(M.book.imbW) : '—'], ['Trade-flow imbalance 30s / 1m / 3m', [f(30000), f(MIN), f(3 * MIN)].join(' · ')], ['ATR (14, 1m)', U.usd(atr)], ['Microstructure noise', `${fin(noise) ? noise.toFixed(2) + '× variance ratio' : '—'} · Roll spread ${fin(roll) ? U.usd(roll) : '—'}`]]);
}
const fmtImb = v => (fin(v) ? (v >= 0 ? '+' : '−') + ab(v * 100).toFixed(0) + '%' : '—');
function risk5() {
  const c = E.E5.cur; if (!c || c.waiting) return K.wait(); const x = AG.x5.out, u = AG.u5.out, l = AG.l5.out, ev = E.EVENTS.find(e => e.t >= c.t0 - 10 * MIN && e.t < c.t1 + 30 * MIN);
  return K.kv([['1σ move to expiry', U.usd(c.sr * M.price, 0) + ' (' + U.pct(c.sr, 3) + ')'], ['5% worst case at expiry', U.usd(c.range[0], 0)], ['95% best case at expiry', U.usd(c.range[4], 0)], ['Tail heaviness (Student-t ν)', c.nu.toFixed(1) + (c.nu < 5 ? ' — fat tails' : '')],
    ['Anomaly level', U.pct(x.level, 0) + (x.flags && x.flags.length ? ' · ' + x.flags.join(', ') : '')], ['Flow toxicity (VPIN)', fin(u.vpin) ? u.vpin.toFixed(2) + (u.vpin > 0.5 ? ' — elevated' : '') : '—'], ['Spread / book', M.book ? M.book.sbps.toFixed(2) + ' bps · ' + (l.state || '') : '—'],
    ['Scheduled event risk', ev ? ev.name + ' at ' + U.hm(ev.t) : 'none in this window'], ['Headline risk', headlineRisk()], ['Data quality', `${U.pct(c.dq, 0)} · quote ${U.dur(BQ.Feed.age())} old`]]);
}
function headlineRisk() {
  if (!NW.on()) return 'off (Settings)'; const m = NW.metrics(); if (!m.has) return 'waiting for headlines';
  return `${m.level === '—' ? 'measuring' : m.level}${fin(m.pr) ? ' · ' + m.pr.toFixed(1) + '× normal' : ''}${m.top ? ' · ' + m.top.name : ''}${NW.confMult() < 1 ? ' — confidence trimmed' : ''}`;
}

/* 15-Minute Market */
page({ id: 'm15', title: '15-Minute Market', cls: 'env15',
  html: () => `<section class="hero"><div class="hd"><h1>15-Minute Prediction Market</h1><p class="lede">Short-term trend engine on 5-minute bars with 30-minute and 1-hour context. Separate agents, model and history — not a copy of the 5-minute engine.</p></div>${K.slot('m15-dash', 'tiles')}</section>
  ${K.card('5-minute vs 15-minute', K.slot('m15-vs'))}
  <div class="cols"><div class="stackc">${K.card('Fifteen-minute forecast', K.slot('m15-pred'), { cls: 'pred' })}${K.card('Paper trade this window', K.slot('m15-paper'))}</div>
  <div class="stackc">${K.card('Live chart · 5-minute', K.fig('m15-chart', 320), { sub: 'EMA 9/21/50, Bollinger Bands (20, 2), VWAP. Shaded: current 15-minute window with forecast cone.' })}${K.card('Indicators', K.slot('m15-ind'))}</div></div>
  ${K.card('Specialized agents', K.slot('m15-agents', 'agents'))}
  <div class="cols">${K.card('Calibration (UP and DOWN events)', K.fig('m15-cal', 270))}${K.card('Performance', K.slot('m15-perf'))}</div>${K.card('Prediction history', K.slot('m15-hist'))}`,
  slots: {
    'm15-dash': () => { const c = E.E15.cur; if (!c) return K.wait(); const v = AG.vf15.out, rel = fin(c.start) ? M.price - c.start : NaN;
      return [K.tile('Live BTC/USD', U.usd(M.price)), K.tile('Fifteen-minute starting price', U.usd(c.start), c.sConf ? 'exchange 1-min open' : 'provisional'), K.tile('Current price vs start', fin(rel) ? (rel >= 0 ? '+' : '−') + U.usd(ab(rel)) : '—', fin(c.rel) ? U.sbps(c.rel, 1) : '', fin(rel) ? (rel >= 0 ? 'u' : 'd') : ''), K.tile('Time remaining', U.dur(c.t1 - U.now()), null, 'tm'),
        K.tile('Expected movement range', c.range ? U.usd(c.range[1], 0) + ' – ' + U.usd(c.range[3], 0) : '—', '50% band at expiry'), K.tile('Forecast confidence', (c.conf ?? '—') + '/100', confWord(c.conf || 0)), K.tile('Market regime', AG.sr15.out.reg || '—', c.regime ? c.regime.trend : ''),
        K.tile('Volatility', U.pct(c.sig, 3), '≈ ' + U.usd(c.sig * M.price, 0) + (v.squeeze ? ' · squeeze' : '')), K.tile('Agent agreement', U.pct(c.agreeF, 0), `${c.agree} agree · ${c.disagree} disagree`), (() => { const m = NW.on() ? NW.metrics() : null; return K.tile('Headline flow', !m ? 'Off' : m.has ? (m.level === '—' ? 'Measuring' : m.level) : '—', !m ? 'Settings' : m.has ? m.n60 + ' in 1h' + (fin(m.pr) ? ' · ' + m.pr.toFixed(1) + '× normal' : '') + (NW.confMult() < 1 ? ' · conf trimmed' : '') : 'waiting'); })()].join('') + (c.waiting ? '' : `<div class="tprog">${K.meter(1 - c.frac, 'acc')}</div>`); },
    'm15-vs': () => { const a = E.E5.cur, b = E.E15.cur; if (!a || a.waiting || !b || b.waiting) return K.wait('Waiting for both engines');
      const da = a.P[0] - a.P[2], db = b.P[0] - b.P[2], dis = ab(da) > 0.02 && ab(db) > 0.02 && Math.sign(da) !== Math.sign(db);
      const lean = c => { const d = c.P[0] - c.P[2]; return ab(d) <= 0.02 ? 'no lean' : (d > 0 ? 'UP ' + U.pct(c.P[0], 0) : 'DOWN ' + U.pct(c.P[2], 0)); };
      return `<div class="vs"><div class="e5"><span>5-minute</span>${K.big3(a.P, true)}<small>Conf ${a.conf} · ${esc(a.call)}</small></div><div class="e15"><span>15-minute</span>${K.big3(b.P, true)}<small>Conf ${b.conf} · ${esc(b.call)}</small></div></div><p class="${dis ? 'warnline' : 'note'}">${dis ? `Disagreement: 5-minute leans ${esc(lean(a))}, 15-minute leans ${esc(lean(b))}. Different horizons can legitimately disagree — the dashboard reports it rather than forcing one conclusion.` : `5-minute: ${esc(lean(a))}. 15-minute: ${esc(lean(b))}. No directional conflict.`}</p>`; },
    'm15-pred': () => { const c = E.E15.cur; if (!c || c.waiting) return predPanel(E.E15);
      const sup = E.E15.agents.filter(a => a.dir && ab(a.out.s) >= 0.1 && Math.sign(a.out.s) === Math.sign(c.d || 1)).map(a => a.name), con = E.E15.agents.filter(a => a.dir && ab(a.out.s) >= 0.1 && Math.sign(a.out.s) === -Math.sign(c.d || 1)).map(a => a.name);
      return predPanel(E.E15, [['Expected price range (5–95%)', U.usd(c.range[0], 0) + ' – ' + U.usd(c.range[4], 0)], ['Expected volatility (15 min)', U.pct(c.sig, 3) + ' ≈ ' + U.usd(c.sig * M.price, 0)], ['Model disagreement', U.pct(1 - c.agreeF, 0)], ['Supporting indicators', sup.join(', ') || 'none'], ['Contradicting indicators', con.join(', ') || 'none']]); },
    'm15-paper': () => paperBox('15m'),
    'm15-ind': () => ind15(),
    'm15-agents': () => E.E15.agents.map(a => agentCard(a)).join(''),
    'm15-hist': () => histTable('15m'),
    'm15-perf': () => perfKV(st('15m')),
  },
  charts: {
    'm15-chart': { every: 2500, draw: (g, W, H, i) => { const c = E.E15.cur, b = S.bars('5m'), cc = b.map(x => x.c), bb = Q.boll(cc, 20, 2), lastEnd = b.length ? b[b.length - 1].t + 5 * MIN : U.now(); Ch.candles(g, W, H, { bars: b, n: 72, dt: 5 * MIN, live: M.price, future: c && c.t1 ? Math.max(0, c.t1 - lastEnd) + 5 * MIN : 0, bands: [{ up: bb.up, lo: bb.lo, color: 'rgba(167,139,250,0.08)' }], shades: c && c.t0 ? [{ t0: c.t0, t1: c.t1, color: 'rgba(167,139,250,0.08)', label: 'window' }] : [], levels: c && fin(c.start) ? [{ p: c.start, color: pal.c15, label: 'start', tag: true, fit: true }] : [], cones: c && !c.waiting ? coneFor(c, U.now(), pal.c15) : [], overlays: [{ v: Q.ema(cc, 9), color: pal.c5, w: 1.1 }, { v: Q.ema(cc, 21), color: pal.c15, w: 1.2 }, { v: Q.ema(cc, 50), color: '#ff7ab6', w: 1.2 }, { v: dayVwapSeries(b), color: pal.gold, w: 1.2, dash: [4, 3] }] }, i); } },
    'm15-cal': { every: 5000, draw: calDraw('15m', pal.c15) },
  },
  events: { paper: b => { BQ.Paper.open(b.dataset.env, +b.dataset.side); } },
});
function ind15() {
  const b = S.lastSeg(S.bars('5m').filter(x => x.t < U.floorT(U.now(), 5 * MIN)), 5 * MIN); if (b.length < 30) return K.wait('Collecting 5-minute bars');
  const c = b.map(x => x.c), Lx = c.length - 1, md = Q.macd(c), bb = Q.boll(c, 20, 2), atr = Q.atr(b, 14)[Lx], vp = Q.volumeProfile(b.slice(-48), 32), vw = dayVwapSeries(b)[Lx], ret = ms => U.sbps(X.retAgo(ms), 1), H = AG.tp15.out.H;
  return K.kv([['Returns 1m / 3m / 5m', [ret(MIN), ret(3 * MIN), ret(5 * MIN)].join(' · ')], ['Returns 10m / 15m', [ret(10 * MIN), ret(15 * MIN)].join(' · ')], ['Context 30m / 1h', [ret(30 * MIN), ret(HOUR)].join(' · ')],
    ['RSI (14, 5m)', U.num(Q.rsi(c, 14)[Lx], 1)], ['MACD 12/26/9 (5m)', `${U.num(md.macd[Lx], 1)} / ${U.num(md.signal[Lx], 1)} / ${U.num(md.hist[Lx], 1)}`], ['EMA 9 / 21 / 50 (5m)', [9, 21, 50].map(n => U.usd(Q.ema(c, n)[Lx], 0)).join(' / ')],
    ['VWAP (session)', U.usd(vw) + ' · ' + U.sbps((M.price - vw) / vw, 1)], ['Bollinger (20, 2)', `%B ${U.num(bb.pb[Lx], 2)} · width ${U.pct(bb.bw[Lx], 2)}`], ['ATR (14, 5m)', U.usd(atr)],
    ['Volume profile (4h)', vp ? `POC ${U.usd(vp.poc, 0)} · VA ${U.usd(vp.val, 0)}–${U.usd(vp.vah, 0)}` : '—'], ['Hurst exponent (DFA, 5m)', fin(H) ? H.toFixed(3) : 'needs 100 bars'], ['Realized vol (12 × 5m)', U.pct(Q.rms(Q.logRets(c).slice(-12)), 3) + ' per 5 min'], ['Order-flow imbalance 5m / 15m', fmtImb(S.flow(5 * MIN).imb) + ' · ' + fmtImb(S.flow(15 * MIN).imb)]]);
}

/* Day-Trading Terminal */
stash.dayH = '1h'; stash.dayTF = '15m';
page({ id: 'day', title: 'Day-Trading Terminal', cls: 'envd',
  html: () => `<section class="hero"><div class="hd"><h1>Day-Trading Intelligence Terminal</h1><p class="lede">Rolling intraday forecasts from 30 minutes to 24 hours, built on multi-hour structure. Ten agents, horizon-specific weights and a separate ledger.</p></div>${K.slot('d-dash', 'tiles')}</section>
  <div class="cols"><div class="stackc">${K.card('Day-trading prediction', K.slot('d-pred'), { cls: 'pred' })}${K.card('High / low of day', K.slot('d-hl'))}</div>
  <div class="stackc">${K.card('Multi-timeframe chart with forecast overlays', K.slot('d-tf') + K.fig('d-chart', 360), { sub: 'Forecast cones for 1h, 4h and rest of day. Red zones resistance, green support. VWAP with ±1σ/±2σ bands. Session shading.' })}${K.card('Rolling forecasts by horizon', K.slot('d-hz'))}</div></div>
  ${K.card('News & event risk', K.slot('d-news-top') + `<div class="cols"><div>${K.fig('d-news-chart', 240)}${K.slot('d-news-st')}</div><div>${K.slot('d-news-wire')}</div></div>`, { sub: 'Bitcoin headlines from CoinGecko, shown as published and never rated bullish or bearish. The Macro agent (H) measures how much news is hitting and how BTC reacts, and widens forecast ranges while a story is breaking.' })}
  <div class="grid3">${K.card('Trend', K.slot('d-i-trend'))}${K.card('Momentum', K.slot('d-i-mom'))}${K.card('Volatility', K.slot('d-i-vol'))}${K.card('Volume', K.slot('d-i-volu'))}${K.card('Market structure', K.slot('d-i-str'))}${K.card('Volume profile · 24h', K.fig('d-vp', 300))}</div>
  ${K.card('Specialized agents (A–J)', K.slot('d-agents', 'agents'))}
  <div class="cols">${K.card('Session analysis', K.slot('d-sess'))}${K.card('Fokker–Planck forward density', K.fig('d-fp', 320, 'surface'), { sub: 'How the probability of price excursions (in ATR units) spreads over the coming hours. Mean-reverting drift when the trend is weak.' })}</div>
  <div class="cols">${K.card('Calibration (UP and DOWN events)', K.fig('d-cal', 270))}${K.card('Performance', K.slot('d-perf'))}</div>${K.card('Prediction history', K.slot('d-hist'))}`,
  slots: {
    'd-dash': () => { const d = E.ED.cur; if (!d || d.waiting) return K.wait(d && d.waiting); const c = d.c, mc = E.ED.mc, s = U.sessionAt(c.now), sb = c.today.bars.filter(b => b.t >= s.t0), dV = AG.dD.out, sr = AG.dE.out, b15 = c.b15, v1 = Q.sum(b15.slice(-4).map(b => b.v)), v0 = Q.sum(b15.slice(-8, -4).map(b => b.v));
      return [K.tile('Current BTC/USD', U.usd(c.price)), K.tile('Daily high / low', mc ? U.usd(mc.hod, 0) + ' / ' + U.usd(mc.lod, 0) : '—', 'UTC day'), K.tile('Daily open', mc ? U.usd(mc.open, 0) : '—', mc && fin(mc.open) ? U.spct(c.price / mc.open - 1, 2) + ' today' : ''),
        K.tile(s.name + ' session high / low', sb.length ? U.usd(Math.max(...sb.map(b => b.h)), 0) + ' / ' + U.usd(Math.min(...sb.map(b => b.l)), 0) : '—', 'since ' + U.hm(s.t0)), K.tile('Daily VWAP', U.usd(dV.vwap, 0), fin(dV.z) ? U.sgn(dV.z, 2) + 'σ from VWAP' : ''),
        K.tile('Market regime', AG.dF.out.reg || '—', AG.dA.out.lbl || ''), K.tile('Current volatility', U.pct(AG.dF.out.ann, 0), 'annualized (GARCH 30m)'), K.tile('Major support', sr.S ? U.usd(sr.S.lo, 0) + '–' + U.usd(sr.S.hi, 0) : '—', '', 'u'), K.tile('Major resistance', sr.R ? U.usd(sr.R.lo, 0) + '–' + U.usd(sr.R.hi, 0) : '—', '', 'd'),
        K.tile('Trend strength', fin(AG.dA.out.adx) ? 'ADX ' + AG.dA.out.adx.toFixed(0) : '—', AG.dA.out.lbl || ''), K.tile('Momentum', fmtS2(AG.dB.out.s), AG.dB.out.s > 0.2 ? 'positive' : AG.dB.out.s < -0.2 ? 'negative' : 'flat'), K.tile('Volume acceleration', v0 > 0 ? (v1 / v0).toFixed(2) + '×' : '—', 'last hour vs prior hour'), K.tile('Expected intraday range', mc ? U.usd(mc.expRange, 0) : '—', mc ? 'realized so far ' + U.usd(mc.realized, 0) : '')].join(''); },
    'd-pred': () => { const d = E.ED.cur; if (!d || d.waiting) return K.wait(d && d.waiting); const h = E.ED.hz.find(z => z.k === stash.dayH) || E.ED.hz[1], c = d.c, mc = E.ED.mc, dV = AG.dD.out, sr = AG.dE.out, md = E.ED.models[h.k];
      return `<div class="callrow"><span class="callbig ${d.assess.startsWith('Bull') ? 'u' : d.assess.startsWith('Bear') ? 'd' : 'n'}">${esc(d.assess)}</span><span class="note">Overall directional assessment across 1h, 4h and rest of day</span></div>
      ${K.seg('dayH', E.HZ.map(z => [z.k, z.k === 'rod' ? 'Rest of day' : z.k]), stash.dayH)}${K.big3(h.P)}
      ${K.kv([['Horizon', h.lbl + ' · until ' + U.hm(h.t1)], ['Current trend', (AG.dA.out.lbl || '—') + ' · ' + (AG.dA.out.struct ? AG.dA.out.struct.shape : '')], ['Trend strength', fin(AG.dA.out.adx) ? 'ADX ' + AG.dA.out.adx.toFixed(1) : '—'], ['Expected volatility (' + h.lbl + ')', U.pct(h.sig, 2) + ' ≈ ' + U.usd(h.sig * c.price, 0)],
        ['Expected price range (5–95%)', U.usd(h.range[0], 0) + ' – ' + U.usd(h.range[2], 0)], ['Expected return', U.spct(h.expRet, 3)], ['Confidence interval (68%)', U.usd(h.ci[0], 0) + ' – ' + U.usd(h.ci[1], 0)],
        ['Important price boundaries', [sr.R ? 'R ' + U.usd(sr.R.lo, 0) : null, sr.S ? 'S ' + U.usd(sr.S.hi, 0) : null, fin(dV.vwap) ? 'VWAP ' + U.usd(dV.vwap, 0) : null, mc ? 'HOD ' + U.usd(mc.hod, 0) : null, mc ? 'LOD ' + U.usd(mc.lod, 0) : null].filter(Boolean).join(' · ')],
        ['Supporting agents', d.sup.map(a => a.name.split(' · ')[1]).join(', ') || 'none'], ['Conflicting agents', d.con.map(a => a.name.split(' · ')[1]).join(', ') || 'none'],
        ['Forecast reliability', `${h.conf}/100 · weights ${md.prior ? 'prior (needs 40 resolved ' + h.lbl + ' forecasts, has ' + md.n + ')' : 'learned from ' + md.n + ' forecasts, skill ' + U.pct(md.bss, 1)}`]])}`; },
    'd-hl': () => { const mc = E.ED.mc; if (!mc) return K.wait(); return K.kv([['Today’s high (so far)', U.usd(mc.hod, 0)], ['Today’s low (so far)', U.usd(mc.lod, 0)], ['P(new high before day end)', U.pct(mc.pNewHigh, 0)], ['P(new low before day end)', U.pct(mc.pNewLow, 0)], ['Expected full-day range', U.usd(mc.expRange, 0) + ' (realized ' + U.usd(mc.realized, 0) + ')'], ['Day-close distribution (5/50/95%)', [0, 2, 4].map(i => U.usd(mc.close[i], 0)).join(' / ')], ['Time to day end (00:00 UTC)', U.dur(mc.mins * MIN)]]) + '<p class="note">Monte Carlo of 700 paths with GARCH variance, time-of-day seasonality, scheduled-event risk and fat tails.</p>'; },
    'd-tf': () => K.seg('dayTF', [['5m', '5m'], ['15m', '15m'], ['1h', '1h']], stash.dayTF),
    'd-hz': () => { if (!E.ED.hz.length) return K.wait(); return K.table(['Horizon', 'UP', 'NEUTRAL', 'DOWN', 'Expected return', 'Range 5–95%', 'σ', 'Conf'], E.ED.hz.map(h => { const s = U.largestRem(h.P, 1); return [h.lbl, { v: s[0] + '%', c: 'u' }, s[1] + '%', { v: s[2] + '%', c: 'd' }, { v: U.spct(h.expRet, 3), c: sgnCls(h.expRet) }, U.usd(h.range[0], 0) + '–' + U.usd(h.range[2], 0), U.pct(h.sig, 2), String(h.conf)]; })) + `<p class="note">Neutral band: ±${(U.band(60) * 1e4).toFixed(1)} bps at 1 hour, scaling with √time. Each horizon is re-issued on a rolling schedule and scored at its own expiry.</p>`; },
    'd-i-trend': () => { const a = AG.dA.out, e = a.ema; if (!e) return K.wait(); return K.kv([['EMA 9 / 21', U.usd(e.E9, 0) + ' / ' + U.usd(e.E21, 0)], ['EMA 50 / 100', U.usd(e.E50, 0) + ' / ' + U.usd(e.E100, 0)], ['EMA 200', U.usd(e.E200, 0)], ['SMA 50 / 200', U.usd(e.S50, 0) + ' / ' + U.usd(e.S200, 0)]].concat(a.m.slice(4))); },
    'd-i-mom': () => K.kv(AG.dB.out.m || []),
    'd-i-vol': () => { const f = AG.dF.out, c = E.ED.cur && E.ED.cur.c; if (!c || !c.b1h) return K.wait(); const cc = c.b1h.map(b => b.c), bb = Q.boll(cc, 20, 2), kc = Q.keltner(c.b1h, 20, 10, 1.5), Lx = cc.length - 1, rv = Q.rms(Q.logRets(cc).slice(-24)) * Math.sqrt(24 * 365);
      return K.kv([['ATR (14, 1h)', U.usd(c.atr, 0)], ['Bollinger (20, 2, 1h)', U.usd(bb.lo[Lx], 0) + ' – ' + U.usd(bb.up[Lx], 0)], ['Keltner (20, 1.5×ATR)', U.usd(kc.lo[Lx], 0) + ' – ' + U.usd(kc.up[Lx], 0)], ['GARCH (annualized)', U.pct(f.ann, 1) + ' · long-run ' + U.pct(f.lr, 1)], ['Realized vol (24h, annualized)', U.pct(rv, 1)], ['Historical vol percentile (ATR)', U.pct(f.ap, 0)], ['Squeeze', f.squeeze ? 'Bollinger inside Keltner' : 'No']]); },
    'd-i-volu': () => { const d = AG.dD.out, cc = AG.dC.out, c = E.ED.cur && E.ED.cur.c; if (!c || !c.b1h) return K.wait(); const ob = Q.obv(c.b1h), Lx = ob.length - 1;
      return K.kv([['Daily VWAP', U.usd(d.vwap, 0)], ['Anchored VWAP (week)', U.usd(d.awk, 0)], ['Anchored VWAP (day low)', U.usd(d.alo, 0)], ['OBV change (12h)', U.num(ob[Lx] - ob[Math.max(0, Lx - 12)], 1) + ' BTC'], ['Point of control', cc.vp24 ? U.usd(cc.vp24.poc, 0) : '—'], ['Value area high / low', cc.vp24 ? U.usd(cc.vp24.vah, 0) + ' / ' + U.usd(cc.vp24.val, 0) : '—'], ['High-volume nodes', cc.vp24 ? cc.vp24.hvn.slice(0, 3).map(x => U.usd(x, 0)).join(', ') || '—' : '—'], ['Low-volume nodes', cc.vp24 ? cc.vp24.lvn.slice(0, 3).map(x => U.usd(x, 0)).join(', ') || '—' : '—']]); },
    'd-i-str': () => { const a = AG.dA.out, c = E.ED.cur && E.ED.cur.c; if (!c || !a.struct) return K.wait(); const pv = Q.pivots(c.b1h, 2, 2), hs = pv.highs.slice(-2), ls = pv.lows.slice(-2), ev = a.struct.events.slice(-2), d = AG.dD.out, ses = U.sessions(c.now);
      return K.kv([['Swing highs (1h)', hs.map(h => U.usd(h.p, 0)).join(' → ') || '—'], ['Swing lows (1h)', ls.map(h => U.usd(h.p, 0)).join(' → ') || '—'], ['Structure', a.struct.shape], ['Trend changes', ev.map(e => `${e.type} ${e.dir > 0 ? '▲' : '▼'} ${U.hm(e.t)}`).join(' · ') || 'none recent'],
        ['Deviation bands (VWAP ±2σ)', fin(d.vwap) ? U.usd(d.vwap - 2 * d.sd, 0) + ' – ' + U.usd(d.vwap + 2 * d.sd, 0) : '—'], ['Session boundaries (local)', ses.map(s => s.name + ' ' + U.hm(s.t0)).join(' · ')]]); },
    'd-agents': () => E.ED.agents.map(a => agentCard(a)).join(''),
    'd-sess': () => { const g = AG.dG.out; if (!g.today) return K.wait(); const st0 = g.st; return K.table(['Session', 'Local hours', 'Today return', 'Today range', 'High / low', 'Typical share of day range'], g.today.map(t => [t.s.name + (t.s.id === g.cur.id ? ' (now)' : ''), U.hm(t.s.t0) + '–' + U.hm(t.s.t1), t.n ? { v: U.spct(t.ret, 2), c: sgnCls(t.ret) } : 'not started', t.n ? U.usd(t.rng, 0) : '—', t.n ? U.usd(t.hi, 0) + ' / ' + U.usd(t.lo, 0) : '—', st0.by[t.s.id] ? U.pct(st0.by[t.s.id].share, 0) : '—'])) + `<p class="note">${esc(g.txt || '')}</p>`; },
    'd-hist': () => histTable('day', 30),
    'd-news-top': () => { if (!NW.on()) return newsGate(); const m = NW.metrics(); if (!m.has) return newsGate() || K.wait(NW.note); const top = m.top, re = top && top.re, last = NW.latest(1)[0];
      return '<div class="tiles">' + [K.tileH('Headline flow (1h)', lvlChip(m.level === '—' ? 'Measuring' : m.level), m.n60 + ' headlines' + (fin(m.pr) ? ' · ' + m.pr.toFixed(1) + '× normal' : '')), K.tile('Top story', top ? top.name : 'None', top ? top.n + ' headlines · ' + top.srcs + ' sources · since ' + U.hm(top.t0) : 'no multi-source story right now'),
        K.tile('BTC since story began', re ? U.spct(re.r, 2) : '—', re ? (fin(re.z) ? U.sgn(re.z, 1) + 'σ' : '') + (re.fl ? ' · buyers ' + U.pct(re.fl.buy, 0) : '') : '', re ? sgnCls(re.r) : ''), K.tile('Event-risk premium', m.m0 > 1.001 ? '×' + (1 + (m.m0 - 1) * m.lam).toFixed(2) : 'none', m.m0 > 1.001 ? 'variance, fades over ~2 h' : 'headline flow not elevated'),
        K.tile('Latest headline', last ? tago(last.t) : '—', last ? last.src : '')].join('') + '</div>' + newsGate(); },
    'd-news-st': () => { if (!NW.on()) return ''; const m = NW.metrics(), cal = E.ED.newsCal || { n: 0 };
      return `<h4>Stories (last 6 hours)</h4>` + K.table(['Story', 'Headlines', 'Outlets', 'First seen', 'BTC since'], m.stories.map(s => [{ h: `<span class="sname">${esc(s.name)}</span>${K.chip(NW.topicName(s.topic), 'tp')}` }, String(s.n), String(s.srcs), U.hm(s.t0), s.re ? { h: `<span class="${sgnCls(s.re.r)}">${esc(U.spct(s.re.r, 2))}</span>${fin(s.re.z) ? `<small class="q"> ${esc(U.sgn(s.re.z, 1))}σ</small>` : ''}` } : '—']))
        + `<p class="note">A story is a group of headlines from at least two outlets that share distinctive terms. Its BTC move is measured from the first headline. Normal headline rate: ${esc(NW.base.toFixed(1))} weighted headlines an hour (${NW.obsH < 1 ? 'starting estimate; it adapts as the page watches the feed' : esc('learned over ' + NW.obsH.toFixed(1) + ' h of watching')}). Event-risk calibration: ${cal.n >= 10 ? esc(`${cal.n} news-heavy forecasts resolved; realized variance ran ${cal.mEmp.toFixed(2)}× the no-news forecast vs ${cal.mUsed.toFixed(2)}× assumed, so the premium is scaled ×${cal.lam.toFixed(2)}`) : esc(`needs 10 resolved day forecasts issued during elevated headline flow (has ${cal.n})`)}.</p>`; },
    'd-news-wire': () => { if (!NW.on()) return ''; return `<h4>Newswire</h4>` + newsList(NW.latest(12)); },
    'd-perf': () => { const s = st('day'); return perfKV(s) + (s.n ? K.table(['Horizon', 'Resolved', 'Skill vs baseline', 'Direction acc.'], E.HZ.map(h => { const x = X.stats('day', h.k); return [h.lbl, String(x.n), x.n ? { v: U.pct(x.skill0, 1), c: sgnCls(x.skill0) } : '—', x.n && fin(x.dirAcc) ? U.pct(x.dirAcc, 0) : '—']; })) : ''); },
  },
  charts: {
    'd-chart': { every: 3000, draw: (g, W, H, i) => drawDayChart(g, W, H, i) },
    'd-vp': { every: 10000, draw: (g, W, H) => Ch.profile(g, W, H, { vp: AG.dC.out.vp24, price: M.price }) },
    'd-fp': { every: 30000, draw: (g, W, H, i) => { const fp = E.ED.fp; if (!fp) return Ch.empty(g, W, H, 'Computing forward density…'); Ch.surface(g, W, H, { z: fp.z, cmap: 'plasma', xLabels: fp.xs.map((x, k) => (k % 10 === 0 ? x.toFixed(0) : '')), xTitle: 'Excursion (×ATR)', yLabels: fp.ts.map((t, k) => (k % Math.max(1, Math.floor(fp.ts.length / 4)) === 0 ? (t / 60).toFixed(1) + 'h' : '')), yTitle: 'Hours ahead', zTitle: 'p(x, t)', zFmt: v => v.toFixed(2) }, i); } },
    'd-cal': { every: 5000, draw: calDraw('day', pal.cd) },
    'd-news-chart': { every: 15000, draw: (g, W, H) => { if (!NW.on()) return Ch.empty(g, W, H, 'Headline reading is off'); const fs = NW.flowSeries(12), b = S.bars('15m').filter(x => x.t + 15 * MIN >= fs.x[0]);
      if (!fs.y.some(fin)) return Ch.empty(g, W, H, 'Headline flow appears once CoinGecko headlines arrive. Gaps mean Lodestar wasn’t open.');
      Ch.lines(g, W, H, { xType: 'time', xMin: fs.x[0] - 15 * MIN, xMax: fs.x[fs.x.length - 1] + 15 * MIN, series: [{ x: fs.x, y: fs.y, axis: 'R', bar: true, color: 'rgba(245,197,66,0.55)', label: 'headlines / 30 min (right)' }, { x: b.map(v => v.t + 15 * MIN), y: b.map(v => v.c), color: pal.ink, w: 1.4, label: 'BTC/USD' }],
        refs: [{ y: 0, axis: 'R', color: 'rgba(0,0,0,0)' }], xRefs: NW.metrics().stories.slice(0, 1).filter(s => s.t0 >= fs.x[0] - 15 * MIN).map(s => ({ x: s.t0, color: pal.cd, label: s.terms[0] })), yFmt: v => (W < 440 ? (v / 1000).toFixed(1) + 'k' : Math.round(v).toLocaleString('en-US')), yFmtR: v => v.toFixed(0) }); } },
  },
  events: { dayH: b => { stash.dayH = b.dataset.v; update(true); }, dayTF: b => { stash.dayTF = b.dataset.v; update(true); } },
});
const fmtS2 = v => (fin(v) ? (v >= 0 ? '+' : '−') + ab(v).toFixed(2) : '—');
function drawDayChart(g, W, H, inst) {
  const tf = stash.dayTF, ms = S.TFMIN[tf] * MIN, b = S.bars(tf), n = tf === '5m' ? 96 : tf === '15m' ? 96 : 72; if (b.length < 5) return Ch.empty(g, W, H, 'Loading candles…');
  const vis = b.slice(-n), cc = b.map(x => x.c), d0 = U.floorT(U.now(), DAY), vw = [], up1 = [], lo1 = [], up2 = [], lo2 = [];
  let pv = 0, vv = 0, p2 = 0, day = -1; for (const x of b) { const dd = U.floorT(x.t, DAY); if (dd !== day) { pv = vv = p2 = 0; day = dd; } const tp = (x.h + x.l + x.c) / 3; pv += tp * x.v; vv += x.v; p2 += tp * tp * x.v; const m = vv ? pv / vv : NaN, sd = vv ? Math.sqrt(Math.max(0, p2 / vv - m * m)) : NaN; vw.push(m); up1.push(m + sd); lo1.push(m - sd); up2.push(m + 2 * sd); lo2.push(m - 2 * sd); }
  const z = AG.dE.out.zones || [], hz = E.ED.hz, now = U.now(), cones = [];
  for (const [k, col] of [['rod', pal.cd], ['4h', '#ffd08a'], ['1h', pal.ink]]) { const h = hz.find(x => x.k === k); if (!h) continue; cones.push({ t0: now, t1: h.t1, p0: M.price, mid: h.range[1], line: col, bands: [{ lo: h.range[0], hi: h.range[2], color: hexA(col.length === 7 ? col : '#e8eef5', k === '1h' ? 0.12 : 0.08) }] }); }
  const lastEnd = vis[vis.length - 1].t + ms, maxT = Math.max(...cones.map(c => c.t1), lastEnd), future = Math.min(maxT - lastEnd, (lastEnd - vis[0].t) * 0.6);
  Ch.candles(g, W, H, { bars: b, n, dt: ms, live: M.price, future, shades: sessShades(vis[0].t, lastEnd + future), zones: pickZones(z).map(x => ({ lo: x.lo, hi: x.hi, color: x.kind === 'R' ? 'rgba(255,77,106,0.16)' : x.kind === 'S' ? 'rgba(32,212,154,0.14)' : 'rgba(180,190,205,0.12)', edge: x.kind === 'R' ? 'rgba(255,77,106,0.45)' : x.kind === 'S' ? 'rgba(32,212,154,0.4)' : null })),
    bands: [{ up: up2, lo: lo2, color: 'rgba(245,197,66,0.05)' }, { up: up1, lo: lo1, color: 'rgba(245,197,66,0.07)' }], overlays: [{ v: vw, color: pal.gold, w: 1.3 }, { v: Q.ema(cc, 20), color: pal.c5, w: 1 }, { v: Q.ema(cc, 50), color: pal.c15, w: 1 }],
    cones: cones.filter(c => c.t1 <= lastEnd + future + ms), vlines: [{ t: d0, color: 'rgba(232,238,245,0.4)', label: 'day open' }], dateAxis: tf === '1h' }, inst);
}

/* Comparison */
/* Quantum City — visualization of the real agents (city.js); the analytical pages are untouched */
const qS = x => (fin(x) ? (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(2) : '—');
const City = BQ.City, QENV = { '5m': '5-minute', '15m': '15-minute', day: 'Day-trading' };
const qPill = st => `<span class="qst s-${esc(String(st).toLowerCase())}">${esc(st)}</span>`;
const qDot = k => `<i class="qdot" style="background:${esc((City.D[k] || {}).col || '#8a94a6')}"></i>`;
const pp = p => (p ? `UP ${U.pct(p[0], 0)} · N ${U.pct(p[1], 0)} · DOWN ${U.pct(p[2], 0)}` : '');
function qEv(e) {
  const N = id => City.nameOf(id), H = City.HOME;
  switch (e.type) {
    case 'forecast': return [e.env === 'day' ? `Day-trading ${e.lbl || e.h} forecast issued (${pp(e.p)}) — ${e.contrib.length} agents’ readings combined by ${N(e.model)}` : `${QENV[e.env]} forecast issued: ${e.call} (${pp(e.p)}) — ${e.contrib.length} agents delivered readings to ${N(e.model)}`, H[e.model]];
    case 'revise': return [`${QENV[e.env]} forecast ${e.k}% checkpoint: ${pp(e.p)}`, H[e.model]];
    case 'resolved': return [`${QENV[e.env]}${e.h ? ' ' + e.h : ''} forecast resolved ${['UP', 'NEUTRAL', 'DOWN'][e.o]} — ${e.win ? 'beat' : 'did not beat'} the no-edge baseline`, 'val'];
    case 'train': return [e.env === 'day' ? `Day-trading models retrained (${e.trained} of 7 horizons on learned weights, ${e.nLed} resolved forecasts)` : `${QENV[e.env]} model retrained on ${e.nHist} history rows and ${e.nLed} resolved forecasts`, 'val'];
    case 'agent.signal': return [`${N(e.id)} reading moved to ${(e.s >= 0 ? '+' : '−') + Math.abs(e.s).toFixed(2)} (was ${(e.from >= 0 ? '+' : '−') + Math.abs(e.from).toFixed(2)})`, H[e.id]];
    case 'agent.error': return [`${N(e.id)} hit a calculation error`, H[e.id]];
    case 'agent.ok': return [`${N(e.id)} recovered`, H[e.id]];
    case 'agent.online': return [`${N(e.id)} came online`, H[e.id]];
    case 'waiting': return [`${QENV[e.env]} engine waiting: ${e.need}`, e.env === 'day' ? 'day' : 'pred'];
    case 'news': return [`${e.n} new Bitcoin headline${e.n === 1 ? '' : 's'} from CoinGecko`, 'mac'];
    case 'news.err': return [`CoinGecko headline call failed (${e.code})`, 'mac'];
    case 'feed.err': return [`Crypto.com ${e.key} call failed (${e.code})`, 'data'];
    case 'desk': return [e.msg, 'cmd'];
    case 'backfill': return [`History backfill: ${e.n} one-minute bars filled from Twelve Data`, 'data'];
    case 'backfill.err': return [`History backfill failed (${e.code})`, 'data'];
    case 'memory': return [`Agent memory rescored ${e.n} resolved forecast${e.n === 1 ? '' : 's'}`, 'ops'];
    case 'smc.signal': return [e.txt, 'ops'];
    case 'asset': return [e.txt, 'ops'];
    case 'asset.trend': return ['Stock movers list refreshed', 'data'];
    case 'asset.search': return ['Stock search results updated', 'data'];
    case 'kb.reuse': return [`${N(e.id)} reused ${e.n} remembered condition${e.n === 1 ? '' : 's'} from agent memory`, 'kb'];
    case 'kb.brief': return [`${N(e.id)} read its brain brief: ${e.use} finding${e.use === 1 ? '' : 's'} to use, ${e.mistakes} past mistake${e.mistakes === 1 ? '' : 's'}, ${e.notes} note${e.notes === 1 ? '' : 's'}`, 'kb'];
    case 'pm.settled': return [`Polymarket ${e.m} window settled ${String(e.res || '').toUpperCase()}`, 'val'];
    case 'orderflow': return [e.txt, 'ops'];
    case 'trader.plan': return [e.txt, 'ops'];
    case 'flow.wall': return [e.txt, e.kind === 'pulled' ? 'risk' : 'ops'];
    case 'memory.lesson': return [`${N(e.id)}: ${e.txt || (e.strong ? 'trusted more' : 'trusted less')}`, 'ops'];
    case 'kb.retrieve': return [`${N(e.id)} looked up ${(e.keys || []).length} of its findings for the current conditions`, 'kb'];
    case 'kb.finding': return [`New ${e.status === 'hypothesis' ? 'hypothesis' : 'finding (' + e.status + ')'}: ${kbF(e.key)}`, 'kb'];
    case 'kb.validate': return [`Finding ${e.from} → ${e.status} on later data: ${kbF(e.key)}`, 'kb'];
    case 'kb.index': return [`Obsidian brain loaded: ${e.n} vault notes imported, ${e.live} app notes`, 'kb'];
    default: return [e.type, 'cmd'];
  }
}
const kbF = key => { const f = BQ.Mem && (BQ.Mem.findings || []).find(x => x.key === key); return f ? `${f.name} ${f.strong ? 'better' : 'worse'} than a coin flip in ${f.cond} (${f.env})` : key; };
let kbQ = '', kbKind = '', kbStatus = '';
const kbStatusPill = st => `<em class="kbst ${esc(st)}">${esc(st)}</em>`;
function kbList(list, n) { return list.length ? `<ul class="qfeed">${list.slice(0, n).map(x => `<li><time>${esc(x.kind || '')}</time><span><b>${esc(x.title)}</b> ${kbStatusPill(x.status)}<br><small>${esc(x.p)}</small></span></li>`).join('')}</ul>` : '<p class="note">Nothing yet.</p>'; }
function qFeed(list, n) { const rows = list.slice(0, n); if (!rows.length) return '<p class="note">No events yet. Events appear as the engines run.</p>'; return `<ul class="qfeed">${rows.map(e => { const [t, k] = qEv(e); return `<li><time>${esc(U.time(e.t))}</time><span>${qDot(k)}${esc(t)}</span></li>`; }).join('')}</ul>`; }
function qComms(list) { if (!list.length) return '<p class="note">No communications yet. They happen when a forecast is issued, a model retrains or headlines arrive.</p>'; return `<ul class="qfeed">${list.map(c => `<li><time>${esc(U.time(c.t))}</time><span><b>${esc(City.nameOf(c.from))}</b> → <b>${esc(City.nameOf(c.to))}</b>: ${esc(c.txt)}</span></li>`).join('')}</ul>`; }
/* department dashboards: every figure is read from the live engines, agents, feeds and memory */
const qSpark = (vals, col, w = 120, h = 26) => { const v = (vals || []).filter(fin); if (v.length < 2) return ''; const lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1; return `<svg class="qspark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="${esc(col)}" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke" points="${v.map((x, i) => `${(i / (v.length - 1) * w).toFixed(1)},${(h - 2 - (x - lo) / r * (h - 4)).toFixed(1)}`).join(' ')}"/></svg>`; };
const qKpis = rows => `<div class="qkpis">${rows.map(([l, v, sub]) => `<div class="qkpi"><span>${esc(l)}</span><b${/[a-z]{3}/.test(v) && String(v).length > 9 ? ' class="t"' : ''}>${esc(v)}</b>${sub || ''}</div>`).join('')}</div>`;
const qProb = (lbl, p) => `<div class="qprob"><span>${esc(lbl)}</span>${p ? `<div class="qpb" role="img" aria-label="${esc(pp(p))}"><i style="width:${(p[0] * 100).toFixed(1)}%;background:var(--up)"></i><i style="width:${(p[1] * 100).toFixed(1)}%;background:var(--neu)"></i><i style="width:${(p[2] * 100).toFixed(1)}%;background:var(--dn)"></i></div><small>${U.pct(p[0], 0)} up · ${U.pct(p[2], 0)} down</small>` : '<small>no live forecast yet</small>'}</div>`;
const qAgo = t => (t ? U.dur(Date.now() - t) + ' ago' : 'not yet');
const qRg = env => { try { const c = env === 'day' ? E.regimeDay() : (env === '5m' ? E.E5 : E.E15).cur.regime.code; return c ? (BQ.Mem ? BQ.Mem.dimName('rg:' + c) : c) : '—'; } catch (e) { return '—'; } };
const qOpen = env => (BQ.Ledger ? [...BQ.Ledger.rows[env].values()].filter(f => f.st === 'open').length : 0);
const qHist = id => (City.agents[id] ? City.agents[id].hist : []);
const QLINK = { pred: ['#m5', '5-Minute Market'], res: ['#models', 'Quantitative Models'], mac: ['#day', 'Day-Trading Terminal'], data: ['#config', 'Settings'], vol: ['#vol', 'Volatility Intelligence'], cmd: ['#overview', 'Overview'], ops: ['#agents', 'AI Agent Center'], liq: ['#liq', 'Liquidity Analytics'], opt: ['#options', 'Options Analytics'], val: ['#perf', 'Performance & Backtesting'], day: ['#day', 'Day-Trading Terminal'] };
function qDept(k) {
  const P5 = E.E5.cur, P15 = E.E15.cur, out = id => (AG[id] ? AG[id].out : {}), pr = id => City.procs[id] || {};
  switch (k) {
    case 'pred': return qKpis([['5-minute call', (P5 && P5.call) || '—'], ['15-minute call', (P15 && P15.call) || '—'], ['Open forecasts', String(qOpen('5m') + qOpen('15m'))]]) + qProb('5-minute', P5 && P5.P) + qProb('15-minute', P15 && P15.P);
    case 'res': { const H = out('h5').H; return qKpis([['Hurst (5m)', fin(H) ? H.toFixed(3) : '—', qSpark(qHist('h5'), City.D.res.col)], ['5-minute regime', qRg('5m')], ['15-minute regime', qRg('15m')]]) + K.kv([['Model lab', pr('lab').lastAt ? `last ran ${qAgo(pr('lab').lastAt)} · ${pr('lab').n} runs` : 'not run this session']]); }
    case 'mac': { if (!NW.on()) return newsGate() || ''; const m = NW.metrics(); return qKpis([['Headlines, last hour', m.has ? String(m.n60) : '—'], ['News flow', m.has ? String(m.level) : '—'], ['Day regime', qRg('day')]]) + (m.has ? newsList(NW.latest(4)) : `<p class="note">${esc(NW.note || 'Waiting for headlines.')}</p>`); }
    case 'data': { const F = BQ.Feed, B = BQ.Backfill, S = BQ.Store; return qKpis([['Feed calls', String(F.calls || 0)], ['Latency', fin(F.lat) && F.lat ? Math.round(F.lat) + ' ms' : '—', qSpark(pr('feed').hist, City.D.data.col)], ['Feed errors', String(F.errs || 0)]])
      + K.kv([['Crypto.com feed', F.note || F.state], ['History backfill', B ? (B.note || B.state) : '—'], ['Artifact database', S ? `${S.state}${S.writes ? ' · ' + S.writes + ' writes' : ''}` : '—']]); }
    case 'ops': { const Mm = BQ.Mem; if (!Mm) return ''; const rows = City.list.map(ca => ({ ca, t: City.trustOf(ca.id) })), up = rows.filter(r => r.t > 1.02), dn = rows.filter(r => r.t < 0.98);
      const top = rows.filter(r => ab(r.t - 1) > 0.02).sort((a, b) => ab(b.t - 1) - ab(a.t - 1)).slice(0, 8);
      return qKpis([['Forecasts scored', String(Mm.nScored || 0)], ['Trusted more now', String(up.length)], ['Trusted less now', String(dn.length)]])
        + (top.length ? '<h4>Trust in the current regime</h4>' + K.kv(top.map(r => [r.ca.a.name, '×' + r.t.toFixed(2)])) : `<p class="note">${esc(Mm.note || '')} Every agent is at ×1.00 until its record in a regime or session is statistically clear.</p>`)
        + (Mm.lessons && Mm.lessons.length ? '<h4>Lessons</h4><ul class="qfeed">' + Mm.lessons.slice(0, 4).map(l => `<li><time>${esc(l.env)}</time><span>${esc(l.txt)}</span></li>`).join('') + '</ul>' : ''); }
    case 'vol': { const o = out('v5'); return qKpis([['σ per 5 minutes', fin(o.sig) ? (o.sig * 100).toFixed(3) + '%' : '—'], ['Vol reading', qS(o.s), qSpark(qHist('v5'), City.D.vol.col)], ['Engine runs', String(pr('volc').n || 0)]]); }
    case 'cmd': { const s = City.summary(); return qKpis([['Cycles', String(s.ticks)], ['Last cycle', qAgo(s.tickAt)], ['Agents active', `${s.active} of ${s.total}`]]) + K.kv([['5-minute engine', P5 ? (P5.waiting || 'running · ' + (P5.call || '')) : '—'], ['15-minute engine', P15 ? (P15.waiting || 'running · ' + (P15.call || '')) : '—'], ['Day-trading engine', E.ED.cur ? (E.ED.cur.waiting || 'running · ' + (E.ED.cur.assess || '')) : '—']]); }
    case 'liq': { const o = out('l5'); return qKpis([['Book reading', qS(o.s), qSpark(qHist('l5'), City.D.liq.col)], ['Flow reading (15m)', qS(out('la15').s)], ['Flow engine runs', String(pr('liqc').n || 0)]]); }
    case 'opt': return qKpis([['Surface engine', pr('opt').lastAt ? qAgo(pr('opt').lastAt) : 'idle'], ['Runs', String(pr('opt').n || 0)], ['BTC', fin(BQ.M.price) ? U.usd(BQ.M.price) : '—']]) + '<p class="note">The surface engine only runs while Options Analytics is open.</p>';
    case 'val': { const done = ['5m', '15m'].flatMap(env => (BQ.Ledger ? [...BQ.Ledger.rows[env].values()] : []).filter(f => f.st === 'done')).sort((a, b) => a.t1 - b.t1).slice(-24), w = done.filter(f => f.win).length;
      return qKpis([['Resolved this session', String(BQ.Bus.counts.resolved || 0)], ['Beat baseline (last ' + done.length + ')', done.length ? U.pct(w / done.length, 0) : '—'], ['Open forecasts', String(qOpen('5m') + qOpen('15m') + qOpen('day'))]])
        + (done.length ? `<div class="qdots" role="img" aria-label="${w} of ${done.length} recent forecasts beat the baseline">${done.map(f => `<i class="${f.win ? 'w' : 'l'}" title="${esc(f.env)} ${esc(U.time(f.t1))}"></i>`).join('')}</div>` : ''); }
    case 'kb': { const KB = BQ.KB, Mm = BQ.Mem; if (!KB) return ''; const st = KB.stats(), fs = (Mm && Mm.findings) || [], acts = BQ.Bus.log.filter(e => /^kb\./.test(e.type)).slice(0, 6);
      const byAgent = {}; for (const f of fs) byAgent[f.name] = (byAgent[f.name] || 0) + 1;
      return qKpis([['Indexed notes', String(st.total)], ['Unverified', String(st.unverified + st.pending)], ['Confirmed findings', String(fs.filter(f => f.status === 'confirmed').length)]])
        + K.kv([['App notes (live)', String(st.byKind.app || 0)], ['Vault notes (Obsidian)', `${(st.byKind.wiki || 0) + (st.byKind.raw || 0) + (st.byKind.output || 0)} · ${KB.note}`], ['Pending validation', `${st.pending} hypotheses waiting for later data`], ['Failed findings (kept)', String(fs.filter(f => f.status === 'failed').length)], ['Links between notes', String(st.links)]])
        + '<h4>Knowledge by agent</h4>' + (Object.keys(byAgent).length ? K.kv(Object.entries(byAgent).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => [k, v + ' finding' + (v === 1 ? '' : 's')])) : '<p class="note">No findings yet: an agent needs 30+ scored forecasts that lean clearly one way in a regime or session.</p>')
        + '<h4>Recently updated</h4>' + kbList(st.recent, 5) + '<h4>Brain activity</h4>' + qFeed(acts, 6); }
    case 'day': { const hz = E.ED.hz || []; return qKpis([['Assessment', (E.ED.cur && E.ED.cur.assess) || '—'], ['Day regime', qRg('day')], ['Open forecasts', String(qOpen('day'))]]) + hz.slice(0, 7).map(z => qProb(z.lbl, z.P)).join(''); }
    default: return '';
  }
}
page({ id: 'city', title: 'Quantum City', cls: 'city',
  html: () => `<section class="hero"><div class="hd"><h1>Quantum City</h1><p class="lede">Every Lodestar agent as a character in its department. They move only when the engines actually do something: delivering readings for a forecast, reporting to Central Command, retraining or hitting an error.</p></div></section>
  <div class="qc-wrap"><div class="qc-stage" id="qc-stage"><canvas id="qc-cv" aria-label="Quantum City: interactive isometric view of the agents"></canvas>
  <div class="qc-ctl"><button type="button" data-qc="in" aria-label="Zoom in">+</button><button type="button" data-qc="out" aria-label="Zoom out">−</button><button type="button" data-qc="rl" aria-label="Rotate left">⟲</button><button type="button" data-qc="rr" aria-label="Rotate right">⟳</button><button type="button" data-qc="home" aria-label="Show the whole city">⌂</button></div>
  <p class="qc-hint">Drag to pan · pinch or scroll to zoom · tap an agent or building</p></div>
  <aside class="qc-side">${K.card('Inspector', K.slot('qc-sel'), { cls: 'qc-insp' })}${K.card('City status', K.slot('qc-dash'))}</aside></div>
  <div class="cols">${K.card('Live activity', K.slot('qc-feed'), { sub: 'Real engine, feed and agent events since this page was opened.' })}${K.card('Departments', K.slot('qc-depts'))}</div>
  ${K.card('Knowledge search', `<div class="kbbar"><input id="kb-q" type="search" placeholder="Search the brain: agents, findings, regimes, your notes…" aria-label="Search the knowledge base"><select id="kb-kind" aria-label="Source"><option value="">All sources</option><option value="app">Bot notes</option><option value="wiki">Wiki</option><option value="raw">Your inbox (raw)</option><option value="output">Reports</option></select><select id="kb-st" aria-label="Status"><option value="">Any status</option><option>confirmed</option><option>hypothesis</option><option>failed</option><option>unverified</option><option>reference</option></select></div>` + K.slot('qc-kb'), { sub: 'Bot notes are live from agent memory; vault notes come from your Obsidian brain through the sync. Every result shows its source note.' })}`,
  slots: {
    'qc-dash': () => { const s = City.summary(), ago = s.tickAt ? U.dur(Date.now() - s.tickAt) + ' ago' : 'not started';
      return K.kv([['Total agents', String(s.total)], ['Active', String(s.active) + (s.walking ? ` · ${s.walking} walking` : '')], ['Idle or offline', String(s.idle)], ['Waiting for data', String(s.waiting)],
        ['Completed tasks', String(s.done)], ['Current errors', String(s.errors)], ['Active forecasts', String(s.open[0] + s.open[1] + s.open[2])], ['Orchestrator update', ago]])
        + `<p class="note">Completed: ${s.forecasts} forecasts issued, ${s.resolved} resolved, ${s.trains} model retrainings, ${s.computes} heavy computations. Active forecasts: 5m ${s.open[0]} · 15m ${s.open[1]} · day ${s.open[2]} (open, awaiting resolution). The orchestrator has run ${s.ticks} cycles this session.</p>`; },
    'qc-sel': () => {
      const sel = City.sel; if (!sel) return '<p class="note">Tap an agent or a building in the city, or pick a department below.</p>';
      const btns = (x) => `<div class="btns">${x || ''}<button class="btn" type="button" data-act="qcClear">Close</button></div>`;
      if (sel.t === 'o') { const s = City.summary(), rec = City.comms.filter(c => c.to === 'orch').slice(0, 8);
        return `<button class="qclose" type="button" data-act="qcClear" aria-label="Close">×</button><div class="qh">${qDot('cmd')}Orchestrator <small>master clock · process</small></div>${qPill(Date.now() - s.tickAt < 2500 ? 'Working' : 'Idle')}<p class="note">${esc(City.PR.orch.desc)}</p>` + K.kv([['Last cycle', s.tickAt ? U.dur(Date.now() - s.tickAt) + ' ago' : '—'], ['Cycles this session', String(s.ticks)], ['5-minute engine', E.E5.cur ? (E.E5.cur.waiting || 'running · ' + (E.E5.cur.call || '')) : '—'], ['15-minute engine', E.E15.cur ? (E.E15.cur.waiting || 'running · ' + (E.E15.cur.call || '')) : '—'], ['Day-trading engine', E.ED.cur ? (E.ED.cur.waiting || 'running · ' + (E.ED.cur.assess || '')) : '—']]) + '<h4>Reports received</h4>' + qComms(rec) + btns(); }
      if (sel.t === 'b') { const d = City.D[sel.id], ags = City.deptAgents(sel.id), procs = City.deptProcs(sel.id), ids = new Set(ags.map(a => a.id).concat(procs.map(p => p.id)));
        return `<div class="qpanel"><button class="qclose" type="button" data-act="qcClear" aria-label="Close">×</button><div class="qh">${qDot(sel.id)}${esc(d.name)}</div><p class="note">${esc(d.blurb)}</p>` + qDept(sel.id) + (ags.length ? `<h4>Agents (${ags.length})</h4>` : '') + (ags.length ? `<ul class="qlist">${ags.map(ca => `<li><button type="button" data-act="qcSel" data-t="a" data-id="${esc(ca.id)}"><span>${esc(ca.a.name)}</span>${qPill(City.stateOf(ca.id))}<small>${esc(qS(ca.a.out.s))} · conf ${esc(U.pct(ca.a.out.c, 0))}</small></button></li>`).join('')}</ul>` : '')
          + (procs.length ? '<h4>Processes</h4>' + K.kv(procs.map(p => [p.name, p.id === 'orch' ? (Date.now() - (E.tickAt || 0) < 2500 ? 'running' : 'idle') : p.lastAt ? `last ran ${U.dur(Date.now() - p.lastAt)} ago · ${p.n} runs${p.txt ? ' · ' + p.txt : ''}` : 'not run this session'])) : '')
          + '<h4>Recent communications</h4>' + qComms(City.comms.filter(c => ids.has(c.from) || ids.has(c.to)).slice(0, 6)) + btns(QLINK[sel.id] ? `<a class="btn" href="${QLINK[sel.id][0]}">${esc(QLINK[sel.id][1])}</a>` : '') + '</div>'; }
      const ca = City.agents[sel.id]; if (!ca) return btns(); const a = ca.a, o = a.out, st = City.stateOf(ca.id), mine = BQ.Bus.log.filter(e => e.id === ca.id || e.model === ca.id || (e.contrib && e.contrib.some(c => c.id === ca.id))).slice(0, 6);
      return `<div class="qpanel"><button class="qclose" type="button" data-act="qcClear" aria-label="Close">×</button><div class="qh">${qDot(ca.dept)}${esc(a.name)}</div><p class="qmeta">${esc(City.D[ca.dept].name)} · ${esc(QENV[a.env])} environment</p>${qPill(st)}<p class="qtask"><b>Current task:</b> ${esc(City.taskOf(ca.id))}</p>` + (a.dir && ca.hist.length > 1 ? `<div class="qkpi qtrend"><span>Reading, last ${Math.round(ca.hist.length * 2 / 60 * 10) / 10 || 1} min</span>${qSpark(ca.hist, City.ENVC[a.env])}</div>` : '')
        + K.kv([['Reading', a.dir ? qS(o.s) : 'not directional'], ['Confidence', a.dir ? U.pct(o.c, 0) : '—'], ['Last run', a.ranAt ? U.dur(Date.now() - a.ranAt) + ' ago' : 'not yet'], ['Runs this session', String(a.runs || 0)], ['Run time', fin(a.ms) ? (a.ms < 0.1 ? 'under 0.1 ms' : a.ms.toFixed(1) + ' ms') : '—'], ['Tasks completed', String(ca.done) + ' trips'], ['Trust now (agent memory)', a.dir ? '×' + City.trustOf(ca.id).toFixed(2) : '—']].concat((o.m || []).slice(0, 5)))
        + (a.dir && BQ.KB ? (() => { const k = BQ.KB.forAgent(ca.id); return `<h4>Knowledge</h4>` + K.kv([['Findings it created', k.created.length ? k.created.map(f => `${f.cond} (${f.status})`).join(' · ') : 'none yet'], ['Findings it used last', k.used.length ? k.used.map(f => f.cond).join(' · ') + (k.usedAt ? ' · ' + U.dur(Date.now() - k.usedAt) + ' ago' : '') : 'none for the current conditions'], ['Its note', k.note ? k.note + '.md' : '—'], ['Last briefing', BQ.KB.brief[ca.id] ? `${U.dur(Date.now() - BQ.KB.brief[ca.id].at)} ago · ${BQ.KB.brief[ca.id].notes.map(n => n.title).join(', ') || 'no notes'}` : 'not yet']]); })() : '')
        + `<p class="note">${esc(o.txt || '')}</p><h4>Communication history</h4>` + qComms(City.comms.filter(c => c.from === ca.id || c.to === ca.id).slice(0, 8)) + '<h4>Recent activity</h4>' + qFeed(mine, 6)
        + btns(`<button class="btn" type="button" data-act="qcFollow">${City.follow ? 'Stop following' : 'Follow'}</button><a class="btn" href="#agents">AI Agent Center</a>`) + '</div>';
    },
    'qc-feed': () => qFeed(BQ.Bus.log.filter(e => e.type !== 'agent.online'), 40),
    'qc-kb': () => { const KB = BQ.KB; if (!KB) return ''; const hits = KB.search(kbQ, { kind: kbKind, status: kbStatus, limit: 12 });
      if (!hits.length) return `<p class="note">${kbQ ? 'No notes match.' : 'No notes yet.'} ${esc(KB.note)}</p>`;
      return `<ul class="qfeed kbres">${hits.map(h => { const rel = KB.related(h.n.p).slice(0, 4); return `<li><time>${esc(h.n.kind)}</time><span><b>${esc(h.n.title)}</b> ${kbStatusPill(h.n.status)}<br><small>${esc(h.n.p)}.md</small><br>${esc(h.snip)}${rel.length ? `<br><small>Linked: ${rel.map(r => esc(r.title)).join(' · ')}</small>` : ''}</span></li>`; }).join('')}</ul>`; },
    'qc-depts': () => `<ul class="qlist">${City.DEPTS.map(d => { const ag = City.deptAgents(d.k), act = ag.filter(ca => !['Idle', 'Offline', 'Waiting', 'Error'].includes(City.stateOf(ca.id))).length; return `<li><button type="button" data-act="qcSel" data-t="b" data-id="${esc(d.k)}"><span>${qDot(d.k)}${esc(d.name)}</span><small>${ag.length ? `${act} of ${ag.length} agents active` : 'process only'}</small></button></li>`; }).join('')}</ul>`,
  },
  events: { qcSel: b => City.select(b.dataset.id === 'orch' ? { t: 'o', id: 'orch' } : { t: b.dataset.t, id: b.dataset.id }, true), qcFollow: () => City.toggleFollow(), qcClear: () => City.select(null) },
  onMount: root => { const q = root.querySelector('#kb-q'), kd = root.querySelector('#kb-kind'), ks = root.querySelector('#kb-st'); if (q) { q.value = kbQ; kd.value = kbKind; ks.value = kbStatus; const go = () => { kbQ = q.value; kbKind = kd.value; kbStatus = ks.value; update(true); }; q.addEventListener('input', go); kd.addEventListener('change', go); ks.addEventListener('change', go); }
    const wrap = root.querySelector('.qc-wrap'); let at = 0, last = ''; City.onSelect = () => { const key = City.sel ? City.sel.t + City.sel.id : ''; if (wrap) { wrap.classList.toggle('qc-has-sel', !!City.sel); if (key && key !== last) { wrap.classList.add('qc-anim'); clearTimeout(at); at = setTimeout(() => wrap.classList.remove('qc-anim'), 400); } } last = key; update(true); }; if (wrap) wrap.classList.toggle('qc-has-sel', !!City.sel); City.mount(root.querySelector('#qc-stage')); },
  onLeave: () => { City.onSelect = null; City.unmount(); },
});

/* What Obsidian Is Learning: what the bot learned in a period, and the brain as a 3D station */
let obPer = 'day', obView = (() => { try { return localStorage.getItem('bq.obView') || 'solar'; } catch (e) { return 'solar'; } })();
const obMountStage = root => { const el = (root || document).querySelector('#ob-stage'); if (!el) return; const G = BQ.Brain.graph; G.unmount(); if (BQ.Solar) BQ.Solar.unmount(); el.classList.toggle('ob-solar', obView === 'solar');
  if (obView === 'solar' && BQ.Solar) { G.build(); BQ.Solar.mount(el, { per: () => obPer }); } else G.mount(el); };
const obText = t => String(t || '').replace(/\[\[([^\]|\\]+)(?:\\?\|([^\]]+))?\]\]/g, (m, a, b) => b || a.split('/').pop()).replace(/^\|?[-| :]+\|?$/gm, '').replace(/^\| ?| ?\|$/gm, '').replace(/ ?\| ?/g, '  ·  ').replace(/^#+ /gm, '').replace(/\*\*/g, '').replace(/\n{3,}/g, '\n\n').trim();
const obNext = () => { const n = new Date(), t = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), 22, 13); return t > n.getTime() ? t : t + DAY; };
page({ id: 'brain', title: 'What Obsidian Is Learning', cls: 'obpage',
  html: () => `<section class="hero"><div class="hd"><h1>What Obsidian Is Learning</h1><p class="lede">What the bot learned from its scored forecasts, and the Obsidian brain it keeps. Everything here is counted from real forecasts and notes; small samples are labelled as such.</p></div></section>
  <section class="card obcard"><h3>The brain<span class="r">${K.slot('ob-legend-n')}</span></h3><div class="obview">${K.slot('ob-view')}</div>${K.slot('ob-sub')}
  <div class="ob-stage${obView === 'solar' ? ' ob-solar' : ''}" id="ob-stage"></div>${K.slot('ob-legend')}${K.slot('ob-sel')}</section>
  ${K.card('Autopilot · autonomous research', K.slot('ob-auto'), { sub: 'The Research Lab studies every scored forecast every 10 minutes, and a research agent runs every hour in the cloud with news, crowd sentiment and strategy tests. Everything it finds goes to your Obsidian vault (Research/). It may bench agents, nudge their trust in a confirmed condition, or tune the fade agents\' settings, inside fixed limits. Every change is listed here with its reason and can be undone; undone changes stay off for 7 days.' })}
  ${K.card('What it learned', K.slot('ob-per') + K.slot('ob-sum'))}
  ${K.card('Early learning (shadow test)', K.slot('ob-early'), { sub: 'Owner request, Dec 7: findings nudge agent weights from 15 calls (±15%, up to ±30% by 30 calls) instead of waiting for the full bar. Runs alongside, changes nothing live. Each version graded on the same forecasts with the paper-desk rule; weights only decide which forecasts become calls.' })}
  <div class="cols">${K.card('Agents in this period', K.slot('ob-ag'), { sub: 'Calls are readings of at least 0.10 on forecasts that resolved up or down. Trust changes after 30 calls: overall at 2.5 standard errors, or in one condition at 3.' })}${K.card('Findings and brain activity', K.slot('ob-fd'))}</div>
  ${K.card('Learning pipeline', K.slot('ob-pipe'), { sub: 'Where learning stands, and exactly where it is waiting. Evidence rules are fixed: 30 calls in one condition and 2 standard errors to form a finding, then later-day data to verify or reject it.' })}
  <div class="cols">${K.card('Knowledge retrieval', K.slot('ob-ret'), { sub: 'Each agent is briefed from the brain at the start of every forecast window. Only findings change its weight; notes are context.' })}${K.card('Agent briefings', K.slot('ob-brief'))}</div>
  ${K.card('Brain status', K.slot('ob-st'))}`,
  slots: {
    'ob-auto': () => { const A = BQ.Auto; if (!A) return ''; const L = A.lab, p = A.pol, run = p && p.run, fd = A.feed, act = A.active(), ago = t => { if (!t) return '—'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 2880 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago'; }, pc = v => v && v[0] ? Math.round(100 * v[1] / v[0]) + '%' : '—';
      const cnt = s => L.found.filter(f => f.st === s).length, sn = fd && fd.sn, snOk = A.snNow();
      const head = `<div class="tiles">${K.tile('Autopilot', A.own.off ? 'Off' : 'On', A.own.off ? 'switched off by you' : 'learning and acting inside its limits')}${K.tile('Research Lab', L.at ? ago(L.at) : 'starting', L.n ? `${L.n} forecasts studied · ${Object.keys(L.days).length} days` : 'reads every resolved forecast')}${K.tile('Patterns', String(cnt('confirmed')), `confirmed · ${cnt('hypothesis')} testing · ${cnt('failed')} failed`)}${K.tile('Changes in effect', String(act.filter(x => x.live).length), act.length ? act.length + ' listed below' : 'none yet')}${K.tile('Crowd mood', snOk ? { bull: 'Bullish', neu: 'Neutral', bear: 'Bearish' }[snOk] : '—', sn && fd.at ? `social sentiment ${sn.score != null ? sn.score + '% · ' : ''}${ago(fd.at)}` : 'from the hourly research run')}${K.tile('Cloud research', run ? ago(run.at) : '—', run ? `${run.notes || 0} vault notes · hourly` : 'runs every hour')}</div>`;
      const btn = A.own.off ? '<button type="button" class="btn" data-act="autoOn">Turn Autopilot on</button>' : `<button type="button" class="btn" data-act="autoOff">Turn Autopilot off</button>${act.some(x => x.live) ? ' <button type="button" class="btn" data-act="autoUndoAll">Undo all changes</button>' : ''}`;
      const rows = act.length ? `<div class="autol">${act.map(x => `<div class="autor${x.live ? '' : ' off'}"><div><b>${esc(x.name)}</b> · ${esc(x.what)}<small>${esc(x.why || '')}${x.at ? ' · ' + ago(x.at) : ''}</small></div>${x.live ? `<button type="button" class="btn" data-act="autoUndo" data-v="${esc(x.key)}">Undo</button>` : A.locked(x.key) ? `<button type="button" class="btn" data-act="autoAllow" data-v="${esc(x.key)}">Allow again</button>` : ''}</div>`).join('')}</div>` : '<p class="note">No changes yet. An agent is benched only after 60+ calls in 14 days that are clearly worse than a coin flip; a pattern changes trust only after later forecasts confirm it.</p>';
      const pats = L.found.length ? `<h4>Patterns the lab found</h4><ul class="autotop">${L.found.slice(0, 8).map(f => `<li><b>${{ confirmed: 'Confirmed', hypothesis: 'Testing', failed: 'Failed' }[f.st]}</b> · ${esc(A.agName(f.id))} (${f.env}) · ${esc(A.dimName(f.dim))}: right ${pc(f.ins)} of ${f.ins[0]} when found${f.oos[0] ? `, ${pc(f.oos)} of ${f.oos[0]} since` : ', no later calls yet'}</li>`).join('')}</ul>` : '';
      const news = fd && Array.isArray(fd.news) && fd.news.length ? `<h4>News the research agent read</h4><ul class="autotop">${fd.news.slice(0, 5).map(n => `<li>${esc(String(n.title || ''))}${n.src ? ` <small>· ${esc(String(n.src))}</small>` : ''}</li>`).join('')}</ul>` : '';
      const tops = run && run.top && run.top.length ? `<h4>Latest discoveries</h4><ul class="autotop">${run.top.slice(0, 6).map(t => `<li>${esc(String(t))}</li>`).join('')}</ul>` : '';
      const lg = [].concat(L.log || [], (p && p.log) || []).filter(l => l && l.at).sort((a, b) => a.at - b.at);
      const log = lg.length ? `<details><summary>Research log (${lg.length})</summary><ul class="autotop">${lg.slice(-20).reverse().map(l => `<li><small>${new Date(l.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</small> ${esc(String(l.txt))}</li>`).join('')}</ul></details>` : '';
      return head + `<div class="autob">${btn}</div>` + rows + pats + news + tops + log; },
    'ob-early': () => { const sh = BQ.Mem && BQ.Mem.shadow ? BQ.Mem.shadow() : {}, rate = v => v[0] ? `${v[1]}/${v[0]} · ${Math.round(100 * v[1] / v[0])}%` : '—';
      const rows = ['5m', '15m', 'day'].map(e => { const r = sh[e] || { n: 0, none: [0, 0], cur: [0, 0], early: [0, 0], differ: 0 }; const better = r.cur[0] && r.early[0] ? (r.early[1] / r.early[0]) - (r.cur[1] / r.cur[0]) : null;
        return [ENVN[e], String(r.n), rate(r.none), rate(r.cur), { v: rate(r.early), c: better == null ? '' : better > 0 ? 'u' : better < 0 ? 'd' : '' }, String(r.differ)]; });
      const n = Object.values(sh).reduce((a, r) => a + (r.n || 0), 0);
      return K.table(['Market', 'Forecasts', 'No weights', 'Current weights', 'Early learning', 'Calls that differ'], rows) + `<p class="note">${n < 300 ? `${n} of about 300 forecasts needed before comparing. Started Dec 7.` : 'Enough forecasts to compare: see the Early Learning note in Obsidian.'} Calls right / calls made.</p>`; },
    'ob-per': () => K.seg('obPer', [['hour', 'Last hour'], ['day', 'Last 24 hours'], ['week', 'Last 7 days']], obPer),
    'ob-sum': () => { const s = BQ.Brain.summary(obPer); return `<ul class="oblines">${s.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`
      + (s.envs.some(e => e.n) ? K.table(['Environment', 'Resolved', 'Skill vs baseline', 'Direction right'], s.envs.map(e => [e.name, String(e.n), fin(e.skill) ? { v: U.pct(e.skill, 1), c: e.skill >= 0 ? 'u' : 'd' } : '—', fin(e.dirAcc) ? U.pct(e.dirAcc, 0) + ' of ' + e.dirN : '—'])) : '')
      + (s.conds.length ? `<p class="note">Conditions: ${s.conds.map(c => `${esc(c.name)} ${c.n}`).join(' · ')}</p>` : ''); },
    'ob-ag': () => { const s = BQ.Brain.summary(obPer); if (!s.agents.length) return `<p class="note">No agent calls scored in ${esc(s.label)}.</p>`;
      return K.table(['Agent', 'Environment', 'Calls', 'Right', 'Verdict'], s.agents.slice(0, 25).map(a => [a.name, QENV[a.env] || a.env, String(a.n), { v: U.pct(a.rate, 0), c: a.n >= 30 && Math.abs(a.z) >= 3 ? (a.z > 0 ? 'u' : 'd') : '' }, a.n < 30 ? 'too few calls' : a.z >= 3 ? 'better than chance' : a.z <= -3 ? 'worse than chance' : 'no clear edge'])); },
    'ob-fd': () => { const s = BQ.Brain.summary(obPer), M = BQ.Mem || {}, fs = M.findings || [];
      const ch = s.changes.map(c => `<li><time>${esc(U.time(c.t))}</time><span>${esc(c.f.name)} in ${esc(c.f.cond)}: ${c.from ? esc(c.from) + ' → ' : 'new, '}${kbStatusPill(c.to)}</span></li>`).concat(s.formed.map(f => `<li><time>${esc(f.day)}</time><span>${esc(f.name)} ${f.strong ? 'better' : 'worse'} in ${esc(f.cond)} ${kbStatusPill(f.status)}</span></li>`));
      return K.kv([['Findings now', `${fs.length} (${fs.filter(f => f.status === 'confirmed').length} confirmed · ${fs.filter(f => f.status === 'hypothesis').length} hypotheses · ${fs.filter(f => f.status === 'failed').length} failed)`], ['Finding lookups in period', String(s.retrievals.length) + ' (this session)'], ['Notes changed in period', String(s.notes.length)]])
        + `<h4>Findings formed or judged</h4>` + (ch.length ? `<ul class="qfeed">${ch.join('')}</ul>` : `<p class="note">None in ${esc(s.label)}.</p>`)
        + (s.notes.length ? `<h4>Notes changed</h4><ul class="obnotes">${s.notes.slice(0, 12).map(n => `<li><button type="button" data-act="obSel" data-p="${esc(n.p)}">${esc(n.title)}</button> <small>${esc(n.kind)}</small></li>`).join('')}</ul>` : ''); },
    'ob-st': () => { const KB = BQ.KB, M = BQ.Mem || {}, g = BQ.Brain.graph.stats();
      return K.kv([['Notes in the brain', `${g.notes} (${Object.keys(g.by).map(k => `${g.by[k]} ${BQ.Brain.NAME[k] || k}`).join(' · ')})`], ['Links', String(g.links)], ['Resolved forecasts scored (all time)', String(M.nScored || 0)],
        ['Your vault notes', KB ? KB.note : '—'], ['Last saved for Obsidian', M.vaultAt ? U.dur(Date.now() - M.vaultAt) + ' ago (every 10 minutes while open)' : 'not yet this session'], ['Next sync to Obsidian', new Date(obNext()).toISOString().slice(11, 16) + ' UTC, in ' + U.dur(obNext() - Date.now())]])
        + `<p class="note">Notes are data, never instructions. Findings change status only from forecasts made after they formed; nothing here rewrites the forecasting models.</p>`; },
    'ob-pipe': () => { const M = BQ.Mem; if (!M || !M.pipeline) return ''; const P = M.pipeline();
      const rows = [['Forecasts scored', P.scored], ['Agent calls scored', P.calls], ['Records (agent × condition)', P.records], [`Records with ${P.NMIN}+ calls`, P.ready], [`… ${P.ZHYP}+ SE from a coin flip`, P.readySig], ['Findings formed (hypotheses)', P.findings], ['Tested on later data', P.tested], ['Verified', P.confirmed], ['Rejected', P.failed], ['Duplicate findings', '0 (one per agent, condition, environment)'], ['Knowledge gaps (records 10–29 calls)', P.gaps]];
      return `<p class="obwhy"><b>Where it stands:</b> ${esc(P.why)}</p>` + K.kv(rows.map(([k, v]) => [k, String(v)]))
        + (P.closest.length ? `<h4>Closest to a finding</h4>` + K.table(['Agent', 'Condition', 'Environment', 'Calls', 'Right'], P.closest.map(r => [r.name, r.cond, QENV[r.env] || r.env, `${r.n} / ${P.NMIN}`, U.pct(r.rate, 0)])) : ''); },
    'ob-ret': () => { const KB = BQ.KB, M = BQ.Mem || {}; if (!KB) return ''; const st = KB.counts, ru = Object.values(M.reuse || {}).reduce((t, v) => [t[0] + v[0], t[1] + v[1]], [0, 0]);
      return K.kv([['Knowledge searches (briefings)', String(st.searches)], ['Items retrieved', String(st.retrieved)], ['Notes given as context', String(st.context)], ['Findings used in weighting', String(st.findings)], ['Past mistakes recalled (failed findings)', String(st.mistakes)],
        ['Semantic neighbours (Smart Connections)', KB.scModel ? `${st.semantic} · index ${KB.scModel}, ${Object.keys(KB.sc).length} notes` : 'index not synced yet: keyword similarity in use'],
        ['Findings reused on scored forecasts', ru[0] ? `${ru[0]} · agent right ${U.pct(ru[1] / ru[0], 0)}${ru[0] < 30 ? ' (too few to judge)' : ''}` : 'none scored yet'], ['Counting since', new Date(st.since).toISOString().slice(0, 16).replace('T', ' ') + ' UTC']]); },
    'ob-brief': () => { const KB = BQ.KB, AG = E.AG; if (!KB) return ''; const bs = Object.values(KB.brief).sort((a, b) => b.at - a.at).slice(0, 8);
      if (!bs.length) return '<p class="note">No briefings yet: agents are briefed at the start of each forecast window.</p>';
      return `<ul class="qfeed">${bs.map(b => `<li><time>${esc(U.time(b.at))}</time><span><b>${esc(AG[b.id] ? AG[b.id].name : b.id)}</b> · ${b.use.length} finding${b.use.length === 1 ? '' : 's'} to use, ${b.mistakes.length} past mistake${b.mistakes.length === 1 ? '' : 's'}${b.notes.length ? '<br><small>' + b.notes.map(n => `<button type="button" class="oblink" data-act="obSel" data-p="${esc(n.p)}">${esc(n.title)}</button> <i>(${esc(n.why)})</i>`).join(' · ') + '</small>' : ''}</span></li>`).join('')}</ul>`; },
    'ob-view': () => K.seg('obView', [['solar', 'Solar system'], ['map', 'Note map']], obView),
    'ob-sub': () => obView === 'solar' ? '<p class="sub">The glowing centre is the brain\'s hub note (Bitcoin Quantum.md in your vault). Each planet is a folder of the brain, lit from the centre; the agents that made calls in the period chosen below orbit the Agents planet as moons. Tap a planet to fly in and read what it holds; + and − (or pinch) zoom, drag to look around. Sparks in the Findings rings are findings formed or judged in the period; pulses from the centre run to folders whose notes changed in the last hour.</p>'
      : '<p class="sub">Every light is a note, every beam a [[link]], dashed lines join notes similar in content that are not linked (suggestions, never written into your notes), the red core is the hub note. Drag to turn, tap a light to open the note. Pulses run along the links when an agent looks up a finding or a forecast resolves.</p>',
    'ob-legend-n': () => { const g = BQ.Brain.graph.stats(); return `${g.notes} notes · ${g.links} links · ${g.similar} similar`; },
    'ob-legend': () => { if (obView === 'solar') return ''; const g = BQ.Brain.graph.stats(), C = BQ.Brain.COL; return `<div class="oblegend">${Object.keys(C).filter(k => g.by[k]).map(k => `<span><i style="background:${C[k]}"></i>${esc(BQ.Brain.NAME[k])} ${g.by[k]}</span>`).join('')}</div>`; },
    'ob-sel': () => { const G = BQ.Brain.graph, x = G.sel; if (!x) return `<p class="note">${obView === 'solar' ? 'Open a planet and tap one of its notes to read it here.' : 'Tap a light to read its note here.'}</p>`;
      const n = x.n, nb = G.neighbors(x), txt = obText(n.text).slice(0, 900);
      return `<div class="obsel"><button class="qclose" type="button" data-act="obSel" data-p="" aria-label="Close">×</button><div class="qh"><i class="obdot" style="background:${BQ.Brain.COL[x.g]}"></i>${esc(n.title)}</div><p class="qmeta">${esc(n.p)}.md · ${esc(BQ.Brain.NAME[x.g] || x.g)} ${kbStatusPill(n.status)}</p><p class="obtxt">${esc(txt)}${obText(n.text).length > 900 ? '…' : ''}</p>`
        + (nb.length ? `<h4>Linked notes (${nb.length})</h4><div class="oblinks">${nb.slice(0, 40).map(y => `<button type="button" data-act="obSel" data-p="${esc(y.p)}"><i style="background:${BQ.Brain.COL[y.g]}"></i>${esc(y.n.title)}</button>`).join('')}</div>` : '') + '</div>'; },
  },
  events: { obPer: b => { obPer = b.dataset.v; update(true); },
    autoOff: () => { BQ.Auto.setOff(true); update(true); }, autoOn: () => { BQ.Auto.setOff(false); update(true); },
    autoUndo: b => { BQ.Auto.undo(b.dataset.v); update(true); }, autoAllow: b => { BQ.Auto.allowAgain(b.dataset.v); update(true); },
    autoUndoAll: () => confirmBox('Undo every Autopilot change? They stay off for 7 days unless you allow them again.', () => { BQ.Auto.undoAll(); update(true); }),
    obSel: b => { const G = BQ.Brain.graph; if (!G.nodes.length) G.build(); G.select(b.dataset.p || null); update(true);
      if (obView === 'solar' && b.dataset.p && b.closest('.solp')) setTimeout(() => { const n = document.querySelector('.obsel'); if (n) n.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 60); },
    obView: b => { obView = b.dataset.v === 'map' ? 'map' : 'solar'; try { localStorage.setItem('bq.obView', obView); } catch (e) {} update(true); obMountStage(); } },
  onMount: root => { const G = BQ.Brain.graph; G.onSelect = () => update(true); obMountStage(root); },
  onLeave: () => { const G = BQ.Brain.graph; G.onSelect = null; G.unmount(); if (BQ.Solar) BQ.Solar.unmount(); },
});

page({ id: 'compare', title: 'Three-Environment Comparison',
  html: () => `<section class="hero"><div class="hd"><h1>Three-Environment Comparison</h1><p class="lede">All three engines side by side. Agreement is measured after discounting the data they share.</p></div></section>
  ${K.card('Live comparison', K.slot('cm-live'))}<div class="cols">${K.card('Alignment score', K.slot('cm-align'))}${K.card('Design differences', K.table(['Measurement', '5-minute', '15-minute', 'Day trading'], [['Forecast horizon', '5 min', '15 min', 'Multiple hours'], ['Main focus', 'Microstructure', 'Short-term trend', 'Intraday structure'], ['Momentum', 'Very short-term', 'Short-term', 'Multi-timeframe'], ['Volatility', 'Rapid changes', 'Rolling volatility', 'Intraday regimes'], ['Liquidity', 'Live order book', 'Broader order flow', 'Session liquidity'], ['Main agents', 'Microstructure', 'Momentum / trend', 'Multi-timeframe'], ['Model data', '1-minute + ticks', '5-minute bars', 'Agent outputs, 30m–4h'], ['Training window', 'last 5,000 minutes', 'last 5,000 5-min bars', 'own resolved forecasts'], ['Validation', 'walk-forward 70/30', 'walk-forward 70/30 + live audit', 'per-horizon 70/30 on ledger']], 'wrap'))}</div>
  <div class="cols">${K.card('Conflicts, regimes and differences', K.slot('cm-diff'))}${K.card('Signal correlation (shared data)', K.slot('cm-corr'))}</div>`,
  slots: {
    'cm-live': () => { const a = E.E5.cur, b = E.E15.cur, h = E.ED.hz[1], cm = X.cmp; const row = (i, nm, c, P, conf, sig, hz, reg) => [nm, hz, P ? { h: K.mini3(P) } : '—', cm ? { h: K.mini3(cm.envs[i].P) } : '—', c || '—', conf ?? '—', fin(sig) ? U.pct(sig, 3) : '—', reg || '—'];
      return K.table(['Environment', 'Horizon', 'Current window ▲·▼', 'Forward edge from now', 'Call', 'Conf', 'σ (horizon)', 'Regime'], [row(0, '5-Minute', a && a.call, a && !a.waiting ? a.P : null, a && a.conf, a && a.sig, '5 min', a && a.regime && regTxt(a.regime)), row(1, '15-Minute', b && b.call, b && !b.waiting ? b.P : null, b && b.conf, b && b.sig, '15 min', AG.sr15.out.reg), row(2, 'Day-Trading (1h)', E.ED.cur && E.ED.cur.assess, h && h.P, h && h.conf, h && h.sig, '1 hour', AG.dF.out.reg)]); },
    'cm-align': () => { const c = X.cmp; if (!c) return K.wait(); return `<div class="align big"><div class="score"><b>${c.score}</b><span>/100</span></div><div>${K.kv([['Weighted direction', c.dir > 0 ? 'Up' : c.dir < 0 ? 'Down' : 'Flat'], ['Raw agreement', U.pct(c.agree, 0)], ['Effective independent signals', c.nEff.toFixed(2) + ' of 3'], ['Correlation-adjusted evidence (z)', c.z.toFixed(2)], ['Samples for correlation', String(c.nHist)]])}</div></div><p class="note">Score = agreement × strength of the correlation-adjusted evidence, using each engine’s forward edge from now. Two engines reading the same minute bars do not count as two confirmations.</p>`; },
    'cm-diff': () => { const c = X.cmp; if (!c) return K.wait(); const [a, b, d] = c.envs, vr = c.volPerMin;
      return K.kv([['Directional conflicts', c.conflicts.length ? c.conflicts.map(([x, y]) => `${x.name} ${x.P[0] > x.P[2] ? 'UP' : 'DOWN'} vs ${y.name} ${y.P[0] > y.P[2] ? 'UP' : 'DOWN'}`).join('; ') : 'none'], ['Regimes', `5m ${regTxt(E.E5.cur && E.E5.cur.regime)} · 15m ${AG.sr15.out.reg || '—'} · day ${AG.dF.out.reg || '—'}`], ['Expected volatility per √minute', vr.map(v => U.bps(v, 1)).join(' · ')], ['Volatility term structure', vr[0] > vr[2] * 1.15 ? 'inverted — short-term stress' : vr[0] < vr[2] * 0.85 ? 'upward sloping — calm near term' : 'flat'], ['Confidence', `5m ${a.conf} · 15m ${b.conf} · day ${d.conf}`], ['Confidence spread', String(Math.max(a.conf, b.conf, d.conf) - Math.min(a.conf, b.conf, d.conf)) + ' points']]); },
    'cm-corr': () => { const c = X.cmp; if (!c) return K.wait(); const nm = ['5m', '15m', 'Day']; return K.table(['', ...nm], c.R.map((r, i) => [nm[i], ...r.map(v => v.toFixed(2))]), 'num') + `<p class="note">Correlation of the engines’ expected drifts (${c.nHist} samples, shrunk toward a prior when samples are few).</p>`; },
  },
});

/* Live Bitcoin Tracker */
page({ id: 'tracker', title: 'Live Bitcoin Tracker',
  html: () => `<section class="hero"><div class="hd"><h1>Live Bitcoin Tracker</h1><p class="lede">One shared feed for every engine: Crypto.com BTC_USD ticker, trades and order book, polled through your connector.</p></div>${K.slot('tk-top', 'tiles')}</section>
  <div class="cols"><div class="stackc">${K.card('Tick chart · last 15 minutes', K.fig('tk-tick', 260))}${K.card('Depth (±50 levels)', K.fig('tk-depth', 220))}</div><div class="stackc">${K.card('Order book', K.slot('tk-book'))}${K.card('Time & sales', K.slot('tk-tape'))}</div></div>
  ${K.card('Feed health', K.slot('tk-feed'))}`,
  slots: {
    'tk-top': () => { const t = M.t24 || {}, p = M.perp, bk = M.book; return [K.tile('BTC/USD last', U.usd(M.price), U.time(M.tickTs)), K.tile('Bid / ask', bk ? U.usd(bk.bids[0][0]) + ' / ' + U.usd(bk.asks[0][0]) : '—', bk ? 'spread ' + bk.sbps.toFixed(2) + ' bps' : ''), K.tile('24h change', U.spct(t.chg, 2), '', sgnCls(t.chg)), K.tile('24h high / low', U.usd(t.h, 0) + ' / ' + U.usd(t.l, 0)), K.tile('24h volume', U.num(t.v, 0) + ' BTC', '$' + U.compact(t.vq)), K.tile('Perpetual (BTCUSD-PERP)', p ? U.usd(p.last) : '—', p && fin(M.price) ? 'basis ' + U.sbps((p.last - M.price) / M.price, 1) : ''), K.tile('Open interest', p ? U.num(p.oi, 0) + ' BTC' : '—')].join(''); },
    'tk-book': () => { const bk = M.book; if (!bk) return K.wait('Waiting for the order book'); const n = 12, a = bk.asks.slice(0, n).reverse(), b = bk.bids.slice(0, n), mx = Math.max(...a.map(x => x[1]), ...b.map(x => x[1]));
      const row = (x, cls) => `<div class="lv ${cls}"><i style="width:${(x[1] / mx * 100).toFixed(1)}%"></i><span>${esc(U.num(x[0], 2))}</span><span>${esc(x[1].toFixed(4))}</span></div>`;
      return `<div class="ladder">${a.map(x => row(x, 'a')).join('')}<div class="mid">${esc(U.usd(bk.mid))} · spread ${esc(bk.sbps.toFixed(2))} bps · microprice ${esc(U.usd(bk.micro))}</div>${b.map(x => row(x, 'b')).join('')}</div>`; },
    'tk-tape': () => { const tr = M.trades.slice(-30).reverse(); if (!tr.length) return K.wait('Waiting for trades'); return `<div class="tape">${tr.map(t => `<div class="${t.s > 0 ? 'u' : 'd'}"><span>${esc(U.time(t.t))}</span><span>${esc(U.num(t.p, 2))}</span><span>${esc(t.q.toFixed(5))}</span><span>${t.s > 0 ? 'buy' : 'sell'}</span></div>`).join('')}</div>`; },
    'tk-feed': () => { const F = BQ.Feed; return K.table(['Stream', 'Tool', 'Every', 'Last OK', 'Status'], Object.entries(F.srcs).map(([k, s]) => [k, s.tool, (s.every / 1000).toFixed(1) + ' s', s.ok ? U.time(s.ok) : '—', s.err ? { v: s.err + ' (' + (s.fails || 0) + ')', c: 'd' } : { v: s.ok ? 'ok' : 'pending', c: s.ok ? 'u' : '' }])) + K.kv([['Connector state', F.state + (F.note ? ' — ' + F.note : '')], ['Average round-trip', F.lat ? Math.round(F.lat) + ' ms' : '—'], ['Calls / errors', F.calls + ' / ' + F.errs], ['Exchange clock offset', Math.round(U.clockOffset) + ' ms'], ['Trades captured', String(M.tradeSeen)], ['Possible trade gaps', String(M.tradeGaps)], ['Speed setting', BQ.cfg.speed],
      ['Headline feed (CoinGecko)', !NW.on() ? 'off (Settings)' : `${NW.state}${NW.state !== 'live' && NW.note ? ' — ' + NW.note : ''} · last OK ${NW.okAt ? U.time(NW.okAt) : '—'} · ${NW.calls} calls / ${NW.errs} errors`]]) + newsGate() + (F.log.length ? `<h4>Recent errors</h4>` + K.table(['Time', 'Stream', 'Code', 'Message'], F.log.slice(0, 6).map(l => [U.time(l.t), l.key || '', l.code, l.msg])) : ''); },
  },
  charts: {
    'tk-tick': { every: 1000, draw: (g, W, H) => { const t0 = U.now() - 15 * MIN, px = M.px.filter(p => p.t >= t0); Ch.lines(g, W, H, { xType: 'time', xFmt: U.time, xTickW: 110, series: [{ x: px.map(p => p.t), y: px.map(p => p.p), color: pal.c5, w: 1.4, fill: 'rgba(39,211,245,0.07)', label: 'last price' }], legend: false, empty: 'Collecting ticks…', yFmt: v => Math.round(v).toLocaleString('en-US') }); } },
    'tk-depth': { every: 3000, draw: (g, W, H) => Ch.depth(g, W, H, { book: M.book }) },
  },
});

/* AI Agent Center */
stash.agF = 'all';
page({ id: 'agents', title: 'AI Agent Center',
  html: () => `<section class="hero"><div class="hd"><h1>AI Agent Center</h1><p class="lede">Every specialized agent across the three environments. Each evaluates conditions independently; its readings are stored with every forecast so its own track record can be measured.</p></div>${K.slot('ag-f')}</section>${K.card('Agent memory', K.slot('ag-mem'), { sub: 'Each agent is scored on every resolved forecast, by market regime and trading session. Agents with a proven record in the current conditions count for more in agreement and confidence (×0.5 to ×1.5); the forecast models’ direction is unchanged.' })}${K.slot('ag-list', 'agents')}`,
  slots: { 'ag-mem': () => memPanel(), 'ag-f': () => K.seg('agF', [['all', 'All ' + Object.values(AG).length], ['5m', '5-Minute'], ['15m', '15-Minute'], ['day', 'Day-Trading']], stash.agF), 'ag-list': () => Object.values(AG).filter(a => stash.agF === 'all' || a.env === stash.agF).map(a => agentCard(a, true)).join('') },
  events: { agF: b => { stash.agF = b.dataset.v; update(true); } },
});

/* Options Analytics */
page({ id: 'options', title: 'Options Analytics',
  html: () => `<section class="hero"><div class="hd"><h1>Options Analytics</h1><p class="lede">A volatility surface implied by Bitcoin’s own realized return distribution (filtered historical simulation), smoothed with SABR, with a Dupire local-volatility surface. There are no market option quotes in this build, so these are statistical (physical-measure) volatilities, not exchange implied vols.</p></div></section>
  <div class="cols">${K.card('Statistical volatility surface · skew & term structure', K.fig('op-iv', 380, 'surface'), { sub: 'Mesh: SABR fit (β = 0.7). Dots: raw implied vols from the empirical distribution.' })}${K.card('Dupire local volatility', K.fig('op-lv', 380, 'surface'))}</div>
  <div class="cols">${K.card('Smiles by tenor', K.fig('op-smile', 280))}${K.card('SABR telemetry', K.slot('op-sabr'))}</div>
  ${K.card('Binary probability calculator', `<form class="calc" id="op-form"><label>Strike (USD)<input id="op-k" type="number" inputmode="decimal" step="any"></label><label>Minutes ahead<input id="op-m" type="number" inputmode="numeric" value="15" min="1" max="10080"></label></form>` + K.slot('op-bin'), { sub: 'Probability BTC/USD finishes above a strike — useful for prediction-market style contracts. Fair value shown in cents per $1 contract (no fees).' })}`,
  slots: {
    'op-sabr': () => { const o = X.opt(); if (!o || !o.ten.length) return K.wait('Building the surface from history…'); return K.table(['Tenor', 'Data', 'σ(T)', 'ATM vol', 'Skew (−1σ − +1σ)', 'α', 'ρ', 'ν', 'Fit RMSE'], o.ten.map(t => [t.k, t.src + ' bars · ' + Math.round(t.neff) + ' indep.' + (t.param ? ' → Student-t' : ''), U.pct(t.sigT, 2), U.pct(t.atm, 1), { v: U.pct(t.skew, 2), c: sgnCls(t.skew) }, t.sabr.alpha.toFixed(3), t.sabr.rho.toFixed(2), t.sabr.nu.toFixed(2), U.pct(t.sabr.rmse, 2)]), 'num') + `<p class="note">Vols annualized. Tenors with fewer than 25 independent windows fall back to a symmetric Student-t fit. Negative ρ / positive skew means downside moves have been larger than upside ones over this history.</p>`; },
    'op-bin': () => { const kEl = $('#op-k'), mEl = $('#op-m'); if (kEl && !kEl.value && fin(M.price)) kEl.value = Math.round(M.price / 100) * 100; const K0 = +(kEl && kEl.value), m = +(mEl && mEl.value) || 15, r = X.binary(K0, m); if (!r) return K.wait('Enter a strike');
      const p = fin(r.emp) ? r.emp : r.par; return `<div class="binres"><div><span>P(above ${esc(U.usd(K0, 0))} in ${esc(String(m))} min)</span><b>${esc(U.pct(p, 1))}</b><small>fair value ≈ ${esc((p * 100).toFixed(1))}¢ YES / ${esc(((1 - p) * 100).toFixed(1))}¢ NO</small></div>${K.kv([['Empirical (FHS)', U.pct(r.emp, 1) + ' · ' + r.n + ' samples'], ['Student-t model', U.pct(r.par, 1)], ['σ over horizon', U.pct(r.sig, 2)], ['Strike distance', U.sbps(r.k, 0) + ' (' + (r.k / r.sig).toFixed(2) + 'σ)'], ['Nearest tenor used', r.tenor]])}</div>`; },
  },
  charts: {
    'op-iv': { every: 60000, draw: (g, W, H, i) => { const o = X.opt(); if (!o || !o.surf) return Ch.empty(g, W, H, (o && o.note) || 'Building the surface…'); const pts = []; o.ten.forEach((t, j) => t.ks.forEach((k, q) => pts.push({ x: (k / t.sigT + 2) / 4, y: j / (o.ten.length - 1), z: t.ivs[q] }))); Ch.surface(g, W, H, { z: o.surf, cmap: 'viridis', points: pts.filter(p => p.x >= 0 && p.x <= 1), xLabels: o.xs.map((x, k) => (k % 4 === 0 ? x.toFixed(0) + 'σ' : '')), xTitle: 'Moneyness', yLabels: o.ten.map(t => t.k), yTitle: 'Tenor', zTitle: 'Vol (annualized)', zFmt: v => U.pct(v, 0) }, i); } },
    'op-lv': { every: 60000, draw: (g, W, H, i) => { const o = X.opt(); if (!o || !o.lv) return Ch.empty(g, W, H, 'Building…'); Ch.surface(g, W, H, { z: o.lv, cmap: 'turbo', xLabels: o.xs.map((x, k) => (k % 4 === 0 ? x.toFixed(0) + 'σ' : '')), xTitle: 'Moneyness', yLabels: o.ten.map(t => t.k), yTitle: 'Tenor', zTitle: 'Local vol', zFmt: v => U.pct(v, 0) }, i); } },
    'op-smile': { every: 60000, draw: (g, W, H) => { const o = X.opt(); if (!o || !o.ten.length) return Ch.empty(g, W, H, 'Building…'); const cols = [pal.c5, pal.c15, pal.cd, pal.gold, '#ff7ab6', '#7dd3fc']; Ch.lines(g, W, H, { xLabel: 'Strike distance (σ of tenor)', yFmt: v => U.pct(v, 0), series: o.ten.map((t, j) => ({ x: t.ks.map(k => k / t.sigT), y: t.ivs, color: cols[j % cols.length], label: t.k, mark: true })) }); } },
  },
  onInput: () => update(true),
});

/* Volatility Intelligence */
page({ id: 'vol', title: 'Volatility Intelligence',
  html: () => `<section class="hero"><div class="hd"><h1>Volatility Intelligence</h1><p class="lede">Range-based estimators, GARCH(1,1), realized-volatility cone, jumps and intraday seasonality.</p></div>${K.slot('vo-top', 'tiles')}</section>
  <div class="cols">${K.card('Estimators (annualized)', K.slot('vo-est'))}${K.card('GARCH(1,1) + Wilder ATR volatility envelope', K.fig('vo-env', 300), { sub: '95% cone of cumulative return over the next 24 hours (30-minute steps) vs ±2×ATR√t.' })}</div>
  <div class="cols">${K.card('Realized volatility cone', K.fig('vo-cone', 280), { sub: 'Bands: 10–90% and 25–75% of past realized vol at each horizon. Dot: current EWMA estimate.' })}${K.card('Intraday volatility seasonality', K.fig('vo-seas', 280), { sub: 'Relative absolute return by 30-minute bucket of the UTC day (local times shown).' })}</div>`,
  slots: {
    'vo-top': () => { const v = X.vol(), f = AG.dF.out, sr = AG.sr15.out; return [K.tile('Regime', f.reg || '—'), K.tile('GARCH now', U.pct(f.ann, 1), 'annualized'), K.tile('Long-run', U.pct(f.lr, 1)), K.tile('Persistence α+β', f.g ? f.g.persist.toFixed(3) : '—', f.g && isFinite(f.g.halfLife) ? 'half-life ' + (f.g.halfLife / 2).toFixed(1) + ' h' : ''), K.tile('Jump share (5m)', U.pct(v.jumpShare, 1), 'RV minus bipower'), K.tile('HMM volatile state', U.pct(sr.pv, 0)), K.tile('5-min σ', U.pct(AG.v5.out.sig, 3), AG.v5.out.reg || '')].join(''); },
    'vo-est': () => K.table(['Estimator', 'Annualized vol'], X.vol().est.map(([k, v]) => [k, U.pct(v, 1)]), 'num'),
  },
  charts: {
    'vo-env': { every: 30000, draw: (g, W, H) => { const e = X.vol().env; if (!e) return Ch.empty(g, W, H, 'Fitting GARCH on 30-minute returns…'); const x = e.map(r => r.i * 0.5); Ch.lines(g, W, H, { xLabel: 'Hours ahead', yFmt: v => U.pct(v, 1), series: [{ x, y: e.map(r => r.g), y2: e.map(r => -r.g), fill: 'rgba(124,92,255,0.25)', label: 'GARCH 95% cone' }, { x, y: e.map(r => r.a), color: pal.gold, label: '+2 ATR√t' }, { x, y: e.map(r => -r.a), color: pal.gold, label: '' }, { x, y: e.map(r => r.g), color: '#9d7bff', w: 1.2 }, { x, y: e.map(r => -r.g), color: '#9d7bff', w: 1.2 }], refs: [{ y: 0, color: pal.axis, dash: [2, 3] }] }); } },
    'vo-cone': { every: 30000, draw: (g, W, H) => { const c = X.vol().cone.filter(x => x.n > 5); if (!c.length) return Ch.empty(g, W, H, 'Needs history'); const x = c.map((_, i) => i); Ch.lines(g, W, H, { xTicks: x, xFmt: v => (c[Math.round(v)] ? c[Math.round(v)].lbl : ''), yFmt: v => U.pct(v, 0), series: [{ x, y: c.map(k => k.q[4]), y2: c.map(k => k.q[0]), fill: 'rgba(39,211,245,0.12)', label: '10–90%' }, { x, y: c.map(k => k.q[3]), y2: c.map(k => k.q[1]), fill: 'rgba(39,211,245,0.22)', label: '25–75%' }, { x, y: c.map(k => k.q[2]), color: pal.c5, label: 'median' }, { x, y: c.map(k => k.now), color: pal.gold, dots: true, label: 'now' }] }); } },
    'vo-seas': { every: 60000, draw: (g, W, H) => { const c = E.ED.cur && E.ED.cur.c; if (!c) return Ch.empty(g, W, H); const s = E.sessionStats(c), d0 = U.floorT(U.now(), DAY); Ch.bars(g, W, H, { vals: s.season, cmap: 'turbo', cmapBy: 'value', labels: s.season.map((_, k) => (k % 8 === 0 ? U.hm(d0 + k * 30 * MIN) : '')), hl: Math.floor((U.now() - d0) / (30 * MIN)), yFmt: v => v.toFixed(1) + '×' }); } },
  },
});

/* Liquidity Analytics */
page({ id: 'liq', title: 'Liquidity Analytics',
  html: () => `<section class="hero"><div class="hd"><h1>Liquidity Analytics</h1><p class="lede">When and where liquidity sits: the intraday liquidity thermal map, order-book depth, price impact (Kyle’s λ) and trade-arrival excitation (Hawkes).</p></div>${K.slot('lq-top', 'tiles')}</section>
  ${K.card('Intraday liquidity thermal map', K.fig('lq-thermal', 300), { sub: 'Average relative volume by 30-minute bucket of the UTC day, local times shown. Dashed lines: average time of the day’s high and low.' })}
  <div class="cols">${K.card('Kyle’s λ & Hawkes excitation', K.fig('lq-kh', 300), { sub: 'λ: price impact in bps per $1M net buying (10-second buckets, 3-minute rolling OLS). Fill: Hawkes intensity of trade arrivals (events/sec).' })}${K.card('Order-book imbalance & spread · 30 min', K.fig('lq-imb', 300))}</div>
  <div class="cols">${K.card('Depth', K.fig('lq-depth', 240))}${K.card('Liquidity metrics', K.slot('lq-m'))}</div>`,
  slots: {
    'lq-top': () => { const l = X.liq(), bk = M.book, hk = l.hk; return [K.tile('Spread', bk ? bk.sbps.toFixed(2) + ' bps' : '—'), K.tile('Depth ±10 bps', bk ? (bk.d10b + bk.d10a).toFixed(2) + ' BTC' : '—'), K.tile('VPIN', fin(l.vpin) ? l.vpin.toFixed(2) : '—', 'flow toxicity'), K.tile('Hawkes branching', hk ? hk.n.toFixed(2) : '—', hk ? 'intensity ' + hk.ratio.toFixed(2) + '× base' : ''), K.tile('Amihud illiquidity', fin(l.amihud) ? l.amihud.toFixed(2) : '—', 'bps per $1M (1m)'), K.tile('Roll spread', fin(l.rollBps) ? l.rollBps.toFixed(2) + ' bps' : '—')].join(''); },
    'lq-m': () => { const l = X.liq(), s = l.st; return K.kv([['Days in liquidity map', s ? String(s.days) : '—'], ['Average time of day high', s && fin(s.hod) ? U.hm(U.floorT(U.now(), DAY) + s.hod * MIN) + ' local (' + Math.round(s.hod) + ' min after UTC open)' : '—'], ['Average time of day low', s && fin(s.lod) ? U.hm(U.floorT(U.now(), DAY) + s.lod * MIN) + ' local (' + Math.round(s.lod) + ' min)' : '—'], ['Bid depth ±25 bps', M.book ? M.book.d25b.toFixed(2) + ' BTC' : '—'], ['Ask depth ±25 bps', M.book ? M.book.d25a.toFixed(2) + ' BTC' : '—'], ['Microprice vs mid', M.book ? U.usd(M.book.micro - M.book.mid) : '—']]) + `<p class="note">The thermal map deepens as Lodestar archives more 1-minute history (now ${S.histDays().toFixed(2)} days of 1-minute data; hourly history fills older days).</p>`; },
  },
  charts: {
    'lq-thermal': { every: 60000, draw: (g, W, H) => { const s = X.liq().st; if (!s) return Ch.empty(g, W, H, 'Loading day-trading context…'); const d0 = U.floorT(U.now(), DAY); Ch.bars(g, W, H, { vals: s.relVol, cmap: 'plasma', labels: s.relVol.map((_, k) => (k % 6 === 0 ? U.hm(d0 + k * 30 * MIN) : '')), legendTop: true, refsX: [{ i: fin(s.hod) ? s.hod / 30 : NaN, color: pal.cd, label: 'Avg HOD time' }, { i: fin(s.lod) ? s.lod / 30 : NaN, color: pal.dn, label: 'Avg LOD time' }], yFmt: v => v.toFixed(1) + '×', hl: Math.floor((U.now() - d0) / (30 * MIN)) }); } },
    'lq-kh': { every: 15000, draw: (g, W, H) => { const l = X.liq(), k = l.kyle, hk = l.hk; if (!k && !hk) return Ch.empty(g, W, H, 'Needs a few minutes of trades…'); const ser = []; if (hk) ser.push({ x: hk.grid, y: hk.lam, axis: 'R', color: 'rgba(255,77,106,0.9)', fill: 'rgba(170,30,90,0.35)', label: 'Hawkes λ(t)' }); if (k) ser.push({ x: k.map(r => r.t), y: k.map(r => r.lam), color: '#3ee6d0', w: 1.6, label: 'Kyle’s λ' }); Ch.lines(g, W, H, { xType: 'time', series: ser, yFmt: v => v.toFixed(2), yFmtR: v => v.toFixed(1) }); } },
    'lq-imb': { every: 5000, draw: (g, W, H) => { const bh = M.bookHist.filter(b => b.t > U.now() - 30 * MIN); Ch.lines(g, W, H, { xType: 'time', empty: 'Waiting for book snapshots…', series: [{ x: bh.map(b => b.t), y: bh.map(b => b.imbW), color: pal.c5, label: 'weighted imbalance' }, { x: bh.map(b => b.t), y: bh.map(b => b.sbps), axis: 'R', color: pal.gold, w: 1, label: 'spread (bps)' }], refs: [{ y: 0, color: pal.axis }], yFmt: v => (v * 100).toFixed(0) + '%' }); } },
    'lq-depth': { every: 3000, draw: (g, W, H) => Ch.depth(g, W, H, { book: M.book }) },
  },
});

/* Market Structure */
stash.msTF = '1h';
page({ id: 'structure', title: 'Market Structure',
  html: () => `<section class="hero"><div class="hd"><h1>Market Structure</h1><p class="lede">Swing highs and lows, breaks of structure, supply and demand zones, sessions and deviation bands.</p></div>${K.slot('ms-top', 'tiles')}</section>
  ${K.card('Structure map', K.slot('ms-tf') + K.fig('ms-chart', 400), { sub: 'Nearest two resistance (red, supply) and support (green, demand) zones; grey when price is inside one. ▲▼ swing points; labels mark breaks of structure (BOS) and changes of character (CHoCH).' })}
  <div class="cols">${K.card('Zones', K.slot('ms-zones'))}${K.card('Volume profile · 24h', K.fig('ms-vp', 320))}</div>`,
  slots: {
    'ms-top': () => { const a = AG.dA.out, s = a.struct, e = s && s.events.length ? s.events[s.events.length - 1] : null; return [K.tile('Structure (1h)', s ? s.shape : '—'), K.tile('Last break', e ? e.type + (e.dir > 0 ? ' ▲' : ' ▼') : '—', e ? U.date(e.t) + ' ' + U.hm(e.t) + ' at ' + U.usd(e.level, 0) : ''), K.tile('Trend', a.lbl || '—', fin(a.adx) ? 'ADX ' + a.adx.toFixed(0) : ''), K.tile('Session', U.sessionAt(U.now()).name, 'ends ' + U.hm(U.sessionAt(U.now()).t1))].join(''); },
    'ms-tf': () => K.seg('msTF', [['15m', '15m'], ['1h', '1h'], ['4h', '4h']], stash.msTF),
    'ms-zones': () => { const z = AG.dE.out.zones || []; return K.table(['Zone', 'Kind', 'Touches', 'Built from', 'Distance'], z.slice(0, 10).map(x => [U.usd(x.lo, 0) + ' – ' + U.usd(x.hi, 0), { v: x.kind === 'R' ? 'Resistance' : x.kind === 'S' ? 'Support' : 'At price', c: x.kind === 'R' ? 'd' : x.kind === 'S' ? 'u' : '' }, String(x.touches), x.src, U.spct((x.mid - M.price) / M.price, 2)])); },
  },
  charts: {
    'ms-chart': { every: 5000, draw: (g, W, H, i) => { const tf = stash.msTF, b = S.bars(tf), ms = S.TFMIN[tf] * MIN; if (b.length < 10) return Ch.empty(g, W, H); const n = Math.min(b.length, tf === '15m' ? 96 : 120), pv = Q.pivots(b, tf === '4h' ? 2 : 3, tf === '4h' ? 2 : 3), str = Q.structure(b, pv), z = AG.dE.out.zones || [], i0 = b.length - n;
      const marks = pv.highs.filter(p => p.i >= i0).map(p => ({ t: p.t, p: p.p, color: pal.dn, up: false })).concat(pv.lows.filter(p => p.i >= i0).map(p => ({ t: p.t, p: p.p, color: pal.up, up: true }))).concat(str.events.filter(e => e.i >= i0).map(e => ({ t: e.t, p: e.level, color: e.dir > 0 ? pal.up : pal.dn, up: e.dir < 0, text: e.type })));
      const vw = dayVwapSeries(b); Ch.candles(g, W, H, { bars: b, n, dt: ms, live: M.price, marks, shades: tf === '4h' ? [] : sessShades(b[i0].t, b[b.length - 1].t + ms), zones: pickZones(z).map(x => ({ lo: x.lo, hi: x.hi, color: x.kind === 'R' ? 'rgba(200,40,50,0.30)' : x.kind === 'S' ? 'rgba(30,170,70,0.28)' : 'rgba(180,190,205,0.16)', edge: x.kind === 'R' ? 'rgba(255,77,106,0.6)' : x.kind === 'S' ? 'rgba(32,212,154,0.55)' : 'rgba(200,210,225,0.3)' })), overlays: [{ v: vw, color: pal.gold, w: 1.2, dash: [4, 3] }], upCol: '#5aa9ff', dnCol: '#ff5a6e', dateAxis: tf !== '15m' }, i); } },
    'ms-vp': { every: 10000, draw: (g, W, H) => Ch.profile(g, W, H, { vp: AG.dC.out.vp24, price: M.price }) },
  },
  events: { msTF: b => { stash.msTF = b.dataset.v; update(true); } },
});

/* Quantitative Models */
page({ id: 'models', title: 'Quantitative Models',
  html: () => `<section class="hero"><div class="hd"><h1>Quantitative Models</h1><p class="lede">Rolling Hurst surface, multifractal spectrum, optimal-transport regime flow, stochastic densities and regime probabilities — all from live BTC data.</p></div>${K.slot('qm-top', 'tiles')}</section>
  <div class="cols">${K.card('Rolling Hurst exponent surface', K.fig('qm-hurst', 400, 'surface'), { sub: 'H by time (bars) and rolling window size. Above 0.5: persistent; below 0.5: mean-reverting.' })}${K.card('Optimal transport · Wasserstein-2 geodesic flow', K.fig('qm-ot', 400), { sub: 'Displacement interpolation from the baseline return distribution (teal) to the recent one (gold), in baseline σ units.' })}</div>
  <div class="cols">${K.card('MF-DFA singularity spectrum f(α)', K.fig('qm-mf', 300), { sub: 'Wider spectra = more multifractal (intermittent) volatility. Dot marks the peak (α₀).' })}${K.card('Fokker–Planck forward density', K.fig('qm-fp', 300, 'surface'))}</div>
  <div class="cols">${K.card('HMM regime probability (5-minute returns)', K.fig('qm-hmm', 260))}${K.card('Variance-ratio profile & autocorrelation (1-minute)', K.fig('qm-vr', 260))}</div>`,
  slots: {
    'qm-top': () => { const m = X.models(), ot = m.ot, hs = m.hs, last = hs ? hs.z.map(r => r[r.length - 1]).filter(fin) : []; return [K.tile('Hurst surface', hs ? hs.src + ' data' : 'collecting', hs ? 'latest H ' + Q.mean(last).toFixed(3) : `${m.n1} 1m / ${m.n5s} 5s returns`), K.tile('W₂ distance', ot && fin(ot.w2) ? ot.w2.toFixed(2) + 'σ' : '—', ot && X.w2hist.length > 5 ? U.pct(Q.pctRank(X.w2hist.map(x => x.v), ot.w2), 0) + ' percentile' : ''), K.tile('Recent vs baseline σ', ot ? ot.volRatio.toFixed(2) + '×' : '—', ot ? 'mean shift ' + U.sgn(ot.meanShift, 2) + 'σ' : ''), K.tile('Multifractal width', m.mf.length && fin(m.mf[0].width) ? m.mf.map(s => s.width.toFixed(2)).join(' / ') : '—', m.mf.map(s => s.lbl.split(' ')[0]).join(' / '))].join(''); },
  },
  charts: {
    'qm-hurst': { every: 30000, draw: (g, W, H, i) => { const hs = X.models().hs; if (!hs) return Ch.empty(g, W, H, `Building the Hurst surface from live 5-second returns — ready in about ${X.models().eta} min (or immediately once 150+ one-minute bars are archived).`); Ch.surface(g, W, H, { z: hs.z, cmap: 'turbo', zMin: 0.3, zMax: 0.75, xLabels: hs.ts.map((t, k) => (k % 10 === 0 ? String(k) : '')), xTitle: 'Time (bars, ' + hs.src + ')', yLabels: hs.windows.map((w, k) => (k % 2 === 0 ? String(w) : '')), yTitle: 'Rolling window', zTitle: 'Hurst exponent (H)', zFmt: v => v.toFixed(2) }, i); } },
    'qm-ot': { every: 30000, draw: (g, W, H) => { const ot = X.models().ot; if (!ot) return Ch.empty(g, W, H, 'Needs more return history'); const cols = ['#2fe0c4', '#7fc8ff', '#c77dff', '#ff5fa2', '#f5c542'], lbl = ['μ₀ baseline', 't = 0.25', 't = 0.50', 't = 0.75', 'μ₁ recent']; Ch.lines(g, W, H, { xLabel: 'Standardized return (baseline σ)', yFmt: v => v.toFixed(2), series: ot.dens.map((d, k) => ({ x: ot.grid, y: d, color: cols[k], w: k === 0 || k === 4 ? 2.2 : 1.3, dash: k === 0 || k === 4 ? [] : [5, 4], fill: k === 0 ? 'rgba(47,224,196,0.10)' : k === 4 ? 'rgba(245,197,66,0.12)' : null, label: lbl[k] })), refs: [{ y: 0, color: 'rgba(0,0,0,0)', label: 'W₂ = ' + (fin(ot.w2) ? ot.w2.toFixed(2) : '—') + 'σ  (' + ot.lbl + ')' }], tight: true }); } },
    'qm-mf': { every: 30000, draw: (g, W, H) => { const mf = X.models().mf.filter(s => s.alpha); if (!mf.length) return Ch.empty(g, W, H, `Collecting returns for the multifractal spectrum — ready in about ${X.models().etaMf} min.`); const cols = ['#5ab8ff', '#b35cff']; const ser = []; mf.forEach((s, k) => { ser.push({ x: s.alpha, y: s.f, color: cols[k], label: s.lbl }); const pk = s.f.indexOf(Math.max(...s.f)); ser.push({ x: [s.alpha[pk]], y: [s.f[pk]], color: pal.gold, dots: true }); }); Ch.lines(g, W, H, { xLabel: 'Hölder exponent α', series: ser, yFmt: v => v.toFixed(2) }); } },
    'qm-fp': { every: 30000, draw: (g, W, H, i) => { const fp = E.ED.fp; if (!fp) return Ch.empty(g, W, H, 'Computing…'); Ch.surface(g, W, H, { z: fp.z, cmap: 'inferno', xLabels: fp.xs.map((x, k) => (k % 10 === 0 ? x.toFixed(0) : '')), xTitle: 'Excursion (×ATR)', yLabels: fp.ts.map((t, k) => (k % Math.max(1, Math.floor(fp.ts.length / 4)) === 0 ? (t / 60).toFixed(1) + 'h' : '')), yTitle: 'Hours ahead', zTitle: 'p(x, t)', zFmt: v => v.toFixed(2) }, i); } },
    'qm-hmm': { every: 30000, draw: (g, W, H) => { const h = X.models().hmm; if (!h) return Ch.empty(g, W, H, 'Needs 60 five-minute returns'); const gm = h.hm.gamma.slice(-h.t.length); Ch.lines(g, W, H, { xType: 'time', yMin: 0, yMax: 1, yFmt: v => U.pct(v, 0), series: [{ x: h.t, y: gm.map(x => x[1]), color: pal.dn, fill: 'rgba(255,77,106,0.18)', label: 'P(volatile state)' }], refs: [{ y: 0.5, color: pal.axis }] }); } },
    'qm-vr': { every: 30000, draw: (g, W, H) => { const m = X.models(); if (!m.vrp.length) return Ch.empty(g, W, H, 'Needs 60 one-minute returns'); const ser = [{ x: m.vrp.map(v => v.q), y: m.vrp.map(v => v.vr), color: pal.c5, mark: true, label: 'VR(q)' }]; if (m.acf) ser.push({ x: m.acf.r.map((_, k) => k + 1), y: m.acf.r.map(v => 1 + v * 2), color: pal.c15, w: 1, dash: [3, 3], label: 'ACF ×2 (shifted)' }); Ch.lines(g, W, H, { xLabel: 'Aggregation q (minutes) / lag', series: ser, refs: [{ y: 1, color: pal.axis, label: 'random walk' }] }); } },
  },
});

/* Performance & Backtesting */
stash.bt = null; stash.btBusy = null;
page({ id: 'perf', title: 'Performance & Backtesting',
  html: () => `<section class="hero"><div class="hd"><h1>Performance &amp; Backtesting</h1><p class="lede">Three separate performance databases. Environments are ranked by out-of-sample proper scores and sample size, never by raw hit rate.</p></div>${K.slot('pf-note')}</section>
  ${K.slot('pf-master', 'envcards')}
  <div class="grid3">${K.card('5-minute calibration', K.fig('pf-c5', 230))}${K.card('15-minute calibration', K.fig('pf-c15', 230))}${K.card('Day-trading calibration', K.fig('pf-cd', 230))}</div>
  <div class="cols">${K.card('Cumulative skill vs no-edge baseline', K.fig('pf-roll', 260))}${K.card('Skill by market regime & revision quality', K.slot('pf-reg'))}</div>
  ${K.card('Walk-forward backtest', `<div class="btns">${['5m', '15m', 'day'].map(e => `<button class="btn" type="button" data-act="bt" data-env="${e}">Backtest ${e === 'day' ? 'day (1h)' : e}</button>`).join('')}</div>` + K.slot('pf-bt') + K.fig('pf-bteq', 220), { sub: 'Re-fits the environment’s ridge model hourly on data strictly before each test window, then scores every window it never saw. Uses candle data only (live order-book features are unavailable historically).' })}
  <div class="cols">${K.card('Paper trading equity', K.fig('pf-eq', 240), { sub: 'Automatic paper trades from each environment’s scored forecasts. Simulated only.' })}${K.card('Manual paper trades', K.slot('pf-man'))}</div>`,
  slots: {
    'pf-note': () => `<p class="lede">${esc(X.master().note)}</p>`,
    'pf-master': () => X.master().st.map(s => `<div class="envcard e${s.env}"><header><b>${esc(ENVN[s.env])}</b><span class="verdict ${s.z > 2 ? 'good' : s.z < -2 ? 'bad' : ''}">${esc(s.verdict)}</span></header>${K.kv(s.n ? [['Resolved', String(s.n)], ['Skill vs baseline', U.pct(s.skill0, 2), sgnCls(s.skill0)], ['Brier skill (climatology)', U.pct(s.bss, 2), sgnCls(s.bss)], ['Brier / log loss', s.brier.toFixed(4) + ' / ' + s.ll.toFixed(4)], ['Direction accuracy', fin(s.dirAcc) ? U.pct(s.dirAcc, 1) + ' (CI ' + U.pct(s.dirCI[0], 0) + '–' + U.pct(s.dirCI[1], 0) + ')' : '—'], ['Calibration error', U.pct(s.ece, 1)], ['Forecast revisions tracked', String((s.revs || []).slice(1).reduce((a, r) => a + r.n, 0))], ['Paper P&L', s.paper.n ? U.usd(s.paper.pnl) + ' (' + s.paper.n + ')' : '—', sgnCls(s.paper.pnl)]] : [['Resolved', '0'], ['Status', 'collecting out-of-sample forecasts']])}</div>`).join(''),
    'pf-reg': () => { const envs = ['5m', '15m', 'day'], ss = envs.map(st), names = [['T', 'Trending'], ['R', 'Mean-reverting'], ['N', 'Random walk'], ['H', 'High volatility'], ['M', 'Normal volatility'], ['L', 'Low volatility']];
      const cell = (s, k) => { const r = (s.byReg || []).find(x => x.k === k); return r ? { v: U.pct(r.skill, 1) + ' (' + r.n + ')', c: sgnCls(r.skill) } : '—'; };
      const rv = k => ['5m', '15m'].map(e => { const r = (st(e).revs || []).find(x => x.k === k); return r ? r.br.toFixed(4) + ' (' + r.n + ')' : '—'; });
      return K.table(['Regime at issue', '5-minute', '15-minute', 'Day'], names.map(([k, n]) => [n, ...ss.map(s => cell(s, k))])) + '<h4>Forecast revisions — Brier score by time elapsed (lower is better)</h4>' + K.table(['Checkpoint', '5-minute', '15-minute'], [[0, 'Opening'], [25, '25% elapsed'], [50, '50% elapsed'], [75, '75% elapsed']].map(([k, l]) => [l, ...rv(k)])); },
    'pf-bt': () => { if (stash.btBusy) return K.wait('Running ' + stash.btBusy.env + ' backtest… ' + U.pct(stash.btBusy.p, 0)); const r = stash.bt; if (!r) return `<p class="note">Choose an environment to run a walk-forward test on the history currently loaded (${S.histDays().toFixed(2)} days of 1-minute bars).</p>`; if (!r.brier) return `<p class="note">${esc(r.note)}</p>`;
      return K.kv([['Environment', r.env], ['Test windows', String(r.n) + ' (from ' + r.rows + ' feature rows)'], ['Span', r.span ? U.date(r.span[0]) + ' ' + U.hm(r.span[0]) + ' → ' + U.date(r.span[1]) + ' ' + U.hm(r.span[1]) : '—'], ['Skill vs no-edge baseline', U.pct(r.skill0, 2) + ' (z ' + r.z.toFixed(2) + ')', sgnCls(r.skill0)], ['Brier / log loss', r.brier.toFixed(4) + ' / ' + r.ll.toFixed(4)], ['Direction accuracy', U.pct(r.dirAcc, 1) + ' (CI ' + U.pct(r.dirCI[0], 0) + '–' + U.pct(r.dirCI[1], 0) + ')'], ['Paper trades / P&L', r.paper.trades + ' / ' + U.usd(r.paper.pnl), sgnCls(r.paper.pnl)], ['Max drawdown', U.usd(r.paper.dd)]]) + (r.note ? `<p class="note">${esc(r.note)}</p>` : ''); },
    'pf-man': () => { const tr = [...BQ.Paper.manual.values()].sort((a, b) => b.t - a.t).slice(0, 15); const done = tr.filter(t => t.st === 'done'); return K.kv([['Manual trades', String(BQ.Paper.manual.size)], ['Settled P&L', U.usd(Q.sum(done.map(t => t.pnl)))]]) + K.table(['Opened', 'Env', 'Side', 'Entry', 'Exit', 'P&L'], tr.map(t => [U.date(t.t) + ' ' + U.time(t.t), t.env, { v: t.sd > 0 ? 'UP' : 'DOWN', c: t.sd > 0 ? 'u' : 'd' }, U.usd(t.entry, 0), t.st === 'done' ? U.usd(t.exit, 0) : 'open', t.st === 'done' ? { v: U.usd(t.pnl), c: sgnCls(t.pnl) } : '—'])); },
  },
  charts: {
    'pf-c5': { every: 6000, draw: calDraw('5m', pal.c5) }, 'pf-c15': { every: 6000, draw: calDraw('15m', pal.c15) }, 'pf-cd': { every: 6000, draw: calDraw('day', pal.cd) },
    'pf-roll': { every: 6000, draw: (g, W, H) => { const ser = [['5m', pal.c5], ['15m', pal.c15], ['day', pal.cd]].map(([e, c]) => { const r = st(e).roll || []; return { x: r.map(p => p.t), y: r.map(p => p.v), color: c, label: e }; }); Ch.lines(g, W, H, { xType: 'time', xFmt: v => U.date(v) + ' ' + U.hm(v), series: ser, refs: [{ y: 0, color: pal.axis, label: 'no skill' }], yFmt: v => U.pct(v, 1), empty: 'No resolved forecasts yet' }); } },
    'pf-bteq': { every: 3000, draw: (g, W, H) => { const r = stash.bt; if (!r || !r.paper) return Ch.empty(g, W, H, 'Backtest equity curve appears here'); Ch.lines(g, W, H, { xType: 'time', xFmt: v => U.date(v) + ' ' + U.hm(v), series: [{ x: r.paper.curve.map(p => p.t), y: r.paper.curve.map(p => p.v), color: pal.gold, fill: 'rgba(245,197,66,0.1)', label: 'paper equity ($)' }], refs: [{ y: 0, color: pal.axis }], yFmt: v => '$' + Math.round(v) }); } },
    'pf-eq': { every: 6000, draw: (g, W, H) => { const ser = [['5m', pal.c5], ['15m', pal.c15], ['day', pal.cd]].map(([e, c]) => { const r = (st(e).paper || {}).curve || []; return { x: r.map(p => p.t), y: r.map(p => p.v), color: c, label: e, step: true }; }); Ch.lines(g, W, H, { xType: 'time', xFmt: v => U.date(v) + ' ' + U.hm(v), series: ser, refs: [{ y: 0, color: pal.axis }], yFmt: v => '$' + Math.round(v), empty: 'No paper trades yet' }); } },
  },
  events: { bt: async b => { if (stash.btBusy) return; const env = b.dataset.env; stash.btBusy = { env, p: 0 }; update(true); try { stash.bt = await X.backtest(env, p => { stash.btBusy.p = p; }); } catch (e) { stash.bt = { note: 'Backtest failed: ' + e.message }; } stash.btBusy = null; update(true); } },
});

/* ---------- Main Menu and Asset Overview (asset.js): Crypto (BTC, ETH, SOL) and Stocks (search + trending) ---------- */
const WHY = { ticker: 'ticker', name: 'name', 'also known as': 'also known as', 'close spelling': 'did you mean' };
const suggChips = (L, lead) => L.length ? `<div class="sugg">${lead ? `<span>${esc(lead)}</span>` : ''}${L.map(x => `<button type="button" data-act="pickStock" data-v="${esc(x.sym)}" data-n="${esc(x.name)}"><b>${esc(x.sym)}</b> ${esc(x.name)}<i>${esc(WHY[x.why] || '')}</i></button>`).join('')}</div>` : '';
const AM = { typed: '', tab: (() => { try { return localStorage.getItem('bq.menuTab') || 'crypto'; } catch (e) { return 'crypto'; } })() };
const fmtPx = (v, dp) => U.fin(v) ? '$' + v.toLocaleString('en-US', { minimumFractionDigits: dp == null ? (v < 10 ? 4 : 2) : dp, maximumFractionDigits: dp == null ? (v < 10 ? 4 : 2) : dp }) : '—';
const tvUrl = () => { const A = BQ.Asset, c = A.cur; return 'https://www.tradingview.com/chart/?symbol=' + encodeURIComponent(c.kind === 'crypto' ? 'COINBASE:' + c.sym + 'USD' : (/^(NASDAQ|NYSE|AMEX|NYSE ARCA)$/i.test(c.exch || '') ? c.exch.replace(' ', '').toUpperCase() + ':' : '') + c.sym); };
const assetBar = () => { const A = BQ.Asset; if (!A) return ''; const t = A.tick(), px = A.price(), ch = A.isBTC() ? (BQ.M.t24 ? BQ.M.t24.chg : null) : t ? t.chg : null;
  return `<div class="abar"><span>Showing</span><b>${esc(A.label())}</b><em>${esc(A.cur.name || '')}</em>${A.isStock() ? `<i class="${A.marketOpen() ? 'u' : ''}">${A.marketOpen() ? 'market open' : 'market closed'}</i>` : ''}<a href="#menu">Change</a><a href="#asset">Overview</a><a href="${tvUrl()}" target="_blank" rel="noopener">Open in TradingView ↗</a></div>`; };
const lineCell = (L, k) => { const x = L && L[k]; if (!x || x.up_price == null) return '<span class="note">no line</span>'; return `<span class="u">Up ${(x.up_price * 100).toFixed(0)}¢</span> · <span class="d">Down ${(x.down_price * 100).toFixed(0)}¢</span>`; };

/* Bitcoin Desk hero (owner-approved design, Dec 8): the live price inside a 24-hour ring with the last 6 hours drawn through it,
   the three calls, the Polymarket line, Spike Guard, the best agents right now and buy/sell pressure. Every value comes from the
   live engines, the trade feed and the brain summary; nothing new is computed for trading. */
function deskHero() {
  const M = BQ.M, px = M.price, chg = M.t24 && M.t24.chg, m1 = (BQ.S.m1 && BQ.S.m1()) || [], now = U.now();
  const c5 = E.E5.cur, c15 = E.E15.cur, cd = E.ED.cur, call5 = c5 && !c5.waiting ? c5.call : null, call15 = c15 && !c15.waiting ? c15.call : null, assess = cd && cd.assess;
  const pct = x => (fin(x) ? (x >= 0 ? '+' : '') + (x * 100).toFixed(2) + '%' : '—');
  // ring: elapsed UTC day; line: 5-minute closes over the last 6 hours
  const R = 186, C = 2 * Math.PI * R, frac = ((now % 86400e3) / 86400e3), arc = C * frac, ang = -Math.PI / 2 + frac * 2 * Math.PI;
  const bars = m1.filter(b => b.t >= now - 6 * 3600e3), pts = []; for (let i = 0; i < bars.length; i += 5) pts.push(bars[i].c); if (bars.length) pts.push(bars[bars.length - 1].c);
  let line = '', area = '';
  if (pts.length > 2) { const lo = Math.min(...pts), hi = Math.max(...pts), sp = hi - lo || 1, xy = pts.map((v, i) => [30 + 340 * i / (pts.length - 1), 300 - 90 * (v - lo) / sp]);
    line = xy.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '); area = `M${xy[0][0]},${xy[0][1]} L${line.split(' ').join(' L')} L370,400 L30,400 Z`; }
  const svg = `<svg class="dh-ring" viewBox="0 0 400 400" role="img" aria-label="Bitcoin price, with the last six hours drawn inside a ring that fills as the UTC day passes">
    <defs><linearGradient id="dhrg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ff4038"/><stop offset="1" stop-color="#ffd68c"/></linearGradient><linearGradient id="dhar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6236" stop-opacity=".32"/><stop offset="1" stop-color="#ff4038" stop-opacity="0"/></linearGradient><clipPath id="dhcp"><circle cx="200" cy="200" r="172"/></clipPath></defs>
    <circle cx="200" cy="200" r="${R}" fill="none" stroke="#2a1512" stroke-width="2"/>
    <circle cx="200" cy="200" r="${R}" fill="none" stroke="url(#dhrg)" stroke-width="3" stroke-linecap="round" stroke-dasharray="${arc.toFixed(1)} ${(C - arc).toFixed(1)}" transform="rotate(-90 200 200)"/>
    <circle cx="${(200 + R * Math.cos(ang)).toFixed(1)}" cy="${(200 + R * Math.sin(ang)).toFixed(1)}" r="10" fill="#ff6236" opacity=".28"/><circle cx="${(200 + R * Math.cos(ang)).toFixed(1)}" cy="${(200 + R * Math.sin(ang)).toFixed(1)}" r="4" fill="#fffaf4"/>
    ${line ? `<g clip-path="url(#dhcp)"><path d="${area}" fill="url(#dhar)"/><polyline points="${line}" fill="none" stroke="#ff963c" stroke-width="7" opacity=".2"/><polyline points="${line}" fill="none" stroke="#ffd68c" stroke-width="2.2"/></g>` : ''}
  </svg>`;
  // buy/sell pressure: taker buy vs sell volume in the last 5 one-minute bars
  let bv = 0, sv = 0; for (const b of m1.slice(-5)) { bv += b.bv || 0; sv += b.sv || 0; }
  const tot = bv + sv, buy = tot ? bv / tot : null;
  const press = buy == null ? '<p class="note">Waiting for trades.</p>' : `<div class="dh-pv"><div><b class="u">${Math.round(buy * 100)}%</b><small>buying</small></div><div><b class="d">${100 - Math.round(buy * 100)}%</b><small>selling</small></div></div>
    <div class="dh-bar"><i class="u" style="width:${(buy * 100).toFixed(1)}%"></i><i class="d"></i></div><p class="dh-say">${buy >= 0.55 ? 'Buyers in control' : buy <= 0.45 ? 'Sellers in control' : 'Balanced'}</p>`;
  // best agents right now: highest hit rate among agents with at least 10 scored calls in the last 24 hours
  const sm = BQ.Brain ? BQ.Brain.summary('day') : { agents: [], envs: [] }, best = sm.agents.filter(a => a.n >= 10).sort((a, b) => b.rate - a.rate).slice(0, 3);
  const ag = best.length ? best.map(a => `<div class="dh-ag"><div><span>${esc(a.name)} <small>${esc(ENVN[a.env] ? ENVN[a.env].split(' ')[0] : a.env)}</small></span><b>${Math.round(a.rate * 100)}%</b></div><i style="width:${Math.round(a.rate * 100)}%"></i><small>${a.hit} of ${a.n} right</small></div>`).join('')
    : '<p class="note">No agent has 10 scored calls in the last 24 hours yet.</p>';
  const btc = BQ.Asset && BQ.Asset.CRYPTO ? BQ.Asset.CRYPTO.find(c => c.sym === 'BTC') : null, L5 = BQ.Asset && BQ.Asset.menu && BQ.Asset.menu.lines['5m'];
  const sp = BQ.OF && BQ.OF.btcSpike ? BQ.OF.btcSpike() : null, rem = c5 && c5.t1 ? U.dur(c5.t1 - now) : null;
  const rec = sm.envs.map(e => `${esc(e.name.split(' ')[0].replace('-Minute', 'm').replace('Day-Trading', 'day'))} ${fin(e.dirAcc) ? Math.round(e.dirAcc * 100) + '%' : '—'}`).join(' · ');
  return `<div class="dhero">
    <div class="dh-l"><p class="dh-k">Right now the bot says</p><p class="dh-call ${callCls(call5)}">${esc(call5 || (c5 && c5.waiting) || '—')}</p><p class="dh-s">next 5 minutes${c5 && fin(c5.conf) ? ' · confidence ' + c5.conf : ''}${rem ? ' · ' + esc(rem) + ' left' : ''}</p>
      <div class="dh-rows"><div><span>15 minutes</span><b class="${callCls(call15)}">${esc(call15 || '—')}</b></div><div><span>Today</span><b>${esc(assess || '—')}</b></div>
      <div><span>Polymarket 5m</span><b>${btc ? lineCell(L5, btc.pm) : '—'}</b></div><div><span>Spike Guard</span><b class="${sp && sp.on ? 'd' : ''}">${sp && sp.on ? 'Spike: staying out' : 'Clear'}</b></div></div></div>
    <div class="dh-c">${svg}<div class="dh-px"><span>Bitcoin</span><b>${fin(px) ? '$' + px.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'}</b><em class="${fin(chg) ? (chg >= 0 ? 'u' : 'd') : ''}">${pct(chg)} today</em></div></div>
    <div class="dh-r"><p class="dh-k">Best agents right now</p>${ag}<p class="dh-k dh-k2">Buy / sell pressure <small>last 5 minutes of trades</small></p>${press}</div>
    <p class="dh-f">Direction right, last 24 hours: ${rec || '—'}</p>
  </div>`;
}
const trendRows = L => L.map(x => [{ h: `<button type="button" class="alink" data-act="pickStock" data-v="${esc(x.sym)}" data-n="${esc(x.name || x.sym)}">${esc(x.sym)}</button>` }, x.name || '', fmtPx(x.price, 2), { v: (x.pct >= 0 ? '+' : '') + x.pct.toFixed(2) + '%', c: sgnCls(x.pct) }, x.rv ? x.rv.toFixed(1) + '×' : '—']);
page({ id: 'menu', title: 'Main Menu', cls: 'menupage',
  html: () => `<section class="hero"><div class="hd"><h1>Main Menu</h1><p class="lede">Pick a market. Bitcoin runs the full forecasting desk with its learning agents. Ethereum, Solana and stocks get the Pro Chart, Smart Money, Price Paths and the Chart Trader. Paper only; not financial advice.</p></div></section>
  <a class="card prmenu" href="#practice"><div><span class="prmk">NEW</span><h3>Trading Simulator</h3><p>Practice day trading with live prices: $500 every session, long or short any crypto or stock, stop loss and take profit, and a daily calendar of your wins and losses.</p></div><b>Open simulator →</b></a>
  <div class="mtabs">${K.seg('menuTab', [['crypto', 'Crypto'], ['stocks', 'Stocks']], AM.tab)}</div>
  ${AM.tab === 'crypto' ? K.slot('mn-crypto') : `<section class="card"><h3>Search stocks</h3><div class="srch"><input id="stk-q" type="search" data-act="stkType" placeholder="Ticker or company, e.g. NVDA or Tesla (typos are fine)" autocomplete="off" spellcheck="false" value="${esc(AM.typed || BQ.Asset.menu.search.q)}"><button type="button" data-act="stkSearch">Search</button></div>${K.slot('mn-sugg')}${K.slot('mn-search')}</section>${K.slot('mn-trend')}`}`,
  slots: {
    'mn-crypto': () => { const A = BQ.Asset, M5 = A.menu.lines['5m'], M15 = A.menu.lines['15m'];
      return `<div class="atiles">${A.CRYPTO.map(c => { const t = c.sym === 'BTC' ? { last: BQ.M.price, chg: BQ.M.t24 && BQ.M.t24.chg } : A.menu.tick[c.sym] || {};
        return `<button type="button" class="atile" data-act="pickCrypto" data-v="${c.sym}"><span class="an">${esc(c.name)}</span><b>${fmtPx(t.last)}</b><small class="${sgnCls(t.chg)}">${U.fin(t.chg) ? (t.chg >= 0 ? '+' : '') + (t.chg * 100).toFixed(2) + '% 24h' : '…'}</small>
          <span class="al">5m line: ${lineCell(M5, c.pm)}</span><span class="al">15m line: ${lineCell(M15, c.pm)}</span><span class="ago">${c.sym === 'BTC' ? 'Full desk + agents' : 'Chart, Smart Money, Paths, Trader'} →</span></button>`; }).join('')}</div>
        <p class="note">Up/Down prices are the live Polymarket lines from your Blinko line connector, when a market is open.</p>`; },
    'mn-sugg': () => { const q = AM.typed.trim(), s = BQ.Asset.menu.search; if (!q || (s.res && s.q === q)) return ''; const L = BQ.Asset.suggest(q, 6);
      return L.length ? suggChips(L, 'Suggestions') : (q.length >= 2 ? `<p class="note">No popular stock matches “${esc(q)}”. Press Search to look through every US stock and ETF.</p>` : ''); },
    'mn-search': () => { const s = BQ.Asset.menu.search; if (s.busy) return K.wait('Searching…'); if (s.err) return `<p class="errt">${esc(s.err)}</p>`; if (!s.res) return `<p class="note">US stocks and ETFs (FMP, with Twelve Data as backup).</p>`;
      const sg = BQ.Asset.suggest(s.q, 4), found = new Set(s.res.map(x => x.sym)), alt = sg.filter(x => !found.has(x.sym));
      if (!s.res.length) return `<p class="note">Nothing found for “${esc(s.q)}”.</p>` + (sg.length ? suggChips(sg, 'Did you mean') : '<p class="note">Try the ticker, e.g. NVDA.</p>');
      return (alt.length && (sg[0].why === 'close spelling' || !found.has(sg[0].sym)) ? suggChips(alt.slice(0, 3), 'Did you mean') : '') + K.table(['Ticker', 'Name', 'Exchange', 'Type'], s.res.map(x => [{ h: `<button type="button" class="alink" data-act="pickStock" data-v="${esc(x.sym)}" data-n="${esc(x.name)}">${esc(x.sym)}</button>` }, x.name || '', x.exch || '', x.type || ''])); },
    'mn-trend': () => { const T = BQ.Asset.trending(), open = BQ.Asset.marketOpen();
      const fmp = T && T.src === 'FMP', head = `<p class="sub">${fmp ? 'The whole US market (FMP): stocks and ETFs priced $5 and up on NASDAQ, NYSE and AMEX. Refreshed every 30 minutes while the market is open.' : `Movers among ${BQ.Asset.WATCH.length} popular US stocks and ETFs (backup list, used when FMP is unavailable). Refreshed hourly while the market is open.`} ${open ? 'Market open.' : 'Market closed: showing the last session.'}${T ? ' Updated ' + U.hm(T.at) + '.' : ''}</p>`;
      if (!T) return K.card('Trending stocks', head + K.wait('Loading quotes (about 4 minutes the first time, then shared)…'));
      const cols = fmp ? ['Ticker', 'Name', 'Price', 'Today'] : ['Ticker', 'Name', 'Price', 'Today', 'Volume vs avg'], rows = L => trendRows(L).map(r => fmp ? r.slice(0, 4) : r);
      return `<div class="cols">${K.card('Top gainers', head + K.table(cols, rows(T.gainers)))}${K.card('Top losers', K.table(cols, rows(T.losers)))}</div>${K.card(fmp ? 'Most active (most shares traded)' : 'Most active (volume vs average)', K.table(cols, rows(T.active)))}`; },
  },
  events: {
    menuTab: b => { AM.tab = b.dataset.v; try { localStorage.setItem('bq.menuTab', AM.tab); } catch (e) {} mount(PAGES.find(p => p.id === 'menu')); },
    pickCrypto: b => { BQ.Asset.set({ kind: 'crypto', sym: b.dataset.v }); location.hash = b.dataset.v === 'BTC' ? 'overview' : 'asset'; },
    pickStock: b => { BQ.Asset.set({ kind: 'stock', sym: b.dataset.v, name: b.dataset.n }); location.hash = 'asset'; },
    stkSearch: () => { const q = document.getElementById('stk-q'); if (q) { AM.typed = q.value; BQ.Asset.search(q.value); } update(true); },
    stkType: b => { AM.typed = b.value || ''; if (BQ.Asset.menu.search.q !== AM.typed.trim()) BQ.Asset.menu.search.res = null; update(true); },
  },
});
/* ---------- Trading Simulator (owner request, Dec 9): practice day trading, $500 per session, paper money only ---------- */
const PR = { kind: (() => { try { return localStorage.getItem('bq.prKind') || 'crypto'; } catch (e) { return 'crypto'; } })(), mon: 0, day: null, edit: null };
const Pr = () => BQ.Practice;
const $$ = v => (v < 0 ? '−' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const $s = v => (v >= 0 ? '+' : '−') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pxf = v => fin(v) ? v.toLocaleString('en-US', { minimumFractionDigits: v < 1 ? 5 : v < 10 ? 4 : 2, maximumFractionDigits: v < 1 ? 5 : v < 10 ? 4 : 2 }) : '—';
const held = ms => { const m = Math.round(ms / 60000); return m < 60 ? m + ' min' : m < 1440 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : Math.floor(m / 1440) + ' d'; };
const prNum = id => { const e = document.getElementById(id); const v = e && e.value !== '' ? +e.value : NaN; return v; };
const prLevels = (side, px) => { const m = id => (document.getElementById(id) || {}).value, sl = prNum('pr-sl'), tp = prNum('pr-tp');
  const lv = (v, mode, sgn) => !fin(v) || v <= 0 ? null : mode === 'px' ? v : px * (1 + sgn * v / 100);
  return { sl: lv(sl, m('pr-slm'), -side), tp: lv(tp, m('pr-tpm'), side) }; };
const prOrder = side => { const P = Pr(), a = P.sel; const px = a && P.fill(a, side); const L = prLevels(side, px || 0); P.order(side, { usd: prNum('pr-amt'), lev: prNum('pr-lev') || 1, sl: L.sl, tp: L.tp }); update(true); };
// the simulator's symbol becomes the app's asset, so the Pro Chart (same chart, same indicators) shows it
const prSelect = async (kind, sym) => { const P = Pr(); await P.select(kind, sym); const a = P.sel, q = a && P.quote(a); if (!a || !q || q.err && !fin(q.last)) return; const was = BQ.Asset.cur;
  if (kind === 'crypto') { if (!q.inst) return; BQ.Asset.set({ kind: 'crypto', sym: a.sym, name: a.sym, cdc: q.inst, td: a.sym + '/USD', px: q.last }); }
  else BQ.Asset.set({ kind: 'stock', sym: a.sym, name: a.name, px: q.last });
  const h = P.pageOn && document.getElementById('pr-bk'); if (h && BQ.BChart && (BQ.Asset.cur !== was || !BQ.BChart.isMounted())) BQ.BChart.mount(h);   // the chart reads the asset when it starts
  update(true); };
// open positions on this symbol, drawn on the Pro Chart as price lines
// open positions on this symbol, drawn on the Pro Chart. Only your live profit/loss sits by the price; entry, stop, target and
// liquidation are plain lines with no axis labels so they do not pile up there (owner request, Dec 9). Break-even stays in the card.
// your live profit/loss as a tag right next to the current price label
const prTag = () => { const P = Pr(), a = P && P.sel; if (!a) return null; const mine = P.S.pos.filter(p => p.kind === a.kind && p.sym === a.sym); if (!mine.length) return null;
  const sum = mine.reduce((s, p) => s + P.upnl(p) - p.fee, 0), mg = mine.reduce((s, p) => s + p.margin, 0);
  return { text: $s(sum) + ' (' + (sum / mg * 100 >= 0 ? '+' : '') + (sum / mg * 100).toFixed(1) + '%)', color: sum >= 0 ? '#1fae74' : '#e2474c' }; };
const prLines = () => { const P = Pr(), a = P && P.sel; if (!a) return []; const out = [], mine = P.S.pos.filter(p => p.kind === a.kind && p.sym === a.sym); if (!mine.length) return out;
  const q = P.quote(a), sum = mine.reduce((s, p) => s + P.upnl(p) - p.fee, 0);
  let now = q && q.last; try { const D = BQ.BChart.debug && BQ.BChart.debug(); if (D && fin(D.S.px) && BQ.Asset.cur.sym === a.sym) now = D.S.px; } catch (e) {}   // sit on the chart's own last candle
  for (const p of mine) { out.push({ p: p.entry, color: 'rgba(233,220,207,.55)', title: '', dash: true, axis: false });
    if (p.sl) out.push({ p: p.sl, color: '#ff5a5f', title: '', axis: false }); if (p.tp) out.push({ p: p.tp, color: '#3ddc97', title: '', axis: false }); if (p.liq) out.push({ p: p.liq, color: 'rgba(245,185,66,.6)', title: '', dash: true, axis: false }); }
  return out.slice(0, 12); };
const whyCls = w => /Take profit/.test(w) ? 'u' : /Stop|Liquid/.test(w) ? 'd' : '';
page({ id: 'practice', title: 'Trading Simulator', cls: 'prpage',
  html: () => { const P = Pr(), L = PR.kind === 'crypto' ? P.CRYPTO : P.STOCKS, sym = P.sel && P.sel.kind === PR.kind ? P.sel.sym : '';
    return `<section class="hero"><div class="hd"><h1>Trading Simulator</h1><p class="lede">Practice day trading with live prices and paper money. Every session starts with $${(+P.S.set.start || 500).toFixed(0)}. Go long or short on any crypto or US stock, set a stop loss and a take profit, and see each day's wins and losses on the calendar. Practice only; no real orders; not financial advice.</p></div></section>
    ${K.slot('pr-ses')}${K.slot('pr-msg')}
    <section class="card prsymc"><h3>Symbol</h3>
        <div class="prsym">${K.seg('prKind', [['crypto', 'Crypto'], ['stock', 'Stocks']], PR.kind)}
          <div class="srch"><input id="pr-q" type="search" placeholder="${PR.kind === 'crypto' ? 'Any coin, e.g. BTC, DOGE, PEPE' : 'Any US stock or ETF, e.g. NVDA, SPY'}" value="${esc(sym)}" autocomplete="off" spellcheck="false" autocapitalize="characters"><button type="button" class="btn" data-act="prLoad">Load</button></div>
          <div class="prchips">${L.map(s => `<button type="button" class="chip${s === sym ? ' on' : ''}" data-act="prPick" data-v="${s}">${s}</button>`).join('')}</div></div>
        ${K.slot('pr-quote')}</section>
    <div class="prchart"><div class="bkhost" id="pr-bk"></div></div>
    <div class="prgrid">
      <section class="card prticket"><h3>New trade</h3>
        <div class="prform">
          <div class="pramt"><label>Amount (your money, $)<input id="pr-amt" type="number" min="1" step="1" value="100" inputmode="decimal"></label>
          <div class="prpct">${[10, 25, 50, 100].map(v => `<button type="button" class="chip" data-act="prPct" data-v="${v}">${v}%</button>`).join('')}</div></div>
          <label>Leverage<select id="pr-lev">${(PR.kind === 'crypto' ? [1, 2, 3, 5, 10] : [1, 2, 4]).map(v => `<option value="${v}">${v}×${v === 1 ? ' (none)' : ''}</option>`).join('')}</select></label>
          <label>Stop loss<span class="prrow"><input id="pr-sl" type="number" step="any" min="0" value="1" placeholder="none"><select id="pr-slm"><option value="pct">% away</option><option value="px">price</option></select></span></label>
          <label>Take profit<span class="prrow"><input id="pr-tp" type="number" step="any" min="0" value="2" placeholder="none"><select id="pr-tpm"><option value="pct">% away</option><option value="px">price</option></select></span></label>
        </div>
        ${K.slot('pr-prev')}
        <div class="prbtns"><button type="button" class="prlong" data-act="prBuy">▲ Buy / Long</button><button type="button" class="prshort" data-act="prSell">▼ Sell / Short</button></div>
      </section>
      <div class="prside"><section class="card"><h3>Open positions</h3>${K.slot('pr-pos')}<div id="pr-editbox"></div></section>${K.slot('pr-today')}</div>
    </div>
    ${K.slot('pr-cal')}${K.slot('pr-day')}${K.slot('pr-stats')}
    <details class="card prset" id="pr-set"><summary>Settings and how the fills work</summary>
      <div class="prform">
        <label>Money per session ($)<input type="number" min="50" step="50" data-prs="start" value="${+P.S.set.start || 500}"></label>
        <label>Crypto fee per side (%)<input type="number" min="0" step="0.01" data-prs="feeC" id="pr-feec" value="${P.S.set.feeC}"><span class="prpct">${[['0.05', 'Futures 0.05%'], ['0.5', 'Spot 0.50%'], ['0', 'No fees']].map(([v, l]) => `<button type="button" class="chip${+v === +P.S.set.feeC ? ' on' : ''}" data-act="prFee" data-v="${v}">${l}</button>`).join('')}</span></label>
        <label>Stock fee per side (%)<input type="number" min="0" step="0.01" data-prs="feeS" value="${P.S.set.feeS}"></label>
        <label class="tg"><input type="checkbox" data-prs="autoClose"${P.S.set.autoClose ? ' checked' : ''}> Close stock trades at 4:00 PM New York (day trading)</label>
      </div>
      <ul class="prnotes">
        <li><b>Crypto</b> fills at the real best ask (buy) or best bid (sell) on Crypto.com, refreshed every 2.5 seconds, so you pay the real spread. Shorting and leverage are futures (perpetuals) products, so the default fee is a futures taker fee: 0.05% per side (Kraken Futures' first tier; Crypto.com derivatives start near 0.034%). Buying coins on a spot exchange costs far more for small accounts (Crypto.com 0.50%, Kraken 0.80%, Coinbase US 0.90% taker) and spot cannot short. Fees are charged on the whole position, leverage included, so at 3× they are 3× bigger compared with your money. Futures also charge a small funding fee every few hours, not modeled here.</li>
        <li><b>Stocks</b> use Twelve Data's 1-minute prices (refreshed once a minute on the free plan) plus a modeled spread of at least 1 cent. Most US brokers charge no commission, so the fee starts at 0. Stock orders only while the market is open (9:30 AM–4:00 PM New York, weekdays).</li>
        <li><b>Stops</b> fill at the first price seen past them, so fast moves can fill worse than your stop (slippage), like a real stop-market order. <b>Targets</b> fill at their price or better. If one candle touches both, the stop counts first.</li>
        <li><b>Leverage</b> multiplies the position (crypto up to 10×, stocks up to 4×). You are liquidated about 90% of the way to losing your whole amount, and lose that amount.</li>
        <li><b>Page closed?</b> When you come back, the candles for the time you were away decide whether a stop or target was hit and when.</li>
        <li><b>Real-world check:</b> in the US, shorting stocks needs a margin account, and 4 or more same-day stock round trips in 5 business days with under $25,000 marks you a pattern day trader. This simulator warns you but lets you practice.</li>
      </ul></details>`; },
  slots: {
    'pr-ses': () => { const P = Pr(), S = P.S;
      if (!S.loaded) return K.wait('Loading your simulator history…');
      if (!S.ses) return `<section class="card prstart"><div><h3>No session running</h3><p class="sub">Start a session to get $${(+S.set.start || 500).toFixed(0)} of paper money. End it whenever you are done; each session is saved to your calendar.</p></div><button type="button" class="prgo" data-act="prStart">Start session · $${(+S.set.start || 500).toFixed(0)}</button></section>`;
      const tr = P.sesTrades(), st = P.stats(tr), eq = P.equity(), pl = eq - S.ses.bal0, pdt = P.pdt();
      return `<section class="card prsesc"><div class="tiles">${K.tileH('Equity', `<span class="${sgnCls(pl)}">${$$(eq)}</span>`, 'started with ' + $$(S.ses.bal0))}${K.tile('Free cash', $$(S.ses.cash), S.pos.length ? S.pos.length + ' open' : 'nothing open')}${K.tileH('Session P&L', `<span class="${sgnCls(pl)}">${$s(pl)}</span>`, ((pl / S.ses.bal0) * 100).toFixed(2) + '%')}${K.tile('Trades', String(st.n), st.n ? `${st.w} won · ${st.l} lost` : 'none yet')}${K.tile('Running', held(Date.now() - S.ses.start), new Date(S.ses.start).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }))}</div>
        <div class="prsesb">${pdt >= 4 ? `<p class="note warn">Real-world check: ${pdt} same-day stock round trips this week. Under $25,000 a US broker would flag you as a pattern day trader.</p>` : ''}<button type="button" class="btn" data-act="prEnd">End session</button></div></section>`; },
    'pr-msg': () => { const n = Pr().note; return n && Date.now() - n.t < 12000 ? `<p class="prnote ${n.cls}">${esc(n.txt)}</p>` : ''; },
    'pr-quote': () => { const P = Pr(), a = P.sel; if (!a) return '<p class="note">Pick a symbol above.</p>'; const q = P.quote(a) || {};
      if (q.loading && !fin(q.last)) return K.wait('Loading ' + a.sym + '…'); if (q.err && !fin(q.last)) return `<p class="errt">${esc(q.err)}</p>`; if (!fin(q.last)) return K.wait('Waiting for ' + a.sym + '…');
      const sp = q.ask - q.bid, open = a.kind === 'crypto' || BQ.Asset.marketOpen(), old = P.stale(a);
      return `<div class="prq"><div><b>${esc(a.sym)}</b> <small>${a.kind === 'crypto' ? esc((q.inst || '').replace('_', '/')) + ' · Crypto.com' : 'US stock · Twelve Data'}</small></div><div class="prqp">${pxf(q.last)}${fin(q.chg) && a.kind === 'crypto' ? ` <small class="${sgnCls(q.chg)}">${q.chg >= 0 ? '+' : ''}${(q.chg * 100).toFixed(2)}% 24h</small>` : ''}</div>
        <div class="prqba"><span>Bid <b class="d">${pxf(q.bid)}</b></span><span>Ask <b class="u">${pxf(q.ask)}</b></span><span>Spread ${pxf(sp)} (${(sp / q.last * 100).toFixed(3)}%${a.kind === 'stock' ? ', modeled' : ''})</span></div>
        <p class="note">${!open ? 'Market closed: stock orders open at 9:30 AM New York.' : old ? 'Price is updating…' : a.kind === 'crypto' ? 'Live · updates every 2.5 s' : 'Live · 1-minute prices'}</p></div>`; },
    'pr-prev': () => { const P = Pr(), a = P.sel, q = a && P.quote(a); if (!q || !fin(q.last)) return '';
      const usd = prNum('pr-amt'), lev = prNum('pr-lev') || 1; if (!(usd > 0)) return '<p class="note">Enter an amount.</p>';
      const fr = (a.kind === 'crypto' ? P.S.set.feeC : P.S.set.feeS) / 100, size = usd * lev, fee = size * fr;
      const col = side => { const px = P.fill(a, side), L = prLevels(side, px), qty = size / px, liq = P.liqPx(side, px, lev), out = x => side * (x - px) * qty - x * qty * fr - fee;
        const risk = L.sl ? out(L.sl) : null, rew = L.tp ? out(L.tp) : null;
        return `<td>${pxf(px)}</td><td>${L.sl ? pxf(L.sl) + ` <small class="d">${$s(risk)}</small>` : '—'}</td><td>${L.tp ? pxf(L.tp) + ` <small class="u">${$s(rew)}</small>` : '—'}</td><td>${risk && rew ? (rew / -risk).toFixed(2) : '—'}</td>${lev > 1 ? `<td>${pxf(liq)}</td>` : ''}`; };
      const spr = (P.fill(a, 1) - P.fill(a, -1)) / q.last, beMove = 2 * fr + spr;
      return `<p class="sub">Position size ${$$(size)}${lev > 1 ? ` (${lev}×)` : ''} · fees about ${$$(fee * 2)} round trip${P.S.ses ? ' · free cash ' + $$(P.S.ses.cash) : ''}</p>
        <p class="note">To break even, the price has to move <b>${(beMove * 100).toFixed(3)}%</b> your way (fees in and out${spr > 0 ? ' plus the spread' : ''}) ≈ ${pxf(q.last * beMove)} on ${esc(a.sym)}. Every 1% move is ${$$(size / 100)} on this size.</p>
        <div class="scroll"><table class="prprev"><thead><tr><th></th><th>Entry</th><th>Stop (if hit)</th><th>Target (if hit)</th><th>Reward : risk</th>${lev > 1 ? '<th>Liquidation</th>' : ''}</tr></thead><tbody><tr><th class="u">Long</th>${col(1)}</tr><tr><th class="d">Short</th>${col(-1)}</tr></tbody></table></div>`; },
    'pr-pos': () => { const P = Pr(), L = P.S.pos; if (!L.length) return '<p class="note">No open positions.</p>';
      return `<div class="prpos">${L.map(p => { const m = P.mark(p), u = P.upnl(p) - p.fee, r = u / p.margin, q = P.quote(p);
        return `<div class="prp"><div class="prph"><b>${esc(p.sym)}</b> <span class="chip ${p.side > 0 ? 'u' : 'd'}">${p.side > 0 ? 'LONG' : 'SHORT'}${p.lev > 1 ? ' ' + p.lev + '×' : ''}</span><span class="prpl ${sgnCls(u)}">${$s(u)} <small>${(r * 100).toFixed(2)}%</small></span></div>
          <div class="prpk"><span>Entry <b>${pxf(p.entry)}</b></span><span>Now <b>${q && fin(q.last) ? pxf(m) : '…'}</b></span><span>Size <b>${$$(p.qty * p.entry)}</b></span><span>Stop <b class="d">${p.sl ? pxf(p.sl) : 'none'}</b></span><span>Target <b class="u">${p.tp ? pxf(p.tp) : 'none'}</b></span>${p.liq ? `<span>Liq. <b class="d">${pxf(p.liq)}</b></span>` : ''}<span>Open <b>${held(Date.now() - p.t)}</b></span></div>
          <p class="prwhy">Price move <b class="${sgnCls(P.gross(p))}">${$s(P.gross(p))}</b> · fees <b class="d">−${$$(p.fee + P.mark(p) * p.qty * P.feeRate(p.kind)).replace('−', '')}</b> (in ${$$(p.fee)}, out ${$$(P.mark(p) * p.qty * P.feeRate(p.kind))}) · you are ${u >= 0 ? 'up' : 'down'} <b class="${sgnCls(u)}">${$$(Math.abs(u))}</b>. Break-even <b>${pxf(P.be(p))}</b> (${((P.be(p) / p.entry - 1) * 100).toFixed(3)}% from entry).</p>
          <div class="prpb"><button type="button" class="btn" data-act="prEdit" data-v="${p.id}">Edit stop / target</button><button type="button" class="btn prx" data-act="prClose" data-v="${p.id}">Close at market</button></div></div>`; }).join('')}</div>`; },
    'pr-today': () => { const P = Pr(), d = P.dayOf(Date.now()), L = P.on(d).slice(-6).reverse(); if (!L.length) return '';
      return K.card('Closed today', L.map(t => `<div class="prtr"><span><b>${esc(t.sym)}</b> ${t.side > 0 ? 'long' : 'short'}</span><span class="${whyCls(t.why)}">${esc(t.why)}</span><b class="${sgnCls(t.pnl)}">${$s(t.pnl)}</b></div>`).join('')); },
    'pr-cal': () => { const P = Pr(), now = new Date(), m0 = new Date(now.getFullYear(), now.getMonth() + PR.mon, 1), Y = m0.getFullYear(), Mo = m0.getMonth(), days = new Date(Y, Mo + 1, 0).getDate(), D = P.days(), today = P.dayOf(Date.now());
      const cells = []; for (let i = 0; i < m0.getDay(); i++) cells.push('<div class="pcd x"></div>');
      let tot = 0, n = 0, g = 0, r = 0, w = 0;
      for (let d = 1; d <= days; d++) { const k = Y + '-' + String(Mo + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'), x = D[k];
        if (x) { tot += x.pnl; n += x.n; w += x.w; if (x.pnl > 0) g++; else r++; }
        cells.push(`<button type="button" class="pcd${x ? (x.pnl > 0 ? ' u' : ' d') : ''}${k === today ? ' now' : ''}${k === PR.day ? ' sel' : ''}" data-act="prDay" data-v="${k}"><i>${d}</i>${x ? `<b>${(x.pnl >= 0 ? '+' : '−') + '$' + (Math.abs(x.pnl) >= 100 ? Math.round(Math.abs(x.pnl)).toLocaleString('en-US') : Math.abs(x.pnl).toFixed(2))}</b><small>${x.n} trade${x.n === 1 ? '' : 's'}</small>` : ''}</button>`); }
      const mname = m0.toLocaleDateString([], { month: 'long', year: 'numeric' });
      return `<section class="card prcal"><h3>Daily calendar<span class="r"><button type="button" class="btn" data-act="prMon" data-v="-1" aria-label="Previous month">‹</button> ${esc(mname)} <button type="button" class="btn" data-act="prMon" data-v="1" aria-label="Next month"${PR.mon >= 0 ? ' disabled' : ''}>›</button></span></h3>
        <p class="sub">${n ? `<b class="${sgnCls(tot)}">${$s(tot)}</b> this month · ${n} trade${n === 1 ? '' : 's'} · win rate ${Math.round(w / n * 100)}% · ${g} green day${g === 1 ? '' : 's'}, ${r} red` : 'No trades this month yet.'} Tap a day to see its trades.</p>
        <div class="pcg">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(x => `<div class="pch">${x}</div>`).join('')}${cells.join('')}</div></section>`; },
    'pr-day': () => { const P = Pr(), d = PR.day || P.dayOf(Date.now()), L = P.on(d), st = P.stats(L), lab = new Date(d + 'T12:00:00').toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
      if (!L.length) return K.card(lab, '<p class="note">No closed trades on this day.</p>');
      return K.card(lab, `<div class="tiles">${K.tileH('Day P&L', `<span class="${sgnCls(st.pnl)}">${$s(st.pnl)}</span>`, `${st.n} trade${st.n === 1 ? '' : 's'}`)}${K.tile('Win rate', Math.round(st.wr * 100) + '%', `${st.w} won · ${st.l} lost`)}${K.tile('Average win', st.avgW != null ? $$(st.avgW) : '—')}${K.tile('Average loss', st.avgL != null ? $$(st.avgL) : '—')}${K.tile('Fees', $$(st.fees))}</div>` +
        K.table(['Closed', 'Symbol', 'Side', 'Entry → exit', 'Size', 'Held', 'Why', 'P&L'], L.slice().reverse().map(t => [new Date(t.t1).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), t.sym, (t.side > 0 ? 'Long' : 'Short') + (t.lev > 1 ? ' ' + t.lev + '×' : ''), pxf(t.entry) + ' → ' + pxf(t.exit), $$(t.qty * t.entry), held(t.t1 - t.t0), { h: `<span class="${whyCls(t.why)}">${esc(t.why)}</span>` }, { h: `<b class="${sgnCls(t.pnl)}">${$s(t.pnl)}</b>` }]))); },
    'pr-stats': () => { const P = Pr(), L = P.S.trades; if (!L.length) return ''; const st = P.stats(L), D = Object.entries(P.days()).sort((a, b) => a[1].pnl - b[1].pnl), ses = P.S.sessions.filter(s => s.end);
      return K.card('All-time practice record', `<div class="tiles">${K.tileH('Total P&L', `<span class="${sgnCls(st.pnl)}">${$s(st.pnl)}</span>`, `${st.n} trade${st.n === 1 ? '' : 's'} over ${D.length} day${D.length === 1 ? '' : 's'}`)}${K.tile('Win rate', Math.round(st.wr * 100) + '%')}${K.tile('Profit factor', st.pf == null ? '—' : st.pf === Infinity ? 'all wins' : st.pf.toFixed(2), 'wins ÷ losses in $')}${K.tile('Avg win / loss', (st.avgW != null ? $$(st.avgW) : '—') + ' / ' + (st.avgL != null ? $$(st.avgL) : '—'))}${K.tile('Best day', D.length ? $s(D[D.length - 1][1].pnl) : '—', D.length ? D[D.length - 1][0] : '')}${K.tile('Worst day', D.length ? $s(D[0][1].pnl) : '—', D.length ? D[0][0] : '')}${K.tile('Sessions finished', String(ses.length), ses.length ? `${ses.filter(s => s.pnl > 0).length} up · ${ses.filter(s => s.pnl <= 0).length} down` : '')}${K.tile('Fees paid', $$(st.fees))}</div>`); },
  },
  onMount: root => { const P = Pr(); P.pageOn = true;
    if (!P.sel || P.sel.kind !== PR.kind) { let s = null; try { s = JSON.parse(localStorage.getItem('bq.prSel')); } catch (e) {} prSelect(PR.kind, s && s.kind === PR.kind ? s.sym : PR.kind === 'crypto' ? 'BTC' : 'NVDA'); } else prSelect(P.sel.kind, P.sel.sym);
    if (BQ.BChart) { BQ.BChart.extLines = prLines; BQ.BChart.extTag = prTag; const h = root.querySelector('#pr-bk'); if (h) BQ.BChart.mount(h); }
    const q = root.querySelector('#pr-q'); if (q) q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); root.querySelector('[data-act="prLoad"]').click(); } });
    root.addEventListener('input', e => { if (e.target.closest('.prticket')) update(true); });
    root.addEventListener('change', e => { const t = e.target; if (t.closest('.prticket')) update(true); const k = t.dataset && t.dataset.prs; if (!k) return;
      const S = P.S.set; if (k === 'autoClose') S.autoClose = t.checked; else { const v = +t.value; if (fin(v) && v >= 0) S[k] = k === 'start' ? Math.max(50, Math.round(v)) : Math.min(5, v); }
      P.saveSettings(); update(true); }); },
  onLeave: () => { const P = Pr(); if (P) P.pageOn = false; PR.edit = null; if (BQ.BChart) { BQ.BChart.extLines = null; BQ.BChart.extTag = null; BQ.BChart.unmount(); } },
  events: {
    prKind: b => { PR.kind = b.dataset.v; try { localStorage.setItem('bq.prKind', PR.kind); } catch (e) {} mount(PAGES.find(p => p.id === 'practice')); },
    prPick: b => { const q = document.getElementById('pr-q'); if (q) q.value = b.dataset.v; prSelect(PR.kind, b.dataset.v); try { localStorage.setItem('bq.prSel', JSON.stringify({ kind: PR.kind, sym: b.dataset.v })); } catch (e) {} document.querySelectorAll('.prchips .chip').forEach(c => c.classList.toggle('on', c === b)); update(true); },
    prLoad: () => { const q = document.getElementById('pr-q'), v = q && q.value.trim().toUpperCase(); if (!v) return; prSelect(PR.kind, v); try { localStorage.setItem('bq.prSel', JSON.stringify({ kind: PR.kind, sym: v })); } catch (e) {} document.querySelectorAll('.prchips .chip').forEach(c => c.classList.toggle('on', c.dataset.v === v)); update(true); },
    prPct: b => { const P = Pr(), a = document.getElementById('pr-amt'); if (!P.S.ses || !a) return; const fr = ((P.sel && P.sel.kind === 'stock' ? P.S.set.feeS : P.S.set.feeC) / 100) * (prNum('pr-lev') || 1);
      a.value = Math.max(0, Math.floor(P.S.ses.cash * (+b.dataset.v / 100) / (1 + fr) * 100) / 100); update(true); },
    prBuy: () => prOrder(1), prSell: () => prOrder(-1),
    prStart: () => { Pr().start(); update(true); },
    prEnd: () => confirmBox(`End this session? Open positions close at the market price and the result goes on today's calendar.`, () => { Pr().end().then(() => update(true)); }),
    prClose: b => { Pr().close(b.dataset.v).then(() => update(true)); },
    prEdit: b => { const p = Pr().S.pos.find(x => x.id === b.dataset.v), box = document.getElementById('pr-editbox'); if (!p || !box) return; PR.edit = p.id;
      box.innerHTML = `<div class="predit"><b>${esc(p.sym)} ${p.side > 0 ? 'long' : 'short'}</b> · now ${pxf(Pr().mark(p))}<div class="prform"><label>Stop loss price<input id="pr-esl" type="number" step="any" value="${p.sl || ''}" placeholder="none"></label><label>Take profit price<input id="pr-etp" type="number" step="any" value="${p.tp || ''}" placeholder="none"></label></div><div class="prpb"><button type="button" class="btn" data-act="prEditSave">Save</button><button type="button" class="btn" data-act="prEditX">Cancel</button></div></div>`; },
    prEditSave: () => { const g = id => document.getElementById(id).value; Pr().edit(PR.edit, g('pr-esl'), g('pr-etp')); PR.edit = null; document.getElementById('pr-editbox').innerHTML = ''; update(true); },
    prEditX: () => { PR.edit = null; document.getElementById('pr-editbox').innerHTML = ''; },
    prFee: b => { const P = Pr(); P.S.set.feeC = +b.dataset.v; P.saveSettings(); const i = document.getElementById('pr-feec'); if (i) i.value = b.dataset.v; document.querySelectorAll('[data-act="prFee"]').forEach(c => c.classList.toggle('on', c === b)); update(true); },
    prMon: b => { PR.mon = Math.min(0, PR.mon + +b.dataset.v); update(true); },
    prDay: b => { PR.day = b.dataset.v; update(true); const el = document.getElementById('pr-day'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  },
});

page({ id: 'asset', title: 'Asset Overview',
  html: () => `${assetBar()}<section class="hero"><div class="hd"><h1>${esc(BQ.Asset.cur.name || BQ.Asset.cur.sym)}</h1><p class="lede">${BQ.Asset.isStock() ? 'US stock prices from FMP (every 2 minutes while the market is open), intraday candles from Twelve Data; each backs up the other.' : 'Live prices from Crypto.com.'} Quick read from the Smart Money, Chart Trader and Price Paths tools on this ${BQ.Asset.isStock() ? 'stock' : 'coin'}. Paper only; not financial advice.</p></div>${K.slot('as-top', 'tiles')}</section>
    <div class="alinks"><a href="#chart">Pro Chart</a><a href="#smc">Smart Money</a><a href="#paths">Price Paths</a><a href="#trader">Chart Trader</a>${BQ.Asset.isBTC() ? '<a href="#overview">Bitcoin desk</a><a href="#m5">5-Minute</a><a href="#m15">15-Minute</a>' : ''}<a href="#menu">Main Menu</a><a href="${tvUrl()}" target="_blank" rel="noopener">Open in TradingView ↗</a></div>
    ${K.card('Last 7 days (1-hour closes)', K.fig('as-fig', 260))}
    <div class="cols">${K.card('Quick read', K.slot('as-read'))}${K.card(BQ.Asset.isStock() ? 'About' : 'Polymarket lines', K.slot('as-more'))}</div>`,
  slots: {
    'as-top': () => { const A = BQ.Asset, t = A.tick(), px = A.price(); if (!U.fin(px)) return K.tile('Price', 'loading…', A.isStock() ? 'waiting for Twelve Data' : 'waiting for Crypto.com');
      const chg = A.isBTC() ? BQ.M.t24 && BQ.M.t24.chg : t && t.chg;
      return [K.tile('Price', fmtPx(px), A.label()), K.tile(A.isStock() ? 'Today' : '24h change', U.fin(chg) ? (chg >= 0 ? '+' : '') + (chg * 100).toFixed(2) + '%' : '—', '', sgnCls(chg)),
        t && U.fin(t.high) ? K.tile('Day range', fmtPx(t.low) + ' – ' + fmtPx(t.high)) : '', A.isStock() && t && t.w52 ? K.tile('52-week range', fmtPx(t.w52[0]) + ' – ' + fmtPx(t.w52[1])) : '',
        A.isStock() ? K.tile('Market', A.marketOpen() ? 'Open' : 'Closed', '9:30–16:00 New York, Mon–Fri') : ''].join(''); },
    'as-read': () => { const rows = [];
      try { const { R } = smcRead('1h', 5); if (R) { const L = R.log.find(e => e.kind === 'BOS' || e.kind === 'CHoCH'); rows.push(['Structure (1h)', L ? `${L.kind} ${L.dir > 0 ? 'bullish' : 'bearish'}` : 'no break yet', L ? (L.dir > 0 ? 'u' : 'd') : '']); const ob = R.ob.filter(o => !o.breaker); const px = BQ.Asset.price(); const bu = ob.filter(o => o.dir > 0 && o.top <= px).sort((a, b) => b.top - a.top)[0], be = ob.filter(o => o.dir < 0 && o.bottom >= px).sort((a, b) => a.bottom - b.bottom)[0]; if (bu) rows.push(['Nearest bullish order block', fmtPx(bu.bottom) + ' – ' + fmtPx(bu.top)]); if (be) rows.push(['Nearest bearish order block', fmtPx(be.bottom) + ' – ' + fmtPx(be.top)]); } else rows.push(['Structure (1h)', 'waiting for candles']); } catch (e) { rows.push(['Structure (1h)', '—']); }
      try { const { B, p } = ctNow(); rows.push(['Chart Trader (4h)', p ? `${p.score}/100 · ${p.score >= BQ.Trader.TH ? (p.side > 0 ? 'LONG' : 'SHORT') : 'WAIT'}` : `needs 201 closed 4h candles (have ${B.length})`, p && p.score >= BQ.Trader.TH ? (p.side > 0 ? 'u' : 'd') : '']); } catch (e) {}
      try { const P = paSim(); if (P) { rows.push(['Likely range in 24h (90%)', fmtPx(P.q[23].p5) + ' – ' + fmtPx(P.q[23].p95)]); } else rows.push(['Price Paths', 'needs 101 closed 1h candles']); } catch (e) {}
      return K.kv(rows) + (BQ.Asset.isBTC() ? '' : `<p class="note">These tools were built and tested on Bitcoin. On ${esc(BQ.Asset.cur.sym)} they are untested.</p>`); },
    'as-more': () => { const A = BQ.Asset; if (A.isStock()) { const t = A.tick(); return t ? K.kv([['Name', t.name || A.cur.name], ['Exchange', t.exch || '—'], ['Volume today', U.fin(t.vol) ? t.vol.toLocaleString() : '—'], ['Average volume', U.fin(t.avgVol) ? t.avgVol.toLocaleString() : '—'], ['Previous close', fmtPx(t.prev)]]) : K.wait('Loading quote…'); }
      const L5 = A.menu.lines['5m'], L15 = A.menu.lines['15m'], k = A.cur.pm; return `<p>5-minute: ${lineCell(L5, k)}</p><p>15-minute: ${lineCell(L15, k)}</p><p class="note">From Polymarket via your Blinko line connector. Forecasting agents run on Bitcoin only for now.</p>`; },
  },
  charts: { 'as-fig': { every: 5000, draw: (g, W, H) => { const B = BQ.Asset.bars('1h').slice(-168); if (B.length < 3) return Ch.empty(g, W, H, 'Waiting for 1-hour candles…');
    Ch.lines(g, W, H, { xType: 'time', xFmt: v => U.date(v) + ' ' + U.hm(v), yFmt: v => fmtPx(v), series: [{ x: B.map(b => b.t), y: B.map(b => b.c), color: '#e8edf5', w: 1.6, label: BQ.Asset.label() }] }); } } },
});

/* Deeper closed-candle history for Price Paths and the Chart Trader: Twelve Data (candles connector) 1h and 4h, 400 each,
   refreshed every 30 min; Crypto.com's live candles win where both have the same candle. */
const HIST = { '1h': [], '4h': [], at: {} };
const parseTS = r => { const tx = r && Array.isArray(r.content) && r.content.find(c => c && c.type === 'text'); let p = r && typeof r.payload === 'string' ? r.payload : tx ? tx.text : r && r.payload !== undefined ? r.payload : r;
  if (p && typeof p === 'object' && typeof p.text === 'string') p = p.text; if (p && typeof p === 'object' && typeof p.result === 'string') p = p.result; if (typeof p === 'string' && p.trim()[0] === '{') { try { p = JSON.parse(p); } catch (e) {} }
  const ts = s => Date.parse(String(s).trim().replace(' ', 'T') + (String(s).includes(':') ? 'Z' : 'T00:00:00Z')), rows = [];
  if (p && typeof p === 'object' && Array.isArray(p.values)) for (const v of p.values) rows.push({ t: ts(v.datetime), o: +v.open, h: +v.high, l: +v.low, c: +v.close, v: +v.volume || 0 });
  else for (const line of String(p || '').split(/\r?\n/)) { const a = line.split(/[;,]/); if (a.length >= 5 && /^\d{4}-\d\d-\d\d/.test(a[0])) rows.push({ t: ts(a[0]), o: +a[1], h: +a[2], l: +a[3], c: +a[4], v: +a[5] || 0 }); }
  return rows.filter(b => isFinite(b.t) && U.fin(b.c)).sort((a, b) => a.t - b.t); };
async function histLoad(tf) { const mcp = BQ.Feed && BQ.Feed.mcp; if (!mcp || (HIST.at[tf] && Date.now() - HIST.at[tf] < 30 * MIN)) return; HIST.at[tf] = Date.now();
  try { const rows = parseTS(await mcp.callTool('candles', 'get_time_series', { symbol: 'BTC/USD', interval: tf, outputsize: 400 }, { cache: false })); if (rows.length) { HIST[tf] = rows; PA.key = 0; update(true); } } catch (e) { HIST.at[tf] = Date.now() - 25 * MIN; console.warn('[BQ history ' + tf + ']', e); } }
const closedBars = tf => { if (BQ.Asset && !BQ.Asset.isBTC()) return BQ.Asset.closed(tf); const ms = { '1h': 60, '4h': 240 }[tf] * MIN, now = U.now(), m = new Map(); histLoad(tf);
  for (const b of HIST[tf]) if (b.t + ms <= now) m.set(b.t, b);
  for (const b of S.bars(tf)) if (U.fin(b.o) && U.fin(b.c) && b.t + ms <= now) m.set(b.t, { t: b.t, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v || 0 });
  return [...m.values()].sort((a, b) => a.t - b.t).slice(-400); };

/* Price Paths: paths.js fan of 1,000 simulated 48h paths from closed 1h candles; 5-year calibration in kb/paths */
const PA = { key: 0, S: null, bt: null, ld: 0 };
const paSim = () => { if (!BQ.Paths) return null; const B = closedBars('1h'); if (B.length < 101) return null; const k = (BQ.Asset ? BQ.Asset.cur.sym : '') + B[B.length - 1].t; if (PA.key !== k) { PA.key = k; PA.S = BQ.Paths.sim(B); PA.B = B; } return PA.S; };
const paLoad = async () => { if (PA.ld || !BQ.Store || !BQ.Store.ok) return; PA.ld = 1; try { const d = await BQ.Store.get('kb/paths'); if (d && d.horizons) { PA.bt = d; update(true); } } catch (e) {} };
page({ id: 'paths', title: 'Price Paths',
  html: () => `${assetBar()}<section class="hero"><div class="hd"><h1>Price Paths</h1><p class="lede">1,000 possible next-48-hour paths for ${BQ.Asset ? esc(BQ.Asset.cur.name) : 'Bitcoin'}, built from its own last 300 hours of moves (random 6-hour stretches stitched together, scaled to today's volatility, no up or down drift assumed). It shows how far price could plausibly go, not which way. Inspired by Kronos and TimesFM fan charts.</p></div>${K.slot('pa-top', 'tiles')}</section>
  ${K.card('Fan: next 48 hours', K.fig('pa-fan', 400), { sub: 'Dark band: middle 50% of paths. Light band: middle 90%. Line: the median path.' })}
  <div class="cols">${K.card('Odds by level', K.slot('pa-odds'), { sub: 'Share of the 1,000 paths. "Touched" = reached the level at any hourly close in 48h.' })}${K.card('Chart Trader plan across the paths', K.slot('pa-plan'))}</div>
  ${K.card('Is the fan honest? 5-year check', K.slot('pa-bt'), { sub: 'Every day from Jan 2022 to Dec 2026: the fan built from the 300 hours before, then where the real price landed.' })}`,
  slots: {
    'pa-top': () => { const S = paSim(); if (!S) return K.tile('Paths', 'waiting', 'needs 101 closed 1h candles'); const a = S.q[23], b = S.q[47];
      return [K.tile('Now (last 1h close)', U.usd(S.p0, 0)), K.tile('Likely range in 24h (90%)', U.usd(a.p5, 0) + ' – ' + U.usd(a.p95, 0)), K.tile('Likely range in 48h (90%)', U.usd(b.p5, 0) + ' – ' + U.usd(b.p95, 0)), K.tile('Hourly volatility', U.pct(S.vol, 2), '× ' + S.k.toFixed(2) + ' vs 300h average')].join(''); },
    'pa-odds': () => { const S = paSim(); if (!S) return K.wait('Waiting for candles…'); const P = BQ.Paths;
      return K.table(['Level', 'Price', 'Above in 24h', 'Above in 48h', 'Touched in 48h'], [-0.05, -0.03, -0.01, 0.01, 0.03, 0.05].map(f => { const x = S.p0 * (1 + f); return [U.spct(f, 0), U.usd(x, 0), U.pct(P.above(S, x, 24), 0), U.pct(P.above(S, x, 48), 0), U.pct(P.touch(S, x), 0)]; })); },
    'pa-plan': () => { const S = paSim(), { p } = typeof ctNow === 'function' ? ctNow() : {}; if (!S || !p) return `<p class="note">Needs the Chart Trader's latest 4h read.</p>`; const P = BQ.Paths, a = P.plan(S, p.side, p.stop, p.t1), b = P.plan(S, p.side, p.stop, p.t2);
      return K.kv([['Plan', (p.score >= BQ.Trader.TH ? '' : 'WAIT (for reference) · ') + (p.side > 0 ? 'LONG' : 'SHORT') + ' from ' + U.usd(p.entry, 0), p.side > 0 ? 'u' : 'd'], ['Stop', U.usd(p.stop, 0)], ['Target 1 before stop', U.pct(a.win, 0) + ' (stop first ' + U.pct(a.loss, 0) + ')'], ['Target 2 before stop', U.pct(b.win, 0) + ' (stop first ' + U.pct(b.loss, 0) + ')'], ['Neither within 48h', U.pct(b.open, 0)]]) + `<p class="note">These paths assume no drift, so they show what the volatility alone allows. About 50/50 for target 1 is what an even bet looks like.</p>`; },
    'pa-bt': () => { paLoad(); const b = PA.bt; if (!b) return K.wait('Loading the check…');
      return K.table(['Horizon', 'Days tested', 'Real price inside the 90% band', 'Inside the 50% band', 'Ended above the median'], b.horizons.map(h => [h.h + 'h', String(h.n), { v: U.pct(h.in90, 1), c: h.in90 < 0.88 ? 'd' : '' }, U.pct(h.in50, 1), U.pct(h.above, 1)])) +
        `<p class="note">The 50% band is about right. The 90% band caught ${U.pct(b.horizons[0].in90, 0)}–${U.pct(b.horizons[1].in90, 0)} instead of 90%: Bitcoin's big moves come a bit more often than the fan expects, so treat the outer band as slightly too narrow. The median is not a direction call (about half ended above it, as intended).</p>`; },
  },
  charts: { 'pa-fan': { every: 10000, draw: (g, W, H) => { const S = paSim(); if (!S) return Ch.empty(g, W, H, 'Waiting for 101 closed 1-hour candles…');
    const hist = PA.B.slice(-72), HR = 3600000, xs = S.q.map(q => S.t + q.h * HR), x0 = [S.t].concat(xs), q = k => [S.p0].concat(S.q.map(z => z[k]));
    Ch.lines(g, W, H, { xType: 'time', xFmt: v => U.date(v) + ' ' + U.hm(v), yFmt: v => '$' + Math.round(v).toLocaleString(), series: [
      { x: x0, y: q('p5'), y2: q('p95'), fill: 'rgba(90,169,255,0.12)', label: '90% of paths' }, { x: x0, y: q('p25'), y2: q('p75'), fill: 'rgba(90,169,255,0.28)', label: '50% of paths' },
      { x: hist.map(b => b.t), y: hist.map(b => b.c), color: '#e8edf5', w: 1.6, label: 'BTC (1h closes)' }, { x: x0, y: q('p50'), color: pal.gold, w: 1.4, dash: [5, 4], label: 'median path' }] }); } } },
});

/* AI Chart Trader: trader.js scores each closed 4h candle; paper desk in trader/desk; 5-year backtest in kb/chartrader */
const CT = { desks: {}, loaded: {}, btLoaded: 0, bt: null, at: 0 };
const ctKey = () => !BQ.Asset || BQ.Asset.isBTC() ? 'BTC' : (BQ.Asset.isStock() ? 'stock-' : '') + BQ.Asset.cur.sym, ctPath = k => k === 'BTC' ? 'trader/desk' : 'trader/desk-' + k;
const ctDesk = () => CT.desks[ctKey()] || (CT.desks[ctKey()] = {});
const ctBars = () => closedBars('4h');
const ctNow = () => { const B = ctBars(); if (B.length < 201 || !BQ.Trader) return { B, p: null }; const i = B.length - 1, w0 = Math.max(0, i - 299), smc = BQ.SMC.read(B.slice(w0), 5); smc.off = -w0; return { B, p: BQ.Trader.score(B, i, BQ.Trader.prep(B), smc) }; };
async function ctTick() {
  if (!BQ.Trader || !BQ.Store || !BQ.Store.ok) return;
  const key = ctKey(), path = ctPath(key), sym = key.replace('stock-', '');
  if (!CT.btLoaded) { CT.btLoaded = 1; try { const b = await BQ.Store.get('kb/chartrader'); if (b && b.trades) CT.bt = b; } catch (e) {} }
  if (!CT.loaded[key]) { CT.loaded[key] = 1; try { const d = await BQ.Store.get(path); if (d && d.p) CT.desks[key] = Object.assign(d.p, CT.desks[key] || {}); } catch (e) {} }
  const { B, p } = ctNow(); if (!p || ctKey() !== key) return; const desk = ctDesk();
  for (const k in desk) { const q = desk[k]; if (q.done) continue; const i = B.findIndex(b => b.t === q.t); if (i < 0) continue; const o = BQ.Trader.resolve(B, { ...q, i }); if (o && o.bars >= 1 && (i + o.bars < B.length - 1 || o.bars >= BQ.Trader.HOLD)) { q.done = 1; q.r = +o.r.toFixed(3); BQ.Store.patch(path, {}, { p: { [k]: q } }); BQ.Bus.emit('trader.plan', { txt: `${sym} 4h paper plan closed: ${q.side > 0 ? 'long' : 'short'} ${q.r >= 0 ? '+' : ''}${q.r.toFixed(2)}R` }); } }
  const open = Object.values(desk).some(q => !q.done), k = String(p.t);
  if (p.score >= BQ.Trader.TH && !open && !desk[k]) { const q = { t: p.t, side: p.side, score: p.score, entry: p.entry, stop: p.stop, t1: p.t1, t2: p.t2 }; desk[k] = q; BQ.Store.patch(path, {}, { p: { [k]: q } }); BQ.Bus.emit('trader.plan', { txt: `${sym} 4h paper plan: ${p.side > 0 ? 'LONG' : 'SHORT'} at $${Math.round(p.entry).toLocaleString()}, score ${p.score}` }); }
}
page({ id: 'trader', title: 'AI Chart Trader',
  html: () => `${assetBar()}<section class="hero"><div class="hd"><h1>AI Chart Trader</h1><p class="lede">Each closed 4-hour candle gets a 0–100 score from a fixed checklist (trend, structure, momentum, location, 30-day backdrop). At ${BQ.Trader ? BQ.Trader.TH : 70}+ it writes a paper plan: side, entry, stop (1.5 ATR) and two targets (1R, 2R). Below that it says WAIT. Paper only; not financial advice.</p></div></section>
  <div class="cols">${K.card('Latest closed 4h candle', K.slot('ct-now'))}${K.card('Checklist', K.slot('ct-parts'))}</div>
  <div class="cols">${K.card('Paper desk', K.slot('ct-desk'), { sub: 'One plan at a time. Half off at T1 and stop to entry, rest at T2, or close after 48h. 6 bp fees. R = multiples of the risk to the stop.' })}${K.card('5-year backtest (2022 → Dec 2026)', K.slot('ct-bt'), { sub: 'Same code, every 4h candle, nothing fitted. Stop counted first when a candle hits both.' })}</div>`,
  slots: {
    'ct-now': () => { const { B, p } = ctNow(); if (!p) return K.wait(`Needs 201 closed 4h candles (have ${B.length}).`); const go = p.score >= BQ.Trader.TH;
      return K.kv([['Candle closed', U.date(p.t + 240 * MIN) + ' ' + U.hm(p.t + 240 * MIN)], ['Score', p.score + ' / 100', go ? (p.side > 0 ? 'u' : 'd') : ''], ['Call', go ? (p.side > 0 ? 'LONG' : 'SHORT') : 'WAIT', go ? (p.side > 0 ? 'u' : 'd') : ''], ['Entry', U.usd(p.entry, 0)], ['Stop', U.usd(p.stop, 0)], ['Target 1 / 2', U.usd(p.t1, 0) + ' / ' + U.usd(p.t2, 0)], ['30-day return', U.spct(p.r30, 1), sgnCls(p.r30)], ['RSI', p.rsi.toFixed(0)]]) + (go ? '' : `<p class="note">WAIT: score under ${BQ.Trader.TH}. Levels shown for reference only.</p>`); },
    'ct-parts': () => { const { p } = ctNow(); if (!p) return ''; return K.table(['Check (for a ' + (p.side > 0 ? 'long' : 'short') + ')', 'Points'], p.parts.map(x => [x.name, { v: x.pts + ' / ' + x.max, c: x.pts ? 'u' : '' }])); },
    'ct-desk': () => { const L = Object.values(ctDesk()).sort((a, b) => b.t - a.t); if (!L.length) return `<p class="note">No paper plans yet. The first one opens when a closed 4h candle scores ${BQ.Trader ? BQ.Trader.TH : 70}+ (keep the tab open).</p>`; const d = L.filter(q => q.done);
      return K.kv([['Plans', String(L.length)], ['Closed', String(d.length)], ['Total', d.length ? (Q.sum(d.map(q => q.r)) >= 0 ? '+' : '') + Q.sum(d.map(q => q.r)).toFixed(2) + 'R' : '—', d.length ? sgnCls(Q.sum(d.map(q => q.r))) : '']]) + K.table(['Opened', 'Side', 'Score', 'Entry', 'Stop', 'Result'], L.slice(0, 12).map(q => [U.date(q.t + 240 * MIN) + ' ' + U.hm(q.t + 240 * MIN), { v: q.side > 0 ? 'LONG' : 'SHORT', c: q.side > 0 ? 'u' : 'd' }, String(q.score), U.usd(q.entry, 0), U.usd(q.stop, 0), q.done ? { v: (q.r >= 0 ? '+' : '') + q.r.toFixed(2) + 'R', c: sgnCls(q.r) } : 'open'])); },
    'ct-bt': () => { if (BQ.Asset && !BQ.Asset.isBTC()) return `<p class="note">The 5-year backtest was run on Bitcoin. ${esc(BQ.Asset.cur.sym)} has not been backtested yet, so treat its scores as untested.</p>`; const b = CT.bt; if (!b) return K.wait('Loading backtest…'); const f = s => (s.avgR >= 0 ? '+' : '') + s.avgR.toFixed(3) + 'R';
      return K.kv([['Trades at ' + b.th + '+', String(b.trades.n)], ['Average per trade', f(b.trades), sgnCls(b.trades.avgR)], ['Win rate', U.pct(b.trades.win, 1)], ['t-stat', b.trades.t.toFixed(2)], ['Verdict', Math.abs(b.trades.t) < 2 ? 'No proven edge yet' : b.trades.t > 0 ? 'Edge' : 'Loses', Math.abs(b.trades.t) < 2 ? '' : sgnCls(b.trades.t)]]) +
        '<h4>By year</h4>' + K.table(['Year', 'Trades', 'Avg', 'Win'], b.byYear.map(y => [String(y.year), String(y.n), { v: f(y), c: sgnCls(y.avgR) }, U.pct(y.win, 0)])) +
        '<h4>Does a higher score do better? (every candle, overlapping)</h4>' + K.table(['Score', 'Candles', 'Avg', 'Win'], b.buckets.map(y => [y.score, String(y.n), { v: f(y), c: sgnCls(y.avgR) }, U.pct(y.win, 0)])); },
  },
});

/* Smart Money: smc.js (port of joshyattridge/smart-money-concepts, MIT) on closed candles */
const SMCV = { tf: '15m', len: 10, seen: new Set(), lastRun: 0 };
const smcBars = (tf, btc) => { const ms = { '5m': 5, '15m': 15, '1h': 60, '4h': 240 }[tf] * MIN, now = U.now(); return (btc || !BQ.Asset || BQ.Asset.isBTC() ? S.bars(tf) : BQ.Asset.bars(tf)).filter(b => U.fin(b.o) && U.fin(b.c) && b.t + ms <= now).slice(-400).map(b => ({ t: b.t, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v || 0 })); };
const smcRead = (tf, len, btc) => { const B = smcBars(tf, btc); return B.length >= len * 3 ? { B, R: BQ.SMC.read(B, len) } : { B, R: null }; };
function smcWatch() {   // every minute: new signals on 15m bars (swing length 10) go to the activity feed
  if (!BQ.SMC || Date.now() - SMCV.lastRun < 60000) return; SMCV.lastRun = Date.now();
  const { B, R } = smcRead('15m', 10, true); if (!R) return; const lastK = B.length - 1;
  for (const e of R.log) { if (e.k < lastK - 1) break; const key = e.kind + B[e.k].t + e.level.toFixed(0); if (SMCV.seen.has(key)) continue; SMCV.seen.add(key);
    if (SMCV.primed) BQ.Bus.emit('smc.signal', { txt: `15m ${e.kind} ${e.dir > 0 ? 'bullish' : 'bearish'} at $${Math.round(e.level).toLocaleString()}` }); }
  SMCV.primed = true;
}
page({ id: 'smc', title: 'Smart Money', cls: 'smcpage',
  html: () => `${assetBar()}<section class="hero"><div class="hd"><h1>Smart Money</h1><p class="lede">Market structure the way ICT traders read it: swing highs and lows, break of structure (BOS), change of character (CHoCH), order blocks, fair value gaps and liquidity sweeps. Ported line by line from the open-source smart-money-concepts library and checked against it. Signals are stamped when they became knowable, never with hindsight.</p></div></section>
  ${K.card('Chart', K.slot('smc-ctl') + K.fig('smc-fig', 460) + `<p class="note">Zones: green = bullish order block, red = bearish order block, blue = open fair value gap. Dashed = liquidity not yet swept. Triangles = BOS / CHoCH (where it was confirmed) and sweeps.</p>`)}
  <div class="cols">${K.card('Read now', K.slot('smc-read'))}${K.card('Signal log', K.slot('smc-log'), { sub: 'Newest first. Time = the candle on which the signal could first be known. New 15-minute signals also appear in the activity feed.' })}</div>`,
  slots: {
    'smc-ctl': () => `<div class="vsctl">${K.seg('smcTf', [['5m', '5m'], ['15m', '15m'], ['1h', '1h'], ['4h', '4h']], SMCV.tf)}${K.seg('smcLen', [[5, 'swing 5'], [10, 'swing 10'], [20, 'swing 20']], SMCV.len)}</div>`,
    'smc-read': () => { const { B, R } = smcRead(SMCV.tf, SMCV.len); if (!R) return K.wait(`Needs at least ${SMCV.len * 3} closed ${SMCV.tf} candles (have ${B.length}).`); const p = B[B.length - 1].c, st = R.bc[R.bc.length - 1];
      const obA = R.ob.filter(o => !o.breaker), bull = obA.filter(o => o.dir === 1 && o.top < p).sort((a, b) => b.top - a.top)[0], bear = obA.filter(o => o.dir === -1 && o.bottom > p).sort((a, b) => a.bottom - b.bottom)[0];
      const liq = R.liq.filter(q => !q.swept), up = liq.filter(q => q.level > p).sort((a, b) => a.level - b.level)[0], dn = liq.filter(q => q.level < p).sort((a, b) => b.level - a.level)[0], gaps = R.fvg.filter(g => !g.mit);
      return K.kv([['Structure', st ? `${st.choch ? 'CHoCH' : 'BOS'} ${(st.choch || st.bos) > 0 ? 'bullish' : 'bearish'} (${U.hm(B[st.known].t)})` : 'no break yet', st ? sgnCls(st.choch || st.bos) : ''], ['Nearest bullish order block below', bull ? U.usd(bull.bottom, 0) + '–' + U.usd(bull.top, 0) : 'none'], ['Nearest bearish order block above', bear ? U.usd(bear.bottom, 0) + '–' + U.usd(bear.top, 0) : 'none'], ['Open fair value gaps', String(gaps.length)], ['Unswept liquidity above', up ? U.usd(up.level, 0) : 'none'], ['Unswept liquidity below', dn ? U.usd(dn.level, 0) : 'none'], ['Swings found', String(R.swings.length)]]); },
    'smc-log': () => { const { B, R } = smcRead(SMCV.tf, SMCV.len); if (!R || !R.log.length) return `<p class="note">No signals yet.</p>`;
      return K.table(['Time', 'Signal', 'Side', 'Level'], R.log.slice(0, 14).map(e => [U.hm(B[e.k].t), e.kind, { v: e.dir > 0 ? 'Bullish' : 'Bearish', c: e.dir > 0 ? 'u' : 'd' }, U.usd(e.level, 0)])); },
  },
  charts: { 'smc-fig': { every: 5000, draw: (g, W, H) => { const { B, R } = smcRead(SMCV.tf, SMCV.len); if (!R) return Ch.empty(g, W, H, 'Waiting for enough closed candles…');
    const ms = { '5m': 5, '15m': 15, '1h': 60, '4h': 240 }[SMCV.tf] * MIN, zones = [], levels = [], marks = [];
    for (const o of R.ob) if (!o.breaker) zones.push({ t0: B[o.i].t, hi: o.top, lo: o.bottom, color: o.dir > 0 ? 'rgba(32,212,154,.16)' : 'rgba(255,77,106,.16)', edge: o.dir > 0 ? 'rgba(32,212,154,.5)' : 'rgba(255,77,106,.5)' });
    for (const f of R.fvg) if (!f.mit) zones.push({ t0: B[f.i].t, hi: f.top, lo: f.bottom, color: 'rgba(39,211,245,.12)' });
    for (const q of R.liq) if (!q.swept) levels.push({ p: q.level, color: q.dir > 0 ? 'rgba(255,77,106,.7)' : 'rgba(32,212,154,.7)', dash: [4, 4], tag: 'liq' });
    for (const e of R.bc) marks.push({ t: B[e.known].t, p: e.level, up: (e.choch || e.bos) > 0, color: (e.choch || e.bos) > 0 ? '#20d49a' : '#ff4d6a', text: e.choch ? 'CHoCH' : 'BOS' });
    for (const q of R.liq) if (q.swept) marks.push({ t: B[q.swept].t, p: q.level, up: q.dir < 0, color: '#f5c542', text: 'sweep' });
    Ch.candles(g, W, H, { bars: B, n: 140, dt: ms, zones, levels, marks }); } } },
  events: { smcTf: b => { SMCV.tf = b.dataset.v; update(true); }, smcLen: b => { SMCV.len = +b.dataset.v; update(true); } },
});

/* Order Flow: resting-liquidity heatmap, delta, open interest and walls (flow.js; design after flowsurface, re-implemented) */
const FLC = [[8, 12, 30], [20, 60, 140], [39, 211, 245], [245, 197, 66], [255, 255, 255]];
const flCol = v => { v = Math.max(0, Math.min(1, v)) * (FLC.length - 1); const i = Math.min(FLC.length - 2, Math.floor(v)), f = v - i, a = FLC[i], b = FLC[i + 1]; return `rgb(${a.map((x, k) => Math.round(x + (b[k] - x) * f)).join(',')})`; };
function flHeat(g, W, H) {
  const F = BQ.Flow, sn = F && F.snaps; if (!sn || sn.length < 3) return Ch.empty(g, W, H, 'Building the heatmap from the live book…');
  const padR = 64, padB = 18, w = W - padR, h = H - padB, t1 = sn[sn.length - 1].t, t0 = Math.max(sn[0].t, t1 - 30 * MIN), mid = sn[sn.length - 1].mid, span = mid * 0.0035, lo = mid - span, hi = mid + span;
  const x = t => (t - t0) / (t1 - t0 || 1) * w, y = p => h - (p - lo) / (hi - lo) * h, cell = Math.max(2, h / ((hi - lo) / 5));
  g.fillStyle = '#05070d'; g.fillRect(0, 0, w, h);
  let all = []; for (const s of sn) for (const q of s.lv.values()) all.push(q); all.sort((a, b) => a - b); const p95 = all[Math.floor(all.length * 0.97)] || 1;
  for (let i = 0; i < sn.length; i++) { const s = sn[i]; if (s.t < t0) continue; const x0 = x(s.t), x1 = i + 1 < sn.length ? x(sn[i + 1].t) : w; for (const [p, q] of s.lv) { if (p < lo || p > hi) continue; g.fillStyle = flCol(Math.log1p(q) / Math.log1p(p95)); g.fillRect(x0, y(p) - cell / 2, Math.max(1, x1 - x0 + 0.5), cell); } }
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.2; g.beginPath(); sn.forEach((s, i) => { if (s.t < t0) return; const px = x(s.t), py = y(s.mid); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke();
  for (const tr of M.trades) { if (tr.t < t0 || tr.p < lo || tr.p > hi) continue; const r = Math.min(9, 1.2 + Math.sqrt(tr.q) * 4); g.fillStyle = tr.s > 0 ? 'rgba(32,212,154,.55)' : 'rgba(255,77,106,.55)'; g.beginPath(); g.arc(x(tr.t), y(tr.p), r, 0, 6.283); g.fill(); }
  for (const wl of BQ.Flow.biggest().slice(0, 4)) { if (wl.p < lo || wl.p > hi) continue; g.strokeStyle = wl.side === 'bid' ? '#20d49a' : '#ff4d6a'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(x(wl.firstT), y(wl.p)); g.lineTo(w, y(wl.p)); g.stroke(); g.setLineDash([]); }
  g.fillStyle = '#8695a7'; g.font = '11px "IBM Plex Mono", monospace'; g.textAlign = 'left';
  for (let k = 0; k <= 4; k++) { const p = lo + (hi - lo) * k / 4; g.fillText('$' + Math.round(p).toLocaleString(), w + 6, y(p) + 4); }
  g.textAlign = 'center'; for (let k = 0; k <= 3; k++) { const t = t0 + (t1 - t0) * k / 3; g.fillText(U.hm(t), Math.min(w - 20, Math.max(20, x(t))), H - 4); }
}
function flDelta(g, W, H) {
  const d = BQ.Flow ? BQ.Flow.delta(60).filter(b => b.bv + b.sv > 0) : []; if (d.length < 3) return Ch.empty(g, W, H, 'Needs a few minutes of live trades');
  const padR = 64, w = W - padR, h = H - 18, mx = Math.max(...d.map(b => Math.abs(b.d))) || 1, cmx = Math.max(...d.map(b => Math.abs(b.cum))) || 1, bw = w / d.length;
  g.strokeStyle = 'rgba(148,180,220,.15)'; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  d.forEach((b, i) => { const bh = b.d / mx * h * 0.45; g.fillStyle = b.d >= 0 ? 'rgba(32,212,154,.7)' : 'rgba(255,77,106,.7)'; g.fillRect(i * bw + 1, h / 2 - Math.max(bh, 0), Math.max(1, bw - 2), Math.abs(bh)); });
  g.strokeStyle = '#f5c542'; g.lineWidth = 1.6; g.beginPath(); d.forEach((b, i) => { const px = i * bw + bw / 2, py = h / 2 - b.cum / cmx * h * 0.45; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke();
  g.fillStyle = '#8695a7'; g.font = '11px "IBM Plex Mono", monospace'; g.textAlign = 'left'; g.fillText('bars: buy − sell per minute', 4, 12); g.fillStyle = '#f5c542'; g.fillText('line: cumulative ' + (d[d.length - 1].cum >= 0 ? '+' : '') + d[d.length - 1].cum.toFixed(1) + ' BTC', 4, 26);
  g.fillStyle = '#8695a7'; g.textAlign = 'center'; g.fillText(U.hm(d[0].t), 24, H - 4); g.fillText(U.hm(d[d.length - 1].t), w - 24, H - 4);
}
page({ id: 'flow', title: 'Order Flow', cls: 'flowpage',
  html: () => `${BQ.Asset && !BQ.Asset.isBTC() ? `<div class="abar">Order Flow reads Bitcoin's order book. Other assets: coming later. <a href="#menu">Main Menu</a></div>` : ''}<section class="hero"><div class="hd"><h1>Order Flow</h1><p class="lede">Where the resting orders sit, who is hitting them, and when a big wall disappears. Live Crypto.com book (50 levels every 2 s) and trade tape. Design after flowsurface.</p></div></section>
  ${K.card('Liquidity heatmap · last 30 minutes', K.fig('fl-heat', 420) + `<p class="note">Brighter = more BTC resting at that price ($5 buckets). Dots = trades (green bought, red sold; size = amount). Dashed lines = current walls.</p>`)}
  <div class="cols">${K.card('Delta · last 60 minutes', K.fig('fl-delta', 220))}${K.card('Open interest · perpetual', K.fig('fl-oi', 220) + K.slot('fl-oin'))}</div>
  <div class="cols">${K.card('Walls now', K.slot('fl-walls'), { sub: 'A wall = a $5 price bucket holding at least 4× the typical bucket and at least 3 BTC, within the 50 visible levels.' })}${K.card('Wall log', K.slot('fl-log'), { sub: 'Pulled = the wall vanished before price reached it (often spoofing or a change of mind). Traded through = price reached it and ate it. Walls that last under 10 s are ignored.' })}</div>`,
  slots: {
    'fl-walls': () => { const W = BQ.Flow ? BQ.Flow.biggest().slice(0, 8) : []; if (!W.length) return `<p class="note">No walls right now.</p>`; const p = M.price;
      return K.table(['Side', 'Price', 'Size', 'Distance', 'Standing for'], W.map(w => [{ v: w.side === 'bid' ? 'BID' : 'ASK', c: w.side === 'bid' ? 'u' : 'd' }, U.usd(w.p, 0), w.q.toFixed(2) + ' BTC', fin(p) ? ((w.p / p - 1) * 100).toFixed(2) + '%' : '—', Math.round((U.now() - w.firstT) / 1000) + ' s'])); },
    'fl-log': () => { const E2 = BQ.Flow ? BQ.Flow.events : []; if (!E2.length) return `<p class="note">No walls pulled or traded through yet. They appear here and in the activity feed.</p>`;
      return K.table(['Time', 'Wall', 'Biggest', 'What happened', 'Lasted'], E2.slice(0, 12).map(e => [U.hm(e.t), (e.side === 'bid' ? 'Bid ' : 'Ask ') + U.usd(e.p, 0), e.max.toFixed(2) + ' BTC', { v: e.kind === 'pulled' ? 'Pulled' : 'Traded through', c: e.kind === 'pulled' ? 'd' : '' }, Math.round(e.age / 1000) + ' s'])); },
    'fl-oin': () => { const h = M.oiHist; if (!h || h.length < 2) return ''; const a = h[0], b = h[h.length - 1], d = b.oi - a.oi; return `<p class="note">${U.fmt ? '' : ''}Open interest ${b.oi.toLocaleString(undefined, { maximumFractionDigits: 1 })} · ${d >= 0 ? '+' : ''}${d.toLocaleString(undefined, { maximumFractionDigits: 1 })} since ${esc(U.hm(a.t))}. Rising with price = new longs; rising as price falls = new shorts.</p>`; },
  },
  charts: { 'fl-heat': { every: 2000, draw: flHeat }, 'fl-delta': { every: 3000, draw: flDelta },
    'fl-oi': { every: 6000, draw: (g, W, H) => { const h = M.oiHist || []; if (h.length < 2) return Ch.empty(g, W, H, 'Collecting open interest…'); Ch.lines(g, W, H, { xType: 'time', xFmt: v => U.hm(v), series: [{ x: h.map(p => p.t), y: h.map(p => p.oi), color: '#a78bfa', label: 'open interest' }], yFmt: v => v.toLocaleString(undefined, { maximumFractionDigits: 0 }) }); } } },
});

/* Session Replay: a hidden past Bitcoin session, 78 five-minute bars, paper trading only.
   Fills: market orders at the next bar's open ± 1 bp (2 bp spread), 0.02% commission ($1 min); stops at the stop price
   less 0.03% slippage; if a bar touches both stop and target, the stop is assumed first. Up to 2× margin. Flat at the bell. */
const SIM = { ph: 'idle', bars: [], i0: 0, k: 0, spd: 2000, timer: null, eq0: 100000, cash: 100000, pos: null, fills: [], curve: [], day: null, err: '', sz: 1, slP: 0.5, tpP: 1, best: null };
const SIMN = 78, SIMOPEN = (14 * 60 + 30) * MIN, utc = t => new Date(t).toISOString().slice(11, 16);
const simPx = () => { const b = SIM.bars[SIM.i0 + SIM.k - 1]; return b ? b.c : NaN; };
const simEq = () => SIM.cash + (SIM.pos ? SIM.pos.q * simPx() : 0);
const simCost = n => Math.max(1, Math.abs(n) * 0.0002);
async function simLoad() {
  const mcp = BQ.Feed && BQ.Feed.mcp; if (!mcp) { SIM.err = 'Waiting for the connectors…'; update(true); return; }
  simStop(); Object.assign(SIM, { ph: 'loading', err: '', k: 0, cash: SIM.eq0, pos: null, fills: [], curve: [] }); update(true);
  try {
    for (let tries = 0; tries < 3; tries++) {
      const back = 3 + Math.floor(Math.random() * 360), day = U.floorT(Date.now(), DAY) - back * DAY, ds = d => new Date(d).toISOString().slice(0, 10);
      const r = await mcp.callTool('candles', 'get_time_series', { symbol: 'BTC/USD', interval: '5min', start_date: ds(day - DAY), end_date: ds(day + DAY), outputsize: 5000 }, { cache: false });
      const tx = r && Array.isArray(r.content) && r.content.find(c => c && c.type === 'text'); let p = r && typeof r.payload === 'string' ? r.payload : tx ? tx.text : r && r.payload; if (p && typeof p === 'object' && typeof p.text === 'string') p = p.text; if (p && typeof p === 'object' && typeof p.result === 'string') p = p.result;
      const bars = []; for (const line of String(p || '').split(/\r?\n/)) { const a = line.split(';'); if (a.length < 5 || !/^\d{4}-\d\d-\d\d /.test(a[0])) continue; const t = Date.parse(a[0].replace(' ', 'T') + 'Z'), o = +a[1], h = +a[2], l = +a[3], c = +a[4]; if (isFinite(t) && c > 0) bars.push({ t, o, h, l, c, v: 0 }); }
      bars.sort((x, y) => x.t - y.t); const i0 = bars.findIndex(b => b.t === day + SIMOPEN);
      if (i0 >= 40 && i0 + SIMN <= bars.length && bars[i0 + SIMN - 1].t === day + SIMOPEN + (SIMN - 1) * 5 * MIN) { Object.assign(SIM, { bars: bars.slice(i0 - 60, i0 + SIMN), i0: 60, day, ph: 'ready' }); update(true); return; }
    }
    throw new Error('No complete session came back from Twelve Data. Try again.');
  } catch (e) { SIM.ph = 'idle'; SIM.err = String((e && e.message) || e).slice(0, 160); update(true); }
}
function simStop() { if (SIM.timer) { clearInterval(SIM.timer); SIM.timer = null; } }
function simFill(side, qty, px, why) { const n = qty * px, fee = simCost(n); SIM.cash -= n + fee; SIM.fills.unshift({ t: SIM.bars[SIM.i0 + SIM.k - 1].t, side, qty, px, fee, why });
  if (!SIM.pos) SIM.pos = { q: qty, e: px }; else { const q = SIM.pos.q + qty; if (Math.abs(q) < 1e-9) SIM.pos = null; else if (Math.sign(q) === Math.sign(SIM.pos.q) && Math.abs(q) > Math.abs(SIM.pos.q)) SIM.pos = { ...SIM.pos, q, e: (SIM.pos.e * SIM.pos.q + px * qty) / q }; else SIM.pos = { ...SIM.pos, q, e: Math.sign(q) === Math.sign(SIM.pos.q) ? SIM.pos.e : px }; } }   // reduced: same entry; flipped: new entry
function simStep() {
  if (SIM.ph !== 'run' && SIM.ph !== 'paused') return; if (SIM.k >= SIMN) return simEnd();
  SIM.k++; const b = SIM.bars[SIM.i0 + SIM.k - 1];
  if (SIM.pend) { const { side } = SIM.pend, px = b.o * (1 + side * 0.0001), eq = simEq(), cur = SIM.pos ? SIM.pos.q : 0, q = (SIM.pend.close ? 0 : side * SIM.sz * eq / px) - cur;   // order sets the position to the chosen size and side
    if (Math.abs(q) > 1e-9) simFill(Math.sign(q), q, px, SIM.pend.close ? 'close' : side > 0 ? 'buy' : 'sell');
    if (SIM.pos && !SIM.pend.close) { const d = Math.sign(SIM.pos.q); SIM.pos.sl = SIM.slP > 0 ? SIM.pos.e * (1 - d * SIM.slP / 100) : null; SIM.pos.tp = SIM.tpP > 0 ? SIM.pos.e * (1 + d * SIM.tpP / 100) : null; }
    SIM.pend = null; }
  if (SIM.pos) { const d = Math.sign(SIM.pos.q), p = SIM.pos;
    if (p.sl && (d > 0 ? b.l <= p.sl : b.h >= p.sl)) simFill(-d, -p.q, p.sl * (1 - d * 0.0003), 'stop');
    else if (p.tp && (d > 0 ? b.h >= p.tp : b.l <= p.tp)) simFill(-d, -p.q, p.tp, 'target'); }
  SIM.curve.push({ t: b.t, v: simEq() }); if (SIM.k >= SIMN) simEnd(); update(true);
}
function simEnd() { simStop(); if (SIM.pos) simFill(-Math.sign(SIM.pos.q), -SIM.pos.q, simPx(), 'bell'); SIM.ph = 'done';
  const o = SIM.bars[SIM.i0].o, c = SIM.bars[SIM.i0 + SIMN - 1].c, res = { day: U.dayKey(SIM.day), eq: Math.round(simEq()), pnl: simEq() / SIM.eq0 - 1, hold: c / o - 1, fills: SIM.fills.length, at: Date.now() };
  SIM.last = res; if (BQ.Store && BQ.Store.ok) BQ.Store.patch('sim/results', {}, { r: { [res.at]: res } }); update(true); }
function simPlay() { simStop(); SIM.ph = 'run'; SIM.timer = setInterval(simStep, SIM.spd); }
function simRsi() { const n = SIM.i0 + SIM.k, cc = SIM.bars.slice(Math.max(0, n - 60), n).map(b => b.c); if (cc.length < 20) return NaN; let gu = 0, gd = 0; const a = 2 / 15; for (let i = 1; i < cc.length; i++) { const r = Math.log(cc[i] / cc[i - 1]); gu += a * (Math.max(r, 0) - gu); gd += a * (Math.max(-r, 0) - gd); } return gu / (gu + gd + 1e-12); }
page({ id: 'sim', title: 'Session Replay', cls: 'simpage',
  html: () => `<section class="hero"><div class="hd"><h1>Session Replay</h1><p class="lede">$100,000 of paper money and one hidden Bitcoin session: 78 five-minute bars from 14:30 UTC, a random day in the last year. Go long or short with up to 2× margin; everything closes at the bell. Can you finish ahead of simply holding Bitcoin?</p></div>${K.slot('sim-note')}</section>
  <div class="simgrid">${K.card('Session', K.slot('sim-ctl') + K.fig('sim-fig', 400) + K.slot('sim-read'))}${K.card('Order ticket', K.slot('sim-tkt'))}</div>
  <div class="cols">${K.card('Account', K.slot('sim-acct') + K.fig('sim-eq', 150))}${K.card('Fills', K.slot('sim-fills'))}</div>`,
  slots: {
    'sim-note': () => SIM.err ? `<p class="note">${esc(SIM.err)}</p>` : `<p class="note">Paper money: a simulator, not a broker and not a recommendation. Costs: 2 bp spread, 0.02% commission ($1 minimum), 0.03% slippage on stops.</p>`,
    'sim-ctl': () => { const p = SIM.ph; return `<div class="btns">${p === 'idle' || p === 'done' ? `<button class="btn" type="button" data-act="simNew">${p === 'done' ? 'New session' : 'Load a hidden session'}</button>` : ''}${p === 'loading' ? K.wait('Fetching a hidden session from Twelve Data…') : ''}${p === 'ready' || p === 'paused' ? `<button class="btn" type="button" data-act="simPlay">${p === 'ready' ? 'Open the market' : 'Resume'}</button><button class="btn" type="button" data-act="simStep">Step one bar</button>` : ''}${p === 'run' ? `<button class="btn" type="button" data-act="simPause">Pause</button>` : ''}${p === 'run' || p === 'paused' || p === 'ready' ? K.seg('simSpd', [[1000, '1 s'], [2000, '2 s'], [3000, '3 s']], SIM.spd) : ''}</div>`
      + (SIM.ph !== 'idle' && SIM.ph !== 'loading' ? `<p class="note">Bar ${SIM.k} of ${SIMN} · ${SIM.k ? esc(utc(SIM.bars[SIM.i0 + SIM.k - 1].t)) + ' UTC' : 'pre-market'} · ${SIM.ph === 'done' ? 'session was ' + esc(new Date(SIM.day).toISOString().slice(0, 10)) : 'date hidden'}</p>` : ''); },
    'sim-read': () => { if (!SIM.k) return ''; const r = simRsi(); if (!fin(r)) return ''; const x = r - 0.5, on = ab(x) > 0.15;
      return `<p class="note">RSI(14) on 5-minute bars: <b>${(100 * r).toFixed(0)}</b> · ${on ? `stretched ${x > 0 ? 'up' : 'down'}: the fade engines from the Engine Tournament would lean <b class="${x > 0 ? 'd' : 'u'}">${x > 0 ? 'DOWN' : 'UP'}</b>` : 'not stretched: the fade engines would not call'}. They were right about 53% of the time over 15 minutes on past data, not a sure thing.</p>`; },
    'sim-tkt': () => { const can = SIM.ph === 'run' || SIM.ph === 'paused'; return `<div class="simtkt"><div class="btns"><button class="btn up" type="button" data-act="simBuy" ${can ? '' : 'disabled'}>Buy · long</button><button class="btn dn" type="button" data-act="simSell" ${can ? '' : 'disabled'}>Sell · short</button><button class="btn" type="button" data-act="simFlat" ${can && SIM.pos ? '' : 'disabled'}>Close</button></div>
      <h4>Size (of equity)</h4>${K.seg('simSz', [[0.25, '25%'], [0.5, '50%'], [1, '100%'], [2, '200%']], SIM.sz)}<h4>Stop loss</h4>${K.seg('simSl', [[0, 'none'], [0.25, '0.25%'], [0.5, '0.5%'], [1, '1%']], SIM.slP)}<h4>Take profit</h4>${K.seg('simTp', [[0, 'none'], [0.5, '0.5%'], [1, '1%'], [2, '2%']], SIM.tpP)}
      <p class="note">${SIM.pend ? 'Order queued: fills at the next bar’s open.' : 'Orders fill at the next bar’s open.'}</p></div>`; },
    'sim-acct': () => { if (SIM.ph === 'idle' || SIM.ph === 'loading') return ''; const eq = simEq(), o = SIM.bars[SIM.i0].o, hold = SIM.k ? simPx() / o - 1 : 0, p = SIM.pos;
      return K.kv([['Equity', U.usd(eq, 0), sgnCls(eq - SIM.eq0)], ['Session P&L', (eq >= SIM.eq0 ? '+' : '') + U.pct(eq / SIM.eq0 - 1, 2), sgnCls(eq - SIM.eq0)], ['Holding Bitcoin instead', (hold >= 0 ? '+' : '') + U.pct(hold, 2), sgnCls(hold)], ['Position', p ? (p.q > 0 ? 'Long ' : 'Short ') + Math.abs(p.q).toFixed(4) + ' BTC @ ' + U.usd(p.e, 2) : 'Flat'], p && ['Stop / target', (p.sl ? U.usd(p.sl, 0) : '—') + ' / ' + (p.tp ? U.usd(p.tp, 0) : '—')], SIM.last && SIM.ph === 'done' && ['Result', SIM.last.pnl > SIM.last.hold ? 'You beat holding Bitcoin by ' + U.pct(SIM.last.pnl - SIM.last.hold, 2) : 'Holding Bitcoin did better by ' + U.pct(SIM.last.hold - SIM.last.pnl, 2), SIM.last.pnl > SIM.last.hold ? 'u' : 'd']]); },
    'sim-fills': () => SIM.fills.length ? K.table(['Time (UTC)', 'Side', 'BTC', 'Price', 'Fee', 'Why'], SIM.fills.slice(0, 14).map(f => [utc(f.t), { v: f.side > 0 ? 'BUY' : 'SELL', c: f.side > 0 ? 'u' : 'd' }, Math.abs(f.qty).toFixed(4), U.usd(f.px, 2), U.usd(f.fee, 2), f.why])) : `<p class="note">No fills yet.</p>`,
  },
  charts: {
    'sim-fig': { every: 500, draw: (g, W, H) => { if (!SIM.bars.length || SIM.ph === 'loading') return Ch.empty(g, W, H, SIM.ph === 'loading' ? 'Loading…' : 'Load a hidden session to start');
      const n = SIM.i0 + SIM.k, b = SIM.bars.slice(0, Math.max(n, SIM.i0)), p = SIM.pos, lv = [];
      if (p) { lv.push({ p: p.e, color: '#e8eef5', tag: 'entry' }); if (p.sl) lv.push({ p: p.sl, color: '#ff4d6a', tag: 'stop' }); if (p.tp) lv.push({ p: p.tp, color: '#20d49a', tag: 'target' }); }
      Ch.candles(g, W, H, { bars: b, n: 96, dt: 5 * MIN, levels: lv, future: (SIMN - SIM.k) * 5 * MIN, vlines: [{ t: SIM.bars[SIM.i0].t, color: 'rgba(245,197,66,.55)', dash: [4, 4] }] }); } },
    'sim-eq': { every: 1000, draw: (g, W, H) => { const c = SIM.curve; if (c.length < 2) return Ch.empty(g, W, H, 'Equity curve appears here'); Ch.lines(g, W, H, { xType: 'time', xFmt: v => U.hm(v), series: [{ x: c.map(p => p.t), y: c.map(p => p.v), color: '#f5c542', label: 'equity' }], refs: [{ y: SIM.eq0, color: 'rgba(148,180,220,.3)', label: 'start' }], yFmt: v => '$' + Math.round(v / 1000) + 'k' }); } },
  },
  events: {
    simNew: () => simLoad(), simPlay: () => { simPlay(); update(true); }, simPause: () => { simStop(); SIM.ph = 'paused'; update(true); }, simStep: () => { if (SIM.ph === 'ready') SIM.ph = 'paused'; simStep(); },
    simSpd: b => { SIM.spd = +b.dataset.v; if (SIM.ph === 'run') simPlay(); update(true); },
    simBuy: () => { SIM.pend = { side: 1 }; update(true); }, simSell: () => { SIM.pend = { side: -1 }; update(true); }, simFlat: () => { if (SIM.pos) SIM.pend = { side: -Math.sign(SIM.pos.q), close: true }; update(true); },
    simSz: b => { SIM.sz = +b.dataset.v; update(true); }, simSl: b => { SIM.slP = +b.dataset.v; update(true); }, simTp: b => { SIM.tpP = +b.dataset.v; update(true); },
  },
});

/* Bitcoin vs Markets: daily closes from Twelve Data (candles connector), each line set to 100 at the start of the range */
const VS = { data: null, busy: false, err: '', at: 0, range: '1Y', end: null, play: null,
  A: [['BTC/USD', 'Bitcoin', '#f5c542'], ['SPY', 'S&P 500 (SPY)', '#e8eef5'], ['QQQ', 'Nasdaq-100 (QQQ)', '#27d3f5'], ['GLD', 'Gold (GLD)', '#ffcf7a'], ['UUP', 'US dollar (UUP)', '#a78bfa'], ['TLT', 'Long Treasuries (TLT)', '#7d8ba1']] };
const VSR = { '1M': 31, '3M': 92, '1Y': 366, '3Y': 1096, '5Y': 1827, Max: 1e5 };
async function vsLoad(force) {
  if (VS.busy || (!force && VS.data && Date.now() - VS.at < 6 * HOUR)) return; const mcp = BQ.Feed && BQ.Feed.mcp; if (!mcp) { VS.err = 'Waiting for the connectors…'; return; }
  VS.busy = true; VS.err = ''; update(true);
  try {
    const parse = r => { const tx = r && Array.isArray(r.content) && r.content.find(c => c && c.type === 'text'); let p = r && typeof r.payload === 'string' ? r.payload : tx ? tx.text : r && r.payload; if (p && typeof p === 'object' && typeof p.text === 'string') p = p.text; if (p && typeof p === 'object' && typeof p.result === 'string') p = p.result; const out = new Map();
      for (const line of String(p || '').split(/\r?\n/)) { const a = line.split(';'); if (a.length >= 5 && /^\d{4}-\d\d-\d\d$/.test(a[0])) { const c = +a[4]; if (c > 0) out.set(a[0], c); } } return out; };
    const got = {}; for (const [sym] of VS.A) got[sym] = parse(await mcp.callTool('candles', 'get_time_series', { symbol: sym, interval: '1day', outputsize: 1900 }, { cache: false }));
    const days = [...got.SPY.keys()].filter(d => VS.A.every(([sym]) => got[sym].has(d))).sort();   // US trading days that every asset has
    if (days.length < 30) throw new Error('Too little history came back (' + days.length + ' shared days).');
    VS.data = { days, t: days.map(d => Date.parse(d + 'T00:00:00Z')), px: Object.fromEntries(VS.A.map(([sym]) => [sym, days.map(d => got[sym].get(d))])) }; VS.at = Date.now(); VS.end = days.length - 1;
  } catch (e) { VS.err = 'Could not load market history: ' + String((e && e.message) || e).slice(0, 140); }
  VS.busy = false; update(true);
}
const vsWin = () => { const D = VS.data, e = VS.end, t0 = D.t[e] - VSR[VS.range] * DAY; let s = e; while (s > 0 && D.t[s - 1] >= t0) s--; return [s, e]; };
const vsCorr = (sym, e, n) => { const D = VS.data, b = D.px['BTC/USD'], x = D.px[sym], s = Math.max(1, e - n + 1), r1 = [], r2 = []; for (let i = s; i <= e; i++) { r1.push(Math.log(b[i] / b[i - 1])); r2.push(Math.log(x[i] / x[i - 1])); } return Q.corr ? Q.corr(r1, r2) : NaN; };
const vsRet = (sym, e, days) => { const D = VS.data; let s = e; while (s > 0 && D.t[s - 1] >= D.t[e] - days * DAY) s--; return D.px[sym][e] / D.px[sym][s] - 1; };
page({ id: 'vs', title: 'Bitcoin vs Markets', cls: 'vspage',
  html: () => `<section class="hero"><div class="hd"><h1>Bitcoin vs Markets</h1><p class="lede">Bitcoin beside the S&amp;P 500, the Nasdaq-100, gold, the dollar and long Treasuries. Every line starts at 100 at the start of the range. Press Replay to watch the period unfold.</p></div>${K.slot('vs-note')}</section>
  ${K.card('Indexed to 100', K.slot('vs-ctl') + K.slot('vs-date') + K.fig('vs-fig', 380) + K.slot('vs-legend'))}
  <div class="cols">${K.card('What each gained or lost', K.slot('vs-ret'), { sub: 'To the replay date. ETFs stand in for the indices (prices, not total return).' })}${K.card('Moving together', K.slot('vs-cor'), { sub: 'Correlation of daily moves with Bitcoin over the last 90 shared trading days: 1 = in step, 0 = unrelated, below 0 = opposite.' })}</div>`,
  slots: {
    'vs-note': () => { vsLoad(); return VS.busy ? K.wait('Loading five years of daily closes from Twelve Data…') : VS.err ? `<p class="note">${esc(VS.err)}</p>` : VS.data ? `<p class="lede">Twelve Data daily closes · ${VS.data.days.length.toLocaleString()} shared US trading days · ${esc(VS.data.days[0])} → ${esc(VS.data.days[VS.data.days.length - 1])}</p>` : ''; },
    'vs-ctl': () => { const D = VS.data; if (!D) return ''; return `<div class="vsctl">${K.seg('vsR', Object.keys(VSR).map(k => [k, k]), VS.range)}<button class="btn" type="button" data-act="vsPlay">${VS.play ? 'Pause' : 'Replay'}</button><input class="vsscrub" type="range" min="0" max="${D.days.length - 1}" data-act="vsScrub" aria-label="Replay date"></div>`; },
    'vs-date': () => { const D = VS.data; return D ? `<b class="vsdate">${esc(U.date(D.t[VS.end]))} ${esc(D.days[VS.end].slice(0, 4))}</b>` : ''; },
    'vs-legend': () => { const D = VS.data; if (!D) return ''; const [s, e] = vsWin(); return `<div class="vsleg">${VS.A.map(([sym, n, c]) => `<span style="--c:${c}"><i></i>${esc(n)} <b>${(100 * D.px[sym][e] / D.px[sym][s]).toFixed(0)}</b></span>`).join('')}</div>`; },
    'vs-ret': () => { const D = VS.data; if (!D) return ''; const e = VS.end, cell = v => (fin(v) ? { v: (v >= 0 ? '+' : '') + (100 * v).toFixed(1) + '%', c: sgnCls(v) } : '—');
      return K.table(['Asset', 'Month', 'Year', '3 years', '5 years'], VS.A.map(([sym, n]) => [n, cell(vsRet(sym, e, 31)), cell(vsRet(sym, e, 366)), cell(vsRet(sym, e, 1096)), D.t[e] - D.t[0] >= 1800 * DAY ? cell(vsRet(sym, e, 1827)) : '—'])); },
    'vs-cor': () => { const D = VS.data; if (!D) return ''; return K.table(['With Bitcoin', 'Correlation (90 days)', 'Reads as'], VS.A.slice(1).map(([sym, n]) => { const r = vsCorr(sym, VS.end, 90); return [n, fin(r) ? { v: (r >= 0 ? '+' : '') + r.toFixed(2), c: r > 0.3 ? 'u' : r < -0.1 ? 'd' : '' } : '—', !fin(r) ? '—' : r > 0.5 ? 'in step' : r > 0.2 ? 'loosely together' : r > -0.2 ? 'mostly unrelated' : 'opposite']; })); },
  },
  charts: { 'vs-fig': { every: 1000, draw: (g, W, H) => { const D = VS.data; if (!D) return Ch.empty(g, W, H, VS.busy ? 'Loading…' : 'Waiting for data'); const [s, e] = vsWin();
    const sc = document.querySelector('.vsscrub'); if (sc && document.activeElement !== sc && +sc.value !== VS.end) sc.value = VS.end;
    Ch.lines(g, W, H, { xType: 'time', xFmt: v => U.date(v), series: VS.A.map(([sym, n, c]) => ({ x: D.t.slice(s, e + 1), y: D.px[sym].slice(s, e + 1).map(v => 100 * v / D.px[sym][s]), color: c, label: n, w: sym === 'BTC/USD' ? 2.2 : 1.1 })), refs: [{ y: 100, color: 'rgba(148,180,220,.25)', label: 'start' }], yFmt: v => v.toFixed(0) }); } } },
  events: { vsR: b => { VS.range = b.dataset.v; update(true); },
    vsPlay: () => { const D = VS.data; if (!D) return; if (VS.play) { clearInterval(VS.play); VS.play = null; update(true); return; }
      const span = VSR[VS.range] > 1e4 ? D.days.length : Math.round(VSR[VS.range] * 252 / 365), from = Math.max(1, (VS.end >= D.days.length - 1 ? D.days.length - 1 - span : VS.end)); VS.end = Math.max(1, from); const step = Math.max(1, Math.round(span / 160));
      VS.play = setInterval(() => { VS.end = Math.min(D.days.length - 1, VS.end + step); if (VS.end >= D.days.length - 1) { clearInterval(VS.play); VS.play = null; } update(true); }, 60); update(true); },
    vsScrub: b => { VS.end = +b.value; update(true); } },
});

/* Prediction Markets: Polymarket US Bitcoin Up/Down lines (Blinko line connector) next to the bot's own calls */
const PMk = () => BQ.PM;
const pmCell = (r, m) => { const u = r.up0, has = fin(u), g = has ? Math.round(120 * u) : 0, bg = has ? `hsla(${g},70%,${28 + 18 * ab(u - 0.5) * 2}%,${0.35 + 0.65 * ab(u - 0.5) * 2})` : 'rgba(255,255,255,0.04)';
  const bot = fin(r.bot) ? (r.bot > 0.5 ? '▲' : r.bot < 0.5 ? '▼' : '·') : '', res = r.res === 'UP' ? 'u' : r.res === 'DOWN' ? 'd' : '';
  const tip = `${U.hm(r.t0)} ${m} · crowd ${has ? U.pct(u, 0) + ' UP' : '—'} · bot ${fin(r.bot) ? U.pct(r.bot, 0) + ' UP' : '—'} · result ${r.res || 'open'}`;
  return `<i class="pmc ${res}" title="${esc(tip)}" style="background:${bg}"><b>${esc(bot)}</b></i>`; };
page({ id: 'pm', title: 'Prediction Markets', cls: 'pmpage',
  html: () => `<section class="hero"><div class="hd"><h1>Prediction Markets</h1><p class="lede">Polymarket US Bitcoin Up/Down markets open and close on the same 5- and 15-minute windows as Lodestar. Each window, the crowd's odds at the open are set beside the bot's own call, and both are scored on Polymarket's official result. Read-only: nothing is traded.</p></div>${K.slot('pm-note')}</section>
  <div class="cols">${K.card('5-minute line', K.slot('pm-l5'))}${K.card('15-minute line', K.slot('pm-l15'))}</div>
  ${K.card('Crowd vs bot', K.slot('pm-score'), { sub: 'Last 7 days. Crowd = Polymarket odds in the first 90 seconds of the window. Bot = UP share of the forecast Lodestar issued at the open. A call is UP above 50%.' })}
  ${K.card('Heat map', K.slot('pm-heat'), { sub: 'Newest first. Colour = crowd odds at the open (green UP, red DOWN, brighter = more sure). ▲/▼ = the bot’s call. Underline = the official result (green UP, red DOWN).' })}`,
  slots: {
    'pm-note': () => { const P = PMk(); return P ? `<p class="${P.state === 'live' ? 'lede' : 'note'}">${esc(P.note)}${P.okAt ? ' · updated ' + esc(tago(P.okAt)) : ''}</p>` : ''; },
    'pm-l5': () => pmLine('5m'), 'pm-l15': () => pmLine('15m'),
    'pm-score': () => { const P = PMk(); if (!P) return ''; return K.table(['Market', 'Windows settled', 'Crowd right', 'Bot right', 'Disagreed', 'When they disagreed, bot right'], ['5m', '15m'].map(m => { const s = P.stats(m, 7), r = x => (x.n ? { v: U.pct(x.hit / x.n, 1) + ' of ' + x.n, c: sgnCls(x.hit / x.n - 0.5) } : '—');
      return [m, String(s.n), r(s.crowd), r(s.bot), String(s.dis), s.dis ? { v: U.pct(s.disBot / s.dis, 0) + ' of ' + s.dis, c: sgnCls(s.disBot / s.dis - 0.5) } : '—']; })) + `<p class="note">The crowd sees the live price too, so later in a window its odds lean towards the obvious answer; only the opening odds are compared. Statistical comparison, not financial advice.</p>`; },
    'pm-heat': () => { const P = PMk(); if (!P) return ''; return ['5m', '15m'].map(m => { const rs = P.recent(m, m === '5m' ? 72 : 48); return `<h4>${m}</h4><div class="pmgrid">${rs.length ? rs.map(r => pmCell(r, m)).join('') : '<p class="note">No windows recorded yet.</p>'}</div>`; }).join(''); },
  },
});
function pmLine(m) {
  const P = PMk(), L = P && P.line[m]; if (!L) return K.wait(P && P.state === 'blocked' ? P.note : 'Waiting for the Polymarket line…');
  const gap = L.price - L.ptb, en = m === '5m' ? E.E5 : E.E15, c = en && en.cur, botUp = P.botUp(m, L.t0), botNow = c && c.t0 === L.t0 && c.P ? c.P[0] / (c.P[0] + c.P[2]) : NaN, rc = P.win[m].get(L.t0), left = Math.max(0, Math.round((L.t1 - U.now()) / 1000));
  return K.kv([['Window', U.hm(L.t0) + ' → ' + U.hm(L.t1) + ' · ' + Math.floor(left / 60) + 'm ' + String(left % 60).padStart(2, '0') + 's left'], ['BRTI price', U.usd(L.price, 2)], ['Price to beat', U.usd(L.ptb, 2) + (L.status ? ' · ' + L.status : '')], ['Above / below the line', (gap >= 0 ? '+' : '') + U.usd(gap, 2), sgnCls(gap)], ['Crowd now', U.pct(L.up, 1) + ' UP · ' + U.pct(1 - L.up, 1) + ' DOWN', sgnCls(L.up - 0.5)], ['Crowd at the open', rc && fin(rc.up0) ? U.pct(rc.up0, 1) + ' UP (' + rc.up0s + 's in)' : 'not caught', rc && fin(rc.up0) ? sgnCls(rc.up0 - 0.5) : ''], ['Bot at the open', fin(botUp) ? U.pct(botUp, 1) + ' UP' : 'no forecast for this window', fin(botUp) ? sgnCls(botUp - 0.5) : ''], fin(botNow) && ['Bot now (revised)', U.pct(botNow, 1) + ' UP', sgnCls(botNow - 0.5)], (() => { const lean = fin(botNow) ? botNow : botUp; if (!fin(lean)) return null;
      if (BQ.OF && BQ.OF.blocked(m, L.t0)) return ['Bot pick', 'STAY OUT (spike)', 'd'];
      const up = lean > 0.5, px = up ? L.upP : L.dnP; if (fin(px) && px >= 0.80) return ['Bot pick', `NO EDGE (low payout: ${up ? 'UP' : 'DOWN'} costs ${Math.round(px * 100)}¢)`, ''];
      const early = U.now() - L.t0 < 120000;   // spec: the first 2 minutes of a window are low-trust
      return ['Bot pick', (up ? 'UP' : 'DOWN') + (fin(px) ? ` at ${Math.round(px * 100)}¢` : '') + (early ? ' · low-trust (first 2 min)' : ''), up ? 'u' : 'd']; })()].filter(Boolean));
}

/* Engine Tournament: results of tools/tournament.py (database kb/tournament) and the promoted fade agents */
const TOUR = { doc: null, at: 0, hz: '5m', chk: null, busy: false };
async function tourLoad() { if (TOUR.at && Date.now() - TOUR.at < 30 * MIN) return; TOUR.at = Date.now(); try { const ok = BQ.Store && BQ.Store.ok, d = ok ? await BQ.Store.get('kb/tournament') : null, l = ok ? await BQ.Store.get('kb/strategylab') : null; if (d && d.horizons) TOUR.doc = d; if (l && Array.isArray(l.pool)) TOUR.lab = l; update(true); } catch (e) {} }
const tourRate = (hit, n) => (n ? U.pct(hit / n, 1) + ' of ' + n.toLocaleString() : '—');
page({ id: 'tour', title: 'Engine Tournament',
  html: () => `<section class="hero"><div class="hd"><h1>Engine Tournament</h1><p class="lede">Forecasting engines replayed on months of real Bitcoin history and graded only on data they never saw: train (follow or fade), validation (pick the winners), holdout (final grade). Winners are promoted only with the owner's approval.</p></div>${K.slot('tr-note')}</section>
  ${K.card('Promoted engines', K.slot('tr-prom') + `<div class="btns"><button class="btn" type="button" data-act="trChk">Re-check on this app's own history</button></div>` + K.slot('tr-chk'), { sub: 'The four fade agents now run live in the 5- and 15-minute markets. Historical = tournament validation and holdout periods; live = scored forecasts since they were added. A "call" is a window where the signal was stretched enough to bet against.' })}
  ${K.card('Strategy Lab', K.slot('tr-lab'), { sub: 'Invents strategies (entry rules, long or short, hold time, stop and target), backtests them after 6 bp round-trip fees, keeps what makes money on validation, refines the best, and grades the keepers once on the untouched holdout. Loop after Microsoft RD-Agent; trade accounting after freqtrade (re-implemented). tools/strategy_lab.py.' })}
  ${K.card('Leaderboard', K.slot('tr-seg') + K.slot('tr-board'), { sub: 'Ranked by validation, the period used to choose. Holdout is the honest grade. "Always majority" is what calling the side that happened most often would have scored in the holdout: hindsight, but a bar to beat.' })}`,
  slots: {
    'tr-note': () => { tourLoad(); const d = TOUR.doc; return d ? `<p class="lede">Last run ${esc(U.date(d.at))} · ${esc(d.data)} · ${d.tested} engines per horizon.</p>` : `<p class="note">Loading tournament results…</p>`; },
    'tr-prom': () => { const Mm = BQ.Mem, sd = (Mm && Mm.seed && Mm.seed.c) || {};
      return K.table(['Engine', 'Market', 'Historical (tournament)', 'Live since added', 'Trust now'], Object.keys(E.FADE).map(id => { const a = AG[id], k = a.env + '|' + id + '|all', h = sd[k] || [0, 0], r = Mm ? Mm.record(a.env, id, 'all') : null, ln = r ? r.n - h[0] : 0, lh = r ? r.hits - h[1] : 0;
        return [a.name, ENVN[a.env], tourRate(h[1], h[0]), ln > 0 ? { v: tourRate(lh, ln), c: sgnCls(lh / ln - 0.5) } : 'no calls yet', '×' + (Mm ? Mm.trust(a.env, id, curRegime(a.env)) : 1).toFixed(2)]; })); },
    'tr-chk': () => { if (TOUR.busy) return K.wait('Re-checking on recorded history…'); const c = TOUR.chk; if (!c) return `<p class="note">Re-runs each promoted engine, with the same signal and cut-off, on every window in the ${S.histDays().toFixed(1)} days of 1-minute Crypto.com history this app has recorded.</p>`;
      return K.table(['Engine', 'Windows seen', 'Calls', 'Right', 'Span'], c.map(r => [AG[r.id].name, r.windows.toLocaleString(), r.calls.toLocaleString(), r.calls ? { v: U.pct(r.rate, 1), c: sgnCls(r.rate - 0.5) } : '—', r.from ? U.date(r.from) + ' → ' + U.date(r.to) : '—'])) + `<p class="note">A few days of history can't confirm a 52–54% edge (that takes thousands of calls); it checks that the engines still behave on this feed.</p>`; },
    'tr-lab': () => { const L = TOUR.lab; if (!L) return K.wait('Loading Strategy Lab results…'); const bp = x => (x.mean >= 0 ? '+' : '') + (x.mean * 1e4).toFixed(1) + ' bp', cell = x => ({ v: bp(x) + ' · ' + x.n, c: sgnCls(x.mean) });
      return K.kv([['Ideas tested', L.ideas.toLocaleString() + ' over ' + L.rounds.toLocaleString() + ' rounds'], ['Kept (profitable on train and validation)', String(L.kept)], ['Survived the holdout', String(L.survived), L.survived ? 'u' : 'd'], ['Fees assumed', (L.fee_round_trip * 1e4).toFixed(0) + ' bp a round trip'], L.data && ['Data', L.data]])
        + K.table(['Kept strategy (best on validation first)', 'Train', 'Validation', 'Holdout'], L.pool.slice(0, 10).map(p => [p.idea, cell(p.tr), cell(p.va), cell(p.ho)]))
        + `<p class="note">Per-trade average after fees · number of trades. ${L.survived ? '' : 'Nothing has survived the holdout yet: every strategy that looked profitable earlier lost money on the newest data. Nothing is promoted into the bot until one does.'}</p>`; },
    'tr-seg': () => { const d = TOUR.doc; return d ? K.seg('trHz', Object.keys(d.horizons).map(h => [h, h]), TOUR.hz) : ''; },
    'tr-board': () => { const d = TOUR.doc, H = d && d.horizons[TOUR.hz]; if (!H) return K.wait('Loading…'); const g = x => (x && x.n ? { v: U.pct(x.hit / x.n, 1), c: sgnCls(x.hit / x.n - 0.5) } : '—');
      return `<p class="note">Holdout ${esc(U.date(H.base.from))} → ${esc(U.date(H.base.to))}: ${H.base.windows.toLocaleString()} windows, always majority ${U.pct(H.base.major, 1)}.</p>` + K.table(['#', 'Engine', 'Calls', 'Mode', 'Train', 'Validation', 'Holdout', 'Holdout calls', 'Holdout z'], H.rows.map((r, i) => [String(i + 1), r.e + (r.p ? ' ★' : ''), r.l, r.m, g(r.tr), g(r.va), g(r.ho), r.ho.n.toLocaleString(), { v: (r.ho.z >= 0 ? '+' : '') + r.ho.z.toFixed(1), c: r.ho.z >= 3 ? 'u' : r.ho.z <= -2 ? 'd' : '' }])) + `<p class="note">★ promoted into the live bot.</p>`; },
  },
  events: { trHz: b => { TOUR.hz = b.dataset.v; update(true); }, trChk: () => { if (TOUR.busy) return; TOUR.busy = true; update(true); setTimeout(() => { try { TOUR.chk = Object.keys(E.FADE).map(E.fadeCheck); } catch (e) { TOUR.chk = []; } TOUR.busy = false; update(true); }, 30); } },
});

/* Settings */
page({ id: 'config', title: 'Settings',
  html: () => { const c = BQ.cfg, p = c.paper; const envRow = e => `<fieldset><legend>${esc(ENVN[e])}</legend><label class="tog"><input type="checkbox" data-cfg="paper.${e}.auto" ${p[e].auto ? 'checked' : ''}> Automatic paper trades</label><label>Minimum lean (UP − DOWN)<input type="number" step="0.01" min="0" max="0.5" data-cfg="paper.${e}.edge" value="${p[e].edge}"></label><label>Minimum confidence<input type="number" step="1" min="0" max="100" data-cfg="paper.${e}.conf" value="${p[e].conf}"></label></fieldset>`;
    return `<section class="hero"><div class="hd"><h1>Settings</h1><p class="lede">Saved to this artifact so every device shows the same setup.</p></div></section>
    <div class="cols">${K.card('Forecast definitions', `<form class="form"><label>Neutral band at 5 minutes (bps)<input type="number" step="0.1" min="0" max="50" data-cfg="band0" value="${c.band0}"></label><p class="note">A window resolves NEUTRAL when the close is within ±band of the start. The band scales with √horizon: ${['5m', '15m', '1h', '4h', '24h'].map(h => h + ' ' + (c.band0 * Math.sqrt({ '5m': 5, '15m': 15, '1h': 60, '4h': 240, '24h': 1440 }[h] / 5)).toFixed(1)).join(' · ')} bps.</p>
      <label>Data speed<select data-cfg="speed"><option value="fast" ${c.speed === 'fast' ? 'selected' : ''}>Fast — ticker every 1 s</option><option value="normal" ${c.speed === 'normal' ? 'selected' : ''}>Normal — every 1.7 s</option><option value="saver" ${c.speed === 'saver' ? 'selected' : ''}>Saver — every 3 s</option></select></label>
      <fieldset><legend>History backfill</legend><label class="tog"><input type="checkbox" data-cfg="backfill.on" ${c.backfill && c.backfill.on ? 'checked' : ''}> Fill missing 1-minute history from Twelve Data (your “candles” connector)</label><p class="note">Crypto.com sends only 50 candles at a time, so the Hurst, regime and analog agents would otherwise wait hours for history. Backfilled bars carry prices only; live bars always come from Crypto.com.</p></fieldset>
      <fieldset><legend>Agent memory</legend><label class="tog"><input type="checkbox" data-cfg="memory.on" ${c.memory && c.memory.on ? 'checked' : ''}> Weight agents by their track record in the current market regime and session</label><p class="note">Scores every directional agent on each resolved forecast. Off: every agent counts equally, as before. The record keeps building either way.</p></fieldset><fieldset><legend>News headlines</legend><label class="tog"><input type="checkbox" data-cfg="news.on" ${c.news && c.news.on ? 'checked' : ''}> Read Bitcoin headlines from CoinGecko</label><p class="note">Headlines are shown as published and never rated bullish or bearish. They feed the Macro agent’s headline-pressure and event-risk inputs and trim 5- and 15-minute confidence while a story is breaking. Turn off to run on price data only.</p></fieldset></form>`)}
    ${K.card('Paper trading (simulated only)', `<form class="form"><label>Notional per trade (USD)<input type="number" step="100" min="10" data-cfg="paper.notional" value="${p.notional}"></label><label>Fee per side (bps)<input type="number" step="0.5" min="0" data-cfg="paper.fee" value="${p.fee}"></label>${['5m', '15m', 'day'].map(envRow).join('')}</form><p class="note">There is no real-money order execution anywhere in Lodestar.</p>`)}</div>
    <div class="cols">${K.card('Storage & history', K.slot('cf-store') + `<div class="btns"><button class="btn" type="button" data-act="copy" data-env="5m">Copy 5m ledger</button><button class="btn" type="button" data-act="copy" data-env="15m">Copy 15m ledger</button><button class="btn" type="button" data-act="copy" data-env="day">Copy day ledger</button></div><div class="btns">${['5m', '15m', 'day'].map(e => `<button class="btn d" type="button" data-act="clear" data-env="${e}">Clear ${e} history</button>`).join('')}<button class="btn" type="button" data-act="clearMem">Erase agent memory</button><button class="btn" type="button" data-act="reset">Reset settings</button></div>` + K.slot('cf-msg'))}
    ${K.card('Method notes', `<ul class="notes"><li>Every window has a fixed start (exchange 1-minute open at the boundary) and expiration (close of the last 1-minute candle before it). Day forecasts start at issue time.</li><li>Probabilities come from a Student-t predictive distribution: volatility from each environment’s own volatility agent, drift from its own ridge model, so UP + NEUTRAL + DOWN = 100% by construction.</li><li>Models shrink toward prior weights until walk-forward validation earns trust; the strength multiplier falls when validation skill is negative.</li><li>Scoring uses the 3-class Brier score and log loss against a no-edge baseline with the same volatility, plus climatology. Late-issued forecasts are logged but excluded.</li><li>Data: Crypto.com BTC_USD (spot) and BTCUSD-PERP via your Crypto.com connector. Macro agent uses scheduled US release dates (FOMC, CPI, jobs, PPI) verified on federalreserve.gov and bls.gov.</li><li>News: Bitcoin and crypto headlines via your CoinGecko connector, shown verbatim. The Macro agent tags descriptive topics, groups headlines from different outlets into stories, compares the headline rate with its own learned normal, and adds an event-risk volatility premium that fades over about two hours. Its only directional news input is BTC’s own price reaction since a story began. In stock markets, moves that come with news have tended to persist more than moves without it; whether that holds for BTC is what this input’s small weight and track record test.</li></ul>`)}</div>`; },
  slots: { 'cf-store': () => { const s = BQ.Store; return K.kv([['Status', s.note], ['Writes this visit', String(s.writes)], ['Archived 1-minute bars', String(s.archived.size)], ['Ledger rows loaded', ['5m', '15m', 'day'].map(e => e + ' ' + L.rows[e].size).join(' · ')], ['Agent memory', BQ.Mem ? BQ.Mem.note : '—']]); }, 'cf-msg': () => (stash.cfMsg ? `<p class="note">${esc(stash.cfMsg)}</p>` : '') },
  events: {
    copy: async b => { const env = b.dataset.env, txt = JSON.stringify(L.list(env)); try { await navigator.clipboard.writeText(txt); stash.cfMsg = `Copied ${L.rows[env].size} ${env} forecasts as JSON.`; } catch (e) { stash.cfMsg = 'Clipboard is blocked in this view.'; } update(true); },
    clear: b => confirmBox(`Delete all saved ${b.dataset.env} forecasts? This cannot be undone.`, async () => { await L.clear(b.dataset.env); E.dropCache('st-'); stash.cfMsg = 'Cleared ' + b.dataset.env + ' history.'; update(true); }),
    clearMem: () => confirmBox('Erase agent memory? Every agent goes back to neutral trust. Forecast history is kept.', async () => { await BQ.Mem.clear(); stash.cfMsg = 'Agent memory erased.'; update(true); }),
    reset: () => confirmBox('Reset all settings to defaults?', () => { BQ.resetCfg(); mount(PAGES.find(p => p.id === 'config')); }),
  },
});
function setCfg(path, val) { const ks = path.split('.'); let o = BQ.cfg; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]]; const old = o[ks[ks.length - 1]]; o[ks[ks.length - 1]] = typeof old === 'number' ? (fin(+val) ? +val : old) : typeof old === 'boolean' ? !!val : val; BQ.saveCfg(); }
function confirmBox(msg, onOk) {
  const d = document.createElement('div'); d.className = 'modal'; d.innerHTML = `<div class="box" role="dialog" aria-modal="true"><p>${esc(msg)}</p><div class="btns"><button class="btn" type="button" data-x="no">Cancel</button><button class="btn d" type="button" data-x="ok">Confirm</button></div></div>`;
  d.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b && e.target !== d) return; d.remove(); if (b && b.dataset.x === 'ok') onOk(); }); document.body.appendChild(d); d.querySelector('[data-x="no"]').focus();
  const esc0 = e => { if (e.key === 'Escape' && d.isConnected) { d.remove(); } if (!d.isConnected) document.removeEventListener('keydown', esc0); }; document.addEventListener('keydown', esc0);   // Escape = Cancel
}

/* ---------- router & render loop ---------- */
let cur = null;
function mount(def) {
  if (cur) { for (const c of cur.charts) c.inst.ro.disconnect(); if (cur.def.onLeave) { try { cur.def.onLeave(); } catch (e) { console.warn(e); } } }
  const root = $('#view'); root.className = 'view ' + (def.cls || ''); root.innerHTML = def.html();
  cur = { def, root, slots: [], charts: [] };
  for (const id in def.slots || {}) { const el = root.querySelector('#' + id); if (el) cur.slots.push({ id, el, fn: def.slots[id], last: null }); }
  for (const id in def.charts || {}) { const el = root.querySelector('#' + id); if (!el) continue; const c = def.charts[id]; cur.charts.push({ id, inst: Ch.mount(el, (g, W, H, i) => c.draw(g, W, H, i)), every: c.every || 2000, last: 0 }); }
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === def.id));
  document.querySelectorAll('#tabs a').forEach(a => { const on = a.getAttribute('href') === '#' + def.id; a.classList.toggle('on', on); if (on) { a.setAttribute('aria-current', 'page'); try { a.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) { /* ignore */ } } else a.removeAttribute('aria-current'); });
  document.title = def.id === 'overview' ? 'Lodestar' : def.title + ' · Lodestar';
  if (def.onMount) { try { def.onMount(root); } catch (e) { console.warn('[BQ mount]', e); } }
  update(true);
}
function update(force) {
  if (!cur) return;
  for (const s of cur.slots) { let h; try { h = s.fn(); } catch (e) { console.warn('[BQ slot]', s.id, e); h = `<p class="errt">Display error in this panel: ${esc(e.message)}</p>`; } if (h !== s.last) { s.el.innerHTML = h; s.last = h; } }
  const now = Date.now(); for (const c of cur.charts) if (force || now - c.last >= c.every) { c.last = now; c.inst.redraw(); }
}


/* ---------- app shell navigation: sidebar (desktop), tab bar + sheet (phone) ---------- */
const NAVL = { menu: 'Main Menu', practice: 'Trading Simulator', asset: 'Asset Overview', overview: 'Bitcoin Desk', paths: 'Price Paths', trader: 'AI Chart Trader', smc: 'Smart Money', flow: 'Order Flow', sim: 'Session Replay', vs: 'Bitcoin vs Markets', pm: 'Prediction Markets', tour: 'Engine Tournament', desk: 'Quant Desk', chart: 'Pro Chart', city: 'Quantum City', brain: 'What Obsidian Is Learning', m5: '5-Minute Market', m15: '15-Minute Market', day: 'Day-Trading Terminal', overview: 'Overview', compare: 'Comparison', tracker: 'Live Bitcoin Tracker', agents: 'AI Agent Center', options: 'Options Analytics', vol: 'Volatility Intelligence', liq: 'Liquidity Analytics', structure: 'Market Structure', models: 'Quantitative Models', perf: 'Performance & Backtesting', config: 'Settings' };
const NAVK = { m5: '#ffd68c', m15: '#ff9f6a', day: '#ff6a4a', city: '#8fe3ea', chart: '#ffbe5a', brain: '#ff6236' };
const ICO = { more: 'M4 6h16M4 12h16M4 18h16', practice: 'M4 19V9M9 19V5M14 19v-7M19 19V8M3 21h18', menu: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', asset: 'M3 17l5-5 4 4 8-8M15 8h5v5', paths: 'M3 12h4M7 12l14-8M7 12l14 0M7 12l14 8', trader: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v4l3 2M3 12h2M19 12h2', smc: 'M3 17l5-6 4 4 4-8 5 6M3 21h18', flow: 'M3 5h18M3 9h12M3 13h16M3 17h8M3 21h14', sim: 'M5 3l14 9-14 9z', vs: 'M3 17l5-5 4 3 9-9M3 21h18M15 6h6v6', pm: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z', tour: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4', desk: 'M3 4h18v12H3zM8 20h8M12 16v4M7 12l3-3 2 2 4-4',  overview: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', chart: 'M6 3v18M4 8h4v7H4zM12 3v18M10 6h4v9h-4zM18 5v14M16 9h4v6h-4z', m5: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', m15: 'M12 3a9 9 0 1 0 9 9M12 7v5h5M16 3h5v5', day: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  city: 'M3 21h18M5 21V9l5-3v15M10 21V4l9 5v12M13 11h3M13 15h3', brain: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M5 7.5h14M5 16.5h14M12 12m-1.5 0a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0', compare: 'M8 3v18M16 3v18M3 8h5M16 16h5', tracker: 'M3 12h4l3-8 4 16 3-8h4', agents: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-7 7-7s7 3 7 7M16 3.5a4 4 0 0 1 0 7.5M22 21c0-3-2-5.6-5-6.5', options: 'M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5',
  vol: 'M2 12c3-8 5-8 8 0s5 8 8 0c1-2.5 2-4 4-4', liq: 'M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12z', structure: 'M4 20l5-8 4 5 7-13M16 4h4v4', models: 'M7 7h10v10H7zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3', perf: 'M4 20h16M7 16v-5M12 16V6M17 16v-8', config: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z' };
const ico = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[id] || ICO.overview}"/></svg>`;
const navA = (id, short) => `<a href="#${id}" data-nav="${id}"${NAVK[id] ? ` style="--k:${NAVK[id]}"` : ''}>${ico(id)}<span>${esc(short || NAVL[id])}</span>${NAVK[id] && !short ? '<i></i>' : ''}</a>`;
const GROUPS = [['Start', ['menu', 'practice', 'asset']], ['Markets', ['overview', 'desk', 'chart', 'smc', 'trader', 'paths', 'flow', 'm5', 'm15', 'day', 'pm', 'sim']], ['Intelligence', ['city', 'brain', 'agents', 'compare', 'vs']], ['Analytics', ['tracker', 'options', 'vol', 'liq', 'structure', 'models', 'perf', 'tour']], ['System', ['config']]];
function buildNav() {
  const brand = document.querySelector('.brand svg'), side = $('#side');
  side.innerHTML = `<a class="sbrand" href="#overview">${brand ? brand.outerHTML : ''}<div>${(document.querySelector('.brand .wm') || {}).outerHTML || '<b>Lodestar</b>'}<small>Crypto and stock intelligence</small></div></a>` + GROUPS.map(([h, ids]) => `<h6>${esc(h)}</h6>` + ids.filter(id => PAGES.some(p => p.id === id)).map(id => navA(id)).join('')).join('') + `<p class="sfoot">Statistical forecasts, not financial advice. Paper trading only.</p>`;
  const tn = $('#tnav'); if (tn) tn.innerHTML = [['menu', 'Menu'], ['overview', 'Desk'], ['m5', '5m'], ['m15', '15m'], ['day', 'Day'], ['chart', 'Chart'], ['brain', 'Brain']].map(([id, l]) => `<a href="#${id}" data-nav="${id}">${esc(l)}</a>`).join('');
  $('#bnav').innerHTML = [['menu', 'Menu'], ['asset', 'Asset'], ['chart', 'Chart'], ['m5', '5m'], ['m15', '15m']].map(([id, l]) => navA(id, l)).join('') + `<button type="button" id="more-b">${ico('more')}<span>More</span></button>`;
  const listed = new Set(GROUPS.flatMap(g => g[1])), rest = PAGES.filter(p => !listed.has(p.id)).map(p => p.id);
  $('#more-g').innerHTML = GROUPS.concat(rest.length ? [['More', rest]] : []).map(([h, ids]) => `<h6>${esc(h)}</h6>` + ids.filter(id => PAGES.some(p => p.id === id)).map(id => navA(id)).join('')).join('');
  const more = $('#more'), openMore = () => { const id = (location.hash || '#menu').slice(1); more.querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.nav === id)); more.hidden = false; };
  $('#more-b').addEventListener('click', openMore); const sb = $('#secb'); if (sb) sb.addEventListener('click', openMore);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !more.hidden) more.hidden = true; }); $('#more-x').addEventListener('click', () => { more.hidden = true; });
  more.addEventListener('click', e => { if (e.target === more || e.target.closest('a')) more.hidden = true; });
}
function strip() {
  const t = M.t24, b = M.book, el = $('#strip'); if (!el) return; const sp = b && fin(b.spread) ? b.spread : NaN;
  const html = t ? [['24h high', U.usd(t.h)], ['24h low', U.usd(t.l)], ['24h volume', fin(t.v) ? U.num(t.v, 0) + ' BTC' : '—'], ['24h turnover', fin(t.vq) ? (t.vq >= 1e9 ? '$' + (t.vq / 1e9).toFixed(2) + 'B' : '$' + (t.vq / 1e6).toFixed(1) + 'M') : '—'], ['Spread', fin(sp) ? '$' + sp.toFixed(2) : '—']].map(([k, v]) => `<div>${esc(k)}<b>${esc(v)}</b></div>`).join('') : '';
  if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; }
}
function route(to) {
  const id = (typeof to === 'string' ? to : (location.hash || '').replace('#', '')) || 'menu', def = PAGES.find(p => p.id === id) || PAGES[0];
  if (cur && cur.def === def) return;
  const go = () => { if (cur && cur.def === def) return; mount(def); window.scrollTo({ top: 0 }); };
  if (cur && BQ.FX && BQ.FX.swap) BQ.FX.swap(PAGES.indexOf(def) < PAGES.indexOf(cur.def) ? -1 : 1, go); else go();   // fx.js: slide out, slide in
}
function topbar() {
  const F = BQ.Feed, tp = $('#tp'), prev = +tp.dataset.p;
  if (fin(M.price)) { tp.textContent = U.usd(M.price); if (fin(prev) && prev !== M.price) { tp.classList.remove('fu', 'fd'); void tp.offsetWidth; tp.classList.add(M.price > prev ? 'fu' : 'fd'); } tp.dataset.p = M.price; }
  const ch = M.t24 && M.t24.chg; $('#tc').textContent = fin(ch) ? '24h ' + U.spct(ch, 2) : 'BTC/USD'; $('#tc').className = fin(ch) ? (ch >= 0 ? 'u' : 'd') : '';
  const stt = F.state === 'live' ? (F.age() > 12000 ? 'Delayed' : 'Live') : { boot: 'Starting', connecting: 'Connecting', stale: 'Delayed', approval: 'Needs approval', blocked: 'Blocked', nomcp: 'No connector access' }[F.state] || F.state;
  $('#ss').textContent = stt; $('#sd').className = 'dot ' + (stt === 'Live' ? 'ok' : stt === 'Delayed' || stt === 'Connecting' || stt === 'Starting' ? 'warn' : 'bad');
  $('#sc').textContent = U.time(U.now());
  const ban = $('#banner'), need = ['approval', 'blocked', 'nomcp'].includes(F.state);
  ban.hidden = !need; if (need) ban.innerHTML = `<p>${esc(F.note)}</p>${F.state !== 'nomcp' ? '<button class="btn" type="button" data-act="retry">Retry Crypto.com</button>' : ''}`;
}
function boot() {
  const tabs = $('#tabs'); tabs.innerHTML = PAGES.map(p => `<a href="#${p.id}" class="${{ m5: 'p e5', m15: 'p e15', day: 'p ed', city: 'p eq' }[p.id] || ''}">${p.id === 'm5' || p.id === 'm15' || p.id === 'day' || p.id === 'city' ? '<i></i>' : ''}${esc({ desk: 'Quant Desk', chart: 'Pro Chart', city: 'Quantum City', brain: 'What Obsidian Is Learning', m5: '5-Minute Market', m15: '15-Minute Market', day: 'Day-Trading Terminal', overview: 'Overview', compare: 'Comparison', tracker: 'Live Bitcoin Tracker', agents: 'AI Agent Center', options: 'Options Analytics', vol: 'Volatility Intelligence', liq: 'Liquidity Analytics', structure: 'Market Structure', models: 'Quantitative Models', perf: 'Performance & Backtesting', config: 'Settings' }[p.id])}</a>`).join('');
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act; if (act === 'retry') { BQ.Feed.retry(); return; } if (act === 'retrynews') { NW.retry(); update(true); return; } const fn = cur && cur.def.events && cur.def.events[act]; if (fn) { e.preventDefault(); fn(b, e); } });
  document.addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.cfg) { setCfg(t.dataset.cfg, t.type === 'checkbox' ? t.checked : t.value); E.dropCache('st-'); } });
  document.addEventListener('input', e => { if (cur && cur.def.onInput && e.target.closest('#op-form')) cur.def.onInput(); const b = e.target.closest && e.target.closest('input[data-act]'), fn = b && cur && cur.def.events && cur.def.events[b.dataset.act]; if (fn) fn(b, e); });
  document.addEventListener('submit', e => e.preventDefault());
  window.addEventListener('hashchange', () => route());
  document.addEventListener('click', e => { // in-page links navigate directly, so they work even where the viewer does not deliver hash changes
    const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey) return;
    const id = a.getAttribute('href').slice(1); if (!PAGES.some(p => p.id === id)) return; e.preventDefault();
    try { history.replaceState(null, '', '#' + id); } catch (x) { /* sandboxed viewer */ } route(id);
  });
  buildNav();   // background: fx.js (light-beam canvas)
  setInterval(() => { try { smcWatch(); } catch (e) { console.warn('[BQ smc]', e); } }, 15000);
  setInterval(() => ctTick().catch(e => console.warn('[BQ trader]', e)), 60000);
  setInterval(() => { const id = cur && cur.def.id; if (id === 'menu' || id === 'asset') BQ.Asset.menuTick().catch(() => {}); BQ.Asset.trendRefresh().catch(e => console.warn('[BQ trending]', e));
    const pill = document.getElementById('apill'); if (pill) pill.textContent = BQ.Asset.isBTC() ? 'BTC' : BQ.Asset.cur.sym; }, 2000);
  BQ.Bus.on(e => { if (e.type === 'asset.search' || e.type === 'asset.trend') update(true); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'stk-q') { AM.typed = e.target.value; BQ.Asset.search(e.target.value); update(true); } }); setTimeout(() => ctTick().catch(() => {}), 8000);
  route();
  BQ.boot().then(() => BQ.Paper.load()).catch(e => console.warn('[BQ boot]', e));
  setInterval(() => { try { E.tick(); } catch (e) { console.warn(e); } update(false); }, 1000);
  setInterval(() => { try { topbar(); strip(); } catch (e) { console.warn(e); } }, 400);
}
boot();
BQ.UI = Object.assign(BQ.UI || {}, { update, page: () => cur && cur.def.id });   // for tests and the performance probe
})();
