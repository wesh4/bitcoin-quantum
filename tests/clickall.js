// Click-everything check: NODE_PATH=$(npm root -g) LWC=<path to lightweight-charts.standalone.production.js> node tests/clickall.js [out dir]
// Opens every page on desktop and phone width, clicks every button, tab, toggle and menu on it one after another (so
// they run in combination), and after each click looks for: script errors, chart warnings, NaN / undefined / Infinity
// on screen, sideways overflow, buttons hidden under something else, broken images, and dialogs that will not close.
// Then the Pro Chart: every asset × candle size × chart style, every indicator, preset, lower panel, settings form and
// tool, and a seeded random run of mixed actions. Writes report.json and screenshots of anything wrong to the out dir.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const dir = path.join(__dirname, '..'), out = process.argv[2] || path.join(require('os').tmpdir(), 'clickall'); fs.mkdirSync(out, { recursive: true });
const LWC = process.env.LWC && fs.existsSync(process.env.LWC) ? fs.readFileSync(process.env.LWC, 'utf8') : null;
const VPS = [['desk', { width: 1300, height: 900 }], ['phone', { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]];
const DESTRUCTIVE = /^(clearMem|reset|clear|qcClear)$/;
const issues = [], seen = new Set(); let shots = 0, clicks = 0;
function add(where, kind, msg, p) {
  const key = kind + '|' + where.replace(/ #\d+$/, '') + '|' + msg.slice(0, 120); if (seen.has(key)) return; seen.add(key);
  const it = { where, kind, msg: msg.slice(0, 400) }; issues.push(it); console.log(`  ✗ [${kind}] ${where}: ${it.msg}`);
  if (p && shots < 80) { const f = `issue-${++shots}.png`; it.shot = f; return p.screenshot({ path: path.join(out, f) }).catch(() => {}); }
}
async function open(b, vp, t0) {
  const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: vp.deviceScaleFactor || 1 });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  const p = await ctx.newPage(); p._log = [];
  if (LWC) await p.route(/unpkg\.com\/lightweight-charts/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: LWC }));
  p.on('pageerror', e => p._log.push(['script error', e.message + (e.stack ? ' @ ' + (e.stack.split('\n')[1] || '').trim() : '')]));
  p.on('console', m => { const t = m.text();
    if (m.type() === 'error' && !/fonts\.g|Failed to load resource|ERR_|net::/.test(t)) p._log.push(['console error', t]);
    if (m.type() === 'warning' && /^\[BQ/.test(t)) p._log.push(['app warning', t]); });
  p.on('dialog', d => { p._log.push(['browser dialog', d.type() + ': ' + d.message()]); d.dismiss().catch(() => {}); });
  await p.clock.install({ time: new Date(t0) });
  await p.addInitScript({ content: fs.readFileSync(path.join(__dirname, 'mock-claude.js'), 'utf8') });
  await p.addInitScript(() => { try { sessionStorage.setItem('bq.auth', '1'); } catch (e) {} });
  await p.goto('file://' + path.join(dir, 'index.html'));
  for (let i = 0; i < 18; i++) await p.clock.runFor(5000);
  return { ctx, p };
}
async function settle(p, ms = 900) { await p.clock.runFor(ms); await p.waitForTimeout(60); }
// Looks at what is on screen now
async function scan(p, where) {
  const r = await p.evaluate(() => {
    const W = innerWidth, o = { bad: [], over: [], img: [] }, vis = e => { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) { const t = n.nodeValue; if (!/\bNaN\b|\bundefined\b|\[object |\bInfinity\b|\bnull\b|\$-?NaN|%NaN/.test(t)) continue;
      const el = n.parentElement; if (!el || /SCRIPT|STYLE|TEXTAREA|CODE/.test(el.tagName) || !vis(el)) continue;
      o.bad.push((el.closest('.card,section,header,nav,[id]') || el).className.toString().slice(0, 30) + ' › "' + t.trim().slice(0, 90) + '"'); }
    for (const e of document.querySelectorAll('[title],[aria-label],input[value]')) for (const a of ['title', 'aria-label', 'value']) { const v = e.getAttribute(a); if (v && /\bNaN\b|\bundefined\b|\[object /.test(v) && vis(e)) o.bad.push(`${a}="${v.slice(0, 60)}"`); }
    if (document.documentElement.scrollWidth > W + 2) {
      for (const e of document.querySelectorAll('body *')) { if (!vis(e)) continue; const r = e.getBoundingClientRect(); if (r.right <= W + 2 || r.left >= W) continue;
        let a = e.parentElement, clipped = false; while (a && a !== document.body) { const s = getComputedStyle(a); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) { const ar = a.getBoundingClientRect(); if (ar.right <= W + 2) { clipped = true; break; } } a = a.parentElement; }
        if (!clipped) o.over.push(`${e.tagName.toLowerCase()}.${e.className.toString().split(' ')[0]} right=${Math.round(r.right)}`); }
      o.over = o.over.slice(-3); o.overW = document.documentElement.scrollWidth; }
    for (const i of document.images) if (i.complete && !i.naturalWidth && vis(i)) o.img.push(i.getAttribute('src'));
    const dlg = [...document.querySelectorAll('.open,[open],.show,.modal,.overlay,.sheet')].filter(vis).map(e => (e.id || e.className.toString()).slice(0, 30));
    o.dlg = dlg; return o; });
  if (r.bad.length) await add(where, 'bad value on screen', [...new Set(r.bad)].slice(0, 4).join(' | '), p);
  if (r.over.length) await add(where, 'page wider than screen', `page is ${r.overW}px on a ${p.viewportSize().width}px screen; sticking out: ${r.over.join(', ')}`, p);
  if (r.img.length) await add(where, 'broken image', r.img.join(', '), p);
  while (p._log.length) { const [k, m] = p._log.shift(); await add(where, k, m, p); }
  return r;
}
// Marks every visible control in the page area; returns descriptions
async function controls(p, root) {
  return p.evaluate(root => {
    const vis = e => { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const R = document.querySelector(root) || document.body, list = [];
    R.querySelectorAll('[data-ck]').forEach(e => e.removeAttribute('data-ck'));
    const els = R.querySelectorAll('button,[role=tab],[data-act],input[type=checkbox],input[type=radio],select,summary,a[href^="#"],.chip,.seg>*');
    let i = 0; for (const e of els) { if (!vis(e) || e.disabled || e.closest('[data-ck]')) continue;
      const tag = e.tagName.toLowerCase(), txt = (e.getAttribute('aria-label') || e.textContent || e.value || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      e.setAttribute('data-ck', ++i); list.push({ i, tag, txt, act: e.dataset.act || '', href: tag === 'a' ? e.getAttribute('href') : '', id: e.id || '' }); }
    return list; }, root);
}
async function clickOne(p, c, where) {
  const sel = `[data-ck="${c.i}"]`;
  try {
    if (c.tag === 'select') { const opts = await p.$$eval(sel + ' option', o => o.map(x => x.value)); for (const v of opts.slice(0, 6)) { await p.selectOption(sel, v); await settle(p, 400); } return true; }
    await p.$eval(sel, e => e.scrollIntoView({ block: 'center' }));
    const hit = await p.$eval(sel, e => { const r = e.getBoundingClientRect(), x = r.left + Math.min(r.width / 2, 20), y = r.top + r.height / 2; if (y < 0 || y > innerHeight || x < 0 || x > innerWidth) return 'offscreen'; const t = document.elementFromPoint(x, y); return !t || t === e || e.contains(t) || t.contains(e) ? 'ok' : (t.id || t.className.toString() || t.tagName).slice(0, 40); });
    if (hit !== 'ok' && hit !== 'offscreen') await add(where, 'button covered', `"${c.txt}" is under ${hit}`, p);
    await p.click(sel, { timeout: 1500, force: hit !== 'ok' }); clicks++; return true;
  } catch (e) { if (!/detached|not attached|Element is not|waiting for/.test(e.message)) await add(where, 'click failed', `"${c.txt}": ${e.message.split('\n')[0]}`, p); return false; }
}
async function closeOverlays(p) { if (await p.$('.modal')) { await p.keyboard.press('Escape').catch(() => {}); if (await p.$('.modal')) await add('dialog', 'dialog will not close', 'Escape does not close the confirm dialog', p); } await p.keyboard.press('Escape').catch(() => {}); await p.evaluate(() => { for (const s of ['#more-x', '#bk-fsexit', '#indsetx', '#bk-inddone', '#bk-dtdone']) { const e = document.querySelector(s); if (e && e.offsetParent) e.click(); } }).catch(() => {}); }
async function crawlPage(p, tag, id) {
  const where0 = `${tag} #${id}`; await p.evaluate(h => { location.hash = h; }, id); await settle(p, 2500); await scan(p, where0);
  const done = new Set(); let later = [], n = 0;
  for (;;) {                                             // re-read the controls after every click (pages re-render; new tabs and expanders appear)
    const cs = await controls(p, '#view'), key = c => c.tag + '|' + c.txt + '|' + c.act + '|' + c.href + '|' + c.id;
    const c = cs.find(x => !done.has(key(x))); if (!c || ++n > 90) break; done.add(key(c));
    if (c.tag === 'a' && c.href) continue;
    if (DESTRUCTIVE.test(c.act)) { later.push(c); continue; }
    const before = await p.evaluate(() => location.hash);
    if (!(await clickOne(p, c, `${where0} › "${c.txt}"`))) continue;
    await settle(p); await scan(p, `${where0} › "${c.txt}"`);
    const now = await p.evaluate(() => location.hash);
    if (now !== before) { await p.evaluate(h => { location.hash = h; }, before.slice(1)); await settle(p, 1200); }
    await closeOverlays(p);
  }
  return later;
}
async function linksCheck(p, tag) {
  const bad = await p.evaluate(() => { const ids = new Set(['', ...(window.BQ && BQ.pages ? BQ.pages : [])]); const out = [];
    for (const a of document.querySelectorAll('a[href^="#"]')) { const h = a.getAttribute('href').slice(1); if (h && document.getElementById(h)) continue; out.push(h); } return [...new Set(out)]; });
  return bad;
}
(async () => {
  const b = await chromium.launch(); const t0 = Date.now();
  const PAGES = process.env.PAGES ? process.env.PAGES.split(',') : ['menu', 'practice', 'overview', 'desk', 'm5', 'm15', 'day', 'chart', 'city', 'brain', 'compare', 'tracker', 'agents', 'options', 'vol', 'liq', 'structure', 'models', 'perf', 'asset', 'paths', 'trader', 'smc', 'flow', 'sim', 'vs', 'pm', 'tour', 'config'];
  // ---------- 1) every page, every control ----------
  for (const [tag, vp] of VPS) {
    console.log(`\n== ${tag}: every page ==`);
    const { ctx, p } = await open(b, vp, '2026-12-07T16:05:00Z');
    // chrome: top tabs / bottom nav / More sheet
    for (const c of await controls(p, '#bnav')) { if (await clickOne(p, c, `${tag} bottom bar › "${c.txt}"`)) { await settle(p, 1500); await scan(p, `${tag} bottom bar › "${c.txt}"`); await closeOverlays(p); } }
    for (const c of await controls(p, '#tnav')) { if (await clickOne(p, c, `${tag} top tabs › "${c.txt}"`)) { await settle(p, 1500); await scan(p, `${tag} top tabs › "${c.txt}"`); } }
    const later = [];
    for (const id of PAGES) { console.log(`  ${tag} #${id}`); later.push(...(await crawlPage(p, tag, id)).map(c => [id, c])); }
    // links that point at pages that do not exist
    const ids = await p.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href').slice(1)));
    const known = new Set(PAGES.concat(['', 'm5', 'm15'])); for (const h of new Set(ids)) if (h && !known.has(h.split(/[?/]/)[0])) await add(`${tag} links`, 'link to unknown page', '#' + h, null);
    // the reset / clear buttons, last
    for (const [id, c] of later) { await p.evaluate(h => { location.hash = h; }, id); await settle(p, 1500); const cs = await controls(p, '#view'); const m = cs.find(x => x.act === c.act && x.txt === c.txt);
      if (m && await clickOne(p, m, `${tag} #${id} › "${c.txt}"`)) { await settle(p, 600); await scan(p, `${tag} #${id} › "${c.txt}" (confirm dialog)`); await p.click('.modal [data-x="no"]', { timeout: 1500 }).catch(() => {}); await settle(p, 600); } }   // Cancel: the dialog must close and nothing is erased
    await ctx.close();
  }
  // ---------- 2) Pro Chart combinations ----------
  const ASSETS = process.env.NOCHART ? [] : [{ kind: 'crypto', sym: 'BTC' }, { kind: 'crypto', sym: 'ETH' }, { kind: 'crypto', sym: 'SOL' }, { kind: 'stock', sym: 'NVDA', name: 'NVIDIA' }].filter(a => !process.env.ASSETS || process.env.ASSETS.split(',').includes(a.sym));
  const chartState = p => p.evaluate(() => { const D = BQ.BChart.debug(); if (!D) return { none: true }; const v = D.S.view, L = v[v.length - 1];
    const leg = [...document.querySelectorAll('#view .legend, #view [class*=leg], #view .ohlc')].map(e => e.textContent).join(' ').slice(0, 300);
    const cv = [...document.querySelectorAll('#view canvas')].filter(c => c.offsetParent && c.width > 50);
    return { n: v.length, last: L ? [L.o, L.h, L.l, L.c] : null, px: D.S.px, tf: D.cur && D.cur().k, leg, canv: cv.length, lw: !!window.LightweightCharts }; });
  async function chartCheck(p, where) {
    await scan(p, where); const s = await chartState(p);
    if (s.none) return add(where, 'chart missing', 'the Pro Chart did not start', p);
    if (!s.n) await add(where, 'no candles', `0 candles on ${s.tf}`, p);
    else if (!s.last.every(x => Number.isFinite(x) && x > 0)) await add(where, 'bad candle', JSON.stringify(s.last), p);
    if (!s.canv) await add(where, 'chart not drawn', 'no visible chart canvas', p);
    return s;
  }
  for (const [tag, vp] of VPS) for (const [scen, when] of [['weekend', '2026-12-05T14:00:00Z'], ['market open', '2026-12-07T16:05:00Z']].filter(x => !process.env.SCEN || x[0] === process.env.SCEN)) for (const a of ASSETS) {
    if (scen === 'weekend' && a.kind === 'crypto' && a.sym !== 'BTC') continue;
    if (tag === 'phone' && a.sym === 'SOL') continue;
    const W = `${tag} Pro Chart ${a.sym} (${scen})`; console.log(`\n== ${W} ==`);
    const { ctx, p } = await open(b, vp, when);
    await p.evaluate(a => BQ.Asset.set(a), a); await p.reload(); await p.clock.runFor(3000);
    await p.evaluate(() => { location.hash = 'chart'; }); await settle(p, 6000);
    const s0 = await chartCheck(p, W); if (!s0.lw) await add(W, 'setup', 'chart library not loaded in test (set LWC)', null);
    const q = s => p.$$(s), tap = async (s, w) => { const e = await p.$(s); if (!e || !(await e.isVisible())) return false; await e.scrollIntoViewIfNeeded().catch(() => {}); await e.click({ timeout: 1500 }).catch(err => add(w, 'click failed', s + ': ' + err.message.split('\n')[0], p)); clicks++; await settle(p, 700); return true; };
    const openInd = async () => { if (!(await p.$eval('#bk-indp', e => e.classList.contains('open')).catch(() => false))) await tap('#bk-indbtn', W); };
    // candle sizes × styles
    const tfs = await p.$$eval('#bk-tfs button', b => b.map(x => x.dataset.k));
    const styles = await (async () => { await openInd(); const s = await p.$$eval('#bk-stylebtns button', b => b.map(x => x.dataset.k)).catch(() => []); await tap('#bk-inddone', W); return s; })();
    for (const tf of tfs) { await tap(`#bk-tfs button[data-k="${tf}"]`, W); await settle(p, 4000); await chartCheck(p, `${W} › ${tf}`);
      const st = a.sym === 'BTC' || tf === '1h' ? styles : ['candles'];
      for (const s of st) { await openInd(); await tap(`#bk-stylebtns button[data-k="${s}"]`, W); await tap('#bk-inddone', W); await chartCheck(p, `${W} › ${tf} › style ${s}`); }
    }
    await openInd(); await tap('#bk-stylebtns button[data-k="candles"]', W);
    // ranges
    for (const r of await p.$$eval('#bk-rngs button', b => b.map(x => x.dataset.r)).catch(() => [])) { await tap(`#bk-rngs button[data-r="${r}"]`, W); await chartCheck(p, `${W} › range ${r}`); }
    // each indicator alone, then all on, every lower panel, every preset, every settings form
    await openInd();
    const inds = await p.$$eval('#bk-indlist input', b => b.map(x => x.dataset.k)).catch(() => []);
    for (const k of inds) { await openInd(); await tap('#bk-indnone', W); await tap(`#bk-indlist input[data-k="${k}"]`, W); await tap('#bk-inddone', W); await settle(p, 1500); await chartCheck(p, `${W} › indicator ${k}`); }
    await openInd(); for (const k of inds) { const on = await p.$eval(`#bk-indlist input[data-k="${k}"]`, e => e.checked).catch(() => true); if (!on) await tap(`#bk-indlist input[data-k="${k}"]`, W); }
    for (const pn of await p.$$eval('#bk-panebtns button', b => b.map(x => x.dataset.k)).catch(() => [])) { await openInd(); await tap(`#bk-panebtns button[data-k="${pn}"]`, W); await tap('#bk-inddone', W); await settle(p, 1500); await chartCheck(p, `${W} › all indicators + panel ${pn}`); }
    for (const tf of a.sym === 'BTC' ? tfs : []) { await tap(`#bk-tfs button[data-k="${tf}"]`, W); await settle(p, 3000); await chartCheck(p, `${W} › all indicators › ${tf}`); }
    await openInd();
    for (const pr of await p.$$eval('#bk-presetbtns button', b => b.map(x => x.dataset.k)).catch(() => [])) { await openInd(); await tap(`#bk-presetbtns button[data-k="${pr}"]`, W); await tap('#bk-inddone', W); await settle(p, 1500); await chartCheck(p, `${W} › preset ${pr}`); }
    if (a.sym === 'BTC') {
      await openInd(); for (const k of inds) { const on = await p.$eval(`#bk-indlist input[data-k="${k}"]`, e => e.checked).catch(() => true); if (!on) await tap(`#bk-indlist input[data-k="${k}"]`, W); }
      const gears = await p.$$eval('#view .gear', b => b.map(x => x.dataset.k)).catch(() => []);
      for (const g of [...new Set(gears)]) { await openInd(); if (!(await tap(`#view .gear[data-k="${g}"]`, W))) continue; await scan(p, `${W} › ⚙ ${g}`);
        const nums = await p.$$('#bk-indset input[type=number], .indset input[type=number]');
        for (const inp of nums.slice(0, 3)) { const mn = await inp.getAttribute('min'), mx = await inp.getAttribute('max');
          for (const v of [mn, mx, '0', '-5', '99999', '', 'abc']) { await inp.fill(String(v)).catch(() => {}); await inp.dispatchEvent('change').catch(() => {}); await inp.dispatchEvent('input').catch(() => {}); await settle(p, 300); await chartCheck(p, `${W} › ⚙ ${g} value "${v}"`); } }
        await tap('#bk-indsetreset, #indsetreset', W); await tap('#bk-indsetx, #indsetx', W); await chartCheck(p, `${W} › ⚙ ${g} reset`); }
      // tools
      for (const id of ['#bk-fcbtn', '#bk-livebtn', '#bk-layersbtn', '#bk-fitbtn', '#bk-clrlines']) { await tap(id, W); await chartCheck(p, `${W} › ${id.slice(4)}`); await closeOverlays(p); }
      await tap('#bk-layersbtn', W); for (const t of ['Zones', 'Sig', 'Beat', 'Win', 'Vol']) { await tap(`#bk-tg${t}`, W); await chartCheck(p, `${W} › layer ${t} off`); await tap(`#bk-tg${t}`, W); }
      await closeOverlays(p);
      if (await tap('#bk-drawbtn', W)) { const box = await (await p.$('#view canvas')).boundingBox();
        for (const tool of ['#bk-dtpen', '#bk-dtline']) { await tap(tool, W); if (box) { await p.mouse.move(box.x + box.width * .3, box.y + box.height * .4); await p.mouse.down(); await p.mouse.move(box.x + box.width * .6, box.y + box.height * .5, { steps: 8 }); await p.mouse.up(); } await chartCheck(p, `${W} › draw ${tool.slice(7)}`); }
        await tap('#bk-dtundo', W); await tap('#bk-dtclear', W); await tap('#bk-dtdone', W); await chartCheck(p, `${W} › draw done`);
        await tap(`#bk-tfs button[data-k="${tfs[1]}"]`, W); await chartCheck(p, `${W} › drawing then switch candle size`); }
      if (await tap('#bk-fsbtn', W)) { await chartCheck(p, `${W} › fullscreen`); await tap(`#bk-tfs button[data-k="${tfs[0]}"]`, W); await chartCheck(p, `${W} › fullscreen + candle size`); await tap('#bk-fsexit', W); await chartCheck(p, `${W} › fullscreen exit`); }
      for (const w of ['5', '15']) { if (await tap(`button[data-w="${w}"]`, W)) await chartCheck(p, `${W} › window ${w}m`); }
      // zoom / pan by wheel & drag
      const box = await (await p.$('#view canvas')).boundingBox(); if (box) { await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); for (let i = 0; i < 6; i++) await p.mouse.wheel(0, i < 3 ? -400 : 900); await p.mouse.down(); await p.mouse.move(box.x + 50, box.y + box.height / 2, { steps: 6 }); await p.mouse.up(); await settle(p); await chartCheck(p, `${W} › zoom and drag`); }
      // seeded random mixes of everything
      let seed = 7; const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
      const pool = ['#bk-tfs button', '#bk-rngs button', '#bk-stylebtns button', '#bk-indlist input', '#bk-panebtns button', '#bk-presetbtns button', '#bk-fcbtn', '#bk-livebtn', '#bk-fitbtn', '#bk-indbtn', '#bk-inddone', '#bk-indnone'];
      for (let i = 0; i < (tag === 'desk' ? 90 : 50); i++) { const s = pool[rnd(pool.length)]; const els = await q(s); const vis = []; for (const e of els) if (await e.isVisible()) vis.push(e);
        if (!vis.length) { if (/^#bk-(ind|style|pane|preset)/.test(s)) await openInd(); continue; }
        const e = vis[rnd(vis.length)], lab = (await e.evaluate(x => x.dataset.k || x.dataset.r || x.id || x.textContent).catch(() => s)).slice(0, 20);
        await e.click({ timeout: 1500 }).catch(() => {}); clicks++; await settle(p, 500 + rnd(3000)); await chartCheck(p, `${W} › random mix step ${i} (${lab})`); }
      // leave and come back, and switch asset with the chart open
      await p.evaluate(() => { location.hash = 'menu'; }); await settle(p, 1500); await p.evaluate(() => { location.hash = 'chart'; }); await settle(p, 4000); await chartCheck(p, `${W} › leave and return`);
      await p.evaluate(() => BQ.Asset.set({ kind: 'crypto', sym: 'ETH' })); await settle(p, 6000); await chartCheck(p, `${W} › switch to ETH while open`);
      const s1 = await chartState(p); if (s1.px && s1.last && Math.abs(s1.last[3] / s1.px - 1) > 0.05) await add(`${W} › switch to ETH while open`, 'wrong price level', `last candle ${s1.last[3]} vs price ${s1.px}`, p);
    }
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify({ clicks, minutes: ((Date.now() - t0) / 6e4).toFixed(1), issues }, null, 1));
  console.log(`\n${clicks} clicks, ${issues.length} distinct issues, ${((Date.now() - t0) / 6e4).toFixed(1)} min. Report: ${path.join(out, 'report.json')}`);
})();
