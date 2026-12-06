/* Bitcoin Quantum — Smart Money Concepts, ported line by line from joshyattridge/smart-money-concepts
   (smartmoneyconcepts/smc.py, MIT License, Copyright (c) 2020 NeuralNine). Input: candles {t, o, h, l, c, v}, oldest first.
   Two deliberate differences, both to avoid hindsight in a live chart:
   - The Python version forces an extra swing on the very last candle (it repaints); that is left out.
   - Every swing is stamped with `known`: the index of the candle on which it could first be confirmed (n candles later),
     and every BOS/CHoCH, order block and sweep is only reported from the candle that confirmed it. */
(function () {
const SMC = (window.BQ || window).SMC = {};

/* Fair value gaps: bullish if the candle before's high < the candle after's low on an up candle (and the mirror). */
SMC.fvg = (B, join = false) => {
  const n = B.length, out = [];
  for (let i = 1; i < n - 1; i++) {
    const up = B[i].c > B[i].o, dn = B[i].c < B[i].o;
    if (up && B[i - 1].h < B[i + 1].l) out.push({ i, dir: 1, top: B[i + 1].l, bottom: B[i - 1].h, known: i + 1 });
    else if (dn && B[i - 1].l > B[i + 1].h) out.push({ i, dir: -1, top: B[i - 1].l, bottom: B[i + 1].h, known: i + 1 });
  }
  if (join) for (let k = 0; k + 1 < out.length; k++) { const a = out[k], b = out[k + 1]; if (b.i === a.i + 1 && b.dir === a.dir) { b.top = Math.max(a.top, b.top); b.bottom = Math.min(a.bottom, b.bottom); a.dead = 1; } }
  const res = out.filter(g => !g.dead);
  for (const g of res) { g.mit = 0; for (let j = g.i + 2; j < n; j++) if (g.dir === 1 ? B[j].l <= g.top : B[j].h >= g.bottom) { g.mit = j; break; } }
  return res;
};

/* Swing highs/lows: high is the highest of the `len` candles before and after (Python: high == high.shift(-len).rolling(2len).max()). */
SMC.swings = (B, len = 50) => {
  const n = B.length, hl = new Array(n).fill(0), L = len * 2;
  for (let i = 0; i < n; i++) {
    const a = i + len - L + 1, b = i + len; if (a < 0 || b >= n) continue;               // window [i-len+1, i+len] fully inside the data
    let mx = -Infinity, mn = Infinity; for (let k = a; k <= b; k++) { if (B[k].h > mx) mx = B[k].h; if (B[k].l < mn) mn = B[k].l; }
    if (B[i].h === mx) hl[i] = 1; else if (B[i].l === mn) hl[i] = -1;
  }
  for (;;) {                                                                               // keep only alternating highs and lows (the higher high / lower low wins)
    const pos = []; for (let i = 0; i < n; i++) if (hl[i]) pos.push(i); if (pos.length < 2) break;
    const rm = new Array(pos.length).fill(false);
    for (let k = 0; k + 1 < pos.length; k++) { const c = hl[pos[k]], d = hl[pos[k + 1]];
      if (c === 1 && d === 1) { if (B[pos[k]].h < B[pos[k + 1]].h) rm[k] = true; else rm[k + 1] = true; }
      if (c === -1 && d === -1) { if (B[pos[k]].l > B[pos[k + 1]].l) rm[k] = true; else rm[k + 1] = true; } }
    if (!rm.some(Boolean)) break; pos.forEach((p, k) => { if (rm[k]) hl[p] = 0; });
  }
  const out = []; for (let i = 0; i < n; i++) if (hl[i]) out.push({ i, hl: hl[i], level: hl[i] === 1 ? B[i].h : B[i].l, known: i + len });
  return out;
};

/* BOS / CHoCH from the last four swings; kept only if a later close breaks the level (Python close_break=True). */
SMC.bosChoch = (B, S) => {
  const n = B.length, ev = new Map(), lv = [], hs = [], last = [];
  for (const s of S) {
    lv.push(s.level); hs.push(s.hl);
    if (lv.length >= 4) {
      const [a, b, c, d] = lv.slice(-4), seq = hs.slice(-4).join(','), at = last[last.length - 2]; let bos = 0, ch = 0;
      if (seq === '-1,1,-1,1' && a < c && c < b && b < d) bos = 1;
      if (seq === '1,-1,1,-1' && a > c && c > b && b > d) bos = -1;
      if (seq === '-1,1,-1,1' && d > b && b > a && a > c) ch = 1;
      if (seq === '1,-1,1,-1' && d < b && b < a && a < c) ch = -1;
      if (bos || ch) ev.set(at, { i: at, bos, choch: ch, level: b, known: s.known }); else ev.delete(at);
    }
    last.push(s.i);
  }
  const list = [...ev.values()].sort((x, y) => x.i - y.i);
  for (const e of list) { e.broken = 0; const up = e.bos === 1 || e.choch === 1; for (let j = e.i + 2; j < n; j++) if (up ? B[j].c > e.level : B[j].c < e.level) { e.broken = j; break; }
    if (e.broken) for (const k of list) if (k.i < e.i && k.broken >= e.broken) k.dead = 1; }
  return list.filter(e => !e.dead && e.broken).map(e => ({ ...e, known: Math.max(e.known, e.broken) }));
};

/* Order blocks: when a close crosses the last swing high, the lowest candle since that swing is the bullish block (mirror for bearish). */
SMC.ob = (B, S, closeMit = false) => {
  const n = B.length, out = [], highs = S.filter(s => s.hl === 1), lows = S.filter(s => s.hl === -1), crossed = new Set();
  const lastBefore = (arr, i) => { let r = null; for (const s of arr) { if (s.i < i) r = s; else break; } return r; };
  for (const side of [1, -1]) {
    const act = []; const sw = side === 1 ? highs : lows;
    for (let i = 0; i < n; i++) {
      for (const o of act.slice()) {
        if (o.breaker) { if (side === 1 ? B[i].h > o.top : B[i].l < o.bottom) { o.dead = 1; act.splice(act.indexOf(o), 1); } }
        else if (side === 1 ? (closeMit ? Math.min(B[i].o, B[i].c) : B[i].l) < o.bottom : (closeMit ? Math.max(B[i].o, B[i].c) : B[i].h) > o.top) { o.breaker = true; o.mit = side === 1 ? i - 1 : i; }
      }
      const s = lastBefore(sw, i); if (!s || crossed.has(s.i)) continue;
      if (side === 1 ? B[i].c > B[s.i].h : B[i].c < B[s.i].l) {
        crossed.add(s.i); let k = i - 1;
        if (i - s.i > 1) { let best = side === 1 ? Infinity : -Infinity; for (let j = s.i + 1; j < i; j++) { const v = side === 1 ? B[j].l : B[j].h; if (side === 1 ? v <= best : v >= best) { best = v; k = j; } } }
        const v0 = B[i].v || 0, v1 = i >= 1 ? B[i - 1].v || 0 : 0, v2 = i >= 2 ? B[i - 2].v || 0 : 0, hiV = side === 1 ? v0 + v1 : v2, loV = side === 1 ? v2 : v0 + v1, mx = Math.max(hiV, loV);
        const o = { i: k, dir: side, top: side === 1 ? B[k].h : B[k].h, bottom: side === 1 ? B[k].l : B[k].l, vol: v0 + v1 + v2, pct: mx ? Math.min(hiV, loV) / mx * 100 : 100, known: Math.max(i, s.known), mit: 0, breaker: false };
        if (i - s.i <= 1) { o.top = side === 1 ? B[i - 1].l : B[i - 1].h; o.bottom = side === 1 ? B[i - 1].h : B[i - 1].l; if (o.top < o.bottom) [o.top, o.bottom] = [o.bottom, o.top]; }
        out.push(o); act.push(o);
      }
    }
  }
  return out.filter(o => !o.dead).sort((a, b) => a.i - b.i);
};

/* Liquidity: two or more swing highs (or lows) within range_percent of the whole range; swept when price runs past the band. */
SMC.liquidity = (B, S, rangePct = 0.01) => {
  const n = B.length; let hi = -Infinity, lo = Infinity; for (const b of B) { if (b.h > hi) hi = b.h; if (b.l < lo) lo = b.l; }
  const pip = (hi - lo) * rangePct, used = new Set(), out = [];
  for (const side of [1, -1]) {
    const cand = S.filter(s => s.hl === side);
    for (const s of cand) {
      if (used.has(s.i)) continue; const r0 = s.level - pip, r1 = s.level + pip, grp = [s.level]; let end = s.i, swept = 0;
      for (let j = s.i + 1; j < n; j++) if (side === 1 ? B[j].h >= r1 : B[j].l <= r0) { swept = j; break; }
      for (const t of cand) { if (t.i <= s.i) continue; if (swept && t.i >= swept) break; if (!used.has(t.i) && t.level >= r0 && t.level <= r1) { grp.push(t.level); end = t.i; used.add(t.i); } }
      if (grp.length > 1) out.push({ i: s.i, dir: side, level: grp.reduce((x, y) => x + y, 0) / grp.length, end, swept, known: Math.max(...cand.filter(t => t.i <= end).map(t => t.known)) });
    }
  }
  return out.sort((a, b) => a.i - b.i);
};

/* Everything for one set of candles, plus a signal log stamped at the candle each signal became known. */
SMC.read = (B, len) => {
  const S = SMC.swings(B, len), bc = SMC.bosChoch(B, S), ob = SMC.ob(B, S), fvg = SMC.fvg(B), liq = SMC.liquidity(B, S), log = [];
  for (const e of bc) log.push({ k: e.known, kind: e.choch ? 'CHoCH' : 'BOS', dir: e.choch || e.bos, level: e.level });
  for (const o of ob) log.push({ k: o.known, kind: 'Order block', dir: o.dir, level: (o.top + o.bottom) / 2 });
  for (const q of liq) if (q.swept) log.push({ k: q.swept, kind: 'Liquidity sweep', dir: -q.dir, level: q.level });
  log.sort((a, b) => b.k - a.k);
  return { swings: S, bc, ob, fvg, liq, log };
};
})();
