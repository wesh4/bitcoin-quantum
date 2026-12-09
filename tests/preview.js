// Quick look: NODE_PATH=$(npm root -g) node tests/preview.js <out dir> [hash ...] — loads the app on the mock market for
// about two simulated minutes, then screenshots each page at desktop and phone width. Reports page errors.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
(async () => {
  const dir = path.join(__dirname, '..'), out = process.argv[2] || require('os').tmpdir(), hashes = process.argv.slice(3).length ? process.argv.slice(3) : ['menu'];
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(), errs = [], LWC = process.env.LWC && fs.readFileSync(process.env.LWC, 'utf8');
  for (const [tag, vp] of [['desk', { width: 1300, height: 900 }], ['phone', { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
    const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: vp.deviceScaleFactor || 1 });
    const p = await ctx.newPage(); if (LWC) await p.route(/unpkg\.com\/lightweight-charts/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: LWC }));
    p.on('pageerror', e => errs.push(tag + ' pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/fonts\.g|Failed to load resource|unpkg/.test(m.text())) errs.push(tag + ' console: ' + m.text().slice(0, 200)); });
    await p.clock.install({ time: new Date('2026-12-05T14:00:00Z') });
    await p.addInitScript({ content: fs.readFileSync(path.join(__dirname, 'mock-claude.js'), 'utf8') });
    await p.addInitScript(() => { try { sessionStorage.setItem('bq.auth', '1'); } catch (e) {} });
    await p.goto('file://' + path.join(dir, 'index.html'));
    for (let i = 0; i < 24; i++) await p.clock.runFor(5000);
    for (const h of hashes) {
      await p.evaluate(x => { location.hash = x; }, h); await p.clock.runFor(4000); await p.waitForTimeout(400);
      await p.screenshot({ path: path.join(out, `${h}-${tag}.png`), fullPage: false });
    }
    await ctx.close();
  }
  await b.close();
  console.log(errs.length ? errs.slice(0, 12).join('\n') : 'no page errors');
})();
