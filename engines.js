/* Bitcoin Quantum — three independent forecasting environments, their agents and the forecast ledger */
(() => {
'use strict';
const BQ = window.BQ, Q = BQ.Q, U = BQ.U, M = BQ.M, S = BQ.S;
const { MIN, HOUR, DAY } = U;
const E = BQ.E = {};
const cl = Q.clamp, sq = Math.sqrt, ln = Math.log, ab = Math.abs;
const memo = new Map();
const cached = E.cached = (key, ttl, fn) => {
  const e = memo.get(key), now = Date.now(); if (e && now - e.t < ttl) return e.v;
  let v; const t0 = performance.now(); try { v = fn(); } catch (err) { console.warn('[BQ]', key, err); v = e ? e.v : null; }
  if (BQ.Bus) BQ.Bus.emit('compute', { key, ms: Math.round(performance.now() - t0), ok: v != null });
  memo.set(key, { t: v == null ? now - ttl + Math.min(ttl, 5000) : now, v }); return v;
};
E.dropCache = prefix => { for (const k of [...memo.keys()]) if (!prefix || k.startsWith(prefix)) memo.delete(k); };

/* ---------- predictive distribution → UP / NEUTRAL / DOWN ---------- */
const tScale = nu => sq((nu - 2) / nu);
E.probs = (rel, mu, sig, nu, b) => {
  if (!(sig > 1e-9)) { const R = rel + mu; return R > b ? [1, 0, 0] : R < -b ? [0, 0, 1] : [0, 1, 0]; }
  const s = sig * tScale(nu), up = 1 - Q.tcdf((b - rel - mu) / s, nu), dn = Q.tcdf((-b - rel - mu) / s, nu);
  return [Math.max(0, up), Math.max(0, 1 - up - dn), Math.max(0, dn)];
};
E.pBin = (rel, mu, sig, nu) => (sig > 1e-9 ? 1 - Q.tcdf((-rel - mu) / (sig * tScale(nu)), nu) : (rel + mu >= 0 ? 1 : 0));
E.probsZ = (d, bz, nu) => { const s = tScale(nu), up = 1 - Q.tcdf((bz - d) / s, nu), dn = Q.tcdf((-bz - d) / s, nu); return [up, Math.max(0, 1 - up - dn), dn]; };
E.qPrice = (p0, rel, mu, sig, nu, q) => p0 * Math.exp(rel + mu + sig * tScale(nu) * Q.tinv(q, nu));
const cls3 = (R, b) => (R > b ? 0 : R < -b ? 2 : 1);
E.cls3 = cls3;

/* ---------- agents ---------- */
const AG = E.AG = {};
function agent(id, env, name, role, dir, run) { return (AG[id] = { id, env, name, role, dir, run, out: { s: 0, c: 0, txt: 'Waiting for data…', m: [] } }); }
function runA(a, ctx) {
  const prev = a.out, t0 = performance.now(); a.busyAt = Date.now();
  try { const o = a.run(ctx); if (o) { a.out = Object.assign({ s: 0, c: 0, txt: '', m: [] }, o); a.out.s = cl(+a.out.s || 0, -1, 1); a.out.c = cl(+a.out.c || 0, 0, 1); a.out.at = U.now(); } }
  catch (e) { a.out = { s: 0, c: 0, txt: 'Calculation error: ' + e.message, m: [], err: 1, at: U.now() }; console.warn('[BQ agent]', a.id, e); }
  a.runs = (a.runs || 0) + 1; a.ms = performance.now() - t0; a.ranAt = Date.now();
  const o = a.out, B = BQ.Bus;
  if (B) {
    if (o.err && !prev.err) B.emit('agent.error', { id: a.id, env: a.env, msg: o.txt });
    else if (!o.err && prev.err) B.emit('agent.ok', { id: a.id, env: a.env });
    else if (!o.err && !prev.at && o.at) { B.emit('agent.online', { id: a.id, env: a.env }); a.lsS = o.s; a.lsT = Date.now(); }
    else if (!o.err && a.dir && o.c > 0.05) { // a meaningful change in the agent's reading (throttled so normal jitter is not reported)
      const ls = a.lsS || 0, flip = Math.sign(o.s) !== Math.sign(ls) && ab(o.s) >= 0.15, jump = ab(o.s - ls) >= 0.25;
      if ((flip || jump) && Date.now() - (a.lsT || 0) > 30000) { B.emit('agent.signal', { id: a.id, env: a.env, s: o.s, from: ls, c: o.c }); a.lsS = o.s; a.lsT = Date.now(); }
    }
  }
  return a.out;
}
const trustE = (env, id, rg, t) => (BQ.Mem && BQ.Mem.trustEarly ? BQ.Mem.trustEarly(env, id, rg, t) : 1); // shadow test only (early learning)
const trust = (env, id, rg, t) => { const m = BQ.Mem ? BQ.Mem.trust(env, id, rg, t) : 1; return BQ.Auto ? BQ.Auto.trust(m, env, id, t) : m; }; // agent memory: ×0.5–×1.5 from its record in this regime and session; Autopilot (auto.js) may bench (0) or nudge it, inside the same limits
E.trust = trust;
const fmtS = x => (U.fin(x) ? (x >= 0 ? '+' : '−') + ab(x).toFixed(2) : '—');

/* ---------- 5-minute feature model (shared by live, training and backtest) ---------- */
const F5 = ['1m return', '3m return', '5m return', 'EMA 9/21 spread', 'RSI(14)', 'MACD histogram', 'VWAP deviation', 'Volume acceleration', 'Trade-flow imbalance', 'Book imbalance', 'Hurst × momentum', 'Jump statistic', '5s return', '15s return', '30s return', 'Order-flow imbalance', 'Microprice offset'];
const W0_5 = [-0.02, 0, 0.02, 0.02, 0, 0.01, -0.02, 0.02, 0.05, 0.04, 0.04, -0.03, 0, 0.01, 0.01, 0.02, 0.02];
const SC120 = [4, 6, 8, 12, 16, 24, 30];
function dailyVwap(bars) { const vw = new Array(bars.length); let pv = 0, vv = 0, day = -1; for (let i = 0; i < bars.length; i++) { const b = bars[i], d = U.floorT(b.t, DAY); if (d !== day) { pv = 0; vv = 0; day = d; } const tp = (b.h + b.l + b.c) / 3; pv += tp * (b.v || 0); vv += b.v || 0; vw[i] = vv > 0 ? pv / vv : b.c; } return vw; }
function fm5(bars, want) {
  const n = bars.length, c = bars.map(b => b.c), r = [0]; for (let i = 1; i < n; i++) r.push(ln(c[i] / c[i - 1]));
  const ev = Q.ewmaVar(r.slice(1), 0.94), e9 = Q.ema(c, 9), e21 = Q.ema(c, 21), rsi = Q.rsi(c, 14), mh = Q.macd(c).hist, vw = dailyVwap(bars);
  const idx = want || Array.from({ length: Math.max(0, n - 30) }, (_, k) => k + 30), rows = [];
  for (const i of idx) {
    if (i < 30 || i >= n) continue;
    const s = Math.max(sq(ev[i - 1]), 2e-5), r3 = ln(c[i] / c[i - 3]), r5 = ln(c[i] / c[i - 5]), z5 = r5 / (s * sq(5));
    const v3 = (bars[i].v + bars[i - 1].v + bars[i - 2].v) / 3; let v30 = 0; for (let j = i - 29; j <= i; j++) v30 += bars[j].v; v30 /= 30;
    const vacc = v30 > 0 && v3 > 0 ? Math.sign(r3) * cl(ln(v3 / v30), -2, 2) / 2 : 0;
    let fb = 0, fs = 0, kn = 0; for (let j = i - 2; j <= i; j++) if (bars[j].bv != null && bars[j].sv != null) { fb += bars[j].bv; fs += bars[j].sv; kn++; }
    const tfi = kn && fb + fs > 0 ? (fb - fs) / (fb + fs) : 0;
    let im = 0, imn = 0; for (let j = i - 1; j <= i; j++) if (U.fin(bars[j].imb)) { im += bars[j].imb; imn++; }
    const H = i >= 120 ? Q.dfa(r.slice(i - 119, i + 1), SC120).H : NaN;
    const hint = U.fin(H) ? cl((H - 0.5) * 4, -1, 1) * cl(z5, -2, 2) : 0;
    let bv = 0; for (let j = i - 28; j < i; j++) bv += ab(r[j]) * ab(r[j - 1]); bv = bv * (Math.PI / 2) / 28;
    const jump = bv > 0 ? cl(r[i] / sq(bv), -6, 6) / 6 : 0;
    const x = [r[i] / s, r3 / (s * sq(3)), z5, (e9[i] - e21[i]) / c[i] / s, (rsi[i] - 50) / 50, mh[i] / c[i] / s, (c[i] - vw[i]) / c[i] / (s * sq(30)), vacc, tfi, imn ? im / imn : 0, hint, jump, 0, 0, 0, 0, 0].map(v => cl(U.fin(v) ? v : 0, -4, 4));
    const y = i + 5 < n ? cl(ln(c[i + 5] / c[i]) / (s * sq(5)), -4, 4) : null;
    rows.push({ i, t: bars[i].t, x, y, s, H, R: i + 5 < n ? ln(c[i + 5] / c[i]) : null });
  }
  return rows;
}
E.fm5 = fm5;

/* ---------- 15-minute feature model (on 5-minute bars) ---------- */
const F15 = ['5m return', '10m return', '15m return', '30m return', '60m return', 'EMA 9/21 (5m)', 'EMA 21/50 (5m)', 'RSI(14) 5m', 'MACD hist 5m', 'Bollinger %B', 'VWAP deviation', 'Volume-profile position', 'OBV slope', 'Trade-flow imbalance', 'Hurst × momentum', '1m return (live)', '3m return (live)', 'Book imbalance 5m (live)', 'Flow imbalance 15m (live)'];
const W0_15 = [0, 0.02, 0.03, 0.02, 0.01, 0.03, 0.02, -0.02, 0.02, -0.02, -0.02, -0.02, 0.02, 0.05, 0.04, 0.01, 0.02, 0.04, 0.05];
const SC100 = [4, 6, 8, 12, 16, 20, 25];
function fm15(bars, want) {
  const n = bars.length, c = bars.map(b => b.c), r = [0]; for (let i = 1; i < n; i++) r.push(ln(c[i] / c[i - 1]));
  const ev = Q.ewmaVar(r.slice(1), 0.9), e9 = Q.ema(c, 9), e21 = Q.ema(c, 21), e50 = Q.ema(c, 50), rsi = Q.rsi(c, 14), mh = Q.macd(c).hist, bb = Q.boll(c, 20, 2), vw = dailyVwap(bars), obv = Q.obv(bars);
  const idx = want || Array.from({ length: Math.max(0, n - 30) }, (_, k) => k + 30), rows = [];
  for (const i of idx) {
    if (i < 30 || i >= n) continue;
    const s = Math.max(sq(ev[i - 1]), 5e-5), z = k => ln(c[i] / c[i - k]) / (s * sq(k));
    let vpN = 0; if (i >= 47) { const vp = Q.volumeProfile(bars.slice(i - 47, i + 1), 24); if (vp && vp.vah > vp.val) vpN = cl((c[i] - vp.poc) / (vp.vah - vp.val), -2, 2); }
    let vs = 0; for (let j = i - 11; j <= i; j++) vs += bars[j].v || 0;
    const obvN = vs > 0 ? cl((obv[i] - obv[i - 12]) / vs, -1, 1) : 0;
    let fb = 0, fs = 0; for (let j = i - 2; j <= i; j++) { fb += bars[j].bv || 0; fs += bars[j].sv || 0; }
    const tfi = fb + fs > 0 ? (fb - fs) / (fb + fs) : 0;
    const H = i >= 100 ? Q.dfa(r.slice(i - 99, i + 1), SC100).H : NaN;
    const hint = U.fin(H) ? cl((H - 0.5) * 4, -1, 1) * cl(z(3), -2, 2) : 0;
    const x = [z(1), z(2), z(3), z(6), z(12), (e9[i] - e21[i]) / c[i] / s, (e21[i] - e50[i]) / c[i] / (s * sq(2)), (rsi[i] - 50) / 50, mh[i] / c[i] / s, U.fin(bb.pb[i]) ? bb.pb[i] - 0.5 : 0, (c[i] - vw[i]) / c[i] / (s * sq(6)), vpN, obvN, tfi, hint, 0, 0, 0, 0].map(v => cl(U.fin(v) ? v : 0, -4, 4));
    const y = i + 3 < n ? cl(ln(c[i + 3] / c[i]) / (s * sq(3)), -4, 4) : null;
    rows.push({ i, t: bars[i].t, x, y, s, H, R: i + 3 < n ? ln(c[i + 3] / c[i]) : null });
  }
  return rows;
}
E.fm15 = fm15;

/* ---------- ridge model with prior, walk-forward validation ---------- */
function fitModel(rows, led, w0, lam) {
  const all = rows.map(r => ({ x: r.x, y: r.y, w: 1, bz: r.bz })).concat(led.map(r => ({ x: r.x, y: r.y, w: 2, bz: r.bz })));
  const n = all.length, base = { w: w0.slice(), n, nVal: 0, bss: NaN, ic: NaN, nu: 5, kappa: 0.6, prior: true, at: Date.now(), cl: [0.46, 0.08, 0.46] };
  if (n < 25) return base;
  const nu = Q.nuFromKurt(Q.exKurt(all.map(r => r.y)));
  const cut = Math.floor(n * 0.7), tr = all.slice(0, cut), va = all.slice(cut);
  const wTr = Q.ridge(tr.map(r => r.x), tr.map(r => r.y), lam, w0, tr.map(r => r.w));
  const cnt = [1, 1, 1]; for (const r of tr) cnt[cls3(r.y, r.bz)]++; const clim = cnt.map(c => c / (tr.length + 3));
  let bm = 0, bc = 0; const pr = [], ys = [];
  for (const r of va) { const d = cl(Q.dot(wTr, r.x), -0.6, 0.6), k = cls3(r.y, r.bz); bm += Q.brier3(E.probsZ(d, r.bz, nu), k); bc += Q.brier3(clim, k); pr.push(d); ys.push(r.y); }
  const bss = va.length ? 1 - bm / bc : NaN, w = Q.ridge(all.map(r => r.x), all.map(r => r.y), lam, w0, all.map(r => r.w));
  const ic = Q.corr(pr, ys); let kappa = va.length < 60 ? 0.5 : cl(0.35 + 25 * bss, 0.15, 1.2); if (va.length >= 60 && !(ic > 0)) kappa = Math.min(kappa, 0.25);
  return { w, n, nVal: va.length, bss, ic, nu, kappa, prior: false, at: Date.now(), cl: clim };
}
E.fitModel = fitModel;

/* ---------- forecast ledger (persisted per environment per UTC day) ---------- */
const Ledger = BQ.Ledger = {
  rows: { '5m': new Map(), '15m': new Map(), day: new Map() }, loaded: false,
  path: (env, t) => 'ledger/' + env + '-' + U.dayKey(t),
  put(f) { this.rows[f.env].set(f.id, f); BQ.Store.patch(this.path(f.env, f.t0), { env: f.env, day: U.dayKey(f.t0) }, { f: { [f.id]: JSON.parse(JSON.stringify(f)) } }); },
  list(env) { return [...this.rows[env].values()].sort((a, b) => a.t0 - b.t0 || a.iss - b.iss); },
  done(env) { return this.list(env).filter(f => f.st === 'done'); },
  async load() {
    const days = BQ.Store.days(14), keys = ['5m', '15m', 'day'].flatMap(env => days.map(d => [env, d])), docs = await BQ.Store.getMany(keys.map(([env, d]) => 'ledger/' + env + '-' + d));
    for (const [ki, [env, d]] of keys.entries()) {
      const doc = docs[ki]; if (!doc || !doc.f) continue;
      BQ.Store.known.add('ledger/' + env + '-' + d);
      for (const id in doc.f) { const f = doc.f[id]; if (f && f.id && !this.rows[env].has(id)) this.rows[env].set(id, f); }
    }
    this.loaded = true;
  },
  async clear(env) {
    const envs = env ? [env] : ['5m', '15m', 'day'];
    for (const e of envs) { const days = new Set([...this.rows[e].values()].map(f => U.dayKey(f.t0))); for (const d of days) await BQ.Store.del('ledger/' + e + '-' + d); this.rows[e].clear(); }
  },
};

/* ---------- paper trading ---------- */
const Paper = BQ.Paper = {
  manual: new Map(),
  auto(env, f) {
    const c = BQ.cfg.paper[env === 'day' ? 'day' : env]; if (!c || !c.auto) return null;
    const edge = f.p[0] - f.p[2]; if (ab(edge) < c.edge || f.cf < c.conf) return null;
    if (f.spk) return null;                                   // Spike Guard: no paper trade in a guarded window
    return { sd: edge > 0 ? 1 : -1, n: BQ.cfg.paper.notional, fee: BQ.cfg.paper.fee };
  },
  settle(pt, s, e) { if (!pt || !(s > 0) || !(e > 0)) return; pt.pnl = pt.sd * (e / s - 1) * pt.n - 2 * pt.fee / 1e4 * pt.n; pt.ret = pt.sd * (e / s - 1); },
  open(env, side) {
    const en = env === '5m' ? E.E5 : E.E15; const w = en.win; if (!w || !U.fin(M.price)) return null;
    const t = U.now(), id = 'm' + env + '-' + t;
    const tr = { id, env, t, t1: w.t1, sd: side, entry: M.price, n: BQ.cfg.paper.notional, fee: BQ.cfg.paper.fee, st: 'open' };
    this.manual.set(id, tr); BQ.Store.patch('paper/' + U.dayKey(t), { day: U.dayKey(t) }, { t: { [id]: tr } }); return tr;
  },
  tick(now) {
    for (const tr of this.manual.values()) {
      if (tr.st !== 'open' || now < tr.t1 + 5000) continue;
      const end = endPrice(tr.t1, now); if (!U.fin(end.p)) continue;
      tr.exit = end.p; tr.st = 'done'; tr.pnl = tr.sd * (tr.exit / tr.entry - 1) * tr.n - 2 * tr.fee / 1e4 * tr.n;
      BQ.Store.patch('paper/' + U.dayKey(tr.t), { day: U.dayKey(tr.t) }, { t: { [tr.id]: tr } });
    }
  },
  async load() { for (const d of BQ.Store.days(7)) { const doc = await BQ.Store.get('paper/' + d); if (doc && doc.t) for (const id in doc.t) this.manual.set(id, doc.t[id]); } },
};
function endPrice(t1, now) { // close of the last 1-minute bar before t1 (exchange candle), else last trade before t1
  const i = U.bsearch(M.m1, t1 - MIN);
  if (i >= 0 && M.m1[i].fin && U.fin(M.m1[i].c)) return { p: M.m1[i].c, src: 'candle' };
  if (now > t1 + 120000) { const p = S.priceAt(t1 - 1); if (U.fin(p) && M.px.length && M.px[0].t < t1 - 30000) return { p, src: 'live' }; }
  return { p: NaN };
}
function startPrice(t0) { const i = U.bsearch(M.m1, t0); return i >= 0 && M.m1[i].api && U.fin(M.m1[i].o) ? M.m1[i].o : NaN; }

/* ---------- shared resolution of fixed-window forecasts ---------- */
function resolve(env, now) {
  for (const f of Ledger.rows[env].values()) {
    if (f.st !== 'open' || now < f.t1 + 5000) continue;
    const sp = startPrice(f.t0); if (U.fin(sp) && env !== 'day') f.s = sp;
    const end = endPrice(f.t1, now);
    if (!U.fin(end.p)) { if (now > f.t1 + 45 * MIN) { f.st = 'void'; f.why = 'no price at expiry (page was closed)'; Ledger.put(f); } continue; }
    const R = ln(end.p / f.s), k = cls3(R, f.b);
    Object.assign(f, { e: end.p, es: end.src, o: k, R, ysd: cl(R / (f.sg || 1e-9), -4, 4), br: Q.brier3(f.p, k), ll: Q.ll3(f.p, k), br0: Q.brier3(f.p0, k), ll0: Q.ll3(f.p0, k), st: 'done', rt: now });
    f.win = f.br < f.br0; f.dirHit = k === 1 ? null : (f.p[0] > f.p[2]) === (k === 0);
    Paper.settle(f.pt, f.s, f.e);
    Ledger.put(f); BQ.Bus.emit('resolved', { env, id: f.id, o: k, win: f.win, br: f.br, br0: f.br0 });
  }
}

/* ---------- live context builders ---------- */
function ctx5(now) {
  const curMin = U.floorT(now, MIN), done = S.m1().filter(b => b.t < curMin), seg = S.lastSeg(done, MIN);
  if (seg.length < 32) return { need: `Collecting 1-minute history (${seg.length}/32 bars)` };
  const bars = seg.slice(-400), row = fm5(bars, [bars.length - 1])[0]; if (!row) return { need: 'Preparing features…' };
  const s1 = row.s, sR = ms => { const r = S.retOver(ms); return U.fin(r) ? cl(r / (s1 * sq(ms / MIN)), -4, 4) : 0; };
  let ofi = 0, l1 = 0, nb = 0, imbS = 0; for (let i = M.bookHist.length - 1; i >= 0 && M.bookHist[i].t >= now - 60000; i--) { const b = M.bookHist[i]; ofi += b.ofi; l1 += b.l1; imbS += b.imbW; nb++; }
  const bk = M.book, x = row.x.slice();
  x[12] = sR(5000); x[13] = sR(15000); x[14] = sR(30000);
  x[15] = nb && l1 > 0 ? cl(ofi / (l1 / nb) / 3, -3, 3) : 0;
  x[16] = bk ? cl((bk.micro - bk.mid) / Math.max(bk.spread, 0.01) * 2, -1, 1) : 0;
  if (nb) x[9] = imbS / nb; const f3 = S.flow(180000); if (f3.n > 10) x[8] = f3.imb;
  return { bars, row, x, s1, now };
}
function ctx15(now) {
  const cur5 = U.floorT(now, 5 * MIN), all = S.bars('5m').filter(b => b.t < cur5), seg = S.lastSeg(all, 5 * MIN);
  if (seg.length < 32) return { need: `Collecting 5-minute history (${seg.length}/32 bars)` };
  const bars = seg.slice(-300), row = fm15(bars, [bars.length - 1])[0]; if (!row) return { need: 'Preparing features…' };
  const s5 = row.s, s1 = s5 / sq(5), x = row.x.slice();
  const r1 = S.retOver(MIN), r3 = S.retOver(3 * MIN);
  x[15] = U.fin(r1) ? cl(r1 / s1, -4, 4) : 0; x[16] = U.fin(r3) ? cl(r3 / (s1 * sq(3)), -4, 4) : 0;
  const bh = M.bookHist.filter(b => b.t >= now - 5 * MIN); x[17] = bh.length ? Q.mean(bh.map(b => b.imbW)) : 0;
  const f15 = S.flow(15 * MIN); x[18] = f15.n > 20 ? f15.imb : 0;
  return { bars, row, x, s5, now };
}

/* ---------- fade agents (Engine Tournament, output/Engine Tournament 2026-12-05.md) ----------
   They bet against the recent move, and only when the signal is in its strongest half/fifth. Cut-offs were fixed on
   Jun–Aug 2026 data (tools/tournament.py) and never tuned on the live feed. A reading of 0 means "no call". */
const FADE = { fr5: { k: 'rsi', n: 70, th: 0.0493 }, fg5: { k: 'range', n: 240, th: 0.3827 }, fr15: { k: 'rsi', n: 70, th: 0.0492 }, fg15: { k: 'range', n: 60, th: 0.2629 } };
function fadeX(k, n, now, bars) {   // bars: contiguous 1-minute bars ending at the decision minute (live: the feed)
  const b = (bars || S.lastSeg(S.m1().filter(x => x.t < U.floorT(now, MIN)), MIN)).slice(-700);
  if (b.length < (k === 'rsi' ? 300 : n)) return { need: `Collecting 1-minute history (${b.length}/${k === 'rsi' ? 300 : n} bars)` };
  if (k === 'range') { const w = b.slice(-n), hi = Math.max(...w.map(x => x.h)), lo = Math.min(...w.map(x => x.l)), c = w[w.length - 1].c; return { x: (c - (hi + lo) / 2) / (hi - lo + 1e-9), hi, lo }; }
  const a = 2 / (n + 1); let gu = 0, gd = 0;
  for (let i = 1; i < b.length; i++) { const r = ln(b[i].c / b[i - 1].c); gu += a * (Math.max(r, 0) - gu); gd += a * (Math.max(-r, 0) - gd); }
  return { x: gu / (gu + gd + 1e-12) - 0.5 };
}
/* Re-check a fade agent on the app's own recorded 1-minute history: the same signal and cut-off, every window it can see. */
E.FADE = FADE;
E.fadeSet = id => { const f = FADE[id], A = BQ.Auto; return { n: Math.min(f.k === 'rsi' ? 300 : 700, A ? A.param(id, 'n', f.n) : f.n), th: A ? A.param(id, 'th', f.th) : f.th }; };   // tested defaults, or Autopilot's bounded change
E.fadeCheck = id => {
  const f = Object.assign({}, FADE[id], E.fadeSet(id)), hz = AG[id].env === '5m' ? 5 : 15, all = S.m1(), byT = new Map(all.map((b, i) => [b.t, i]));
  let n = 0, hit = 0, calls = 0, from = null, to = null;
  for (let i = 0; i < all.length; i++) {
    const t0 = all[i].t + MIN; if (t0 % (hz * MIN)) continue;              // decision at the window start, from bars up to i
    const j = byT.get(t0 + (hz - 1) * MIN); if (j === undefined || all[j].t - all[i].t !== hz * MIN) continue;
    let k = i; while (k > 0 && all[k].t - all[k - 1].t === MIN && i - k < 700) k--;
    const r = fadeX(f.k, f.n, t0, all.slice(k, i + 1)); if (r.need) continue; n++;
    if (ab(r.x) <= f.th) continue; const up = all[j].c > all[i].c, dn = all[j].c < all[i].c; if (!up && !dn) continue;
    calls++; if ((r.x < 0) === up) hit++; from = from || t0; to = t0;
  }
  return { id, windows: n, calls, hit, rate: calls ? hit / calls : NaN, from, to };
};
function fadeAgent(id, env, name, role) {
  const f = FADE[id];
  return agent(id, env, name, role, true, c => {
    const fx = E.fadeSet(id), r = fadeX(f.k, fx.n, c.now || U.now()); if (r.need) return { s: 0, c: 0, txt: r.need };
    const on = ab(r.x) > fx.th, s = on ? -Math.sign(r.x) * cl(0.5 + 0.5 * (ab(r.x) / fx.th - 1), 0.5, 1) : 0;
    const lvl = f.k === 'rsi' ? `RSI(${fx.n}m) ${(50 + 100 * r.x).toFixed(1)}` : `price at ${Math.round(50 + 50 * r.x * 2)}% of its ${fx.n}-minute range`;
    return { s, c: on ? 0.5 : 0, txt: on ? `${lvl} · stretched ${r.x > 0 ? 'up' : 'down'} → fades it (${s > 0 ? 'UP' : 'DOWN'})` : `${lvl} · not stretched enough to call`,
      m: [[f.k === 'rsi' ? 'Signal (RSI − 50%)' : 'Range position', r.x.toFixed(3)], ['Call threshold', '±' + (+fx.th.toFixed(4)) + (fx.th !== f.th || fx.n !== f.n ? ' (Autopilot)' : '')], ['Call', on ? (s > 0 ? 'UP' : 'DOWN') : 'none'], ['Tested', 'Engine Tournament, Jun–Dec 2026']] };
  });
}

/* ---------- 5-minute agents ---------- */
const A5 = [
  agent('v5', '5m', 'Volatility agent', 'Forecasts 5-minute volatility from tick, 1-minute, EWMA and GARCH estimates', false, c => {
    const r = Q.logRets(c.bars.map(b => b.c)), rv30 = Q.rms(r.slice(-30)), ew = c.s1;
    const g = cached('g1m', 60000, () => Q.garch(r.slice(-1500)));
    const gs = g ? sq(Q.garchHorizonVar(g, 5) / 5) : NaN, sub = S.subRets(15000, 10 * MIN), micro = sub.length >= 20 ? Q.rms(sub) * 2 : NaN;
    const parts = [[rv30, 0.3], [ew, 0.3], [gs, 0.25], [micro, 0.15]].filter(p => U.fin(p[0]) && p[0] > 0);
    let ws = 0, ls = 0; for (const [v, w] of parts) { ls += w * ln(v); ws += w; }
    const s1 = Math.exp(ls / ws), vr = cached('vr5', 30000, () => Q.vratio(r.slice(-300), 5));
    const vrAdj = U.fin(vr.vr) ? 1 + 0.5 * (cl(vr.vr, 0.6, 1.6) - 1) : 1, sig = s1 * sq(5 * vrAdj);
    const nu = Q.nuFromKurt(Q.exKurt(r.slice(-300)) / 2.5);
    const hist = cached('rvh1m', 60000, () => { const o = []; for (let i = 30; i <= r.length; i += 5) o.push(Q.rms(r.slice(i - 30, i))); return o; });
    const pct = Q.pctRank(hist, rv30), tr = rv30 > 0 ? Q.rms(r.slice(-5)) / rv30 : 1;
    const reg = pct > 0.9 ? 'Extreme' : pct > 0.7 ? 'High' : pct < 0.3 ? 'Low' : 'Normal';
    return { s: 0, c: cl(parts.length / 4 + 0.1, 0, 1), sig, s1, nu, reg, pct, trend: tr, g,
      txt: `σ(5m) ${U.pct(sig, 3)} ≈ ${U.usd(sig * M.price, 0)} · ${reg} volatility (${U.pct(pct, 0)} percentile) · ${tr > 1.25 ? 'expanding' : tr < 0.8 ? 'contracting' : 'stable'}`,
      m: [['σ next 5 min', U.pct(sig, 3)], ['1m RV (30 bars)', U.pct(rv30, 3)], ['EWMA 1m', U.pct(ew, 3)], ['GARCH 1m', U.pct(gs, 3)], ['Tick-based 1m', U.pct(micro, 3)], ['Variance ratio (5)', U.fin(vr.vr) ? vr.vr.toFixed(2) : '—'], ['Tail index ν', nu.toFixed(1)]] };
  }),
  agent('l5', '5m', 'Liquidity agent', 'Reads the live order book: spread, depth and depth-weighted bid/ask imbalance', true, c => {
    const bk = M.book; if (!bk) return { s: 0, c: 0, txt: 'Waiting for the order book…' };
    const bh = M.bookHist.slice(-240), rec = bh.filter(b => b.t >= c.now - 45000), imb = rec.length ? Q.mean(rec.map(b => b.imbW)) : bk.imbW;
    const d10 = Q.median(bh.map(b => b.d10)), sp = Q.median(bh.map(b => b.sbps)), dr = d10 > 0 ? (bk.d10b + bk.d10a) / d10 : 1;
    const same = rec.length ? rec.filter(b => Math.sign(b.imbW) === Math.sign(imb)).length / rec.length : 0.5;
    const state = dr < 0.6 ? 'Thin' : dr > 1.5 ? 'Deep' : 'Normal';
    return { s: Math.tanh(1.3 * imb) * 0.8, c: cl(0.2 + 0.5 * same + 0.3 * cl(dr, 0, 1), 0, 1) * (bk.sbps > 3 * sp ? 0.6 : 1), state, imb,
      txt: `${state} book · spread ${bk.sbps.toFixed(2)} bps · ${imb >= 0 ? 'bids' : 'asks'} heavier by ${ab(imb * 100).toFixed(0)}%`,
      m: [['Spread', bk.sbps.toFixed(2) + ' bps'], ['Depth ±10 bps', (bk.d10b + bk.d10a).toFixed(2) + ' BTC'], ['Bids ±25 bps', bk.d25b.toFixed(2) + ' BTC'], ['Asks ±25 bps', bk.d25a.toFixed(2) + ' BTC'], ['L1 imbalance', fmtS(bk.imb1)], ['Weighted imbalance (45s)', fmtS(imb)], ['Depth vs median', dr.toFixed(2) + '×']] };
  }),
  agent('u5', '5m', 'Microstructure agent', 'Trade-flow and order-flow imbalance, microprice, Hawkes excitation and VPIN toxicity', true, c => {
    const f60 = S.flow(60000), f180 = S.flow(180000); if (f180.n < 8) return { s: 0, c: 0.1, txt: 'Collecting trades…' };
    const hk = cached('hawkes', 30000, E.hawkesNow), vp = cached('vpin', 30000, E.vpinNow);
    const s = Math.tanh(0.8 * f60.imb + 0.6 * f180.imb + 0.35 * c.x[15] + 0.4 * c.x[16]) * 0.9;
    return { s, c: cl(0.2 + Math.min(1, f180.n / 150) * 0.6, 0, 1) * (vp > 0.6 ? 0.85 : 1), hk, vpin: vp,
      txt: `Net flow ${fmtS(f60.imb)} (1m), ${fmtS(f180.imb)} (3m) · ${hk ? 'Hawkes branching ' + hk.n.toFixed(2) + (hk.ratio > 1.5 ? ' — burst' : '') : 'Hawkes pending'}`,
      m: [['Trade imbalance 30s', fmtS(S.flow(30000).imb)], ['Trade imbalance 1m', fmtS(f60.imb)], ['Trade imbalance 3m', fmtS(f180.imb)], ['Order-flow imbalance', fmtS(c.x[15])], ['Microprice offset', fmtS(c.x[16])], ['Hawkes branching n', hk ? hk.n.toFixed(2) : '—'], ['Intensity vs base', hk ? hk.ratio.toFixed(2) + '×' : '—'], ['VPIN', U.fin(vp) ? vp.toFixed(2) : '—']] };
  }),
  agent('h5', '5m', 'Hurst agent', 'Persistence vs mean reversion at minute scale (DFA Hurst exponent, variance ratio)', true, c => {
    const r = Q.logRets(c.bars.map(b => b.c)); let H = NaN, src = '1m';
    if (r.length >= 100) H = cached('h5H', 20000, () => Q.dfa(r.slice(-180), Q.logScales(4, 45, 8)).H);
    if (!U.fin(H)) { const s5 = S.subRets(5000, 20 * MIN); if (s5.length >= 100) { H = Q.dfa(s5, Q.logScales(4, Math.floor(s5.length / 4), 7)).H; src = '5s'; } }
    if (!U.fin(H)) return { s: 0, c: 0, txt: `Needs ~100 returns (has ${r.length})` };
    const vr = Q.vratio(r.slice(-300), 5), per = cl((H - 0.5) * 4, -1, 1);
    const reg = H > 0.55 && vr.vr > 1 ? 'Persistent — moves tend to continue' : H < 0.45 && vr.vr < 1 ? 'Anti-persistent — moves tend to reverse' : 'Close to a random walk';
    return { s: per * Math.tanh(c.x[2]) * 0.9, c: cl(ab(vr.z) / 2.5, 0.1, 1) * (src === '5s' ? 0.6 : 1), H, vr, reg, src,
      txt: `H = ${H.toFixed(3)} (${src}) · ${reg}`,
      m: [['Hurst (DFA)', H.toFixed(3)], ['Scale', src + ' returns'], ['Variance ratio (5)', U.fin(vr.vr) ? vr.vr.toFixed(3) : '—'], ['VR z-stat (robust)', vr.z.toFixed(2)], ['Recent 5m move', fmtS(c.x[2]) + 'σ']] };
  }),
  agent('x5', '5m', 'Anomaly detection agent', 'Robust z-scores for jumps, volume, range, spread and trade-rate anomalies', true, c => {
    const b = c.bars.slice(-61); if (b.length < 30) return { s: 0, c: 0, txt: 'Collecting…', confMult: 1, volMult: 1 };
    const r = Q.logRets(b.map(x => x.c)), last = r[r.length - 1];
    const zr = Q.robustZ(r.slice(0, -1).map(ab), ab(last)), vols = b.filter(x => !x.bf).map(x => x.v), zv = vols.length > 20 ? Q.robustZ(vols.slice(0, -1), vols[vols.length - 1]) : 0; // backfilled bars have no volume
    const rg = b.map(x => (x.h - x.l) / x.c), zg = Q.robustZ(rg.slice(0, -1), rg[rg.length - 1]);
    const sp = M.bookHist.map(x => x.sbps), zs = sp.length > 20 ? Q.robustZ(sp.slice(0, -1), sp[sp.length - 1]) : 0, lm = Q.lmJump(r, 30);
    const level = cl(Math.max((zr - 3) / 4, (zv - 3) / 5, (zg - 3) / 4, (zs - 3) / 5, (ab(lm) - 4) / 4, 0), 0, 1);
    const flags = []; if (zr > 3) flags.push('return spike'); if (zv > 3) flags.push('volume spike'); if (zg > 3) flags.push('range expansion'); if (zs > 3) flags.push('spread blowout'); if (ab(lm) > 4) flags.push('jump ' + lm.toFixed(1) + 'σ');
    return { s: -0.4 * Math.sign(last) * cl((ab(lm) - 3) / 3, 0, 1), c: flags.length ? 0.45 : 0.15, level, flags, confMult: 1 - 0.4 * level, volMult: 1 + 0.6 * level,
      txt: flags.length ? 'Anomalies: ' + flags.join(', ') : 'Conditions statistically normal',
      m: [['|Return| z', zr.toFixed(1)], ['Volume z', zv.toFixed(1)], ['Range z', zg.toFixed(1)], ['Spread z', zs.toFixed(1)], ['Jump statistic', lm.toFixed(2)], ['Anomaly level', U.pct(level, 0)]] };
  }),
  agent('d5', '5m', 'Directional forecasting agent', 'Ridge model trained on this environment’s own 1-minute history and resolved forecasts', true, c => {
    const md = E.E5.model, raw = Q.dot(md.w, c.x), d = cl(md.kappa * raw, -0.6, 0.6);
    const contrib = md.w.map((w, i) => ({ k: F5[i], v: w * c.x[i] * md.kappa })).sort((a, b) => ab(b.v) - ab(a.v));
    return { s: Math.tanh(d * 6), c: md.nVal >= 60 ? cl(0.4 + 10 * md.bss, 0.05, 1) : 0.3, d, contrib, isModel: true,
      txt: `Expected drift ${fmtS(d)}σ · ${md.prior ? 'prior weights (little history yet)' : 'trained on ' + md.n + ' samples, validation skill ' + (md.bss * 100).toFixed(2) + '%'}`,
      m: [['Expected drift', fmtS(d) + 'σ'], ['Training samples', String(md.n)], ['Validation samples', String(md.nVal)], ['Validation Brier skill', U.fin(md.bss) ? (md.bss * 100).toFixed(2) + '%' : 'n/a'], ['Information coeff.', U.fin(md.ic) ? md.ic.toFixed(3) : 'n/a'], ['Strength multiplier', md.kappa.toFixed(2)]] };
  }),
  fadeAgent('fr5', '5m', 'Fade · RSI 70m', 'Bets against a stretched 70-minute RSI; calls only its strongest half. Engine Tournament winner'),
  fadeAgent('fg5', '5m', 'Fade · Range 240m', 'Bets against price stretched to the edge of its 4-hour range; strongest fifth only. Engine Tournament winner'),
];

/* ---------- 15-minute agents ---------- */
const A15 = [
  agent('vf15', '15m', 'Volatility Forecast Agent', 'GARCH(1,1) on 5-minute returns, realized vol and Bollinger squeeze → 15-minute range', false, c => {
    const r = Q.logRets(c.bars.map(b => b.c)), g = cached('g5m', 60000, () => Q.garch(r.slice(-1200)));
    const gv = g ? Q.garchHorizonVar(g, 3) : NaN, ew = c.s5 * c.s5 * 3, rv = (Q.rms(r.slice(-12)) ** 2) * 3;
    const parts = [[gv, 0.45], [ew, 0.35], [rv, 0.2]].filter(p => U.fin(p[0]) && p[0] > 0); let ws = 0, ls = 0; for (const [v, w] of parts) { ls += w * ln(v); ws += w; }
    const sig = sq(Math.exp(ls / ws)), nu = Q.nuFromKurt(Q.exKurt(r.slice(-300)) / 2), bb = Q.boll(c.bars.map(b => b.c), 20, 2);
    const bw = bb.bw.filter(U.fin), bwp = Q.pctRank(bw, bw[bw.length - 1]), squeeze = bwp < 0.2;
    return { s: 0, c: cl(parts.length / 3, 0, 1), sig, nu, g, squeeze, bwp,
      txt: `σ(15m) ${U.pct(sig, 3)} ≈ ${U.usd(sig * M.price, 0)}${g ? ' · GARCH persistence ' + g.persist.toFixed(3) : ''}${squeeze ? ' · Bollinger squeeze' : ''}`,
      m: [['σ next 15 min', U.pct(sig, 3)], ['68% range', U.usd(M.price * sig, 0)], ['GARCH α', g ? g.alpha.toFixed(3) : '—'], ['GARCH β', g ? g.beta.toFixed(3) : '—'], ['Half-life', g && isFinite(g.halfLife) ? (g.halfLife * 5).toFixed(0) + ' min' : '—'], ['BB width pct', U.pct(bwp, 0)], ['Tail index ν', nu.toFixed(1)]] };
  }),
  agent('mo15', '15m', 'Momentum Analysis Agent', 'Multi-horizon returns (5–60 min), RSI and MACD on 5-minute bars', true, c => {
    const x = c.x, z = [x[0], x[1], x[2], x[3], x[4]], sgns = z.map(Math.sign), agree = ab(Q.sum(sgns)) / 5;
    const s = Math.tanh(0.15 * x[0] + 0.25 * x[1] + 0.35 * x[2] + 0.2 * x[3] + 0.25 * x[8]) * 0.9;
    return { s, c: cl(0.25 + 0.6 * agree, 0, 1), txt: `15m move ${fmtS(x[2])}σ · RSI ${(50 + 50 * x[7]).toFixed(0)} · horizons ${agree >= 0.6 ? 'aligned' : 'mixed'}`,
      m: [['5m', fmtS(x[0]) + 'σ'], ['10m', fmtS(x[1]) + 'σ'], ['15m', fmtS(x[2]) + 'σ'], ['30m', fmtS(x[3]) + 'σ'], ['60m', fmtS(x[4]) + 'σ'], ['RSI(14) 5m', (50 + 50 * x[7]).toFixed(1)], ['MACD hist', fmtS(x[8])]] };
  }),
  agent('tp15', '15m', 'Trend Persistence Agent', 'DFA Hurst, variance ratio, efficiency ratio and EMA 9/21/50 alignment', true, c => {
    const cc = c.bars.map(b => b.c), r = Q.logRets(cc), H = c.row.H, vr = Q.vratio(r.slice(-250), 3), er = Q.effRatio(cc, 12);
    const e9 = Q.ema(cc, 9), e21 = Q.ema(cc, 21), e50 = Q.ema(cc, 50), L = cc.length - 1;
    const align = (Math.sign(e9[L] - e21[L]) + Math.sign(e21[L] - e50[L])) / 2, dir = align !== 0 ? Math.sign(align) : Math.sign(c.x[3]);
    const per = cl((U.fin(H) ? (H - 0.5) * 3 : 0) + (er - 0.3) * 1.5, -1, 1);
    return { s: cl(dir * per * (0.5 + 0.5 * ab(align)), -1, 1) * 0.85, c: cl(0.2 + ab(vr.z) / 4 + (U.fin(H) ? 0.2 : 0), 0, 1), H, er, vr,
      txt: `${per > 0.2 ? 'Trend persistence' : per < -0.2 ? 'Mean reversion' : 'Weak persistence'} · H ${U.fin(H) ? H.toFixed(2) : '—'} · efficiency ${er.toFixed(2)} · EMAs ${align > 0 ? 'bullish' : align < 0 ? 'bearish' : 'tangled'}`,
      m: [['Hurst (DFA, 5m)', U.fin(H) ? H.toFixed(3) : 'needs 100 bars'], ['Variance ratio (3)', U.fin(vr.vr) ? vr.vr.toFixed(3) : '—'], ['VR z', vr.z.toFixed(2)], ['Efficiency ratio', er.toFixed(2)], ['EMA 9/21/50', align > 0 ? 'stacked up' : align < 0 ? 'stacked down' : 'mixed']] };
  }),
  agent('vc15', '15m', 'Volume Confirmation Agent', 'Checks whether volume supports the move: relative volume, up/down volume, OBV', true, c => {
    const b = c.bars.slice(-48), last6 = b.slice(-6); if (b.length < 20) return { s: 0, c: 0, txt: 'Collecting…' };
    const hv = b.slice(0, -6).filter(x => x.v > 0).map(x => x.v), avg = hv.length >= 6 ? Q.mean(hv) : NaN, rel = avg > 0 ? Q.mean(last6.map(x => x.v)) / avg : 1; // skip volume-less backfilled bars
    let up = 0, dn = 0; for (const x of last6) { if (x.c >= x.o) up += x.v; else dn += x.v; }
    const udr = up + dn > 0 ? (up - dn) / (up + dn) : 0, move = Math.sign(c.x[3] || c.x[2]), confirm = Math.sign(udr) === move ? 1 : -1;
    const s = cl(move * (rel > 1.15 ? 1 : 0.5) * ab(udr) * confirm, -1, 1) * 0.8 + 0.2 * c.x[12];
    return { s, c: cl(0.2 + Math.min(rel, 2) / 3, 0, 1), rel, udr,
      txt: `Relative volume ${rel.toFixed(2)}× · up/down volume ${fmtS(udr)} · ${confirm > 0 ? 'volume confirms the move' : 'volume diverges from price'}`,
      m: [['Relative volume (30m)', rel.toFixed(2) + '×'], ['Up/down volume', fmtS(udr)], ['OBV slope', fmtS(c.x[12])], ['Price move (30m)', fmtS(c.x[3]) + 'σ']] };
  }),
  agent('la15', '15m', 'Liquidity Analysis Agent', 'Broader order flow over 5–15 minutes, book imbalance trend and VWAP position', true, c => {
    const f5 = S.flow(5 * MIN), f15 = S.flow(15 * MIN), x = c.x;
    const s = Math.tanh(1.1 * (f15.n > 20 ? f15.imb : x[13]) + 0.6 * (f5.n > 10 ? f5.imb : 0) + 0.5 * x[17]) * 0.8 - 0.1 * cl(x[10], -2, 2);
    return { s, c: cl(0.15 + Math.min(1, f15.n / 400) * 0.6, 0, 1), txt: `15m flow ${fmtS(f15.imb)} · 5m flow ${fmtS(f5.imb)} · book ${fmtS(x[17])} · VWAP dev ${fmtS(x[10])}σ`,
      m: [['Flow imbalance 15m', fmtS(f15.imb)], ['Flow imbalance 5m', fmtS(f5.imb)], ['Book imbalance 5m', fmtS(x[17])], ['VWAP deviation', fmtS(x[10]) + 'σ'], ['Trades counted (15m)', String(f15.n)]] };
  }),
  agent('sr15', '15m', 'Statistical Regime Agent', '2-state Hidden Markov Model on 5-minute returns plus Wasserstein regime drift', true, c => {
    const r = Q.logRets(c.bars.map(b => b.c)).slice(-400), sd = Q.std(r);
    const hm = cached('hmm15', 60000, () => (r.length >= 60 ? Q.hmm(r.map(v => v / sd)) : null));
    if (!hm) return { s: 0, c: 0, txt: 'Needs 60+ five-minute returns' };
    const pv = hm.now[1], mu = hm.mu[0] * hm.now[0] + hm.mu[1] * hm.now[1], dur = 1 / Math.max(1e-3, 1 - hm.A[1][1]);
    const w2 = r.length >= 60 ? Q.w2(r.slice(-24).map(v => v / sd), r.slice(0, -24).map(v => v / sd)) : NaN;
    const reg = pv > 0.6 ? 'Volatile state' : pv < 0.4 ? 'Calm state' : 'Transition';
    return { s: cl(mu * 2, -1, 1) * 0.5, c: cl(0.2 + ab(pv - 0.5), 0, 1), hm, w2, reg, pv,
      txt: `${reg} (P(volatile) ${U.pct(pv, 0)}) · state σ ratio ${(hm.sg[1] / hm.sg[0]).toFixed(1)}× · W₂ drift ${U.fin(w2) ? w2.toFixed(2) + 'σ' : '—'}`,
      m: [['P(calm)', U.pct(hm.now[0], 0)], ['P(volatile)', U.pct(pv, 0)], ['Calm σ / volatile σ', (hm.sg[0] * sd * 1e4).toFixed(1) + ' / ' + (hm.sg[1] * sd * 1e4).toFixed(1) + ' bps'], ['Volatile-state duration', (dur * 5).toFixed(0) + ' min'], ['Wasserstein drift (2h)', U.fin(w2) ? w2.toFixed(2) + 'σ' : '—']] };
  }),
  agent('pd15', '15m', 'Price Distribution Agent', 'Nearest-neighbour analogs: how did similar past setups resolve over 15 minutes?', true, c => {
    const res = cached('analog15', 30000, () => analog15(c)); if (!res) return { s: 0, c: 0.05, txt: 'Needs 120+ historical 5-minute bars' };
    return { s: cl((res.p[0] - res.p[2]) * 2, -1, 1), c: cl(res.k / 40, 0, 0.8) * (res.n > 300 ? 1 : 0.6), p: res.p,
      txt: `${res.k} closest analogs: UP ${U.pct(res.p[0], 0)} · NEUTRAL ${U.pct(res.p[1], 0)} · DOWN ${U.pct(res.p[2], 0)} (pool ${res.n})`,
      m: [['Analog pool', String(res.n)], ['Neighbours', String(res.k)], ['Analog UP', U.pct(res.p[0], 1)], ['Analog NEUTRAL', U.pct(res.p[1], 1)], ['Analog DOWN', U.pct(res.p[2], 1)], ['Mean outcome', fmtS(res.mean) + 'σ']] };
  }),
  agent('fv15', '15m', 'Forecast Validation Agent', 'Audits this environment’s own recent calibration and shrinks it when it has not earned trust', false, () => {
    const d = Ledger.done('15m').filter(f => !f.late).slice(-60), md = E.E15.model;
    let k = 1, txt;
    if (d.length >= 20) {
      const bs = Q.mean(d.map(f => f.br)), b0 = Q.mean(d.map(f => f.br0)), sk = 1 - bs / b0;
      k = cl(1 + 8 * sk, 0.4, 1.15); txt = `Last ${d.length} forecasts: skill vs no-edge baseline ${(sk * 100).toFixed(1)}% → strength ×${k.toFixed(2)}`;
      return { s: 0, c: cl(d.length / 60, 0, 1), shrink: k, txt, m: [['Recent forecasts', String(d.length)], ['Mean Brier', bs.toFixed(4)], ['Baseline Brier', b0.toFixed(4)], ['Live skill', (sk * 100).toFixed(2) + '%'], ['Model validation skill', U.fin(md.bss) ? (md.bss * 100).toFixed(2) + '%' : 'n/a'], ['Applied strength', '×' + k.toFixed(2)]] };
    }
    return { s: 0, c: 0.1, shrink: 1, txt: `Only ${d.length} resolved 15-minute forecasts — needs 20 before it adjusts trust`, m: [['Resolved forecasts', String(d.length)], ['Model validation skill', U.fin(md.bss) ? (md.bss * 100).toFixed(2) + '%' : 'n/a']] };
  }),
];
A15.push(agent('dm15', '15m', '15-minute forecast model', 'Ridge model on 5-minute bars; the environment’s own brain', true, c => {
  const md = E.E15.model, sh = AG.fv15.out.shrink || 1, raw = Q.dot(md.w, c.x), d = cl(md.kappa * sh * raw, -0.6, 0.6);
  const contrib = md.w.map((w, i) => ({ k: F15[i], v: w * c.x[i] * md.kappa * sh })).sort((a, b) => ab(b.v) - ab(a.v));
  return { s: Math.tanh(d * 6), c: md.nVal >= 60 ? cl(0.4 + 10 * md.bss, 0.05, 1) : 0.3, d, contrib, isModel: true,
    txt: `Expected drift ${fmtS(d)}σ · ${md.prior ? 'prior weights' : md.n + ' training samples, validation skill ' + (md.bss * 100).toFixed(2) + '%'}`,
    m: [['Expected drift', fmtS(d) + 'σ'], ['Training samples', String(md.n)], ['Validation skill', U.fin(md.bss) ? (md.bss * 100).toFixed(2) + '%' : 'n/a'], ['Information coeff.', U.fin(md.ic) ? md.ic.toFixed(3) : 'n/a']] };
}));
A15.push(fadeAgent('fr15', '15m', 'Fade · RSI 70m (15m)', 'Bets against a stretched 70-minute RSI; calls only its strongest half. Engine Tournament winner'),
  fadeAgent('fg15', '15m', 'Fade · Range 60m (15m)', 'Bets against price stretched to the edge of its 60-minute range; strongest half only. Engine Tournament winner'));
function analog15(c) {
  const bars = S.bars('5m').filter(b => b.t < U.floorT(U.now(), 5 * MIN)); if (bars.length < 120) return null;
  const segs = S.segments(bars, 5 * MIN).filter(s => s.length >= 60); let pool = [];
  for (const sg of segs) pool = pool.concat(fm15(sg).filter(r => r.y !== null));
  if (pool.length < 40) return null;
  const f = x => [x[2], x[4], x[7] * 2, x[9] * 2, x[10]], q = f(c.x), b = U.band(15);
  const d = pool.map(r => ({ r, d: Q.sum(f(r.x).map((v, i) => (v - q[i]) ** 2)) })).sort((a, b2) => a.d - b2.d);
  const k = Math.min(40, Math.max(10, Math.floor(pool.length / 8))), nb = d.slice(0, k), cnt = [1, 1, 1];
  for (const { r } of nb) cnt[cls3(r.R, b)]++;
  return { p: cnt.map(x => x / (k + 3)), k, n: pool.length, mean: Q.mean(nb.map(o => o.r.y)) };
}

/* ---------- fixed-window environment factory (5m, 15m) ---------- */
function windowEngine(o) {
  const en = { id: o.id, name: o.name, H: o.H, hMin: o.H / MIN, agents: o.agents, F: o.F, model: fitModel([], [], o.w0, o.lam), win: null, cur: null, trainAt: 0 };
  en.train = () => {
    const rows = o.rows(), b = U.band(en.hMin), sc = sq(en.hMin / o.barMin);
    const data = rows.map(r => ({ x: r.x, y: r.y, bz: b / (r.s * sc) }));
    const led = Ledger.done(en.id).filter(f => Array.isArray(f.x) && f.x.length === o.w0.length && U.fin(f.ysd)).slice(-1500).map(f => ({ x: f.x, y: f.ysd, bz: f.b / f.sg }));
    en.model = fitModel(data.slice(-5000), led, o.w0, o.lam); en.model.nHist = data.length; en.model.nLed = led.length;
    BQ.Bus.emit('train', { env: en.id, model: (en.agents.find(a => a.id === 'd5' || a.id === 'dm15') || {}).id, nHist: data.length, nLed: led.length, bss: en.model.bss, nVal: en.model.nVal });
  };
  en.update = now => {
    const H = en.H, t0 = U.floorT(now, H), t1 = t0 + H;
    if (!en.win || en.win.t0 !== t0) en.win = { t0, t1, start: NaN, sConf: false, issued: null, cps: {}, revs: 0, lastRevT: 0, lastP: null };
    const w = en.win;
    if (!w.sConf) { const sp = startPrice(t0); if (U.fin(sp)) { w.start = sp; w.sConf = true; } else if (!U.fin(w.start)) { const j = M.px.findIndex(p => p.t >= t0); if (j >= 0 && M.px[j].t < t0 + 30000) w.start = M.px[j].p; } }
    if (now - en.trainAt > o.retrain && M.ready) { en.trainAt = now; try { en.train(); } catch (e) { console.warn('[BQ train]', en.id, e); } }
    resolve(en.id, now);
    const c = o.ctx(now);
    if (!c || c.need) { const need = (c && c.need) || 'Collecting data…'; if (!en.cur || en.cur.waiting !== need) BQ.Bus.emit('waiting', { env: en.id, need }); en.cur = { t0, t1, start: w.start, waiting: need }; return; }
    for (const a of en.agents) runA(a, c);
    const va = en.agents[0].out, ano = o.anomaly ? AG[o.anomaly].out : null, ma = en.agents.find(a => a.out.isModel), mdl = ma ? ma.out : { d: 0, contrib: [] };
    const sig = (va.sig || 0.002) * (ano && ano.volMult ? ano.volMult : 1), nu = cl(va.nu || en.model.nu || 5, 3.2, 30), d = mdl.d || 0;
    const b = U.band(en.hMin), frac = cl((t1 - now) / H, 0, 1), rel = U.fin(w.start) && U.fin(M.price) ? ln(M.price / w.start) : 0;
    const mu = d * sig * frac, sr = sig * sq(Math.max(frac, 1e-4));
    const P = E.probs(rel, mu, sr, nu, b), pBin = E.pBin(rel, mu, sr, nu), P0 = E.probs(0, 0, sig, nu, b);
    const dirs = en.agents.filter(a => a.dir && a.out.c > 0.05 && !(BQ.Auto && BQ.Auto.benched(a.id))), regime = o.regime(c);   // benched agents still run and are scored (f.a), they just don't count
    let sw = 0, sa = 0, sw0 = 0, sa0 = 0, swE = 0, saE = 0; for (const a of dirs) { const tw = trust(en.id, a.id, regime.code, now), te = trustE(en.id, a.id, regime.code, now); sw += tw * a.out.c * ab(a.out.s); sa += tw * a.out.c * a.out.s; sw0 += a.out.c * ab(a.out.s); sa0 += a.out.c * a.out.s; swE += te * a.out.c * ab(a.out.s); saE += te * a.out.c * a.out.s; }
    const agreeFE = swE > 0 ? ab(saE) / swE : 0, agreeF = sw > 0 ? ab(sa) / sw : 0, agreeF0 = sw0 > 0 ? ab(sa0) / sw0 : 0, sgn = Math.sign(d || sa);
    const agree = dirs.filter(a => ab(a.out.s) >= 0.1 && Math.sign(a.out.s) === sgn).length, disagree = dirs.filter(a => ab(a.out.s) >= 0.1 && Math.sign(a.out.s) === -sgn).length;
    const md = en.model, age = BQ.Feed.age();
    const dq = (age < 6000 ? 1 : age < 20000 ? 0.7 : 0.3) * cl(0.4 + c.bars.length / 200, 0, 1);
    const skill = md.nVal >= 60 ? cl(0.5 + 10 * md.bss, 0, 1) : 0.4;
    const nwc = BQ.News ? BQ.News.confMult() : 1; // breaking headlines: trim confidence (the headline feed lags price, so it never sets direction here)
    const confOf = ag => Math.round(100 * dq * nwc * (ano && ano.confMult ? ano.confMult : 1) * (0.25 + 0.75 * (0.4 * skill + 0.35 * ag + 0.25 * cl(ab(d) / 0.3, 0, 1))));
    const conf = confOf(agreeF), conf0 = confOf(agreeF0), confE = confOf(agreeFE);
    const spk = !!(BQ.OF && BQ.OF.blocked(en.id, t0));   // Spike Guard (orderflow.js): stay out during a spike and the window after
    const edge = P[0] - P[2], call = spk ? 'STAY OUT' : P[1] > Math.max(P[0], P[2]) ? 'NEUTRAL' : conf >= 35 && ab(edge) >= 0.04 ? (edge > 0 ? 'UP' : 'DOWN') : 'NO EDGE';
    if (w.lastP && Math.max(...P.map((p, i) => ab(p - w.lastP[i]))) >= 0.01) { w.revs++; w.lastRevT = now; w.lastP = P.slice(); } else if (!w.lastP) { w.lastP = P.slice(); w.lastRevT = now; }
    en.cur = { t0, t1, start: w.start, sConf: w.sConf, rel, frac, P, pBin, P0, mu, sig, sr, nu, d, b, conf, call, edge, agree, disagree, neutral: dirs.length - agree - disagree, agreeF, top: mdl.contrib.slice(0, 5), regime, conf0, confE, spk, revs: w.revs, lastRevT: w.lastRevT,
      range: [0.05, 0.25, 0.5, 0.75, 0.95].map(q => E.qPrice(w.start || M.price, rel, mu, sr, nu, q)), vol: va, x: c.x, dq };
    if (!w.issued && U.fin(w.start) && now >= t0 + 2500 && age < 15000) {
      const P1 = E.probs(0, d * sig, sig, nu, b), r4 = v => Math.round(v * 1e4) / 1e4, late = now - t0 > 0.1 * H;
      const f = { id: en.id + '-' + t0, env: en.id, t0, t1, iss: now, late, s: w.start, b, p: (late ? P : P1).map(r4), p0: P0.map(r4), pb: r4(late ? pBin : E.pBin(0, d * sig, sig, nu)), mu: d * sig, sg: sig, nu: r4(nu), d: r4(d), cf: conf, cf0: conf0, cfE: confE, spk: spk ? 1 : 0, rg: regime.code, ...(BQ.Auto && BQ.Auto.snNow() ? { sn: BQ.Auto.snNow() } : {}),
        ag: agree, dg: disagree, a: Object.fromEntries(en.agents.map(a => [a.id, Math.round(a.out.s * 100)])), x: c.x.map(v => Math.round(v * 1000) / 1000), rv: [], st: 'open' };
      const nzv = BQ.News ? BQ.News.metrics() : null; if (nzv && nzv.live && U.fin(nzv.pr)) f.nz = Math.round(nzv.pr * 100) / 100;
      f.pt = Paper.auto(en.id, f); w.issued = f; Ledger.put(f);
      BQ.Bus.emit('forecast', { env: en.id, id: f.id, model: ma ? ma.id : null, call, conf, p: f.p, late, t0, t1, contrib: dirs.filter(a => a !== ma && ab(a.out.s) >= 0.1).map(a => ({ id: a.id, s: a.out.s, c: a.out.c })) });
    }
    if (w.issued && !w.issued.late) for (const k of [25, 50, 75]) if (!w.cps[k] && (1 - frac) * 100 >= k) { w.cps[k] = 1; w.issued.rv.push([k, ...P.map(v => Math.round(v * 1e4) / 1e4)]); Ledger.put(w.issued); BQ.Bus.emit('revise', { env: en.id, id: w.issued.id, k, p: P.slice(), model: ma ? ma.id : null }); }
  };
  return en;
}
function regimeFrom(h, v) { const hH = h && U.fin(h.H) ? h.H : 0.5, vp = v && U.fin(v.pct) ? v.pct : 0.5; const tr = hH > 0.55 ? 'T' : hH < 0.45 ? 'R' : 'N', vo = vp > 0.7 ? 'H' : vp < 0.3 ? 'L' : 'M'; return { code: tr + vo, trend: { T: 'Trending', R: 'Mean-reverting', N: 'Random-walk' }[tr], vol: { H: 'High vol', L: 'Low vol', M: 'Normal vol' }[vo] }; }
E.E5 = windowEngine({ id: '5m', name: '5-Minute Market', H: 5 * MIN, barMin: 1, agents: A5, F: F5, w0: W0_5, lam: 300, retrain: 5 * MIN, anomaly: 'x5', ctx: ctx5,
  rows: () => { const done = S.m1().filter(b => b.t < U.floorT(U.now(), MIN)); let rows = []; for (const sg of S.segments(done, MIN)) if (sg.length >= 45) rows = rows.concat(fm5(sg).filter(r => r.y !== null)); return rows; },
  regime: () => regimeFrom(AG.h5.out, AG.v5.out) });
E.E15 = windowEngine({ id: '15m', name: '15-Minute Market', H: 15 * MIN, barMin: 5, agents: A15, F: F15, w0: W0_15, lam: 200, retrain: 10 * MIN, ctx: ctx15,
  rows: () => { const done = S.bars('5m').filter(b => b.t < U.floorT(U.now(), 5 * MIN)); let rows = []; for (const sg of S.segments(done, 5 * MIN)) if (sg.length >= 40) rows = rows.concat(fm15(sg).filter(r => r.y !== null)); return rows; },
  regime: c => { const r = regimeFrom({ H: c.row.H }, { pct: AG.sr15.out.pv }); return r; } });

/* ---------- live microstructure helpers ---------- */
E.hawkesNow = () => {
  const t1 = U.now(), first = M.trades.length ? M.trades[0].t : t1, t0 = Math.max(t1 - 10 * MIN, first), tr = M.trades.filter(t => t.t >= t0);
  if (tr.length < 40 || t1 - t0 < 90000) return null;
  const times = []; let i = 0;
  while (i < tr.length) { let j = i; while (j < tr.length && tr[j].t === tr[i].t) j++; const k = j - i; for (let q = 0; q < k; q++) times.push((tr[i].t - t0) / 1000 + (q + 0.5) / k); i = j; }
  const T = (t1 - t0) / 1000 + 1, fit = Q.hawkesFit(times, T); if (!fit) return null;
  const grid = []; for (let g = 0; g <= T; g += 5) grid.push(g); const lam = Q.hawkesIntensity(times, fit, grid);
  return Object.assign(fit, { grid: grid.map(g => t0 + g * 1000), lam, ratio: lam[lam.length - 1] / fit.mu, t0, nEv: times.length });
};
E.vpinNow = () => { const m1 = S.m1().slice(-60), vol = Q.sum(m1.map(b => b.v)); if (vol <= 0 || M.trades.length < 100) return NaN; return Q.vpin(M.trades, vol / 50, 30); };
E.kyleSeries = () => { // 10-second buckets of signed $ volume vs price change, rolling OLS over 3 minutes
  const now = U.now(), t0 = now - 30 * MIN, B = 10000, buckets = [];
  for (let t = Math.max(t0, M.trades.length ? U.floorT(M.trades[0].t, B) : now); t < now; t += B) buckets.push({ t, q: 0, p0: NaN, p1: NaN, n: 0 });
  if (buckets.length < 30) return null; const base = buckets[0].t;
  for (const tr of M.trades) { const k = Math.floor((tr.t - base) / B); if (k < 0 || k >= buckets.length) continue; const b = buckets[k]; b.q += tr.s * tr.q * tr.p / 1e6; if (!U.fin(b.p0)) b.p0 = tr.p; b.p1 = tr.p; b.n++; }
  let last = NaN; for (const b of buckets) { if (!U.fin(b.p0)) { b.p0 = b.p1 = last; } b.dp = U.fin(b.p1) && U.fin(last) ? (b.p1 - last) / last * 1e4 : NaN; if (U.fin(b.p1)) last = b.p1; }
  const out = [];
  for (let i = 18; i < buckets.length; i++) { const w = buckets.slice(i - 18, i + 1).filter(b => U.fin(b.dp)); const lam = w.length >= 10 ? Q.kyle(w.map(b => b.dp), w.map(b => b.q)) : NaN; out.push({ t: buckets[i].t, lam, n: buckets[i].n }); }
  return out;
};

/* ---------- day-trading environment ---------- */
const HZ = [{ k: '30m', min: 30, lbl: '30 min', every: 30 }, { k: '1h', min: 60, lbl: '1 hour', every: 60 }, { k: '2h', min: 120, lbl: '2 hours', every: 60 }, { k: '4h', min: 240, lbl: '4 hours', every: 60 }, { k: '8h', min: 480, lbl: '8 hours', every: 120 }, { k: 'rod', min: 0, lbl: 'Rest of day', every: 60 }, { k: '24h', min: 1440, lbl: '24 hours', every: 120 }];
E.HZ = HZ;
const DAG = ['dA', 'dB', 'dC', 'dD', 'dE', 'dG', 'dH', 'dI'];
const W0D = { '30m': [0.02, 0.05, 0.03, 0.03, 0.03, 0.01, 0.01, 0.02], '1h': [0.03, 0.05, 0.03, 0.03, 0.03, 0.01, 0.01, 0.03], '2h': [0.04, 0.04, 0.03, 0.02, 0.03, 0.01, 0.02, 0.04], '4h': [0.05, 0.03, 0.02, 0.02, 0.02, 0.01, 0.02, 0.04], '8h': [0.06, 0.03, 0.02, 0.01, 0.02, 0.01, 0.03, 0.05], rod: [0.05, 0.03, 0.02, 0.02, 0.02, 0.01, 0.02, 0.05], '24h': [0.07, 0.02, 0.01, 0.01, 0.01, 0, 0.03, 0.05] };
const EVENTS = [ // US macro calendar (Eastern Time), verified against federalreserve.gov and bls.gov
  ['2026-12-04 08:30', 'Jobs report (Nov)', 1.6], ['2026-12-09 14:00', 'FOMC decision', 2.0], ['2026-12-10 08:30', 'CPI (Nov)', 1.6], ['2026-12-15 08:30', 'PPI (Nov)', 1.25],
  ['2027-01-08 08:30', 'Jobs report (Dec)', 1.6], ['2027-01-13 08:30', 'CPI (Dec)', 1.6], ['2027-01-14 08:30', 'PPI (Dec)', 1.25], ['2027-01-27 14:00', 'FOMC decision', 2.0],
  ['2027-02-05 08:30', 'Jobs report (Jan)', 1.6], ['2027-02-11 08:30', 'CPI (Jan)', 1.6], ['2027-02-12 08:30', 'PPI (Jan)', 1.25], ['2027-03-05 08:30', 'Jobs report (Feb)', 1.6],
  ['2027-03-10 08:30', 'CPI (Feb)', 1.6], ['2027-03-17 14:00', 'FOMC decision', 2.0], ['2027-04-13 08:30', 'CPI (Mar)', 1.6], ['2027-04-28 14:00', 'FOMC decision', 2.0],
  ['2027-05-12 08:30', 'CPI (Apr)', 1.6], ['2027-06-09 14:00', 'FOMC decision', 2.0], ['2027-06-10 08:30', 'CPI (May)', 1.6], ['2027-07-14 08:30', 'CPI (Jun)', 1.6],
  ['2027-07-28 14:00', 'FOMC decision', 2.0], ['2027-08-11 08:30', 'CPI (Jul)', 1.6], ['2027-09-14 08:30', 'CPI (Aug)', 1.6], ['2027-09-15 14:00', 'FOMC decision', 2.0],
  ['2027-10-14 08:30', 'CPI (Sep)', 1.6], ['2027-11-05 08:30', 'Jobs report (Oct)', 1.6], ['2027-11-10 08:30', 'CPI (Oct)', 1.6], ['2027-11-17 14:00', 'FOMC decision', 2.0],
  ['2027-12-03 08:30', 'Jobs report (Nov)', 1.6], ['2027-12-10 08:30', 'CPI (Nov)', 1.6],
].map(([s, name, mult]) => { const [d, hm] = s.split(' '), [y, mo, dd] = d.split('-').map(Number), [h, mi] = hm.split(':').map(Number); const guess = Date.UTC(y, mo - 1, dd, h + 5, mi); const t = Date.UTC(y, mo - 1, dd, h, mi) - U.tzOff('America/New_York', guess); return { t, name, mult }; });
E.EVENTS = EVENTS;
E.eventMult = (t0, t1) => { let m = 1; for (const ev of EVENTS) if (ev.t >= t0 - 10 * MIN && ev.t < t1) m = Math.max(m, ev.mult); return m; };

const tfDir = bars => { if (bars.length < 25) return 0; const c = bars.map(b => b.c), e9 = Q.ema(c, 9), e21 = Q.ema(c, 21), L = c.length - 1; const a = Math.sign(e9[L] - e21[L]), b = Math.sign(c[L] - e21[L]); return a === b ? a : a * 0.5; };
function dayCtx(now) {
  const b5 = S.bars('5m'), b15 = S.bars('15m'), b30 = S.bars('30m'), b1h = S.bars('1h'), b4h = S.bars('4h'), b1d = S.bars('1D');
  if (b1h.length < 30 || b30.length < 30) return { need: 'Loading hourly and 30-minute history…' };
  const d0 = U.floorT(now, DAY), m1 = S.m1(), price = M.price;
  const pick = () => { for (const [bars, ms] of [[m1, MIN], [b5, 5 * MIN], [b15, 15 * MIN], [b30, 30 * MIN]]) { const i = bars.findIndex(b => b.t >= d0); if (i >= 0 && bars[i].t === d0 && S.lastSeg(bars.slice(i), ms).length === bars.length - i) return { bars: bars.slice(i), ms }; } return { bars: b30.filter(b => b.t >= d0), ms: 30 * MIN }; };
  const today = pick();
  const st = S.stitch('1h', '4h'), atr1h = Q.atr(b1h, 14), atr = atr1h[atr1h.length - 1];
  return { now, d0, b5, b15, b30, b1h, b4h, b1d, m1, today, st, atr, price };
}
const DA = [
  agent('dA', 'day', 'Agent A · Intraday Trend', 'EMA 9/21/50/100/200 and SMA 50/200 on stitched hourly data, MACD, ADX and swing structure', true, c => {
    const st = c.st, ts = st.map(b => b.t + b.dur), cc = st.map(b => b.c), ema = n => { const e = Q.emaTime(ts, cc, Q.tauForEma(n, HOUR)); return e[e.length - 1]; };
    const E9 = ema(9), E21 = ema(21), E50 = ema(50), E100 = ema(100), E200 = ema(200), P = c.price;
    const wavg = hrs => { const t0 = ts[ts.length - 1] - hrs * HOUR; let s = 0, w = 0; for (const b of st) { const e = b.t + b.dur; if (e <= t0) continue; const dw = Math.min(b.dur, e - t0); s += b.c * dw; w += dw; } return w ? s / w : NaN; };
    const S50 = wavg(50), S200 = wavg(200), stack = (Math.sign(E9 - E21) + Math.sign(E21 - E50) + Math.sign(E50 - E100) + Math.sign(E100 - E200)) / 4;
    const ad = Q.adx(c.b1h, 14), L = c.b1h.length - 1, adx = ad.adx[L], pdi = ad.pdi[L], mdi = ad.mdi[L], mh = Q.macd(c.b1h.map(b => b.c)).hist;
    const struct = Q.structure(c.b1h, Q.pivots(c.b1h, 2, 2)), adxF = U.fin(adx) ? cl((adx - 15) / 25, 0, 1) : 0.3;
    const s = (0.45 * stack + 0.25 * Math.sign(P - E50) + 0.15 * Math.sign(mh[L]) + 0.15 * struct.trend) * (0.4 + 0.6 * adxF);
    const lbl = s > 0.25 ? 'Bullish' : s < -0.25 ? 'Bearish' : 'Sideways';
    return { s, c: cl(0.3 + 0.5 * adxF, 0, 1), lbl, adx, ema: { E9, E21, E50, E100, E200, S50, S200 }, struct,
      txt: `${lbl} structure · ADX ${U.fin(adx) ? adx.toFixed(0) : '—'} (${adx > 25 ? 'trending' : 'weak trend'}) · EMAs ${stack > 0.4 ? 'stacked bullish' : stack < -0.4 ? 'stacked bearish' : 'mixed'} · ${struct.shape}`,
      m: [['EMA 9 / 21 (1h)', U.usd(E9, 0) + ' / ' + U.usd(E21, 0)], ['EMA 50 / 100', U.usd(E50, 0) + ' / ' + U.usd(E100, 0)], ['EMA 200', U.usd(E200, 0)], ['SMA 50 / 200', U.usd(S50, 0) + ' / ' + U.usd(S200, 0)], ['ADX / +DI / −DI', [adx, pdi, mdi].map(v => (U.fin(v) ? v.toFixed(0) : '—')).join(' / ')], ['MACD hist (1h)', U.num(mh[L], 1)], ['Last structure break', struct.events.length ? struct.events[struct.events.length - 1].type + (struct.events[struct.events.length - 1].dir > 0 ? ' up' : ' down') : '—']] };
  }),
  agent('dB', 'day', 'Agent B · Momentum', 'RSI on 15m/1h/4h, Stochastic RSI, Rate of Change and momentum oscillator', true, c => {
    const R = b => { const r = Q.rsi(b.map(x => x.c), 14); return r[r.length - 1]; }, r15 = R(c.b15), r1 = R(c.b1h), r4 = R(c.b4h);
    const c1 = c.b1h.map(b => b.c), sr = Q.stochRsi(c1), L = c1.length - 1, roc = Q.roc(c1, 12)[L], mom = Q.mom(c1, 10)[L];
    const sigH = Q.std(Q.logRets(c1).slice(-48)) * sq(12) * 100;
    const rs = [r15, r1, r4].filter(U.fin).map(v => cl((v - 50) / 20, -1, 1)), cross = U.fin(sr.k[L]) && U.fin(sr.d[L]) ? Math.sign(sr.k[L] - sr.d[L]) : 0;
    const s = 0.55 * Q.mean(rs) + 0.15 * cross + 0.3 * (sigH > 0 && U.fin(roc) ? cl(roc / sigH, -1, 1) : 0);
    return { s, c: cl(0.3 + 0.4 * (rs.filter(v => Math.sign(v) === Math.sign(s)).length / Math.max(1, rs.length)), 0, 1),
      txt: `RSI 15m ${U.num(r15, 0)} · 1h ${U.num(r1, 0)} · 4h ${U.num(r4, 0)} · Stoch RSI ${U.num(sr.k[L], 0)}/${U.num(sr.d[L], 0)} · ROC(12h) ${U.num(roc, 2)}%`,
      m: [['RSI 15m / 1h / 4h', [r15, r1, r4].map(v => U.num(v, 1)).join(' / ')], ['Stoch RSI K / D (1h)', U.num(sr.k[L], 1) + ' / ' + U.num(sr.d[L], 1)], ['Rate of change 12h', U.num(roc, 2) + '%'], ['Momentum 10h', U.usd(mom, 0)], ['ROC vs typical', U.fin(roc) && sigH > 0 ? fmtS(roc / sigH) + 'σ' : '—']] };
  }),
  agent('dC', 'day', 'Agent C · Volume Profile', 'POC, value area and high/low-volume nodes over 24 hours and today', true, c => {
    const vp24 = Q.volumeProfile(c.b30.slice(-48), 60), vpD = Q.volumeProfile(c.today.bars, 50); if (!vp24) return { s: 0, c: 0, txt: 'Needs volume history' };
    const P = c.price, w = vp24.vah - vp24.val, pos = w > 0 ? (P - vp24.poc) / w : 0, above = P > vp24.vah, below = P < vp24.val;
    const acc = c.b30.slice(-2).every(b => (above ? b.c > vp24.vah : below ? b.c < vp24.val : false));
    const s = above ? (acc ? 0.5 : -0.2) : below ? (acc ? -0.5 : 0.2) : cl(-0.6 * pos, -0.4, 0.4);
    const lvnNear = vp24.lvn.some(x => ab(x - P) < c.atr * 0.5);
    return { s, c: 0.45, vp24, vpD, txt: `${above ? 'Above value' + (acc ? ' with acceptance' : ' (unaccepted)') : below ? 'Below value' + (acc ? ' with acceptance' : ' (unaccepted)') : 'Inside value area'} · POC ${U.usd(vp24.poc, 0)}${lvnNear ? ' · low-volume node nearby (fast-move risk)' : ''}`,
      m: [['24h POC', U.usd(vp24.poc, 0)], ['Value area high', U.usd(vp24.vah, 0)], ['Value area low', U.usd(vp24.val, 0)], ['Today POC', vpD ? U.usd(vpD.poc, 0) : '—'], ['High-volume nodes', vp24.hvn.slice(0, 3).map(x => U.usd(x, 0)).join(', ') || '—'], ['Low-volume nodes', vp24.lvn.slice(0, 3).map(x => U.usd(x, 0)).join(', ') || '—']] };
  }),
  agent('dD', 'day', 'Agent D · VWAP', 'Daily VWAP with deviation bands, weekly anchored VWAP and session-low anchored VWAP', true, c => {
    const tb = c.today.bars; if (tb.length < 2) return { s: 0, c: 0, txt: 'Day just opened' };
    const vw = Q.vwap(tb), L = tb.length - 1, V = vw.vwap[L], sd = vw.sd[L], P = c.price, z = sd > 0 ? (P - V) / sd : 0;
    const slope = L >= 4 ? (vw.vwap[L] - vw.vwap[L - 4]) / V : 0;
    const wk0 = U.floorT(c.now - ((new Date(c.now).getUTCDay() + 6) % 7) * DAY, DAY), wkB = c.st.filter(b => b.t >= wk0), awk = wkB.length > 1 ? Q.vwap(wkB).vwap.slice(-1)[0] : NaN;
    let li = 0; for (let i = 0; i < tb.length; i++) if (tb[i].l < tb[li].l) li = i; const alo = Q.vwap(tb, li).vwap[L];
    const s = 0.5 * Math.tanh(z * 0.8) * (Math.sign(slope) === Math.sign(z) ? 1 : 0.5) - 0.35 * (ab(z) > 2 ? Math.sign(z) : 0);
    return { s, c: 0.45, vwap: V, sd, z, awk, alo, txt: `${P > V ? 'Above' : 'Below'} daily VWAP ${U.usd(V, 0)} by ${ab(z).toFixed(2)}σ${ab(z) > 2 ? ' — stretched' : ''} · weekly AVWAP ${U.usd(awk, 0)}`,
      m: [['Daily VWAP', U.usd(V, 0)], ['±1σ band', U.usd(V - sd, 0) + ' – ' + U.usd(V + sd, 0)], ['±2σ band', U.usd(V - 2 * sd, 0) + ' – ' + U.usd(V + 2 * sd, 0)], ['Deviation', fmtS(z) + 'σ'], ['Weekly anchored VWAP', U.usd(awk, 0)], ['AVWAP from day low', U.usd(alo, 0)], ['VWAP slope (last 4 bars)', U.spct(slope, 3)]] };
  }),
  agent('dE', 'day', 'Agent E · Support & Resistance', 'Swing pivots on 15m/1h/4h, volume nodes and round numbers clustered into zones', true, c => {
    const z = cached('sr', 30000, () => E.srZones(c)); if (!z || !z.length) return { s: 0, c: 0, txt: 'Not enough swings yet' };
    const P = c.price, R = z.filter(x => x.kind === 'R').sort((a, b) => a.lo - b.lo)[0], Sx = z.filter(x => x.kind === 'S').sort((a, b) => b.hi - a.hi)[0], inside = z.find(x => x.kind === 'X');
    const dR = R ? (R.lo - P) / c.atr : 6, dS = Sx ? (P - Sx.hi) / c.atr : 6, s = Math.tanh((dR - dS) / (dR + dS) * 1.5) * 0.6 * (inside ? 0.5 : 1);
    return { s, c: 0.4, zones: z, R, S: Sx, inside, txt: `Resistance ${R ? U.usd(R.lo, 0) + '–' + U.usd(R.hi, 0) : 'none near'} (${dR.toFixed(1)} ATR) · Support ${Sx ? U.usd(Sx.lo, 0) + '–' + U.usd(Sx.hi, 0) : 'none near'} (${dS.toFixed(1)} ATR)${inside ? ' · price inside a zone' : ''}`,
      m: z.slice(0, 6).map(x => [(x.kind === 'R' ? 'Resistance' : x.kind === 'S' ? 'Support' : 'At price') + ' · ' + x.touches + ' touches', U.usd(x.lo, 0) + ' – ' + U.usd(x.hi, 0)]) };
  }),
  agent('dF', 'day', 'Agent F · Volatility Regime', 'GARCH(1,1) on 30-minute returns, ATR percentile, Bollinger-inside-Keltner squeeze', false, c => {
    const seg = S.lastSeg(c.b30, 30 * MIN), r = Q.logRets(seg.map(b => b.c)), g = cached('g30', 120000, () => Q.garch(r));
    const atr = Q.atr(c.b1h, 14).filter(U.fin), ap = Q.pctRank(atr, atr[atr.length - 1]), cc = c.b1h.map(b => b.c), bb = Q.boll(cc, 20, 2), kc = Q.keltner(c.b1h, 20, 10, 1.5), L = cc.length - 1;
    const squeeze = bb.up[L] < kc.up[L] && bb.lo[L] > kc.lo[L], ann = g ? sq(g.next * 48 * 365) : NaN, lr = g ? sq(g.lr * 48 * 365) : NaN;
    const reg = squeeze ? 'Compression' : ap > 0.85 ? 'Extreme expansion' : ap > 0.6 ? 'Expansion' : ap < 0.25 ? 'Quiet' : 'Normal';
    return { s: 0, c: g ? 0.6 : 0.2, g, reg, ann, lr, squeeze, ap, txt: `${reg} · GARCH annualized ${U.pct(ann, 0)} vs long-run ${U.pct(lr, 0)} · ATR(1h) ${U.usd(c.atr, 0)} (${U.pct(ap, 0)} pct)`,
      m: [['GARCH vol (annualized)', U.pct(ann, 1)], ['Long-run vol', U.pct(lr, 1)], ['α / β', g ? g.alpha.toFixed(3) + ' / ' + g.beta.toFixed(3) : '—'], ['Half-life', g && isFinite(g.halfLife) ? (g.halfLife * 0.5).toFixed(1) + ' h' : '—'], ['ATR(14) 1h', U.usd(c.atr, 0)], ['ATR percentile', U.pct(ap, 0)], ['BB inside Keltner', squeeze ? 'Yes — squeeze' : 'No']] };
  }),
  agent('dG', 'day', 'Agent G · Session Analysis', 'Asia, Europe and US session behaviour, time-of-day volatility and liquidity', true, c => {
    const ss = U.sessions(c.now), cur = U.sessionAt(c.now), st = E.sessionStats(c), info = st.by[cur.id] || {};
    const today = ss.map(s => { const bars = c.today.bars.filter(b => b.t >= s.t0 && b.t < s.t1); return { s, n: bars.length, ret: bars.length ? ln(bars[bars.length - 1].c / bars[0].o) : NaN, rng: bars.length ? (Math.max(...bars.map(b => b.h)) - Math.min(...bars.map(b => b.l))) : NaN, hi: bars.length ? Math.max(...bars.map(b => b.h)) : NaN, lo: bars.length ? Math.min(...bars.map(b => b.l)) : NaN }; });
    const s = U.fin(info.meanZ) ? cl(info.meanZ * 0.3, -0.3, 0.3) : 0;
    return { s, c: cl(st.days / 20, 0.05, 0.4), cur, today, st,
      txt: `${cur.name} session (${U.hm(cur.t0)}–${U.hm(cur.t1)} local) · ${U.dur(cur.t1 - c.now)} left · typical share of daily range ${U.fin(info.share) ? U.pct(info.share, 0) : '—'} (${st.days} days of data)`,
      m: today.map(t => [t.s.name + (t.s.id === cur.id ? ' (now)' : ''), t.n ? U.spct(t.ret, 2) + ' · range ' + U.usd(t.rng, 0) : 'not started']) };
  }),
  agent('dH', 'day', 'Agent H · Macro Intelligence', 'Live Bitcoin headlines (CoinGecko), scheduled US releases (FOMC, CPI, jobs, PPI) and crypto derivatives positioning (perp basis, open interest)', true, c => {
    const now = c.now, nxt = EVENTS.filter(e => e.t > now - 2 * HOUR).slice(0, 4), soon = nxt.find(e => e.t > now - 30 * MIN && e.t < now + 2 * HOUR);
    const pp = M.perp, basis = pp && U.fin(M.price) ? (pp.last - M.price) / M.price : NaN, oh = M.oiHist;
    const ago = ms => { const i = U.lastBefore(oh, now - ms); return i >= 0 ? oh[i] : null; }, o1 = ago(HOUR), oNow = oh[oh.length - 1];
    let pos = 0, posTxt = 'Open-interest trend needs ~1 hour of data';
    if (o1 && oNow) { const dOi = (oNow.oi - o1.oi) / o1.oi, dP = (oNow.p - o1.p) / o1.p; pos = dP > 0 ? (dOi > 0 ? 0.5 : -0.2) : (dOi > 0 ? -0.5 : 0.2); posTxt = `${dP > 0 ? 'Price up' : 'Price down'}, OI ${dOi > 0 ? 'up' : 'down'} ${U.spct(dOi, 2)} → ${dP > 0 ? (dOi > 0 ? 'new longs' : 'short covering') : (dOi > 0 ? 'new shorts' : 'long liquidation')}`; }
    const NW = BQ.News, nm = NW ? NW.metrics() : null, sig = NW ? NW.signal() : null, top = nm && nm.top;
    let newsTxt = 'Headlines: off', newsRows = [['Headlines', NW && !NW.on() ? 'turned off in Settings' : NW ? NW.note || NW.state : '—']];
    if (nm && nm.has) {
      const re = top && top.re, fl = re && re.fl;
      newsTxt = `Headlines ${nm.level === '—' ? 'loading' : nm.level.toLowerCase()} (${nm.n60} in the last hour${U.fin(nm.pr) ? ', ' + nm.pr.toFixed(1) + '× normal' : ''})${top ? ` · top story “${top.name}”${re ? ', BTC ' + U.spct(re.r, 2) + ' since it began' : ''}` : ''}${nm.live ? '' : ' · feed not live'}`;
      newsRows = [['Headline flow (1h)', `${nm.n60} · ${U.fin(nm.pr) ? nm.pr.toFixed(1) + '× normal' : 'rate pending'} · ${nm.level}`],
        ['Top story', top ? `${top.name} (${top.n} headlines, ${top.srcs} outlets)` : 'none'],
        ['BTC since it began', re ? `${U.spct(re.r, 2)}${U.fin(re.z) ? ' · ' + U.sgn(re.z, 1) + 'σ' : ''}${fl ? ' · buyers ' + U.pct(fl.buy, 0) : ''}` : '—'],
        ['News reaction input', sig ? fmtS(sig.s) : 'none'],
        ['Event-risk volatility', nm.m0 > 1.001 ? `×${(1 + (nm.m0 - 1) * nm.lam).toFixed(2)} variance, fading` : 'no premium']];
    }
    const s = (U.fin(basis) ? cl(basis * 1e4 / 10, -1, 1) * 0.2 : 0) + pos * 0.3 + (sig ? sig.s : 0);
    return { s, c: 0.3 + (sig ? 0.1 * sig.strength : 0), events: nxt, soon, basis, posTxt, news: nm, newsSig: sig, txt: `${newsTxt} · ${soon ? 'Event window: ' + soon.name + ' at ' + U.hm(soon.t) + ' — volatility scaled up' : nxt[0] ? 'Next release: ' + nxt[0].name + ' ' + U.date(nxt[0].t) + ' ' + U.hm(nxt[0].t) : 'No scheduled releases loaded'} · perp basis ${U.sbps(basis, 1)} · ${posTxt}`,
      m: newsRows.concat([['Perp basis (BTCUSD-PERP)', U.sbps(basis, 1)], ['Open interest', pp ? U.num(pp.oi, 0) + ' BTC' : '—'], ['Positioning', posTxt]]).concat(nxt.map(e => [e.name, U.date(e.t) + ' ' + U.hm(e.t) + ' · vol ×' + e.mult]))
    };
  }),
  agent('dI', 'day', 'Agent I · Multi-Timeframe Confirmation', 'EMA direction on 5m, 15m, 1h, 4h and daily bars', true, c => {
    const tfs = [['5m', c.b5, 0.1], ['15m', c.b15, 0.15], ['1h', c.b1h, 0.25], ['4h', c.b4h, 0.25], ['1D', c.b1d, 0.25]].map(([k, b, w]) => ({ k, w, d: tfDir(b) }));
    const s = Q.sum(tfs.map(t => t.w * t.d)), al = tfs.filter(t => Math.sign(t.d) === Math.sign(s) && t.d !== 0).length;
    return { s, c: cl(0.2 + al / 6, 0, 1), tfs, txt: `${al}/5 timeframes agree · ` + tfs.map(t => t.k + (t.d > 0 ? ' ▲' : t.d < 0 ? ' ▼' : ' ·')).join('  '), m: tfs.map(t => [t.k, t.d > 0.6 ? 'Up' : t.d > 0 ? 'Up (weak)' : t.d < -0.6 ? 'Down' : t.d < 0 ? 'Down (weak)' : 'Flat']) };
  }),
];
DA.push(agent('dJ', 'day', 'Agent J · Day-Trading Forecast', 'Combines validated agent outputs into horizon-specific probabilities (weights learned per horizon from its own ledger)', true, () => {
  const h = E.ED.hz && E.ED.hz.find(z => z.k === '1h'); if (!h) return { s: 0, c: 0, txt: 'Waiting…' };
  return { s: Math.tanh(h.d * 6), c: h.conf / 100, txt: `1h: UP ${U.pct(h.P[0], 1)} · NEUTRAL ${U.pct(h.P[1], 1)} · DOWN ${U.pct(h.P[2], 1)} · weights: ${E.ED.models['1h'].prior ? 'prior' : 'learned from ' + E.ED.models['1h'].n + ' forecasts'}`,
    m: E.ED.hz.map(z => [z.lbl, `▲${U.pct(z.P[0], 0)} ·${U.pct(z.P[1], 0)} ▼${U.pct(z.P[2], 0)}`]) };
}));
E.srZones = c => {
  const lv = [];
  for (const [b, w, L] of [[c.b15, 0.8, 3], [c.b1h, 1.2, 2], [c.b4h, 1.5, 2]]) { const p = Q.pivots(b, L, L); for (const h of p.highs) lv.push({ p: h.p, t: h.t, w, src: 'swing' }); for (const l of p.lows) lv.push({ p: l.p, t: l.t, w, src: 'swing' }); }
  const vp = Q.volumeProfile(c.b30.slice(-48), 60); if (vp) { lv.push({ p: vp.poc, t: c.now, w: 1.5, src: 'POC' }); for (const h of vp.hvn) lv.push({ p: h, t: c.now, w: 0.8, src: 'HVN' }); }
  const P = c.price, step = 1000; for (let k = Math.floor(P * 0.95 / step) * step; k <= P * 1.05; k += step) lv.push({ p: k, t: c.now - DAY, w: 0.4, src: 'round' });
  return Q.srZones(lv.filter(l => ab(l.p - P) / P < 0.08), c.atr, P);
};
E.sessionStats = c => cached('sess', 120000, () => {
  const bars = c.b30.concat(c.b1h.filter(b => !c.b30.length || b.t < c.b30[0].t)).sort((a, b) => a.t - b.t), byDay = new Map();
  for (const b of bars) { const d = U.floorT(b.t, DAY); if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(b); }
  const acc = {}, buckets = new Array(48).fill(0).map(() => ({ s: 0, n: 0, v: 0, vn: 0 })), hod = [], lod = []; let days = 0;
  for (const [d, bs] of byDay) {
    const cover = bs.reduce((s, b) => s + (b.t >= d ? (c.b30.includes(b) ? 30 : 60) : 0), 0); if (cover < 18 * 60) continue; days++;
    const hi = Math.max(...bs.map(b => b.h)), lo = Math.min(...bs.map(b => b.l)), rng = hi - lo, meanV = Q.mean(bs.map(b => b.v / (c.b30.includes(b) ? 1 : 2)));
    hod.push((bs.find(b => b.h === hi).t - d) / MIN); lod.push((bs.find(b => b.l === lo).t - d) / MIN);
    for (const s of U.sessions(d)) { const sb = bs.filter(b => b.t >= s.t0 && b.t < s.t1); if (sb.length < 2) continue; const a = acc[s.id] || (acc[s.id] = { z: [], sh: [], ar: [] }); const r = ln(sb[sb.length - 1].c / sb[0].o), sd = Q.std(Q.logRets(bs.map(b => b.c))) * sq(sb.length) || 1e-3; a.z.push(r / sd); a.sh.push((Math.max(...sb.map(b => b.h)) - Math.min(...sb.map(b => b.l))) / (rng || 1)); a.ar.push(ab(r)); }
    for (const b of bs) { const half = c.b30.includes(b); const k0 = Math.floor((b.t - d) / (30 * MIN)); const ks = half ? [k0] : [k0, k0 + 1]; for (const k of ks) if (k >= 0 && k < 48) { const v = b.v / ks.length; buckets[k].v += meanV > 0 ? v / meanV : 0; buckets[k].vn++; const r = ab(ln(b.c / b.o)); buckets[k].s += r / ks.length; buckets[k].n++; } }
  }
  const by = {}; for (const k in acc) { const a = acc[k]; by[k] = { meanZ: a.z.length >= 3 ? Q.mean(a.z) * a.z.length / (a.z.length + 5) : NaN, share: Q.mean(a.sh), absRet: Q.mean(a.ar), n: a.z.length }; }
  const rv = buckets.map(b => (b.vn ? b.v / b.vn : NaN)), ar = buckets.map(b => (b.n ? b.s / b.n : NaN)), mAr = Q.mean(ar.filter(U.fin));
  return { by, days, relVol: rv, season: ar.map(v => (U.fin(v) && mAr > 0 ? 1 + 0.5 * (v / mAr - 1) : 1)), hod: hod.length ? Q.mean(hod) : NaN, lod: lod.length ? Q.mean(lod) : NaN, nHL: hod.length };
});

E.ED = (() => {
  const en = { id: 'day', name: 'Day-Trading Terminal', agents: DA, hz: [], models: {}, cur: null, issued: {}, trainAt: 0, mc: null, fp: null };
  for (const h of HZ) en.models[h.k] = { w: W0D[h.k].slice(), prior: true, n: 0, kappa: 0.6, bss: NaN };
  en.train = () => {
    for (const h of HZ) {
      const rows = Ledger.done('day').filter(f => f.h === h.k && Array.isArray(f.x) && U.fin(f.ysd));
      if (rows.length < 40) { en.models[h.k] = { w: W0D[h.k].slice(), prior: true, n: rows.length, kappa: 0.6, bss: NaN }; continue; }
      const cut = Math.floor(rows.length * 0.7), tr = rows.slice(0, cut), va = rows.slice(cut), wTr = Q.ridge(tr.map(f => f.x), tr.map(f => f.ysd), 60, W0D[h.k]);
      let bm = 0, b0 = 0; for (const f of va) { const d = cl(Q.dot(wTr, f.x), -0.6, 0.6), k = f.o; bm += Q.brier3(E.probsZ(d, f.b / f.sg, f.nu), k); b0 += Q.brier3(E.probsZ(0, f.b / f.sg, f.nu), k); }
      const bss = 1 - bm / b0; en.models[h.k] = { w: Q.ridge(rows.map(f => f.x), rows.map(f => f.ysd), 60, W0D[h.k]), prior: false, n: rows.length, kappa: cl(0.35 + 25 * bss, 0.15, 1.2), bss };
    }
    BQ.Bus.emit('train', { env: 'day', model: 'dJ', trained: HZ.filter(h => !en.models[h.k].prior).length, nLed: Ledger.done('day').length });
  };
  en.sigPath = (c, minutes, noNews) => { // variance per 30-minute step with seasonality, scheduled-event risk and headline (unscheduled) event risk
    const g = AG.dF.out.g, st = E.sessionStats(c), steps = Math.max(1, Math.ceil(minutes / 30)), out = [], nwm = !noNews && BQ.News ? BQ.News.varMultFn() : null;
    const path = g ? Q.garchPath(g, steps) : new Array(steps).fill((Q.std(Q.logRets(c.b30.map(b => b.c))) || 0.004) ** 2);
    for (let i = 0; i < steps; i++) { const t = c.now + i * 30 * MIN, k = Math.floor((t - U.floorT(t, DAY)) / (30 * MIN)), frac = i === steps - 1 ? (minutes - 30 * (steps - 1)) / 30 : 1; out.push(path[i] * (st.season[k] || 1) * E.eventMult(t, t + 30 * MIN) * (nwm ? nwm(i * 30 * MIN + 15 * MIN) : 1) * frac); }
    return out;
  };
  en.newsCal = { n: 0, lam: 1 };
  en.trainNews = () => { // does headline event risk need more or less of a volatility premium? Measured on resolved forecasts.
    const rows = Ledger.done('day').filter(f => U.fin(f.ysd) && U.fin(f.nm)), hi = rows.filter(f => f.nm > 1.03), lo = rows.filter(f => f.nm <= 1.03);
    if (hi.length < 10 || lo.length < 20) { en.newsCal = { n: hi.length, lam: 1 }; if (BQ.News) BQ.News.lam = 1; return; }
    const vHi = Q.mean(hi.map(f => f.ysd * f.ysd * f.nm)), vLo = Q.mean(lo.map(f => f.ysd * f.ysd)), mEmp = vHi / Math.max(1e-6, vLo), mUsed = Q.mean(hi.map(f => f.nm));
    const raw = (mEmp - 1) / Math.max(0.02, mUsed - 1), wgt = hi.length / (hi.length + 30), lam = cl(1 + wgt * (raw - 1), 0, 2.5);
    en.newsCal = { n: hi.length, mEmp, mUsed, lam }; if (BQ.News) BQ.News.lam = lam;
  };
  en.update = now => {
    if (now - en.trainAt > 15 * MIN) { en.trainAt = now; try { en.train(); } catch (e) { console.warn('[BQ day train]', e); } try { en.trainNews(); } catch (e) { console.warn('[BQ news cal]', e); } }
    resolveDay(now);
    const c = dayCtx(now); if (c.need) { if (!en.cur || en.cur.waiting !== c.need) BQ.Bus.emit('waiting', { env: 'day', need: c.need }); en.cur = { waiting: c.need }; return; }
    for (const a of DA.slice(0, -1)) { const k = a.id; if (k === 'dE' || k === 'dC' || k === 'dG' || k === 'dF' || k === 'dA') { const last = a.out.at || 0; if (now - last < 15000 && !a.out.err && a.out.txt !== 'Waiting for data…') continue; } runA(a, c); }
    const x = DAG.map(id => AG[id].out.s), k30 = Q.exKurt(Q.logRets(c.b30.map(b => b.c)));
    const dayEnd = U.floorT(now, DAY) + DAY, age = BQ.Feed.age(), dq = age < 6000 ? 1 : age < 20000 ? 0.7 : 0.3, rgD = regimeDay(), tw = Object.fromEntries(DAG.map(id => [id, trust('day', id, rgD, now)])), twE = Object.fromEntries(DAG.map(id => [id, trustE('day', id, rgD, now)]));
    en.hz = HZ.map(h => {
      const mins = h.k === 'rod' ? Math.max(5, (dayEnd - now) / MIN) : h.min, md = en.models[h.k], sp = en.sigPath(c, mins), sig = sq(Q.sum(sp));
      const nm = BQ.News && BQ.News.metrics().m0 > 1.001 ? Q.sum(sp) / Math.max(1e-12, Q.sum(en.sigPath(c, mins, true))) : 1;
      const d = cl(md.kappa * Q.dot(md.w, x), -0.6, 0.6), nu = cl(Q.nuFromKurt(k30 * 30 / Math.max(30, mins)), 3.5, 30), b = U.band(mins);
      const P = E.probs(0, d * sig, sig, nu, b), pBin = E.pBin(0, d * sig, sig, nu), P0 = E.probs(0, 0, sig, nu, b);
      let sw = 0, sa = 0, sw0 = 0, sa0 = 0, swE = 0, saE = 0; for (const id of DAG) { const o = AG[id].out; sw += tw[id] * o.c * ab(o.s); sa += tw[id] * o.c * o.s; sw0 += o.c * ab(o.s); sa0 += o.c * o.s; swE += twE[id] * o.c * ab(o.s); saE += twE[id] * o.c * o.s; }
      const agreeFE = swE ? ab(saE) / swE : 0, agreeF = sw ? ab(sa) / sw : 0, agreeF0 = sw0 ? ab(sa0) / sw0 : 0, skill = md.prior ? 0.4 : cl(0.5 + 10 * md.bss, 0, 1);
      const confOf = ag => Math.round(100 * dq * (0.25 + 0.75 * (0.4 * skill + 0.35 * ag + 0.25 * cl(ab(d) / 0.3, 0, 1))));
      const conf = confOf(agreeF), conf0 = confOf(agreeF0), confE = confOf(agreeFE);
      return { k: h.k, lbl: h.lbl, mins, t1: now + mins * MIN, P, pBin, P0, d, sig, nu, b, conf, conf0, confE, nm, mu: d * sig, expRet: d * sig, range: [0.05, 0.5, 0.95].map(q => E.qPrice(c.price, 0, d * sig, sig, nu, q)), ci: [0.16, 0.84].map(q => E.qPrice(c.price, 0, d * sig, sig, nu, q)), persist: AG.dA.out.adx };
    });
    runA(AG.dJ, c);
    if (!en.mc || now - en.mc.at > 20000) en.mc = cached('daymc', 15000, () => dayMC(c, now));
    if (!en.fp || now - en.fp.at > 30000) en.fp = cached('dayfp', 25000, () => E.fokkerPlanck(c, now));
    const h1 = en.hz[1], h4 = en.hz[3], rod = en.hz[5], tilt = (h1.d + h4.d + rod.d) / 3;
    const dirs = DAG.map(id => AG[id]), sup = dirs.filter(a => ab(a.out.s) >= 0.1 && Math.sign(a.out.s) === Math.sign(tilt)), con = dirs.filter(a => ab(a.out.s) >= 0.1 && Math.sign(a.out.s) === -Math.sign(tilt));
    const conf = Math.round(Q.mean(en.hz.map(z => z.conf)));
    en.cur = { c, tilt, conf, assess: conf >= 35 && ab(tilt) > 0.05 ? (tilt > 0 ? 'Bullish lean' : 'Bearish lean') : 'No directional edge', sup, con, x };
    for (const h of en.hz) issueDay(h, now, c, x);
  };
  return en;
})();
function issueDay(h, now, c, x) {
  const cad = HZ.find(z => z.k === h.k).every * MIN, slot = U.floorT(now, cad), key = h.k + '-' + slot, en = E.ED;
  if (en.issued[key] || now - slot > Math.min(cad * 0.25, 10 * MIN) || BQ.Feed.age() > 15000) return; en.issued[key] = 1;
  if (h.k === 'rod' && h.mins < 30) return;
  const r4 = v => Math.round(v * 1e4) / 1e4, f = { id: 'day-' + key, env: 'day', h: h.k, t0: now, t1: now + h.mins * MIN, iss: now, late: false, s: c.price, b: h.b, p: h.P.map(r4), p0: h.P0.map(r4), pb: r4(h.pBin), mu: h.mu, sg: h.sig, nu: r4(h.nu), d: r4(h.d), cf: h.conf, cf0: h.conf0, cfE: h.confE, rg: regimeDay(), ...(BQ.Auto && BQ.Auto.snNow() ? { sn: BQ.Auto.snNow() } : {}), a: Object.fromEntries(DAG.map(id => [id, Math.round(AG[id].out.s * 100)])), x: x.map(v => Math.round(v * 1000) / 1000), st: 'open', rv: [] };
  const nzv = BQ.News ? BQ.News.metrics() : null; if (nzv && nzv.live && U.fin(nzv.pr)) { f.nz = Math.round(nzv.pr * 100) / 100; f.nm = Math.round((h.nm || 1) * 1000) / 1000; }
  if (h.k === '1h') f.pt = Paper.auto('day', f);
  Ledger.put(f);
  BQ.Bus.emit('forecast', { env: 'day', h: h.k, lbl: h.lbl, id: f.id, model: 'dJ', p: f.p, conf: h.conf, t0: f.t0, t1: f.t1, contrib: DAG.map(id => AG[id]).filter(a => ab(a.out.s) >= 0.1 && a.out.c > 0.05).map(a => ({ id: a.id, s: a.out.s, c: a.out.c })) });
}
function resolveDay(now) {
  for (const f of Ledger.rows.day.values()) {
    if (f.st !== 'open' || now < f.t1 + 5000) continue;
    let p = NaN, src = '';
    const tb = U.floorT(f.t1, MIN) - MIN, i = U.bsearch(M.m1, tb); if (i >= 0 && (M.m1[i].fin || now > tb + 3 * MIN) && U.fin(M.m1[i].c)) { p = M.m1[i].c; src = 'candle'; }
    if (!U.fin(p)) { const b = S.bars('5m'), j = U.lastBefore(b, f.t1 - 5 * MIN); if (j >= 0 && b[j].t + 5 * MIN >= f.t1 - 5 * MIN) { p = b[j].c; src = '5m candle'; } }
    if (!U.fin(p)) { if (now > f.t1 + 6 * HOUR) { f.st = 'void'; f.why = 'no price near expiry'; Ledger.put(f); } continue; }
    const R = ln(p / f.s), k = cls3(R, f.b);
    Object.assign(f, { e: p, es: src, o: k, R, ysd: cl(R / (f.sg || 1e-9), -4, 4), br: Q.brier3(f.p, k), ll: Q.ll3(f.p, k), br0: Q.brier3(f.p0, k), ll0: Q.ll3(f.p0, k), st: 'done', rt: now });
    f.win = f.br < f.br0; f.dirHit = k === 1 ? null : (f.p[0] > f.p[2]) === (k === 0); Paper.settle(f.pt, f.s, f.e); Ledger.put(f); BQ.Bus.emit('resolved', { env: 'day', h: f.h, id: f.id, o: k, win: f.win, br: f.br, br0: f.br0 });
  }
}
E.regimeDay = () => regimeDay();
function regimeDay() { const a = AG.dA.out, f = AG.dF.out; const tr = a.adx > 25 ? 'T' : a.adx < 18 ? 'R' : 'N', vo = f.ap > 0.7 ? 'H' : f.ap < 0.3 ? 'L' : 'M'; return tr + vo; }
function dayMC(c, now) {
  const dayEnd = U.floorT(now, DAY) + DAY, mins = Math.max(5, (dayEnd - now) / MIN), sp = E.ED.sigPath(c, mins), steps = [];
  for (const v of sp) for (let k = 0; k < 3; k++) steps.push(v / 3);
  const rod = E.ED.hz[5], sim = Q.simPaths({ sig2: steps, mu: rod ? rod.mu / steps.length : 0, nu: rod ? rod.nu : 5, n: 700, seed: Math.floor(now / 60000) });
  const P = c.price, d1 = c.b1d[c.b1d.length - 1], tb = c.today.bars;
  const hod = Math.max(d1 && d1.t === U.floorT(now, DAY) ? d1.h : -Infinity, ...tb.map(b => b.h), P), lod = Math.min(d1 && d1.t === U.floorT(now, DAY) ? d1.l : Infinity, ...tb.map(b => b.l), P);
  let nh = 0, nl = 0, rng = 0; const closes = [];
  for (let i = 0; i < sim.fin.length; i++) { const hi = P * Math.exp(sim.hi[i]), lo = P * Math.exp(sim.lo[i]); if (hi > hod) nh++; if (lo < lod) nl++; rng += Math.max(hod, hi) - Math.min(lod, lo); closes.push(P * Math.exp(sim.fin[i])); }
  const sc = Q.sorted(closes), n = sim.fin.length;
  return { at: Date.now(), hod, lod, pNewHigh: nh / n, pNewLow: nl / n, expRange: rng / n, realized: hod - lod, close: [0.05, 0.25, 0.5, 0.75, 0.95].map(q => Q.quantile(sc, q)), mins, open: d1 && d1.t === U.floorT(now, DAY) ? d1.o : tb.length ? tb[0].o : NaN };
}
E.fokkerPlanck = (c, now) => {
  const atr = c.atr || c.price * 0.005, rod = E.ED.hz[5]; if (!rod) return null;
  const mins = Math.min(8 * 60, Math.max(60, rod.mins)), sp = E.ED.sigPath(c, mins), H = AG.dA.out.adx || 20;
  const tb = c.today.bars, vw = tb.length > 1 ? Q.vwap(tb).vwap.slice(-1)[0] : c.price, xv = ln(vw / c.price) * c.price / atr;
  const ou = H < 18, cc = c.b30.slice(-60).map(b => b.c), em = Q.ema(cc, 20), devs = cc.map((v, i) => v - em[i]).slice(20), phi = devs.length > 10 ? Q.corr(devs.slice(1), devs.slice(0, -1)) : 0.9, kappa = ou ? Math.max(0.02, -ln(cl(phi, 0.5, 0.995))) : 0;
  const xs = [], ts = [], z = []; for (let i = 0; i <= 40; i++) xs.push(-4 + i * 0.2);
  let cum = 0; const steps = sp.length;
  for (let s = 0; s <= steps; s++) {
    if (s > 0) cum += sp[s - 1]; const tau = s; ts.push(s * 30);
    const varX = Math.max(1e-6, cum) * (c.price / atr) ** 2 * (ou && tau > 0 ? (1 - Math.exp(-2 * kappa * tau)) / (2 * kappa * tau) : 1);
    const m = ou ? xv * (1 - Math.exp(-kappa * tau)) : rod.mu * (s / Math.max(1, steps)) * c.price / atr, sd = Math.max(sq(varX), 0.25);
    z.push(xs.map(x => Q.npdf((x - m) / sd) / sd));
  }
  return { at: Date.now(), xs, ts, z, ou, kappa, atr };
};

/* ---------- master clock ---------- */
/* an engine that keeps failing saves its error (message and stack, no market data) so it can be diagnosed from outside the page */
const diagAt = {};
function diag(en, e) { const k = en.id + '|' + e.message; if (diagAt[k] && Date.now() - diagAt[k] < 10 * MIN) return; diagAt[k] = Date.now();
  if (BQ.Store && BQ.Store.ok) BQ.Store.patch('diag/engine-' + en.id, {}, { at: Date.now(), msg: String(e.message).slice(0, 300), stack: String(e.stack || '').slice(0, 1500), ticks: E.ticks }); }
E.tick = () => {
  if (!M.ready) return; const now = U.now(); E.tickAt = Date.now(); E.ticks = (E.ticks || 0) + 1;
  for (const en of [E.E5, E.E15, E.ED]) { try { en.update(now); en.err = null; } catch (e) { console.warn('[BQ engine]', en.id, e); en.err = e.message; diag(en, e); } }
  try { Paper.tick(now); } catch (e) { console.warn(e); }
  if (BQ.X && BQ.X.tick) { try { BQ.X.tick(now); } catch (e) { console.warn('[BQ analytics]', e); } }
};
})();
(() => { const E = window.BQ.E; E.consts = { W0_5: [-0.02, 0, 0.02, 0.02, 0, 0.01, -0.02, 0.02, 0.05, 0.04, 0.04, -0.03, 0, 0.01, 0.01, 0.02, 0.02], W0_15: [0, 0.02, 0.03, 0.02, 0.01, 0.03, 0.02, -0.02, 0.02, -0.02, -0.02, -0.02, 0.02, 0.05, 0.04, 0.01, 0.02, 0.04, 0.05] }; })();
