/* Bitcoin Quantum — AI Chart Trader (paper only). Ideas from day-trader-skill and AI Agent Lens: score each CLOSED 4h candle
   0–100 from a fixed checklist, then give side, entry, stop and two targets, or WAIT below the threshold.
   No fitting: the checklist is fixed, so every backtested candle is out of sample. Uses only candles up to and including i. */
(function () {
const T = (window.BQ || window).Trader = {};
const ema = (x, n) => { const k = 2 / (n + 1), o = [x[0]]; for (let i = 1; i < x.length; i++) o.push(o[i - 1] + k * (x[i] - o[i - 1])); return o; };
const rsi = (c, n = 14) => { const o = new Array(c.length).fill(50); let g = 0, l = 0; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
  if (i <= n) { g += up / n; l += dn / n; } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; } if (i >= n) o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } return o; };
const atr = (B, n = 14) => { const o = [B[0].h - B[0].l]; for (let i = 1; i < B.length; i++) { const tr = Math.max(B[i].h - B[i].l, Math.abs(B[i].h - B[i - 1].c), Math.abs(B[i].l - B[i - 1].c)); o.push(o[i - 1] + (tr - o[i - 1]) / n); } return o; };
T.TH = 70; T.STOP = 1.5; T.HOLD = 12;                      // threshold, stop in ATRs, max hold in 4h bars (48h)

/* Indicators for the whole series once (each value at i uses only candles ≤ i). */
T.prep = B => { const c = B.map(b => b.c); return { e20: ema(c, 20), e50: ema(c, 50), rsi: rsi(c), atr: atr(B) }; };

/* Score candle i. smc = BQ.SMC.read on candles up to i (or null). Returns {score, side, parts, entry, stop, t1, t2} or null. */
T.score = (B, i, P, smc) => {
  if (i < 200) return null;
  const c = B[i].c, a = P.atr[i], side = P.e20[i] >= P.e50[i] ? 1 : -1, parts = [];
  const add = (name, pts, ok) => parts.push({ name, pts: ok ? pts : 0, max: pts });
  add('Trend: 20 vs 50 EMA, price on the right side', 25, side > 0 ? c > P.e20[i] : c < P.e20[i]);
  let st = null; if (smc) for (let k = smc.bc.length - 1; k >= 0; k--) if (smc.bc[k].known <= smc.off + i) { st = smc.bc[k]; break; }
  add('Structure: last BOS/CHoCH agrees', 25, st && Math.sign(st.choch || st.bos) === side);
  const r = P.rsi[i]; add('Momentum: RSI with the trend, not stretched', 20, side > 0 ? r > 50 && r < 70 : r < 50 && r > 30);
  let near = false; if (smc) { const J = smc.off + i;
    for (const o of smc.ob) if (o.known <= J && o.dir === side && !o.breaker && Math.abs((side > 0 ? o.top : o.bottom) - c) <= a) near = true;
    for (const f of smc.fvg) if (f.known <= J && f.dir === side && !(f.mit && f.mit <= J) && Math.abs((side > 0 ? f.top : f.bottom) - c) <= a) near = true; }
  add('Location: within 1 ATR of a same-side order block or gap', 15, near);
  const r30 = c / B[i - 180].c - 1; add('Backdrop: 30-day trend agrees', 15, side > 0 ? r30 > 0 : r30 < 0);
  const score = parts.reduce((s, p) => s + p.pts, 0), stop = c - side * T.STOP * a, R = Math.abs(c - stop);
  return { t: B[i].t, i, score, side, parts, entry: c, stop, t1: c + side * R, t2: c + side * 2 * R, r30, rsi: r };
};

/* Paper outcome of a plan from candle i+1 on: half off at T1 (stop to entry), rest at T2, stop, or close after HOLD bars.
   Stop is assumed hit first when a candle touches both. Returns R multiple after 6 bp round-trip fees. */
T.resolve = (B, p) => {
  const R = Math.abs(p.entry - p.stop), s = p.side; let stop = p.stop, half = 0, out = null, j;
  for (j = p.i + 1; j < B.length && j <= p.i + T.HOLD; j++) { const b = B[j], lo = s > 0 ? b.l : -b.h, hi = s > 0 ? b.h : -b.l, st = s * stop, a1 = s * p.t1, a2 = s * p.t2;
    if (lo <= st) { out = half ? 0.5 * 1 + 0.5 * (stop - p.entry) * s / R : -1; break; }
    if (!half && hi >= a1) { half = 1; stop = p.entry; }
    if (half && hi >= a2) { out = 0.5 * 1 + 0.5 * 2; break; } }
  if (out === null) { if (j > p.i + T.HOLD || j >= B.length) { const k = Math.min(j, B.length) - 1; if (k <= p.i) return null; const m = (B[k].c - p.entry) * s / R; out = half ? 0.5 + 0.5 * m : m; } }
  return { r: out - 0.0006 * p.entry / R, bars: Math.min(j, B.length - 1) - p.i, half };
};

/* Score every candle (SMC recomputed on a rolling 300-candle window so nothing later leaks in). */
T.run = (B, from = 200, every = 1) => { const P = T.prep(B), out = [];
  for (let i = from; i < B.length; i += every) { const w0 = Math.max(0, i - 299), W = B.slice(w0, i + 1), smc = BQ.SMC.read(W, 5); smc.off = -w0; out.push(T.score(B, i, P, smc)); }
  return out.filter(Boolean); };
})();
