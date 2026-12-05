#!/usr/bin/env python3
"""Engine Tournament: replay candle-based forecasting engines on months of real BTC history, walk-forward.

Usage: python3 -I tools/tournament.py <btc1m.npy> <out.json>
  btc1m.npy: float64 rows [t_sec, open, high, low, close, volume, taker_buy_volume], 1-minute, no gaps
  (built from Binance's public monthly archives, data.binance.vision, BTCUSDT 1m).

Rules (no look-ahead, no peeking at the holdout):
  - A forecast is made at the start of each window from data up to that minute; it is right if the close at the end
    of the window is on the side it called. Flat windows are skipped, as in the live bot.
  - TRAIN  (first half): each engine only learns its sign: follow its signal, or fade it.
  - VALID  (next quarter): engines are ranked here; the top ones are chosen here.
  - HOLDOUT (last quarter): the final grade. Nothing is chosen with it.
  - Every engine is also compared with the dumbest baseline that period allowed: always calling the majority side.
"""
import json, math, sys
import numpy as np

HORIZONS = {"5m": 5, "15m": 15, "1h": 60, "4h": 240}
SPANS = [5, 15, 30, 60, 240, 1440]


def roll_sum(x, n):
    c = np.concatenate([[0.0], np.cumsum(np.nan_to_num(x))])     # warm-up NaNs count as 0; the first day is skipped anyway
    out = np.full(len(x), np.nan)
    out[n - 1:] = c[n:] - c[:-n]
    return out


def ema(x, n):
    a, out, m = 2 / (n + 1), np.empty(len(x)), x[0]
    for i, v in enumerate(x):
        m += a * (v - m); out[i] = m
    return out


def roll_ext(x, n, fn):
    from numpy.lib.stride_tricks import sliding_window_view as sw
    out = np.full(len(x), np.nan); out[n - 1:] = fn(sw(x, n), axis=1); return out


def engines(a):
    """Every engine: name -> (family, score per minute). Positive score = leans UP. Uses data up to and including that minute."""
    t, o, h, l, c, v, tb = a.T
    lc = np.log(c); r1 = np.diff(lc, prepend=lc[0]); E = {}
    for n in [5, 15, 30, 60, 240]:                                   # momentum (Agent B / Momentum Analysis)
        E[f"momentum {n}m"] = ("Momentum", lc - np.concatenate([np.full(n, np.nan), lc[:-n]]))
    for f, s in [(5, 15), (15, 60), (60, 240), (240, 1440)]:            # EMA trend (Agent A / Trend Persistence)
        E[f"EMA trend {f}/{s}m"] = ("Trend", (ema(c, f) - ema(c, s)) / c)
    up, dn = np.maximum(r1, 0), np.maximum(-r1, 0)
    for n in [14, 70, 210]:                                          # RSI (centered)
        gu, gd = ema(up, n), ema(dn, n)
        E[f"RSI {n}m"] = ("RSI", gu / (gu + gd + 1e-12) - 0.5)
    pv = c * v
    for n in [60, 240, 1440]:                                        # VWAP deviation (Agent D)
        vw = roll_sum(pv, n) / (roll_sum(v, n) + 1e-12)
        E[f"VWAP gap {n}m"] = ("VWAP", (c - vw) / c)
    for n in [60, 240, 1440]:                                        # where price sits in its range (Agent E)
        hi, lo = roll_ext(h, n, np.max), roll_ext(l, n, np.min)
        E[f"Range position {n}m"] = ("Support/Resistance", (c - (hi + lo) / 2) / (hi - lo + 1e-9))
    imb = 2 * tb / (v + 1e-12) - 1                                   # taker-buy flow (closest candle proxy to Microstructure)
    for n in [5, 15, 60]:
        E[f"Buy-flow {n}m"] = ("Order flow", roll_sum(imb * v, n) / (roll_sum(v, n) + 1e-12))
    rv = v / (roll_sum(v, 1440) / 1440 + 1e-12)                       # volume-confirmed momentum (Volume Confirmation)
    for n in [15, 60]:
        E[f"Volume-confirmed momentum {n}m"] = ("Volume", E[f"momentum {n}m"][1] * roll_sum(rv, n) / n)
    for n in [60, 240]:                                              # variance ratio (Hurst agent): trend if >1, fade if <1
        var1, varq = roll_sum(r1 ** 2, n), roll_sum((lc - np.concatenate([np.full(5, np.nan), lc[:-5]])) ** 2, n) / 5
        E[f"Variance-ratio momentum {n}m"] = ("Hurst / persistence", E["momentum 15m"][1] * (varq / (var1 + 1e-18) - 1))
    return E


def windows(t, hz):
    """Window starts aligned like the live bot (5m windows on :00/:05, 15m on :00/:15, ...)."""
    idx = np.nonzero((t // 60) % hz == 0)[0]
    return idx[idx + hz < len(t)]


def zscore(hit, n):
    return (hit / n - 0.5) / math.sqrt(0.25 / n) if n else 0.0


def grade(score, y, keep):
    s = np.sign(score[keep]); yy = y[keep]; m = (s != 0) & (yy != 0)
    n, hit = int(m.sum()), int((s[m] == yy[m]).sum())
    return {"n": n, "hit": hit, "rate": hit / n if n else None, "z": round(zscore(hit, n), 2)}


def run(a):
    t, c = a[:, 0].astype(np.int64), a[:, 4]
    E, out = engines(a), {"from": int(t[0]), "to": int(t[-1]), "minutes": len(t), "horizons": {}}
    for hz_name, hz in HORIZONS.items():
        i = windows(t, hz); i = i[i >= 1440]                          # skip the first day (indicators warming up)
        y = np.sign(c[i + hz] - c[i])                                  # +1 up, -1 down, 0 flat
        q1, q2 = int(len(i) * 0.5), int(len(i) * 0.75)
        parts = {"train": slice(0, q1), "valid": slice(q1, q2), "holdout": slice(q2, None)}
        base = {}
        for p, sl in parts.items():
            yy = y[sl]; nz = yy[yy != 0]; upr = float((nz > 0).mean())
            base[p] = {"windows": int(len(nz)), "up_share": round(upr, 4), "majority_rate": round(max(upr, 1 - upr), 4),
                       "from": int(t[i[sl][0]]), "to": int(t[i[sl][-1]] + hz * 60)}
        rows, feats = [], []
        for name, (fam, sc) in E.items():
            x = sc[i]; ok = np.isfinite(x)
            x = np.where(ok, x, 0.0)
            tr = slice(0, q1); m = ok[tr] & (y[tr] != 0)
            sign = 1.0 if np.mean(np.sign(x[tr][m]) == y[tr][m]) >= 0.5 else -1.0   # follow or fade, learned on train only
            s = sign * x
            # call only the strongest half / fifth of signals as well: thresholds set on train
            levels = {"all": 0.0}
            ax = np.abs(x[tr][m]); levels["top 50%"] = float(np.quantile(ax, 0.5)); levels["top 20%"] = float(np.quantile(ax, 0.8))
            for lv, th in levels.items():
                ss = np.where(np.abs(x) > th, s, 0.0)
                g = {p: grade(ss, y, np.arange(len(i))[sl]) for p, sl in parts.items()}
                rows.append({"engine": name, "family": fam, "mode": "follow" if sign > 0 else "fade", "calls": lv, **g})
            feats.append(np.clip(x / (np.nanstd(x[tr]) + 1e-18), -5, 5))
        # ridge model on all engines' scores (Directional forecasting agent / forecast models), fit on train only
        X = np.column_stack(feats); tr = slice(0, q1); m = y[tr] != 0
        Xt, yt = X[tr][m], y[tr][m]; lam = 10.0 * len(yt) / 1000
        w = np.linalg.solve(Xt.T @ Xt + lam * np.eye(X.shape[1]), Xt.T @ yt)
        rs = X @ w; ax = np.abs(rs[tr][m])
        for lv, th in {"all": 0.0, "top 50%": float(np.quantile(ax, 0.5)), "top 20%": float(np.quantile(ax, 0.8))}.items():
            ss = np.where(np.abs(rs) > th, rs, 0.0)
            rows.append({"engine": "Ridge model (all signals)", "family": "Model", "mode": "fit", "calls": lv,
                         **{p: grade(ss, y, np.arange(len(i))[sl]) for p, sl in parts.items()}})
        # pick on VALIDATION only: the top 5 by validation z, among rows with enough validation calls
        cand = sorted([r for r in rows if r["valid"]["n"] >= 200], key=lambda r: -r["valid"]["z"])
        top = cand[:5]
        # ensemble of the 5 chosen engines: majority vote of their calls
        if top:
            votes = []
            for r in top:
                if r["engine"].startswith("Ridge"):
                    th = {"all": 0.0, "top 50%": float(np.quantile(ax, 0.5)), "top 20%": float(np.quantile(ax, 0.8))}[r["calls"]]
                    votes.append(np.sign(np.where(np.abs(rs) > th, rs, 0.0)))
                else:
                    fam, sc = E[r["engine"]]; x = np.nan_to_num(sc[i]); sg = 1.0 if r["mode"] == "follow" else -1.0
                    mm = np.isfinite(sc[i][tr]) & (y[tr] != 0); axx = np.abs(x[tr][mm])
                    th = {"all": 0.0, "top 50%": float(np.quantile(axx, 0.5)), "top 20%": float(np.quantile(axx, 0.8))}[r["calls"]]
                    votes.append(np.sign(np.where(np.abs(x) > th, sg * x, 0.0)))
            vs = np.sum(votes, axis=0)
            ens = {"engine": "Ensemble of the 5 validation winners", "family": "Ensemble", "mode": "vote", "calls": "majority",
                   **{p: grade(vs, y, np.arange(len(i))[sl]) for p, sl in parts.items()}}
        else:
            ens = None
        out["horizons"][hz_name] = {"minutes": hz, "baseline": base, "tested": len(rows), "rows": rows,
                                    "chosen": [r["engine"] + " · " + r["calls"] for r in top], "ensemble": ens}
    return out


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    res = run(np.load(sys.argv[1]))
    json.dump(res, open(sys.argv[2], "w"), indent=1)
    for hz, H in res["horizons"].items():
        print(hz, "tested", H["tested"], "holdout majority", H["baseline"]["holdout"]["majority_rate"])
