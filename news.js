/* Bitcoin Quantum — newswire. Bitcoin headlines from the CoinGecko connector, shown exactly as published.
   Headlines are never rated bullish or bearish here. The module tags descriptive topics, groups headlines into
   stories, measures headline pressure against its own normal rate, and reports how BTC has moved since each story began. */
(() => {
'use strict';
const BQ = window.BQ, Q = BQ.Q, U = BQ.U, M = BQ.M, S = BQ.S;
const { MIN, HOUR, DAY } = U;
const cl = Q.clamp, ln = Math.log, sq = Math.sqrt;

/* ---------- descriptive topics (no sentiment) ---------- */
const TOPICS = [
  { k: 'sec', name: 'Security & quantum', w: 1.2, re: /\b(hack(s|ed|er|ers)?|exploit(s|ed)?|breach(es)?|stolen|drain(s|ed|er)?|attack(s|ed)?|vulnerab\w*|quantum|post-quantum|cryptograph\w*|elliptic|lattice|nsa|private keys?|scams?|scammers?|phishing|outage)\b/i },
  { k: 'reg', name: 'Regulation & legal', w: 1.0, re: /\b(sec|cftc|regulat\w*|lawsuits?|court|judge|ban|bans|banned|senate|congress\w*|lawmakers?|legislat\w*|bill|sanction\w*|doj|enforcement|tax(es)?|irs|mica|licen[cs]\w*|clarity act|genius act)\b/i },
  { k: 'etf', name: 'ETFs & fund flows', w: 0.9, re: /\b(etfs?|etps?|ibit|fbtc|gbtc|msbt|inflows?|outflows?|net flows?|blackrock|fidelity|grayscale|bitwise|21shares|vaneck)\b/i },
  { k: 'mac', name: 'Macro & rates', w: 1.0, re: /\b(fed|fomc|powell|rate cuts?|rate hikes?|interest rates?|inflation|cpi|ppi|jobs report|payrolls?|nonfarm|unemployment|treasur(y|ies)|bond yields?|yields?|dollar|dxy|tariffs?|recession|gdp|nasdaq|s&p ?500|stocks?|equities|central banks?|ecb|boj|bank of japan|credit|liquidity)\b/i },
  { k: 'gov', name: 'Governments & reserves', w: 0.9, re: /\b(governments?|strategic (bitcoin )?reserve|white house|president|trump|china|chinese|russia|el salvador|bhutan|seized|seizure|geopolit\w*|war|election)\b/i },
  { k: 'tre', name: 'Corporate treasuries', w: 0.7, re: /\b(microstrategy|strategy inc|mstr|saylor|metaplanet|treasury compan(y|ies)|semler|twenty one|tesla|(buys?|bought|sells?|sold|acquires?|acquired|adds?|added) [$\d,.]+ ?[kmb]? ?(btc|bitcoin))\b/i },
  { k: 'chn', name: 'Whales & on-chain', w: 0.6, re: /\b(whales?|dormant|satoshi[- ]era|long[- ]term holders?|lth|on[- ]chain|wallets?|addresses|miners? (sell|sold|selling))\b/i },
  { k: 'drv', name: 'Derivatives & liquidations', w: 0.6, re: /\b(liquidat\w*|open interest|funding rates?|leverag\w*|short squeeze|options? expir\w*|futures|cme|basis)\b/i },
  { k: 'exc', name: 'Exchanges', w: 0.6, re: /\b(binance|coinbase|kraken|okx|bybit|bitfinex|upbit|gemini|bitstamp|robinhood|exchanges?|listings?|delist\w*|withdrawals?)\b/i },
  { k: 'min', name: 'Mining', w: 0.4, re: /\b(miners?|mining|hash ?rate|difficulty|halving)\b/i },
  { k: 'snt', name: 'Sentiment gauges', w: 0.3, re: /(fear ?(&|and) ?greed|sentiment index)/i },
  { k: 'px', name: 'Price recap', w: 0.3, re: /\b(price|falls?|fell|drops?|dropped|slides?|slid|slumps?|plunges?|tumbles?|sinks?|surges?|soars?|rall(y|ies|ied)|jumps?|climbs?|rebounds?|crash(es|ed)?|dips?|tops|hits|record|all-time high|ath)\b|\d+(\.\d+)?%/i },
];
const TW = Object.fromEntries(TOPICS.map(t => [t.k, t.w])), TN = Object.fromEntries(TOPICS.map(t => [t.k, t.name]));
const BTC = /\b(bitcoins?|btc|satoshis?|sats|ibit|fbtc|gbtc|spot etfs?)\b/i;
const ALT = /\b(ethereum|ether|eth|xrp|ripple|solana|sol|cardano|ada|dogecoin|doge|bnb|tron|trx|zcash|zec|litecoin|ltc|avalanche|avax|polkadot|chainlink|shiba|pepe|toncoin|sui|aptos|hyperliquid|monero|xmr|stellar|xlm|polygon|matic|arbitrum|optimism|stablecoins?|usdt|usdc|tether|memecoins?|altcoins?|nfts?|defi)\b/i;
const MARKET = new Set(['mac', 'reg', 'gov', 'snt', 'etf', 'drv', 'sec']);
const CJK = /[぀-ヿ㐀-鿿가-힯]/g;
const STOP = new Set(('a an the and or but nor so yet for of to in on at by from into onto over under about above below after before amid among across against around between during within without via per vs versus toward towards near nearly almost ' +
  'is are was were be been being am do does did done has have had having can could may might must shall should will would its it this that these those their there here than then as if when where which while who whom whose why how what ' +
  'not no yes all any each every some most more less much many few other another such same own only just even still also too very again ever never now today tonight yesterday tomorrow ' +
  'says said say saying tells told told report reports reported reporting according sources source amid update updates live breaking latest exclusive analysis opinion explained explainer guide ' +
  'new first last next second third top biggest largest highest lowest single total net nearly roughly around around about over under record records high highs low lows hit hits hitting set sets post posts posted posting see sees seen show shows shown reveal reveals revealed ' +
  'rise rises rising rose fall falls falling fell drop drops dropping dropped gain gains gained gaining lose loses losing loss losses climb climbs slide slides surge surges jump jumps move moves moved moving moving hold holds held holding ' +
  'up down out off back big key major minor main bitcoin bitcoins btc crypto cryptocurrency cryptocurrencies market markets price prices token tokens coin coins digital asset assets investor investors trader traders trading analyst analysts expert experts data news ' +
  'day days week weeks weekly month months monthly year years yearly hour hours time times early late ahead behind since until amid despite while could would should ' +
  'million billion trillion thousand hundred percent usd dollars one two three four five six seven eight nine ten').split(/\s+/));
const ACR = new Set(['nsa', 'sec', 'etf', 'fed', 'fomc', 'cpi', 'ppi', 'ibit', 'fbtc', 'gbtc', 'msbt', 'cme', 'imf', 'ecb', 'boj', 'doj', 'cftc', 'mstr', 'irs', 'otc', 'usa', 'dxy', 'gdp', 'fdic', 'occ', 'fbi', 'lth', 'mica']);
const topicTerm = w => TOPICS.some(t => t.k !== 'px' && t.re.test(w));
function toks(title) {
  const out = new Set();
  for (let w of title.toLowerCase().replace(/[’'`]/g, '').split(/[^a-z0-9]+/)) {
    if (w.length < 3 || /^\d/.test(w) || STOP.has(w)) continue;
    if (w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w)) w = w.slice(0, -1);
    if (!STOP.has(w)) out.add(w);
  }
  return out;
}
const weightOf = tp => { const core = tp.filter(k => k !== 'px'); return core.length ? Math.max(...core.map(k => TW[k])) : tp.length ? TW.px : 0.5; };
const hash = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return 'h' + h.toString(36); };
const normUrl = u => String(u || '').toLowerCase().replace(/^https?:\/\//, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
function mk(key, t, title, url, src, feed) {
  if (!U.fin(t) || !title) return null;
  const tp = TOPICS.filter(x => x.re.test(title)).map(x => x.k), isBtc = BTC.test(title);
  const btc = !!(feed & 1) || isBtc || (!ALT.test(title) && tp.some(k => MARKET.has(k)));
  const w0 = weightOf(tp);
  return { k: key, t, title, url: /^https:\/\//i.test(url) ? url : '', src: src || 'Unknown source', feed, tp, w: (feed & 1) || isBtc ? w0 : w0 * 0.7, btc, tok: toks(title) };
}
const pretty = w => (ACR.has(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1));

/* ---------- coverage: which stretches of time the feed actually saw ---------- */
const mergeCov = a => {
  const s = a.filter(x => Array.isArray(x) && U.fin(x[0]) && U.fin(x[1]) && x[1] > x[0]).map(x => [x[0], x[1]]).sort((p, q) => p[0] - q[0]), out = [];
  for (const x of s) { const L = out[out.length - 1]; if (L && x[0] <= L[1] + 4 * MIN) L[1] = Math.max(L[1], x[1]); else out.push(x); }
  const cut = Date.now() - 3 * DAY; return out.filter(x => x[1] > cut).slice(-200);
};

/* ---------- the newswire ---------- */
const NW = BQ.News = {
  server: 'CoinGecko', tool: 'get-crypto-news', state: 'idle', note: 'Waiting for the price feed…', code: '',
  items: new Map(), ver: 0, calls: 0, errs: 0, okAt: 0, busy: false, timer: 0, log: [], loaded: false,
  srcs: { btc: { input: { coinId: 'bitcoin', limit: 20 }, every: 2 * MIN, lbl: 'Bitcoin headlines' }, all: { input: { limit: 20 }, every: 6 * MIN, lbl: 'All crypto headlines' } },
  base: 5, obsH: 0, baseAt: 0, cov: [], lam: 1, saveAt: 0, TN,
  set(state, note, code) { this.state = state; this.note = note || ''; this.code = code || ''; },
  on() { return !!(BQ.cfg.news && BQ.cfg.news.on); },
  start() { if (!this.timer) this.timer = setInterval(() => this.pump(), 1000); },
  pump() {
    const F = BQ.Feed;
    if (!this.on()) { if (this.state !== 'off') this.set('off', 'Headline reading is turned off in Settings.'); return; }
    if (this.state === 'off') { if (this.okAt && Date.now() - this.okAt < 10 * MIN) this.set('live'); else this.set('idle', 'Waiting for the price feed…'); }
    if (F.state === 'nomcp') { if (this.state !== 'nomcp') this.set('nomcp', 'Connector access is not available in this view.'); return; }
    if (!F.mcp || (F.state !== 'live' && F.state !== 'stale')) return; // Crypto.com goes first, so its approval is asked first
    if (this.busy || this.state === 'blocked' || this.state === 'approval') return;
    if (this.state === 'idle' || this.state === 'nomcp') this.set('connecting', 'Asking CoinGecko for Bitcoin headlines…');
    const now = Date.now(), mult = document.hidden ? 3 : 1;
    for (const k of ['btc', 'all']) {
      const s = this.srcs[k]; if (k === 'all' && !this.srcs.btc.ok) continue;
      if (now < (s.until || 0) || now - (s.last || 0) < s.every * mult) continue;
      s.last = now; this.run(k); break;
    }
  },
  async run(k) {
    const s = this.srcs[k]; this.busy = true; this.calls++;
    try {
      const opts = { cache: false }; try { if (AbortSignal.timeout) opts.signal = AbortSignal.timeout(20000); } catch (e) { /* older runtime */ }
      const r = await BQ.Feed.mcp.callTool(this.server, this.tool, s.input, opts);
      let p = U.payload(r); const pick = x => x && (Array.isArray(x.articles) ? x.articles : Array.isArray(x) ? x : (U.find(x, o => Array.isArray(o.articles)) || {}).articles);
      let arts = pick(p); if (!Array.isArray(arts) && r && Array.isArray(r.content)) { const tx = r.content.find(c => c && c.type === 'text'); if (tx) { p = U.payload(tx.text); arts = pick(p); } }
      if (!Array.isArray(arts)) { const er = p && p.error, msg = er ? (er.message || er.detail || String(er)) : 'Unexpected news data from CoinGecko'; throw Object.assign(new Error(String(msg).slice(0, 200)), { code: er && /rate/i.test(er.type || '') ? 'rate_limited' : 'tool_error' }); }
      const nNew = this.ingest(arts, k); BQ.Bus.emit(nNew ? 'news' : 'feed', { key: 'news-' + k, n: nNew, feed: k });
      s.ok = Date.now(); s.fails = 0; s.err = ''; this.okAt = Date.now(); this.set('live');
    } catch (e) { this.fail(e, k); } finally { this.busy = false; }
  },
  fail(e, k) {
    const code = (e && e.code) || 'upstream_error', s = this.srcs[k]; this.errs++; BQ.Bus.emit('news.err', { key: k, code });
    this.log.unshift({ t: Date.now(), key: k, code, msg: String((e && e.message) || code).slice(0, 160) }); this.log.length = Math.min(this.log.length, 20);
    if (s) { s.fails = (s.fails || 0) + 1; s.err = code; }
    const hard = { needs_reauth: 'CoinGecko needs to be reconnected in claude.ai Settings → Connectors. Then tap Retry.', server_not_connected: 'CoinGecko isn’t connected for this account. Add it in claude.ai Settings → Connectors, then tap Retry.', selection_required: 'Choose which CoinGecko connector to use when Claude asks, then tap Retry.', not_in_manifest: 'CoinGecko was turned off for this page. Allow it, then tap Retry.', blocked_by_policy: 'Your organization’s policy blocks CoinGecko for this page.', consent_required: 'Allow CoinGecko for this page to read Bitcoin headlines, then tap Retry.', server_not_found: 'The CoinGecko connector is no longer available.', not_granted: 'This view has no connector access.', capability_disabled: 'This view has no connector access.', capability_removed: 'This view has no connector access.', user_changed: 'The signed-in account changed. Reload the page.' };
    if (hard[code]) { this.set('blocked', hard[code], code); return; }
    if (code === 'approval_required') { this.set('approval', 'Bitcoin Quantum needs your OK to read Bitcoin headlines from CoinGecko.', code); return; }
    const wait = Math.min(15 * MIN, Math.max(20000, (e && e.retryAfterMs) || 0, 30000 * 2 ** Math.min(5, ((s && s.fails) || 1) - 1)));
    if (s) s.until = Date.now() + wait;
    if (this.state !== 'live') this.set('connecting', 'CoinGecko did not answer (' + code + '). Retrying in ' + U.dur(wait) + '…', code);
  },
  retry() { for (const s of Object.values(this.srcs)) { s.until = 0; s.last = 0; } this.set('idle', 'Retrying…'); },
  ingest(arts, k) {
    const now = U.now(), feed = k === 'btc' ? 1 : 2, fresh = [], win = [];
    for (const a of arts) {
      if (!a || typeof a !== 'object' || (a.type && a.type !== 'news')) continue;
      const title = String(a.title || '').replace(/\s+/g, ' ').trim().slice(0, 300); if (!title) continue;
      if ((title.match(CJK) || []).length > title.length * 0.2) continue;
      let t = Date.parse(a.postedAt || a.published_at || a.publishedAt || a.date || ''); if (!U.fin(t)) continue; t = Math.min(t, now);
      const url = typeof a.url === 'string' ? a.url.slice(0, 600) : '', key = hash(normUrl(url) || title.toLowerCase());
      let it = this.items.get(key);
      if (it) { if (!(it.feed & feed)) { it.feed |= feed; if (feed & 1) { it.btc = true; it.w = weightOf(it.tp); } this.save(it); } }
      else { it = mk(key, t, title, url, String(a.source || a.author || '').slice(0, 60), feed); if (!it || !it.btc) continue; this.items.set(key, it); fresh.push(it); this.save(it); }
      if (feed & 1) win.push(it);
    }
    if (feed & 1) {
      const t0 = win.length ? Math.min(...win.map(i => i.t)) : now - 2 * MIN;
      this.cov = mergeCov(this.cov.concat([[t0, now]]));
      const spanH = (now - t0) / HOUR, rate = Q.sum(win.map(i => i.w)) / Math.max(0.25, spanH), dt = this.baseAt ? Math.min(10 * MIN, Date.now() - this.baseAt) : 2 * MIN;
      this.baseAt = Date.now();
      if (win.length >= 5 && spanH >= 0.25) { this.base = cl(this.base + (1 - Math.exp(-dt / (24 * HOUR))) * (rate - this.base), 1, 40); this.obsH += dt / HOUR; }
      if (Date.now() - this.saveAt > 10 * MIN) { this.saveAt = Date.now(); BQ.Store.patch('news/state', {}, { base: Math.round(this.base * 1000) / 1000, obsH: Math.round(this.obsH * 100) / 100, at: Date.now(), cov: this.cov.map(x => [Math.round(x[0]), Math.round(x[1])]) }); }
    }
    const cut = now - 3 * DAY; for (const [key, it] of this.items) if (it.t < cut) this.items.delete(key);
    this.ver++; return fresh.length;
  },
  save(it) { BQ.Store.patch('news/' + U.dayKey(it.t), { day: U.dayKey(it.t) }, { n: { [it.k]: [it.t, it.title, it.url, it.src, it.feed] } }); },
  async load() {
    const St = BQ.Store; if (!St.ok) return;
    const st = await St.get('news/state');
    if (st) { St.known.add('news/state'); if (U.fin(st.base) && st.base > 0) this.base = cl(st.base, 1, 40); if (U.fin(st.obsH)) this.obsH = st.obsH; if (Array.isArray(st.cov)) this.cov = mergeCov(this.cov.concat(st.cov)); }
    const stored = new Set();
    for (const day of St.days(2)) {
      const d = await St.get('news/' + day); if (!d || !d.n) continue; St.known.add('news/' + day);
      for (const key in d.n) { stored.add(key); const a = d.n[key]; if (!Array.isArray(a) || this.items.has(key)) continue; const it = mk(key, +a[0], String(a[1] || '').slice(0, 300), String(a[2] || ''), String(a[3] || '').slice(0, 60), +a[4] || 1); if (it && it.btc) this.items.set(key, it); }
    }
    for (const it of this.items.values()) if (!stored.has(it.k)) this.save(it); // headlines fetched before storage was ready
    if (this.okAt) this.saveAt = 0;
    this.loaded = true; this.ver++;
  },
  covered(a, b) { let s = 0; for (const [x, y] of this.cov) { const lo = Math.max(a, x), hi = Math.min(b, y); if (hi > lo) s += hi - lo; } return b > a ? s / (b - a) : 0; },
  rel() { const c = this._rel; if (c && c.ver === this.ver) return c.v; const v = [...this.items.values()].filter(i => i.btc).sort((a, b) => b.t - a.t); this._rel = { ver: this.ver, v }; return v; },
  latest(n) { return this.rel().slice(0, n); },
  live() { return this.on() && this.state === 'live' && Date.now() - this.okAt < 15 * MIN; },
};

/* ---------- price helpers for the market's reaction ---------- */
function pxAt(t) {
  if (M.px.length && M.px[0].t <= t) { const p = S.priceAt(t); if (U.fin(p)) return p; }
  for (const tf of ['1m', '5m', '15m', '1h']) {
    const b = S.bars(tf), ms = S.TFMIN[tf] * MIN; if (!b.length || b[0].t > t) continue;
    const i = U.lastBefore(b, t); if (i < 0) continue; const x = b[i];
    if (t >= x.t + ms) { if (t - (x.t + ms) <= 2 * ms) return x.c; continue; }
    return (t - x.t) / ms < 0.5 ? x.o : x.c;
  }
  return NaN;
}
function sigMin() {
  const h = S.bars('1h').slice(-49).map(b => b.c); if (h.length > 20) { const s = Q.std(Q.logRets(h)); if (s > 0) return s / sq(60); }
  const f = S.bars('5m').slice(-73).map(b => b.c); if (f.length > 20) { const s = Q.std(Q.logRets(f)); if (s > 0) return s / sq(5); }
  return NaN;
}
function flowSince(t0) {
  const now = U.now();
  if (M.trades.length && M.trades[0].t <= t0) { const f = S.flow(now - t0); return f.vol > 0 ? { imb: f.imb, buy: f.b / f.vol, cov: 1 } : null; }
  let b = 0, s = 0, n = 0; for (const x of S.m1()) { if (x.t < t0 || x.bv == null || x.sv == null) continue; b += x.bv; s += x.sv; n++; }
  const cov = n / Math.max(1, (now - t0) / MIN); return b + s > 0 && cov >= 0.5 ? { imb: (b - s) / (b + s), buy: b / (b + s), cov } : null;
}
function reaction(t0) {
  const P = M.price, p0 = pxAt(t0); if (!U.fin(P) || !U.fin(p0) || p0 <= 0) return null;
  const r = ln(P / p0), el = Math.max(1, (U.now() - t0) / MIN), sg = sigMin();
  return { r, p0, z: sg > 0 ? r / (sg * sq(el)) : NaN, fl: flowSince(t0) };
}

/* ---------- stories: headlines that share distinctive terms across sources ---------- */
function stories(now, rel) {
  const win = rel.filter(i => i.t > now - 6 * HOUR), df = new Map();
  for (const it of win) for (const w of it.tok) { let a = df.get(w); if (!a) df.set(w, (a = [])); a.push(it); }
  const anchors = [...df].filter(([w, a]) => { const ns = new Set(a.map(i => i.src)).size; return ns >= 2 && (a.length >= 3 || (a.length === 2 && topicTerm(w))); }).sort((x, y) => y[1].length - x[1].length).slice(0, 30);
  const par = anchors.map((_, i) => i), root = i => (par[i] === i ? i : (par[i] = root(par[i])));
  for (let i = 0; i < anchors.length; i++) { const A = new Set(anchors[i][1]); for (let j = i + 1; j < anchors.length; j++) { const B = anchors[j][1]; let co = 0; for (const it of B) if (A.has(it)) co++; if (co / Math.min(A.size, B.length) >= 0.5) par[root(j)] = root(i); } }
  const groups = new Map();
  anchors.forEach(([w, a], i) => { const r = root(i); let g = groups.get(r); if (!g) groups.set(r, (g = { terms: [], items: new Set() })); g.terms.push([w, a.length]); for (const it of a) g.items.add(it); });
  const out = [];
  for (const g of groups.values()) {
    const items = [...g.items].sort((a, b) => a.t - b.t), srcs = new Set(items.map(i => i.src)).size; if (items.length < 2 || srcs < 2) continue;
    const tc = {}; for (const it of items) for (const k of it.tp) if (k !== 'px') tc[k] = (tc[k] || 0) + 1;
    const topic = Object.entries(tc).sort((a, b) => b[1] - a[1])[0], w = Q.sum(items.map(i => i.w)) * (0.6 + 0.4 * Math.min(1, srcs / 4)), t1 = items[items.length - 1].t;
    out.push({ terms: g.terms.sort((a, b) => b[1] - a[1]).map(x => x[0]), name: g.terms.slice(0, 3).map(x => pretty(x[0])).join(' · '), items, n: items.length, srcs, t0: items[0].t, t1, w, score: w * Math.exp(-(now - t1) / (3 * HOUR)), topic: topic ? topic[0] : null });
  }
  out.sort((a, b) => b.score - a.score);
  const kept = [];
  for (const s of out) {
    if (kept.some(k => { const K = new Set(k.items); let co = 0; for (const it of s.items) if (K.has(it)) co++; return co / s.n >= 0.7; })) continue;
    const host = s.n <= 3 && s.topic && kept.find(k => k.topic === s.topic && s.t0 <= k.t1 + HOUR && s.t1 >= k.t0 - HOUR); // a small same-topic cluster during a bigger story is part of it
    if (host) { const all = [...new Set(host.items.concat(s.items))].sort((a, b) => a.t - b.t), ns = new Set(all.map(i => i.src)).size; Object.assign(host, { items: all, n: all.length, srcs: ns, t0: all[0].t, t1: all[all.length - 1].t, w: Q.sum(all.map(i => i.w)) * (0.6 + 0.4 * Math.min(1, ns / 4)) }); host.score = host.w * Math.exp(-(now - host.t1) / (3 * HOUR)); continue; }
    kept.push(s); if (kept.length >= 5) break;
  }
  kept.sort((a, b) => b.score - a.score);
  for (const s of kept) s.re = reaction(s.t0);
  return kept;
}

/* ---------- headline pressure, event risk and the Macro agent's news signal ---------- */
let memo = null;
NW.metrics = () => {
  const nowR = Date.now(); if (memo && memo.ver === NW.ver && nowR - memo.at < 15000) return memo.v;
  const now = U.now(), rel = NW.rel(), h60 = rel.filter(i => i.t > now - HOUR), w60 = Q.sum(h60.map(i => i.w)), cov60 = NW.covered(now - HOUR, now);
  const rate = cov60 >= 0.25 ? w60 / cov60 : NaN, pr = U.fin(rate) ? rate / NW.base : NaN, live = NW.live();
  const level = !U.fin(pr) ? '—' : pr < 0.6 ? 'Quiet' : pr < 1.5 ? 'Normal' : pr < 2.5 ? 'Active' : 'Heavy';
  const st = rel.length ? stories(now, rel) : [], top = st.find(s => s.score >= 2.2 && now - s.t1 < 4 * HOUR) || null;
  const m0 = live && U.fin(pr) ? cl(1 + 0.25 * ln(Math.max(1, pr)), 1, 1.45) : 1;
  const v = { has: rel.length > 0, live, n60: h60.length, w60, cov60, rate, base: NW.base, pr, level, fresh: rel.length ? (now - rel[0].t) / MIN : Infinity, stories: st, top, m0, lam: NW.lam };
  memo = { ver: NW.ver, at: nowR, v }; return v;
};
NW.varMultFn = () => { const m = NW.metrics(), ex = (m.m0 - 1) * NW.lam; return ex > 0 ? dt => 1 + ex * Math.exp(-Math.max(0, dt) / (2 * HOUR)) : null; };
NW.confMult = () => { const m = NW.metrics(); if (!m.live || !U.fin(m.pr)) return 1; return m.pr >= 2 && m.fresh <= 20 ? 0.88 : m.pr >= 1.5 && m.fresh <= 30 ? 0.95 : 1; };
NW.signal = () => { // directional input = BTC's own reaction since the top story began (news-driven moves tend to persist more than moves without news); never the headline's wording
  const m = NW.metrics(), s = m.top; if (!m.live || !s || !s.re || !U.fin(s.re.z)) return null;
  const strength = cl(s.score / 8, 0, 1); return { s: 0.35 * Math.tanh(s.re.z / 2) * strength, strength, story: s };
};
NW.flowSeries = (hours = 12) => {
  const now = U.now(), B = 30 * MIN, end = U.floorT(now, B) + B, start = end - hours * HOUR, rel = NW.rel(), x = [], y = [];
  for (let t = start; t < end; t += B) { const hi = Math.min(t + B, now), c = NW.covered(t, hi); x.push(t + B / 2); y.push(c >= 0.6 ? rel.filter(i => i.t >= t && i.t < t + B).length : NaN); }
  return { x, y };
};
NW.topicName = k => TN[k] || 'General';
})();
