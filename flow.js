/* Bitcoin Quantum — order flow: resting-liquidity heatmap, walls and when they are pulled.
   Built from the live Crypto.com book (50 levels, every 2 s) and trade tape the app already reads. Design after flowsurface
   (github.com/akenshaw/flowsurface: heatmap + trades + footprint), re-implemented here, not copied (flowsurface is GPL-3.0). */
(function () {
const BQ = window.BQ, U = BQ.U, M = BQ.M, MIN = U.MIN;
const KEEP = 30 * MIN, TICK = 5;                 // keep 30 minutes of book snapshots; prices bucketed to $5
const F = BQ.Flow = { snaps: [], walls: new Map(), events: [], last: 0 };
const bucket = p => Math.round(p / TICK) * TICK;

/* a wall = a $5 bucket holding at least 4× the median bucket size of the visible book and at least 3 BTC */
function wallsOf(bk) {
  const lv = new Map(); for (const [p, q] of bk.bids) { const k = bucket(p); lv.set(k, (lv.get(k) || 0) + q); } const nb = lv.size; for (const [p, q] of bk.asks) { const k = bucket(p); lv.set(k, (lv.get(k) || 0) + q); }
  const sizes = [...lv.values()].sort((a, b) => a - b), med = sizes[sizes.length >> 1] || 0, out = [];
  for (const [k, q] of lv) if (q >= Math.max(3, 4 * med)) out.push({ p: k, q, side: k < bk.mid ? 'bid' : 'ask' });
  return { lv, med, out, nb };
}

function snap() {
  const bk = M.book; if (!bk || bk.t === F.last) return; F.last = bk.t;
  const { lv, med, out } = wallsOf(bk), lo = bk.bids[bk.bids.length - 1][0], hi = bk.asks[bk.asks.length - 1][0];
  F.snaps.push({ t: bk.t, mid: bk.mid, lv, lo, hi }); while (F.snaps.length && F.snaps[0].t < bk.t - KEEP) F.snaps.shift();
  // track walls: new ones start, existing ones update; a wall that vanishes while price never reached it was PULLED
  const seen = new Set();
  for (const w of out) { const key = w.side + w.p, o = F.walls.get(key); seen.add(key); if (o) { o.q = w.q; o.max = Math.max(o.max, w.q); o.lastT = bk.t; } else F.walls.set(key, { ...w, max: w.q, firstT: bk.t, lastT: bk.t }); }
  for (const [key, w] of F.walls) {
    if (seen.has(key)) continue; if (w.p < lo || w.p > hi) { F.walls.delete(key); continue; }                       // scrolled out of the 50-level window: not a signal
    const now = lv.get(w.p) || 0; if (now >= w.max * 0.3) continue;                                                       // still mostly there (just under the wall bar)
    const lowSince = Math.min(...M.trades.filter(x => x.t >= w.firstT).map(x => x.p), bk.mid), highSince = Math.max(...M.trades.filter(x => x.t >= w.firstT).map(x => x.p), bk.mid);
    const traded = w.side === 'bid' ? lowSince <= w.p + TICK : highSince >= w.p - TICK;
    const age = bk.t - w.firstT; F.walls.delete(key);
    if (age < 10000) continue;                                                                                            // flickering quotes under 10 s aren't walls
    const ev = { t: bk.t, side: w.side, p: w.p, max: w.max, left: now, age, kind: traded ? 'filled' : 'pulled', price: bk.mid };
    F.events.unshift(ev); if (F.events.length > 60) F.events.length = 60;
    BQ.Bus && BQ.Bus.emit('flow.wall', { txt: `${w.side === 'bid' ? 'Bid' : 'Ask'} wall ${w.max.toFixed(1)} BTC at $${w.p.toLocaleString()} ${traded ? 'was traded through' : 'was pulled'} after ${Math.round(age / 1000)} s`, kind: ev.kind });
  }
}

F.biggest = () => [...F.walls.values()].sort((a, b) => b.q - a.q);
F.delta = mins => { const bs = BQ.S.m1().slice(-mins); let cum = 0; return bs.map(b => { const d = (b.bv || 0) - (b.sv || 0); cum += d; return { t: b.t, d, cum, bv: b.bv || 0, sv: b.sv || 0 }; }); };

if (BQ.Bus) BQ.Bus.on(e => { if (e.type === 'feed' && e.key === 'book') { try { snap(); } catch (x) { console.warn('[BQ flow]', x); } } });
})();
