/* Bitcoin Quantum — Pro Chart: a TradingView-style candlestick chart on the live Crypto.com data, with an indicator menu.
   Canvas 2D, no outside libraries. Pan, zoom, crosshair, overlays and stacked indicator panes; settings saved on this device. */
(() => {
'use strict';
const BQ = window.BQ, Q = BQ.Q, U = BQ.U, S = BQ.S, M = BQ.M;
const fin = Number.isFinite, cl = (v, a, b) => Math.max(a, Math.min(b, v));
const TFS = ['1m', '5m', '15m', '30m', '1h', '4h', '1D'];
const DEF = {
  tf: '5m', type: 'candles', vol: true,
  ov: { ema1: { on: true, n: 9, col: '#f5c542' }, ema2: { on: true, n: 21, col: '#a78bfa' }, ema3: { on: false, n: 50, col: '#27d3f5' }, ema4: { on: false, n: 200, col: '#ff9f43' },
    sma1: { on: false, n: 50, col: '#e8eef5' }, sma2: { on: false, n: 200, col: '#ff7ab6' }, bb: { on: false, n: 20, k: 2, col: '#7c9cff' }, kc: { on: false, n: 20, m: 1.5, col: '#3ee0c8' }, vwap: { on: true, col: '#ff9f43' } },
  panes: { rsi: { on: true, n: 14 }, macd: { on: true, f: 12, s: 26, g: 9 }, stoch: { on: false, n: 14 }, atr: { on: false, n: 14 }, adx: { on: false, n: 14 }, obv: { on: false } },
};
const NAMES = { ema1: 'EMA', ema2: 'EMA', ema3: 'EMA', ema4: 'EMA', sma1: 'SMA', sma2: 'SMA', bb: 'Bollinger Bands', kc: 'Keltner Channel', vwap: 'VWAP (UTC day)', rsi: 'RSI', macd: 'MACD', stoch: 'Stoch RSI', atr: 'ATR', adx: 'ADX / DMI', obv: 'On-Balance Volume' };
const clone = o => JSON.parse(JSON.stringify(o));
function merge(a, b) { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else if (k in a) a[k] = b[k]; } return a; }
let st = clone(DEF); try { const s = JSON.parse(localStorage.getItem('bq.tv') || 'null'); if (s) merge(st, s); } catch (e) { /* storage unavailable */ }
const save = () => { try { localStorage.setItem('bq.tv', JSON.stringify(st)); } catch (e) { /* ignore */ } };

const T = BQ.TV = { st, NAMES, TFS, DEF };
let cv = null, g = null, stage = null, ro = null, timer = 0, raf = 0, W = 0, H = 0, dpr = 1, dirty = true;
const view = { n: 80, off: 0 }; // bars visible, bars scrolled back from the newest
let cross = null; // { x, y } in css px
let calc = { key: '', bars: [] };

/* ---------- data and indicators ---------- */
function heikin(b) { const o = []; for (let i = 0; i < b.length; i++) { const x = b[i], c = (x.o + x.h + x.l + x.c) / 4, op = i ? (o[i - 1].o + o[i - 1].c) / 2 : (x.o + x.c) / 2; o.push({ t: x.t, o: op, h: Math.max(x.h, op, c), l: Math.min(x.l, op, c), c, v: x.v }); } return o; }
function compute() {
  const raw = S.bars(st.tf) || [], last = raw[raw.length - 1], key = st.tf + '|' + raw.length + '|' + (last ? last.t + ':' + last.c + ':' + last.v : '') + '|' + JSON.stringify(st);
  if (key === calc.key) return calc; const b = raw.filter(x => fin(x.o) && fin(x.c) && fin(x.h) && fin(x.l)), c = b.map(x => x.c), O = {}, P = {};
  const ov = st.ov;
  for (const k of ['ema1', 'ema2', 'ema3', 'ema4']) if (ov[k].on) { const e = Q.ema(c, ov[k].n); O[k] = e.map((v, i) => (i < ov[k].n - 1 ? NaN : v)); }
  for (const k of ['sma1', 'sma2']) if (ov[k].on) O[k] = Q.sma(c, ov[k].n);
  if (ov.bb.on) O.bb = Q.boll(c, ov.bb.n, ov.bb.k);
  if (ov.kc.on && b.length > ov.kc.n) O.kc = Q.keltner(b, ov.kc.n, 10, ov.kc.m);
  if (ov.vwap.on) { const out = new Array(b.length).fill(NaN), sd = out.slice(); let day = -1, from = 0; for (let i = 0; i < b.length; i++) { const d = Math.floor(b[i].t / U.DAY); if (d !== day) { day = d; from = i; } } // compute per UTC day
    day = -1; let pv = 0, v = 0, p2 = 0; for (let i = 0; i < b.length; i++) { const d = Math.floor(b[i].t / U.DAY); if (d !== day) { day = d; pv = v = p2 = 0; } const x = b[i], tp = (x.h + x.l + x.c) / 3, vol = x.v || 0; pv += tp * vol; v += vol; p2 += tp * tp * vol; out[i] = v > 0 ? pv / v : tp; sd[i] = v > 0 ? Math.sqrt(Math.max(0, p2 / v - out[i] * out[i])) : 0; }
    O.vwap = { w: out, sd }; void from; }
  const pn = st.panes;
  if (pn.rsi.on) P.rsi = Q.rsi(c, pn.rsi.n);
  if (pn.macd.on) P.macd = Q.macd(c, pn.macd.f, pn.macd.s, pn.macd.g);
  if (pn.stoch.on) P.stoch = Q.stochRsi(c, pn.stoch.n, pn.stoch.n, 3, 3);
  if (pn.atr.on) { const a = Q.atr(b, pn.atr.n); P.atr = a.map((v, i) => (i < pn.atr.n ? NaN : v)); }
  if (pn.adx.on) P.adx = Q.adx(b, pn.adx.n);
  if (pn.obv.on) P.obv = Q.obv(b);
  calc = { key, bars: st.type === 'heikin' ? heikin(b) : b, raw: b, O, P }; return calc;
}

/* ---------- drawing ---------- */
const COL = { up: '#20d49a', dn: '#ff4d6a', grid: 'rgba(255,255,255,0.05)', ax: '#8a94a6', ink: '#e8eef5', bg: '#05070a', cross: 'rgba(232,238,245,0.45)' };
const AXW = 78, AXH = 22;
const fp = v => { if (!fin(v)) return '—'; const a = Math.abs(v); if (a < 1e-9) return '0'; return a >= 1000 ? v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : a >= 1 ? v.toFixed(2) : v.toFixed(4); };
const fk = v => { if (!fin(v)) return '—'; const a = Math.abs(v); return a >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : a >= 1e3 ? (v / 1e3).toFixed(1) + 'K' : v.toFixed(a >= 10 ? 1 : 2); };
function niceStep(range, target) { const raw = range / Math.max(1, target), p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; }
function line(xs, ys, col, w, dash) { g.beginPath(); let on = false; for (let i = 0; i < xs.length; i++) { const y = ys[i]; if (!fin(y)) { on = false; continue; } if (!on) { g.moveTo(xs[i], y); on = true; } else g.lineTo(xs[i], y); } g.strokeStyle = col; g.lineWidth = w || 1.4; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); }
function txt(t, x, y, col, align, size, weight) { g.font = `${weight || 500} ${size || 11}px "IBM Plex Mono",monospace`; g.fillStyle = col; g.textAlign = align || 'left'; g.textBaseline = 'middle'; g.fillText(t, x, y); }
function tag(t, x, y, bg, col) { g.font = '600 11px "IBM Plex Mono",monospace'; const w = g.measureText(t).width + 10; g.fillStyle = bg; g.fillRect(x, y - 9, w, 18); txt(t, x + 5, y, col || '#05070a', 'left', 11, 600); }

function draw() {
  dirty = false; if (!g) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = COL.bg; g.fillRect(0, 0, W, H);
  const d = compute(), b = d.bars, N = b.length;
  if (N < 2) { txt('Waiting for candles from Crypto.com…', W / 2, H / 2, COL.ax, 'center', 13); return; }
  const panes = ['rsi', 'macd', 'stoch', 'atr', 'adx', 'obv'].filter(k => st.panes[k].on && d.P[k]);
  const plotW = W - AXW, subH = panes.length ? Math.max(64, Math.min(120, (H - AXH) * 0.17)) : 0, mainH = H - AXH - subH * panes.length;
  view.n = cl(view.n, 12, Math.max(12, N + 20)); view.off = cl(view.off, -Math.floor(view.n * 0.6), Math.max(0, N - 8));
  const bw = plotW / view.n, right = N - 1 - view.off, X = i => plotW - (right - i + 0.5) * bw;
  const i0 = Math.max(0, Math.floor(right - view.n) - 1), i1 = Math.min(N - 1, Math.ceil(right) + 1), idx = []; for (let i = i0; i <= i1; i++) idx.push(i);
  const xs = idx.map(X);
  // crosshair index
  let ci = cross ? Math.round(right - (plotW - cross.x) / bw + 0.5) : -1; ci = cross ? cl(ci, 0, N - 1) : N - 1;
  // main pane scale
  let lo = Infinity, hi = -Infinity; for (const i of idx) { lo = Math.min(lo, b[i].l); hi = Math.max(hi, b[i].h); }
  const ovs = d.O; const incl = a => { for (const i of idx) { const v = a[i]; if (fin(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } } };
  if (ovs.bb) { incl(ovs.bb.up); incl(ovs.bb.lo); } if (ovs.kc) { incl(ovs.kc.up); incl(ovs.kc.lo); }
  for (const k of ['ema1', 'ema2', 'ema3', 'ema4', 'sma1', 'sma2']) if (ovs[k]) incl(ovs[k]); if (ovs.vwap) incl(ovs.vwap.w);
  if (!(hi > lo)) { hi = lo + 1; } const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
  const Y = v => 8 + (1 - (v - lo) / (hi - lo)) * (mainH - 16);
  // grid & price axis
  const stp = niceStep(hi - lo, mainH / 48); g.strokeStyle = COL.grid; g.lineWidth = 1;
  for (let v = Math.ceil(lo / stp) * stp; v <= hi; v += stp) { const y = Math.round(Y(v)) + 0.5; g.beginPath(); g.moveTo(0, y); g.lineTo(plotW, y); g.stroke(); txt(stp >= 1 ? Math.round(v).toLocaleString('en-US') : fp(v), plotW + 6, y, COL.ax, 'left', 10.5); }
  // time grid
  const tfm = S.TFMIN[st.tf] * U.MIN, every = Math.max(1, Math.round(90 / bw));
  for (const i of idx) if (i % every === 0) { const x = Math.round(X(i)) + 0.5; g.strokeStyle = COL.grid; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H - AXH); g.stroke(); const t = b[i].t; txt(tfm >= U.DAY ? U.date(t) : (U.hm(t) === '00:00' ? U.date(t) : U.hm(t)), x, H - AXH / 2, COL.ax, 'center', 10.5); }
  g.save(); g.beginPath(); g.rect(0, 0, plotW, mainH); g.clip();
  // volume
  if (st.vol) { let vmax = 0; for (const i of idx) vmax = Math.max(vmax, d.raw[i].v || 0); if (vmax > 0) for (let k = 0; k < idx.length; k++) { const i = idx[k], v = d.raw[i].v || 0, h = v / vmax * mainH * 0.18; g.fillStyle = b[i].c >= b[i].o ? 'rgba(32,212,154,0.22)' : 'rgba(255,77,106,0.22)'; g.fillRect(xs[k] - bw * 0.35, mainH - h, Math.max(1, bw * 0.7), h); } }
  // bands
  const band = (up, dn, col) => { g.beginPath(); let s = false; for (let k = 0; k < idx.length; k++) { const v = up[idx[k]]; if (!fin(v)) continue; s ? g.lineTo(xs[k], Y(v)) : (g.moveTo(xs[k], Y(v)), s = true); } for (let k = idx.length - 1; k >= 0; k--) { const v = dn[idx[k]]; if (fin(v)) g.lineTo(xs[k], Y(v)); } g.closePath(); g.fillStyle = col; g.fill(); };
  if (ovs.bb) { band(ovs.bb.up, ovs.bb.lo, 'rgba(124,156,255,0.07)'); line(xs, idx.map(i => Y(ovs.bb.up[i])), st.ov.bb.col, 1); line(xs, idx.map(i => Y(ovs.bb.lo[i])), st.ov.bb.col, 1); line(xs, idx.map(i => Y(ovs.bb.mid[i])), st.ov.bb.col, 1, [4, 4]); }
  if (ovs.kc) { band(ovs.kc.up, ovs.kc.lo, 'rgba(62,224,200,0.06)'); line(xs, idx.map(i => Y(ovs.kc.up[i])), st.ov.kc.col, 1); line(xs, idx.map(i => Y(ovs.kc.lo[i])), st.ov.kc.col, 1); }
  // candles / line
  if (st.type === 'line') line(xs, idx.map(i => Y(b[i].c)), '#27d3f5', 1.8);
  else for (let k = 0; k < idx.length; k++) { const x = b[idx[k]], up = x.c >= x.o, col = up ? COL.up : COL.dn, cx = Math.round(xs[k]) + 0.5; g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, Y(x.h)); g.lineTo(cx, Y(x.l)); g.stroke(); const y0 = Y(Math.max(x.o, x.c)), y1 = Y(Math.min(x.o, x.c)), w = Math.max(1, bw * 0.68); g.fillStyle = col; g.fillRect(cx - w / 2, y0, w, Math.max(1, y1 - y0)); }
  for (const k of ['ema1', 'ema2', 'ema3', 'ema4', 'sma1', 'sma2']) if (ovs[k]) line(xs, idx.map(i => Y(ovs[k][i])), st.ov[k].col, 1.5);
  if (ovs.vwap) { line(xs, idx.map(i => Y(ovs.vwap.w[i])), st.ov.vwap.col, 1.6); line(xs, idx.map(i => Y(ovs.vwap.w[i] + ovs.vwap.sd[i])), 'rgba(255,159,67,0.45)', 1, [3, 4]); line(xs, idx.map(i => Y(ovs.vwap.w[i] - ovs.vwap.sd[i])), 'rgba(255,159,67,0.45)', 1, [3, 4]); }
  g.restore();
  // last price line
  const lastC = b[N - 1].c, ly = Y(lastC), lc = b[N - 1].c >= b[N - 1].o ? COL.up : COL.dn;
  if (ly > 0 && ly < mainH) { g.setLineDash([2, 3]); g.strokeStyle = lc; g.beginPath(); g.moveTo(0, ly); g.lineTo(plotW, ly); g.stroke(); g.setLineDash([]); tag(fp(lastC), plotW + 1, ly, lc); }
  // legend
  const x0 = b[ci], ch = ci > 0 ? x0.c / b[ci - 1].c - 1 : NaN, lcol = x0.c >= x0.o ? COL.up : COL.dn;
  let lx = 8, ly2 = 14; const put = (t, col, w) => { g.font = `${w || 500} 11.5px "IBM Plex Mono",monospace`; const tw = g.measureText(t).width; if (lx + tw > plotW - 8) { lx = 8; ly2 += 16; } txt(t, lx, ly2, col, 'left', 11.5, w); lx += tw + 10; };
  put(`BTC/USD · ${st.tf}${st.type === 'heikin' ? ' · Heikin Ashi' : ''}`, COL.ink, 600);
  put(`O ${fp(x0.o)}`, lcol); put(`H ${fp(x0.h)}`, lcol); put(`L ${fp(x0.l)}`, lcol); put(`C ${fp(x0.c)}`, lcol); if (fin(ch)) put(`${ch >= 0 ? '+' : ''}${(ch * 100).toFixed(2)}%`, lcol); put(`Vol ${fk(d.raw[ci].v)}`, COL.ax);
  lx = 8; ly2 += 16;
  for (const k of ['ema1', 'ema2', 'ema3', 'ema4', 'sma1', 'sma2']) if (ovs[k]) put(`${NAMES[k]} ${st.ov[k].n} ${fp(ovs[k][ci])}`, st.ov[k].col);
  if (ovs.vwap) put(`VWAP ${fp(ovs.vwap.w[ci])}`, st.ov.vwap.col); if (ovs.bb) put(`BB ${st.ov.bb.n} ${fp(ovs.bb.up[ci])} / ${fp(ovs.bb.lo[ci])}`, st.ov.bb.col); if (ovs.kc) put(`KC ${fp(ovs.kc.up[ci])} / ${fp(ovs.kc.lo[ci])}`, st.ov.kc.col);
  // sub panes
  let top = mainH;
  for (const k of panes) {
    const p = d.P[k], y0 = top, h = subH; g.strokeStyle = 'rgba(255,255,255,0.1)'; g.beginPath(); g.moveTo(0, y0 + 0.5); g.lineTo(W, y0 + 0.5); g.stroke();
    const series = [], refs = []; let fixed = null, label = '', hist = null;
    if (k === 'rsi') { series.push([p, '#a78bfa']); fixed = [0, 100]; refs.push(30, 70); label = `RSI ${st.panes.rsi.n} ${fp(p[ci])}`; }
    if (k === 'macd') { series.push([p.macd, '#27d3f5'], [p.signal, '#ff9f43']); hist = p.hist; refs.push(0); label = `MACD ${st.panes.macd.f} ${st.panes.macd.s} ${st.panes.macd.g}  ${fp(p.macd[ci])}  ${fp(p.signal[ci])}  ${fp(p.hist[ci])}`; }
    if (k === 'stoch') { series.push([p.k, '#27d3f5'], [p.d, '#ff9f43']); fixed = [0, 100]; refs.push(20, 80); label = `Stoch RSI  K ${fp(p.k[ci])}  D ${fp(p.d[ci])}`; }
    if (k === 'atr') { series.push([p, '#ff5d8f']); label = `ATR ${st.panes.atr.n} ${fp(p[ci])}`; }
    if (k === 'adx') { series.push([p.adx, '#e8eef5'], [p.pdi, '#20d49a'], [p.mdi, '#ff4d6a']); refs.push(25); label = `ADX ${fp(p.adx[ci])}  +DI ${fp(p.pdi[ci])}  −DI ${fp(p.mdi[ci])}`; }
    if (k === 'obv') { series.push([p, '#3ee0c8']); label = `OBV ${fk(p[ci])}`; }
    let a = Infinity, z = -Infinity; if (fixed) [a, z] = fixed; else { for (const [s] of series) for (const i of idx) if (fin(s[i])) { a = Math.min(a, s[i]); z = Math.max(z, s[i]); } if (hist) for (const i of idx) if (fin(hist[i])) { a = Math.min(a, hist[i]); z = Math.max(z, hist[i]); } if (!(z > a)) { a -= 1; z += 1; } const pd = (z - a) * 0.1; a -= pd; z += pd; }
    const Ys = v => y0 + 6 + (1 - (v - a) / (z - a)) * (h - 12);
    g.save(); g.beginPath(); g.rect(0, y0, plotW, h); g.clip();
    for (const r of refs) { const y = Ys(r); g.setLineDash([3, 4]); g.strokeStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.moveTo(0, y); g.lineTo(plotW, y); g.stroke(); g.setLineDash([]); }
    if (fixed && k === 'rsi') { g.fillStyle = 'rgba(167,139,250,0.06)'; g.fillRect(0, Ys(70), plotW, Ys(30) - Ys(70)); }
    if (hist) { const y0h = Ys(0); for (let q = 0; q < idx.length; q++) { const v = hist[idx[q]]; if (!fin(v)) continue; g.fillStyle = v >= 0 ? 'rgba(32,212,154,0.55)' : 'rgba(255,77,106,0.55)'; const y = Ys(v); g.fillRect(xs[q] - bw * 0.3, Math.min(y, y0h), Math.max(1, bw * 0.6), Math.abs(y - y0h)); } }
    for (const [s, col] of series) line(xs, idx.map(i => Ys(s[i])), col, 1.4);
    g.restore();
    txt(label, 8, y0 + 12, COL.ink, 'left', 11, 500);
    const st2 = niceStep(z - a, 2); for (let v = Math.ceil(a / st2) * st2; v <= z; v += st2) { const y = Ys(v); if (y > y0 + 8 && y < y0 + h - 4) txt(k === 'obv' ? fk(v) : st2 >= 1 ? String(Math.round(v)) : fp(v), plotW + 6, y, COL.ax, 'left', 10); }
    top += h;
  }
  // crosshair
  if (cross) { const cx = Math.round(X(ci)) + 0.5; g.setLineDash([4, 4]); g.strokeStyle = COL.cross; g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, H - AXH); if (cross.y < mainH) { g.moveTo(0, cross.y + 0.5); g.lineTo(plotW, cross.y + 0.5); } g.stroke(); g.setLineDash([]);
    if (cross.y < mainH) tag(fp(lo + (1 - (cross.y - 8) / (mainH - 16)) * (hi - lo)), plotW + 1, cross.y, '#2a3446', COL.ink);
    const t = b[ci].t, lab = (tfm >= U.DAY ? U.date(t) : U.date(t) + ' ' + U.hm(t)); g.font = '600 11px "IBM Plex Mono",monospace'; const tw = g.measureText(lab).width + 12; g.fillStyle = '#2a3446'; g.fillRect(cl(cx - tw / 2, 0, plotW - tw), H - AXH + 2, tw, AXH - 4); txt(lab, cl(cx, tw / 2, plotW - tw / 2), H - AXH / 2, COL.ink, 'center', 11, 600); }
  g.strokeStyle = 'rgba(255,255,255,0.1)'; g.beginPath(); g.moveTo(plotW + 0.5, 0); g.lineTo(plotW + 0.5, H); g.moveTo(0, H - AXH + 0.5); g.lineTo(W, H - AXH + 0.5); g.stroke();
  T.info = { N, tf: st.tf };
}

/* ---------- mounting & input ---------- */
function size() { if (!stage) return; const r = stage.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); dirty = true; }
function frame() { raf = 0; if (dirty && cv) draw(); }
const kick = () => { dirty = true; if (!raf && cv) raf = requestAnimationFrame(frame); };
T.mount = el => {
  stage = el; cv = el.querySelector('canvas'); g = cv.getContext('2d'); view.n = (el.getBoundingClientRect().width < 640 ? 48 : 90); view.off = 0; size();
  ro = new ResizeObserver(() => { size(); kick(); }); ro.observe(el);
  timer = setInterval(() => { if (!document.hidden) kick(); }, 1000);
  const pts = new Map(); let drag = null, pinch = null, moved = 0, touchMode = false;
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); const p = pos(e); pts.set(e.pointerId, p); moved = 0; touchMode = e.pointerType !== 'mouse';
    if (pts.size === 1) drag = { x: p.x, off: view.off }; else if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.abs(a.x - b.x) || 1, n: view.n }; drag = null; } });
  cv.addEventListener('pointermove', e => { const p = pos(e);
    if (!pts.has(e.pointerId)) { if (e.pointerType === 'mouse') { cross = p; kick(); } return; }
    pts.set(e.pointerId, p);
    if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; view.n = cl(pinch.n * pinch.d / (Math.abs(a.x - b.x) || 1), 12, 600); moved = 99; kick(); return; }
    if (drag) { const dx = p.x - drag.x; moved = Math.max(moved, Math.abs(dx)); if (moved > (touchMode ? 8 : 3)) { const bw = (W - AXW) / view.n; view.off = drag.off + dx / bw; if (touchMode) cross = null; } if (!touchMode) cross = p; kick(); } });
  const up = e => { const was = pts.has(e.pointerId); pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) { if (was && touchMode && moved <= 8) cross = cross ? null : pos(e); drag = null; kick(); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); pinch = null; drag = null; });
  cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !pts.size) { cross = null; kick(); } });
  cv.addEventListener('wheel', e => { e.preventDefault(); if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { view.off += e.deltaX / ((W - AXW) / view.n); } else view.n = cl(view.n * Math.exp(e.deltaY * 0.0015), 12, 600); kick(); }, { passive: false });
  cv.addEventListener('dblclick', () => { view.off = 0; view.n = W < 640 ? 48 : 90; kick(); });
  kick();
};
T.unmount = () => { if (ro) ro.disconnect(); ro = null; clearInterval(timer); timer = 0; if (raf) cancelAnimationFrame(raf); raf = 0; cv = null; g = null; stage = null; cross = null; };
T.set = (path, val) => { const ks = path.split('.'); let o = st; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]]; const k = ks[ks.length - 1], old = o[k]; o[k] = typeof old === 'number' ? (fin(+val) && +val > 0 ? Math.round(+val * 100) / 100 : old) : typeof old === 'boolean' ? !!val : val; save(); kick(); };
T.reset = () => { const d = clone(DEF); for (const k in d) st[k] = d[k]; save(); view.off = 0; kick(); };
T.home = () => { view.off = 0; view.n = W < 640 ? 48 : 90; kick(); };
})();
