/* Lodestar · planet crews (owner request, Dec 11 2026: "people on the planets doing what they are for").
   Little astronauts live on each planet of the Obsidian brain and do that folder's job. What they show comes from the same live data
   as the planet panels wherever it can:
     Agents      the crew types at a console and beams to its moons while agent calls are being scored; it rests (z z z) when none
                 were scored in the period.
     Findings    teal flags = confirmed findings, amber beacons = hypotheses, drooping coral flags = failed ones (up to a few of each);
                 an astronomer at a telescope and an explorer with a magnifier keep looking.
     Regimes     the windsock and the board show the latest market regime (trend kind and volatility); wind streaks when volatile.
     Sessions    the clock tower shows UTC time, the lit lamp is the current trading session, the lamplighter stands by it.
     Days        the calendar shows today's date; one crate per day note (up to 9), carried in by a porter.
     Markets     three runners lap the planet: 5-minute (fastest), 15-minute and day; a runner walks when its market scored nothing.
     Scoreboards the board's bars are this period's hit rates per market; the crew raises a trophy when one is at 55% or better.
     Reviews     an inspector ticks a clipboard: teal ticks and coral crosses in the proportion of right and wrong calls this period.
     Journal     a scribe writes at a lectern, a messenger carries pages to the mailbox (its flag is up once reads exist).
   Every crew hops when the centre's pulse reaches a folder whose notes changed in the last hour. Walking, writing and waving are
   decoration. solar.js calls BQ.Crew.draw() after each planet; nothing is drawn on planets under 16 px; frozen under reduced motion. */
(() => {
'use strict';
const BQ = window.BQ = window.BQ || {};
const TAU = Math.PI * 2, HALF = Math.PI / 2;
const cl = (v, a, b) => Math.min(b, Math.max(a, v)), fin = x => typeof x === 'number' && isFinite(x);
const mixc = (a, b, k) => `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)})`;
// suit colours lit from the centre (the brain), never darker than dusk so the crews stay visible on a planet's night side
const PAL = Array.from({ length: 11 }, (_, i) => { const k = i / 10; return {
  suit: mixc([110, 90, 82], [255, 244, 234], k), shade: mixc([66, 50, 46], [212, 184, 166], k), visor: mixc([20, 10, 9], [40, 17, 13], k),
  glint: mixc([130, 78, 50], [255, 190, 136], k), metal: mixc([84, 70, 64], [204, 178, 158], k), wood: mixc([84, 52, 36], [184, 124, 80], k),
  dark: mixc([24, 17, 16], [52, 36, 32], k), paper: mixc([150, 136, 128], [250, 240, 230], k) }; });
const ENVC = { '5m': '#ffd68c', '15m': '#ff9f6a', day: '#ff6a4a' };
const SESS = [['asia', 'ASIA'], ['eu', 'EU'], ['us', 'US'], ['late', 'LATE']];
const sessionOf = t => { const h = new Date(t).getUTCHours(); return h < 7 ? 'asia' : h < 13 ? 'eu' : h < 21 ? 'us' : 'late'; };   // same hours as agent memory
const TRN = { T: 'TRENDING', R: 'RANGING', N: 'RANDOM' }, VOL = { H: 'HIGH VOL', L: 'LOW VOL', M: 'NORMAL VOL' };
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const MONO = '"IBM Plex Mono",monospace';
const hash = k => { let x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- drawing helpers (local frame: origin on the ground, up is −y, the figure faces +x) ---------- */
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); }
function limb(g, x, y, a, L, w, col) { const ex = x + Math.sin(a) * L, ey = y + Math.cos(a) * L; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); return [ex, ey]; }
function glow(g, x, y, r, rgb, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function text(g, s, txt, x, y, size, col, weight) { g.font = `${weight || 500} ${Math.max(1, size * s).toFixed(1)}px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(txt, x, y); }
function pennant(g, x, y, L, h, col, t, droop) {   // a flag fixed at (x, y) on its pole, flying toward +x
  g.fillStyle = col; g.beginPath();
  if (droop) { g.moveTo(x, y); g.quadraticCurveTo(x + 0.5 * h, y + 0.4 * L, x + 0.15 * h, y + 0.85 * L); g.lineTo(x, y + 0.6 * L); }
  else { const w1 = Math.sin(t * 5) * 0.22 * h, w2 = Math.sin(t * 5 + 1.7) * 0.3 * h; g.moveTo(x, y); g.quadraticCurveTo(x + L * 0.5, y + w1, x + L, y + h * 0.5 + w2); g.quadraticCurveTo(x + L * 0.5, y + h + w1, x, y + h); }
  g.closePath(); g.fill();
}
// ping-pong between two rim angles at v rad/s, resting `rest` seconds at each end
function patrol(t, a1, a2, v, rest) {
  const leg = Math.abs(a2 - a1) / Math.max(v, 1e-6), T = 2 * (leg + rest), u = ((t % T) + T) % T, d = Math.sign(a2 - a1) || 1;
  if (u < leg) return { a: a1 + (a2 - a1) * (u / leg), face: d, walking: true, at: 0 };
  if (u < leg + rest) return { a: a2, face: d, walking: false, at: 2 };
  if (u < 2 * leg + rest) return { a: a2 + (a1 - a2) * ((u - leg - rest) / leg), face: -d, walking: true, at: 0 };
  return { a: a1, face: -d, walking: false, at: 1 };
}

/* ---------- what the crew holds (drawn at the hand of the front arm) ---------- */
const PROPS = {
  mag(g, x, y, a, s, P) { const dx = Math.sin(a), dy = Math.cos(a), lx = x + dx * 1.5 * s, ly = y + dy * 1.5 * s; g.strokeStyle = P.metal; g.lineWidth = 0.45 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(lx, ly); g.stroke();
    g.fillStyle = 'rgba(143,227,234,.4)'; g.beginPath(); g.arc(lx + dx * 0.95 * s, ly + dy * 0.95 * s, 0.95 * s, 0, TAU); g.fill(); g.stroke(); },
  clip(g, x, y, a, s, P) { g.fillStyle = P.wood; rr(g, x - 0.3 * s, y - 2.3 * s, 1.8 * s, 2.4 * s, 0.25 * s); g.fillStyle = P.paper; g.fillRect(x - 0.05 * s, y - 2.0 * s, 1.3 * s, 1.8 * s);
    g.fillStyle = P.dark; for (let i = 0; i < 3; i++) g.fillRect(x + 0.15 * s, y - 1.7 * s + i * 0.5 * s, 0.9 * s, 0.14 * s); },
  quill(g, x, y, a, s, P) { g.strokeStyle = P.paper; g.lineWidth = 0.3 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1.0 * s, y - 2.3 * s); g.stroke();
    g.fillStyle = P.paper; g.beginPath(); g.ellipse(x + 0.85 * s, y - 1.85 * s, 0.35 * s, 0.95 * s, 0.4, 0, TAU); g.fill(); },
  pen(g, x, y, a, s, P) { g.strokeStyle = '#ffd68c'; g.lineWidth = 0.35 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * 1.2 * s, y + Math.cos(a) * 1.2 * s); g.stroke(); },
  lantern(g, x, y, a, s, P, c, o) { const ly = y + 1.4 * s; g.strokeStyle = P.metal; g.lineWidth = 0.25 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x, ly - 0.5 * s); g.stroke();
    glow(g, x, ly, 3.2 * s, '255,200,120', c.still ? 0.5 : 0.42 + 0.12 * Math.sin(c.T * 7)); g.fillStyle = o.lc || '#ffd68c'; rr(g, x - 0.5 * s, ly - 0.6 * s, 1.0 * s, 1.2 * s, 0.25 * s); },
  trophy(g, x, y, a, s, P) { const ty = y - 0.4 * s; glow(g, x, ty - 1 * s, 3 * s, '255,214,140', 0.35); g.fillStyle = '#ffd68c';
    g.beginPath(); g.moveTo(x - 1.1 * s, ty - 2.4 * s); g.lineTo(x + 1.1 * s, ty - 2.4 * s); g.quadraticCurveTo(x + 1.0 * s, ty - 0.6 * s, x, ty - 0.5 * s); g.quadraticCurveTo(x - 1.0 * s, ty - 0.6 * s, x - 1.1 * s, ty - 2.4 * s); g.fill();
    g.fillRect(x - 0.18 * s, ty - 0.6 * s, 0.36 * s, 0.6 * s); g.fillRect(x - 0.7 * s, ty - 0.1 * s, 1.4 * s, 0.35 * s); },
  crate(g, x, y, a, s, P) { g.fillStyle = P.wood; g.fillRect(x - 0.4 * s, y - 2.2 * s, 2.4 * s, 2.2 * s); g.strokeStyle = P.dark; g.lineWidth = 0.22 * s; g.strokeRect(x - 0.4 * s, y - 2.2 * s, 2.4 * s, 2.2 * s);
    g.beginPath(); g.moveTo(x - 0.4 * s, y - 2.2 * s); g.lineTo(x + 2.0 * s, y); g.stroke(); },
  cube(g, x, y, a, s, P, c) { glow(g, x + 0.5 * s, y - 0.6 * s, 2.6 * s, '255,190,90', c.still ? 0.5 : 0.35 + 0.2 * Math.sin(c.T * 6)); g.fillStyle = '#ffd68c'; g.save(); g.translate(x + 0.5 * s, y - 0.6 * s); g.rotate(0.6); g.fillRect(-0.6 * s, -0.6 * s, 1.2 * s, 1.2 * s); g.restore(); },
  pointer(g, x, y, a, s, P) { g.strokeStyle = P.metal; g.lineWidth = 0.3 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * 4 * s, y + Math.cos(a) * 4 * s); g.stroke(); },
  baton(g, x, y, a, s, P, c, o) { g.strokeStyle = o.bc || '#ffd68c'; g.lineWidth = 0.75 * s; g.beginPath(); g.moveTo(x - Math.cos(a) * 0.7 * s, y + Math.sin(a) * 0.7 * s); g.lineTo(x + Math.cos(a) * 0.7 * s, y - Math.sin(a) * 0.7 * s); g.stroke(); },
  scroll(g, x, y, a, s, P) { g.fillStyle = P.paper; g.save(); g.translate(x + 0.4 * s, y - 0.4 * s); g.rotate(-0.5); rr(g, -1.1 * s, -0.4 * s, 2.2 * s, 0.8 * s, 0.4 * s); g.restore(); },
  cups(g, x, y, a, s, P, c, o) { const top = y - 2.6 * s; g.strokeStyle = P.metal; g.lineWidth = 0.3 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x, top); g.stroke();
    const sp = c.still ? 0 : c.T * (o.spin || 4); g.fillStyle = '#ffd68c';
    for (let i = 0; i < 3; i++) { const q = sp + i * TAU / 3, cx = x + Math.cos(q) * 1.2 * s, cy = top + Math.sin(q) * 0.35 * s; g.beginPath(); g.moveTo(x, top); g.lineTo(cx, cy); g.stroke(); g.beginPath(); g.arc(cx, cy, 0.38 * s, 0, TAU); g.fill(); } },
};

/* ---------- one crew member ---------- */
function fig(c, a, o = {}) {
  at(c, a, (g, s, P) => {
    if (o.face < 0) g.scale(-1, 1);
    const hop = Math.max(o.hop || 0, c.hop || 0); if (hop) g.translate(0, -Math.sin(Math.PI * cl(hop, 0, 1)) * 2.8 * s);
    if (c.tiny) {   // far away: a speck with a helmet
      g.fillStyle = P.suit; g.beginPath(); g.ellipse(0, -3.8 * s, 1.6 * s, 3.4 * s, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(0, -8.4 * s, 1.7 * s, 0, TAU); g.fill(); return;
    }
    if (o.lean) g.rotate(o.lean);
    const w = o.walk == null || c.still ? 0 : Math.sin(o.walk), sit = !!o.sit, hip = sit ? -2.3 * s : -4 * s, sh = hip - 3.3 * s, hd = sh - 1.75 * s;
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (sit) { g.fillStyle = P.dark; rr(g, -1.5 * s, -2.3 * s, 2.6 * s, 2.3 * s, 0.4 * s); }               // something to sit on
    limb(g, 0, sh + 0.6 * s, o.aB != null ? o.aB : -w * 0.65, 2.8 * s, 1.0 * s, P.shade);                // back arm
    const leg = (col, dx, sw) => { if (sit) { g.strokeStyle = col; g.lineWidth = 1.3 * s; g.beginPath(); g.moveTo(dx * s, hip); g.lineTo((2.4 + dx) * s, hip); g.lineTo((2.7 + dx) * s, 0); g.stroke(); } else limb(g, 0, hip, sw, 4 * s, 1.3 * s, col); };
    leg(P.shade, -0.2, w * 0.55);
    g.fillStyle = P.shade; rr(g, -2.3 * s, sh + 0.35 * s, 1.2 * s, 2.5 * s, 0.4 * s);                       // backpack
    leg(P.suit, 0, -w * 0.55);
    g.fillStyle = P.suit; rr(g, -1.3 * s, sh, 2.6 * s, 3.8 * s, 1.1 * s);                                   // suit
    g.beginPath(); g.arc(0, hd, 1.65 * s, 0, TAU); g.fill();                                                  // helmet
    g.fillStyle = P.visor; g.beginPath(); g.ellipse(0.6 * s, hd, 1.0 * s, 0.82 * s, 0, 0, TAU); g.fill();
    g.fillStyle = P.glint; g.beginPath(); g.arc(0.95 * s, hd - 0.35 * s, 0.28 * s, 0, TAU); g.fill();
    const aF = o.aF != null ? o.aF : w * 0.65, hnd = limb(g, 0, sh + 0.6 * s, aF, 2.8 * s, 1.05 * s, P.suit);
    if (o.hold && PROPS[o.hold]) PROPS[o.hold](g, hnd[0], hnd[1], aF, s, P, c, o);
    if (o.zz && !c.still) for (let i = 0; i < 3; i++) { const u = ((c.T * 0.45 + i / 3) % 1); g.globalAlpha = Math.sin(Math.PI * u) * 0.9; text(g, s, 'z', (1.2 + u * 2.2) * s, hd - (2 + u * 5) * s, 1.3 + u * 0.9, '#ffe6c4', 600); }
    g.globalAlpha = 1;
  });
}
function at(c, a, fn, lift = 0) {
  const g = c.g, R = c.r - 0.6 + lift; g.save(); g.translate(c.X + Math.cos(a) * R, c.Y + Math.sin(a) * R); g.rotate(a + HALF); fn(g, c.s, c.P(a)); g.restore();
}
// a point in a rim frame, in screen coordinates
function scr(c, a, lx, ly) { const R = c.r - 0.6, th = a + HALF, bx = c.X + Math.cos(a) * R, by = c.Y + Math.sin(a) * R; return [bx + lx * Math.cos(th) - ly * Math.sin(th), by + lx * Math.sin(th) + ly * Math.cos(th)]; }

/* ---------- the crews ---------- */
const CREW = {
  agents(c, md, o) {
    const busy = !!(md.s && md.s.agents && md.s.agents.length), T = c.T, aC = c.A(-1.1), aD = c.A(1.7);
    at(c, aC, (g, s, P) => {   // console
      g.fillStyle = P.metal; g.fillRect(-2.6 * s, -4.5 * s, 5.2 * s, 0.6 * s); g.fillRect(-2.2 * s, -3.9 * s, 0.45 * s, 3.9 * s); g.fillRect(1.75 * s, -3.9 * s, 0.45 * s, 3.9 * s);
      g.fillStyle = P.dark; rr(g, -2.3 * s, -9 * s, 4.6 * s, 4.1 * s, 0.45 * s);
      if (!c.tiny) { g.strokeStyle = busy ? 'rgba(255,196,110,.95)' : 'rgba(255,196,110,.22)'; g.lineWidth = 0.35 * s; g.beginPath();
        for (let i = 0; i <= 8; i++) { const x = -1.9 * s + i * 0.475 * s, y = -6.9 * s + Math.sin(i * 1.3 + (busy && !c.still ? T * 3 : 0)) * 1.1 * s; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
        if (busy) glow(g, 0, -6.9 * s, 5 * s, '255,170,90', 0.22); }
    });
    // the dish turns to the nearest agent moon and beams to it while calls are being scored
    const bx = c.X + Math.cos(aD) * c.r, by = c.Y + Math.sin(aD) * c.r; let tgt = null, best = Infinity;
    for (const m of o.moons || []) { const d = Math.hypot(m[0] - bx, m[1] - by); if (d < best) { best = d; tgt = m; } }
    let rot = 0.35; if (tgt && busy) { rot = Math.atan2(tgt[1] - by, tgt[0] - bx) - aD; rot = Math.atan2(Math.sin(rot), Math.cos(rot)); rot = cl(rot, -1.25, 1.25); } else if (!c.still) rot = 0.35 + Math.sin(T * 0.3) * 0.12;
    at(c, aD, (g, s, P) => {
      g.strokeStyle = P.metal; g.lineWidth = 0.7 * s; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -5.4 * s); g.stroke();
      g.save(); g.translate(0, -5.4 * s); g.rotate(rot); g.fillStyle = P.suit; g.beginPath(); g.arc(0, -3 * s, 3 * s, Math.PI * 0.18, Math.PI * 0.82); g.closePath(); g.fill();
      g.strokeStyle = P.metal; g.lineWidth = 0.3 * s; g.beginPath(); g.moveTo(0, -0.2 * s); g.lineTo(0, -3.2 * s); g.stroke(); g.fillStyle = '#ffd68c'; g.beginPath(); g.arc(0, -3.4 * s, 0.45 * s, 0, TAU); g.fill(); g.restore();
    });
    if (busy && tgt && !c.tiny) {
      const [tx, ty] = scr(c, aD, 3.4 * c.s * Math.sin(rot), -5.4 * c.s - 3.4 * c.s * Math.cos(rot)), g = c.g;
      const gr = g.createLinearGradient(tx, ty, tgt[0], tgt[1]); gr.addColorStop(0, 'rgba(255,214,140,.55)'); gr.addColorStop(1, 'rgba(255,214,140,0.05)');
      g.strokeStyle = gr; g.lineWidth = 1; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(tx, ty); g.lineTo(tgt[0], tgt[1]); g.stroke(); g.setLineDash([]);
      if (!c.still) { const u = (T * 0.7) % 1; glow(g, tx + (tgt[0] - tx) * u, ty + (tgt[1] - ty) * u, 5, '255,230,190', 0.9 * (1 - u)); }
    }
    if (busy) {
      fig(c, c.A(-1.75), { face: 1, sit: true, aF: 1.25 + (c.still ? 0 : Math.sin(T * 11) * 0.12), aB: 1.15 + (c.still ? 0 : Math.sin(T * 9 + 1) * 0.12) });     // typing
      const pt = patrol(T, c.A(-0.3), c.A(1.15), 0.7 * c.H / c.r, 1.2);                                                                       // carries data out to the dish
      fig(c, pt.a, { face: pt.face, walk: pt.walking ? T * 7 : null, hold: pt.face > 0 ? 'cube' : null, aF: pt.face > 0 ? 1.3 : null });
    } else {
      fig(c, c.A(-1.75), { face: 1, sit: true, zz: true, aF: 0.35, aB: 0.25, lean: -0.12 });
      fig(c, c.A(0.45), { face: -1, sit: true, zz: true, aF: 0.3, aB: 0.2, lean: 0.1 });
    }
  },

  findings(c, md) {
    const fs = md.fs || [], n = st => fs.filter(f => f.status === st).length, conf = n('confirmed'), hyp = n('hypothesis'), fail = n('failed'), T = c.T;
    const tilt = 0.62 + (c.still ? 0 : 0.25 * Math.sin(T * 0.35));
    at(c, c.A(-1.0), (g, s, P) => {   // telescope on a tripod
      g.strokeStyle = P.metal; g.lineWidth = 0.45 * s; g.beginPath(); g.moveTo(0, -5 * s); g.lineTo(-2.2 * s, 0); g.moveTo(0, -5 * s); g.lineTo(2.2 * s, 0); g.moveTo(0, -5 * s); g.lineTo(0.5 * s, 0); g.stroke();
      g.save(); g.translate(0, -5.4 * s); g.rotate(tilt); g.fillStyle = P.suit; rr(g, -0.65 * s, -6 * s, 1.3 * s, 7.6 * s, 0.4 * s);
      g.fillStyle = P.metal; g.fillRect(-0.75 * s, -6.2 * s, 1.5 * s, 0.8 * s); g.fillRect(-0.4 * s, 1.4 * s, 0.8 * s, 0.9 * s);
      g.fillStyle = 'rgba(143,227,234,.9)'; g.beginPath(); g.arc(0, -6.3 * s, 0.5 * s, 0, TAU); g.fill(); g.restore();
    });
    fig(c, c.A(-1.62), { face: 1, lean: 0.38, aF: 1.75, aB: 1.5 });                    // at the eyepiece
    const pt = patrol(T, c.A(0.35), c.A(2.4), 0.5 * c.H / c.r, 2.4), look = !pt.walking;
    fig(c, pt.a, { face: pt.face, walk: pt.walking ? T * 6 : null, hold: 'mag', aF: look ? 1.15 + (c.still ? 0 : Math.sin(T * 2) * 0.15) : 0.85, lean: look ? 0.42 : 0.05 });
    let k = -2.6; const step = 0.42;
    for (let i = 0; i < Math.min(conf, 4); i++, k -= step) at(c, c.A(k), (g, s, P) => { g.strokeStyle = P.metal; g.lineWidth = 0.45 * s; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -9.5 * s); g.stroke(); pennant(g, 0.2 * s, -9.5 * s, 3.6 * s, 2.2 * s, '#8fe3ea', c.still ? 0 : T + i, false); });
    for (let i = 0; i < Math.min(hyp, 3); i++, k -= step) at(c, c.A(k), (g, s, P) => { g.strokeStyle = P.metal; g.lineWidth = 0.4 * s; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -4 * s); g.stroke();
      glow(g, 0, -4.8 * s, 3.2 * s, '255,214,140', c.still ? 0.45 : 0.3 + 0.25 * Math.sin(T * 2.2 + i * 1.3)); g.fillStyle = '#ffd68c'; g.beginPath(); g.arc(0, -4.8 * s, 0.8 * s, 0, TAU); g.fill(); });
    for (let i = 0; i < Math.min(fail, 2); i++, k -= step) at(c, c.A(k), (g, s, P) => { g.strokeStyle = P.metal; g.lineWidth = 0.45 * s; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -8 * s); g.stroke(); pennant(g, 0.2 * s, -8 * s, 3.4 * s, 2 * s, '#ff8a7a', 0, true); });
  },

  regimes(c, md) {
    const rg = String(md.rg || ''), tr = rg[0], vo = rg[1], T = c.still ? 0 : c.T, wind = vo === 'H' ? 1 : vo === 'L' ? 0.2 : 0.6;
    at(c, c.A(1.35), (g, s, P) => {   // windsock: stiff in a trend, swinging when the market ranges, wandering when it is random; limp when quiet
      g.strokeStyle = P.metal; g.lineWidth = 0.5 * s; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -11 * s); g.stroke();
      const base = 2.6 - 1.35 * wind, osc = tr === 'R' ? 0.55 * Math.sin(T * 0.8) : tr === 'N' ? 0.4 * Math.sin(T * 1.9) * Math.sin(T * 0.53) : 0.06 * Math.sin(T * 4);
      let x = 0, y = -11 * s, wd = 1.7 * s;
      for (let i = 0; i < 4; i++) { const th = base + osc + i * 0.08 * Math.sin(T * 6 * wind + i), L = 1.5 * s, nx = x + Math.sin(th) * L, ny = y - Math.cos(th) * L, w2 = wd * 0.84, px = Math.cos(th), py = Math.sin(th);
        g.fillStyle = i % 2 ? '#fff1e4' : '#ff6a4a'; g.beginPath(); g.moveTo(x - px * wd / 2, y - py * wd / 2); g.lineTo(nx - px * w2 / 2, ny - py * w2 / 2); g.lineTo(nx + px * w2 / 2, ny + py * w2 / 2); g.lineTo(x + px * wd / 2, y + py * wd / 2); g.closePath(); g.fill(); x = nx; y = ny; wd = w2; }
    });
    fig(c, c.A(0.05), { face: 1, hold: 'cups', aF: 2.55, aB: 0.25, spin: 3 + 12 * wind });
    at(c, c.A(-1.35), (g, s, P) => {   // the regime board
      g.fillStyle = P.metal; g.fillRect(-2.6 * s, -5.2 * s, 0.45 * s, 5.2 * s); g.fillRect(2.15 * s, -5.2 * s, 0.45 * s, 5.2 * s);
      g.fillStyle = P.dark; rr(g, -3.6 * s, -11 * s, 7.2 * s, 5.8 * s, 0.5 * s); g.strokeStyle = 'rgba(255,190,90,.7)'; g.lineWidth = 0.3 * s; g.stroke();
      if (c.H >= 15) { text(g, s, rg ? TRN[tr] || '—' : 'NO READ', 0, -9.1 * s, 1.15, '#ffd68c', 600); text(g, s, rg ? VOL[vo] || '' : 'YET', 0, -7.1 * s, 0.95, '#ffbe8a'); }
      else { g.fillStyle = 'rgba(255,214,140,.8)'; g.fillRect(-2.4 * s, -9.4 * s, 4.8 * s, 0.6 * s); g.fillRect(-1.8 * s, -7.4 * s, 3.6 * s, 0.5 * s); }
    });
    if (!c.still && !c.tiny && wind >= 0.6) { const g = c.g; g.lineWidth = Math.max(0.6, c.s * 0.25);   // wind streaks above the planet
      for (let i = 0; i < 4; i++) { const u = (c.T * 0.5 * wind + i * 0.29) % 1, y = c.Y - c.r - (0.5 + i * 0.45) * c.H, x = c.X - 1.5 * c.r + u * 3 * c.r, L = 0.9 * c.H;
        const gr = g.createLinearGradient(x - L, y, x, y); gr.addColorStop(0, 'rgba(255,214,180,0)'); gr.addColorStop(1, `rgba(255,214,180,${0.5 * Math.sin(Math.PI * u)})`); g.strokeStyle = gr; g.beginPath(); g.moveTo(x - L, y); g.lineTo(x, y); g.stroke(); } }
  },

  sessions(c) {
    const now = Date.now(), cur = sessionOf(now), d = new Date(now), T = c.T;
    at(c, c.A(0), (g, s, P) => {   // clock tower showing UTC time
      g.fillStyle = P.dark; g.fillRect(-2.1 * s, -11 * s, 4.2 * s, 11 * s); g.strokeStyle = P.metal; g.lineWidth = 0.25 * s; g.strokeRect(-2.1 * s, -11 * s, 4.2 * s, 11 * s);
      g.fillStyle = '#b5523a'; g.beginPath(); g.moveTo(-2.7 * s, -11 * s); g.lineTo(2.7 * s, -11 * s); g.lineTo(0, -14 * s); g.closePath(); g.fill();
      g.fillStyle = P.paper; g.beginPath(); g.arc(0, -8.3 * s, 1.6 * s, 0, TAU); g.fill();
      const hm = (d.getUTCHours() % 12 + d.getUTCMinutes() / 60) / 12 * TAU, mm = (d.getUTCMinutes() + d.getUTCSeconds() / 60) / 60 * TAU;
      g.strokeStyle = P.dark; g.lineCap = 'round'; g.lineWidth = 0.32 * s; g.beginPath(); g.moveTo(0, -8.3 * s); g.lineTo(Math.sin(hm) * 0.85 * s, -8.3 * s - Math.cos(hm) * 0.85 * s); g.stroke();
      g.lineWidth = 0.2 * s; g.beginPath(); g.moveTo(0, -8.3 * s); g.lineTo(Math.sin(mm) * 1.3 * s, -8.3 * s - Math.cos(mm) * 1.3 * s); g.stroke();
      if (c.H >= 15) text(g, s, (SESS.find(x => x[0] === cur) || ['', ''])[1], 0, -4.6 * s, 0.95, '#ffd68c', 600);
    });
    const lamps = [-2.5, -1.55, 1.55, 2.5];
    SESS.forEach(([id], i) => at(c, c.A(lamps[i]), (g, s, P) => {
      const on = id === cur; g.strokeStyle = P.metal; g.lineWidth = 0.35 * s; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -7 * s); g.lineTo(0.9 * s, -7 * s); g.stroke();
      if (on) glow(g, 0.9 * s, -6.2 * s, 3.6 * s, '255,200,120', c.still ? 0.5 : 0.42 + 0.1 * Math.sin(T * 5 + i));
      g.fillStyle = on ? '#ffd68c' : P.dark; rr(g, 0.45 * s, -6.9 * s, 0.9 * s, 1.2 * s, 0.25 * s);
    }));
    const k = lamps[SESS.findIndex(x => x[0] === cur)], pt = patrol(T, c.A(k > 0 ? 0.75 : -0.75), c.A(k > 0 ? k - 0.42 : k + 0.42), 0.45 * c.H / c.r, 3.5);
    fig(c, pt.a, { face: pt.face, walk: pt.walking ? T * 6 : null, hold: 'lantern', aF: pt.walking ? 0.45 : 2.3 });
  },

  days(c, md) {
    const n = (md.count && md.count.days) || 0, d = new Date(), T = c.T;
    at(c, c.A(-1.0), (g, s, P) => {   // today's page on an easel; it turns once every 10 seconds
      g.strokeStyle = P.wood; g.lineWidth = 0.45 * s; g.beginPath(); g.moveTo(-2.2 * s, 0); g.lineTo(-1.3 * s, -6 * s); g.moveTo(2.2 * s, 0); g.lineTo(1.3 * s, -6 * s); g.stroke();
      g.fillStyle = P.paper; g.fillRect(-2.8 * s, -12.4 * s, 5.6 * s, 6.8 * s); g.fillStyle = '#ff6a4a'; g.fillRect(-2.8 * s, -12.4 * s, 5.6 * s, 1.7 * s);
      if (c.H >= 14) { text(g, s, MON[d.getMonth()], 0, -11.55 * s, 0.95, '#fff4ea', 600); text(g, s, String(d.getDate()), 0, -8.1 * s, 2.8, '#3a2420', 600); }
      else { g.fillStyle = 'rgba(58,36,32,.8)'; g.fillRect(-1.2 * s, -9.4 * s, 2.4 * s, 2.4 * s); }
      const u = c.still ? 1 : (T % 10) / 0.7;
      if (u < 1) { const h = (1 - 2 * u) * 5.1 * s; g.fillStyle = u < 0.5 ? 'rgba(236,222,210,.96)' : 'rgba(210,190,176,.9)'; g.fillRect(-2.8 * s, -10.7 * s, 5.6 * s, h); }
    });
    fig(c, c.A(-1.75), { face: 1, hold: 'pen', aF: 2.0 + (c.still ? 0 : Math.sin(T * 3) * 0.12), aB: 0.3 });
    if (n) {
      const kS = 1.55;
      at(c, c.A(kS), (g, s, P) => { let left = Math.min(n, 9), row = 0;
        while (left > 0) { const m = Math.min(left, 4 - row); for (let i = 0; i < m; i++) { const x = (i - (m - 1) / 2) * 2.5 * s, y = -(row + 1) * 2.3 * s; g.fillStyle = P.wood; g.fillRect(x - 1.15 * s, y, 2.3 * s, 2.2 * s); g.strokeStyle = P.dark; g.lineWidth = 0.2 * s; g.strokeRect(x - 1.15 * s, y, 2.3 * s, 2.2 * s); } left -= m; row++; } });
      const pt = patrol(T, c.A(-0.45), c.A(kS - 0.55), 0.42 * c.H / c.r, 1.4);
      fig(c, pt.a, { face: pt.face, walk: pt.walking ? T * 6 : null, hold: pt.face > 0 ? 'crate' : null, aF: pt.face > 0 ? 1.4 : null });
    } else fig(c, c.A(0.5), { face: -1, sit: true, aF: 0.4, aB: 0.3 });   // waiting for the first day note
  },

  envs(c, md) {
    at(c, c.A(0), (g, s, P) => {   // the finish arch
      g.fillStyle = P.metal; g.fillRect(-3.6 * s, -10.5 * s, 0.5 * s, 10.5 * s); g.fillRect(3.1 * s, -10.5 * s, 0.5 * s, 10.5 * s);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { g.fillStyle = (i + r) % 2 ? P.dark : P.paper; g.fillRect(-3.6 * s + i * 0.8 * s, -12 * s + r * 0.8 * s, 0.8 * s, 0.8 * s); }
    });
    const E = (md.s && md.s.envs) || [];
    [['5m', 2.6], ['15m', 1.6], ['day', 0.8]].forEach(([env, sp], i) => {
      const e = E.find(x => x.env === env), run = !e || e.n > 0, v = (run ? sp : 0.35) * c.H / c.r, a = -HALF + (((c.still ? 0 : c.T) * v + i * 2.1) % TAU);
      const w = c.T * (run ? 8 + sp * 3 : 5);
      fig(c, a, { face: 1, walk: w, lean: run ? 0.2 : 0.04, aF: run ? 1.0 + Math.sin(w) * 0.8 : null, aB: run ? -0.4 - Math.sin(w) * 0.8 : null, hold: 'baton', bc: ENVC[env] });
    });
  },

  perf(c, md) {
    const E = (md.s && md.s.envs) || [], T = c.still ? 6 : c.T;
    const rates = ['5m', '15m', 'day'].map(env => { const e = E.find(x => x.env === env); return e && e.dirN && fin(e.dirAcc) ? e.dirAcc : null; });
    at(c, c.A(-0.2), (g, s0, P) => {   // the scoreboard: this period's hit rate per market (bars rise every 12 s)
      const s = s0 * 1.3;
      g.fillStyle = P.metal; g.fillRect(-3.2 * s, -6.2 * s, 0.5 * s, 6.2 * s); g.fillRect(2.7 * s, -6.2 * s, 0.5 * s, 6.2 * s);
      g.fillStyle = P.dark; rr(g, -4.6 * s, -15 * s, 9.2 * s, 8.8 * s, 0.6 * s); g.strokeStyle = 'rgba(255,190,90,.7)'; g.lineWidth = 0.3 * s; g.stroke();
      const grow = Math.min(1, (T % 12) / 1.3), ez = 1 - Math.pow(1 - grow, 3);
      ['5m', '15m', 'day'].forEach((env, i) => { const x = (i - 1) * 2.8 * s, r = rates[i], hgt = r == null ? 0.4 * s : cl((r - 0.3) / 0.4, 0.05, 1) * 5 * s * ez;
        g.fillStyle = r == null ? 'rgba(255,214,140,.25)' : ENVC[env]; g.fillRect(x - 0.8 * s, -8 * s - hgt, 1.6 * s, hgt);
        if (c.H >= 12) { text(g, s, env.toUpperCase(), x, -7.1 * s, 0.75, '#ffbe8a'); text(g, s, r == null ? '—' : Math.round(r * 100) + '%', x, -8.8 * s - hgt, 0.8, '#fff1e4', 600); } });
    });
    fig(c, c.A(-1.75), { face: 1, hold: 'pointer', aF: 2.25 + (c.still ? 0 : Math.sin(T * 1.2) * 0.2) });
    const best = Math.max(0, ...rates.filter(fin)), cheer = best >= 0.55, ph = (T % 5) / 5;
    fig(c, c.A(1.55), { face: -1, hold: cheer ? 'trophy' : null, aF: cheer ? 3.0 : 2.75, aB: cheer ? 0.5 : 0.2, hop: cheer && !c.still && ph < 0.16 ? ph / 0.16 : 0 });
  },

  reviews(c, md) {
    const n = (md.count && md.count.reviews) || 0, E = (md.s && md.s.envs) || [], T = c.T; let N = 0, Hh = 0;
    for (const e of E) if (e.dirN && fin(e.dirAcc)) { N += e.dirN; Hh += e.dirAcc * e.dirN; }
    const rate = N ? Hh / N : 0.5, aI = c.A(-0.8);
    fig(c, aI, { face: 1, hold: 'clip', aF: 1.3, aB: c.still ? 1.1 : 1.05 + Math.max(0, Math.sin(T * 4)) * 0.35 });
    if (!c.still && !c.tiny) at(c, aI, (g, s) => {   // a tick or a cross floats up for each line checked
      for (let j = 0; j < 2; j++) { const k = Math.floor(T / 1.5) - j, u = (T - k * 1.5) / 1.8; if (u < 0 || u > 1) continue;
        const ok = hash(k) < rate, x = 2.2 * s, y = -11.5 * s - u * 5 * s; g.globalAlpha = 1 - u; g.strokeStyle = ok ? '#8fe3ea' : '#ff8a7a'; g.lineWidth = 0.5 * s; g.lineCap = 'round'; g.beginPath();
        if (ok) { g.moveTo(x - 0.8 * s, y); g.lineTo(x - 0.2 * s, y + 0.6 * s); g.lineTo(x + 0.9 * s, y - 0.7 * s); } else { g.moveTo(x - 0.6 * s, y - 0.6 * s); g.lineTo(x + 0.6 * s, y + 0.6 * s); g.moveTo(x + 0.6 * s, y - 0.6 * s); g.lineTo(x - 0.6 * s, y + 0.6 * s); }
        g.stroke(); }
      g.globalAlpha = 1;
    });
    at(c, c.A(0.75), (g, s, P) => { for (let i = 0; i < Math.max(1, Math.min(n, 6)); i++) { g.fillStyle = i % 2 ? P.paper : P.shade; g.fillRect(-1.7 * s + (i % 2) * 0.2 * s, -(i + 1) * 0.45 * s, 3.4 * s, 0.42 * s); } });
    const pt = patrol(T, c.A(1.55), c.A(2.7), 0.32 * c.H / c.r, 2.6);
    fig(c, pt.a, { face: pt.face, walk: pt.walking ? T * 5 : null, hold: 'mag', lean: pt.walking ? 0.05 : 0.28, aF: 1.1 });
  },

  journal(c, md) {
    const T = c.T, reads = Object.keys(md.J || {}).length;
    at(c, c.A(-0.5), (g, s0, P) => {   // lectern with the open journal
      const s = s0 * 1.35;
      g.fillStyle = P.wood; g.fillRect(-0.35 * s, -6.2 * s, 0.7 * s, 6.2 * s); g.fillRect(-1.6 * s, -0.5 * s, 3.2 * s, 0.5 * s);
      g.beginPath(); g.moveTo(-2.7 * s, -6 * s); g.lineTo(2.7 * s, -7.4 * s); g.lineTo(2.7 * s, -6.7 * s); g.lineTo(-2.7 * s, -5.3 * s); g.closePath(); g.fill();
      g.fillStyle = P.paper; g.beginPath(); g.moveTo(-2.4 * s, -6.3 * s); g.quadraticCurveTo(-1.2 * s, -7.4 * s, 0, -6.9 * s); g.lineTo(0, -6.5 * s); g.lineTo(-2.4 * s, -5.9 * s); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(0, -6.9 * s); g.quadraticCurveTo(1.2 * s, -7.9 * s, 2.4 * s, -7.5 * s); g.lineTo(2.4 * s, -7.1 * s); g.lineTo(0, -6.5 * s); g.closePath(); g.fill();
      const u = c.still ? 1 : (T % 8) / 0.8; if (u < 1) { g.fillStyle = 'rgba(236,222,210,.95)'; g.save(); g.translate(0, -6.8 * s); g.scale(Math.cos(Math.PI * u), 1); g.fillRect(0, -1.6 * s, 2.3 * s, 1.3 * s); g.restore(); }
    });
    fig(c, c.A(-1.25), { face: 1, hold: 'quill', aF: 1.6 + (c.still ? 0 : Math.sin(T * 5) * 0.1), aB: 1.35 });
    at(c, c.A(1.9), (g, s, P) => {   // mailbox: its flag is up once the journal has reads
      g.fillStyle = P.wood; g.fillRect(-0.3 * s, -5 * s, 0.6 * s, 5 * s); g.fillStyle = '#b5523a'; rr(g, -1.5 * s, -7.8 * s, 3 * s, 2.9 * s, 0.9 * s);
      g.strokeStyle = P.metal; g.lineWidth = 0.3 * s; g.beginPath(); g.moveTo(1.5 * s, -6 * s); g.lineTo(1.5 * s, reads ? -9.2 * s : -6.6 * s); g.stroke();
      if (reads) { g.fillStyle = '#ffd68c'; g.fillRect(1.5 * s, -9.2 * s, 1.2 * s, 0.8 * s); }
    });
    const pt = patrol(T, c.A(0.25), c.A(1.35), 0.42 * c.H / c.r, 1.6);
    fig(c, pt.a, { face: pt.face, walk: pt.walking ? T * 6 : null, hold: pt.face > 0 ? 'scroll' : null, aF: pt.face > 0 ? 1.2 : null });
  },
};

/* ---------- entry point ---------- */
const MIN_R = 16;
BQ.Crew = {
  // the height crews add above (top) and below (bottom) a planet of screen radius r, so the selection ring and labels clear them
  top: r => (r < MIN_R ? 0 : cl(r * 0.22, 3, 46) * 1.5),
  below: (id, r) => (id === 'envs' && r >= MIN_R ? cl(r * 0.22, 3, 46) * 1.05 : 0),
  draw(g, p, X, Y, r, t, md, o = {}) {
    const fn = CREW[p.id]; if (!fn || !md || r < MIN_R) return;
    if (o.W && (X + 2 * r < 0 || X - 2 * r > o.W || Y + 2 * r < 0 || Y - 2 * r > o.H)) return;
    const H = cl(r * 0.22, 3, 46), sun = o.sun || [0, 0], sunA = Math.atan2(sun[1] - Y, sun[0] - X), still = !!o.still;
    const c = { g, X, Y, r, H, s: H / 10, tiny: H < 6.5, still, T: still ? 0 : t / 1000, hop: o.hop || 0,
      A: k => -HALF + k * H / r, P: a => PAL[Math.round(cl(0.62 + 0.38 * Math.max(0, Math.cos(a - sunA)), 0, 1) * 10)] };
    g.save(); try { fn(c, md, o); } finally { g.restore(); }
  },
  _t: { patrol, sessionOf, CREW },
};
})();
