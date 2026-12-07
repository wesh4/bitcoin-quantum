"""Bitcoin Quantum — Bot Race (paper only, not financial advice).

150 bot variants trade the last 3 months (Sep 7 → Dec 6 2026) as if live, on Polymarket-style Up/Down markets:
after a candle closes, a bot may buy UP or DOWN for the next 5m / 15m / 1h window at $0.53 a share (also scored at
$0.52 and $0.54); a share pays $1 if the next candle closes the called way. Every bot starts with $1,000.
Models are fitted on Jan 2022 → May 2026; confidence cut points and Kelly sizes come from Jun 1 → Sep 6 2026.
Nothing from the race period is used to build or tune any bot.
usage: python3 -I tools/bot_race.py btc1m_full.npy out.json
"""
import json, sys, time, os
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import predictor_search as PS, price_action_search as PA, engine_search as ES
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier

FIT_END, CAL_END, RACE_END = np.datetime64('2026-06-01'), np.datetime64('2026-09-07'), np.datetime64('2026-12-07')
PRICE, START = 0.53, 1000.0
FULL = ('indicators', 'structure', 'backdrop', 'time', 'flow', 'bigger tf')
MIX = {'indicators': ('indicators',), 'chart structure + indicators': ('indicators', 'structure'), 'everything': FULL,
       'structure + backdrop + bigger tf': ('structure', 'backdrop', 'bigger tf'), 'indicators + backdrop + time + flow': ('indicators', 'backdrop', 'time', 'flow'),
       'indicators + structure + flow': ('indicators', 'structure', 'flow')}
MODEL = {'logistic': lambda: LogisticRegression(C=0.1, max_iter=400), 'logistic strong': lambda: LogisticRegression(C=0.01, max_iter=400),
         'boosting': ES.MODELS['boosting medium'], 'boosting large': ES.MODELS['boosting large']}


def build(a, label):
    rule, per_day, big = ES.TF[label]; d = ES.bars(a, rule)
    X, _ = PS.features(d[['o', 'h', 'l', 'c', 'v', 'tb']], per_day); S = ES.structure(d)
    closes = d.index + pd.Timedelta(rule); B = pd.concat([ES.bigger(a, k, closes) for k in big], axis=1); B.index = d.index
    A = pd.concat([X, S, B], axis=1).replace([np.inf, -np.inf], np.nan)
    o, c = d.o.values, d.c.values; up = np.r_[c[1:] > o[1:], False]; idx = d.index.values
    ok = np.r_[np.isfinite(c[1:]), False] & (A.notna().mean(axis=1).values > 0.8)
    FIT, CAL, RACE = ok & (idx < FIT_END), ok & (idx >= FIT_END) & (idx < CAL_END), ok & (idx >= CAL_END) & (idx < RACE_END)
    med = A[FIT].median(); Z = A.fillna(med); mu, sd = Z[FIT].mean(), Z[FIT].std().replace(0, 1); Z = ((Z - mu) / sd).clip(-6, 6)
    return dict(d=d, A=A, Z=Z, up=up, idx=idx, FIT=FIT, CAL=CAL, RACE=RACE)


def rsi(c, n):
    r = pd.Series(c).diff(); u = r.clip(lower=0).ewm(alpha=1 / n, adjust=False).mean(); v = (-r.clip(upper=0)).ewm(alpha=1 / n, adjust=False).mean()
    return (100 - 100 / (1 + u / v)).values


def simulate(call, up, idx, RACE, sizing='flat', kelly=0.0):
    """call: +1 UP / -1 DOWN / 0 no bet per candle (decided at its close, for the next candle)."""
    t = np.nonzero(RACE & (call != 0))[0]; right = (call[t] > 0) == up[t]
    bank, eq, stakes = START, [], []
    for r in right:
        stake = 10.0 if sizing == 'flat' else bank * (0.02 if sizing == '2% of bankroll' else kelly)
        stake = min(stake, bank) if bank > 0 else 0.0
        bank += stake * ((1 - PRICE) / PRICE) if r else -stake; eq.append(bank); stakes.append(stake)
    n = len(t); hit = float(right.mean()) if n else 0.0
    eqs = pd.Series(eq, index=pd.to_datetime(idx[t])) if n else pd.Series(dtype=float)
    daily = eqs.resample('1D').last().ffill() if n else eqs
    peak = np.maximum.accumulate(np.r_[START, eq]); dd = float(((np.r_[START, eq] - peak) / peak).min())
    return dict(bets=int(n), right=round(hit, 4), final=round(float(bank), 2), max_drawdown=round(dd, 4),
                roi52=round(hit / 0.52 - 1, 4) if n else 0, roi53=round(hit / 0.53 - 1, 4) if n else 0, roi54=round(hit / 0.54 - 1, 4) if n else 0,
                daily={str(k.date()): round(float(v), 2) for k, v in daily.items()})


def main():
    a = np.load(sys.argv[1]); bots = []; t0 = time.time(); rng = np.random.default_rng(7)
    for tf in ('1h', '15m', '5m'):
        D = build(a, tf); d, A, Z, up, idx, FIT, CAL, RACE = (D[k] for k in ('d', 'A', 'Z', 'up', 'idx', 'FIT', 'CAL', 'RACE'))
        P = {}
        def prob(mix, model):
            if (mix, model) not in P:
                cols = [k for k in A.columns if any(ES.GROUPS[g](k) for g in MIX[mix])]
                m = MODEL[model]().fit(Z[cols].values[FIT], up[FIT].astype(int)); P[(mix, model)] = m.predict_proba(Z[cols].values)[:, 1]
            return P[(mix, model)]
        def ml_call(p, top, filt=None):
            conf = np.abs(p - 0.5); cut = np.quantile(conf[CAL], 1 - top)              # cut point from the calibration months
            call = np.where(conf > cut, np.where(p > 0.5, 1, -1), 0)
            return call if filt is None else np.where(filt(call), call, 0)
        def add(name, family, call, sizing='flat'):
            cal_t = CAL & (call != 0); cal_hit = float(((call[cal_t] > 0) == up[cal_t]).mean()) if cal_t.any() else 0.5
            k = float(np.clip(0.25 * (cal_hit - PRICE) / (1 - PRICE), 0, 0.05))     # quarter-Kelly from calibration, max 5%
            r = simulate(call, up, idx, RACE, sizing, k); r.update(name=f'{tf} · {name}' + ('' if sizing == 'flat' else f' · {sizing}'), timeframe=tf, family=family,
                                                         calibration_right=round(cal_hit, 4), sizing=sizing); bots.append(r)
        up30 = A['return 30 days'].values > 0; hour = pd.DatetimeIndex(idx).hour
        # 1. model bots: 4 information mixes × 2 models × 3 confidence levels
        for mix in ('indicators', 'chart structure + indicators', 'everything', 'structure + backdrop + bigger tf'):
            for model in ('logistic', 'boosting'):
                for top in (0.03, 0.10, 0.20):
                    add(f'{model} on {mix}, top {int(top * 100)}%', 'model', ml_call(prob(mix, model), top))
        pe = prob('everything', 'boosting')
        # 2. more models and mixes
        for mix, model in (('indicators + backdrop + time + flow', 'logistic'), ('indicators + backdrop + time + flow', 'boosting'), ('indicators + structure + flow', 'boosting'),
                           ('everything', 'boosting large'), ('everything', 'logistic strong')):
            add(f'{model} on {mix}, top 10%', 'model', ml_call(prob(mix, model), 0.10))
        add('boosting on everything, top 1%', 'model', ml_call(pe, 0.01))
        pb = (prob('everything', 'logistic') + pe) / 2; add('blend (logistic + boosting) on everything, top 10%', 'model', ml_call(pb, 0.10))
        # 3. sizing
        c10 = ml_call(pe, 0.10)
        for s in ('2% of bankroll', 'quarter-Kelly'): add('boosting on everything, top 10%', 'model + sizing', c10, s)
        # 4. market filters and hours
        add('boosting on everything, top 10%, with the 30-day trend', 'model + filter', ml_call(pe, 0.10, lambda c: (c > 0) == up30))
        add('boosting on everything, top 10%, against the 30-day trend', 'model + filter', ml_call(pe, 0.10, lambda c: (c > 0) != up30))
        add('boosting on everything, top 10%, downtrend markets only', 'model + filter', ml_call(pe, 0.10, lambda c: ~up30))
        add('boosting on everything, top 10%, US hours (13–21 UTC)', 'model + filter', ml_call(pe, 0.10, lambda c: (hour >= 13) & (hour < 21)))
        add('boosting on everything, top 10%, Asia hours (0–8 UTC)', 'model + filter', ml_call(pe, 0.10, lambda c: hour < 8))
        # 5. rule bots
        c, o, h, l = d.c.values, d.o.values, d.h.values, d.l.values; r6 = rsi(c, 6)
        for q in (0.2, 0.1):
            hi, lo = np.nanquantile(r6[FIT], [1 - q, q]); add(f'fast-RSI fade, top/bottom {int(q * 100)}%', 'rule', np.where(r6 >= hi, -1, np.where(r6 <= lo, 1, 0)))
        fade = np.where(r6 >= np.nanquantile(r6[FIT], .8), -1, np.where(r6 <= np.nanquantile(r6[FIT], .2), 1, 0))
        add('model and RSI fade agree (top 20%)', 'rule + model', np.where((ml_call(pe, 0.20) == fade) & (fade != 0), fade, 0))
        last = np.sign(c - o).astype(int)
        add('follow the last candle', 'rule', last); add('fade the last candle', 'rule', -last)
        add('30-day trend (UP if 30-day return > 0)', 'rule', np.where(up30, 1, -1))
        if tf in ('5m', '15m'):
            b, tp, bt, zd = PA.sd_zones(d, 0.5, 1.5, 1.5, False); s, _ = PA.zone_signals(o, h, l, c, b, tp, bt, zd, 2000, False); add('supply/demand zone bounce', 'chart pattern', s)
            b, tp, bt, zd = PA.ob_zones(d, 20, False, True); s, _ = PA.zone_signals(o, h, l, c, b, tp, bt, zd, 2000, False); add('breaker block bounce', 'chart pattern', s)
            b, tp, bt, zd = PA.ob_zones(d, 5, True, False); s, _ = PA.zone_signals(o, h, l, c, b, tp, bt, zd, 2000, False); add('order block bounce', 'chart pattern', s)
            b, tp, bt, zd = PA.fvg_zones(d, 0.5); s, _ = PA.zone_signals(o, h, l, c, b, tp, bt, zd, 500, False); add('fair value gap 50% retrace', 'chart pattern', s)
            s, _ = PA.sweeps(d, 5); add('liquidity sweep reversal', 'chart pattern', s)
        # 6. controls
        add('always UP', 'control', np.ones(len(c), int)); add('always DOWN', 'control', -np.ones(len(c), int))
        add('coin flip (every candle)', 'control', rng.choice([-1, 1], len(c)))
        add('coin flip (10% of candles)', 'control', np.where(rng.random(len(c)) < 0.1, rng.choice([-1, 1], len(c)), 0))
        print(f'{tf}: {len(bots)} bots so far, {time.time() - t0:.0f}s', flush=True)
        json.dump(dict(bots=bots), open(sys.argv[2], 'w'))
    bots.sort(key=lambda b: -b['final'])
    json.dump(dict(bots=bots, race=['2026-09-07', '2026-12-06'], price=PRICE, start=START, made=time.strftime('%Y-%m-%d')), open(sys.argv[2], 'w'))
    print('total bots', len(bots))


if __name__ == '__main__':
    main()
