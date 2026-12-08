/* Bitcoin Quantum — cinematic background and entry gate.
   Background: hundreds of fiber-optic light rays in crimson, amber, gold and soft white pour in from both sides toward one
   breathing focal point over an obsidian void, with light pulses running along them. The focal point drifts gently with the
   mouse or touch. Rays are drawn once to an off-screen canvas (redrawn on resize); each frame only moves pulses and the glow,
   capped at 30 frames a second, paused in background tabs, and still under "reduce motion".
   Gate: passcode screen over the same canvas (codes: FRBR / frbr, 123, wes; any case). The bot keeps running behind it (feeds, forecasts, learning).
   The passcode lives in this page's code, so it keeps casual eyes out; it is not real security. */
(function () {
const PASS = ['frbr', '123', 'wes'], KEY = 'bq.auth';      // any of these, upper or lower case (FRBR, frbr, 123, wes)
const okPass = v => PASS.includes(String(v || '').trim().toLowerCase());
const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
let authed = false; try { authed = sessionStorage.getItem(KEY) === '1'; } catch (e) {}
root.classList.toggle('gated', !authed);

/* ---------- canvas ---------- */
const cv = document.createElement('canvas'); cv.id = 'bq-fx'; cv.setAttribute('aria-hidden', 'true');
const vig = document.createElement('div'); vig.id = 'bq-vig'; vig.setAttribute('aria-hidden', 'true');
const g = cv.getContext('2d'), base = document.createElement('canvas'), b = base.getContext('2d');
const COL = [[255, 64, 56], [255, 98, 54], [255, 150, 60], [255, 190, 90], [255, 214, 140], [255, 238, 214], [255, 255, 255], [120, 210, 220]];
const PCK = [0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 7];                  // weighted: mostly crimson/amber/gold, some white, a little teal
let W = 0, H = 0, dpr = 1, M = 60, rays = [], pulses = [], fx = 0, fy = 0, mx = 0, my = 0, tx = 0, ty = 0, last = 0, sd = 11;
const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
function build() {
  dpr = Math.min(1.5, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; M = Math.round(Math.max(W, H) * 0.05);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
  base.width = Math.round((W + 2 * M) * dpr); base.height = Math.round((H + 2 * M) * dpr);
  fx = W / 2; fy = H * 0.46; sd = 11;
  const n = W < 700 ? 150 : W < 1200 ? 240 : 320; rays = [];
  for (let i = 0; i < n; i++) {
    const left = i % 2 === 0, spread = Math.pow(rnd(), 0.8) * (rnd() < 0.5 ? -1 : 1);          // denser near the middle band
    const ey = fy + spread * H * 0.95, ex = left ? -M * 0.6 : W + M * 0.6;
    const c = COL[PCK[Math.floor(rnd() * PCK.length)]], w = 0.4 + rnd() * rnd() * 1.6, a = 0.10 + rnd() * 0.42;
    const bend = (rnd() - 0.5) * H * 0.08;                                                    // a slight curve, like fibers
    rays.push({ ex, ey, c, w, a, bend, sp: 0.15 + rnd() * 0.5, ph: rnd() });
  }
  b.setTransform(dpr, 0, 0, dpr, 0, 0); b.clearRect(0, 0, W + 2 * M, H + 2 * M); b.globalCompositeOperation = 'lighter';
  for (const r of rays) {
    const x0 = r.ex + M, y0 = r.ey + M, x1 = fx + M, y1 = fy + M, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + r.bend;
    const gr = b.createLinearGradient(x0, y0, x1, y1); const [R, G, B] = r.c;
    gr.addColorStop(0, `rgba(${R},${G},${B},${r.a * 0.15})`); gr.addColorStop(0.35, `rgba(${R},${G},${B},${r.a})`);
    gr.addColorStop(0.8, `rgba(${R},${G},${B},${r.a * 0.75})`); gr.addColorStop(1, `rgba(255,240,230,${Math.min(1, r.a * 1.6)})`);
    b.strokeStyle = gr; b.lineWidth = r.w; b.beginPath(); b.moveTo(x0, y0); b.quadraticCurveTo(cx, cy, x1, y1); b.stroke();
  }
  pulses = Array.from({ length: W < 700 ? 50 : 110 }, () => ({ r: rays[Math.floor(rnd() * rays.length)], t: rnd(), sp: 0.04 + rnd() * 0.12, len: 0.03 + rnd() * 0.06 }));
  draw(performance.now());
}
const qp = (r, t, x1, y1) => { const x0 = r.ex, y0 = r.ey, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + r.bend, u = 1 - t; return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]; };
function draw(now) {
  const s = now / 1000; mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
  const dx = mx * 26 + Math.sin(s * 0.21) * 6, dy = my * 18 + Math.cos(s * 0.17) * 5, br = 0.85 + 0.15 * Math.sin(s * 0.9);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#050507'; g.fillRect(0, 0, cv.width, cv.height);
  g.drawImage(base, Math.round((-M + dx) * dpr), Math.round((-M + dy) * dpr));
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'lighter';
  const FX = fx + dx, FY = fy + dy;
  if (!still) for (const p of pulses) {                                                        // light running toward the center
    p.t += p.sp / 30; if (p.t > 1) { p.t = 0; p.r = rays[Math.floor(Math.random() * rays.length)]; }
    const t0 = Math.max(0, p.t - p.len), [ax, ay] = qp(p.r, t0, fx, fy), [bx, by] = qp(p.r, p.t, fx, fy), [R, G, B] = p.r.c;
    const gr = g.createLinearGradient(ax + dx, ay + dy, bx + dx, by + dy); gr.addColorStop(0, `rgba(${R},${G},${B},0)`); gr.addColorStop(1, `rgba(255,${200 + (G >> 3)},${170 + (B >> 2)},${0.55 + 0.4 * p.t})`);
    g.strokeStyle = gr; g.lineWidth = p.r.w + 0.9; g.beginPath(); g.moveTo(ax + dx, ay + dy); g.lineTo(bx + dx, by + dy); g.stroke();
  }
  const R1 = Math.min(W, H) * 0.32 * br, glow = g.createRadialGradient(FX, FY, 0, FX, FY, R1);   // breathing focal glow
  glow.addColorStop(0, `rgba(255,250,244,${0.95 * br})`); glow.addColorStop(0.04, `rgba(255,170,130,${0.75 * br})`); glow.addColorStop(0.16, `rgba(255,70,50,${0.38 * br})`);
  glow.addColorStop(0.45, 'rgba(160,20,30,0.10)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = glow; g.beginPath(); g.arc(FX, FY, R1, 0, 6.2832); g.fill();
  g.globalCompositeOperation = 'source-over';
}
function loop(now) { if (!document.hidden && now - last >= 33) { last = now; draw(now); } requestAnimationFrame(loop); }
const aim = (x, y) => { tx = (x / innerWidth - 0.5) * 2; ty = (y / innerHeight - 0.5) * 2; };
addEventListener('pointermove', e => aim(e.clientX, e.clientY), { passive: true });
addEventListener('touchmove', e => { const t = e.touches && e.touches[0]; if (t) aim(t.clientX, t.clientY); }, { passive: true });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(build, 150); });

/* ---------- gate ---------- */
function gate() {
  if (authed) return;
  const el = document.createElement('div'); el.id = 'bq-gate'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Enter passcode');
  el.innerHTML = `<div class="gt-in"><h1>Bitcoin Quantum</h1><form autocomplete="off"><input id="gt-pass" type="password" inputmode="text" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Enter passcode…" aria-label="Passcode"><button type="submit" aria-label="Enter">→</button></form><p id="gt-msg" aria-live="polite"></p></div>`;
  document.body.appendChild(el);
  const inp = el.querySelector('input'), msg = el.querySelector('#gt-msg');
  const open = () => { authed = true; try { sessionStorage.setItem(KEY, '1'); } catch (e) {} el.classList.add('out'); root.classList.remove('gated'); setTimeout(() => el.remove(), 900); };
  inp.addEventListener('input', () => { msg.textContent = ''; if (okPass(inp.value)) open(); });
  el.querySelector('form').addEventListener('submit', e => { e.preventDefault(); if (okPass(inp.value)) return open(); msg.textContent = inp.value ? 'Incorrect passcode' : ''; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); inp.select(); });
  setTimeout(() => { try { inp.focus(); } catch (e) {} }, 300);
}
function start() { document.body.prepend(vig); document.body.prepend(cv); build(); if (!still) requestAnimationFrame(loop); gate(); }
if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
window.BQ = window.BQ || {}; window.BQ.FX = { rebuild: build, locked: () => !authed };
})();
