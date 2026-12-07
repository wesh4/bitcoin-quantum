"""Bitcoin Quantum — Predictor Search (paper research, not financial advice).

Tests tens of thousands of prediction systems per horizon on BTC history and grades the best ones ONCE on a holdout
that they never saw (Sep 2025 → Dec 2026: the crash from ~$126k to ~$46k).

Horizons from 1-minute data (Jan 2022 → Dec 2026): 5m, 15m, 1h, 4h, 1d. Daily-long: daily candles Aug 2017 → Dec 2026
(2018, 2020, 2022 crashes in training).
Systems:
  A. single-feature rules: feature in its top/bottom decile/quintile/half (cut points from training only) → up or down
  B. pairs: an extreme of feature A while feature B is in its top or bottom half → up or down
  C. machine learning: logistic regression and gradient boosting, fitted on training, stopped on validation
Selection uses training + validation only. The holdout is touched once, for the final picks.
Each system's result is the next bar's return in the predicted direction, after 6 bp round-trip fees, plus hit rate.

usage: python3 tools/predictor_search.py btc1m_full.npy btc1d_2017.csv out.json
"""
import json, sys, time
import numpy as np, pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier

FEE = 0.0006
TRAIN_END, VAL_END = pd.Timestamp('2025-01-01'), pd.Timestamp('2025-09-01')
LONG_TRAIN_END, LONG_VAL_END = pd.Timestamp('2023-01-01'), pd.Timestamp('2025-09-01')


def bars_from_1m(a, rule):
    d = pd.DataFrame(a[:, 1:7], columns=['o', 'h', 'l', 'c', 'v', 'tb'], index=pd.to_datetime(a[:, 0], unit='s'))
    return d.resample(rule, label='left', closed='left').agg({'o': 'first', 'h': 'max', 'l': 'min', 'c': 'last', 'v': 'sum', 'tb': 'sum'}).dropna()


def rsi(c, n):
    d = c.diff(); up = d.clip(lower=0).ewm(alpha=1 / n, adjust=False).mean(); dn = (-d.clip(upper=0)).ewm(alpha=1 / n, adjust=False).mean()
    return 100 - 100 / (1 + up / dn.replace(0, np.nan))


def features(b, per_day):
    """Everything at bar t uses candles up to and including t."""
    c, r = b.c, np.log(b.c).diff(); F = {}
    for k in (1, 2, 3, 6, 12, 24, 48): F[f'return {k} bars'] = np.log(c / c.shift(k))
    for n in (6, 14, 28): F[f'RSI {n}'] = rsi(c, n)
    sd = r.rolling(96, min_periods=48).std()
    for n in (20, 50, 100): F[f'distance from {n}-bar average'] = (c / c.rolling(n).mean() - 1) / sd
    for n in (20, 100): lo, hi = b.l.rolling(n).min(), b.h.rolling(n).max(); F[f'position in {n}-bar range'] = (c - lo) / (hi - lo)
    F['volatility 12 vs 96 bars'] = r.rolling(12).std() / sd
    F['volume vs 48-bar average'] = np.log(b.v / b.v.rolling(48).mean())
    if b.tb.abs().sum() > 0:
        F['buyer share last bar'] = b.tb / b.v - 0.5
        F['buyer share 6 bars'] = b.tb.rolling(6).sum() / b.v.rolling(6).sum() - 0.5
    rng = (b.h - b.l).replace(0, np.nan)
    F['candle body'] = (c - b.o) / rng; F['upper wick'] = (b.h - np.maximum(b.o, c)) / rng; F['lower wick'] = (np.minimum(b.o, c) - b.l) / rng
    s = np.sign(r).fillna(0); g = (s != s.shift()).cumsum(); F['streak'] = s.groupby(g).cumsum()
    F['EMA 12 vs 48'] = (c.ewm(span=12).mean() / c.ewm(span=48).mean() - 1) / sd
    D = max(1, per_day)
    F['return 1 day'] = np.log(c / c.shift(D)); F['return 7 days'] = np.log(c / c.shift(7 * D)); F['return 30 days'] = np.log(c / c.shift(30 * D))
    F['below 30-day high'] = c / b.h.rolling(30 * D, min_periods=D).max() - 1
    F['below 90-day high'] = c / b.h.rolling(90 * D, min_periods=D).max() - 1
    F['below 365-day high'] = c / b.h.rolling(365 * D, min_periods=30 * D).max() - 1
    F['vs 200-day average'] = c / c.rolling(200 * D, min_periods=100 * D).mean() - 1
    F['7-day volatility'] = r.rolling(7 * D, min_periods=D).std() * np.sqrt(D)
    if per_day > 1:
        F['hour of day (UTC)'] = pd.Series(b.index.hour, index=b.index).astype(float)
    F['day of week'] = pd.Series(b.index.dayofweek, index=b.index).astype(float)
    X = pd.DataFrame(F).replace([np.inf, -np.inf], np.nan)
    y = np.log(c.shift(-1) / c)                                          # next bar's return (the thing to predict)
    return X, y


def stat(x):
    x = x[np.isfinite(x)]; n = len(x)
    if n < 2: return dict(n=n, bp=0.0, hit=0.0, t=0.0)
    m, s = x.mean(), x.std(ddof=1)
    return dict(n=int(n), bp=round(float(m * 1e4), 2), hit=round(float((x > 0).mean()), 4), t=round(float(m / s * np.sqrt(n)) if s > 0 else 0.0, 2))


def search(X, y, idx, tr_end, va_end, label):
    t0 = time.time()
    ok = y.notna() & (X.notna().sum(axis=1) > 0); X, y, idx = X[ok], y[ok], idx[ok]
    TR, VA, HO = idx < tr_end, (idx >= tr_end) & (idx < va_end), idx >= va_end
    yv = y.values.astype(np.float64); cols = list(X.columns)
    # indicator columns, cut points from training only
    E, En, Hh, Hn = [], [], [np.ones(len(X), bool)], ['always']
    for f in cols:
        v = X[f].values; tv = v[TR & np.isfinite(v)]
        if len(tv) < 200 or np.unique(tv).size < 4: continue
        if f in ('hour of day (UTC)', 'day of week'):
            for k in np.unique(tv): E.append(v == k); En.append(f'{f} = {int(k)}')
            continue
        q = np.quantile(tv, [.1, .2, .5, .8, .9])
        if q[0] == q[-1]: continue
        for m, nm in ((v <= q[0], 'bottom 10%'), (v <= q[1], 'bottom 20%'), (v >= q[3], 'top 20%'), (v >= q[4], 'top 10%')): E.append(m & np.isfinite(v)); En.append(f'{f} {nm}')
        Hh += [(v <= q[2]) & np.isfinite(v), (v > q[2]) & np.isfinite(v)]; Hn += [f'{f} low half', f'{f} high half']
    E = np.array(E, dtype=np.float32).T; H = np.array(Hh, dtype=np.float32).T
    res = {}
    for nm, m in (('train', TR), ('val', VA), ('hold', HO)):
        yy = np.nan_to_num(yv[m]).astype(np.float64); e, h = E[m].astype(np.float64), H[m].astype(np.float64)
        N = e.T @ h; S = e.T @ (h * yy[:, None]); Q = e.T @ (h * (yy ** 2)[:, None]); W = e.T @ (h * (yy > 0)[:, None])
        res[nm] = (N, S, Q, W)
    def side_stats(part, s):
        N, S, Q, W = res[part]; n = np.maximum(N, 1); mean = s * S / n - FEE; var = np.maximum(Q / n - (S / n) ** 2, 1e-12)
        t = mean / np.sqrt(var) * np.sqrt(n); hit = W / n if s > 0 else (N - W) / n
        return N, mean, t, hit
    cand = []
    for s in (1, -1):
        Ntr, mtr, ttr, htr = side_stats('train', s); Nva, mva, tva, hva = side_stats('val', s)
        good = (Ntr >= 100) & (Nva >= 30) & (ttr > 2) & (tva > 1)
        for i, j in zip(*np.nonzero(good)):
            cand.append((float(ttr[i, j] + tva[i, j]), s, int(i), int(j)))
    tested = int(2 * E.shape[1] * H.shape[1])
    def dir_stats(part, s):
        N, S, Q, W = res[part]; n = np.maximum(N, 1); hit = W / n if s > 0 else (N - W) / n
        return N, hit, (hit - 0.5) / np.sqrt(0.25 / n)
    dcand = []
    for s in (1, -1):
        Ntr, htr, ztr = dir_stats('train', s); Nva, hva, zva = dir_stats('val', s)
        good = (Ntr >= 300) & (Nva >= 100) & (ztr > 3) & (zva > 2)
        for i, j in zip(*np.nonzero(good)): dcand.append((float(ztr[i, j] + zva[i, j]), s, int(i), int(j)))
    dcand.sort(reverse=True); dpicks, seen2 = [], set()
    for sc, s, i, j in dcand:
        if (i, j) in seen2: continue
        seen2.add((i, j)); r = {}
        for part in ('train', 'val', 'hold'):
            N, h, z = dir_stats(part, s); r[part] = dict(n=int(N[i, j]), hit=round(float(h[i, j]), 4), z=round(float(z[i, j]), 2))
        dpicks.append(dict(rule=En[i] + ('' if j == 0 else ' and ' + Hn[j]), call='UP' if s > 0 else 'DOWN', **r))
        if len(dpicks) == 20: break
    cand.sort(reverse=True); picks = []
    seen = set()
    for sc, s, i, j in cand:
        key = (En[i], Hn[j]) if j else (En[i],)
        if key in seen: continue
        seen.add(key); picks.append((s, i, j))
        if len(picks) == 20: break
    out = []
    for s, i, j in picks:
        r = {}
        for part in ('train', 'val', 'hold'):
            N, m, t, h = side_stats(part, s)
            r[part] = dict(n=int(N[i, j]), bp=round(float(m[i, j] * 1e4), 2), hit=round(float(h[i, j]), 4), t=round(float(t[i, j]), 2))
        name = En[i] + ('' if j == 0 else ' and ' + Hn[j])
        out.append(dict(rule=name, call='UP' if s > 0 else 'DOWN', **r))
    # direction-only view (prediction markets): best hit rates, no fee
    # machine learning
    ml = {}
    Xf = X.fillna(X[TR].median()); yb = (yv > 0).astype(int)
    for nm, mdl in (('logistic regression', LogisticRegression(C=0.1, max_iter=300)),
                    ('gradient boosting', HistGradientBoostingClassifier(max_iter=300, learning_rate=0.05, max_leaf_nodes=15, min_samples_leaf=200, l2_regularization=1.0, early_stopping=True, validation_fraction=0.2, random_state=0))):
        mu, sdv = Xf[TR].mean(), Xf[TR].std().replace(0, 1); Z = ((Xf - mu) / sdv).clip(-5, 5).values
        mdl.fit(Z[TR], yb[TR]); p = mdl.predict_proba(Z)[:, 1]
        # trade only when confident: threshold chosen on validation (top 10%/20%/all of confidence)
        best = None
        for qq in (0.0, 0.6, 0.8, 0.9):
            cut = np.quantile(np.abs(p[TR] - 0.5), qq) if qq else -1
            sel = np.abs(p - 0.5) > cut; g = np.where(p > 0.5, 1, -1) * yv - FEE
            sv = stat(g[VA & sel])
            if best is None or sv['t'] > best[1]['t']: best = (qq, sv, cut)
        qq, _, cut = best; sel = np.abs(p - 0.5) > cut; g = np.where(p > 0.5, 1, -1) * yv - FEE
        dh = (np.where(p > 0.5, 1, -1) * yv) > 0; conf = np.abs(p - 0.5); buckets = []
        for lo_q, hi_q in ((0, .5), (.5, .8), (.8, .9), (.9, 1.0)):
            lo_c, hi_c = np.quantile(conf[TR], lo_q), np.quantile(conf[TR], hi_q) if hi_q < 1 else 9
            m2 = HO & (conf >= lo_c) & (conf < hi_c); nn = int(m2.sum()); hh = float(dh[m2].mean()) if nn else 0
            buckets.append(dict(conf=f'{int(lo_q*100)}-{int(hi_q*100)}%', n=nn, hit=round(hh, 4), z=round((hh - .5) / np.sqrt(.25 / max(nn, 1)), 2)))
        hold_months = pd.Series(dh[HO], index=idx[HO]).resample('QS').mean().round(3)
        ml[nm] = dict(hold_by_confidence=buckets, hold_by_quarter={str(k.date()): float(v) for k, v in hold_months.items()},
                      val_direction_hit=round(float(dh[VA].mean()), 4), hold_n=int(HO.sum()), trade_share=round(1 - qq, 2), train=stat(g[TR & sel]), val=stat(g[VA & sel]), hold=stat(g[HO & sel]),
                      hold_direction_hit=round(float(((np.where(p > 0.5, 1, -1) * yv) > 0)[HO].mean()), 4))
    base = dict(always_up=dict(train=stat(yv[TR] - FEE), val=stat(yv[VA] - FEE), hold=stat(yv[HO] - FEE)),
                avg_abs_move_bp=round(float(np.nanmean(np.abs(yv[HO])) * 1e4), 1))
    print(f'{label}: {X.shape[0]} bars, {tested} rule systems, {len(cand)} passed train+val, {time.time() - t0:.0f}s', flush=True)
    return dict(horizon=label, bars=int(X.shape[0]), systems=tested + 2 * 4, passed=len(cand), picks=out, dir_passed=len(dcand), dir_picks=dpicks, ml=ml, base=base,
                hold_from=str(va_end.date()), features=len(cols))


def regime(d):
    """Classic crash filters on daily closes (standard settings, nothing fitted): long when the rule is on, else cash."""
    c = d.c; r = np.log(c / c.shift(1)).shift(-1)                      # tomorrow's return, decided at today's close
    rules = {
        'buy and hold': pd.Series(1.0, index=c.index),
        'above 200-day average': (c > c.rolling(200).mean()).astype(float),
        '50-day above 200-day average': (c.rolling(50).mean() > c.rolling(200).mean()).astype(float),
        '30-day return positive': (c / c.shift(30) > 1).astype(float),
        'less than 20% below 90-day high': (c / d.h.rolling(90).max() > 0.8).astype(float),
        '20-day above 50-day average': (c.rolling(20).mean() > c.rolling(50).mean()).astype(float),
    }
    periods = {'2018 crash (Dec 2017 → Dec 2018)': ('2017-12-17', '2018-12-15'), 'COVID crash (Feb → Mar 2020)': ('2020-02-13', '2020-03-13'),
               '2022 crash (Nov 2021 → Nov 2022)': ('2021-11-10', '2022-11-21'), 'This crash (Oct 2025 → Dec 2026)': ('2025-10-06', '2026-12-06'),
               'Whole history (2018 → 2026)': ('2018-03-01', '2026-12-06')}
    out = {}
    for name, (a, b) in periods.items():
        row = {}
        for rn, on in rules.items():
            g = (on.shift(0) * r).loc[a:b].dropna(); sw = on.diff().abs().loc[a:b].sum() * 0.0003
            eq = np.exp(g.cumsum() - 0); tot = float(np.exp(g.sum()) * (1 - 0) - 1) - float(sw)
            dd = float((eq / eq.cummax() - 1).min()) if len(eq) else 0.0
            row[rn] = dict(ret=round(tot, 3), maxdd=round(dd, 3), in_market=round(float(on.loc[a:b].mean()), 2))
        out[name] = row
    return out


def main():
    a = np.load(sys.argv[1]); dl = pd.read_csv(sys.argv[2]); dl.index = pd.to_datetime(dl.t, unit='ms'); dl['tb'] = 0.0
    results = []
    for rule, label, per_day in (('5min', '5m', 288), ('15min', '15m', 96), ('1h', '1h', 24), ('4h', '4h', 6), ('1D', '1d', 1)):
        b = bars_from_1m(a, rule); X, y = features(b, per_day); results.append(search(X, y, b.index, TRAIN_END, VAL_END, label))
        json.dump(dict(results=results), open(sys.argv[3], 'w'))
    X, y = features(dl[['o', 'h', 'l', 'c', 'v', 'tb']], 1); results.append(search(X, y, dl.index, LONG_TRAIN_END, LONG_VAL_END, '1d (2017+)'))
    json.dump(dict(results=results, regime=regime(dl), fee_bp=FEE * 1e4, made=time.strftime('%Y-%m-%d')), open(sys.argv[3], 'w'), indent=1)


if __name__ == '__main__':
    main()
