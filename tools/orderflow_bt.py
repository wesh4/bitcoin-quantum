"""Bitcoin Quantum — Order Flow + Spike Guard backtest (paper research, not financial advice).

Tests the owner's spec v1 rules on Binance BTCUSDT 1-minute candles with taker-buy volume (Jan 2022 → Dec 2026).
Delta per minute = taker buys − taker sells = 2·taker_buy − volume.

ABSORPTION (spec 2b + 7): in one minute, |delta| ≥ 2× its 30-minute average absolute delta, but price moved less than
0.15 × ATR(1m, 14) in the push direction. Buying absorbed → DOWN; selling absorbed → UP. Hold-and-reverse check: the next
minute must close away from the push. Variants: anywhere, or only at a key level (within 0.1% of a round $1,000, or of the
previous UTC day's value-area high/low or point of control from a 1-minute volume profile).
Graded: direction after 5 / 15 / 60 minutes, and the next 5-minute Polymarket-style window (close vs open), from the
minute after confirmation.

SPIKE GUARD (spec 5): a spike is a 1-minute range ≥ 3× ATR(1m, 30), or a 3-minute move ≥ 4× ATR. The guard stays on until
a 1-minute range is back under 1.5× ATR. Question: are 5m/15m windows during the guard (and the window after) harder to
call? Checked with the fast-RSI fade (the best simple direction rule from the Predictor Search) inside vs outside.
Split: everything is reported for train (2022 → Aug 2025) and holdout (Sep 2025 → Dec 2026) separately; no tuning.
usage: python3 -I tools/orderflow_bt.py btc1m_full.npy out.json
"""
import json, sys
import numpy as np, pandas as pd

HOLD = pd.Timestamp('2025-09-01')


def atr(h, l, c, n):
    pc = np.r_[c[0], c[:-1]]; tr = np.maximum(h - l, np.maximum(np.abs(h - pc), np.abs(l - pc)))
    return pd.Series(tr).ewm(alpha=1 / n, adjust=False).mean().values


def zstat(hits):
    n = len(hits); r = float(np.mean(hits)) if n else 0.0
    return dict(n=int(n), right=round(r, 4), z=round(float((r - .5) / np.sqrt(.25 / n)), 2) if n else 0.0)


def main():
    a = np.load(sys.argv[1]); t = pd.to_datetime(a[:, 0], unit='s'); o, h, l, c, v, tb = (a[:, i] for i in range(1, 7))
    n = len(c); delta = 2 * tb - v; at14 = atr(h, l, c, 14); at30 = atr(h, l, c, 30)
    avgd = pd.Series(np.abs(delta)).rolling(30, min_periods=20).mean().shift(1).values
    hold = (t >= HOLD).values if hasattr(t >= HOLD, 'values') else np.asarray(t >= HOLD)
    out = {}
    # ---- key levels: round $1,000 and previous day's value area (70%) and point of control ----
    day = t.floor('D'); df = pd.DataFrame({'d': day, 'c': c, 'v': v})
    prof = {}
    for d, g in df.groupby('d'):
        px, vol = g.c.values, g.v.values; step = max(1.0, px.mean() * 0.001); b = np.floor(px / step) * step
        s = pd.Series(vol).groupby(b).sum().sort_index(); poc = s.idxmax(); tot = s.sum(); order = s.sort_values(ascending=False); cum = order.cumsum()
        va = order.index[cum <= 0.7 * tot]; va = va if len(va) else [poc]
        prof[d] = (float(min(va)), float(max(va)) + step, float(poc) + step / 2)
    prev = {d: prof.get(d - pd.Timedelta(days=1)) for d in prof}
    lv = np.array([prev.get(d) or (np.nan, np.nan, np.nan) for d in day])
    rnd = np.round(c / 1000) * 1000
    near = lambda x: np.abs(c / x - 1) <= 0.001
    at_level = near(rnd) | near(lv[:, 0]) | near(lv[:, 1]) | near(lv[:, 2])
    # ---- absorption ----
    push = np.sign(delta); move = (c - o) * push                                   # price move in the push direction
    absorb = (np.abs(delta) >= 2 * avgd) & (move < 0.15 * at14) & np.isfinite(avgd) & (v > 0)
    idx = np.nonzero(absorb[:-62])[0]
    conf = (c[idx + 1] - c[idx]) * -push[idx] > 0                                   # next minute closes away from the push
    res = {}
    for name, m in (('anywhere', np.ones(len(idx), bool)), ('at a key level', at_level[idx])):
        for cname, cm in (('no confirmation', np.ones(len(idx), bool)), ('confirmed next minute', conf)):
            k = idx[m & cm]; s = -push[k]; e = k + 1                                 # signal direction = against the push; act after confirmation minute
            row = {}
            for lab, hz in (('5 min', 5), ('15 min', 15), ('60 min', 60)):
                r = (c[np.minimum(e + hz, n - 1)] / c[e] - 1) * s
                for part, pm in (('train', ~hold[k]), ('holdout', hold[k])): row[f'{lab} {part}'] = dict(**zstat(r[pm] > 0), bp=round(float(np.mean(r[pm]) * 1e4), 2) if pm.any() else 0.0)
            w0 = (e // 5 + 1) * 5                                                    # next 5-minute window (index-aligned minutes)
            ok = w0 + 4 < n; pmw = ((c[w0[ok] + 4] - o[w0[ok]]) * s[ok] > 0)
            for part, pm in (('train', ~hold[k][ok]), ('holdout', hold[k][ok])): row[f'next 5m window {part}'] = zstat(pmw[pm])
            res[f'{name}, {cname}'] = row
    out['absorption'] = res
    # ---- spike guard ----
    rng = h - l; m3 = np.abs(c - np.r_[c[:3], c[:-3]])
    spike = (rng >= 3 * at30) | (m3 >= 4 * at30)
    guard = np.zeros(n, bool); on = False
    for i in range(n):
        if spike[i]: on = True
        elif on and rng[i] < 1.5 * at30[i]: on = False
        guard[i] = on
    out['spike'] = {'spike minutes': int(spike.sum()), 'guard on (share of minutes)': round(float(guard.mean()), 4)}
    # 5m / 15m windows: is a window "guarded" (guard on at its start, or during the previous window)? fade-rule hit rate inside vs outside
    for W in (5, 15):
        st = np.arange(0, n - W, W); g_prev = np.array([guard[max(0, s - W):s + 1].any() for s in st])
        cw = pd.Series(c[st + W - 1]); ow = o[st]; up = (cw.values > ow)
        cl = pd.Series(c).iloc[st - 1 if True else st].values if False else c[np.maximum(st - 1, 0)]   # close before the window
        r = pd.Series(np.r_[np.nan, np.diff(c[np.maximum(st - 1, 0)])])
        gain = r.clip(lower=0).ewm(alpha=1 / 6, adjust=False).mean(); loss = (-r.clip(upper=0)).ewm(alpha=1 / 6, adjust=False).mean(); rsi = (100 - 100 / (1 + gain / loss)).values
        trn = ~hold[st]; hi, lo = np.nanquantile(rsi[trn], [.8, .2]); call = np.where(rsi >= hi, -1, np.where(rsi <= lo, 1, 0))
        right = ((call > 0) == up); mv = np.abs(cw.values / ow - 1) * 1e4
        row = {}
        for part, pm in (('train', trn), ('holdout', ~trn)):
            for lab, gm in (('guarded', g_prev), ('normal', ~g_prev)):
                sel = pm & gm & (call != 0); row[f'{lab} {part}'] = dict(**zstat(right[sel]), windows=int((pm & gm).sum()), avg_move_bp=round(float(np.mean(mv[pm & gm])), 1))
        out['spike'][f'{W}m fade rule'] = row
    out['made'] = pd.Timestamp.utcnow().strftime('%Y-%m-%d'); out['from'] = str(t[0].date()); out['to'] = str(t[-1].date())
    json.dump(out, open(sys.argv[2], 'w'), indent=1); print(json.dumps(out, indent=1)[:6000])


if __name__ == '__main__':
    main()
