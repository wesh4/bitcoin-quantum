/* Bitcoin Quantum — quantitative library (pure functions, no DOM) */
(() => {
'use strict';
const root = typeof window !== 'undefined' ? window : globalThis;
const BQ = root.BQ = root.BQ || {};
const Q = BQ.Q = {};
const { sqrt, abs, log, exp, max, min, floor, PI } = Math;

/* ---------- basic statistics ---------- */
Q.clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
Q.fin = x => typeof x === 'number' && isFinite(x);
Q.sum = a => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; };
Q.mean = a => (a.length ? Q.sum(a) / a.length : NaN);
Q.variance = (a, m) => {
  const n = a.length; if (n < 2) return NaN;
  if (m === undefined) m = Q.mean(a);
  let s = 0; for (let i = 0; i < n; i++) { const d = a[i] - m; s += d * d; }
  return s / (n - 1);
};
Q.std = (a, m) => sqrt(Q.variance(a, m));
Q.rms = a => { if (!a.length) return NaN; let s = 0; for (const x of a) s += x * x; return sqrt(s / a.length); };
Q.sorted = a => Float64Array.from(a).sort();
Q.quantile = (s, p) => {
  const n = s.length; if (!n) return NaN;
  const i = (n - 1) * Q.clamp(p, 0, 1), lo = floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
};
Q.median = a => Q.quantile(Q.sorted(a), 0.5);
Q.mad = a => { const m = Q.median(a); return Q.median(a.map(x => abs(x - m))); };
Q.robustZ = (a, x) => { const m = Q.median(a); const d = Q.mad(a) * 1.4826; return d > 0 ? (x - m) / d : 0; };
Q.pctRank = (a, x) => { if (!a.length) return NaN; let c = 0; for (const v of a) if (v <= x) c++; return c / a.length; };
Q.skew = a => {
  const n = a.length; if (n < 3) return 0; const m = Q.mean(a);
  let m2 = 0, m3 = 0; for (const x of a) { const d = x - m; m2 += d * d; m3 += d * d * d; }
  m2 /= n; m3 /= n; return m2 > 0 ? m3 / m2 ** 1.5 : 0;
};
Q.exKurt = a => {
  const n = a.length; if (n < 4) return 0; const m = Q.mean(a);
  let m2 = 0, m4 = 0; for (const x of a) { const d = x - m; const d2 = d * d; m2 += d2; m4 += d2 * d2; }
  m2 /= n; m4 /= n; return m2 > 0 ? m4 / (m2 * m2) - 3 : 0;
};
Q.corr = (a, b) => {
  const n = Math.min(a.length, b.length); if (n < 3) return NaN;
  let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n;
  let sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / sqrt(saa * sbb) : NaN;
};
Q.linreg = (xs, ys) => {
  const n = Math.min(xs.length, ys.length); if (n < 2) return { slope: NaN, icpt: NaN, r2: NaN };
  let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (let i = 0; i < n; i++) { const x = xs[i], y = ys[i]; sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; }
  const vx = sxx - sx * sx / n, vy = syy - sy * sy / n, cxy = sxy - sx * sy / n;
  const slope = vx > 0 ? cxy / vx : 0;
  return { slope, icpt: (sy - slope * sx) / n, r2: vx > 0 && vy > 0 ? (cxy * cxy) / (vx * vy) : 0 };
};
Q.logRets = c => { const r = []; for (let i = 1; i < c.length; i++) r.push(c[i] > 0 && c[i - 1] > 0 ? log(c[i] / c[i - 1]) : 0); return r; };
Q.acf = (a, lags) => {
  const n = a.length, m = Q.mean(a); let v = 0; for (const x of a) v += (x - m) ** 2;
  const out = [];
  for (let k = 1; k <= lags; k++) { let s = 0; for (let i = k; i < n; i++) s += (a[i] - m) * (a[i - k] - m); out.push(v > 0 ? s / v : 0); }
  return out;
};

/* ---------- distributions ---------- */
Q.erf = x => {
  const s = x < 0 ? -1 : 1; x = abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-x * x);
  return s * y;
};
Q.ncdf = x => 0.5 * (1 + Q.erf(x / Math.SQRT2));
Q.npdf = x => exp(-0.5 * x * x) / sqrt(2 * PI);
Q.ninv = p => { // Acklam
  if (p <= 0) return -Infinity; if (p >= 1) return Infinity;
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425; let q, r;
  if (p < pl) { q = sqrt(-2 * log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - pl) { q = sqrt(-2 * log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  q = p - 0.5; r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
};
Q.lgamma = x => {
  const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return log(PI / abs(Math.sin(PI * x))) - Q.lgamma(1 - x);
  x -= 1; let a = c[0]; const t = x + g + 0.5;
  for (let i = 1; i < g + 2; i++) a += c[i] / (x + i);
  return 0.5 * log(2 * PI) + (x + 0.5) * log(t) - t + log(a);
};
function betacf(a, b, x) {
  const MAXIT = 200, EPS = 3e-12, FPMIN = 1e-300;
  let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
  if (abs(d) < FPMIN) d = FPMIN; d = 1 / d; let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (abs(c) < FPMIN) c = FPMIN; d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (abs(c) < FPMIN) c = FPMIN; d = 1 / d;
    const del = d * c; h *= del; if (abs(del - 1) < EPS) break;
  }
  return h;
}
Q.ibeta = (a, b, x) => {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = exp(Q.lgamma(a + b) - Q.lgamma(a) - Q.lgamma(b) + a * log(x) + b * log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
};
Q.tcdf = (t, nu) => {
  if (!isFinite(t)) return t > 0 ? 1 : 0;
  if (nu > 200) return Q.ncdf(t);
  const x = nu / (nu + t * t); const p = 0.5 * Q.ibeta(nu / 2, 0.5, x);
  return t > 0 ? 1 - p : p;
};
Q.tinv = (p, nu) => {
  if (nu > 200) return Q.ninv(p);
  let lo = -60, hi = 60;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (Q.tcdf(m, nu) < p) lo = m; else hi = m; }
  return (lo + hi) / 2;
};
Q.nuFromKurt = k => Q.clamp(k > 0.05 ? 4 + 6 / k : 30, 3.2, 30);
Q.silverman = a => { const s = Q.std(a); const n = a.length; return 1.06 * (s > 0 ? s : 1) * n ** -0.2; };
Q.kde = (samples, grid, bw) => {
  const h = bw || Q.silverman(samples); const n = samples.length; const k = 1 / (n * h * sqrt(2 * PI));
  return grid.map(x => { let s = 0; for (let i = 0; i < n; i++) { const u = (x - samples[i]) / h; if (u > -6 && u < 6) s += exp(-0.5 * u * u); } return s * k; });
};

/* ---------- moving averages & indicators ---------- */
Q.ema = (a, n) => { const k = 2 / (n + 1), out = new Array(a.length); let e; for (let i = 0; i < a.length; i++) { const x = a[i]; e = i === 0 ? x : e + k * (x - e); out[i] = e; } return out; };
Q.emaTime = (ts, xs, tau) => { const out = []; let e; for (let i = 0; i < xs.length; i++) { if (i === 0) e = xs[0]; else { const a = 1 - exp(-(ts[i] - ts[i - 1]) / tau); e += a * (xs[i] - e); } out.push(e); } return out; };
Q.tauForEma = (n, barMs) => -barMs / log(1 - 2 / (n + 1));
Q.sma = (a, n) => { const out = new Array(a.length).fill(NaN); let s = 0; for (let i = 0; i < a.length; i++) { s += a[i]; if (i >= n) s -= a[i - n]; if (i >= n - 1) out[i] = s / n; } return out; };
Q.rma = (a, n) => {
  const out = new Array(a.length).fill(NaN); let s = 0, r = NaN, c = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i]; if (!isFinite(x)) continue;
    if (c < n) { s += x; c++; if (c === n) { r = s / n; out[i] = r; } }
    else { r = (r * (n - 1) + x) / n; out[i] = r; }
  }
  return out;
};
Q.rsi = (c, n = 14) => {
  const out = new Array(c.length).fill(NaN); if (c.length < n + 1) return out;
  let ag = 0, al = 0;
  for (let i = 1; i <= n; i++) { const d = c[i] - c[i - 1]; if (d > 0) ag += d; else al -= d; }
  ag /= n; al /= n; out[n] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
  for (let i = n + 1; i < c.length; i++) {
    const d = c[i] - c[i - 1]; ag = (ag * (n - 1) + max(d, 0)) / n; al = (al * (n - 1) + max(-d, 0)) / n;
    out[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
  }
  return out;
};
Q.macd = (c, f = 12, s = 26, sig = 9) => {
  const ef = Q.ema(c, f), es = Q.ema(c, s); const m = ef.map((x, i) => x - es[i]); const sg = Q.ema(m, sig);
  return { macd: m, signal: sg, hist: m.map((x, i) => x - sg[i]) };
};
Q.boll = (c, n = 20, k = 2) => {
  const mid = Q.sma(c, n), up = [], lo = [], pb = [], bw = [];
  for (let i = 0; i < c.length; i++) {
    if (i < n - 1) { up.push(NaN); lo.push(NaN); pb.push(NaN); bw.push(NaN); continue; }
    let s = 0; for (let j = i - n + 1; j <= i; j++) s += (c[j] - mid[i]) ** 2;
    const sd = sqrt(s / n); up.push(mid[i] + k * sd); lo.push(mid[i] - k * sd);
    pb.push(sd > 0 ? (c[i] - lo[i]) / (up[i] - lo[i]) : 0.5); bw.push(mid[i] > 0 ? (up[i] - lo[i]) / mid[i] : 0);
  }
  return { mid, up, lo, pb, bw };
};
Q.tr = b => b.map((x, i) => (i === 0 ? x.h - x.l : max(x.h - x.l, abs(x.h - b[i - 1].c), abs(x.l - b[i - 1].c))));
Q.atr = (b, n = 14) => Q.rma(Q.tr(b), n);
Q.adx = (b, n = 14) => {
  const L = b.length, nan = () => new Array(L).fill(NaN);
  if (L < n * 2 + 1) return { adx: nan(), pdi: nan(), mdi: nan() };
  const tr = [NaN], pdm = [NaN], mdm = [NaN];
  for (let i = 1; i < L; i++) {
    const up = b[i].h - b[i - 1].h, dn = b[i - 1].l - b[i].l;
    pdm.push(up > dn && up > 0 ? up : 0); mdm.push(dn > up && dn > 0 ? dn : 0);
    tr.push(max(b[i].h - b[i].l, abs(b[i].h - b[i - 1].c), abs(b[i].l - b[i - 1].c)));
  }
  const atr = Q.rma(tr, n), sp = Q.rma(pdm, n), sm = Q.rma(mdm, n);
  const pdi = atr.map((a, i) => (a > 0 ? 100 * sp[i] / a : NaN)), mdi = atr.map((a, i) => (a > 0 ? 100 * sm[i] / a : NaN));
  const dx = pdi.map((p, i) => (isFinite(p) && isFinite(mdi[i]) && p + mdi[i] > 0 ? 100 * abs(p - mdi[i]) / (p + mdi[i]) : NaN));
  return { adx: Q.rma(dx, n), pdi, mdi };
};
Q.stochRsi = (c, rn = 14, sn = 14, ks = 3, ds = 3) => {
  const r = Q.rsi(c, rn), st = new Array(c.length).fill(NaN);
  for (let i = 0; i < c.length; i++) {
    if (i < rn + sn - 1) continue; let lo = Infinity, hi = -Infinity;
    for (let j = i - sn + 1; j <= i; j++) { if (r[j] < lo) lo = r[j]; if (r[j] > hi) hi = r[j]; }
    st[i] = hi > lo ? (r[i] - lo) / (hi - lo) * 100 : 50;
  }
  const valid = st.map(x => (isFinite(x) ? x : 0));
  const k = Q.sma(valid, ks).map((x, i) => (i >= rn + sn + ks - 2 ? x : NaN));
  const d = Q.sma(k.map(x => (isFinite(x) ? x : 0)), ds).map((x, i) => (i >= rn + sn + ks + ds - 3 ? x : NaN));
  return { k, d };
};
Q.roc = (c, n) => c.map((x, i) => (i >= n && c[i - n] > 0 ? (x / c[i - n] - 1) * 100 : NaN));
Q.mom = (c, n) => c.map((x, i) => (i >= n ? x - c[i - n] : NaN));
Q.keltner = (b, n = 20, an = 10, m = 1.5) => {
  const mid = Q.ema(b.map(x => x.c), n), a = Q.atr(b, an);
  return { mid, up: mid.map((x, i) => x + m * a[i]), lo: mid.map((x, i) => x - m * a[i]) };
};
Q.obv = b => { const o = [0]; for (let i = 1; i < b.length; i++) o.push(o[i - 1] + Math.sign(b[i].c - b[i - 1].c) * (b[i].v || 0)); return o; };
Q.effRatio = (c, n) => { if (c.length <= n) return NaN; const L = c.length - 1; let path = 0; for (let i = L - n + 1; i <= L; i++) path += abs(c[i] - c[i - 1]); return path > 0 ? abs(c[L] - c[L - n]) / path : 0; };
Q.vwap = (b, from = 0) => {
  let pv = 0, v = 0, p2 = 0; const w = [], sd = [];
  for (let i = 0; i < b.length; i++) {
    if (i < from) { w.push(NaN); sd.push(NaN); continue; }
    const x = b[i], tp = (x.h + x.l + x.c) / 3, vol = x.v || 0;
    pv += tp * vol; v += vol; p2 += tp * tp * vol;
    const m = v > 0 ? pv / v : tp; w.push(m); sd.push(v > 0 ? sqrt(max(0, p2 / v - m * m)) : 0);
  }
  return { vwap: w, sd };
};
Q.volumeProfile = (b, nb = 48, va = 0.7) => {
  if (!b || b.length < 2) return null;
  let lo = Infinity, hi = -Infinity; for (const x of b) { if (x.l < lo) lo = x.l; if (x.h > hi) hi = x.h; }
  if (!(hi > lo)) return null;
  const step = (hi - lo) / nb, bins = new Array(nb).fill(0);
  for (const x of b) {
    const v = x.v || 0; if (v <= 0) continue;
    const i0 = Q.clamp(floor((x.l - lo) / step), 0, nb - 1), i1 = Q.clamp(floor((x.h - lo) / step), 0, nb - 1);
    const span = i1 - i0 + 1; for (let i = i0; i <= i1; i++) bins[i] += v / span;
  }
  const total = Q.sum(bins); if (!(total > 0)) return null;
  let poc = 0; for (let i = 1; i < nb; i++) if (bins[i] > bins[poc]) poc = i;
  let acc = bins[poc], L = poc, H = poc;
  while (acc < va * total && (L > 0 || H < nb - 1)) {
    const dn = L > 0 ? bins[L - 1] : -1, up = H < nb - 1 ? bins[H + 1] : -1;
    if (up >= dn) { H++; acc += bins[H]; } else { L--; acc += bins[L]; }
  }
  const sm = bins.map((_, i) => { let s = 0, w = 0; for (let j = -3; j <= 3; j++) { const k = i + j; if (k < 0 || k >= nb) continue; const g = exp(-(j * j) / (2 * 1.5 * 1.5)); s += bins[k] * g; w += g; } return s / w; });
  const avg = total / nb, hvn = [], lvn = [], px = i => lo + (i + 0.5) * step;
  for (let i = 1; i < nb - 1; i++) {
    if (sm[i] > sm[i - 1] && sm[i] >= sm[i + 1] && sm[i] > 1.25 * avg) hvn.push(px(i));
    if (sm[i] < sm[i - 1] && sm[i] <= sm[i + 1] && sm[i] < 0.6 * avg) lvn.push(px(i));
  }
  return { lo, hi, step, bins, total, poc: px(poc), pocI: poc, vah: lo + (H + 1) * step, val: lo + L * step, hvn, lvn, px };
};
Q.pivots = (b, L = 3, R = 3) => {
  const highs = [], lows = [];
  for (let i = L; i < b.length - R; i++) {
    let isH = true, isL = true;
    for (let j = i - L; j <= i + R; j++) {
      if (j === i) continue;
      if (j < i ? b[j].h >= b[i].h : b[j].h > b[i].h) isH = false;
      if (j < i ? b[j].l <= b[i].l : b[j].l < b[i].l) isL = false;
      if (!isH && !isL) break;
    }
    if (isH) highs.push({ i, t: b[i].t, p: b[i].h });
    if (isL) lows.push({ i, t: b[i].t, p: b[i].l });
  }
  return { highs, lows };
};
Q.structure = (b, piv) => {
  const ev = []; let trend = 0, hi = null, lo = null; const H = piv.highs, Lw = piv.lows; let hp = 0, lp = 0;
  for (let i = 0; i < b.length; i++) {
    while (hp < H.length && H[hp].i + 3 <= i) { hi = H[hp]; hp++; }
    while (lp < Lw.length && Lw[lp].i + 3 <= i) { lo = Lw[lp]; lp++; }
    const c = b[i].c;
    if (hi && c > hi.p) { ev.push({ t: b[i].t, i, dir: 1, type: trend === -1 ? 'CHoCH' : 'BOS', level: hi.p }); trend = 1; hi = null; }
    else if (lo && c < lo.p) { ev.push({ t: b[i].t, i, dir: -1, type: trend === 1 ? 'CHoCH' : 'BOS', level: lo.p }); trend = -1; lo = null; }
  }
  const hs = H.slice(-2), ls = Lw.slice(-2); let shape = 'undetermined';
  if (hs.length === 2 && ls.length === 2) {
    const hh = hs[1].p > hs[0].p, hl = ls[1].p > ls[0].p;
    shape = hh && hl ? 'higher highs & higher lows' : !hh && !hl ? 'lower highs & lower lows' : hh ? 'higher highs, lower lows (expanding)' : 'lower highs, higher lows (contracting)';
  }
  return { trend, events: ev, shape };
};
Q.srZones = (levels, atr, price) => {
  if (!levels.length || !(atr > 0)) return [];
  const lv = levels.slice().sort((a, b) => a.p - b.p), tol = 0.6 * atr, out = []; let cur = null;
  for (const l of lv) {
    if (cur && l.p - cur.lo <= tol) { cur.items.push(l); cur.hi = l.p; }
    else { cur = { lo: l.p, hi: l.p, items: [l] }; out.push(cur); }
  }
  const tMax = Math.max(...levels.map(l => l.t || 0)), tMin = Math.min(...levels.map(l => l.t || tMax));
  const span = max(1, tMax - tMin);
  for (let i = 1; i < out.length; i++) { const a = out[i - 1], b = out[i]; const ah = a.hi + 0.12 * atr, bl = b.lo - 0.12 * atr; if (bl < ah) { const m = (a.hi + b.lo) / 2; a.cut = m; b.cutLo = m; } }
  return out.map(z => {
    let w = 0, s = 0, str = 0;
    for (const it of z.items) { const rec = it.t ? 0.4 + 0.6 * (it.t - tMin) / span : 0.7; const ww = (it.w || 1) * rec; w += ww; s += ww * it.p; str += ww; }
    const mid = s / w, lo = z.cutLo !== undefined ? z.cutLo : z.lo - 0.12 * atr, hi = z.cut !== undefined ? z.cut : z.hi + 0.12 * atr;
    return { lo, hi, mid, touches: z.items.length, strength: str, kind: price > hi ? 'S' : price < lo ? 'R' : 'X', src: [...new Set(z.items.map(i => i.src))].join('+') };
  }).sort((a, b) => b.strength - a.strength);
};

/* ---------- volatility ---------- */
Q.rv = r => { let s = 0; for (const x of r) s += x * x; return sqrt(s); };
Q.parkinsonVar = b => { const l = log(b.h / b.l); return l * l / (4 * Math.LN2); };
Q.gkVar = b => { const hl = log(b.h / b.l), co = log(b.c / b.o); return 0.5 * hl * hl - (2 * Math.LN2 - 1) * co * co; };
Q.rsVar = b => log(b.h / b.c) * log(b.h / b.o) + log(b.l / b.c) * log(b.l / b.o);
Q.barVol = (bars, kind) => {
  const f = kind === 'park' ? Q.parkinsonVar : kind === 'gk' ? Q.gkVar : Q.rsVar; const v = [];
  for (const b of bars) if (b.h > 0 && b.l > 0 && b.o > 0 && b.c > 0) v.push(max(0, f(b)));
  return v.length ? sqrt(Q.mean(v)) : NaN;
};
Q.yangZhang = bars => {
  const n = bars.length; if (n < 3) return NaN; const ro = [], rc = [], rs = [];
  for (let i = 1; i < n; i++) { const b = bars[i]; ro.push(log(b.o / bars[i - 1].c)); rc.push(log(b.c / b.o)); rs.push(Q.rsVar(b)); }
  const k = 0.34 / (1.34 + (n + 1) / (n - 1));
  return sqrt(max(0, Q.variance(ro) + k * Q.variance(rc) + (1 - k) * Q.mean(rs)));
};
Q.ewmaVar = (r, lam = 0.94) => { if (!r.length) return []; let v = Q.mean(r.slice(0, Math.min(20, r.length)).map(x => x * x)); const out = []; for (const x of r) { v = lam * v + (1 - lam) * x * x; out.push(v); } return out; };
Q.bipower = r => { let s = 0; for (let i = 1; i < r.length; i++) s += abs(r[i]) * abs(r[i - 1]); return (PI / 2) * s * (r.length / max(1, r.length - 1)); };
Q.jumpShare = r => { const rv = Q.sum(r.map(x => x * x)); return rv > 0 ? max(0, (rv - Q.bipower(r)) / rv) : 0; };
Q.lmJump = (r, k = 30) => { if (r.length < 8) return 0; const w = r.slice(-Math.min(k + 1, r.length), -1); const bv = Q.bipower(w) / max(1, w.length - 1); return bv > 0 ? r[r.length - 1] / sqrt(bv) : 0; };

/* ---------- optimisation & linear algebra ---------- */
Q.nelderMead = (f, x0, o = {}) => {
  const n = x0.length, step = o.step || 0.5, iters = o.iters || 200, tol = o.tol || 1e-8;
  let S = [x0.slice()]; for (let i = 0; i < n; i++) { const x = x0.slice(); x[i] += Array.isArray(step) ? step[i] : step; S.push(x); }
  let F = S.map(x => f(x));
  for (let it = 0; it < iters; it++) {
    const idx = F.map((v, i) => i).sort((a, b) => F[a] - F[b]); S = idx.map(i => S[i]); F = idx.map(i => F[i]);
    if (abs(F[n] - F[0]) < tol * (abs(F[0]) + 1e-12)) break;
    const c = new Array(n).fill(0); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c[j] += S[i][j] / n;
    const pt = a => c.map((cj, j) => cj + a * (S[n][j] - cj));
    const xr = pt(-1), fr = f(xr);
    if (fr < F[0]) { const xe = pt(-2), fe = f(xe); if (fe < fr) { S[n] = xe; F[n] = fe; } else { S[n] = xr; F[n] = fr; } }
    else if (fr < F[n - 1]) { S[n] = xr; F[n] = fr; }
    else {
      const xc = fr < F[n] ? pt(-0.5) : pt(0.5), fc = f(xc);
      if (fc < Math.min(fr, F[n])) { S[n] = xc; F[n] = fc; }
      else { for (let i = 1; i <= n; i++) { S[i] = S[i].map((v, j) => S[0][j] + 0.5 * (v - S[0][j])); F[i] = f(S[i]); } }
    }
  }
  let b = 0; for (let i = 1; i <= n; i++) if (F[i] < F[b]) b = i;
  return { x: S[b], fx: F[b] };
};
Q.solve = (A, b) => {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (abs(M[r][c]) > abs(M[p][c])) p = r;
    if (abs(M[p][c]) < 1e-14) continue; [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) { if (r === c) continue; const f = M[r][c] / M[c][c]; if (f === 0) continue; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => (abs(r[i]) > 1e-14 ? r[n] / r[i] : 0));
};
// ridge regression shrunk toward a prior coefficient vector w0 (sample weights optional)
Q.ridge = (X, y, lam, w0, wt) => {
  const p = X.length ? X[0].length : w0.length;
  const A = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => (i === j ? lam : 0)));
  const b = w0.map(w => lam * w);
  for (let n = 0; n < X.length; n++) {
    const x = X[n], ww = wt ? wt[n] : 1, yy = y[n];
    for (let i = 0; i < p; i++) { const xi = x[i] * ww; if (xi === 0) continue; b[i] += xi * yy; for (let j = 0; j < p; j++) A[i][j] += xi * x[j]; }
  }
  return Q.solve(A, b);
};
Q.dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

/* ---------- GARCH(1,1) by quasi-ML with variance targeting & mild priors ---------- */
Q.garch = r => {
  const n = r.length; if (n < 30) return null;
  const m = Q.mean(r), e = r.map(x => x - m), v0 = Q.mean(e.map(x => x * x)); if (!(v0 > 0)) return null;
  const sig = z => 1 / (1 + exp(-z));
  const unpack = p => { const a = 0.3 * sig(p[0]); const per = 0.9985 * sig(p[1]); return { a, b: max(0, per - a), per }; };
  const nll = p => {
    const { a, b, per } = unpack(p); const w = (1 - a - b) * v0; let h = v0, s = 0;
    for (let i = 0; i < n; i++) { s += log(h) + e[i] * e[i] / h; h = w + a * e[i] * e[i] + b * h; if (!(h > 0)) return 1e12; }
    return 0.5 * s + 0.5 * ((a - 0.08) / 0.06) ** 2 + 0.5 * ((per - 0.95) / 0.06) ** 2;
  };
  const res = Q.nelderMead(nll, [-0.9, 2.6], { step: 0.6, iters: 160 });
  const { a, b, per } = unpack(res.x); const w = (1 - a - b) * v0;
  const hs = []; let h = v0; for (let i = 0; i < n; i++) { hs.push(h); h = w + a * e[i] * e[i] + b * h; }
  return { omega: w, alpha: a, beta: b, persist: a + b, lr: v0, h: hs, next: h, n, halfLife: a + b > 0 && a + b < 1 ? log(0.5) / log(a + b) : Infinity, mean: m };
};
Q.garchPath = (g, k) => { const out = []; for (let i = 1; i <= k; i++) out.push(g.lr + g.persist ** (i - 1) * (g.next - g.lr)); return out; };
Q.garchHorizonVar = (g, k) => { let s = 0; for (const v of Q.garchPath(g, k)) s += v; return s; };

/* ---------- long memory: R/S, DFA, variance ratio, MF-DFA ---------- */
function profile(x) { const m = Q.mean(x); const y = new Float64Array(x.length); let s = 0; for (let i = 0; i < x.length; i++) { s += x[i] - m; y[i] = s; } return y; }
function segVar(y, st, n) { // residual variance of linear detrend on y[st..st+n)
  let sy = 0, sxy = 0, syy = 0; for (let j = 0; j < n; j++) { const v = y[st + j]; sy += v; sxy += j * v; syy += v * v; }
  const sx = n * (n - 1) / 2, sxx = (n - 1) * n * (2 * n - 1) / 6;
  const vx = sxx - sx * sx / n, cxy = sxy - sx * sy / n, vy = syy - sy * sy / n;
  return max(1e-30, (vy - (vx > 0 ? cxy * cxy / vx : 0)) / n);
}
Q.logScales = (lo, hi, k) => { const out = []; if (hi < lo) return out; for (let i = 0; i < k; i++) { const s = Math.round(exp(log(lo) + (log(hi) - log(lo)) * i / max(1, k - 1))); if (!out.includes(s)) out.push(s); } return out; };
Q.dfa = (x, scales) => {
  const N = x.length; if (N < 16) return { H: NaN, pts: [] };
  scales = scales || Q.logScales(4, floor(N / 4), 10); const y = profile(x), pts = [];
  for (const n of scales) {
    if (n < 4 || n > N / 2) continue; const k = floor(N / n); let F2 = 0, c = 0;
    for (let s = 0; s < k; s++) { F2 += segVar(y, s * n, n); c++; }
    for (let s = 0; s < k; s++) { F2 += segVar(y, N - (s + 1) * n, n); c++; }
    pts.push([log(n), 0.5 * log(F2 / c)]);
  }
  if (pts.length < 3) return { H: NaN, pts };
  const lr = Q.linreg(pts.map(p => p[0]), pts.map(p => p[1]));
  return { H: lr.slope, r2: lr.r2, pts };
};
Q.hurstRS = x => {
  const N = x.length; if (N < 32) return NaN; const pts = [];
  for (const n of Q.logScales(8, floor(N / 2), 8)) {
    const k = floor(N / n); let acc = 0, c = 0;
    for (let s = 0; s < k; s++) {
      const seg = x.slice(s * n, s * n + n), m = Q.mean(seg); let cum = 0, mx = -Infinity, mn = Infinity, ss = 0;
      for (const v of seg) { cum += v - m; if (cum > mx) mx = cum; if (cum < mn) mn = cum; ss += (v - m) ** 2; }
      const sd = sqrt(ss / n); if (sd > 0) { acc += (mx - mn) / sd; c++; }
    }
    if (c) pts.push([log(n), log(acc / c)]);
  }
  return pts.length >= 3 ? Q.linreg(pts.map(p => p[0]), pts.map(p => p[1])).slope : NaN;
};
Q.vratio = (r, q) => {
  const n = r.length; if (n < q * 4) return { vr: NaN, z: 0 };
  const mu = Q.mean(r); let s1 = 0; for (const x of r) s1 += (x - mu) ** 2; s1 /= (n - 1);
  let sq = 0; const m = q * (n - q + 1) * (1 - q / n);
  for (let t = q - 1; t < n; t++) { let s = 0; for (let j = 0; j < q; j++) s += r[t - j]; s -= q * mu; sq += s * s; }
  const vr = s1 > 0 ? (sq / m) / s1 : NaN;
  let den = 0; for (const x of r) den += (x - mu) ** 2; den = den * den; let th = 0;
  for (let j = 1; j < q; j++) { let d = 0; for (let t = j; t < n; t++) d += (r[t] - mu) ** 2 * (r[t - j] - mu) ** 2; th += (2 * (q - j) / q) ** 2 * (n * d / den); }
  return { vr, z: th > 0 ? sqrt(n) * (vr - 1) / sqrt(th) : 0 };
};
Q.hurstSurface = (r, windows, nt) => {
  const z = [], ts = [];
  const N = r.length, W = Math.max(...windows); const start = max(W, N - nt);
  for (let t = start; t <= N; t++) ts.push(t);
  for (const w of windows) {
    const row = [];
    for (const t of ts) {
      const seg = r.slice(t - w, t); const sc = Q.logScales(4, max(5, floor(w / 4)), 6);
      const d = Q.dfa(seg, sc); row.push(isFinite(d.H) ? Q.clamp(d.H, 0, 1.2) : NaN);
    }
    z.push(row);
  }
  return { z, ts, windows };
};
Q.mfdfa = (x, qs, scales) => {
  const N = x.length; if (N < 100) return null;
  qs = qs || [-4, -3, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 3, 4];
  scales = scales || Q.logScales(10, floor(N / 5), 10);
  const y = profile(x), lnS = [], F = qs.map(() => []);
  for (const n of scales) {
    if (n < 8 || n > N / 3) continue; const k = floor(N / n), f2 = [];
    for (let s = 0; s < k; s++) { f2.push(segVar(y, s * n, n)); f2.push(segVar(y, N - (s + 1) * n, n)); }
    lnS.push(log(n));
    qs.forEach((q, qi) => {
      if (abs(q) < 1e-9) { let s = 0; for (const v of f2) s += log(v); F[qi].push(0.5 * s / f2.length); }
      else { let s = 0; for (const v of f2) s += v ** (q / 2); F[qi].push(log(s / f2.length) / q); }
    });
  }
  if (lnS.length < 4) return null;
  const h = F.map(row => Q.linreg(lnS, row).slope), tau = qs.map((q, i) => q * h[i] - 1);
  const alpha = [], f = [];
  for (let i = 0; i < qs.length; i++) {
    const i0 = max(0, i - 1), i1 = Math.min(qs.length - 1, i + 1);
    const a = (tau[i1] - tau[i0]) / (qs[i1] - qs[i0]); alpha.push(a); f.push(qs[i] * a - tau[i]);
  }
  const amin = Math.min(...alpha), amax = Math.max(...alpha);
  return { qs, h, tau, alpha, f, width: amax - amin, h2: h[qs.indexOf(2)] };
};

/* ---------- microstructure ---------- */
Q.hawkesFit = (times, T) => { // times sorted seconds in [0,T]
  const n = times.length; if (n < 30 || !(T > 0)) return null;
  const nll = p => {
    const mu = exp(p[0]), be = exp(p[2]), al = be * 0.98 / (1 + exp(-p[1]));
    let A = 0, s = 0;
    for (let i = 0; i < n; i++) { if (i > 0) A = exp(-be * (times[i] - times[i - 1])) * (1 + A); s += log(mu + al * A); }
    let comp = mu * T; for (let i = 0; i < n; i++) comp += (al / be) * (1 - exp(-be * (T - times[i])));
    return -(s - comp);
  };
  const base = n / T; const res = Q.nelderMead(nll, [log(base * 0.5), 0, log(1)], { step: 0.7, iters: 140 });
  const mu = exp(res.x[0]), beta = exp(res.x[2]), alpha = beta * 0.98 / (1 + exp(-res.x[1]));
  return { mu, alpha, beta, n: alpha / beta, base };
};
Q.hawkesIntensity = (times, fit, grid) => {
  const out = []; let A = 0, last = null, j = 0;
  for (const g of grid) {
    while (j < times.length && times[j] <= g) { if (last !== null) A *= exp(-fit.beta * (times[j] - last)); A += 1; last = times[j]; j++; }
    const a = last === null ? 0 : A * exp(-fit.beta * (g - last)); out.push(fit.mu + fit.alpha * a);
  }
  return out;
};
Q.vpin = (trades, bucket, nb = 30) => {
  if (!trades.length || !(bucket > 0)) return NaN; const imbs = []; let b = 0, s = 0, fill = 0;
  for (const t of trades) {
    let q = t.q;
    while (q > 0) { const take = Math.min(q, bucket - fill); if (t.s > 0) b += take; else s += take; fill += take; q -= take; if (fill >= bucket - 1e-12) { imbs.push(abs(b - s) / bucket); b = s = fill = 0; } }
  }
  const last = imbs.slice(-nb); return last.length >= 5 ? Q.mean(last) : NaN;
};
Q.kyle = (dp, flow) => { const n = Math.min(dp.length, flow.length); if (n < 8) return NaN; const lr = Q.linreg(flow.slice(-n), dp.slice(-n)); return lr.slope; };
Q.roll = dp => { if (dp.length < 10) return NaN; const a = dp.slice(1), b = dp.slice(0, -1); const ma = Q.mean(a), mb = Q.mean(b); let c = 0; for (let i = 0; i < a.length; i++) c += (a[i] - ma) * (b[i] - mb); c /= a.length; return c < 0 ? 2 * sqrt(-c) : 0; };

/* ---------- regime models ---------- */
Q.hmm = (x, iters = 40) => {
  const T = x.length; if (T < 40) return null; const K = 2; const sd = Q.std(x), m0 = Q.mean(x);
  let mu = [m0, m0], sg = [0.6 * sd, 1.6 * sd], pi = [0.6, 0.4], A = [[0.95, 0.05], [0.08, 0.92]];
  const pdf = (v, k) => exp(-0.5 * ((v - mu[k]) / sg[k]) ** 2) / (sg[k] * sqrt(2 * PI)) + 1e-300;
  let al = [], ga = [], ll = 0;
  for (let it = 0; it < iters; it++) {
    al = []; const c = []; ll = 0;
    for (let t = 0; t < T; t++) {
      const a = [0, 0];
      for (let k = 0; k < K; k++) a[k] = (t === 0 ? pi[k] : al[t - 1][0] * A[0][k] + al[t - 1][1] * A[1][k]) * pdf(x[t], k);
      const s = a[0] + a[1] || 1e-300; a[0] /= s; a[1] /= s; al.push(a); c.push(s); ll += log(s);
    }
    const be = new Array(T); be[T - 1] = [1, 1];
    for (let t = T - 2; t >= 0; t--) {
      const b = [0, 0]; for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) b[i] += A[i][j] * pdf(x[t + 1], j) * be[t + 1][j];
      const s = c[t + 1] || 1e-300; be[t] = [b[0] / s, b[1] / s];
    }
    ga = al.map((a, t) => { const g = [a[0] * be[t][0], a[1] * be[t][1]]; const s = g[0] + g[1] || 1e-300; return [g[0] / s, g[1] / s]; });
    const xi = [[0, 0], [0, 0]];
    for (let t = 0; t < T - 1; t++) {
      let s = 0; const m = [[0, 0], [0, 0]];
      for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) { m[i][j] = al[t][i] * A[i][j] * pdf(x[t + 1], j) * be[t + 1][j]; s += m[i][j]; }
      for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) xi[i][j] += m[i][j] / (s || 1e-300);
    }
    pi = ga[0].slice();
    for (let i = 0; i < K; i++) { const r = xi[i][0] + xi[i][1] || 1e-300; A[i] = [xi[i][0] / r, xi[i][1] / r]; }
    for (let k = 0; k < K; k++) {
      let w = 0, s = 0; for (let t = 0; t < T; t++) { w += ga[t][k]; s += ga[t][k] * x[t]; }
      mu[k] = w > 0 ? s / w : m0; let v = 0; for (let t = 0; t < T; t++) v += ga[t][k] * (x[t] - mu[k]) ** 2;
      sg[k] = max(0.05 * sd, sqrt(w > 0 ? v / w : sd * sd));
    }
  }
  const order = sg[0] <= sg[1] ? [0, 1] : [1, 0];
  const re = arr => order.map(i => arr[i]);
  return { mu: re(mu), sg: re(sg), A: order.map(i => re(A[i])), gamma: ga.map(g => re(g)), now: re(al[T - 1]), ll };
};
Q.quantiles = (a, m = 200) => { const s = Q.sorted(a); const out = []; for (let i = 0; i < m; i++) out.push(Q.quantile(s, (i + 0.5) / m)); return out; };
Q.w2 = (a, b, m = 200) => { if (a.length < 5 || b.length < 5) return NaN; const qa = Q.quantiles(a, m), qb = Q.quantiles(b, m); let s = 0; for (let i = 0; i < m; i++) s += (qa[i] - qb[i]) ** 2; return sqrt(s / m); };
Q.w2Geodesic = (a, b, ts, grid, m = 200) => {
  const qa = Q.quantiles(a, m), qb = Q.quantiles(b, m);
  return ts.map(t => { const pts = qa.map((v, i) => (1 - t) * v + t * qb[i]); return Q.kde(pts, grid, Q.silverman(pts) * 1.1); });
};

/* ---------- scoring ---------- */
Q.brier3 = (p, k) => { let s = 0; for (let i = 0; i < 3; i++) s += (p[i] - (i === k ? 1 : 0)) ** 2; return s; };
Q.ll3 = (p, k) => -log(max(1e-6, p[k]));
Q.wilson = (k, n, z = 1.96) => { if (!n) return [NaN, NaN]; const p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [c - h, c + h]; };

/* ---------- options maths (forward measure, zero rates) ---------- */
Q.bsCall = (F, K, T, s) => { if (!(T > 0) || !(s > 0)) return max(0, F - K); const v = s * sqrt(T), d1 = (log(F / K) + 0.5 * v * v) / v; return F * Q.ncdf(d1) - K * Q.ncdf(d1 - v); };
Q.impliedVol = (price, F, K, T) => {
  const intr = max(0, F - K); if (!(price > intr + 1e-12)) return NaN;
  let lo = 1e-4, hi = 8; for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; if (Q.bsCall(F, K, T, m) > price) hi = m; else lo = m; }
  return (lo + hi) / 2;
};
Q.sabr = (F, K, T, a, b, r, nu) => {
  const lfk = log(F / K), fk = F * K, fkb = fk ** ((1 - b) / 2);
  const corr = 1 + ((1 - b) ** 2 * a * a / (24 * fkb * fkb) + r * b * nu * a / (4 * fkb) + (2 - 3 * r * r) * nu * nu / 24) * T;
  if (abs(lfk) < 1e-7) return a / F ** (1 - b) * corr;
  const z = nu / a * fkb * lfk; const xz = log((sqrt(1 - 2 * r * z + z * z) + z - r) / (1 - r));
  const den = fkb * (1 + (1 - b) ** 2 / 24 * lfk * lfk + (1 - b) ** 4 / 1920 * lfk ** 4);
  return a / den * (abs(xz) > 1e-12 ? z / xz : 1) * corr;
};
Q.sabrFit = (ks, vols, T, beta = 0.7) => {
  const atm = vols[ks.reduce((bi, k, i) => (abs(k) < abs(ks[bi]) ? i : bi), 0)] || Q.mean(vols);
  const sse = p => { const a = exp(p[0]), r = 0.95 * Math.tanh(p[1]), nu = exp(p[2]); let s = 0; for (let i = 0; i < ks.length; i++) { const v = Q.sabr(1, exp(ks[i]), T, a, beta, r, nu); s += isFinite(v) ? (v - vols[i]) ** 2 : 1; } return s; };
  const f = p => sse(p) + 2e-3 * p[2] * p[2] + 1e-3 * p[1] * p[1];
  const res = Q.nelderMead(f, [log(atm), -0.1, log(0.8)], { step: [0.3, 0.4, 0.5], iters: 300 });
  return { alpha: exp(res.x[0]), beta, rho: 0.95 * Math.tanh(res.x[1]), nu: exp(res.x[2]), rmse: sqrt(sse(res.x) / max(1, ks.length)) };
};
Q.dupire = (wFn, k, T, dk = 0.01, dT) => { // Gatheral formula on total implied variance w(k,T)
  dT = dT || T * 0.05;
  const w = wFn(k, T), wT = (wFn(k, T + dT) - wFn(k, max(1e-6, T - dT))) / (T + dT - max(1e-6, T - dT));
  const wk = (wFn(k + dk, T) - wFn(k - dk, T)) / (2 * dk), wkk = (wFn(k + dk, T) - 2 * w + wFn(k - dk, T)) / (dk * dk);
  const den = 1 - k / w * wk + 0.25 * (-0.25 - 1 / w + k * k / (w * w)) * wk * wk + 0.5 * wkk;
  const lv = max(1e-8, wT) / max(1e-4, den); return sqrt(max(0, lv));
};

/* ---------- random numbers & simulation ---------- */
Q.rng = seed => { let a = seed >>> 0 || 1; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
Q.randn = R => { let u = 0, v = 0; while (u === 0) u = R(); while (v === 0) v = R(); return sqrt(-2 * log(u)) * Math.cos(2 * PI * v); };
Q.randGamma = (R, k) => { // Marsaglia–Tsang, shape k >= 1
  const d = k - 1 / 3, c = 1 / sqrt(9 * d);
  for (;;) { let x, v; do { x = Q.randn(R); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = R(); if (u < 1 - 0.0331 * x * x * x * x || log(u) < 0.5 * x * x + d * (1 - v + log(v))) return d * v; }
};
Q.randT = (R, nu) => { if (nu >= 60) return Q.randn(R); const g = Q.randGamma(R, nu / 2) * 2; return Q.randn(R) / sqrt(g / nu) * sqrt((nu - 2) / nu); };
// Monte Carlo of log-price paths; sig2[i] = variance of step i; mu = drift per step
Q.simPaths = (o) => {
  const R = Q.rng(o.seed || 7), n = o.n || 800, S = o.sig2.length, hi = new Float64Array(n), lo = new Float64Array(n), fin = new Float64Array(n);
  for (let p = 0; p < n; p++) {
    let x = 0, mx = 0, mn = 0;
    for (let s = 0; s < S; s++) { x += (o.mu || 0) + sqrt(o.sig2[s]) * Q.randT(R, o.nu || 5); if (x > mx) mx = x; if (x < mn) mn = x; }
    hi[p] = mx; lo[p] = mn; fin[p] = x;
  }
  return { hi, lo, fin };
};
// probability of touching a level a (>0, in log units) before T for drifted Brownian motion
Q.touchProb = (a, mu, s2T) => {
  if (!(s2T > 0)) return a <= 0 ? 1 : 0; if (a <= 0) return 1;
  const s = sqrt(s2T), m = mu; const v = s * s;
  const p = 1 - Q.ncdf((a - m) / s) + exp(Q.clamp(2 * m * a / v, -50, 50)) * Q.ncdf((-a - m) / s);
  return Q.clamp(p, 0, 1);
};
})();
