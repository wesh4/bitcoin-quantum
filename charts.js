/* Bitcoin Quantum — canvas chart kit (candles, lines, bars, depth, reliability, 3D surfaces) */
(() => {
'use strict';
const BQ = window.BQ, U = BQ.U;
const C = BQ.Ch = {};
const P = C.pal = { grid: 'rgba(140,160,185,0.10)', axis: '#7d8ca0', ink: '#e8eef5', mute: '#8695a7', up: '#20d49a', dn: '#ff4d6a', neu: '#8a96aa', c5: '#27d3f5', c15: '#a78bfa', cd: '#ff9f43', gold: '#f5c542', panel: '#0b0f14', line: '#1b2430' };
const MAPS = {
  turbo: [[48, 18, 59], [65, 69, 171], [70, 117, 237], [57, 162, 252], [27, 207, 212], [36, 236, 166], [97, 252, 108], [164, 252, 60], [209, 232, 52], [243, 198, 58], [254, 155, 45], [243, 99, 21], [217, 56, 6], [177, 25, 1], [122, 4, 3]],
  plasma: [[13, 8, 135], [84, 2, 163], [139, 10, 165], [185, 50, 137], [219, 92, 104], [244, 136, 73], [254, 188, 43], [240, 249, 33]],
  viridis: [[68, 1, 84], [72, 40, 120], [62, 74, 137], [49, 104, 142], [38, 130, 142], [31, 158, 137], [53, 183, 121], [109, 205, 89], [180, 222, 44], [253, 231, 37]],
  inferno: [[0, 0, 4], [40, 11, 84], [101, 21, 110], [159, 42, 99], [212, 72, 66], [245, 125, 21], [250, 193, 39], [252, 255, 164]],
  coolwarm: [[59, 76, 192], [98, 130, 234], [141, 176, 254], [184, 208, 249], [221, 221, 221], [245, 196, 173], [244, 154, 123], [222, 96, 77], [180, 4, 38]],
};
C.cmap = (name, t) => { const m = MAPS[name] || MAPS.turbo; t = Math.max(0, Math.min(1, U.fin(t) ? t : 0)); const f = t * (m.length - 1), i = Math.min(m.length - 2, Math.floor(f)), u = f - i; return m[i].map((v, k) => Math.round(v + (m[i + 1][k] - v) * u)); };
C.rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
C.cmapCss = (name, n = 8) => Array.from({ length: n }, (_, i) => C.rgb(C.cmap(name, i / (n - 1)))).join(',');
const FONT = '12px "IBM Plex Mono", ui-monospace, Menlo, monospace', FONTS = '11px "IBM Plex Mono", ui-monospace, Menlo, monospace';

/* ---------- mounting ---------- */
C.mount = (fig, draw) => {
  let cv = fig.querySelector('canvas'); if (!cv) { cv = document.createElement('canvas'); fig.appendChild(cv); }
  const inst = { fig, cv, draw, hover: null, rot: { az: -0.7, el: 0.55 }, ro: null, last: 0 };
  inst.redraw = () => { try { const dpr = Math.min(window.devicePixelRatio || 1, 2), W = fig.clientWidth, H = fig.clientHeight; if (W < 10 || H < 10) return; if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); inst.draw(g, W, H, inst); inst.last = Date.now(); } catch (e) { console.warn('[BQ chart]', e); } };
  inst.ro = new ResizeObserver(() => inst.redraw()); inst.ro.observe(fig);
  let drag = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => { if (fig.dataset.kind === 'surface') { drag = { x: e.clientX, y: e.clientY, az: inst.rot.az, el: inst.rot.el }; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } } else { inst.hover = pos(e); inst.redraw(); } });
  cv.addEventListener('pointermove', e => { if (drag) { inst.rot.az = drag.az + (e.clientX - drag.x) * 0.01; inst.rot.el = Math.max(0.08, Math.min(1.35, drag.el + (e.clientY - drag.y) * 0.008)); inst.redraw(); } else if (e.pointerType === 'mouse') { inst.hover = pos(e); inst.redraw(); } });
  const up = () => { drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { inst.hover = null; inst.redraw(); } });
  return inst;
};
C.empty = (g, W, H, msg) => { g.fillStyle = P.mute; g.font = '12px "IBM Plex Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; wrap(g, msg || 'Waiting for data…', W / 2, H / 2, W - 40, 16); };
function wrap(g, text, x, y, maxW, lh) { const words = String(text).split(' '), lines = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); lines.forEach((l, i) => g.fillText(l, x, y + (i - (lines.length - 1) / 2) * lh)); }
C.ticks = (lo, hi, n = 5) => {
  if (!(hi > lo)) return [lo]; const raw = (hi - lo) / n, mag = 10 ** Math.floor(Math.log10(raw)), m = raw / mag, step = (m < 1.5 ? 1 : m < 2.25 ? 2 : m < 3.5 ? 2.5 : m < 7.5 ? 5 : 10) * mag;
  const out = []; for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(+v.toFixed(10)); return out;
};
const fmtAxis = (v, span) => { const a = Math.abs(span); if (a >= 1000) return Math.round(v).toLocaleString('en-US'); if (a >= 10) return v.toFixed(0); if (a >= 1) return v.toFixed(1); if (a >= 0.1) return v.toFixed(2); if (a >= 0.01) return v.toFixed(3); return v.toFixed(4); };
function label(g, txt, x, y, fg, bg, align = 'left') { g.font = FONT; const w = g.measureText(txt).width + 8; const x0 = align === 'right' ? x - w : x; g.fillStyle = bg; g.fillRect(x0, y - 8, w, 16); g.fillStyle = fg; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(txt, x0 + 4, y); }

/* ---------- candlesticks with overlays ---------- */
C.candles = (g, W, H, o, inst) => {
  const all = o.bars || [], bars = all.slice(-(o.n || 120)); if (bars.length < 2) return C.empty(g, W, H, o.empty || 'Waiting for candles…');
  const dt = o.dt || (bars[1].t - bars[0].t), padL = 4, padR = W < 440 ? 56 : 68, padT = 10, padB = 20, cw = W - padL - padR, ch = H - padT - padB;
  const tMin = bars[0].t, tMax = bars[bars.length - 1].t + dt + (o.future || 0), i0 = all.length - bars.length;
  let lo = Infinity, hi = -Infinity; for (const b of bars) { if (b.l < lo) lo = b.l; if (b.h > hi) hi = b.h; }
  if (U.fin(o.live)) { lo = Math.min(lo, o.live); hi = Math.max(hi, o.live); }
  const span0 = hi - lo || hi * 0.001;
  for (const c of o.cones || []) for (const b of c.bands) { if (b.lo > lo - span0 * 1.5) lo = Math.min(lo, b.lo); if (b.hi < hi + span0 * 1.5) hi = Math.max(hi, b.hi); }
  for (const l of o.levels || []) if (l.fit && U.fin(l.p) && l.p > lo - span0 * 0.6 && l.p < hi + span0 * 0.6) { lo = Math.min(lo, l.p); hi = Math.max(hi, l.p); }
  const pad = (hi - lo) * 0.06 || hi * 0.001; lo -= pad; hi += pad;
  const x = t => padL + (t - tMin) / (tMax - tMin) * cw, y = p => padT + (hi - p) / (hi - lo) * ch;
  g.save(); g.beginPath(); g.rect(padL, padT, cw, ch); g.clip();
  for (const s of o.shades || []) { const a = Math.max(padL, x(s.t0)), b = Math.min(padL + cw, x(s.t1)); if (b > a) { g.fillStyle = s.color; g.fillRect(a, padT, b - a, ch); if (s.label) { g.font = FONTS; if (b - a > g.measureText(s.label).width + 10) { g.fillStyle = 'rgba(200,210,225,0.45)'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(s.label, a + 4, padT + 2); } } } }
  for (const z of o.zones || []) { if (!(z.hi > lo && z.lo < hi)) continue; const a = z.t0 ? Math.max(padL, x(z.t0)) : padL, y0 = y(z.hi), y1 = y(z.lo); g.fillStyle = z.color; g.fillRect(a, y0, padL + cw - a, Math.max(2, y1 - y0)); if (z.edge) { g.strokeStyle = z.edge; g.lineWidth = 1; g.strokeRect(a + 0.5, y0 + 0.5, padL + cw - a - 1, Math.max(2, y1 - y0) - 1); } }
  const tk = C.ticks(lo, hi, Math.max(3, Math.floor(ch / 48))); g.strokeStyle = P.grid; g.lineWidth = 1;
  for (const v of tk) { const yy = Math.round(y(v)) + 0.5; g.beginPath(); g.moveTo(padL, yy); g.lineTo(padL + cw, yy); g.stroke(); }
  for (const b of o.bands || []) { g.beginPath(); let st = false; b.up.slice(i0).forEach((v, i) => { if (!U.fin(v)) return; const xx = x(bars[i].t + dt / 2); if (!st) { g.moveTo(xx, y(v)); st = true; } else g.lineTo(xx, y(v)); }); for (let i = bars.length - 1; i >= 0; i--) { const v = b.lo[i0 + i]; if (U.fin(v)) g.lineTo(x(bars[i].t + dt / 2), y(v)); } g.closePath(); g.fillStyle = b.color; g.fill(); }
  for (const c of o.cones || []) { for (const b of c.bands) { g.beginPath(); g.moveTo(x(c.t0), y(c.p0)); g.lineTo(x(c.t1), y(b.hi)); g.lineTo(x(c.t1), y(b.lo)); g.closePath(); g.fillStyle = b.color; g.fill(); } if (U.fin(c.mid)) { g.setLineDash([4, 3]); g.strokeStyle = c.line || P.ink; g.beginPath(); g.moveTo(x(c.t0), y(c.p0)); g.lineTo(x(c.t1), y(c.mid)); g.stroke(); g.setLineDash([]); } }
  const bw = Math.max(1, cw / ((tMax - tMin) / dt) * 0.68);
  for (const b of bars) { const cx = x(b.t + dt / 2), upc = b.c >= b.o, col = upc ? (o.upCol || P.up) : (o.dnCol || P.dn); g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(Math.round(cx) + 0.5, y(b.h)); g.lineTo(Math.round(cx) + 0.5, y(b.l)); g.stroke(); const yo = y(b.o), yc = y(b.c); g.fillStyle = col; g.fillRect(cx - bw / 2, Math.min(yo, yc), bw, Math.max(1, Math.abs(yc - yo))); }
  for (const ov of o.overlays || []) { g.strokeStyle = ov.color; g.lineWidth = ov.w || 1.4; g.setLineDash(ov.dash || []); g.beginPath(); let st = false; ov.v.slice(i0).forEach((v, i) => { if (!U.fin(v)) { st = false; return; } const xx = x(bars[i].t + dt / 2); if (!st) { g.moveTo(xx, y(v)); st = true; } else g.lineTo(xx, y(v)); }); g.stroke(); g.setLineDash([]); }
  for (const m of o.marks || []) { if (m.t < tMin || m.t > tMax) continue; const xx = x(m.t + dt / 2), yy = y(m.p); g.fillStyle = m.color; g.beginPath(); if (m.up) { g.moveTo(xx, yy + 4); g.lineTo(xx - 4, yy + 11); g.lineTo(xx + 4, yy + 11); } else { g.moveTo(xx, yy - 4); g.lineTo(xx - 4, yy - 11); g.lineTo(xx + 4, yy - 11); } g.fill(); if (m.text) { g.font = FONTS; g.textAlign = 'center'; g.textBaseline = m.up ? 'top' : 'bottom'; g.fillText(m.text, xx, m.up ? yy + 13 : yy - 13); } }
  for (const v of o.vlines || []) { if (v.t < tMin || v.t > tMax) continue; const xx = Math.round(x(v.t)) + 0.5; g.strokeStyle = v.color; g.setLineDash(v.dash || [3, 3]); g.beginPath(); g.moveTo(xx, padT); g.lineTo(xx, padT + ch); g.stroke(); g.setLineDash([]); if (v.label) { g.fillStyle = v.color; g.font = FONTS; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText(v.label, xx + 3, padT + ch - 2); } }
  g.restore();
  for (const l of o.levels || []) { if (!(l.p > lo && l.p < hi)) continue; const yy = Math.round(y(l.p)) + 0.5; g.strokeStyle = l.color; g.lineWidth = l.w || 1; g.setLineDash(l.dash || [5, 4]); g.beginPath(); g.moveTo(padL, yy); g.lineTo(padL + cw, yy); g.stroke(); g.setLineDash([]); if (l.label) { g.font = FONTS; g.fillStyle = l.color; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText(l.label, padL + 4, yy - 2); } }
  g.font = FONT; g.fillStyle = P.axis; g.textAlign = 'left'; g.textBaseline = 'middle';
  for (const v of tk) { const yy = y(v); if (yy > padT + 6 && yy < padT + ch - 6) g.fillText(fmtAxis(v, hi - lo), padL + cw + 6, yy); }
  for (const l of o.levels || []) if (l.tag && l.p > lo && l.p < hi) label(g, fmtAxis(l.p, hi - lo), padL + cw + 1, y(l.p), '#05070a', l.color);
  if (U.fin(o.live) && o.live > lo && o.live < hi) { const yy = Math.round(y(o.live)) + 0.5, last = bars[bars.length - 1], col = o.live >= last.o ? P.up : P.dn; g.strokeStyle = col; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(padL, yy); g.lineTo(padL + cw, yy); g.stroke(); g.setLineDash([]); label(g, fmtAxis(o.live, hi - lo), padL + cw + 1, yy, '#05070a', col); }
  const tt = Math.max(2, Math.floor(cw / 90)), step = (tMax - tMin) / tt; g.fillStyle = P.axis; g.font = FONTS; g.textBaseline = 'top'; g.textAlign = 'center';
  for (let i = 0; i <= tt; i++) { const t = tMin + step * i, xx = x(t); if (xx < padL + 18 || xx > padL + cw - 18) continue; g.fillText(o.dateAxis ? U.date(t) + ' ' + U.hm(t) : U.hm(t), xx, padT + ch + 5); }
  if (inst && inst.hover && inst.hover.x > padL && inst.hover.x < padL + cw) {
    const t = tMin + (inst.hover.x - padL) / cw * (tMax - tMin); let bi = -1; for (let i = 0; i < bars.length; i++) if (bars[i].t <= t) bi = i;
    if (bi >= 0) { const b = bars[bi], xx = Math.round(x(b.t + dt / 2)) + 0.5; g.strokeStyle = 'rgba(232,238,245,0.35)'; g.beginPath(); g.moveTo(xx, padT); g.lineTo(xx, padT + ch); g.stroke(); const txt = `${U.hm(b.t)}  O ${fmtAxis(b.o, hi - lo)}  H ${fmtAxis(b.h, hi - lo)}  L ${fmtAxis(b.l, hi - lo)}  C ${fmtAxis(b.c, hi - lo)}  V ${U.compact(b.v)}`; g.font = FONTS; const w = Math.min(cw - 8, g.measureText(txt).width + 10); g.fillStyle = 'rgba(5,7,10,0.88)'; g.fillRect(padL + 4, padT + 4, w, 18); g.fillStyle = P.ink; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(txt, padL + 9, padT + 13, w - 10); }
  }
};

/* ---------- multi-series line chart ---------- */
C.lines = (g, W, H, o) => {
  const ser = (o.series || []).filter(s => s.x && s.x.length > 1); if (!ser.length) return C.empty(g, W, H, o.empty);
  let hasR = ser.some(s => s.axis === 'R'), padL = o.padL || (W < 440 ? 40 : 52), padR = hasR ? (W < 440 ? 40 : 52) : 10, padT = o.legend === false ? 8 : 24, padB = o.xLabel ? 30 : 20, cw = W - padL - padR, ch = H - padT - padB;
  let x0 = Infinity, x1 = -Infinity; const rng = { L: [Infinity, -Infinity], R: [Infinity, -Infinity] };
  for (const s of ser) { const ax = s.axis === 'R' ? 'R' : 'L'; s.x.forEach((xv, i) => { const yv = s.y[i]; if (!U.fin(xv) || !U.fin(yv)) return; x0 = Math.min(x0, xv); x1 = Math.max(x1, xv); rng[ax][0] = Math.min(rng[ax][0], yv); rng[ax][1] = Math.max(rng[ax][1], yv); if (s.y2) { const v2 = s.y2[i]; if (U.fin(v2)) { rng[ax][0] = Math.min(rng[ax][0], v2); rng[ax][1] = Math.max(rng[ax][1], v2); } } }); }
  for (const r of o.refs || []) { const ax = r.axis === 'R' ? 'R' : 'L'; if (U.fin(r.y)) { rng[ax][0] = Math.min(rng[ax][0], r.y); rng[ax][1] = Math.max(rng[ax][1], r.y); } }
  if (U.fin(o.yMin)) rng.L[0] = o.yMin; if (U.fin(o.yMax)) rng.L[1] = o.yMax; if (U.fin(o.xMin)) x0 = o.xMin; if (U.fin(o.xMax)) x1 = o.xMax;
  for (const k of ['L', 'R']) { const r = rng[k]; if (!(r[1] > r[0])) { r[0] -= 1e-9 + Math.abs(r[0]) * 0.01; r[1] += 1e-9 + Math.abs(r[1]) * 0.01; } if (!o.tight) { const p = (r[1] - r[0]) * 0.06; if (!U.fin(o.yMin) || k === 'R') r[0] -= p; if (!U.fin(o.yMax) || k === 'R') r[1] += p; } }
  if (!(x1 > x0)) x1 = x0 + 1;
  const X = v => padL + (v - x0) / (x1 - x0) * cw, Y = (v, ax) => { const r = rng[ax === 'R' ? 'R' : 'L']; return padT + (r[1] - v) / (r[1] - r[0]) * ch; };
  g.strokeStyle = P.grid; g.lineWidth = 1; g.font = FONTS; g.fillStyle = P.axis; g.textBaseline = 'middle';
  const tl = C.ticks(rng.L[0], rng.L[1], Math.max(3, Math.floor(ch / 42)));
  if (!o.padL) { const wm = Math.max(0, ...tl.map(v => g.measureText(o.yFmt ? o.yFmt(v) : fmtAxis(v, rng.L[1] - rng.L[0])).width)) + 9; if (wm > padL) { cw -= wm - padL; padL = wm; } }   // room for the widest price label (phone)
  for (const v of tl) { const yy = Math.round(Y(v, 'L')) + 0.5; if (yy < padT - 1 || yy > padT + ch + 1) continue; g.beginPath(); g.moveTo(padL, yy); g.lineTo(padL + cw, yy); g.stroke(); g.textAlign = 'right'; g.fillText(o.yFmt ? o.yFmt(v) : fmtAxis(v, rng.L[1] - rng.L[0]), padL - 5, yy); }
  if (hasR) for (const v of C.ticks(rng.R[0], rng.R[1], Math.max(3, Math.floor(ch / 42)))) { const yy = Y(v, 'R'); if (yy < padT || yy > padT + ch) continue; g.textAlign = 'left'; g.fillText(o.yFmtR ? o.yFmtR(v) : fmtAxis(v, rng.R[1] - rng.R[0]), padL + cw + 5, yy); }
  g.save(); g.beginPath(); g.rect(padL, padT, cw, ch); g.clip();
  for (const r of o.refs || []) { const yy = Math.round(Y(r.y, r.axis)) + 0.5; g.strokeStyle = r.color || P.axis; g.setLineDash(r.dash || [4, 4]); g.beginPath(); g.moveTo(padL, yy); g.lineTo(padL + cw, yy); g.stroke(); g.setLineDash([]); if (r.label) { g.fillStyle = r.color || P.axis; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillText(r.label, padL + cw - 4, yy - 2); } }
  for (const r of o.xRefs || []) { const xx = Math.round(X(r.x)) + 0.5; g.strokeStyle = r.color || P.axis; g.setLineDash(r.dash || [4, 4]); g.beginPath(); g.moveTo(xx, padT); g.lineTo(xx, padT + ch); g.stroke(); g.setLineDash([]); if (r.label) { g.fillStyle = r.color || P.axis; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(r.label, xx + 3, padT + 2); } }
  for (const s of ser) {
    const ax = s.axis;
    if (s.y2) { g.beginPath(); let st = false; s.x.forEach((xv, i) => { if (!U.fin(s.y[i])) return; if (!st) { g.moveTo(X(xv), Y(s.y[i], ax)); st = true; } else g.lineTo(X(xv), Y(s.y[i], ax)); }); for (let i = s.x.length - 1; i >= 0; i--) if (U.fin(s.y2[i])) g.lineTo(X(s.x[i]), Y(s.y2[i], ax)); g.closePath(); g.fillStyle = s.fill || 'rgba(255,255,255,0.08)'; g.fill(); continue; }
    if (s.bar) { const bw = Math.max(1, cw / s.x.length * 0.7); g.fillStyle = s.color; s.x.forEach((xv, i) => { if (!U.fin(s.y[i])) return; const y0 = Y(Math.max(0, rng[ax === 'R' ? 'R' : 'L'][0]), ax), yy = Y(s.y[i], ax); g.fillRect(X(xv) - bw / 2, Math.min(y0, yy), bw, Math.abs(y0 - yy)); }); continue; }
    if (s.dots) { s.x.forEach((xv, i) => { if (!U.fin(s.y[i])) return; g.fillStyle = s.colorAt ? s.colorAt(i) : s.color; g.beginPath(); g.arc(X(xv), Y(s.y[i], ax), s.r ? s.r(i) : 3, 0, Math.PI * 2); g.fill(); }); continue; }
    if (s.fill) { g.beginPath(); let st = false, lx = 0; s.x.forEach((xv, i) => { if (!U.fin(s.y[i])) return; const xx = X(xv); if (!st) { g.moveTo(xx, Y(rng[ax === 'R' ? 'R' : 'L'][0], ax)); st = true; } g.lineTo(xx, Y(s.y[i], ax)); lx = xx; }); g.lineTo(lx, Y(rng[ax === 'R' ? 'R' : 'L'][0], ax)); g.closePath(); g.fillStyle = s.fill; g.fill(); }
    g.strokeStyle = s.color; g.lineWidth = s.w || 1.6; g.setLineDash(s.dash || []); g.beginPath(); let st = false;
    s.x.forEach((xv, i) => { const yv = s.y[i]; if (!U.fin(xv) || !U.fin(yv)) { st = false; return; } const xx = X(xv), yy = Y(yv, ax); if (!st) { g.moveTo(xx, yy); st = true; } else if (s.step) { g.lineTo(xx, g._ly); g.lineTo(xx, yy); } else g.lineTo(xx, yy); g._ly = yy; }); g.stroke(); g.setLineDash([]);
    if (s.mark) { s.x.forEach((xv, i) => { if (!U.fin(s.y[i])) return; g.fillStyle = s.color; g.beginPath(); g.arc(X(xv), Y(s.y[i], ax), 2.6, 0, Math.PI * 2); g.fill(); }); }
  }
  g.restore();
  g.fillStyle = P.axis; g.font = FONTS; g.textBaseline = 'top'; g.textAlign = 'center';
  const nt = Math.max(2, Math.floor(cw / (o.xTickW || (o.xFmt && o.xType === 'time' ? 140 : 80))));
  const xt = o.xTicks || Array.from({ length: nt + 1 }, (_, i) => x0 + (x1 - x0) * i / nt);
  xt.forEach((xv, i) => { const xx = X(xv); g.textAlign = i === 0 && xx < padL + 14 ? 'left' : i === xt.length - 1 && xx > padL + cw - 14 ? 'right' : 'center'; g.fillText(o.xFmt ? o.xFmt(xv) : o.xType === 'time' ? U.hm(xv) : fmtAxis(xv, x1 - x0), xx, padT + ch + 5); });
  if (o.xLabel) { g.textAlign = 'center'; g.fillText(o.xLabel, padL + cw / 2, H - 11); }
  if (o.legend !== false) { let lx = padL; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = FONTS; for (const s of ser) { if (!s.label) continue; const w = g.measureText(s.label).width; if (lx + w + 20 > W) break; g.fillStyle = s.color || s.fill; g.fillRect(lx, 9, 10, 3); g.fillStyle = P.mute; g.fillText(s.label, lx + 14, 11); lx += w + 26; } }
};

/* ---------- vertical bars (thermal map style) ---------- */
C.bars = (g, W, H, o) => {
  const v = o.vals || []; if (!v.some(U.fin)) return C.empty(g, W, H, o.empty);
  const padL = W < 440 ? 34 : 44, padR = 8, padT = o.legendTop ? 22 : 10, padB = 22, cw = W - padL - padR, ch = H - padT - padB, mx = Math.max(...v.filter(U.fin)) * 1.08 || 1, mn = Math.min(0, ...v.filter(U.fin));
  const Y = x => padT + (mx - x) / (mx - mn) * ch, bw = cw / v.length;
  g.strokeStyle = P.grid; g.fillStyle = P.axis; g.font = FONTS; g.textBaseline = 'middle'; g.textAlign = 'right';
  for (const t of C.ticks(mn, mx, 4)) { const yy = Math.round(Y(t)) + 0.5; g.beginPath(); g.moveTo(padL, yy); g.lineTo(padL + cw, yy); g.stroke(); g.fillText(o.yFmt ? o.yFmt(t) : fmtAxis(t, mx - mn), padL - 4, yy); }
  v.forEach((x, i) => { if (!U.fin(x)) return; const col = o.colors ? o.colors[i] : C.rgb(C.cmap(o.cmap || 'plasma', o.cmapBy === 'value' ? x / mx : i / Math.max(1, v.length - 1))); g.fillStyle = col; const y0 = Y(Math.max(0, mn)), yy = Y(x); g.fillRect(padL + i * bw + bw * 0.08, Math.min(y0, yy), Math.max(1, bw * 0.84), Math.max(1, Math.abs(y0 - yy))); if (o.hl === i) { g.strokeStyle = P.ink; g.lineWidth = 1.5; g.strokeRect(padL + i * bw + bw * 0.08, Math.min(y0, yy), Math.max(1, bw * 0.84), Math.max(1, Math.abs(y0 - yy))); g.lineWidth = 1; } });
  g.fillStyle = P.axis; g.textAlign = 'center'; g.textBaseline = 'top';
  (o.labels || []).forEach((l, i) => { if (l) g.fillText(l, padL + (i + 0.5) * bw, padT + ch + 5); });
  for (const r of o.refsX || []) { if (!U.fin(r.i)) continue; const xx = Math.round(padL + r.i * bw) + 0.5; g.strokeStyle = r.color; g.setLineDash([5, 4]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(xx, padT); g.lineTo(xx, padT + ch); g.stroke(); g.setLineDash([]); g.lineWidth = 1; }
  if (o.refsX && o.refsX.length) { let lx = padL + 4; g.textAlign = 'left'; g.textBaseline = 'middle'; for (const r of o.refsX) { if (!r.label) continue; g.fillStyle = r.color; g.fillRect(lx, 9, 12, 2); g.fillStyle = P.mute; g.fillText(r.label, lx + 16, 10); lx += g.measureText(r.label).width + 30; } }
};

/* ---------- horizontal volume profile ---------- */
C.profile = (g, W, H, o) => {
  const vp = o.vp; if (!vp) return C.empty(g, W, H, 'Needs volume history');
  const padL = W < 440 ? 84 : 92, padR = 8, padT = 8, padB = 8, cw = W - padL - padR, ch = H - padT - padB, n = vp.bins.length, mx = Math.max(...vp.bins), bh = ch / n;
  const Y = p => padT + (vp.hi - p) / (vp.hi - vp.lo) * ch;
  vp.bins.forEach((v, i) => { const p = vp.px(i), inVA = p >= vp.val && p <= vp.vah, y0 = Y(vp.lo + (i + 1) * vp.step); g.fillStyle = i === vp.pocI ? P.gold : inVA ? 'rgba(255,159,67,0.55)' : 'rgba(134,149,167,0.35)'; g.fillRect(padL, y0 + 0.5, Math.max(1, v / mx * cw), Math.max(1, bh - 1)); });
  g.font = FONTS; g.textBaseline = 'middle'; g.textAlign = 'right';
  for (const [p, lbl, col] of [[vp.vah, 'VAH', P.cd], [vp.poc, 'POC', P.gold], [vp.val, 'VAL', P.cd]]) { const yy = Y(p); g.fillStyle = col; g.fillText(lbl + ' ' + Math.round(p).toLocaleString('en-US'), padL - 4, yy); }
  if (U.fin(o.price) && o.price > vp.lo && o.price < vp.hi) { const yy = Math.round(Y(o.price)) + 0.5; g.strokeStyle = P.ink; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(padL, yy); g.lineTo(padL + cw, yy); g.stroke(); g.setLineDash([]); }
};

/* ---------- depth chart ---------- */
C.depth = (g, W, H, o) => {
  const bk = o.book; if (!bk) return C.empty(g, W, H, 'Waiting for the order book…');
  const padL = 8, padR = W < 440 ? 44 : 54, padT = 10, padB = 20, cw = W - padL - padR, ch = H - padT - padB;
  let cb = 0; const B = bk.bids.map(([p, q]) => [p, (cb += q)]); let ca = 0; const A = bk.asks.map(([p, q]) => [p, (ca += q)]);
  const lo = B[B.length - 1][0], hi = A[A.length - 1][0], mx = Math.max(cb, ca) * 1.05;
  const X = p => padL + (p - lo) / (hi - lo) * cw, Y = q => padT + (1 - q / mx) * ch;
  for (const [pts, col, fill] of [[B, P.up, 'rgba(32,212,154,0.18)'], [A, P.dn, 'rgba(255,77,106,0.18)']]) {
    g.beginPath(); g.moveTo(X(pts[0][0]), Y(0)); for (const [p, q] of pts) { g.lineTo(X(p), Y(q)); } g.lineTo(X(pts[pts.length - 1][0]), Y(0)); g.closePath(); g.fillStyle = fill; g.fill();
    g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); pts.forEach(([p, q], i) => (i ? g.lineTo(X(p), Y(q)) : g.moveTo(X(p), Y(q)))); g.stroke();
  }
  g.strokeStyle = P.ink; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(bk.mid), padT); g.lineTo(X(bk.mid), padT + ch); g.stroke(); g.setLineDash([]);
  g.fillStyle = P.axis; g.font = FONTS; g.textAlign = 'left'; g.textBaseline = 'middle'; for (const t of C.ticks(0, mx, 4)) g.fillText(t.toFixed(t < 10 ? 1 : 0), padL + cw + 5, Y(t));
  g.textAlign = 'center'; g.textBaseline = 'top'; for (const p of [lo, bk.mid, hi]) g.fillText(Math.round(p).toLocaleString('en-US'), Math.min(padL + cw - 24, Math.max(padL + 24, X(p))), padT + ch + 5);
};

/* ---------- reliability diagram ---------- */
C.reliab = (g, W, H, o) => {
  const S0 = Math.min(W - 50, H - 34), padL = Math.max(38, (W - S0) / 2), padT = 8, X = p => padL + p * S0, Y = p => padT + (1 - p) * S0;
  g.strokeStyle = P.grid; g.fillStyle = P.axis; g.font = FONTS; g.textAlign = 'right'; g.textBaseline = 'middle';
  for (const t of [0, 0.25, 0.5, 0.75, 1]) { g.beginPath(); g.moveTo(X(0), Y(t)); g.lineTo(X(1), Y(t)); g.stroke(); g.fillText(Math.round(t * 100) + '%', padL - 4, Y(t)); g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(Math.round(t * 100) + '%', X(t), Y(0) + 4); g.textAlign = 'right'; g.textBaseline = 'middle'; }
  g.strokeStyle = P.axis; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(1), Y(1)); g.stroke(); g.setLineDash([]);
  const pts = (o.bins || []).filter(b => b.n > 0 && U.fin(b.o)); if (!pts.length) { g.fillStyle = P.mute; g.textAlign = 'center'; g.fillText('No resolved forecasts yet', X(0.5), Y(0.5)); return; }
  const mxn = Math.max(...pts.map(b => b.n));
  g.strokeStyle = o.color || P.c5; g.lineWidth = 1.6; g.beginPath(); pts.forEach((b, i) => (i ? g.lineTo(X(b.p), Y(b.o)) : g.moveTo(X(b.p), Y(b.o)))); g.stroke();
  for (const b of pts) { g.fillStyle = o.color || P.c5; g.beginPath(); g.arc(X(b.p), Y(b.o), 2.5 + 5 * Math.sqrt(b.n / mxn), 0, Math.PI * 2); g.fill(); }
  g.fillStyle = P.mute; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('forecast →', X(0) + 4, Y(1) + 2);
};

/* ---------- 3D surface (painter's algorithm, drag to rotate) ---------- */
C.surface = (g, W, H, o, inst) => {
  const z = o.z; if (!z || !z.length || !z[0].length) return C.empty(g, W, H, o.empty);
  const ny = z.length, nx = z[0].length; let zMin = o.zMin, zMax = o.zMax;
  if (!U.fin(zMin) || !U.fin(zMax)) { zMin = Infinity; zMax = -Infinity; for (const r of z) for (const v of r) if (U.fin(v)) { zMin = Math.min(zMin, v); zMax = Math.max(zMax, v); } }
  if (!(zMax > zMin)) { zMax = zMin + 1e-6; }
  const cbW = W < 440 ? 46 : 60, PW = W - cbW, cx = PW / 2, cy = H / 2 + 6, S = Math.min(PW * (W < 440 ? 0.31 : 0.36), H * 0.38), az = inst ? inst.rot.az : -0.7, el = inst ? inst.rot.el : 0.55;
  const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
  const proj = (x, y, zz) => { const X = x * ca - y * sa, Yr = x * sa + y * ca; return [cx + X * S, cy - (zz * ce + Yr * se) * S, Yr * ce - zz * se]; };
  const zn = v => (U.fin(v) ? ((v - zMin) / (zMax - zMin)) * 1.2 - 0.6 : NaN), xn = i => (i / (nx - 1)) * 2 - 1, yn = j => (j / (ny - 1)) * 2 - 1;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({ x, y, p: proj(x, y, -0.6) }));
  const far = corners.reduce((a, b) => (b.p[2] > a.p[2] ? b : a));
  g.strokeStyle = 'rgba(140,160,185,0.16)'; g.lineWidth = 1;
  for (let k = 0; k <= 4; k++) { const t = -1 + k * 0.5; let a = proj(t, -1, -0.6), b = proj(t, 1, -0.6); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); a = proj(-1, t, -0.6); b = proj(1, t, -0.6); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  for (let k = 0; k <= 4; k++) { const zz = -0.6 + k * 0.3, a = proj(far.x, -1, zz), b = proj(far.x, 1, zz), c = proj(-1, far.y, zz), d = proj(1, far.y, zz); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.moveTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.stroke(); }
  const quads = [];
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = [z[j][i], z[j][i + 1], z[j + 1][i + 1], z[j + 1][i]]; if (!v.every(U.fin)) continue;
    const P4 = [proj(xn(i), yn(j), zn(v[0])), proj(xn(i + 1), yn(j), zn(v[1])), proj(xn(i + 1), yn(j + 1), zn(v[2])), proj(xn(i), yn(j + 1), zn(v[3]))];
    const dx = xn(i + 1) - xn(i), dy = yn(j + 1) - yn(j), nzx = -(zn(v[1]) - zn(v[0])) / dx, nzy = -(zn(v[3]) - zn(v[0])) / dy, nl = Math.sqrt(nzx * nzx + nzy * nzy + 1), shade = 0.62 + 0.38 * Math.max(0, (nzx * -0.3 + nzy * 0.4 + 1) / nl);
    quads.push({ P4, d: (P4[0][2] + P4[1][2] + P4[2][2] + P4[3][2]) / 4, t: ((v[0] + v[1] + v[2] + v[3]) / 4 - zMin) / (zMax - zMin), shade });
  }
  quads.sort((a, b) => b.d - a.d);
  for (const q of quads) { const c = C.cmap(o.cmap || 'turbo', q.t).map(v => Math.round(v * q.shade)); g.fillStyle = C.rgb(c); g.beginPath(); g.moveTo(q.P4[0][0], q.P4[0][1]); for (let k = 1; k < 4; k++) g.lineTo(q.P4[k][0], q.P4[k][1]); g.closePath(); g.fill(); if (o.mesh !== false) { g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 0.5; g.stroke(); } }
  for (const pt of o.points || []) { const p = proj(pt.x * 2 - 1, pt.y * 2 - 1, zn(pt.z)); if (!U.fin(p[1])) continue; g.fillStyle = C.rgb(C.cmap(o.ptMap || 'coolwarm', (pt.z - zMin) / (zMax - zMin)), 0.9); g.beginPath(); g.arc(p[0], p[1], 1.8, 0, Math.PI * 2); g.fill(); }
  g.font = FONTS; g.fillStyle = P.axis;
  const near = corners.reduce((a, b) => (b.p[2] < a.p[2] ? b : a)), axX = proj(-1, near.y, -0.6), axX2 = proj(1, near.y, -0.6), axY = proj(near.x, -1, -0.6), axY2 = proj(near.x, 1, -0.6);
  const out = (x, y, d) => { const vx = x - cx, vy = y - cy, L = Math.hypot(vx, vy) || 1; return [x + vx / L * d, y + vy / L * d]; };
  const boxes = [], free = (x, y, w) => { const bx = [x - w / 2 - 2, y - 8, w + 4, 16]; if (bx[0] < 0 || bx[0] + bx[2] > W - cbW) return false; for (const q of boxes) if (bx[0] < q[0] + q[2] && q[0] < bx[0] + bx[2] && bx[1] < q[1] + q[3] && q[1] < bx[1] + bx[3]) return false; boxes.push(bx); return true; };
  const tickLbl = (a, b, labels, title) => { if (!labels) return; const n = labels.length; labels.forEach((l, k) => { if (l === '' || l == null) return; const f = n === 1 ? 0.5 : k / (n - 1), p = out(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 12); if (!free(p[0], p[1], g.measureText(l).width)) return; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l, p[0], p[1]); }); if (title) { const p = out((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 30); g.fillStyle = P.mute; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, p[0], p[1]); g.fillStyle = P.axis; } };
  tickLbl(axX, axX2, o.xLabels, o.xTitle); tickLbl(axY, axY2, o.yLabels, o.yTitle);
  const zb = proj(far.x, near.y === far.y ? -far.y : near.y, -0.6), zt = proj(far.x, near.y === far.y ? -far.y : near.y, 0.6);
  const zl = k => (o.zFmt ? o.zFmt(zMin + (zMax - zMin) * k / 4) : fmtAxis(zMin + (zMax - zMin) * k / 4, zMax - zMin)), zw = Math.max(...[0, 1, 2, 3, 4].map(k => g.measureText(zl(k)).width)), left = zb[0] - 8 - zw > 2;
  g.textAlign = left ? 'right' : 'left'; g.textBaseline = 'middle'; for (let k = 0; k <= 4; k++) { const yy = zb[1] + (zt[1] - zb[1]) * k / 4; g.fillText(zl(k), left ? zb[0] - 6 : zb[0] + 6, yy); }
  const bx = W - cbW + 14, by = 18, bh = H - 40; for (let k = 0; k < bh; k++) { g.fillStyle = C.rgb(C.cmap(o.cmap || 'turbo', 1 - k / bh)); g.fillRect(bx, by + k, 10, 1.2); }
  g.fillStyle = P.axis; g.textAlign = 'left'; g.textBaseline = 'middle'; for (let k = 0; k <= 4; k++) { const v = zMax - (zMax - zMin) * k / 4; g.fillText(o.zFmt ? o.zFmt(v) : fmtAxis(v, zMax - zMin), bx + 13, by + bh * k / 4); }
  if (o.zTitle && W >= 440) { g.save(); g.translate(W - 6, by + bh / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillStyle = P.mute; g.fillText(o.zTitle, 0, 0); g.restore(); }
  g.fillStyle = 'rgba(134,149,167,0.7)'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('drag to rotate', 6, 6);
};
})();
