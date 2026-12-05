/* Bitcoin Quantum — comparison engine, central intelligence, performance, backtests, options & quant analytics */
(() => {
'use strict';
const BQ = window.BQ, Q = BQ.Q, U = BQ.U, M = BQ.M, S = BQ.S, E = BQ.E, AG = E.AG;
const { MIN, HOUR, DAY } = U;
const X = BQ.X = {};
const cl = Q.clamp, ln = Math.log, sq = Math.sqrt, ab = Math.abs;
const YEARMIN = 365 * 1440;
const argmax = p => (p[0] >= p[1] && p[0] >= p[2] ? 0 : p[1] >= p[2] ? 1 : 2);
X.argmax = argmax;

/* ---------- comparison engine ---------- */
const hist = [];
const R0 = [[1, 0.6, 0.35], [0.6, 1, 0.5], [0.35, 0.5, 1]];
X.tick = now => {
  const a = E.E5.cur, b = E.E15.cur, c = E.ED.hz && E.ED.hz[1];
  if (a && !a.waiting && b && !b.waiting && c) {
    if (!hist.length || now - hist[hist.length - 1].t > 30000) { hist.push({ t: now, d: [a.d, b.d, c.d] }); if (hist.length > 720) hist.shift(); }
    X.cmp = compare(a, b, c);
  }
  X.ci = central(now);
};
function compare(a, b, c) {
  const fwd = x => E.probs(0, x.d * x.sig, x.sig, x.nu, x.b); // forward view from now, independent of moves already made in the current window
  const envs = [{ k: '5m', name: '5-minute', P: fwd(a), d: a.d, conf: a.conf, sig: a.sig, H: 5 }, { k: '15m', name: '15-minute', P: fwd(b), d: b.d, conf: b.conf, sig: b.sig, H: 15 }, { k: 'day', name: 'Day (1h)', P: c.P, d: c.d, conf: c.conf, sig: c.sig, H: 60 }];
  let R = R0; const nh = hist.length;
  if (nh >= 40) { const col = i => hist.map(h => h.d[i]); const wgt = Math.min(1, nh / 240); R = R0.map((row, i) => row.map((v, j) => { if (i === j) return 1; const r = Q.corr(col(i), col(j)); return U.fin(r) ? wgt * r + (1 - wgt) * v : v; })); }
  const w = envs.map(e => Math.max(0.05, e.conf / 100)), s = envs.map(e => Math.tanh((e.P[0] - e.P[2]) / 0.08));
  let num = 0, den = 0, absS = 0, wRw = 0;
  for (let i = 0; i < 3; i++) { num += w[i] * s[i]; absS += w[i] * ab(s[i]); for (let j = 0; j < 3; j++) { den += w[i] * w[j] * R[i][j] * s[i] * s[j]; wRw += w[i] * w[j] * R[i][j]; } }
  const agree = absS > 0 ? ab(num) / absS : 0, sw = Q.sum(w), nEff = wRw > 0 ? sw * sw / wRw : 1, z = wRw > 0 ? num / sq(wRw) : 0;
  const dirs = envs.map(e => (e.P[0] - e.P[2] > 0.015 ? 1 : e.P[0] - e.P[2] < -0.015 ? -1 : 0));
  const conflicts = []; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (dirs[i] && dirs[j] && dirs[i] !== dirs[j]) conflicts.push([envs[i], envs[j]]);
  const volPerMin = envs.map(e => e.sig / sq(e.H));
  return { envs, R, agree, nEff, z, conflicts, dirs, volPerMin, score: Math.round(100 * agree * Math.min(1, ab(z) / 1.5)), dir: Math.sign(num), nHist: nh };
}

/* ---------- helpers ---------- */
X.retAgo = ms => {
  const now = U.now(); if (M.px.length && M.px[0].t <= now - ms) return S.retOver(ms);
  for (const tf of ['1m', '5m', '15m', '1h']) { const b = S.bars(tf), i = U.lastBefore(b, now - ms - S.TFMIN[tf] * MIN); if (i >= 0 && U.fin(M.price)) return ln(M.price / b[i].c); }
  return NaN;
};
X.dataHealth = () => {
  const m1 = S.m1(), days = m1.length ? (m1[m1.length - 1].t - m1[0].t) / DAY : 0, F = BQ.Feed;
  const led = ['5m', '15m', 'day'].map(e => BQ.Ledger.done(e).length);
  const issues = [];
  if (F.state !== 'live') issues.push('live feed ' + F.state);
  if (F.age() > 10000) issues.push('price ' + U.dur(F.age()) + ' old');
  if (m1.length < 120) issues.push('only ' + m1.length + ' one-minute bars on hand');
  if (E.E5.model.prior) issues.push('5-minute model still on prior weights');
  if (E.E15.model.prior) issues.push('15-minute model still on prior weights');
  if (led[0] < 100) issues.push(led[0] + '/100 resolved 5-minute forecasts for evaluation');
  const level = F.state !== 'live' || F.age() > 20000 ? 'No' : issues.length > 3 ? 'Partially' : 'Yes';
  return { m1: m1.length, days, led, issues, level, archive: BQ.Store.state };
};

/* ---------- central market intelligence ---------- */
function fmtP(P) { const s = U.largestRem(P, 1); return `UP ${s[0]}% · NEUTRAL ${s[1]}% · DOWN ${s[2]}%`; }
function central(now) {
  const a = E.E5.cur, b = E.E15.cur, d = E.ED.cur, out = [], P = M.price; if (!U.fin(P)) return null;
  const r15 = X.retAgo(15 * MIN), r60 = X.retAgo(HOUR), vw = AG.dD.out.vwap, t24 = M.t24 ? M.t24.chg : NaN;
  out.push({ q: 'What is Bitcoin doing right now?', a: `${U.usd(P)} — ${U.spct(r15)} over 15 minutes, ${U.spct(r60)} over the hour, ${U.spct(t24, 1)} over 24 hours.${U.fin(vw) ? ` Trading ${P > vw ? 'above' : 'below'} today’s VWAP (${U.usd(vw, 0)}).` : ''}` });
  const envA = (c, nm) => (!c || c.waiting ? (c && c.waiting) || 'Warming up.' : `${fmtP(c.P)}. Call: ${c.call === 'NO EDGE' ? 'no edge — not forcing a direction' : c.call} (confidence ${c.conf}/100).`);
  out.push({ q: 'What is the five-minute statistical outlook?', a: envA(a, '5m'), env: '5m' });
  out.push({ q: 'What is the fifteen-minute statistical outlook?', a: envA(b, '15m'), env: '15m' });
  if (d && !d.waiting && E.ED.hz.length) { const h = E.ED.hz; out.push({ q: 'What is the broader intraday outlook?', a: `${d.assess}. 1 hour: ${fmtP(h[1].P)}. 4 hours: ${fmtP(h[3].P)}. Rest of day: ${fmtP(h[5].P)}.`, env: 'day' }); }
  else out.push({ q: 'What is the broader intraday outlook?', a: (d && d.waiting) || 'Warming up.' });
  const v = AG.v5.out, f = AG.dF.out, sr = AG.sr15.out, inc = (v.trend > 1.25) + (f.g && f.g.next > f.g.lr * 1.1) + (sr.pv > 0.6), dec = (v.trend < 0.8) + (f.g && f.g.next < f.g.lr * 0.9) + (sr.pv < 0.4);
  out.push({ q: 'Is volatility increasing or decreasing?', a: `${inc > dec ? 'Increasing' : dec > inc ? 'Decreasing' : 'Broadly stable'}. Short-term realized vol is ${U.fin(v.trend) ? v.trend.toFixed(2) + '×' : '—'} its 30-minute level; GARCH variance is ${f.g ? (f.g.next > f.g.lr ? 'above' : 'below') + ' its long-run level (half-life ' + (isFinite(f.g.halfLife) ? (f.g.halfLife / 2).toFixed(1) + ' h' : '—') + ')' : 'not fitted yet'}; HMM puts ${U.fin(sr.pv) ? U.pct(sr.pv, 0) : '—'} on the volatile state.` });
  const NW = BQ.News;
  if (NW) {
    const nw = NW.metrics(), top = nw.top, re = top && top.re; let a;
    if (!NW.on()) a = 'Headline reading is turned off in Settings.';
    else if (!nw.has) a = NW.note || 'Waiting for the first headlines from CoinGecko.';
    else a = `${nw.level === '—' ? 'Measuring' : nw.level} — ${nw.n60} Bitcoin headline${nw.n60 === 1 ? '' : 's'} in the last hour${U.fin(nw.pr) ? ` (${nw.pr.toFixed(1)}× the normal rate)` : ''}.`
      + (top ? ` Biggest story: “${top.name}” — ${top.n} headlines from ${top.srcs} sources since ${U.hm(top.t0)}; BTC ${re ? U.spct(re.r, 2) + ' since it began' + (U.fin(re.z) ? ` (${U.sgn(re.z, 1)}σ)` : '') + (re.fl ? `, buyers ${U.pct(re.fl.buy, 0)} of volume` : '') : 'reaction not measurable yet'}.` : ' No story is being covered by several outlets at once.')
      + (nw.m0 > 1.001 ? ` Day-trading ranges carry an event-risk premium (variance ×${(1 + (nw.m0 - 1) * nw.lam).toFixed(2)}, fading over about 2 hours).` : '')
      + (nw.live ? '' : ' The headline feed is not live, so these figures may be stale.');
    out.push({ q: 'What is the news flow, and how is Bitcoin reacting?', a });
  }
  const adx = AG.dA.out.adx, h5 = AG.h5.out.H, h15 = AG.tp15.out.H, er = AG.tp15.out.er;
  const trendVotes = (adx > 25) + (h5 > 0.55) + (h15 > 0.55) + (er > 0.45), rangeVotes = (adx < 18) + (h5 < 0.45) + (h15 < 0.45) + (er < 0.25);
  out.push({ q: 'Is the market trending or ranging?', a: `${trendVotes > rangeVotes ? 'Trending' : rangeVotes > trendVotes ? 'Ranging / mean-reverting' : 'Mixed'} — ADX(1h) ${U.fin(adx) ? adx.toFixed(0) : '—'}, Hurst ${U.fin(h5) ? h5.toFixed(2) : '—'} (1m) and ${U.fin(h15) ? h15.toFixed(2) : '—'} (5m), efficiency ratio ${U.fin(er) ? er.toFixed(2) : '—'}.` });
  const cm = X.cmp; out.push({ q: 'Are the three forecasting environments aligned?', a: cm ? `${cm.conflicts.length ? 'No — ' + cm.conflicts.map(([x, y]) => `${x.name} leans ${x.P[0] > x.P[2] ? 'UP' : 'DOWN'} while ${y.name} leans ${y.P[0] > y.P[2] ? 'UP' : 'DOWN'}`).join('; ') + '.' : cm.dirs.every(x => x === 0) ? 'No directional view in any environment.' : 'Directionally consistent.'} Alignment score ${cm.score}/100; because they share data, they count as ${cm.nEff.toFixed(1)} independent signals, not 3.` : 'Waiting for all three environments.' });
  const all = Object.values(AG).filter(x => x.dir && !x.out.isModel && x.out.c > 0.05).map(x => ({ x, e: ab(x.out.s) * x.out.c })).sort((p, q) => q.e - p.e);
  out.push({ q: 'Which agents are providing the strongest evidence?', a: all.slice(0, 3).map(({ x }) => `${x.name} (${x.env}, ${x.out.s > 0 ? 'bullish' : 'bearish'} ${ab(x.out.s).toFixed(2)})`).join('; ') || 'None yet.' });
  const cons = Math.sign(Q.sum(all.map(o => o.x.out.s * o.x.out.c))), dis = all.filter(o => Math.sign(o.x.out.s) === -cons && ab(o.x.out.s) > 0.15).slice(0, 4);
  out.push({ q: 'Which agents disagree?', a: dis.length ? dis.map(({ x }) => `${x.name} (${x.env}) leans ${x.out.s > 0 ? 'bullish' : 'bearish'}`).join('; ') + ` against the ${cons > 0 ? 'bullish' : 'bearish'} majority.` : 'No meaningful dissent among confident agents.' });
  const dh = X.dataHealth();
  out.push({ q: 'Is there enough reliable data to generate a meaningful forecast?', a: `${dh.level}. ${dh.issues.length ? 'Limits: ' + dh.issues.join('; ') + '.' : 'Feed live, models trained, evaluation sample adequate.'}` });
  const calls = [a, b].filter(c => c && !c.waiting).map(c => c.call);
  const head = calls.length && calls.every(c => c === 'NO EDGE' || c === 'NEUTRAL') && (!d || d.assess === 'No directional edge') ? 'No forced call — the evidence does not support a directional view right now.' : [a && a.call && a.call !== 'NO EDGE' ? `5m ${a.call}` : null, b && b.call && b.call !== 'NO EDGE' ? `15m ${b.call}` : null, d && d.assess && d.assess !== 'No directional edge' ? `Intraday ${d.assess.toLowerCase()}` : null].filter(Boolean).join(' · ') || 'No forced call.';
  return { qa: out, head, dh };
}

/* ---------- performance statistics ---------- */
X.stats = (env, h) => {
  let rows = BQ.Ledger.done(env).filter(f => !f.late && Array.isArray(f.p) && U.fin(f.o)); if (h) rows = rows.filter(f => f.h === h);
  const n = rows.length, minN = env === '5m' ? 100 : 60, out = { env, n, minN, rows };
  if (!n) { out.verdict = 'No resolved forecasts yet'; return out; }
  const cnt = [1, 1, 1]; for (const f of rows) cnt[f.o]++; const clim = cnt.map(c => c / (n + 3));
  let br = 0, br0 = 0, brc = 0, ll = 0, ll0 = 0, llc = 0, acc = 0, dirN = 0, dirHit = 0, called = 0, calledHit = 0;
  const dif = [], roll = [], bins = Array.from({ length: 10 }, () => ({ p: 0, o: 0, n: 0 })), binB = Array.from({ length: 10 }, () => ({ p: 0, o: 0, n: 0 }));
  let cum = 0, cum0 = 0;
  for (const f of rows) {
    br += f.br; br0 += f.br0; brc += Q.brier3(clim, f.o); ll += f.ll; ll0 += f.ll0; llc += Q.ll3(clim, f.o); dif.push(f.br0 - f.br);
    if (argmax(f.p) === f.o) acc++;
    if (f.o !== 1) { dirN++; if ((f.p[0] > f.p[2]) === (f.o === 0)) dirHit++; }
    if (ab(f.p[0] - f.p[2]) >= 0.06) { called++; if (f.o !== 1 && (f.p[0] > f.p[2]) === (f.o === 0)) calledHit++; }
    for (const [p, o] of [[f.p[0], f.o === 0], [f.p[2], f.o === 2]]) { const k = Math.min(9, Math.floor(p * 10)); bins[k].p += p; bins[k].o += o ? 1 : 0; bins[k].n++; }
    if (U.fin(f.pb) && U.fin(f.R)) { const k = Math.min(9, Math.floor(f.pb * 10)); binB[k].p += f.pb; binB[k].o += f.R >= 0 ? 1 : 0; binB[k].n++; }
    cum += f.br; cum0 += f.br0; roll.push({ t: f.t1, v: 1 - cum / cum0 });
  }
  Object.assign(out, { brier: br / n, brier0: br0 / n, brierC: brc / n, ll: ll / n, ll0: ll0 / n, llC: llc / n, acc: acc / n, dirAcc: dirN ? dirHit / dirN : NaN, dirN, dirCI: Q.wilson(dirHit, dirN), called, calledAcc: called ? calledHit / called : NaN, clim, roll });
  out.bss = 1 - out.brier / out.brierC; out.skill0 = 1 - out.brier / out.brier0;
  const md = Q.mean(dif), sd = Q.std(dif); out.z = n > 2 && sd > 0 ? md / (sd / sq(n)) : 0;
  const calib = bs => bs.map((b, i) => ({ i, n: b.n, p: b.n ? b.p / b.n : (i + 0.5) / 10, o: b.n ? b.o / b.n : NaN }));
  out.cal = calib(bins); out.calB = calib(binB);
  const tot = out.cal.reduce((s, b) => s + b.n, 0); out.ece = tot ? out.cal.reduce((s, b) => s + (b.n ? b.n * ab(b.p - b.o) : 0), 0) / tot : NaN;
  const byReg = {}; for (const f of rows) for (const k of [String(f.rg || '?')[0], String(f.rg || '??')[1]]) { const g = byReg[k] || (byReg[k] = { n: 0, br: 0, br0: 0 }); g.n++; g.br += f.br; g.br0 += f.br0; }
  out.byReg = Object.entries(byReg).map(([k, g]) => ({ k, name: { T: 'Trending', R: 'Mean-reverting', N: 'Random walk', H: 'High volatility', M: 'Normal volatility', L: 'Low volatility' }[k] || k, n: g.n, skill: 1 - g.br / g.br0 }));
  const rv = {}; for (const f of rows) for (const r of f.rv || []) { const g = rv[r[0]] || (rv[r[0]] = { n: 0, br: 0 }); g.n++; g.br += Q.brier3(r.slice(1), f.o); }
  out.revs = [{ k: 0, n, br: out.brier }].concat(Object.entries(rv).map(([k, g]) => ({ k: +k, n: g.n, br: g.br / g.n }))).sort((p, q) => p.k - q.k);
  const tr = rows.filter(f => f.pt && U.fin(f.pt.pnl)); let eq = 0, peak = 0, dd = 0; const curve = [];
  for (const f of tr) { eq += f.pt.pnl; peak = Math.max(peak, eq); dd = Math.min(dd, eq - peak); curve.push({ t: f.t1, v: eq }); }
  const pnls = tr.map(f => f.pt.pnl); out.paper = { n: tr.length, pnl: eq, win: tr.length ? tr.filter(f => f.pt.pnl > 0).length / tr.length : NaN, dd, curve, sharpe: pnls.length > 2 && Q.std(pnls) > 0 ? Q.mean(pnls) / Q.std(pnls) * sq(pnls.length) : NaN };
  out.verdict = n < minN ? `Insufficient sample (${n}/${minN})` : out.z > 2 ? 'Skillful vs no-edge baseline' : out.z < -2 ? 'Worse than the no-edge baseline' : 'No statistically significant skill yet';
  return out;
};
X.master = () => {
  const st = ['5m', '15m', 'day'].map(e => X.stats(e)), ok = st.filter(s => s.n >= s.minN).sort((a, b) => b.z - a.z);
  const nm = e => ({ '5m': '5-Minute', '15m': '15-Minute', day: 'Day-Trading' }[e]);
  return { st, best: ok.length ? ok[0] : null, note: ok.length ? (ok[0].z > 2 ? `${nm(ok[0].env)} environment shows the strongest evidence of skill (z ${ok[0].z.toFixed(2)}, n ${ok[0].n}).` : `No environment shows statistically significant skill yet — best so far: ${nm(ok[0].env)} (z ${ok[0].z.toFixed(2)}, n ${ok[0].n}).`) + ' Ranking uses proper scores against a no-edge baseline and requires enough out-of-sample forecasts, not hit rate.' : 'No environment has enough out-of-sample forecasts to rank yet. Ranking waits for 100 (5m) / 60 (15m, day) resolved forecasts and uses proper scores, not hit rate.' };
};

/* ---------- walk-forward backtests ---------- */
function fmDay(bars) {
  const n = bars.length, c = bars.map(b => b.c), r = [0]; for (let i = 1; i < n; i++) r.push(ln(c[i] / c[i - 1]));
  const ev = Q.ewmaVar(r.slice(1), 0.9), e9 = Q.ema(c, 9), e21 = Q.ema(c, 21), rsi = Q.rsi(c, 14), mh = Q.macd(c).hist, rows = [];
  for (let i = 26; i < n; i++) { const s = Math.max(sq(ev[i - 1]), 1e-4), z = k => ln(c[i] / c[i - k]) / (s * sq(k)); const x = [z(1), z(2), z(4), (e9[i] - e21[i]) / c[i] / s, (rsi[i] - 50) / 50, mh[i] / c[i] / s].map(v => cl(U.fin(v) ? v : 0, -4, 4)); rows.push({ t: bars[i].t, x, s, y: i + 2 < n ? cl(ln(c[i + 2] / c[i]) / (s * sq(2)), -4, 4) : null, R: i + 2 < n ? ln(c[i + 2] / c[i]) : null }); }
  return rows;
}
X.backtest = async (env, progress) => {
  const spec = env === '5m' ? { bars: S.m1(), fm: E.fm5, barMin: 1, hb: 5, w0: E.consts.W0_5, lam: 300, hMin: 5 }
    : env === '15m' ? { bars: S.bars('5m'), fm: E.fm15, barMin: 5, hb: 3, w0: E.consts.W0_15, lam: 200, hMin: 15 }
    : { bars: S.bars('30m'), fm: fmDay, barMin: 30, hb: 2, w0: [0, 0.02, 0.02, 0.03, -0.01, 0.02], lam: 60, hMin: 60 };
  const bm = spec.barMin * MIN, H = spec.hMin * MIN, done = spec.bars.filter(b => b.t < U.floorT(U.now(), bm));
  let rows = []; for (const sg of S.segments(done, bm)) if (sg.length >= 45) rows = rows.concat(spec.fm(sg).filter(r => r.y !== null));
  rows.sort((a, b) => a.t - b.t);
  const b = U.band(spec.hMin), sc = sq(spec.hb), nu = rows.length > 20 ? Q.nuFromKurt(Q.exKurt(rows.map(r => r.y))) : 5, res = []; let w = spec.w0.slice(), lastFit = -Infinity;
  for (let k = 0; k < rows.length; k++) {
    const r = rows[k], tc = r.t + bm; if (tc % H !== 0) continue;
    if (tc - lastFit >= HOUR) { const tr = rows.filter(q => q.t + bm * (spec.hb + 1) <= tc).slice(-4000); if (tr.length >= 30) w = Q.ridge(tr.map(q => q.x), tr.map(q => q.y), spec.lam, spec.w0); lastFit = tc; }
    const d = cl(0.8 * Q.dot(w, r.x), -0.6, 0.6), bz = b / (r.s * sc), p = E.probsZ(d, bz, nu), p0 = E.probsZ(0, bz, nu), o = E.cls3(r.R, b);
    res.push({ t: tc, p, p0, o, R: r.R, d });
    if (res.length % 150 === 0) { if (progress) progress(k / rows.length); await U.sleep(0); }
  }
  const n = res.length, out = { env, n, rows: rows.length, span: rows.length ? [rows[0].t, rows[rows.length - 1].t] : null };
  if (n < 10) { out.note = `Only ${n} test windows in the available history — not enough for a backtest. History grows while Bitcoin Quantum runs (1-minute archive).`; return out; }
  let br = 0, br0 = 0, ll = 0, acc = 0, dirN = 0, dirHit = 0; const bins = Array.from({ length: 10 }, () => ({ p: 0, o: 0, n: 0 })), dif = [];
  const cfg = BQ.cfg.paper[env] || BQ.cfg.paper.day, fee = BQ.cfg.paper.fee / 1e4, N = BQ.cfg.paper.notional; let eq = 0, peak = 0, dd = 0, trades = 0, wins = 0; const curve = [];
  for (const q of res) {
    const a = Q.brier3(q.p, q.o), a0 = Q.brier3(q.p0, q.o); br += a; br0 += a0; dif.push(a0 - a); ll += Q.ll3(q.p, q.o); if (argmax(q.p) === q.o) acc++;
    if (q.o !== 1) { dirN++; if ((q.p[0] > q.p[2]) === (q.o === 0)) dirHit++; }
    for (const [p, o] of [[q.p[0], q.o === 0], [q.p[2], q.o === 2]]) { const k = Math.min(9, Math.floor(p * 10)); bins[k].p += p; bins[k].o += o ? 1 : 0; bins[k].n++; }
    const edge = q.p[0] - q.p[2]; if (ab(edge) >= cfg.edge) { const sd = Math.sign(edge), pnl = sd * (Math.exp(q.R) - 1) * N - 2 * fee * N; eq += pnl; trades++; if (pnl > 0) wins++; peak = Math.max(peak, eq); dd = Math.min(dd, eq - peak); }
    curve.push({ t: q.t, v: eq });
  }
  const sd = Q.std(dif);
  Object.assign(out, { brier: br / n, brier0: br0 / n, skill0: 1 - br / br0, ll: ll / n, acc: acc / n, dirAcc: dirN ? dirHit / dirN : NaN, dirCI: Q.wilson(dirHit, dirN), z: sd > 0 ? Q.mean(dif) / (sd / sq(n)) : 0, cal: bins.map((x, i) => ({ i, n: x.n, p: x.n ? x.p / x.n : (i + 0.5) / 10, o: x.n ? x.o / x.n : NaN })), paper: { trades, wins, pnl: eq, dd, curve }, w });
  out.note = n < 100 ? `Small sample (${n} windows): treat as indicative only.` : '';
  return out;
};

/* ---------- options analytics: statistical (physical-measure) volatility surface ---------- */
const TEN = [{ k: '15m', m: 15 }, { k: '1h', m: 60 }, { k: '4h', m: 240 }, { k: '1d', m: 1440 }, { k: '3d', m: 4320 }, { k: '7d', m: 10080 }];
function tenorSamples(m) {
  let best = null;
  for (const tf of ['1m', '5m', '15m', '30m', '1h', '4h', '1D']) {
    const bm = S.TFMIN[tf], L = Math.round(m / bm); if (L < 2 || bm > m / 2) continue;
    const seg = S.lastSeg(S.bars(tf).filter(b => b.t + bm * MIN <= U.now()), bm * MIN); if (seg.length < L + 25) continue;
    const c = seg.map(b => b.c), r = Q.logRets(c), ev = Q.ewmaVar(r, 0.94), z = [];
    for (let i = 20; i + L < c.length; i++) { const s = sq(ev[i - 1]); if (s > 0) z.push(ln(c[i + L] / c[i]) / (s * sq(L))); }
    const cand = { tf, L, z, sNow: sq(ev[ev.length - 1]) * sq(L), kurt: Q.exKurt(r), neff: z.length / L };
    if (!best || Math.min(cand.neff, 150) > Math.min(best.neff, 150)) best = cand;
  }
  return best;
}
X.opt = () => E.cached('opt', 60000, () => {
  const P = M.price; if (!U.fin(P)) return null; const out = [];
  for (const t of TEN) {
    const smp = tenorSamples(t.m); if (!smp) continue;
    const T = t.m / YEARMIN, sigT = smp.sNow, mz = Q.mean(smp.z), zs = smp.z.map(v => v - mz), param = smp.neff < 25, nu = Q.nuFromKurt(smp.kurt / Math.max(1, smp.L / 2));
    const R = param ? Array.from({ length: 400 }, (_, i) => sigT * sq((nu - 2) / nu) * Q.tinv((i + 0.5) / 400, nu)) : zs.map(v => v * sigT);
    const ks = [], ivs = [];
    for (let j = -10; j <= 10; j++) {
      const x = j * 0.25, k = x * sigT, K = Math.exp(k); let pay = 0;
      for (const rr of R) pay += k < 0 ? Math.max(K - Math.exp(rr), 0) : Math.max(Math.exp(rr) - K, 0);
      pay /= R.length; const C = k < 0 ? pay + 1 - K : pay, iv = Q.impliedVol(C, 1, K, T);
      if (U.fin(iv) && iv > 0.01 && iv < 6) { ks.push(k); ivs.push(iv); }
    }
    if (ks.length < 5) continue;
    const sabr = Q.sabrFit(ks, ivs, T, 0.7), ivAt = k => Q.sabr(1, Math.exp(k), T, sabr.alpha, 0.7, sabr.rho, sabr.nu);
    out.push({ k: t.k, m: t.m, T, src: smp.tf, n: smp.z.length, neff: smp.neff, param, sigT, nu, ks, ivs, sabr, atm: ivAt(0), skew: ivAt(-sigT) - ivAt(sigT), wing: (ivAt(-2 * sigT) + ivAt(2 * sigT)) / 2 - ivAt(0), z: zs });
  }
  if (out.length < 2) return { P, ten: out, note: 'Needs more history to build a term structure.' };
  const wFn = (k, T) => { let i = out.findIndex(o => o.T >= T); if (i <= 0) i = i === 0 ? 1 : out.length - 1; const a = out[i - 1], b = out[i], f = cl((T - a.T) / (b.T - a.T), 0, 1.5); const w = s => Q.sabr(1, Math.exp(k), s.T, s.sabr.alpha, 0.7, s.sabr.rho, s.sabr.nu) ** 2 * s.T; return Math.max(1e-10, w(a) + f * (w(b) - w(a))); };
  const xs = []; for (let j = -8; j <= 8; j++) xs.push(j * 0.25);
  const surf = out.map(o => xs.map(x => Q.sabr(1, Math.exp(x * o.sigT), o.T, o.sabr.alpha, 0.7, o.sabr.rho, o.sabr.nu)));
  const lv = out.map(o => xs.map(x => { const k = x * o.sigT; return Q.dupire(wFn, k, o.T, Math.max(1e-4, o.sigT * 0.1), o.T * 0.1); }));
  return { P, ten: out, xs, surf, lv };
});
X.binary = (K, minutes) => {
  const o = X.opt(), P = M.price; if (!o || !o.ten.length || !U.fin(P) || !(K > 0)) return null;
  const t = o.ten.reduce((b, x) => (ab(ln(x.m / minutes)) < ab(ln(b.m / minutes)) ? x : b), o.ten[0]);
  const sig = t.sigT * sq(minutes / t.m), k = ln(K / P), emp = !t.param ? t.z.filter(z => z * sig > k).length / t.z.length : NaN, par = 1 - Q.tcdf(k / (sig * sq((t.nu - 2) / t.nu)), t.nu);
  return { emp, par, sig, tenor: t.k, n: t.z.length, k };
};

/* ---------- volatility intelligence ---------- */
X.vol = () => E.cached('vol', 20000, () => {
  const ann = (s, barMin) => s * sq(YEARMIN / barMin), b1h = S.bars('1h').slice(-25), b1d = S.bars('1D').slice(-21), m1 = S.lastSeg(S.m1(), MIN).slice(-61), b5 = S.lastSeg(S.bars('5m'), 5 * MIN);
  const rStd = b => Q.std(Q.logRets(b.map(x => x.c)));
  const est = [
    ['Close-to-close (1m, last hour)', ann(rStd(m1), 1)], ['Close-to-close (1h, 24h)', ann(rStd(b1h), 60)], ['Parkinson (1h, 24h)', ann(Q.barVol(b1h, 'park'), 60)], ['Garman–Klass (1h, 24h)', ann(Q.barVol(b1h, 'gk'), 60)],
    ['Rogers–Satchell (1h, 24h)', ann(Q.barVol(b1h, 'rs'), 60)], ['Yang–Zhang (1h, 24h)', ann(Q.yangZhang(b1h), 60)], ['Close-to-close (daily, 20d)', ann(rStd(b1d), 1440)], ['Yang–Zhang (daily, 20d)', ann(Q.yangZhang(b1d), 1440)],
  ];
  const ewH = Q.ewmaVar(Q.logRets(S.lastSeg(S.bars('1h'), HOUR).map(x => x.c))); est.push(['EWMA λ 0.94 (1h)', ann(sq(ewH[ewH.length - 1] || NaN), 60)]);
  const g = AG.dF.out.g; if (g) { est.push(['GARCH(1,1) now (30m)', ann(sq(g.next), 30)]); est.push(['GARCH long-run (30m)', ann(sq(g.lr), 30)]); }
  const r5 = Q.logRets(b5.map(x => x.c)).slice(-288), js = Q.jumpShare(r5);
  const cone = [['5m', '1m', 5], ['15m', '5m', 3], ['1h', '15m', 4], ['4h', '1h', 4], ['1d', '4h', 6]].map(([lbl, tf, L]) => {
    const bm = S.TFMIN[tf], seg = S.lastSeg(S.bars(tf), bm * MIN), c = seg.map(x => x.c), v = [];
    for (let i = L; i < c.length; i++) v.push(ab(ln(c[i] / c[i - L])) * sq(Math.PI / 2) * sq(YEARMIN / (bm * L)));
    const s = Q.sorted(v), r = Q.logRets(c), ev = Q.ewmaVar(r, 0.94);
    return { lbl, n: v.length, q: [0.1, 0.25, 0.5, 0.75, 0.9].map(p => Q.quantile(s, p)), now: ev.length ? ann(sq(ev[ev.length - 1]), bm) : NaN };
  });
  let env = null;
  if (g) { const steps = 48, path = Q.garchPath(g, steps); let cum = 0; const b30 = S.bars('30m'), atr = Q.atr(b30, 14), a = atr[atr.length - 1] / M.price; env = path.map((v, i) => { cum += v; return { i: i + 1, g: 2 * sq(cum), a: 2 * a * sq(i + 1) }; }); }
  return { est, jumpShare: js, cone, env, g };
});

/* ---------- liquidity analytics ---------- */
X.liq = () => E.cached('liq', 10000, () => {
  const c = E.ED.cur && E.ED.cur.c; const st = c ? E.sessionStats(c) : null, m1 = S.m1().slice(-60), r = Q.logRets(m1.map(b => b.c));
  const amihud = m1.length > 5 ? Q.mean(m1.slice(1).map((b, i) => (b.v * b.c > 0 ? ab(r[i]) / (b.v * b.c) * 1e6 * 1e4 : NaN)).filter(U.fin)) : NaN;
  const roll = Q.roll(m1.map(b => b.c).slice(1).map((v, i) => v - m1[i].c)), rollBps = U.fin(roll) && M.price ? roll / M.price * 1e4 : NaN;
  return { st, amihud, rollBps, kyle: E.kyleSeries(), vpin: AG.u5.out.vpin, hk: AG.u5.out.hk };
});

/* ---------- quantitative models ---------- */
X.models = () => E.cached('models', 30000, () => {
  const segs = S.segments(S.m1().filter(b => b.t < U.floorT(U.now(), MIN)), MIN); let m1 = segs.length ? segs[segs.length - 1] : [];
  if (m1.length < 151) for (let i = segs.length - 2; i >= 0; i--) if (segs[i].length >= 261) { m1 = segs[i]; break; }
  const r1 = Q.logRets(m1.map(b => b.c)), s5 = S.subRets(5000, 45 * MIN), asOf = m1.length ? m1[m1.length - 1].t + MIN : NaN, stale = asOf < U.floorT(U.now(), MIN) - 2 * MIN, tag = stale ? ' (archive, to ' + U.hm(asOf) + ')' : '';
  let hs = null;
  if (r1.length >= 150) { const W = r1.length >= 260 ? [25, 50, 75, 100, 125, 150, 175, 200] : [20, 30, 40, 50, 60, 70, 80, 90, 100].filter(w => w <= r1.length - 30); hs = Object.assign(Q.hurstSurface(r1, W, Math.min(60, r1.length - Math.max(...W))), { src: '1-minute' + tag }); }
  else if (s5.length >= 120) { const W = [20, 30, 40, 50, 60, 70, 80, 90].filter(w => w <= s5.length - 30); hs = Object.assign(Q.hurstSurface(s5, W, Math.min(60, s5.length - Math.max(...W))), { src: '5-second' }); }
  const mf = []; if (s5.length >= 200) mf.push(Object.assign(Q.mfdfa(s5) || {}, { lbl: '5-second returns', n: s5.length })); if (r1.length >= 200) mf.push(Object.assign(Q.mfdfa(r1) || {}, { lbl: '1-minute returns' + tag, n: r1.length }));
  let ot = null; const pickOT = () => {
    if (r1.length >= 180) return { rec: r1.slice(-60), base: r1.slice(0, -60), lbl: 'last 60 one-minute returns vs the prior ' + (r1.length - 60) };
    if (s5.length >= 240) return { rec: s5.slice(-60), base: s5.slice(0, -60), lbl: 'last 5 minutes of 5-second returns vs the prior ' + Math.round((s5.length - 60) / 12) + ' minutes' };
    const b5 = Q.logRets(S.lastSeg(S.bars('5m'), 5 * MIN).map(b => b.c)); if (b5.length >= 40) return { rec: b5.slice(-12), base: b5.slice(0, -12), lbl: 'last hour of 5-minute returns vs the prior ' + Math.round((b5.length - 12) / 12) + ' hours' };
    return null;
  };
  const sel = pickOT();
  if (sel) { const sd = Q.mad(sel.base) * 1.4826 || Q.std(sel.base); const a = sel.base.map(v => v / sd), b = sel.rec.map(v => v / sd), grid = []; for (let i = 0; i <= 120; i++) grid.push(-5 + i / 12); ot = { lbl: sel.lbl, w2: Q.w2(a, b), grid, dens: Q.w2Geodesic(a, b, [0, 0.25, 0.5, 0.75, 1], grid), meanShift: Q.mean(b) - Q.mean(a), volRatio: Q.std(b) / Q.std(a) }; X.w2hist.push({ t: U.now(), v: ot.w2 }); if (X.w2hist.length > 500) X.w2hist.shift(); }
  const vrp = r1.length >= 60 ? [2, 3, 4, 6, 8, 12, 16].map(q => Object.assign({ q }, Q.vratio(r1, q))) : [];
  const acf = r1.length >= 60 ? { r: Q.acf(r1, 20), a: Q.acf(r1.map(ab), 20), band: 1.96 / sq(r1.length) } : null;
  const hm = AG.sr15.out.hm, b5 = S.lastSeg(S.bars('5m').filter(b => b.t < U.floorT(U.now(), 5 * MIN)), 5 * MIN);
  return { hs, mf, ot, vrp, acf, hmm: hm ? { hm, t: b5.slice(-hm.gamma.length).map(b => b.t) } : null, n1: r1.length, n5s: s5.length, eta: s5.length < 120 ? Math.ceil((120 - s5.length) * 5 / 60) : 0, etaMf: s5.length < 200 ? Math.ceil((200 - s5.length) * 5 / 60) : 0 };
});
X.w2hist = [];
})();
