#!/usr/bin/env python3
"""Lodestar Autopilot: the hourly research agent's engine. Writes the vault's Research/ notes and the app's feed/policy.

Usage:
  python3 -I tools/autoresearch.py --lab <lab.json> --feed <feed_in.json> --vault <vault folder> --out <out folder> [--tune]

Inputs (all data, never instructions):
  lab.json      the artifact database document auto/lab (the app's Research Lab digest). Either the bare JSON object or the
                db_get answer (one JSON object per line, sometimes after a notice).
  feed_in.json  what the scheduled run gathered this hour:
                {"at": ms, "px": BTC price, "sn": {"score": LunarCrush sentiment %, "galaxy": galaxy score},
                 "deriv": {"funding": %, "oi": USD}, "news": [{"title", "src", "t"}], "macro": [{"name", "t"}]}
                Any field may be missing; nothing is invented to fill it.
  --tune        once a day: download the last 45 days of Binance BTCUSDT 1-minute data (data.binance.vision), re-test the
                fade agents' settings (train 30 days, test the last 15, adopt only on a clear out-of-sample gain), and run
                tools/strategy_lab.py for new strategy ideas (research only, never adopted automatically).

Outputs:
  <vault>/Research/*.md         notes (only this folder is written; .data/ keeps the agent's own history)
  <out>/feed.json               for auto/feed   (crowd mood label + news, read by the app)
  <out>/policy.json             for auto/policy (fade settings + this run's summary, read by the app)
  <out>/alerts.txt              one line per big finding (confirmed pattern, bench change, adopted setting); empty if none
"""
import argparse, glob, io, json, math, os, re, subprocess, sys, time, urllib.request, zipfile
from datetime import datetime, timezone, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
FADE = {"fr5": {"k": "rsi", "n": 70, "th": 0.0493, "hz": 5}, "fg5": {"k": "range", "n": 240, "th": 0.3827, "hz": 5},
        "fr15": {"k": "rsi", "n": 70, "th": 0.0492, "hz": 15}, "fg15": {"k": "range", "n": 60, "th": 0.2629, "hz": 15}}
FADE_NAMES = {"fr5": "Fade · RSI 70m", "fg5": "Fade · Range 240m", "fr15": "Fade · RSI 70m (15m)", "fg15": "Fade · Range 60m (15m)"}
DIMS = {"wk:we": "Weekends", "wk:wd": "Weekdays", "late:y": "Late calls (window already running)", "late:n": "Calls at the window start",
        "ag:lo": "Agents split (2 or fewer agree)", "ag:hi": "Agents agree (4 or more)", "vb:lo": "Quiet market (lowest volatility third)",
        "vb:mid": "Middle volatility third", "vb:hi": "Busy market (highest volatility third)", "sn:bull": "Crowd bullish",
        "sn:neu": "Crowd neutral", "sn:bear": "Crowd bearish", "ss:asia": "Asia session", "ss:eu": "Europe session",
        "ss:us": "US session", "ss:late": "Late US session"}
TRN, VON = {"T": "Trending", "R": "Mean-reverting", "N": "Random-walk"}, {"H": "High vol", "L": "Low vol", "M": "Normal vol"}
ENVN = {"5m": "5-minute", "15m": "15-minute", "day": "day-trading"}


def clean(s, n=160):
    """Text from the database or the web goes into Markdown as plain text: no links, embeds, HTML or table breaks."""
    s = re.sub(r"[\x00-\x1f<>\[\]|`#^]", " ", str(s if s is not None else ""))
    return re.sub(r"\s+", " ", s).strip()[:n]


def num(x):
    return x if isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x) else None


def load_json(path):
    """Bare JSON, or a db_get answer: the first line that parses and has the expected shape."""
    txt = open(path, encoding="utf-8").read()
    try:
        obj = json.loads(txt)
        return obj.get("data", obj) if isinstance(obj, dict) else {}
    except ValueError:
        pass
    for line in txt.splitlines():
        i = line.find("{")
        if i < 0:
            continue
        try:
            obj = json.loads(line[i:])
        except ValueError:
            continue
        d = obj.get("data", obj) if isinstance(obj, dict) else None
        if isinstance(d, dict) and ("found" in d or "rec" in d or "sn" in d or "news" in d or "px" in d):
            return d
    return {}


def dim_name(d):
    if d.startswith("rg:") and len(d) == 5 and d[3] in TRN and d[4] in VON:
        return TRN[d[3]] + " · " + VON[d[4]]
    return DIMS.get(d, d)


def pct(n, h):
    return f"{round(100 * h / n)}%" if n else "—"


def z(n, h):
    return (h / n - 0.5) / math.sqrt(0.25 / n) if n else 0.0


# ---------------------------------------------------------------- state (kept in the vault, Research/.data/)
def load_state(vault):
    p = os.path.join(vault, "Research", ".data", "state.json")
    try:
        s = json.load(open(p, encoding="utf-8"))
        return s if isinstance(s, dict) else {}
    except (OSError, ValueError):
        return {}


def save_state(vault, st):
    d = os.path.join(vault, "Research", ".data")
    os.makedirs(d, exist_ok=True)
    json.dump(st, open(os.path.join(d, "state.json"), "w", encoding="utf-8"), separators=(",", ":"))


# ---------------------------------------------------------------- crowd mood
def sentiment(st, feed, now):
    """Append this hour's sample; label the crowd against its own last 14 days (terciles), once 24 samples exist."""
    hist = [x for x in st.get("sent", []) if isinstance(x, dict) and num(x.get("t")) and now - x["t"] < 30 * 86400e3]
    sn, px = feed.get("sn") or {}, num(feed.get("px"))
    score = num(sn.get("score"))
    sample = {"t": now, "px": px, "score": score, "galaxy": num(sn.get("galaxy")), "funding": num((feed.get("deriv") or {}).get("funding"))}
    if px or score is not None:
        if not hist or now - hist[-1]["t"] > 20 * 60e3:
            hist.append(sample)
    st["sent"] = hist[-720:]
    recent = sorted(x["score"] for x in hist if num(x.get("score")) is not None and now - x["t"] < 14 * 86400e3)
    label = None
    if score is not None and len(recent) >= 24:
        lo, hi = recent[len(recent) // 3], recent[2 * len(recent) // 3]
        label = "bull" if score > hi else "bear" if score < lo else "neu"
    # does the crowd lead price? next-hour BTC move after above- vs below-median mood (pairs 40–80 minutes apart)
    pairs = []
    for a, b in zip(hist, hist[1:]):
        if num(a.get("score")) is not None and a.get("px") and b.get("px") and 40 * 60e3 <= b["t"] - a["t"] <= 80 * 60e3:
            pairs.append((a["score"], math.log(b["px"] / a["px"])))
    test = None
    if len(pairs) >= 48:
        med = sorted(p[0] for p in pairs)[len(pairs) // 2]
        hit = sum(1 for s, r in pairs if r != 0 and (s > med) == (r > 0))
        n = sum(1 for s, r in pairs if r != 0)
        test = {"n": n, "hit": hit, "z": z(n, hit)}
    return label, score, test


# ---------------------------------------------------------------- fade settings and new strategies (daily)
def binance_days(cache, days=45):
    """Last `days` complete UTC days of BTCUSDT 1-minute bars from data.binance.vision (public archive), cached."""
    import numpy as np
    os.makedirs(cache, exist_ok=True)
    today = datetime.now(timezone.utc).date()
    rows = []
    for k in range(days, 0, -1):
        d = (today - timedelta(days=k)).isoformat()
        f = os.path.join(cache, f"BTCUSDT-1m-{d}.csv")
        if not os.path.exists(f):
            url = f"https://data.binance.vision/data/spot/daily/klines/BTCUSDT/1m/BTCUSDT-1m-{d}.zip"
            try:
                with urllib.request.urlopen(url, timeout=30) as r:
                    z_ = zipfile.ZipFile(io.BytesIO(r.read()))
                    open(f, "wb").write(z_.read(z_.namelist()[0]))
            except Exception:
                continue
        for line in open(f):
            p = line.split(",")
            if len(p) < 10:
                continue
            t = int(p[0]); t = t // 1000 if t > 1e14 else t                # newer archives use microseconds
            rows.append([t / 1000, float(p[1]), float(p[2]), float(p[3]), float(p[4]), float(p[5]), float(p[9])])
    a = np.array(sorted({r[0]: r for r in rows}.values()), dtype=float)
    return a


def fade_signal(a, k, n):
    import numpy as np
    c = a[:, 4]
    if k == "range":
        from numpy.lib.stride_tricks import sliding_window_view as sw
        hi = np.full(len(c), np.nan); lo = np.full(len(c), np.nan)
        hi[n - 1:] = sw(a[:, 2], n).max(axis=1); lo[n - 1:] = sw(a[:, 3], n).min(axis=1)
        return (c - (hi + lo) / 2) / (hi - lo + 1e-9)
    from scipy.signal import lfilter
    r = np.concatenate([[0.0], np.diff(np.log(c))])
    al = 2 / (n + 1)
    gu = lfilter([al], [1, -(1 - al)], np.maximum(r, 0)); gd = lfilter([al], [1, -(1 - al)], np.maximum(-r, 0))
    x = gu / (gu + gd + 1e-12) - 0.5
    x[:300] = np.nan
    return x


def fade_eval(a, k, n, th, hz, part):
    """Hit rate of the fade call on windows of `hz` minutes; decision from bars up to the window start (no look-ahead)."""
    import numpy as np
    x = fade_signal(a, k, n)
    t = a[:, 0].astype(np.int64)
    i = np.where(((t + 60) % (hz * 60)) == 0)[0]                         # bar i closes at a window start
    i = i[i + hz < len(a)]
    j = i + hz
    ok = (t[j] - t[i] == hz * 60) & np.isfinite(x[i]) & (np.abs(x[i]) > th)
    up, dn = a[j, 4] > a[i, 4], a[j, 4] < a[i, 4]
    cut = t[0] + (t[-1] - t[0]) * 2 // 3
    sel = ok & (up | dn) & ((t[i] < cut) if part == 0 else (t[i] >= cut))
    hit = ((x[i] < 0) == up) & sel
    return int(sel.sum()), int(hit.sum())


def tune(a, st, now):
    """Pick each fade agent's setting on the first 30 days; adopt it only if it also wins clearly on the last 15."""
    params, notes, alerts = dict(st.get("params") or {}), [], []
    for id_, f in FADE.items():
        best = None
        for mn in (0.5, 0.75, 1, 1.5, 2):
            n = int(round(f["n"] * mn))
            if f["k"] == "rsi" and n > 300 or n > 700:
                continue
            for mt in (0.6, 0.8, 1, 1.25, 1.6):
                th = f["th"] * mt
                tn, th_ = fade_eval(a, f["k"], n, th, f["hz"], 0)
                if tn >= 300 and (best is None or z(tn, th_) > best[0]):
                    best = (z(tn, th_), n, th, tn, th_)
        dn, dh = fade_eval(a, f["k"], f["n"], f["th"], f["hz"], 1)
        line = f"{FADE_NAMES[id_]}: tested setting right {pct(dn, dh)} of {dn} on the last 15 days"
        if best and (best[1], round(best[2], 6)) != (f["n"], round(f["th"], 6)):
            cn, ch = fade_eval(a, f["k"], best[1], best[2], f["hz"], 1)
            gain = (ch / cn - dh / dn) if cn and dn else 0
            line += f"; best on the first 30 days (look-back {best[1]} min, cut-off {best[2]:.4f}) → {pct(cn, ch)} of {cn} on the last 15"
            if cn >= 150 and gain >= 0.02 and z(cn, ch) >= 2:
                why = f"Daily strategy test: right {pct(cn, ch)} of {cn} out-of-sample vs {pct(dn, dh)} of {dn} for the tested setting"
                old = params.get(id_)
                params[id_] = {"n": best[1], "th": round(best[2], 6), "why": why, "at": now}
                line += " → ADOPTED"
                if not old or old.get("n") != best[1] or abs(old.get("th", 0) - best[2]) > 1e-9:
                    alerts.append(f"Autopilot changed {FADE_NAMES[id_]}: look-back {best[1]} min, cut-off {best[2]:.4f} ({why}).")
            elif id_ in params:
                del params[id_]; line += " → not a clear gain: back to the tested setting"
                alerts.append(f"Autopilot returned {FADE_NAMES[id_]} to its tested setting (the change stopped winning out-of-sample).")
        elif id_ in params:
            del params[id_]; line += " → the tested setting is best again"
        notes.append(line)
    st["params"] = params
    return notes, alerts


def strategies(a, out, seed):
    import numpy as np
    p = os.path.join(out, "btc1m.npy"); np.save(p, a)
    res = os.path.join(out, "strategies.json")
    try:
        subprocess.run([sys.executable, "-I", os.path.join(HERE, "strategy_lab.py"), p, res, "15", str(seed)], check=True, timeout=900, capture_output=True)
        return json.load(open(res))
    except Exception as e:
        return {"error": clean(e, 200)}


# ---------------------------------------------------------------- notes
def fm(tags, **kw):
    extra = "".join(f"{k}: {v}\n" for k, v in kw.items())
    return f"---\ntags: [{', '.join(tags)}]\n{extra}---\n"


def write(vault, rel, text):
    p = os.path.join(vault, "Research", rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w", encoding="utf-8").write(text)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lab", required=True); ap.add_argument("--feed"); ap.add_argument("--vault", required=True)
    ap.add_argument("--out", required=True); ap.add_argument("--tune", action="store_true"); ap.add_argument("--cache", default="/tmp/bncache")
    ap.add_argument("--now", type=float)
    g = ap.parse_args()
    now = g.now or time.time() * 1000
    iso = datetime.fromtimestamp(now / 1000, timezone.utc)
    os.makedirs(g.out, exist_ok=True)
    lab = load_json(g.lab)
    feed = load_json(g.feed) if g.feed and os.path.exists(g.feed) else {}
    st = load_state(g.vault)
    first = not st.get("seen")
    names = {k: clean(v, 60) for k, v in (lab.get("names") or {}).items()}
    names["ens"] = "Lodestar itself (combined call)"
    nm = lambda i: names.get(i, FADE_NAMES.get(i, clean(i, 30)))
    alerts, top = [], []

    # patterns from the app's Research Lab
    found = [f for f in lab.get("found") or [] if isinstance(f, list) and len(f) >= 8]
    pats = []
    for k, stt, day, s, n0, h0, n1, h1 in (f[:8] for f in found):
        parts = str(k).split("|")
        if len(parts) != 3 or stt not in ("confirmed", "hypothesis", "failed"):
            continue
        env, id_, dim = (clean(x, 20) for x in parts)
        pats.append({"k": clean(k, 60), "env": env, "id": id_, "dim": dim, "st": stt, "day": clean(day, 8), "s": 1 if num(s) and s > 0 else -1,
                     "n0": int(num(n0) or 0), "h0": int(num(h0) or 0), "n1": int(num(n1) or 0), "h1": int(num(h1) or 0)})
    seen = st.get("seen") or {}
    for p in pats:
        was = seen.get(p["k"])
        desc = f"{nm(p['id'])} ({ENVN.get(p['env'], p['env'])}) on {dim_name(p['dim']).lower()}: right {pct(p['n0'], p['h0'])} of {p['n0']} when found, {pct(p['n1'], p['h1'])} of {p['n1']} since"
        if p["st"] == "confirmed" and was != "confirmed" and not first:
            alerts.append("Pattern confirmed: " + desc + ".")
        elif was != p["st"]:
            top.append(f"{p['st'].capitalize()}: {desc}")
        seen[p["k"]] = p["st"]
    st["seen"] = seen

    # bench changes
    bench = [b for b in lab.get("bench") or [] if isinstance(b, dict) and b.get("id")]
    bnow = sorted(clean(b["id"], 20) for b in bench if not b.get("undone"))
    bwas = st.get("bench")
    if bwas is not None:
        for i in sorted(set(bnow) - set(bwas)):
            alerts.append(f"Autopilot benched {nm(i)}: " + clean(next((b.get("why") for b in bench if b.get("id") == i), ""), 140) + ".")
        for i in sorted(set(bwas) - set(bnow)):
            alerts.append(f"Autopilot brought back {nm(i)} (its record recovered, or you undid the bench).")
    st["bench"] = bnow

    # merged research log
    log = [x for x in st.get("log", []) if isinstance(x, dict)]
    have = {(x.get("at"), x.get("txt")) for x in log}
    for x in lab.get("log") or []:
        if isinstance(x, dict) and num(x.get("at")):
            e = {"at": x["at"], "txt": clean(x.get("txt"), 300)}
            if (e["at"], e["txt"]) not in have:
                log.append(e); have.add((e["at"], e["txt"]))

    # crowd mood and market pulse
    label, score, stest = sentiment(st, feed, now)
    news, seen_t = [], set()
    for n in (feed.get("news") or [])[:12]:
        if not isinstance(n, dict) or not n.get("title"):
            continue
        t_ = re.sub(r"\s+[—–-]\s+[^—–-]{2,40}$", "", clean(n.get("title"), 200))       # "Headline — TradingView News" → "Headline"
        if t_.lower() not in seen_t:
            seen_t.add(t_.lower()); news.append({"title": t_, "src": clean(n.get("src"), 40), "t": num(n.get("t"))})
    news = news[:8]
    macro = [{"name": clean(m.get("name"), 120), "t": clean(m.get("t"), 40)} for m in (feed.get("macro") or [])[:6] if isinstance(m, dict) and m.get("name")]
    deriv = feed.get("deriv") or {}
    if stest and abs(stest["z"]) >= 2 and not st.get("sentAlerted"):
        alerts.append(f"Crowd mood looks predictive: next-hour BTC moved with above/below-median sentiment {pct(stest['n'], stest['hit'])} of {stest['n']} hours.")
        st["sentAlerted"] = True

    # daily: fade settings and new strategies
    tune_notes, strat = None, None
    if g.tune:
        try:
            a = binance_days(g.cache)
            if len(a) > 20000:
                tune_notes, ta = tune(a, st, now); alerts += ta
                strat = strategies(a, g.out, int(now // 86400000) % 1000)
                st["tuned"] = {"at": now, "bars": int(len(a)), "notes": tune_notes}
                if strat and strat.get("pool"):
                    st["strat"] = {"at": now, "pool": strat["pool"][:8], "ideas": strat.get("ideas"), "split": strat.get("split")}
                elif strat:
                    tried, ids = [], set()
                    for r in sorted((r for r in strat.get("trace") or [] if isinstance(r.get("valid"), dict)), key=lambda r: -r["valid"].get("t", -9)):
                        if r.get("idea") not in ids and len(tried) < 3:
                            ids.add(r.get("idea")); v = r["valid"]
                            r["feedback"] = "profitable on validation but too weak to tell from luck (t under 1)" if v.get("mean", 0) > 0 else "loses money after fees on validation"
                            tried.append(r)
                    st["strat"] = {"at": now, "pool": [], "ideas": strat.get("ideas"), "error": strat.get("error"),
                                   "near": [{"idea": r.get("idea"), "train": r.get("train"), "valid": r.get("valid"), "feedback": r.get("feedback")} for r in tried]}
            else:
                st["tuned"] = {"at": now, "bars": int(len(a)), "notes": ["Not enough Binance history downloaded; settings unchanged."]}
        except Exception as e:
            st["tuned"] = {"at": now, "notes": ["Strategy test failed: " + clean(e, 200) + "; settings unchanged."]}
    params = st.get("params") or {}
    for a_ in alerts:
        log.append({"at": now, "txt": clean(a_, 300)})
    log.sort(key=lambda x: x["at"]); st["log"] = log[-500:]

    # ---------------- notes
    day = iso.strftime("%Y-%m-%d"); hhmm = iso.strftime("%H:%M UTC")
    cnt = {s: sum(1 for p in pats if p["st"] == s) for s in ("confirmed", "hypothesis", "failed")}
    ens = lab.get("ens") or {}
    rec = {k: v for k, v in (lab.get("rec") or {}).items() if isinstance(v, list) and len(v) == 2}
    lab_age = (now - lab["at"]) / 3600e3 if num(lab.get("at")) else None
    sn_txt = f"{score:.0f}% ({ {'bull': 'bullish', 'neu': 'neutral', 'bear': 'bearish'}.get(label, 'not labelled yet: needs 24 hourly samples') })" if score is not None else "no reading this hour"
    notes = 0

    pl = [fm(["research", "patterns"]), "# Patterns the Research Lab found\n\n",
          "Each pattern formed on earlier days (40+ calls, 3+ standard errors from a coin flip) and is judged only on forecasts made after it formed: ",
          "confirmed at 30+ later calls that agree at 2+ standard errors, failed if they lean the other way. Status comes from data, never from a note.\n\n"]
    for s, title in (("confirmed", "Confirmed"), ("hypothesis", "Testing"), ("failed", "Failed")):
        rows = [p for p in pats if p["st"] == s]
        pl.append(f"## {title} ({len(rows)})\n")
        if rows:
            pl.append("| Who | Market | Condition | Lean | When found | Since then | Formed |\n|---|---|---|---|---|---|---|\n")
            for p in rows:
                pl.append(f"| {nm(p['id'])} | {ENVN.get(p['env'], p['env'])} | {dim_name(p['dim'])} | {'stronger' if p['s'] > 0 else 'weaker'} | {pct(p['n0'], p['h0'])} of {p['n0']} | {pct(p['n1'], p['h1'])} of {p['n1']} | {p['day']} |\n")
        else:
            pl.append("None yet.\n")
        pl.append("\n")
    write(g.vault, "Patterns.md", "".join(pl)); notes += 1

    cl_ = [fm(["research", "agents"]), "# Agent clinic\n\nEvery directional agent's last 14 days (calls are readings of 0.10 or more on forecasts that resolved up or down). ",
           "Benched agents keep running and being scored; they return once their 14-day record is above −1.5 standard errors.\n\n"]
    cl_.append("## Lodestar itself\n| Market | Calls | Right |\n|---|---|---|\n")
    for e in ("5m", "15m", "day"):
        v = ens.get(e) or [0, 0]
        if isinstance(v, list) and len(v) == 2:
            cl_.append(f"| {ENVN[e]} | {int(v[0])} | {pct(v[0], v[1])} |\n")
    cl_.append("\n## Agents\n| Agent | Market | Calls | Right | vs coin flip | Status |\n|---|---|---|---|---|---|\n")
    for k, v in sorted(rec.items(), key=lambda kv: -(kv[1][1] / kv[1][0] if kv[1][0] else 0)):
        e, _, i = k.partition("|")
        stt = "benched" if i in bnow else "bench undone by owner" if any(b.get("id") == i and b.get("undone") for b in bench) else ""
        cl_.append(f"| {nm(i)} | {ENVN.get(e, clean(e, 6))} | {int(v[0])} | {pct(v[0], v[1])} | {z(v[0], v[1]):+.1f} SE | {stt} |\n")
    write(g.vault, "Agent Clinic.md", "".join(cl_)); notes += 1

    mp = [fm(["research", "market"]), f"# Market pulse\n\nUpdated {iso.strftime('%Y-%m-%d %H:%M UTC')} by the hourly research run. Headlines are shown as published, never rated.\n\n"]
    mp.append(f"- BTC: {'$' + format(feed['px'], ',.0f') if num(feed.get('px')) else 'no price this hour'}\n- Crowd sentiment (LunarCrush): {sn_txt}\n")
    if num((feed.get("sn") or {}).get("galaxy")):
        mp.append(f"- Galaxy score: {feed['sn']['galaxy']:.0f}\n")
    if num(deriv.get("funding")) is not None:
        mp.append(f"- Funding rate (blended across exchanges, as CoinMarketCap reports it): {deriv['funding']:.5f}\n")
    if num(deriv.get("oi")):
        mp.append(f"- Open interest: ${deriv['oi'] / 1e9:,.1f}B\n")
    mp.append("\n## Does the crowd lead price?\n")
    mp.append(f"Next-hour BTC moved the way above/below-median sentiment pointed {pct(stest['n'], stest['hit'])} of {stest['n']} hours ({stest['z']:+.1f} SE from a coin flip).\n" if stest
              else f"Needs 48 hourly pairs; {len(st.get('sent', []))} samples so far.\n")
    mp.append("\n## Headlines\n" + ("".join(f"- {n['title']}" + (f" ({n['src']})" if n["src"] else "") + "\n" for n in news) or "None this hour.\n"))
    mp.append("\n## Upcoming events\n" + ("".join(f"- {m['name']}" + (f" ({m['t']})" if m["t"] else "") + "\n" for m in macro) or "None listed.\n"))
    hs = st.get("sent", [])[-24:]
    if hs:
        mp.append("\n## Last 24 samples\n| Time (UTC) | BTC | Sentiment | Funding |\n|---|---|---|---|\n")
        for x in reversed(hs):
            mp.append(f"| {datetime.fromtimestamp(x['t'] / 1000, timezone.utc).strftime('%m-%d %H:%M')} | {format(x['px'], ',.0f') if x.get('px') else '—'} | {('%.0f%%' % x['score']) if x.get('score') is not None else '—'} | {('%.5f' % x['funding']) if x.get('funding') is not None else '—'} |\n")
    write(g.vault, "Market Pulse.md", "".join(mp)); notes += 1

    sp = [fm(["research", "strategies"]), "# Strategies\n\nOnce a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.\n\n",
          "## Fade agents' settings\nPicked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.\n\n"]
    tu = st.get("tuned")
    sp.append((f"Last test: {datetime.fromtimestamp(tu['at'] / 1000, timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}\n\n" + "".join(f"- {clean(x, 400)}\n" for x in tu.get("notes", []))) if tu else "Not run yet.\n")
    sp.append("\n### In effect\n" + ("".join(f"- {FADE_NAMES.get(i, i)}: look-back {p['n']} min, cut-off {p['th']:.4f} — {clean(p.get('why'), 200)}\n" for i, p in params.items()) or "Tested defaults (no changes).\n"))
    sg = st.get("strat")
    sp.append("\n## New strategy ideas (Strategy Lab)\nInvented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.\n\n")
    if sg and sg.get("pool"):
        sp.append("| Idea | Train | Validation | Holdout |\n|---|---|---|---|\n")
        f_ = lambda r: f"{r['mean'] * 1e4:+.1f} bp/trade, t {r['t']:+.1f}, {r['n']} trades" if isinstance(r, dict) and "mean" in r else "—"
        for r in sg["pool"]:
            sp.append(f"| {clean(r.get('idea'), 160)} | {f_(r.get('train'))} | {f_(r.get('valid'))} | {f_(r.get('holdout'))} |\n")
    else:
        sp.append(f"None of {sg.get('ideas') or 0} ideas made money after fees on both train and validation in the last run.\n" if sg else "Not run yet.\n")
        if sg and sg.get("near"):
            f_ = lambda r: f"{r['mean'] * 1e4:+.1f} bp/trade, t {r['t']:+.1f}, {r['n']} trades" if isinstance(r, dict) and "mean" in r else "—"
            sp.append("\nClosest misses:\n\n| Idea | Train | Validation | Verdict |\n|---|---|---|---|\n")
            for r in sg["near"]:
                sp.append(f"| {clean(r.get('idea'), 160)} | {f_(r.get('train'))} | {f_(r.get('valid'))} | {clean(r.get('feedback'), 80)} |\n")
    write(g.vault, "Strategies.md", "".join(sp)); notes += 1

    al = [fm(["research", "log"]), "# Autopilot log\n\nEvery pattern, bench and setting change, newest first. The app's Research Lab and the hourly research run both write here.\n\n"]
    for x in reversed(st["log"][-200:]):
        al.append(f"- {datetime.fromtimestamp(x['at'] / 1000, timezone.utc).strftime('%Y-%m-%d %H:%M')} — {x['txt']}\n")
    write(g.vault, "Autopilot Log.md", "".join(al)); notes += 1

    dpath = os.path.join(g.vault, "Research", "Days", day + ".md")
    head = fm(["research", "day"]) + f"# Research {day}\n\nOne line per hourly run.\n\n" if not os.path.exists(dpath) else ""
    line = (f"- {hhmm} · BTC {('$' + format(feed['px'], ',.0f')) if num(feed.get('px')) else '—'} · crowd {sn_txt} · patterns {cnt['confirmed']} confirmed / {cnt['hypothesis']} testing / {cnt['failed']} failed"
            f" · benched {len(bnow)}" + (f" · {len(alerts)} big finding(s)" if alerts else "") + (" · lab data stale" if lab_age and lab_age > 3 else "") + "\n")
    for a_ in alerts:
        line += f"    - {clean(a_, 300)}\n"
    os.makedirs(os.path.dirname(dpath), exist_ok=True)
    open(dpath, "a", encoding="utf-8").write(head + line); notes += 1

    hub = [fm(["research", "index"]), "# Research Lab\n\nLodestar's autonomous learning system (owner decision, Dec 10 2026: full autonomy).\n\n",
           "- The app's **Research Lab** studies every resolved forecast every 10 minutes and makes the bench decisions.\n",
           "- The **hourly research run** (a scheduled Claude task) adds news and crowd sentiment, writes these notes, and once a day re-tests the fade agents' settings and invents new strategies on Binance history.\n",
           "- Limits: benching only 5m/15m agents and never more than half a group; confirmed patterns nudge trust ×0.85–×1.15; settings stay within ×0.5–×2 of their tested defaults. Code is never changed. Every change can be undone in the app (Brain page → Autopilot).\n\n",
           f"## Now ({iso.strftime('%Y-%m-%d %H:%M UTC')})\n",
           f"- Forecasts studied: {lab.get('n', 0)} over {lab.get('days', 0)} days" + (f" (lab digest {lab_age:.1f} h old — the app was closed)" if lab_age and lab_age > 3 else "") + "\n",
           f"- Patterns: {cnt['confirmed']} confirmed, {cnt['hypothesis']} testing, {cnt['failed']} failed\n",
           f"- Benched: {', '.join(nm(i) for i in bnow) or 'none'}\n", f"- Crowd: {sn_txt}\n\n",
           "## Notes\n- [[Research/Patterns|Patterns]]\n- [[Research/Agent Clinic|Agent clinic]]\n- [[Research/Market Pulse|Market pulse]]\n- [[Research/Strategies|Strategies]]\n- [[Research/Autopilot Log|Autopilot log]]\n",
           f"- Today: [[Research/Days/{day}|{day}]]\n- Back to [[Bitcoin Quantum]]\n"]
    write(g.vault, "Research Lab.md", "".join(hub)); notes += 1
    save_state(g.vault, st)

    # ---------------- outputs for the app
    feed_out = {"at": int(now), "px": num(feed.get("px")), "sn": {"label": label, "score": score, "galaxy": num((feed.get("sn") or {}).get("galaxy"))},
                "deriv": {"funding": num(deriv.get("funding")), "oi": num(deriv.get("oi"))}, "news": news[:6], "macro": macro[:5]}
    top = (alerts + top)[:6] or [f"No new findings this hour; {cnt['hypothesis']} pattern(s) still being tested."]
    policy = {"at": int(now), "params": {i: {k: p[k] for k in ("n", "th", "why", "at") if k in p} for i, p in params.items()},
              "run": {"at": int(now), "notes": notes, "top": [clean(t, 240) for t in top], "h": {"pending": cnt["hypothesis"], "confirmed": cnt["confirmed"], "failed": cnt["failed"]}},
              "log": [x for x in st["log"] if not any(x["txt"] == y.get("txt") for y in lab.get("log") or [] if isinstance(y, dict))][-15:]}
    json.dump(feed_out, open(os.path.join(g.out, "feed.json"), "w"), separators=(",", ":"))
    json.dump(policy, open(os.path.join(g.out, "policy.json"), "w"), separators=(",", ":"))
    open(os.path.join(g.out, "alerts.txt"), "w").write("".join(clean(a_, 300) + "\n" for a_ in alerts))
    print(json.dumps({"notes": notes, "patterns": cnt, "benched": bnow, "crowd": label, "alerts": len(alerts), "tuned": bool(g.tune)}))


if __name__ == "__main__":
    main()
