"""Bitcoin Quantum — Price-Action Search (paper research, not financial advice).

Supply & Demand / Smart Money Concepts read straight from candles, no lagging indicators, graded two ways:
  * Polymarket mode: after the signal candle closes, buy UP or DOWN for the next 5m/15m window at $0.52 / $0.53 / $0.54,
    paid $1 if the window closes the called way (close vs open of the next candle), else $0.
  * Day-trading mode: enter at the next open, stop just beyond the zone/wick (0.1 ATR buffer), targets 1.5R and 2R,
    max 12 candles (stops tighter than 0.5 ATR widened to 0.5 ATR), stop assumed first if a candle hits both, 6 bp round-trip fees.
Modules (each over a grid of settings, each as a bounce/reversal AND as a continuation/break):
  1 fresh supply/demand zones (rally-base-drop, drop-base-rally), first touch only, dead on a close through
  2 order blocks (last opposite candle before a break of structure) and breaker blocks (failed order blocks, flipped)
  3 fair value gaps, entry on the first retrace into the 50% line
  4 liquidity sweeps (wick past a swing high/low, close back inside), next 1 candle
  5 the above, only when a 1-hour zone of the same direction is near (multi-timeframe confluence)
  6 gradient boosting on structure features only (zone distances, inside-zone flags, gap status, sweep flags, wick/body)
No look-ahead: swings are known `len` candles after they form; zones exist from the candle after they are confirmed;
a signal on candle t is acted on at candle t+1. Settings are chosen on Jan 2022 → Aug 2025; Sep 2025 → Dec 2026 (the
crash) is graded once.
usage: python3 tools/price_action_search.py btc1m_full.npy out.json
"""
import json, sys, time, itertools
import numpy as np, pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier

FEE, PRICES, HOLD = 0.0006, (0.52, 0.53, 0.54), 12
TRAIN_END, VAL_END = np.datetime64('2025-01-01'), np.datetime64('2025-09-01')


def bars(a, rule):
    d = pd.DataFrame(a[:, 1:6], columns=['o', 'h', 'l', 'c', 'v'], index=pd.to_datetime(a[:, 0], unit='s'))
    d = d.resample(rule, label='left', closed='left').agg({'o': 'first', 'h': 'max', 'l': 'min', 'c': 'last', 'v': 'sum'}).dropna()
    tr = np.maximum(d.h - d.l, np.maximum((d.h - d.c.shift()).abs(), (d.l - d.c.shift()).abs()))
    d['atr'] = tr.ewm(alpha=1 / 14, adjust=False).mean(); d['vavg'] = d.v.rolling(48, min_periods=10).mean()
    return d


# ---------- zone engine: first touch only, dead on a close through, expires after `life` candles ----------
def zone_signals(o, h, l, c, born, top, bot, zdir, life, cont):
    """born[k]: candle index from which zone k exists. zdir +1 demand / -1 supply. Returns sig (+1/-1/0) and stop per candle.
    Bounce: touch a demand zone → UP (stop under it). Continuation (cont=True): close through a zone → trade the break."""
    n = len(c); sig = np.zeros(n, np.int8); stop = np.full(n, np.nan)
    order = np.argsort(born, kind='stable'); k, act = 0, []
    for t in range(n):
        while k < len(order) and born[order[k]] <= t:
            act.append(order[k]); k += 1
            if len(act) > 40: act.pop(0)
        if not act: continue
        keep = []
        for z in act:
            if t - born[z] > life: continue
            d, tp, bt = zdir[z], top[z], bot[z]
            if d > 0:
                if c[t] < bt:                                            # closed through: zone dead
                    if cont and sig[t] == 0: sig[t], stop[t] = -1, h[t]
                    continue
                if l[t] <= tp and not cont and sig[t] == 0: sig[t], stop[t] = 1, bt; continue   # first touch, then gone
            else:
                if c[t] > tp:
                    if cont and sig[t] == 0: sig[t], stop[t] = 1, l[t]
                    continue
                if h[t] >= bt and not cont and sig[t] == 0: sig[t], stop[t] = -1, tp; continue
            keep.append(z)
        act = keep
    return sig, stop


def swings(h, l, L):
    """Swing high at i if h[i] is the max of i-L..i+L (known at i+L)."""
    n = len(h); sh = np.zeros(n, bool); sl = np.zeros(n, bool)
    hh = pd.Series(h).rolling(2 * L + 1, center=True).max().values; ll = pd.Series(l).rolling(2 * L + 1, center=True).min().values
    sh[L:n - L] = h[L:n - L] == hh[L:n - L]; sl[L:n - L] = l[L:n - L] == ll[L:n - L]
    return sh, sl


def sd_zones(d, base_body, disp, vol_mult, wick):
    """Drop-base-rally / rally-base-drop: base candle (body < base_body of range) then a displacement candle
    (body > disp × ATR, volume > vol_mult × average). Zone = base candle wicks or body."""
    o, h, l, c = d.o.values, d.h.values, d.l.values, d.c.values; rng = np.maximum(h - l, 1e-9); body = np.abs(c - o)
    base = body / rng < base_body; big = (body > disp * d.atr.values) & (d.v.values > vol_mult * d.vavg.values)
    i = np.nonzero(big[1:] & base[:-1])[0] + 1                         # displacement candle i, base i-1
    up = c[i] > o[i]; b = i - 1
    top = np.where(wick, h[b], np.maximum(o[b], c[b])); bot = np.where(wick, l[b], np.minimum(o[b], c[b]))
    return i + 1, top, bot, np.where(up, 1, -1)


def ob_zones(d, L, wick, breaker):
    """Order block: on a close above the last confirmed swing high (bullish break of structure), the last bearish candle
    before the break becomes a demand zone (mirror for bearish). Breaker: the same block flipped after it fails."""
    o, h, l, c = d.o.values, d.h.values, d.l.values, d.c.values; n = len(c); sh, sl = swings(h, l, L)
    born, top, bot, zd = [], [], [], []; last_h = last_l = None; used_h = used_l = -1
    for t in range(n):
        j = t - L
        if j >= 0 and sh[j]: last_h = j
        if j >= 0 and sl[j]: last_l = j
        if last_h is not None and last_h != used_h and c[t] > h[last_h]:
            used_h = last_h; k = t - 1
            while k > last_h and not (c[k] < o[k]): k -= 1
            if c[k] < o[k]:
                born.append(t + 1); zd.append(-1 if breaker else 1)
                top.append(h[k] if wick else max(o[k], c[k])); bot.append(l[k] if wick else min(o[k], c[k]))
        if last_l is not None and last_l != used_l and c[t] < l[last_l]:
            used_l = last_l; k = t - 1
            while k > last_l and not (c[k] > o[k]): k -= 1
            if c[k] > o[k]:
                born.append(t + 1); zd.append(1 if breaker else -1)
                top.append(h[k] if wick else max(o[k], c[k])); bot.append(l[k] if wick else min(o[k], c[k]))
    return np.array(born, int), np.array(top), np.array(bot), np.array(zd, int)


def fvg_zones(d, min_atr):
    """Bullish gap: low[i] > high[i-2] (zone high[i-2]..low[i]); the 50% line is the trigger. Mirror for bearish."""
    h, l, a = d.h.values, d.l.values, d.atr.values; i = np.arange(2, len(h))
    bull = (l[i] > h[i - 2]) & (l[i] - h[i - 2] > min_atr * a[i]); bear = (h[i] < l[i - 2]) & (l[i - 2] - h[i] > min_atr * a[i])
    ib, ie = i[bull], i[bear]; mid_b = (l[ib] + h[ib - 2]) / 2; mid_e = (h[ie] + l[ie - 2]) / 2
    # zone used by the engine: touch line = 50% level, death line = far edge of the gap
    born = np.r_[ib + 1, ie + 1]; top = np.r_[mid_b, l[ie - 2]]; bot = np.r_[h[ib - 2], mid_e]; zd = np.r_[np.ones(len(ib), int), -np.ones(len(ie), int)]
    return born, top, bot, zd


def sweeps(d, L):
    """Wick above the last confirmed swing high, close back below it → DOWN (stop above the wick). Mirror for lows."""
    h, l, c = d.h.values, d.l.values, d.c.values; n = len(c); sh, sl = swings(h, l, L)
    sig = np.zeros(n, np.int8); stop = np.full(n, np.nan); lh = ll = np.nan
    for t in range(n):
        j = t - L
        if j >= 0 and sh[j]: lh = h[j]
        if j >= 0 and sl[j]: ll = l[j]
        if h[t] > lh and c[t] < lh: sig[t], stop[t] = -1, h[t]; lh = np.nan
        elif l[t] < ll and c[t] > ll: sig[t], stop[t] = 1, l[t]; ll = np.nan
    return sig, stop


# ---------- grading ----------
def grade(d, sig, stop, parts):
    o, h, l, c, a = d.o.values, d.h.values, d.l.values, d.c.values, d.atr.values; n = len(c)
    t = np.nonzero(sig[:-1])[0]; s = sig[t].astype(float); nx = t + 1
    win = np.sign(c[nx] - o[nx]) == s                                    # next window closes the called way
    out = {}
    # day trading: entry next open, stop beyond the level with 0.1 ATR buffer, targets 1.5R / 2R, 12 candles max
    e = o[nx]; st = stop[t] - s * 0.1 * a[t]; R = s * (e - st)
    okR = np.isfinite(R) & (R > 0) & (R < 6 * a[t]); R = np.maximum(R, 0.5 * a[t])   # stops tighter than 0.5 ATR are widened to 0.5 ATR
    W = np.minimum(nx[:, None] + np.arange(HOLD)[None, :], n - 1)
    hi, lo, cl = h[W], l[W], c[W]
    fav = np.where(s[:, None] > 0, hi - e[:, None], e[:, None] - lo); adv = np.where(s[:, None] > 0, e[:, None] - lo, hi - e[:, None])
    for nm, m in parts.items():
        mt = m[t]; k = int(mt.sum()); r = {'signals': k}
        if k:
            for p in PRICES:
                pnl = np.where(win[mt], (1 - p) / p, -1.0); eq = np.cumsum(pnl); dd = float((eq - np.maximum.accumulate(np.r_[0, eq])[1:]).min())
                r[f'pm{int(p*100)}'] = dict(roi=round(float(pnl.mean()), 4), pf=round(float(pnl[pnl > 0].sum() / max(-pnl[pnl < 0].sum(), 1e-9)), 3), maxdd=round(dd, 1))
            hit = float(win[mt].mean()); r['hit'] = round(hit, 4); r['z'] = round(float((hit - .5) / np.sqrt(.25 / k)), 2)
            for tgt in (1.5, 2.0):
                mm = mt & okR; kk = int(mm.sum())
                if kk < 5: continue
                Rm = R[mm][:, None]; stopped = adv[mm] >= Rm; hitT = fav[mm] >= tgt * Rm
                fs = np.where(stopped.any(1), stopped.argmax(1), HOLD); ft = np.where(hitT.any(1), hitT.argmax(1), HOLD)
                last = (s[mm] * (cl[mm][:, -1] - e[mm])) / R[mm]
                res = np.where(fs <= ft, np.where(fs < HOLD, -1.0, last), tgt) - FEE * e[mm] / R[mm]
                r[f'R{tgt}'] = dict(n=kk, avgR=round(float(res.mean()), 3), win=round(float((res > 0).mean()), 3), t=round(float(res.mean() / (res.std() + 1e-12) * np.sqrt(kk)), 2))
        out[nm] = r
    return out


def run_tf(a, rule, label, htf):
    t0 = time.time(); d = bars(a, rule); idx = d.index.values
    parts = {'train': idx < TRAIN_END, 'val': (idx >= TRAIN_END) & (idx < VAL_END), 'hold': idx >= VAL_END}
    # 1-hour zones for confluence, mapped to this timeframe (exist from the next hour on)
    H = bars(a, '1h'); hz = []
    for zf in (lambda: sd_zones(H, 0.4, 1.5, 1.2, True), lambda: ob_zones(H, 5, True, False)):
        b, tp, bt, zd = zf(); hz.append(pd.DataFrame(dict(t=H.index.values[np.minimum(b, len(H) - 1)], top=tp, bot=bt, d=zd)))
    hz = pd.concat(hz).sort_values('t'); hz_t = hz.t.values.astype('datetime64[ns]')
    def near_htf(sig):
        """Keep a signal only if a 1-hour zone of the same direction born in the last 2 days sits within 1 ATR of price."""
        out = sig.copy(); c = d.c.values; atr = d.atr.values
        for i in np.nonzero(sig)[0]:
            j = np.searchsorted(hz_t, idx[i], 'right'); lo = np.searchsorted(hz_t, idx[i] - np.timedelta64(2, 'D'))
            z = hz.iloc[lo:j]; z = z[z.d.values == sig[i]]
            if not len(z) or not (((c[i] >= z.bot.values - atr[i]) & (c[i] <= z.top.values + atr[i])).any()): out[i] = 0
        return out
    o, h, l, c = (d[k].values for k in 'ohlc'); res = []
    def add(module, setting, sig, stop):
        g = grade(d, sig, stop, parts); res.append(dict(module=module, setting=setting, **g))
        if module != 'sweep' and np.count_nonzero(sig) < 40000:          # confluence variant
            s2 = near_htf(sig); g2 = grade(d, s2, stop, parts); res.append(dict(module=module + ' + 1h zone', setting=setting, **g2))
    for bb, dm, vm, wk, cont in itertools.product((0.3, 0.4, 0.5), (1.5, 2.0, 3.0), (1.0, 1.5), (True, False), (False, True)):
        b, tp, bt, zd = sd_zones(d, bb, dm, vm, wk); s, st = zone_signals(o, h, l, c, b, tp, bt, zd, 2000, cont)
        add('supply/demand zone', f"base<{bb} disp>{dm}ATR vol>{vm}x {'wicks' if wk else 'bodies'} {'break' if cont else 'bounce'}", s, st)
    for L, wk, brk, cont in itertools.product((3, 5, 10, 20), (True, False), (False, True), (False, True)):
        b, tp, bt, zd = ob_zones(d, L, wk, brk); s, st = zone_signals(o, h, l, c, b, tp, bt, zd, 2000, cont)
        add('breaker block' if brk else 'order block', f"swing {L} {'wicks' if wk else 'bodies'} {'break' if cont else 'bounce'}", s, st)
    for ma, cont in itertools.product((0.0, 0.25, 0.5, 1.0), (False, True)):
        b, tp, bt, zd = fvg_zones(d, ma); s, st = zone_signals(o, h, l, c, b, tp, bt, zd, 500, cont)
        add('fair value gap', f"gap>{ma}ATR {'break' if cont else '50% retrace'}", s, st)
    for L in (2, 3, 5, 10, 20, 50):
        s, st = sweeps(d, L); add('liquidity sweep', f'swing {L} (reversal)', s, st)
        add('liquidity sweep', f'swing {L} (follow the sweep)', -s, np.where(s != 0, np.where(s > 0, d.h.values, d.l.values), np.nan))
    # 6. structure-only model
    F = {}
    b, tp, bt, zd = sd_zones(d, 0.4, 2.0, 1.0, True); B2, T2, Bo2, Z2 = ob_zones(d, 5, True, False); fb, ft, fbt, fz = fvg_zones(d, 0.0)
    for nm, (bn, tp_, bt_, zz) in {'zone': (b, tp, bt, zd), 'order block': (B2, T2, Bo2, Z2), 'gap': (fb, ft, fbt, fz)}.items():
        for side, lab in ((1, 'demand'), (-1, 'supply')):
            m = zz == side; zt = pd.DataFrame(dict(t=np.minimum(bn[m], len(c) - 1), top=tp_[m], bot=bt_[m])).sort_values('t')
            lvl = pd.Series(np.nan, index=range(len(c))); lvl.iloc[zt.t.values] = (zt.top.values if side > 0 else zt.bot.values); lvl = lvl.ffill(limit=500).values
            F[f'distance to last {nm} {lab} (ATR)'] = (c - lvl) / d.atr.values
    rng = np.maximum(h - l, 1e-9); F['wick/body up'] = (h - np.maximum(o, c)) / rng; F['wick/body down'] = (np.minimum(o, c) - l) / rng; F['body'] = (c - o) / rng
    for L in (3, 10): s, _ = sweeps(d, L); F[f'sweep {L}'] = s.astype(float); F[f'sweep {L} prev'] = np.r_[0, s[:-1]].astype(float)
    X = pd.DataFrame(F).replace([np.inf, -np.inf], np.nan).values; y = (np.r_[c[1:] - o[1:], np.nan] > 0).astype(int); ok = np.isfinite(np.r_[c[1:], np.nan])
    tr = parts['train'] & ok
    mdl = HistGradientBoostingClassifier(max_iter=300, learning_rate=0.05, max_leaf_nodes=15, min_samples_leaf=300, early_stopping=True, random_state=0).fit(X[tr], y[tr])
    p = mdl.predict_proba(X)[:, 1]; conf = np.abs(p - 0.5)
    for q in (0.0, 0.8, 0.9, 0.97):
        cut = np.quantile(conf[tr], q) if q else -1; s = np.where(conf > cut, np.where(p > 0.5, 1, -1), 0).astype(np.int8); s[~ok] = 0
        res.append(dict(module='structure-only model', setting=f'top {int(round((1 - q) * 100))}% confidence', **grade(d, s, np.full(len(c), np.nan), parts)))
    # benchmark from the earlier search: fast RSI fade
    rr = pd.Series(c).diff(); up = rr.clip(lower=0).ewm(alpha=1 / 6, adjust=False).mean(); dn = (-rr.clip(upper=0)).ewm(alpha=1 / 6, adjust=False).mean(); rsi = (100 - 100 / (1 + up / dn)).values
    qh, ql = np.nanquantile(rsi[parts['train']], [.8, .2]); s = np.where(rsi >= qh, -1, np.where(rsi <= ql, 1, 0)).astype(np.int8)
    res.append(dict(module='benchmark: fast RSI fade', setting='RSI 6 top/bottom 20%', **grade(d, s, np.where(s > 0, l, np.where(s < 0, h, np.nan)), parts)))
    print(f'{label}: {len(d)} candles, {len(res)} systems, {time.time() - t0:.0f}s', flush=True)
    return res


def main():
    a = np.load(sys.argv[1]); out = {}
    for rule, label in (('5min', '5m'), ('15min', '15m')):
        out[label] = run_tf(a, rule, label, '1h'); json.dump(out, open(sys.argv[2], 'w'))


if __name__ == '__main__':
    main()
