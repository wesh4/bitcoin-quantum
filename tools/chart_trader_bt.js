// Backtest of trader.js on 4h candles: node tools/chart_trader_bt.js candles.json [out.json]
global.window = { BQ: {} }; global.BQ = window.BQ;
require('../smc.js'); require('../trader.js');
const fs = require('fs'), raw = JSON.parse(fs.readFileSync(process.argv[2])), B = raw.map(r => ({ t: r[0], o: r[1], h: r[2], l: r[3], c: r[4], v: r[5] }));
const T = BQ.Trader, S = T.run(B), stat = a => { const n = a.length, m = n ? a.reduce((s, x) => s + x, 0) / n : 0, sd = n > 1 ? Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1)) : 0; return { n, avgR: +m.toFixed(3), win: n ? +(a.filter(x => x > 0).length / n).toFixed(3) : 0, t: sd ? +(m / sd * Math.sqrt(n)).toFixed(2) : 0, totalR: +(m * n).toFixed(1) }; };
// Non-overlapping trades: after a trade opens, skip candles until it closes.
const trades = th => { const out = []; let busy = -1; for (const p of S) { if (p.i <= busy || p.score < th) continue; const o = T.resolve(B, p); if (!o) continue; out.push({ ...p, ...o }); busy = p.i + o.bars; } return out; };
const year = t => new Date(t).getUTCFullYear(), res = { candles: B.length, from: B[200].t, to: B[B.length - 1].t, buckets: [], byYear: [], bySide: [] };
for (const [lo, hi] of [[0, 40], [40, 55], [55, 70], [70, 85], [85, 101]]) { const r = S.filter(p => p.score >= lo && p.score < hi).map(p => T.resolve(B, p)).filter(Boolean).map(o => o.r); res.buckets.push({ score: lo + '–' + Math.min(hi, 100), ...stat(r) }); }
const tr = trades(T.TH); res.trades = stat(tr.map(x => x.r));
for (const y of [...new Set(tr.map(x => year(x.t)))]) res.byYear.push({ year: y, ...stat(tr.filter(x => year(x.t) === y).map(x => x.r)) });
for (const s of [1, -1]) res.bySide.push({ side: s > 0 ? 'long' : 'short', ...stat(tr.filter(x => x.side === s).map(x => x.r)) });
res.th = T.TH; res.last = tr.slice(-8).map(x => ({ t: x.t, side: x.side, score: x.score, r: +x.r.toFixed(2) }));
console.log(JSON.stringify(res, null, 1)); if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(res));
