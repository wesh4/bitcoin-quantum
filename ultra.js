/* Lodestar — Ultra Chart engine (owner request, Dec 13 2026; plan in output/Ultra Chart Plan 2026-12-13.md).
   The Survivor Search results as data, and a replay that runs those rules on any candles the way the search did
   (tools/survivor_sim.c): decided at the close, filled at the next open, a stop of m × ATR(14) on every trade (a gap
   through the stop fills at the open), 0.15% cost per side, size set at entry for 25% yearly volatility and never
   added to. Long only: every rule that held up was long only. The scorecard puts the win rate next to the worst trade
   and the worst drop (video 1). The rules were tested on daily candles; on other candle sizes they are untested. */
(function () {
const U = (window.BQ || window).Ultra = {};
U.COST = 0.0015; U.TVOL = 0.25;

/* Survivor Search, Dec 13 2026: ten markets (nine coins and PAXG gold), rules picked on 2018–22 and tested once on
   Jan 2023 – Nov 2026. Funnel rows: [step, real rules left, random rules left]. Sharpe ratios are yearly. */
U.search = { date: '2026-12-13', luckBar: 1.44, randomBest: 1.70, randomTop1: 1.32,
  funnel: [['Tried', 2669, 1000], ['Made money 2018–22, after costs', 2523, 929], ['Made money 2023–26 (unseen)', 1092, 826],
    ['Worked on 7+ of 10 markets', 349, 481], ['Worst drop under 25%', 278, 349], ['3%+ a year', 238, 331], ['Cleared the luck bar', 0, 0]] };

const sma = (x, n) => { const o = new Float64Array(x.length).fill(NaN); let s = 0;
  for (let i = 0; i < x.length; i++) { s += x[i]; if (i >= n) s -= x[i - n]; if (i >= n - 1) o[i] = s / n; } return o; };
const roc = (c, n) => c.map((v, i) => i >= n ? v / c[i - n] - 1 : NaN);
const both = e => [e, e.map(x => !x)];

/* Test numbers are 2023–26 on all ten markets: perYear, sharpe, win, worst (trade, share of the account), markets
   (of 10 where it made money); dd is the worst drop over all years. sig(closes) -> [enter, exit] at each close.
   when: the entry condition in words ({u}: day on daily candles, candle otherwise). */
U.rules = [
  { id: 'sma50', name: 'Above the 50-day average', stop: 2, held: true, perYear: 0.211, sharpe: 1.24, dd: 0.188, win: 0.22, worst: -0.049, markets: 9,
    when: 'price closes above its 50-{u} average',
    sig: c => { const s = sma(c, 50); return both(c.map((v, i) => v > s[i])); } },
  { id: 'sma20up', name: 'Above a rising 20-day average', stop: 4, held: true, perYear: 0.144, sharpe: 1.22, dd: 0.116, win: 0.30, worst: -0.078, markets: 9,
    when: 'price closes above a rising 20-{u} average',
    sig: c => { const s = sma(c, 20); return both(c.map((v, i) => v > s[i] && s[i] - s[i - 10] > 0)); } },
  { id: 'x5_20', name: '5-day average above the 20-day', stop: 2, held: true, perYear: 0.176, sharpe: 1.21, dd: 0.208, win: 0.35, worst: -0.063, markets: 9,
    when: 'the 5-{u} average closes above the 20-{u} average',
    sig: c => { const f = sma(c, 5), s = sma(c, 20); return both(c.map((v, i) => f[i] > s[i])); } },
  { id: 'mom14', name: '14-day return above zero', stop: 2, held: true, perYear: 0.185, sharpe: 1.21, dd: 0.248, win: 0.34, worst: -0.057, markets: 10,
    when: 'the 14-{u} return turns positive',
    sig: c => both(roc(c, 14).map(x => x > 0)) },
  { id: 'v3', name: 'Video 3: rising 200-day average, rate of change reset', stop: 3, hold: 63, held: false, perYear: -0.004, sharpe: -0.04, dd: 0.177, win: 0.20, worst: -0.082, markets: 5,
    when: 'price is above a rising 200-{u} average and the 63-{u} rate of change resets near zero after a 20% run',
    sig: c => { const s = sma(c, 200), r = roc(c, 63), e = [], x = [];
      for (let i = 0; i < c.length; i++) { const up = c[i] > s[i] && s[i] - s[i - 20] > 0; let w = -Infinity;
        if (i >= 60) for (let j = i - 60; j < i; j++) w = Math.max(w, isNaN(r[j]) ? -9 : r[j]);
        e.push(up && w >= 0.2 && r[i] <= 0 && r[i] >= -0.05); x.push(!up); }
      return [e, x]; } }
];

/* B: candles {t, o, h, l, c}, oldest first. Returns {rule, trades: [{t0, p0, stop, size, t1, p1, why, ret}], curve: [{t, eq}],
   card: {trades, win, worst, dd, total, perYear}}. ret is the trade's gain on the account; why is 'exit', 'stop' or 'open'
   (still open on the last candle, marked at its close). opt.perYear: candles per year (default from candle spacing). */
U.replay = (B, id, opt = {}) => {
  const R = U.rules.find(r => r.id === id), n = B.length; if (!R || n < 60) return null;
  const o = B.map(b => b.o), h = B.map(b => b.h), l = B.map(b => b.l), c = B.map(b => b.c), [eL, xL] = R.sig(c), H = R.hold || 0, m = R.stop;
  const gaps = []; for (let i = 1; i < n; i++) gaps.push(B[i].t - B[i - 1].t); gaps.sort((a, b) => a - b);
  const perYear = opt.perYear || 365 * 864e5 / (gaps[gaps.length >> 1] || 864e5);
  const atr = Array.from(sma(c.map((v, i) => { const pc = i ? c[i - 1] : c[0]; return Math.max(h[i] - l[i], Math.abs(h[i] - pc), Math.abs(l[i] - pc)); }), 14), v => isNaN(v) ? 0 : v);
  const lr = c.map((v, i) => i ? Math.log(v / c[i - 1]) : 0), size = new Float64Array(n);
  for (let i = 29; i < n; i++) { let s = 0, q = 0; for (let j = i - 29; j <= i; j++) s += lr[j];
    for (let j = i - 29; j <= i; j++) q += (lr[j] - s / 30) ** 2;
    const vol = Math.sqrt(q / 29 * perYear); size[i] = vol > 0 ? Math.min(1, U.TVOL / vol) : 1; }
  const trades = [], curve = [{ t: B[0].t, eq: 1 }];
  let pos = 0, held = 0, arm = 1, pexit = 0, penter = 0, sz = 0, stop = 0, ref = 0, tm = 1, eq = 1, peak = 1, dd = 0, cur = null;
  const done = (t, px, why) => { trades.push({ t0: cur.t, p0: cur.p, stop: cur.stop, size: cur.size, t1: B[t].t, p1: px, why, ret: tm - 1 }); pos = 0; };
  for (let t = 1; t < n; t++) {
    let r = 0;
    if (pexit && pos) { const x = sz * (o[t] / ref - 1) - sz * U.COST; r += x; tm *= 1 + x; done(t, o[t], 'exit'); }
    if (penter && !pos && atr[t - 1] > 0 && size[t - 1] > 0) {
      pos = 1; sz = size[t - 1]; ref = o[t]; held = 0; stop = o[t] - m * atr[t - 1];
      r -= sz * U.COST; tm = 1 - sz * U.COST; cur = { t: B[t].t, p: o[t], stop, size: sz }; }
    pexit = penter = 0;
    if (pos) {
      if (l[t] <= stop) { const px = Math.min(o[t], stop), x = sz * (px / ref - 1) - sz * U.COST; r += x; tm *= 1 + x; done(t, px, 'stop'); arm = 0; }
      else { const x = sz * (c[t] / ref - 1); r += x; tm *= 1 + x; ref = c[t]; held++; }
    }
    eq *= 1 + r; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); curve.push({ t: B[t].t, eq });
    if (!eL[t]) arm = 1;                                   // after a stop, wait for a fresh signal
    if (pos && (xL[t] || (H > 0 && held >= H))) pexit = 1;
    if (!pos && eL[t] && arm) penter = 1;
  }
  if (pos) done(n - 1, c[n - 1], 'open');
  const yrs = (B[n - 1].t - B[0].t) / (365 * 864e5), rets = trades.map(x => x.ret);
  return { rule: R, trades, curve, card: { trades: trades.length, win: trades.length ? rets.filter(x => x > 0).length / trades.length : 0,
    worst: trades.length ? Math.min(...rets) : 0, dd, total: eq - 1, perYear: yrs >= 1 ? Math.pow(eq, 1 / yrs) - 1 : null } };
};

/* Daily candles -> the trend gauge: price against its 50-day average, the 200-day average's direction over 20 days, and
   the crash filter from Research Findings (risk-off while the 30-day return is negative or the 20-day average is under
   the 50-day). */
const offAt = (c, s20, s50, i) => (i >= 30 && c[i] < c[i - 30]) || s20[i] < s50[i];
U.gauge = D => { const n = D.length; if (n < 51) return { n };
  const c = D.map(b => b.c), s20 = sma(c, 20), s50 = sma(c, 50), s200 = sma(c, 200), i = n - 1;
  return { n, above50: c[i] > s50[i], vs50: c[i] / s50[i] - 1, rising200: n >= 220 ? s200[i] > s200[i - 20] : null, off: offAt(c, s20, s50, i) }; };
/* The crash filter's risk-off stretches, [{t0, t1}]: t0 the first risk-off candle, t1 the first candle back on (or a day
   past the last candle while still risk-off). */
U.offZones = D => { const c = D.map(b => b.c), s20 = sma(c, 20), s50 = sma(c, 50), Z = []; let z = null;
  for (let i = 50; i < D.length; i++) { const off = offAt(c, s20, s50, i);
    if (off && !z) z = { t0: D[i].t }; else if (!off && z) { z.t1 = D[i].t; Z.push(z); z = null; } }
  if (z) { z.t1 = D[D.length - 1].t + 864e5; Z.push(z); }
  return Z; };
/* A replay as chart marks (Lightweight Charts markers, time in seconds): entries under the candle, exits over it, stops as
   squares. lines: an open trade's entry and stop as price lines ({p, color, dash, title}: the Pro Chart's outside lines). */
U.marks = (res, max = 40) => { const M = [];
  for (const x of res.trades.slice(-max)) { M.push({ time: Math.floor(x.t0 / 1000), position: 'belowBar', color: '#ffd68c', shape: 'arrowUp', text: 'In' });
    if (x.why !== 'open') M.push({ time: Math.floor(x.t1 / 1000), position: 'aboveBar', color: x.ret > 0 ? '#3ddc97' : '#ff5a5f',
      shape: x.why === 'stop' ? 'square' : 'arrowDown', text: (x.why === 'stop' ? 'Stop ' : '') + (x.ret >= 0 ? '+' : '') + (x.ret * 100).toFixed(1) + '%' }); }
  return M; };
U.lines = res => { const x = res.trades[res.trades.length - 1]; if (!x || x.why !== 'open') return [];
  return [{ p: x.p0, color: '#ffd68c', dash: true, title: 'Ultra entry' }, { p: x.stop, color: '#ff5a5f', title: 'Ultra stop' }]; };
})();
