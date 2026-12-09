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
  el.innerHTML = `<div class="gt-in"><svg class="gt-mk" viewBox="0 0 200 200" aria-hidden="true"><defs>
<linearGradient id="hotlg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf4"/><stop offset=".35" stop-color="#ffd2a8"/><stop offset="1" stop-color="#ff5a3a"/></linearGradient>
<linearGradient id="warmlg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6c4"/><stop offset=".5" stop-color="#ffaa66"/><stop offset="1" stop-color="#ff4a32"/></linearGradient>
<linearGradient id="wklg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd68c" stop-opacity="0"/><stop offset=".25" stop-color="#ffd68c"/><stop offset=".75" stop-color="#ff963c"/><stop offset="1" stop-color="#ff963c" stop-opacity="0"/></linearGradient>
<radialGradient id="orblg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd2b0" stop-opacity=".85"/><stop offset=".3" stop-color="#ff7a4a" stop-opacity=".42"/><stop offset=".65" stop-color="#ff4038" stop-opacity=".1"/><stop offset="1" stop-color="#ff4038" stop-opacity="0"/></radialGradient>
<filter id="gllg" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="gl2lg" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.2"/></filter>
</defs><radialGradient id="rmlg" gradientUnits="userSpaceOnUse" cx="100" cy="104" r="122"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="mklg" maskUnits="userSpaceOnUse" x="-40" y="-40" width="280" height="280"><rect x="-40" y="-40" width="280" height="280" fill="url(#rmlg)"/></mask><g mask="url(#mklg)"><line x1="257" y1="199" x2="100" y2="120" stroke="#ffeed6" stroke-width="0.9" opacity="0.38"/><line x1="-59" y1="242" x2="100" y2="120" stroke="#ffd68c" stroke-width="0.7" opacity="0.39"/><line x1="259" y1="-87" x2="100" y2="120" stroke="#ff963c" stroke-width="1.2" opacity="0.21"/><line x1="-82" y1="9" x2="100" y2="120" stroke="#ff6236" stroke-width="0.5" opacity="0.36"/><line x1="290" y1="233" x2="100" y2="120" stroke="#ffbe5a" stroke-width="1.2" opacity="0.19"/><line x1="-63" y1="119" x2="100" y2="120" stroke="#ff4038" stroke-width="0.9" opacity="0.19"/><line x1="280" y1="-51" x2="100" y2="120" stroke="#ff4038" stroke-width="1.2" opacity="0.25"/><line x1="-79" y1="79" x2="100" y2="120" stroke="#ff6236" stroke-width="0.7" opacity="0.46"/><line x1="269" y1="253" x2="100" y2="120" stroke="#ff4038" stroke-width="0.7" opacity="0.27"/><line x1="-89" y1="284" x2="100" y2="120" stroke="#ffd68c" stroke-width="0.5" opacity="0.23"/><line x1="269" y1="256" x2="100" y2="120" stroke="#ff6236" stroke-width="0.9" opacity="0.57"/><line x1="-86" y1="82" x2="100" y2="120" stroke="#ff963c" stroke-width="1.2" opacity="0.39"/><line x1="263" y1="114" x2="100" y2="120" stroke="#ff963c" stroke-width="0.5" opacity="0.53"/><line x1="-56" y1="210" x2="100" y2="120" stroke="#ffbe5a" stroke-width="0.5" opacity="0.39"/><line x1="272" y1="223" x2="100" y2="120" stroke="#ff6236" stroke-width="0.9" opacity="0.41"/><line x1="-75" y1="-13" x2="100" y2="120" stroke="#ff6236" stroke-width="0.9" opacity="0.53"/><line x1="263" y1="229" x2="100" y2="120" stroke="#ff963c" stroke-width="0.7" opacity="0.22"/><line x1="-53" y1="250" x2="100" y2="120" stroke="#ffbe5a" stroke-width="0.9" opacity="0.25"/><line x1="251" y1="128" x2="100" y2="120" stroke="#ffeed6" stroke-width="0.7" opacity="0.35"/><line x1="-90" y1="312" x2="100" y2="120" stroke="#ffd68c" stroke-width="0.5" opacity="0.55"/><line x1="270" y1="68" x2="100" y2="120" stroke="#ff6236" stroke-width="0.7" opacity="0.25"/><line x1="-53" y1="247" x2="100" y2="120" stroke="#ffeed6" stroke-width="1.2" opacity="0.20"/><line x1="262" y1="267" x2="100" y2="120" stroke="#ffeed6" stroke-width="0.9" opacity="0.19"/><line x1="-60" y1="76" x2="100" y2="120" stroke="#ff963c" stroke-width="0.7" opacity="0.59"/><line x1="280" y1="111" x2="100" y2="120" stroke="#ff963c" stroke-width="0.7" opacity="0.58"/><line x1="-71" y1="215" x2="100" y2="120" stroke="#ff4038" stroke-width="0.7" opacity="0.56"/><line x1="265" y1="-24" x2="100" y2="120" stroke="#ff963c" stroke-width="1.2" opacity="0.38"/><line x1="-86" y1="110" x2="100" y2="120" stroke="#ff6236" stroke-width="0.9" opacity="0.24"/><line x1="279" y1="71" x2="100" y2="120" stroke="#ff6236" stroke-width="0.5" opacity="0.29"/><line x1="-63" y1="16" x2="100" y2="120" stroke="#ffd68c" stroke-width="1.2" opacity="0.29"/><line x1="266" y1="311" x2="100" y2="120" stroke="#ff6236" stroke-width="0.7" opacity="0.24"/><line x1="-66" y1="-10" x2="100" y2="120" stroke="#ffeed6" stroke-width="1.2" opacity="0.51"/><line x1="253" y1="-38" x2="100" y2="120" stroke="#ff963c" stroke-width="0.7" opacity="0.31"/><line x1="-88" y1="77" x2="100" y2="120" stroke="#ff6236" stroke-width="0.7" opacity="0.26"/><line x1="284" y1="-4" x2="100" y2="120" stroke="#ffeed6" stroke-width="0.5" opacity="0.43"/><line x1="-70" y1="222" x2="100" y2="120" stroke="#ff4038" stroke-width="0.5" opacity="0.34"/><line x1="285" y1="78" x2="100" y2="120" stroke="#ffd68c" stroke-width="0.7" opacity="0.54"/><line x1="-59" y1="313" x2="100" y2="120" stroke="#ffd68c" stroke-width="0.9" opacity="0.49"/><line x1="260" y1="-23" x2="100" y2="120" stroke="#ffeed6" stroke-width="0.9" opacity="0.52"/><line x1="-82" y1="116" x2="100" y2="120" stroke="#ffd68c" stroke-width="0.5" opacity="0.41"/><line x1="252" y1="159" x2="100" y2="120" stroke="#ff963c" stroke-width="0.9" opacity="0.30"/><line x1="-75" y1="227" x2="100" y2="120" stroke="#ff6236" stroke-width="0.5" opacity="0.44"/><line x1="263" y1="-4" x2="100" y2="120" stroke="#ff4038" stroke-width="0.9" opacity="0.46"/><line x1="-67" y1="273" x2="100" y2="120" stroke="#ffeed6" stroke-width="0.5" opacity="0.44"/><line x1="282" y1="319" x2="100" y2="120" stroke="#ffd68c" stroke-width="0.5" opacity="0.47"/><line x1="-78" y1="108" x2="100" y2="120" stroke="#ffd68c" stroke-width="1.2" opacity="0.55"/><line x1="253" y1="-78" x2="100" y2="120" stroke="#ffeed6" stroke-width="1.2" opacity="0.20"/><line x1="-61" y1="157" x2="100" y2="120" stroke="#ffbe5a" stroke-width="1.2" opacity="0.37"/><line x1="259" y1="72" x2="100" y2="120" stroke="#ffbe5a" stroke-width="0.7" opacity="0.45"/><line x1="-89" y1="-52" x2="100" y2="120" stroke="#ffbe5a" stroke-width="0.7" opacity="0.39"/><line x1="279" y1="282" x2="100" y2="120" stroke="#ffbe5a" stroke-width="0.9" opacity="0.28"/><line x1="-87" y1="73" x2="100" y2="120" stroke="#ffd68c" stroke-width="1.2" opacity="0.53"/><line x1="289" y1="324" x2="100" y2="120" stroke="#ff4038" stroke-width="0.7" opacity="0.31"/><line x1="-62" y1="75" x2="100" y2="120" stroke="#ff6236" stroke-width="0.5" opacity="0.41"/><line x1="253" y1="38" x2="100" y2="120" stroke="#ffbe5a" stroke-width="1.2" opacity="0.59"/><line x1="-90" y1="-19" x2="100" y2="120" stroke="#ffbe5a" stroke-width="0.7" opacity="0.47"/><line x1="265" y1="154" x2="100" y2="120" stroke="#ff6236" stroke-width="0.9" opacity="0.21"/><line x1="-51" y1="126" x2="100" y2="120" stroke="#ff6236" stroke-width="0.7" opacity="0.28"/><line x1="278" y1="210" x2="100" y2="120" stroke="#ff6236" stroke-width="1.2" opacity="0.38"/><line x1="-67" y1="169" x2="100" y2="120" stroke="#ff963c" stroke-width="0.7" opacity="0.46"/><line x1="275" y1="-47" x2="100" y2="120" stroke="#ff6236" stroke-width="0.5" opacity="0.33"/><line x1="-75" y1="275" x2="100" y2="120" stroke="#ff963c" stroke-width="0.5" opacity="0.21"/><line x1="273" y1="78" x2="100" y2="120" stroke="#ffbe5a" stroke-width="1.2" opacity="0.28"/><line x1="-50" y1="138" x2="100" y2="120" stroke="#ff4038" stroke-width="0.9" opacity="0.26"/><line x1="265" y1="-87" x2="100" y2="120" stroke="#ff6236" stroke-width="0.7" opacity="0.42"/><line x1="-86" y1="92" x2="100" y2="120" stroke="#ff4038" stroke-width="0.9" opacity="0.26"/><line x1="266" y1="142" x2="100" y2="120" stroke="#ff6236" stroke-width="1.2" opacity="0.55"/><line x1="-51" y1="154" x2="100" y2="120" stroke="#ff4038" stroke-width="1.2" opacity="0.56"/><line x1="280" y1="228" x2="100" y2="120" stroke="#ff6236" stroke-width="0.7" opacity="0.21"/><line x1="-83" y1="164" x2="100" y2="120" stroke="#ffd68c" stroke-width="1.2" opacity="0.38"/><line x1="282" y1="53" x2="100" y2="120" stroke="#ff963c" stroke-width="0.7" opacity="0.33"/><line x1="-62" y1="173" x2="100" y2="120" stroke="#ff4038" stroke-width="0.5" opacity="0.26"/><line x1="254" y1="257" x2="100" y2="120" stroke="#ff963c" stroke-width="0.9" opacity="0.33"/><line x1="-56" y1="155" x2="100" y2="120" stroke="#ff963c" stroke-width="1.2" opacity="0.25"/><line x1="254" y1="299" x2="100" y2="120" stroke="#ffd68c" stroke-width="0.9" opacity="0.35"/><line x1="-78" y1="215" x2="100" y2="120" stroke="#ffd68c" stroke-width="1.2" opacity="0.21"/><line x1="283" y1="1" x2="100" y2="120" stroke="#ff4038" stroke-width="0.9" opacity="0.43"/><line x1="-75" y1="179" x2="100" y2="120" stroke="#ff4038" stroke-width="0.9" opacity="0.39"/><line x1="256" y1="266" x2="100" y2="120" stroke="#ff4038" stroke-width="0.9" opacity="0.47"/><line x1="-59" y1="236" x2="100" y2="120" stroke="#ffd68c" stroke-width="0.5" opacity="0.59"/></g><circle cx="100" cy="120" r="96" fill="url(#orblg)"/><g filter="url(#gllg)" opacity=".8"><line x1="82" y1="4" x2="82" y2="196" stroke="#ffcf8a" stroke-width="3.6" stroke-linecap="round"/><rect x="69.0" y="22" width="26" height="138" rx="5.7" fill="url(#hotlg)"/><line x1="122" y1="100" x2="122" y2="178" stroke="#ffcf8a" stroke-width="3.6" stroke-linecap="round"/><rect x="109.0" y="124" width="26" height="36" rx="5.7" fill="url(#warmlg)"/></g><g filter="url(#gl2lg)" opacity=".55"><line x1="82" y1="4" x2="82" y2="196" stroke="#ffcf8a" stroke-width="3.6" stroke-linecap="round"/><rect x="69.0" y="22" width="26" height="138" rx="5.7" fill="url(#hotlg)"/><line x1="122" y1="100" x2="122" y2="178" stroke="#ffcf8a" stroke-width="3.6" stroke-linecap="round"/><rect x="109.0" y="124" width="26" height="36" rx="5.7" fill="url(#warmlg)"/></g><line x1="82" y1="4" x2="82" y2="196" stroke="#ffcf8a" stroke-width="3.6" stroke-linecap="round"/><rect x="69.0" y="22" width="26" height="138" rx="5.7" fill="url(#hotlg)"/><line x1="122" y1="100" x2="122" y2="178" stroke="#ffcf8a" stroke-width="3.6" stroke-linecap="round"/><rect x="109.0" y="124" width="26" height="36" rx="5.7" fill="url(#warmlg)"/></svg><h1 aria-label="Lodestar">L<i class="wmo" aria-hidden="true"><svg viewBox="0 0 200 200"><path d="M100.00,8.00 Q105.33,94.67 158.00,100.00 Q105.33,105.33 100.00,192.00 Q94.67,105.33 42.00,100.00 Q94.67,94.67 100.00,8.00 Z" fill="#ffffff"/></svg></i>DESTAR</h1><form autocomplete="off"><input id="gt-pass" type="password" inputmode="text" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Enter passcode…" aria-label="Passcode"><button type="submit" aria-label="Enter">→</button></form><p id="gt-msg" aria-live="polite"></p></div>`;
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
