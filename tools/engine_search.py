"""Bitcoin Quantum — Engine Search (paper research, not financial advice).

Combines everything found so far into thousands of engines and grades them as Polymarket-style Up/Down bets on the
next 5m / 15m / 1h / 4h window (buy at $0.52 / $0.53 / $0.54, paid $1 when the next candle closes the called way).

Information groups (all known at the close of the signal candle):
  indicators  returns, RSI, distance from averages, range position, streaks, EMA gap, volatility, volume (Predictor Search)
  structure   distance to supply/demand zones, order blocks and gaps; wick/body; liquidity-sweep flags (Price-Action Search)
  backdrop    1/7/30-day returns, distance below 30/90/365-day highs, vs 200-day average, 7-day volatility (crash filter)
  time        hour of day, day of week
  flow        buyer share of volume (last candle, last 6)
  bigger tf   indicators of the next two bigger timeframes, as of their last closed candle
Engines = information mix × model (3 logistic, 3 gradient boosting, 1 blend) × market filter (all, uptrend only,
downtrend only, with the 30-day trend, against it) × confidence cut (all, top 50/20/10/3%).
Models are fitted on Jan 2022 → Dec 2024. Engines are ranked on Jan → Aug 2025 only. Sep 2025 → Dec 2026 (the crash)
is graded once for the ranked engines.
usage: python3 -I tools/engine_search.py btc1m_full.npy out.json
"""
import json, sys, time, os
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import predictor_search as PS, price_action_search as PA
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier

TRAIN_END, VAL_END = np.datetime64('2025-01-01'), np.datetime64('2025-09-01')
PRICES = (0.52, 0.53, 0.54)
TF = {'5m': ('5min', 288, ['15m', '1h']), '15m': ('15min', 96, ['1h', '4h']), '1h': ('1h', 24, ['4h', '1D']), '4h': ('4h', 6, ['1D', '3D'])}
RULE = {'15m': ('15min', 96), '1h': ('1h', 24), '4h': ('4h', 6), '1D': ('1D', 1), '3D': ('3D', 1 / 3)}
GROUPS = {
    'indicators': lambda n: n.startswith(('return ', 'RSI', 'distance from', 'position in', 'volatility 12', 'volume vs', 'candle body', 'upper wick', 'lower wick', 'streak', 'EMA')) and not n.startswith(('return 1 day', 'return 7 days', 'return 30 days')),
    'structure': lambda n: n.startswith(('distance to last', 'wick/body', 'sweep')),
    'backdrop': lambda n: n.startswith(('return 1 day', 'return 7 days', 'return 30 days', 'below ', 'vs 200', '7-day vol')),
    'time': lambda n: n in ('hour of day (UTC)', 'day of week'),
    'flow': lambda n: n.startswith('buyer share'),
    'bigger tf': lambda n: n.startswith('['),
}
MIXES = [('indicators',), ('structure',), ('indicators', 'structure'), ('indicators', 'structure', 'backdrop'),
         ('indicators', 'structure', 'backdrop', 'time'), ('indicators', 'structure', 'flow'), ('indicators', 'structure', 'bigger tf'),
         ('indicators', 'structure', 'backdrop', 'time', 'flow', 'bigger tf'), ('structure', 'backdrop', 'bigger tf'), ('indicators', 'backdrop', 'time', 'flow')]
MODELS = {
    'logistic C=0.01': lambda: LogisticRegression(C=0.01, max_iter=400), 'logistic C=0.1': lambda: LogisticRegression(C=0.1, max_iter=400),
    'logistic C=1': lambda: LogisticRegression(C=1.0, max_iter=400),
    'boosting small': lambda: HistGradientBoostingClassifier(max_iter=200, learning_rate=0.05, max_leaf_nodes=7, min_samples_leaf=500, early_stopping=True, random_state=0),
    'boosting medium': lambda: HistGradientBoostingClassifier(max_iter=300, learning_rate=0.05, max_leaf_nodes=15, min_samples_leaf=300, l2_regularization=1.0, early_stopping=True, random_state=0),
    'boosting large': lambda: HistGradientBoostingClassifier(max_iter=500, learning_rate=0.03, max_leaf_nodes=31, min_samples_leaf=200, l2_regularization=2.0, early_stopping=True, random_state=0),
}


def structure(d):
    o, h, l, c = (d[k].values for k in 'ohlc'); F = {}
    b, tp, bt, zd = PA.sd_zones(d, 0.4, 2.0, 1.0, True); B2, T2, Bo2, Z2 = PA.ob_zones(d, 5, True, False); fb, ft, fbt, fz = PA.fvg_zones(d, 0.0)
    for nm, (bn, tp_, bt_, zz) in {'zone': (b, tp, bt, zd), 'order block': (B2, T2, Bo2, Z2), 'gap': (fb, ft, fbt, fz)}.items():
        for side, lab in ((1, 'demand'), (-1, 'supply')):
            m = zz == side; zt = pd.DataFrame(dict(t=np.minimum(bn[m], len(c) - 1), top=tp_[m], bot=bt_[m])).sort_values('t')
            lvl = pd.Series(np.nan, index=range(len(c))); lvl.iloc[zt.t.values] = (zt.top.values if side > 0 else zt.bot.values)
            F[f'distance to last {nm} {lab} (ATR)'] = (c - lvl.ffill(limit=500).values) / d.atr.values
    rng = np.maximum(h - l, 1e-9); F['wick/body up'] = (h - np.maximum(o, c)) / rng; F['wick/body down'] = (np.minimum(o, c) - l) / rng
    for L in (3, 10): s, _ = PA.sweeps(d, L); F[f'sweep {L}'] = s.astype(float); F[f'sweep {L} prev'] = np.r_[0, s[:-1]].astype(float)
    return pd.DataFrame(F, index=d.index)


def bars(a, rule):
    d = PA.bars(a, rule); tb = pd.Series(a[:, 6], index=pd.to_datetime(a[:, 0], unit='s')).resample(rule, label='left', closed='left').sum()
    d['tb'] = tb.reindex(d.index).fillna(0); return d


def bigger(a, key, close_times):
    """Indicators of a bigger timeframe as of its last CLOSED candle at each of our candle closes."""
    rule, pdays = RULE[key]; b = bars(a, rule); X, _ = PS.features(b[['o', 'h', 'l', 'c', 'v', 'tb']], max(1, int(round(pdays))))
    keep = ['return 1 bars', 'return 3 bars', 'RSI 14', 'position in 20-bar range', 'EMA 12 vs 48', 'distance from 20-bar average', 'volatility 12 vs 96 bars', 'candle body']
    X = X[keep].copy(); X.columns = [f'[{key}] {k}' for k in keep]
    X['close'] = X.index + pd.Timedelta(rule if rule[-1] != 'D' else rule.replace('D', 'D'))
    X = X.reset_index(drop=True).sort_values('close')
    m = pd.merge_asof(pd.DataFrame({'close': close_times}), X, on='close', direction='backward')
    return m.drop(columns='close').set_index(close_times)


def run(a, label):
    t0 = time.time(); rule, per_day, big = TF[label]; d = bars(a, rule)
    X, _ = PS.features(d[['o', 'h', 'l', 'c', 'v', 'tb']], per_day); S = structure(d)
    closes = d.index + pd.Timedelta(rule); B = pd.concat([bigger(a, k, closes) for k in big], axis=1); B.index = d.index
    A = pd.concat([X, S, B], axis=1).replace([np.inf, -np.inf], np.nan)
    o, c = d.o.values, d.c.values; win_up = np.r_[c[1:] > o[1:], False]; ok = np.r_[np.isfinite(c[1:]), False] & (A.notna().mean(axis=1).values > 0.8)
    idx = d.index.values; TR, VA, HO = ok & (idx < TRAIN_END), ok & (idx >= TRAIN_END) & (idx < VAL_END), ok & (idx >= VAL_END)
    up30 = (A['return 30 days'].values > 0)
    FILT = {'all markets': np.ones(len(d), bool), 'uptrend only (30-day return > 0)': up30, 'downtrend only (30-day return < 0)': ~up30}
    med = A[TR].median(); Z = A.fillna(med); mu, sd = Z[TR].mean(), Z[TR].std().replace(0, 1); Z = ((Z - mu) / sd).clip(-6, 6)
    engines, probs = [], {}
    for mix in MIXES:
        cols = [k for k in A.columns if any(GROUPS[g](k) for g in mix)]
        if not cols: continue
        Zm = Z[cols].values.astype(np.float32)
        for mn, mk in MODELS.items():
            m = mk().fit(Zm[TR], win_up[TR].astype(int)); probs[(mix, mn)] = m.predict_proba(Zm)[:, 1]
        best_l = max((k for k in MODELS if k.startswith('logistic')), key=lambda k: np.mean(((probs[(mix, k)] > .5) == win_up)[VA]))
        best_b = max((k for k in MODELS if k.startswith('boosting')), key=lambda k: np.mean(((probs[(mix, k)] > .5) == win_up)[VA]))
        probs[(mix, 'blend')] = (probs[(mix, best_l)] + probs[(mix, best_b)]) / 2
        for mn in list(MODELS) + ['blend']:
            p = probs[(mix, mn)]; call_up = p > 0.5; right = call_up == win_up; conf = np.abs(p - 0.5)
            filt = dict(FILT); filt['with the 30-day trend'] = call_up == up30; filt['against the 30-day trend'] = call_up != up30
            for fn, fm in filt.items():
                for q in (0.0, 0.5, 0.8, 0.9, 0.97):
                    cut = np.quantile(conf[TR & fm], q) if q and (TR & fm).any() else -1; sel = fm & (conf > cut)
                    e = dict(info=' + '.join(mix), model=mn, filter=fn, confidence='all' if not q else f'top {int(round((1 - q) * 100))}%')
                    for part, P in (('train', TR), ('val', VA), ('hold', HO)):
                        k = int((sel & P).sum()); h = float(right[sel & P].mean()) if k else 0.0
                        e[part] = dict(n=k, hit=round(h, 4), z=round(float((h - .5) / np.sqrt(.25 / max(k, 1))), 2), roi53=round(h / 0.53 - 1, 4))
                    e['hold'].update({f'roi{int(pp*100)}': round(e['hold']['hit'] / pp - 1, 4) for pp in PRICES})
                    if k := e['hold']['n']:
                        sh = sel & HO; pnl = np.where(right[sh], (1 - .53) / .53, -1.0); eq = np.cumsum(pnl); e['hold']['maxdd53'] = round(float((eq - np.maximum.accumulate(np.r_[0, eq])[1:]).min()), 1)
                        e['hold']['by_quarter'] = {str(kq.date()): round(float(v), 3) for kq, v in pd.Series(right[sh], index=idx[sh]).resample('QS').mean().items()}
                    engines.append(e)
        print(f'  {label} {" + ".join(mix)}: {time.time() - t0:.0f}s', flush=True)
    # importance proxy for the full-information logistic model: |coefficient| on standardized inputs
    cols = [k for k in A.columns if any(GROUPS[g](k) for g in MIXES[7])]
    lr = LogisticRegression(C=0.1, max_iter=400).fit(Z[cols].values[TR], win_up[TR].astype(int))
    imp = sorted(zip(cols, lr.coef_[0]), key=lambda x: -abs(x[1]))[:15]
    print(f'{label}: {len(d)} candles, {len(engines)} engines, {time.time() - t0:.0f}s', flush=True)
    return dict(horizon=label, candles=len(d), engines=engines, top_inputs=[(k, round(float(v), 4)) for k, v in imp])


def main():
    a = np.load(sys.argv[1]); out = {}
    for label in ('4h', '1h', '15m', '5m'):
        out[label] = run(a, label); json.dump(out, open(sys.argv[2], 'w'))


if __name__ == '__main__':
    main()
