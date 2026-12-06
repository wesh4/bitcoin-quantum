// Calibration check of paths.js on hourly candles: node tools/paths_bt.js candles.json [out.json]
// Every 24h: build the fan from the 300 hours before, then see where the real price landed at +24h and +48h.
global.window = { BQ: {} }; global.BQ = window.BQ; require('../paths.js');
const fs = require('fs'), B = JSON.parse(fs.readFileSync(process.argv[2])).map(r => ({ t: r[0], c: r[4] })), P = BQ.Paths;
const res = { from: B[301].t, to: B[B.length - 1].t, horizons: [] }, acc = { 24: [], 48: [] };
for (let i = 301; i + 48 < B.length; i += 24) { const S = P.sim(B.slice(0, i + 1), { N: 500 });
  for (const h of [24, 48]) { const v = S.paths.map(p => p[h]), x = B[i + h].c; acc[h].push({ pit: v.filter(y => y < x).length / v.length, y: new Date(B[i].t).getUTCFullYear() }); } }
for (const h of [24, 48]) { const a = acc[h], n = a.length, inb = (lo, hi) => a.filter(z => z.pit >= lo && z.pit <= hi).length / n, hist = Array(10).fill(0); a.forEach(z => hist[Math.min(9, Math.floor(z.pit * 10))]++);
  const years = [...new Set(a.map(z => z.y))].map(y => { const b = a.filter(z => z.y === y); return { year: y, n: b.length, in90: +(b.filter(z => z.pit >= 0.05 && z.pit <= 0.95).length / b.length).toFixed(3) }; });
  res.horizons.push({ h, n, in90: +inb(0.05, 0.95).toFixed(3), in50: +inb(0.25, 0.75).toFixed(3), above: +(a.filter(z => z.pit > 0.5).length / n).toFixed(3), hist: hist.map(x => +(x / n).toFixed(3)), years }); }
console.log(JSON.stringify(res)); if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(res));
