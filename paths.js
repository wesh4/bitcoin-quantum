/* Bitcoin Quantum — Price paths (the idea behind Kronos / TimesFM fan charts, done with a method that runs in the browser).
   1,000 paths for the next 48 hours, built by stitching together random 6-hour blocks of the last 300 hourly returns
   (block bootstrap keeps calm and wild stretches together), demeaned (no drift assumed) and scaled to the current
   volatility (EWMA, 24h half-life). Deterministic seed so the same candles give the same fan. Uses closed candles only. */
(function () {
const P = (window.BQ || window).Paths = {};
P.N = 1000; P.H = 48; P.WIN = 300; P.BLOCK = 6;
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* B: hourly candles oldest first. Returns {t, p0, q: [{h, p5, p25, p50, p75, p95}], paths (Float64Array rows), vol}. */
P.sim = (B, opt = {}) => {
  const N = opt.N || P.N, H = opt.H || P.H, c = B.slice(-(P.WIN + 1)).map(b => b.c); if (c.length < 100) return null;
  const r = []; for (let i = 1; i < c.length; i++) r.push(Math.log(c[i] / c[i - 1]));
  const m = r.reduce((s, x) => s + x, 0) / r.length, d = r.map(x => x - m), sd = Math.sqrt(d.reduce((s, x) => s + x * x, 0) / d.length);
  let ew = sd * sd; const a = 1 - Math.pow(0.5, 1 / 24); for (const x of d) ew = (1 - a) * ew + a * x * x;
  const k = Math.min(2, Math.max(0.5, Math.sqrt(ew) / sd)), u = rng(Math.floor(B[B.length - 1].t / 3600000) % 2147483646 + 1);
  const p0 = c[c.length - 1], paths = [];
  for (let n = 0; n < N; n++) { const row = new Float64Array(H + 1); row[0] = p0; let lp = Math.log(p0), h = 1;
    while (h <= H) { const s = Math.floor(u() * (d.length - P.BLOCK)); for (let j = 0; j < P.BLOCK && h <= H; j++, h++) { lp += d[s + j] * k; row[h] = Math.exp(lp); } }
    paths.push(row); }
  const q = []; for (let h = 1; h <= H; h++) { const v = paths.map(p => p[h]).sort((x, y) => x - y), at = f => v[Math.min(N - 1, Math.floor(f * N))];
    q.push({ h, p5: at(0.05), p25: at(0.25), p50: at(0.5), p75: at(0.75), p95: at(0.95) }); }
  return { t: B[B.length - 1].t, p0, q, paths, vol: Math.sqrt(ew), k };
};

/* Share of paths above a price at hour h, and the share that touch a level at any point. */
P.above = (S, price, h) => S.paths.filter(p => p[h] > price).length / S.paths.length;
P.touch = (S, price) => { const up = price > S.p0; return S.paths.filter(p => p.some(x => (up ? x >= price : x <= price))).length / S.paths.length; };

/* Replay a plan across the paths: share that hit the target before the stop (hourly closes; within-hour moves are not seen). */
P.plan = (S, side, stop, target) => { let w = 0, l = 0;
  for (const p of S.paths) { let res = 0; for (let h = 1; h < p.length; h++) { if (side * (p[h] - stop) <= 0) { res = -1; break; } if (side * (p[h] - target) >= 0) { res = 1; break; } } if (res > 0) w++; else if (res < 0) l++; }
  return { win: w / S.paths.length, loss: l / S.paths.length, open: 1 - (w + l) / S.paths.length }; };
})();
