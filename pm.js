/* Bitcoin Quantum — Polymarket US Up/Down lines (owner's "Blinko line" connector, approved 2026-12-05).
   The 5- and 15-minute Bitcoin markets open and close on the same windows as the bot's forecasts, so each window gets the
   crowd's odds at the open (when the bot also calls it) and both are scored on Polymarket's official result.
   Read-only: this module never places orders. Statistical comparison, not financial advice. */
(function () {
const BQ = window.BQ, U = BQ.U, MIN = U.MIN, SERVER = 'Blinko line', MKTS = ['5m', '15m'], OPEN_S = 90;
const PM = BQ.PM = { line: {}, win: { '5m': new Map(), '15m': new Map() }, state: 'idle', note: 'Waiting for the connector…', err: '', okAt: 0, busy: {}, last: {}, fails: 0 };
const num = x => (typeof x === 'number' && isFinite(x) ? x : NaN);
const dayK = t => U.dayKey(t);

/* the bot's UP share for a window: UP / (UP + DOWN) of the forecast it issued at the open */
PM.botUp = (m, t0) => { const L = BQ.Ledger, f = L && L.rows[m] && L.rows[m].get(m + '-' + t0); if (!f || !Array.isArray(f.p)) return NaN; const u = f.p[0], d = f.p[2]; return u + d > 0 ? u / (u + d) : NaN; };

function rec(m, t0, t1) { const W = PM.win[m]; let r = W.get(t0); if (!r) { r = { t0, t1 }; W.set(t0, r); } return r; }
function save(r, m) { if (BQ.Store && BQ.Store.ok) BQ.Store.patch('pm/day-' + dayK(r.t0), { day: dayK(r.t0) }, { w: { [m + '-' + r.t0]: r } }); }
function settle(r, m) {
  if (!r.res || r.sc) return;
  if (!isFinite(r.bot)) r.bot = PM.botUp(m, r.t0);
  const up = r.res === 'UP';
  if (isFinite(r.up0) && r.up0 !== 0.5) r.cr = (r.up0 > 0.5) === up ? 1 : 0;
  if (isFinite(r.bot) && r.bot !== 0.5) r.br = (r.bot > 0.5) === up ? 1 : 0;
  r.sc = 1; save(r, m); BQ.Bus && BQ.Bus.emit('pm.settled', { m, t0: r.t0, res: r.res, cr: r.cr, br: r.br });
}

function ingest(m, d, sent) {
  const t0 = Date.parse(d.window_start), t1 = Date.parse(d.window_end); if (!isFinite(t0) || !isFinite(t1)) throw Object.assign(new Error('Unexpected line data'), { code: 'bad_data' });
  const up = num(d.up_chance), ptb = num(d.price_to_beat);
  PM.line[m] = { t0, t1, price: num(d.price), ptb, up, upP: num(d.up_price), dnP: num(d.down_price), left: num(d.seconds_left), at: sent, status: d.price_to_beat_status || '', open: d.market_open !== false, slug: d.slug || '' };
  const r = rec(m, t0, t1); if (isFinite(ptb)) r.ptb = ptb;
  if (isFinite(up)) { r.upL = up; if (!isFinite(r.up0) && sent - t0 <= OPEN_S * 1000) { r.up0 = up; r.up0s = Math.round((sent - t0) / 1000); r.bot = PM.botUp(m, t0); save(r, m); } }
  const pv = d.previous; if (pv && (pv.result === 'UP' || pv.result === 'DOWN')) {        // last window's official result
    const pt0 = t0 - (t1 - t0), p = rec(m, pt0, t0); if (!p.res) { p.res = pv.result; p.set = num(pv.settlement_price); if (!isFinite(p.ptb)) p.ptb = num(pv.price_to_beat); settle(p, m); }
  }
}

async function poll(m) {
  const mcp = BQ.Feed && BQ.Feed.mcp; if (!mcp || PM.busy[m]) return; PM.busy[m] = true; const sent = Date.now();
  try {
    const opts = { cache: false }; try { if (AbortSignal.timeout) opts.signal = AbortSignal.timeout(15000); } catch (e) { /* older runtime */ }
    const r = await mcp.callTool(SERVER, 'get_line', { asset: 'btc', market: m }, opts);
    let d = U.payload(r); if (!d || typeof d !== 'object') { const tx = r && Array.isArray(r.content) && r.content.find(c => c && c.type === 'text'); d = tx ? U.payload(tx.text) : d; }
    if (!d || typeof d !== 'object' || d.error) throw Object.assign(new Error(String((d && d.error && (d.error.message || d.error)) || 'No line data')).slice(0, 160), { code: 'bad_data' });
    ingest(m, d, sent); PM.okAt = Date.now(); PM.fails = 0; PM.err = ''; PM.state = 'live'; PM.note = 'Live Polymarket US lines (BRTI).';
    BQ.Bus && BQ.Bus.emit('feed', { key: 'pm-' + m, ms: Date.now() - sent });
  } catch (e) {
    const code = (e && e.code) || 'upstream_error'; PM.fails++; PM.err = code;
    const hard = { needs_reauth: 'Blinko line needs to be reconnected in claude.ai Settings → Connectors.', server_not_connected: 'The Blinko line connector isn’t connected for this account.', approval_required: 'Bitcoin Quantum needs your OK to read the Blinko line connector.' };
    if (hard[code]) { PM.state = 'blocked'; PM.note = hard[code]; } else { PM.state = 'retry'; PM.note = 'Line did not answer (' + code + '). Retrying…'; PM.last[m] = Date.now() + Math.min(5 * MIN, 15000 * 2 ** Math.min(4, PM.fails)); }
  } finally { PM.busy[m] = false; }
}

/* poll each market every 10 s, faster near a window's open so the opening odds are caught (4× slower in a hidden tab) */
function pump() {
  if (PM.state === 'blocked') return; const now = Date.now();
  for (const m of MKTS) {
    const L = PM.line[m], nearOpen = L && now >= L.t1 - 5000 && now <= L.t1 + OPEN_S * 1000, every = (nearOpen ? 4000 : 10000) * (document.hidden ? 4 : 1);
    if (now - (PM.last[m] || 0) >= every) { PM.last[m] = now; poll(m); }
  }
}

PM.stats = (m, days) => {
  const t0 = Date.now() - (days || 7) * 86400e3, rs = [...PM.win[m].values()].filter(r => r.sc && r.t0 >= t0);
  const both = rs.filter(r => r.cr !== undefined && r.br !== undefined), dis = both.filter(r => (r.up0 > 0.5) !== (r.bot > 0.5));
  const s = a => ({ n: a.length, hit: a.reduce((t, x) => t + x, 0) });
  return { n: rs.length, crowd: s(rs.filter(r => r.cr !== undefined).map(r => r.cr)), bot: s(rs.filter(r => r.br !== undefined).map(r => r.br)), both: both.length,
    dis: dis.length, disBot: dis.reduce((t, r) => t + r.br, 0), disCrowd: dis.reduce((t, r) => t + r.cr, 0) };
};
PM.recent = (m, n) => [...PM.win[m].values()].sort((a, b) => b.t0 - a.t0).slice(0, n || 48);

PM.load = async () => {
  const S = BQ.Store; if (!(S && S.ok)) return;
  for (const d of S.days(7)) { const doc = await S.get('pm/day-' + d); if (doc && doc.w) for (const k in doc.w) { const [m] = k.split('-'), r = doc.w[k]; if (PM.win[m] && r && isFinite(r.t0) && !PM.win[m].has(r.t0)) PM.win[m].set(r.t0, r); } }
};
PM.start = () => { if (PM.timer) return; PM.load().catch(() => {}); PM.timer = setInterval(pump, 1000); };
if (BQ.Bus) { const off = BQ.Bus.on(e => { if (e.type === 'feed' && BQ.Feed && BQ.Feed.mcp && !PM.timer) { off(); PM.start(); } }); }
})();
