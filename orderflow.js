/* Bitcoin Quantum — Order Flow + Spike Guard (owner spec v1, 2026-12-08). Paper only; not financial advice.
   Layers on the Pro Chart (toggles; all off except Absorption and Spike Guard): trade bubbles, absorption markers, key levels
   with confluence scoring, book heatmap, delta strip, spike bands. Works on whichever asset is selected; a layer with no
   data for that asset is greyed out with the reason.
   Spike Guard runs on Bitcoin's 5m/15m predictors: during a spike (a 1-minute range ≥ 3× ATR(1m, 30), or a 3-minute move
   ≥ 4× ATR) and for the window after it, they say STAY OUT and paper trades and Polymarket picks are blocked; the guard
   lifts when a 1-minute range is back under 1.5× ATR. Forecasts are still issued and graded underneath (flag f.spk), so
   the record shows what staying out saved or cost.
   Absorption is chart-only: it is never sent to the paper trader or the Polymarket picks. In the 5-year backtest
   (tools/orderflow_bt.py, kb/orderflow) it had no edge, and the toggle says so. */
(function () {
const BQ = window.BQ, U = BQ.U, MIN = 60000;
const OF = BQ.OF = {};
const LSK = 'bq.of', DEF = { bubbles: false, absorb: true, levels: false, heat: false, delta: false, spike: true, clean: false };
OF.on = (() => { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem(LSK) || '{}')); } catch (e) { return Object.assign({}, DEF); } })();
const save = () => { try { localStorage.setItem(LSK, JSON.stringify(OF.on)); } catch (e) {} };
OF.anyOn = () => !OF.on.clean && Object.keys(DEF).some(k => k !== 'clean' && OF.on[k]);
const A = () => BQ.Asset, isBTC = () => !A() || A().isBTC();
const key = () => isBTC() ? 'BTC' : (A().isStock() ? 'stock-' : '') + A().cur.sym;

/* ---------- data per asset ---------- */
const T = {};                                                 // polled trades for ETH/SOL: key → [{t,p,q,s}]
function trades() { if (isBTC()) return BQ.M.trades || []; return T[key()] || []; }
function bars1m() { const b = isBTC() ? BQ.S.m1() : A().bars('1m'); return (b || []).filter(x => U.fin(x.c) && U.fin(x.h)); }
OF.caps = () => { const a = isBTC() ? { kind: 'crypto', sym: 'BTC' } : A().cur, crypto = a.kind === 'crypto';
  const noT = crypto ? '' : 'No trade-by-trade data for stocks on the free data plans.';
  return { trades: !noT, why: noT, book: isBTC() ? '' : 'Order book walls are tracked for Bitcoin only so far.',
    gamma: 'Options gamma needs Deribit (crypto) or a paid options feed (stocks): no connector reaches them and the page cannot fetch other sites. Levels use stand-ins (marked proxy).',
    liq: 'No liquidation data source is connected.' }; };
async function pollTrades() {
  if (isBTC() || !OF.caps().trades || !(OF.on.bubbles || OF.on.absorb || OF.on.delta) || OF.on.clean) return;
  const mcp = BQ.Feed && BQ.Feed.mcp; if (!mcp || !(BQ.BChart && BQ.BChart.isMounted())) return;
  const k = key(), c = A().cur; try {
    const p = U.payload(await mcp.callTool('Crypto.com', 'get_trades', { instrument_name: c.cdc, count: 150 }, { cache: false }));
    const d = U.find(p, o => Array.isArray(o.data)); if (!d || key() !== k) return;
    const L = T[k] || (T[k] = []), seen = new Set(L.slice(-400).map(x => x.id));
    for (const x of d.data) { const tr = { id: x.trade_id || x.d || (x.timestamp + x.price + x.qty), t: Date.parse(x.timestamp), p: +x.price, q: +x.qty, s: String(x.side).toLowerCase() === 'buy' ? 1 : -1 }; if (U.fin(tr.t) && tr.p > 0 && !seen.has(tr.id)) L.push(tr); }
    L.sort((a, b) => a.t - b.t); const cut = Date.now() - 65 * MIN; while (L.length && L[0].t < cut) L.shift();
  } catch (e) {} }

/* ---------- maths ---------- */
const atrOf = (B, n) => { let a = null; const out = []; for (let i = 0; i < B.length; i++) { const p = i ? B[i - 1].c : B[i].o, tr = Math.max(B[i].h - B[i].l, Math.abs(B[i].h - p), Math.abs(B[i].l - p)); a = a == null ? tr : a + (tr - a) / n; out.push(a); } return out; };
/* Spike Guard on closed 1-minute candles: returns {on, since, lastOn, minutes:[t]} */
OF.spikeOf = B => { const now = U.now(), C = B.filter(b => b.t + MIN <= now); if (C.length < 35) return { on: false, minutes: [], lastOn: 0 };
  const at = atrOf(C, 30); let on = false, since = 0, lastOn = 0; const mins = [];
  for (let i = 31; i < C.length; i++) { const a = at[i - 1], r = C[i].h - C[i].l, m3 = i >= 3 ? Math.abs(C[i].c - C[i - 3].c) : 0;
    if (r >= 3 * a || m3 >= 4 * a) { if (!on) since = C[i].t; on = true; mins.push(C[i].t); } else if (on && r < 1.5 * a) on = false;
    if (on) lastOn = C[i].t + MIN; }
  return { on, since, lastOn, minutes: mins };
};
let BTCSP = { at: 0, v: { on: false, minutes: [], lastOn: 0 } };
OF.btcSpike = () => { const now = U.now(); if (now - BTCSP.at > 10000) { try { BTCSP = { at: now, v: OF.spikeOf((BQ.S.m1() || []).slice(-240)) }; } catch (e) {} } return BTCSP.v; };
/* blocked for this window and the one after: guard on now, or it was on at any point since the start of the previous window */
OF.blocked = (env, t0) => { if (!OF.on.spike) return false; const s = OF.btcSpike(), W = env === '15m' ? 15 * MIN : 5 * MIN; return !!(s.on || (s.lastOn && s.lastOn > (t0 || U.now()) - W)); };

/* volume profile (value area 70%) from 1-minute candles */
OF.profile = B => { if (B.length < 30) return null; const px = B[B.length - 1].c, step = Math.max(px * 0.001, 1e-9), m = new Map();
  for (const b of B) { const k = Math.floor(b.c / step); m.set(k, (m.get(k) || 0) + (b.v || 1)); }
  const L = [...m.entries()].sort((a, b) => b[1] - a[1]), tot = L.reduce((s, x) => s + x[1], 0); let cum = 0; const va = [];
  for (const [k, v] of L) { if (cum >= 0.7 * tot && va.length) break; cum += v; va.push(k); }
  return { poc: (L[0][0] + 0.5) * step, val: Math.min(...va) * step, vah: (Math.max(...va) + 1) * step };
};
const roundStep = p => p >= 20000 ? 1000 : p >= 1000 ? 50 : p >= 100 ? 5 : p >= 10 ? 1 : 0.1;
/* key levels → zones (merged within 0.1%), score = number of distinct sources */
OF.levels = () => { const B = bars1m(); if (B.length < 30) return []; const px = B[B.length - 1].c, src = [];
  const P = OF.profile(B.slice(isBTC() || (A() && !A().isStock()) ? -1440 : -390));
  if (P) src.push({ p: P.vah, s: 'VAH' }, { p: P.val, s: 'VAL' }, { p: P.poc, s: 'POC' });
  const st = roundStep(px), r0 = Math.round(px / st) * st; for (const r of [r0 - st, r0, r0 + st]) src.push({ p: r, s: 'RND' });
  if (isBTC() && BQ.Flow && BQ.Flow.biggest) for (const w of BQ.Flow.biggest().slice(0, 4)) src.push({ p: w.p, s: w.side === 'bid' ? 'BID WALL' : 'ASK WALL', q: w.q });
  src.sort((a, b) => a.p - b.p); const Z = [];
  for (const x of src) { const z = Z[Z.length - 1]; if (z && Math.abs(x.p / z.p - 1) <= 0.001) { z.items.push(x); z.p = z.items.reduce((s, i) => s + i.p, 0) / z.items.length; } else Z.push({ p: x.p, items: [x] }); }
  for (const z of Z) { z.sources = [...new Set(z.items.map(i => i.s.replace(' WALL', ' wall')))]; z.score = z.sources.length; }
  OF.prof = P; return Z.filter(z => Math.abs(z.p / px - 1) < 0.06);
};
/* per-minute buy − sell from trades (Bitcoin: from its own candles' buy/sell volume) */
OF.deltas = () => { if (isBTC()) return (BQ.S.m1() || []).map(b => ({ t: b.t, d: (b.bv || 0) - (b.sv || 0) }));
  const m = new Map(); for (const tr of trades()) { const k = Math.floor(tr.t / MIN) * MIN; m.set(k, (m.get(k) || 0) + tr.s * tr.q); } return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([t, d]) => ({ t, d })); };

/* absorption: a minute of heavy one-sided aggression at a level that price refuses, confirmed by the next minute */
const EV = OF.events = {};
function scanAbsorb() { if (!OF.caps().trades) return; const k = key(), B = bars1m(), now = U.now(), C = B.filter(b => b.t + MIN <= now); if (C.length < 40) return;
  const D = new Map(OF.deltas().map(x => [x.t, x.d])), at = atrOf(C, 14), Z = OF.levels(), L = EV[k] || (EV[k] = []);
  for (let i = Math.max(31, C.length - 6); i < C.length - 1; i++) { const b = C[i], d = D.get(b.t); if (d == null) continue;
    const prev = C.slice(i - 30, i).map(x => Math.abs(D.get(x.t) || 0)).filter(x => x > 0); if (prev.length < 10) continue; const avg = prev.reduce((s, x) => s + x, 0) / prev.length;
    const push = Math.sign(d), mv = (b.c - b.o) * push; if (!(Math.abs(d) >= 2 * avg && mv < 0.15 * at[i])) continue;
    const z = Z.find(z => Math.abs((push > 0 ? b.h : b.l) / z.p - 1) <= 0.001 || Math.abs(b.c / z.p - 1) <= 0.001); if (!z) continue;
    const nx = C[i + 1]; if (!((nx.c - b.c) * -push > 0)) continue;                         // hold-and-reverse confirmation
    if (L.some(e => e.t === b.t)) continue;
    const e = { t: b.t, dir: -push, lvl: z.p, sources: z.sources, score: z.score, px: nx.c, atr: at[i], at: nx.t + MIN, asset: k, vah: OF.prof && OF.prof.vah, val: OF.prof && OF.prof.val };
    L.push(e); if (L.length > 40) L.shift(); OF.log(e);
    BQ.Bus.emit('orderflow', { txt: `${k.replace('stock-', '')} ABSORB ${e.dir > 0 ? '▲' : '▼'} at ${U.usd(z.p, 2)} (${z.sources.join(' + ')})` }); }
}

/* ---------- log for Obsidian: each setup's reaction after 5/15/60 min, and whether the value-area target came before the stop ---------- */
OF.book = { doc: null, loading: false };
async function bookLoad() { if (OF.book.doc || OF.book.loading || !BQ.Store || !BQ.Store.ok) return; OF.book.loading = true; try { OF.book.doc = (await BQ.Store.get('orderflow/log')) || {}; } catch (e) { OF.book.doc = {}; } OF.book.loading = false; OF.book.doc.s = OF.book.doc.s || []; }
OF.log = e => { if (!OF.book.doc) return; const s = OF.book.doc.s; if (s.some(x => x.t === e.t && x.asset === e.asset)) return;
  s.push({ t: e.t, asset: e.asset, dir: e.dir, lvl: e.lvl, sources: e.sources, score: e.score, px: e.px, stop: e.lvl - e.dir * 0.25 * e.atr, tgt: e.dir < 0 ? e.val : e.vah }); if (s.length > 300) s.splice(0, s.length - 300);
  BQ.Store.patch('orderflow/log', {}, { s }); };
function grade() { const d = OF.book.doc; if (!d) return; const B = bars1m(), k = key(); if (B.length < 30) return; let dirty = false;
  for (const e of d.s) { if (e.asset !== k || e.done) continue; const after = B.filter(b => b.t > e.t + MIN);
    for (const [lab, m] of [['r5', 5], ['r15', 15], ['r60', 60]]) if (e[lab] == null) { const b = after[m - 1]; if (b) { e[lab] = +((b.c / e.px - 1) * e.dir * 1e4).toFixed(1); dirty = true; } }
    if (e.hit == null && U.fin(e.tgt) && U.fin(e.stop)) { for (const b of after) { const st = e.dir > 0 ? b.l <= e.stop : b.h >= e.stop, tg = e.dir > 0 ? b.h >= e.tgt : b.l <= e.tgt; if (st || tg) { e.hit = st ? 'stop' : 'target'; dirty = true; break; } } }
    if (e.r60 != null && e.hit != null) e.done = 1; }
  if (dirty) BQ.Store.patch('orderflow/log', {}, { s: d.s }); }

/* ---------- drawing on the Pro Chart (called from its overlay; map gives x(t), y(p)) ---------- */
OF.draw = (g, right, map) => { if (!OF.anyOn()) return; const ph = map.h, xs = map.x, ys = map.y, phone = map.phone, cap = OF.caps(), now = U.now();
  g.save(); g.beginPath(); g.rect(0, 0, right, ph); g.clip();
  if (OF.on.spike) { const s = isBTC() ? OF.btcSpike() : OF.spikeOf(bars1m().slice(-240));             // shaded bands over spike candles
    g.fillStyle = 'rgba(255,90,60,.10)'; let lastX = -99; for (const t of s.minutes) { const x0 = xs(t), x1 = xs(t + MIN); if (x0 == null || x1 == null) continue; g.fillRect(x0, 0, Math.max(2, x1 - x0), ph); if (x0 - lastX > 80) { g.fillStyle = 'rgba(255,140,110,.9)'; g.fillText(phone ? 'SPIKE' : 'Spike, stay out', x0 + 3, ph - 8); g.fillStyle = 'rgba(255,90,60,.10)'; } lastX = x0; }
    if (s.on) { g.fillStyle = 'rgba(255,140,110,.95)'; g.fillText('SPIKE GUARD ON · stay out', 8, ph - 22); } }
  if (OF.on.heat && isBTC() && BQ.Flow && BQ.Flow.snaps) { const S = BQ.Flow.snaps; let mx = 0; const all = []; for (const s of S) for (const q of s.lv.values()) { all.push(q); if (q > mx) mx = q; }
    all.sort((x, y) => x - y); const med = all[all.length >> 1] || 0;                       // only where liquidity piles up (≥ 2× the usual level), faintly
    for (let i = 0; i < S.length; i++) { const s = S[i], x0 = xs(s.t), x1 = i + 1 < S.length ? xs(S[i + 1].t) : right; if (x0 == null) continue;
      for (const [p, q] of s.lv) { const y = ys(p), y2 = ys(p + 5); if (y == null || y2 == null) continue; if (q < 2 * med) continue; const a = Math.min(0.16, 0.16 * Math.sqrt(q / (mx || 1))); if (a < 0.03) continue; g.fillStyle = p < s.mid ? `rgba(32,212,154,${a})` : `rgba(255,77,106,${a})`; g.fillRect(x0, Math.min(y, y2), Math.max(1, (x1 || right) - x0), Math.max(1, Math.abs(y2 - y))); } } }
  if (OF.on.levels) { for (const z of OF.levels()) { const y = ys(z.p); if (y == null) continue; const hot = z.score >= 3;
      g.strokeStyle = hot ? 'rgba(255,176,74,.85)' : 'rgba(255,255,255,.32)'; g.lineWidth = hot ? 1.2 : 1; g.setLineDash(hot ? [] : [4, 4]); g.beginPath(); g.moveTo(0, y); g.lineTo(right, y); g.stroke(); g.setLineDash([]);
      const short = z.sources.map(s => ({ VAH: 'VAH', VAL: 'VAL', POC: 'POC', RND: 'RND', 'BID wall': 'BW', 'ASK wall': 'AW' }[s] || s)).join(' ');
      const lbl = phone ? (hot ? 'CNF' + z.score : short) : (hot ? `CONFLUENCE ×${z.score} · ` : '') + z.sources.join(' + ') + (cap.gamma ? ' (proxy)' : ''), tw = g.measureText(lbl).width + 8;
      g.fillStyle = 'rgba(5,6,10,.7)'; g.fillRect(right - tw - 2, y - 7, tw, 13); g.fillStyle = hot ? '#ffb04a' : 'rgba(230,236,245,.85)'; g.fillText(lbl, right - tw + 2, y + 3); } }
  if (OF.on.bubbles && cap.trades) { const TR = trades(), cut = now - 60 * MIN, sz = TR.filter(t => t.t >= cut).map(t => t.q).sort((a, b) => a - b);
    if (sz.length > 50) { const q99 = sz[Math.floor(sz.length * 0.99)]; for (const tr of TR) { if (tr.t < cut || tr.q < q99) continue; const x = xs(tr.t), y = ys(tr.p); if (x == null || y == null || x > right) continue;
      const r = Math.min(14, 3 + 5 * Math.sqrt(tr.q / q99)); g.strokeStyle = tr.s > 0 ? 'rgba(32,212,154,.55)' : 'rgba(255,77,106,.55)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.stroke(); } } }
  if (OF.on.absorb && cap.trades) for (const e of EV[key()] || []) { const x = xs(e.t + MIN / 2), y = ys(e.lvl); if (x == null || y == null || x > right) continue;
    g.fillStyle = e.dir > 0 ? '#20d49a' : '#ff4d6a'; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 5, y); g.lineTo(x, y + 6); g.lineTo(x - 5, y); g.closePath(); g.fill();
    const prof = OF.prof, tg = e.dir < 0 ? prof && prof.val : prof && prof.vah, st = e.lvl - e.dir * 0.25 * (e.atr || 0);   // exits: value area target, stop past the level
    g.setLineDash([4, 4]); g.lineWidth = 1; for (const [p, col, lb] of [[tg, 'rgba(32,212,154,.7)', 'target'], [st, 'rgba(255,77,106,.7)', 'stop']]) { const yy = U.fin(p) ? ys(p) : null; if (yy == null) continue; g.strokeStyle = col; g.beginPath(); g.moveTo(x, yy); g.lineTo(Math.min(right, x + 140), yy); g.stroke(); if (!phone) { g.fillStyle = col; g.fillText(lb, Math.min(right - 40, x + 144), yy + 3); } } g.setLineDash([]);
    const t = e.dir > 0 ? 'ABSORB ▲' : 'ABSORB ▼'; g.fillStyle = 'rgba(5,6,10,.7)'; g.fillRect(x + 7, y - 6, g.measureText(t).width + 6, 12); g.fillStyle = e.dir > 0 ? '#20d49a' : '#ff4d6a'; g.fillText(t, x + 10, y + 3); }
  if (OF.on.delta && cap.trades) { const D = OF.deltas().slice(-600), bms = map.bms || MIN, agg = new Map();
    for (const x of D) { const k = Math.floor(x.t / bms) * bms; agg.set(k, (agg.get(k) || 0) + x.d); } let mx = 0; for (const v of agg.values()) mx = Math.max(mx, Math.abs(v));
    const base = ph - 14; for (const [t, v] of agg) { const x0 = xs(t), x1 = xs(t + bms); if (x0 == null || x1 == null || x0 > right) continue; const h = 12 * Math.abs(v) / (mx || 1);
      g.fillStyle = v >= 0 ? 'rgba(32,212,154,.7)' : 'rgba(255,77,106,.7)'; g.fillRect(x0 + 1, v >= 0 ? base - h : base, Math.max(1, x1 - x0 - 2), h); } }
  g.restore();
};

/* ---------- the Order Flow button and panel on the Pro Chart ---------- */
const LAYERS = [['bubbles', 'Trade bubbles', 'Largest 1% of trades in the last hour; green buys, red sells.'], ['absorb', 'Absorption', 'Heavy one-sided buying or selling that price refuses at a level, confirmed by the next minute. Chart only.'],
  ['levels', 'Key levels', 'Value area, point of control, round numbers and book walls; 3+ sources stacked = CONFLUENCE.'], ['heat', 'Book heatmap', 'Resting bids (green) and asks (red) over the last 30 minutes.'],
  ['delta', 'Delta strip', 'Buy minus sell volume under the candles.'], ['spike', 'Spike Guard', 'Shades spike candles; on Bitcoin, 5m/15m calls say STAY OUT and picks are blocked.']];
OF.mountUI = (root, redraw) => { const bar = root.querySelector('#bk-indbtn'); if (!bar || root.querySelector('#bk-ofbtn')) return;
  const btn = document.createElement('button'); btn.className = 'tb'; btn.id = 'bk-ofbtn'; btn.textContent = 'Order Flow'; bar.after(btn);
  const P = document.createElement('div'); P.id = 'bk-ofp'; P.className = 'ofp'; P.hidden = true; root.querySelector('.chartbar').appendChild(P);
  const KB = () => OF.kb || {};
  const render = () => { const cap = OF.caps(), k = KB();
    const grey = id => (['bubbles', 'absorb', 'delta'].includes(id) && !cap.trades) ? cap.why : id === 'heat' && cap.book ? cap.book : '';
    P.innerHTML = `<div class="ofh"><b>Order Flow</b><span>${esc2(isBTC() ? 'BTC' : A().cur.sym)}</span><button type="button" data-of="clean" class="${OF.on.clean ? 'on' : ''}">${OF.on.clean ? 'Show order flow' : 'Clean view'}</button><button type="button" data-of="x" aria-label="Close">✕</button></div>` +
      LAYERS.map(([id, name, what]) => { const g = grey(id), stat = id === 'absorb' && k.absorb ? `Backtest: ${k.absorb}` : id === 'spike' && k.spike ? `Backtest: ${k.spike}` : '';
        return `<label class="ofr${g ? ' off' : ''}"><input type="checkbox" data-of="${id}" ${OF.on[id] && !g ? 'checked' : ''} ${g ? 'disabled' : ''}><span><b>${name}</b><small>${esc2(g || what)}</small>${stat ? `<em>${esc2(stat)}</em>` : ''}</span></label>`; }).join('') +
      `<p class="ofn">Levels: ${esc2(cap.gamma)} ${esc2(cap.liq)}</p>`; };
  const esc2 = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  btn.onclick = () => { P.hidden = !P.hidden; if (!P.hidden) render(); };
  P.addEventListener('click', e => { const b = e.target.closest('button[data-of]'); if (!b) return; if (b.dataset.of === 'x') P.hidden = true; else { OF.on.clean = !OF.on.clean; save(); render(); redraw(); } btn.classList.toggle('on', OF.anyOn()); });
  P.addEventListener('change', e => { const i = e.target.closest('input[data-of]'); if (!i) return; OF.on[i.dataset.of] = i.checked; if (i.checked) OF.on.clean = false; save(); render(); redraw(); btn.classList.toggle('on', OF.anyOn()); });
  btn.classList.toggle('on', OF.anyOn()); OF.redraw = redraw;
};

/* ---------- background ---------- */
let tickN = 0;
async function tick() { tickN++; await bookLoad();
  if (!OF.kb && BQ.Store && BQ.Store.ok && tickN % 5 === 1) { try { const d = await BQ.Store.get('kb/orderflow'); if (d && d.absorb) OF.kb = d; } catch (e) {} }
  await pollTrades(); try { scanAbsorb(); grade(); } catch (e) { console.warn('[BQ orderflow]', e); }
  if (OF.redraw && BQ.BChart && BQ.BChart.isMounted() && OF.anyOn()) OF.redraw(); }
setInterval(() => { tick().catch(() => {}); }, 4000);

/* ---------- Obsidian notes ---------- */
const iso = t => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
OF.notes = () => { const notes = {}, d = OF.book.doc; if (!d || !d.s) return notes; const S = d.s, done = S.filter(e => e.r15 != null);
  for (const e of S.slice(-60)) { const sym = e.asset.replace('stock-', ''), name = `Performance/Order Flow - ${sym} ${iso(e.t).replace(':', '.').replace(' UTC', '')}`;
    notes[name + '.md'] = `---\ntags: [orderflow, absorption, ${sym.toLowerCase()}]\nasset: ${sym}\nscore: ${e.score}\n---\n# Absorption ${e.dir > 0 ? '▲ (selling absorbed → up)' : '▼ (buying absorbed → down)'} · ${sym} · ${iso(e.t)}\n\n- Level: ${e.lvl.toFixed(2)} (${e.sources.join(' + ')}, score ${e.score}${e.score >= 3 ? ', CONFLUENCE' : ''})${e.sources.some(s => /RND|VA|POC/.test(s)) ? ' · stand-in levels, not options gamma (proxy)' : ''}\n- Price at confirmation: ${e.px.toFixed(2)}\n- Reaction (bp in the called direction): 5 min ${e.r5 ?? 'pending'} · 15 min ${e.r15 ?? 'pending'} · 60 min ${e.r60 ?? 'pending'}\n- Value-area target (${U.fin(e.tgt) ? e.tgt.toFixed(2) : '—'}) before the stop (${e.stop.toFixed(2)}): ${e.hit || 'pending'}\n\nChart-only signal: never sent to the paper trader or Polymarket picks. 5-year backtest: no edge (see [[Research Findings]]). Roll-up: [[Performance/Order Flow Weekly]].\n`; }
  const by = {}; for (const e of done) for (const s of e.sources) { const b = by[s] || (by[s] = [0, 0, 0]); b[0]++; if (e.r15 > 0) b[1]++; if (e.hit === 'target') b[2]++; }
  const dir = [1, -1].map(v => { const x = done.filter(e => e.dir === v); return [v, x.length, x.filter(e => e.r15 > 0).length]; });
  notes['Performance/Order Flow Weekly.md'] = `---\ntags: [orderflow, review]\n---\n# Order flow roll-up\n\n${done.length} absorption setups graded so far (all assets). Small samples: treat as notes, not findings, until 30+ per row.\n\n## Which level types held (price went the called way 15 min later)\n| Level source | Setups | Held 15 min | Hit value-area target before stop |\n|---|---|---|---|\n${Object.entries(by).map(([s, b]) => `| ${s} | ${b[0]} | ${b[1]} (${Math.round(100 * b[1] / b[0])}%) | ${b[2]} |`).join('\n') || '| — | 0 | — | — |'}\n\n## Which way absorption was right\n${dir.map(([v, n, r]) => `- ${v > 0 ? 'Selling absorbed → UP' : 'Buying absorbed → DOWN'}: ${n ? `${r} of ${n} (${Math.round(100 * r / n)}%)` : 'none yet'}`).join('\n')}\n\nSee [[Research Findings]] · [[Performance/Spike Guard]]\n`;
  const L = BQ.Ledger && BQ.Ledger.rows, cfg = (BQ.cfg && BQ.cfg.paper) || {}, sk = [];
  for (const env of ['5m', '15m']) for (const f of (L && L[env] || new Map()).values()) if (f.spk && f.st === 'done' && (f.o === 0 || f.o === 2) && f.p) { const edge = f.p[0] - f.p[2]; sk.push({ env, t: f.t0, call: edge > 0 ? 'UP' : 'DOWN', right: (edge > 0) === (f.o === 0), taken: Math.abs(edge) >= (cfg[env] || { edge: 0.06 }).edge && f.cf >= (cfg[env] || { conf: 40 }).conf }); }
  const tk = sk.filter(x => x.taken);
  notes['Performance/Spike Guard.md'] = `---\ntags: [orderflow, spike-guard]\n---\n# Spike Guard\n\nDuring a spike (1-minute range ≥ 3× ATR, or a 3-minute move ≥ 4× ATR) and the window after, Bitcoin's 5m/15m calls say STAY OUT and paper trades and Polymarket picks are blocked. The forecasts still run underneath so we can see what staying out saved.\n\n- Guarded windows graded: ${sk.length}. Calls the bot would have made in them: ${tk.length}, right ${tk.filter(x => x.right).length}${tk.length ? ` (${Math.round(100 * tk.filter(x => x.right).length / tk.length)}%)` : ''}.\n- Staying out saves money when those calls are right less than the Polymarket price paid (about 53% at $0.53).\n- 5-year backtest: during spikes the fast-RSI fade fell from 53.3% to 52.2% right on 5m (below break-even), and was unchanged on 15m (53.7% vs 53.5%).\n\n## Recent guarded windows\n| Time | Market | Would have called | Right? |\n|---|---|---|---|\n${sk.slice(-25).reverse().map(x => `| ${iso(x.t)} | ${x.env} | ${x.call}${x.taken ? '' : ' (no call)'} | ${x.right ? 'yes' : 'no'} |`).join('\n') || '| — | — | — | — |'}\n`;
  return notes; };
})();
