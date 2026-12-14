#!/usr/bin/env python3
"""Survivor Search (2026-12-13): the gauntlet from the owner's trading videos, on daily candles.

2,669 rules in seven families run on ten markets (nine coins and PAXG gold; Binance daily candles). Every trade has a
stop, pays 0.15% per side, and is sized to 25% yearly volatility (never more than the account, never added to).
Rules are judged on 2018-2022 (in-sample) and tested once on Jan 2023 - Nov 2026 (out-of-sample). Then the survival
gauntlet from wiki/Video Lessons.md: profitable after costs, works on 7+ of 10 markets, drawdown under 25%, 3%+ a
year, and a deflated Sharpe ratio that accounts for all 2,669 rules tried. 1,000 random rules run the same gauntlet
as a luck control.

python3 -I tools/survivor_search.py <folder of Binance SYMBOL-1d-YYYY-MM.zip files> <out.json>
"""
import ctypes, datetime, glob, itertools, json, math, os, subprocess, sys, zipfile
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view as win
from scipy.stats import kurtosis, norm, skew

np.seterr(all="ignore")
DATA, OUT = sys.argv[1], sys.argv[2]
SO = "/tmp/survivor_sim.so"
subprocess.run(["gcc", "-O3", "-shared", "-fPIC", "-o", SO,
                os.path.join(os.path.dirname(os.path.abspath(__file__)), "survivor_sim.c")], check=True)
lib = ctypes.CDLL(SO)
D, B, I = ctypes.POINTER(ctypes.c_double), ctypes.POINTER(ctypes.c_ubyte), ctypes.POINTER(ctypes.c_int)
lib.sim.argtypes = [ctypes.c_int] + [D] * 6 + [B] * 4 + [ctypes.c_double, ctypes.c_int, ctypes.c_double, D, D, I]
lib.sim.restype = ctypes.c_int

MARKETS = ["BTCUSDT", "ETHUSDT", "BNBUSDT", "XRPUSDT", "ADAUSDT", "LTCUSDT", "SOLUSDT", "DOGEUSDT", "LINKUSDT", "PAXGUSDT"]
DAY = lambda y, m, d: (datetime.date(y, m, d) - datetime.date(1970, 1, 1)).days
SPLIT, END = DAY(2023, 1, 1), DAY(2026, 11, 30)
COST, TVOL, WARM = 0.0015, 0.25, 250


def load(sym):
    rows = {}
    for f in sorted(glob.glob(os.path.join(DATA, f"{sym}-1d-*.zip"))):
        with zipfile.ZipFile(f) as z:
            for line in z.read(z.namelist()[0]).decode().splitlines():
                p = line.split(",")
                try:
                    t, o, h, l, c = int(p[0]), *map(float, p[1:5])
                except ValueError:
                    continue
                d = (t // 1000 if t > 10**14 else t) // 86400000
                if d <= END:
                    rows[d] = (o, h, l, c)
    days = np.array(sorted(rows))
    return days, [np.ascontiguousarray(x) for x in np.array([rows[d] for d in days]).T]


def sma(x, n):
    out = np.full(len(x), np.nan)
    cs = np.cumsum(np.insert(x, 0, 0.0))
    out[n - 1:] = (cs[n:] - cs[:-n]) / n
    return out


def lag(x, k):
    out = np.full(len(x), np.nan)
    out[k:] = x[:-k]
    return out


def prior(x, n, f):  # max or min of the n bars before this one
    out = np.full(len(x), np.nan)
    out[n:] = f(win(x, n), axis=1)[:-1]
    return out


def rsi(c, n):
    d = np.diff(c, prepend=c[0])
    up, dn = np.maximum(d, 0), np.maximum(-d, 0)
    au, ad = np.zeros(len(c)), np.zeros(len(c))
    for i in range(1, len(c)):
        au[i] = au[i - 1] + (up[i] - au[i - 1]) / n
        ad[i] = ad[i - 1] + (dn[i] - ad[i - 1]) / n
    return np.where(ad > 0, 100 - 100 / (1 + au / np.where(ad > 0, ad, 1)), 100.0)


class Mk:
    def __init__(s, i, sym):
        s.i, s.sym = i, sym
        s.days, (s.o, s.h, s.l, s.c) = load(sym)
        s.n = len(s.c)
        pc = np.concatenate([[s.c[0]], s.c[:-1]])
        s.atr = np.nan_to_num(sma(np.maximum(s.h - s.l, np.maximum(abs(s.h - pc), abs(s.l - pc))), 14))
        lr = np.diff(np.log(s.c), prepend=np.log(s.c[0]))
        vol = np.full(s.n, np.nan)
        vol[29:] = win(lr, 30).std(axis=1, ddof=1) * math.sqrt(365)
        s.size = np.ascontiguousarray(np.nan_to_num(np.minimum(1.0, TVOL / vol)))
        s.cache = {}

    def get(s, key, fn):
        if key not in s.cache:
            s.cache[key] = fn()
        return s.cache[key]

    def sma(s, n): return s.get(("sma", n), lambda: sma(s.c, n))
    def rsi(s, n): return s.get(("rsi", n), lambda: rsi(s.c, n))
    def roc(s, n): return s.get(("roc", n), lambda: s.c / lag(s.c, n) - 1)
    def pmax(s, n): return s.get(("pmax", n), lambda: prior(s.h, n, np.max))
    def pmin(s, n): return s.get(("pmin", n), lambda: prior(s.l, n, np.min))


def signals(k, r):
    """(enter long, exit long, enter short, exit short, max hold days) for rule r on market k, at each close."""
    c, Z, fam = k.c, np.zeros(k.n, bool), r["fam"]
    if fam in ("sma", "cross", "mom"):
        if fam == "sma":
            s = k.sma(r["n"])
            up, dn = c > s, c < s
            if r["k"]:
                sl = s - lag(s, r["k"])
                up, dn = up & (sl > 0), dn & (sl < 0)
        elif fam == "cross":
            f, s = k.sma(r["f"]), k.sma(r["s"])
            up, dn = f > s, f < s
        else:
            mo = k.roc(r["L"])
            up, dn = mo > r["thr"], mo < -r["thr"]
        return up, ~up, (dn if r["ls"] else Z), (~dn if r["ls"] else Z), 0
    if fam == "donch":
        if not r["ls"]:
            return c > k.pmax(r["N"]), c < k.pmin(r["M"]), Z, Z, 0
        return c > k.pmax(r["N"]), c < k.pmin(r["M"]), c < k.pmin(r["N"]), c > k.pmax(r["M"]), 0
    if fam == "pull":  # video 3: above a rising long average, rate of change reset near zero after being high
        s = k.sma(r["S"])
        trend = (c > s) & (s - lag(s, r["k"]) > 0)
        roc = k.roc(r["L"])
        was = k.get(("was", r["L"], r["w"]), lambda: prior(np.nan_to_num(roc, nan=-9.0), r["w"], np.max))
        return trend & (was >= r["h"]) & (roc <= r["t"]) & (roc >= -0.05), ~trend, Z, Z, r["H"]
    if fam == "rsi":
        rs = k.rsi(r["ln"])
        e = rs < r["thr"]
        if r["T"]:
            e = e & (c > k.sma(r["T"]))
        x = {"r50": rs > 50, "r70": rs > 70, "sma5": c > k.sma(5), "h5": Z}[r["ex"]]
        return e, x, Z, Z, 5 if r["ex"] == "h5" else 0
    if fam == "cal":
        nd = k.days + 1  # the day the trade opens
        if r["kind"] == "wd":
            return (nd + 3) % 7 == r["d"], Z, Z, Z, 1
        if r["kind"] == "wkend":
            return (nd + 3) % 7 == 5, Z, Z, Z, 2
        dt = nd.astype("datetime64[D]")
        left = ((dt.astype("datetime64[M]") + np.timedelta64(1, "M")).astype("datetime64[D]") - dt).astype(int)
        return left == r["k"], Z, Z, Z, 2 * r["k"]
    if fam == "rand":
        g = np.random.default_rng([r["seed"], k.i])
        return g.random(k.n) < r["p"], Z, (g.random(k.n) < r["p"]) if r["two"] else Z, Z, r["H"]
    return ~Z, Z, Z, Z, 0  # hold


def sim(k, r):
    sig = signals(k, r)
    eL, xL, eS, xS = (np.ascontiguousarray(a, dtype=np.uint8) for a in sig[:4])
    ret, tp, td = np.zeros(k.n), np.zeros(k.n + 1), np.zeros(k.n + 1, dtype=np.int32)
    p = lambda a, t: a.ctypes.data_as(t)
    nt = lib.sim(k.n, p(k.o, D), p(k.h, D), p(k.l, D), p(k.c, D), p(k.atr, D), p(k.size, D), p(eL, B), p(xL, B),
                 p(eS, B), p(xS, B), float(r.get("m", 1e9)), int(sig[4]), COST, p(ret, D), p(tp, D), p(td, I))
    return ret, tp[:nt], td[:nt]


def st(r):
    if len(r) < 30:
        return dict(cagr=0.0, sharpe=0.0, dd=0.0)
    eq = np.concatenate([[1.0], np.cumprod(1 + r)])
    sd = r.std()
    return dict(cagr=float(eq[-1] ** (365 / len(r)) - 1), sharpe=float(r.mean() / sd * math.sqrt(365)) if sd > 0 else 0.0,
                dd=float(np.max(1 - eq / np.maximum.accumulate(eq))))


MK = [Mk(i, s) for i, s in enumerate(MARKETS)]
G0 = min(k.days[0] for k in MK)
GN = END - G0 + 1
AVAIL = np.zeros((len(MK), GN), bool)
for k in MK:
    AVAIL[k.i, k.days - G0] = True
    AVAIL[k.i, :k.days[0] - G0 + WARM] = False
VALID = AVAIL.any(axis=0)
GDAYS = np.arange(G0, END + 1)[VALID]
IS, OOS = GDAYS < SPLIT, GDAYS >= SPLIT
btc = MK[0]
s200 = sma(btc.c, 200)
sl = s200 - lag(s200, 20)
code = np.where((btc.c > s200) & (sl > 0), 0, np.where((btc.c < s200) & (sl < 0), 1, 2))
REGG = np.full(GN, 2)
REGG[btc.days - G0] = code
REG = REGG[VALID]


def evaluate(r):
    RM = np.full((len(MK), GN), np.nan)
    tps, tds = [], []
    for k in MK:
        ret, tp, td = sim(k, r)
        RM[k.i, k.days - G0] = ret
        ok = k.days[td] >= k.days[0] + WARM
        tps.append(tp[ok])
        tds.append(k.days[td[ok]])
    RM[~AVAIL] = np.nan
    RM = RM[:, VALID]
    P = np.nanmean(RM, axis=0)
    po = P[OOS]
    x = dict(r=r, is_=st(P[IS]), oos=st(po), all=st(P),
             mk=[st(RM[i, OOS][~np.isnan(RM[i, OOS])])["cagr"] for i in range(len(MK))],
             reg=[float(po[REG[OOS] == g].mean() * 365) for g in (0, 1, 2)],
             sr=float(po.mean() / po.std()) if po.std() > 0 else 0.0, sk=float(skew(po)), ku=float(kurtosis(po, fisher=False)))
    tp, td = np.concatenate(tps), np.concatenate(tds)
    o = td >= SPLIT
    x["tr"] = dict(n=int(len(tp)), oos_n=int(o.sum()), oos_win=float((tp[o] > 0).mean()) if o.any() else 0.0,
                   oos_worst=float(tp[o].min()) if o.any() else 0.0, worst=float(tp.min()) if len(tp) else 0.0)
    return x


R = []
for n_, k_, m, ls in itertools.product([20, 30, 50, 100, 150, 200], [0, 10, 20], [2, 3, 4], [0, 1]):
    R.append(dict(fam="sma", n=n_, k=k_, m=m, ls=ls))
for (f, s), m, ls in itertools.product([(f, s) for f in [5, 10, 20, 30, 50] for s in [20, 50, 100, 150, 200] if f < s], [2, 3, 4], [0, 1]):
    R.append(dict(fam="cross", f=f, s=s, m=m, ls=ls))
for L, thr, m, ls in itertools.product([7, 14, 20, 30, 60, 90, 120, 180, 250], [0, 0.05], [2, 3, 4], [0, 1]):
    R.append(dict(fam="mom", L=L, thr=thr, m=m, ls=ls))
for (N, M), m, ls in itertools.product([(N, M) for N in [10, 20, 30, 55, 100] for M in [5, 10, 20, 50] if M < N], [2, 3, 4], [0, 1]):
    R.append(dict(fam="donch", N=N, M=M, m=m, ls=ls))
for S, k_, L, t, h, w, H, m in itertools.product([100, 200], [10, 20, 40], [20, 40, 63], [0, 0.03], [0.1, 0.2, 0.3], [20, 60], [21, 42, 63], [2, 3, 4]):
    R.append(dict(fam="pull", S=S, k=k_, L=L, t=t, h=h, w=w, H=H, m=m))
for ln, thr, T, ex, m in itertools.product([2, 3, 5], [5, 10, 20, 30], [0, 100, 200], ["r50", "r70", "sma5", "h5"], [2, 3]):
    R.append(dict(fam="rsi", ln=ln, thr=thr, T=T, ex=ex, m=m))
R += [dict(fam="cal", kind="wd", d=d, m=3) for d in range(7)] + [dict(fam="cal", kind="wkend", m=3)]
R += [dict(fam="cal", kind="tom", k=k_, m=3) for k_ in [2, 3, 5]]
g = np.random.default_rng(7)
RAND = [dict(fam="rand", seed=i, p=float(g.uniform(0.01, 0.1)), H=int(g.integers(5, 61)), m=int(g.choice([2, 3, 4])),
             two=int(g.random() < 0.5)) for i in range(1000)]

real, rand = [], []
for i, r in enumerate(R + RAND):
    (real if i < len(R) else rand).append(evaluate(r))
    if i % 500 == 0:
        print("rule", i, flush=True)

N, T = len(real), int(OOS.sum())
V = np.var([x["sr"] for x in real])
EM = 0.5772156649
SR0 = math.sqrt(V) * ((1 - EM) * norm.ppf(1 - 1 / N) + EM * norm.ppf(1 - 1 / (N * math.e)))
for x in real + rand:
    s = x["sr"]
    x["dsr"] = float(norm.cdf((s - SR0) * math.sqrt(T - 1) / math.sqrt(max(1e-12, 1 - x["sk"] * s + (x["ku"] - 1) / 4 * s * s))))
    x["nmk"] = sum(c > 0 for c in x["mk"])

STEPS = [("in-sample profit", lambda x: x["is_"]["cagr"] > 0),
         ("out-of-sample profit", lambda x: x["oos"]["cagr"] > 0),
         ("works on 7+ of 10 markets", lambda x: x["nmk"] >= 7),
         ("drawdown under 25%", lambda x: x["all"]["dd"] <= 0.25),
         ("3%+ a year", lambda x: x["oos"]["cagr"] >= 0.03),
         ("clears the luck bar", lambda x: x["dsr"] >= 0.95)]


def gauntlet(rows):
    alive, funnel = list(rows), [len(rows)]
    for name, f in STEPS:
        for x in alive:
            if not f(x):
                x["failed"] = name
        alive = [x for x in alive if f(x)]
        funnel.append(len(alive))
    return alive, funnel


surv, funnel = gauntlet(real)
rsurv, rfunnel = gauntlet(rand)
prof = [x for x in real if x["oos"]["cagr"] > 0]
why = dict(oos_winners=len(prof), fewer_than_7_markets=sum(x["nmk"] < 7 for x in prof),
           drawdown_over_25=sum(x["all"]["dd"] > 0.25 for x in prof), under_3pct=sum(x["oos"]["cagr"] < 0.03 for x in prof),
           below_luck_bar=sum(x["dsr"] < 0.95 for x in prof))
fams = {}
for x in real:
    f = fams.setdefault(x["r"]["fam"], [0] * (len(STEPS) + 1))
    f[0] += 1
    for j, (_, fn) in enumerate(STEPS):
        if all(fn2(x) for _, fn2 in STEPS[:j + 1]):
            f[j + 1] += 1
hold = evaluate(dict(fam="hold"))
full = np.full((len(MK), GN), np.nan)
for k in MK:
    full[k.i, k.days - G0] = np.concatenate([[0.0], k.c[1:] / k.c[:-1] - 1])
full[~AVAIL] = np.nan
FB = np.nanmean(full[:, VALID], axis=0)
v3 = next(x for x in real if x["r"] == dict(fam="pull", S=200, k=20, L=63, t=0, h=0.2, w=60, H=63, m=3))
slim = lambda x: {k: x[k] for k in ("r", "is_", "oos", "all", "mk", "reg", "tr", "dsr", "nmk") if k in x} | {"failed": x.get("failed")}
top = sorted(surv, key=lambda x: -x["oos"]["sharpe"]) or sorted(real, key=lambda x: -x["dsr"])[:12]
RS = np.array([x["oos"]["sharpe"] for x in rand])
null = dict(p50=float(np.percentile(RS, 50)), p90=float(np.percentile(RS, 90)), p99=float(np.percentile(RS, 99)),
            max=float(RS.max()), real_above_max=int(sum(x["oos"]["sharpe"] > RS.max() for x in real)))
out = dict(random_null=null,markets={k.sym: [str(np.datetime64(int(k.days[0]), "D")), str(np.datetime64(int(k.days[-1]), "D"))] for k in MK},
           cost_per_side=COST, target_vol=TVOL, split="2023-01-01", rules=N, random_rules=len(rand),
           luck_bar_sharpe=SR0 * math.sqrt(365), steps=[s for s, _ in STEPS], funnel=funnel, random_funnel=rfunnel,
           why=why, families=fams, survivors=[slim(x) for x in top[:25]], video3_rule=slim(v3),
           hold_volscaled=slim(hold), hold_full=dict(is_=st(FB[IS]), oos=st(FB[OOS]), all=st(FB)),
           all_rules=[dict(r=x["r"], is_s=round(x["is_"]["sharpe"], 3), oos_s=round(x["oos"]["sharpe"], 3),
                           oos_cagr=round(x["oos"]["cagr"], 4), dd=round(x["all"]["dd"], 4), nmk=x["nmk"],
                           dsr=round(x["dsr"], 4), failed=x.get("failed")) for x in real])
json.dump(out, open(OUT, "w"), indent=1)
print(json.dumps({k: out[k] for k in ("luck_bar_sharpe", "funnel", "random_funnel", "random_null", "why", "families")}, indent=None))
f2 = lambda d: f"cagr {d['cagr']:+.1%} sharpe {d['sharpe']:.2f} dd {d['dd']:.1%}"
for x in top[:12]:
    print(("SURV " if x in surv else "BEST ") + json.dumps(x["r"]), "| IS", f2(x["is_"]), "| OOS", f2(x["oos"]), "| ALL dd",
          f"{x['all']['dd']:.1%}", "| mk", x["nmk"], "| win", f"{x['tr']['oos_win']:.0%}", "worst", f"{x['tr']['oos_worst']:.1%}",
          "n", x["tr"]["oos_n"], "| reg", [round(v, 3) for v in x["reg"]], "| dsr", round(x["dsr"], 3), "|", x.get("failed"))
print("VIDEO3", f2(v3["is_"]), "|", f2(v3["oos"]), "| mk", v3["nmk"], "| trades", v3["tr"], "| failed", v3.get("failed"))
print("HOLD volscaled", f2(hold["is_"]), "|", f2(hold["oos"]), "| all dd", f"{hold['all']['dd']:.1%}")
print("HOLD full", f2(st(FB[IS])), "|", f2(st(FB[OOS])), "| all dd", f"{st(FB)['dd']:.1%}")
