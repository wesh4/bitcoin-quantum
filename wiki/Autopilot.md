# Autopilot (autonomous research)

Owner decision, 2026-12-10: "full autonomy", research every hour, all four topics (the bot's own mistakes, news and
events, social sentiment, new strategies), phone alerts only for big findings.

## Two halves
1. **Research Lab** (`auto.js`, inside the app, every 10 minutes while the app is open).
   - Scores every resolved forecast under conditions the [[Agent Memory]] doesn't track:
     - weekend vs weekday;
     - late calls;
     - how many agents agree;
     - volatility third;
     - crowd mood at the time of the forecast.
   - Also scores the bot's own combined call by regime and session.
   - Daily summaries go to `auto/day-YYYYMMDD`; 60 days are loaded at start.
   - A pattern forms on earlier days: 40+ calls, ≥ 3 SE from 50%.
     - It is judged only on later days: confirmed at 30+ later calls with ≥ 2 SE the same way.
     - It fails if the later calls lean the other way.
   - Bench decisions:
     - A 5m/15m directional agent is benched at 60+ calls in 14 days and ≤ −2.5 SE.
     - It comes back once its 14-day record is above −1.5 SE.
     - Benched agents keep running and being scored.
   - It writes a compact digest (about 6 KB) to `auto/lab`.
2. **Hourly research run** (a scheduled Claude task; `tools/autoresearch.py`).
   - Reads `auto/lab`.
   - Gathers BTC price, LunarCrush sentiment and galaxy score, CoinMarketCap headlines, macro events and derivatives
     (funding, open interest).
   - Writes the vault's `Research/` notes.
   - Sends the crowd-mood label and headlines back to the app (`auto/feed`).
   - Writes its run summary and the fade settings (`auto/policy`).
   - Once a day it downloads the last 45 days of Binance BTCUSDT 1-minute data and does two things:
     - It re-tests the fade agents' settings. It picks on the first 30 days, and adopts a setting only if it also wins
       clearly on the last 15: 2+ points better, 150+ calls, ≥ 2 SE from a coin flip.
     - It runs the Strategy Lab for new strategy ideas. These are research only and never adopted.

## Limits (in `auto.js`; the research cannot widen them)
- Bench:
  - only 5m/15m directional agents;
  - never more than half of a group;
  - day agents are never benched.
- Confirmed weekend/weekday or crowd-mood patterns nudge that agent's trust ×0.85 or ×1.15 in that condition. Total trust
  stays ×0.5–×1.5.
- Fade settings stay within ×0.5–×2 of the tested defaults.
- Code, formulas and risk controls are never changed by the Autopilot.

## Owner controls (app → Brain page → Autopilot card)
- Turn Autopilot off and on.
- Undo one change (it stays off for 7 days), Allow again, and Undo all.
- These are stored in `auto/owner`. Only the app writes that document.

## Crowd mood
- Each hourly LunarCrush sentiment reading is ranked against the last 14 days of readings:
  - the top third is bullish;
  - the bottom third is bearish;
  - the rest is neutral.
- A label is given only after 24 samples.
- A label counts as current for 3 hours. New forecasts carry it (`sn`), so the lab can test whether the bot does
  better or worse in each mood.
- The research run also tests whether mood leads the next hour's BTC move. It reports this once 48 hourly pairs exist.

## Vault notes (`Research/`, owned by the Autopilot; see `CLAUDE.md`)
- `Research Lab`: the hub.
- `Patterns`.
- `Agent Clinic`.
- `Market Pulse`.
- `Strategies`.
- `Autopilot Log`.
- `Days/YYYY-MM-DD`: one line per run.
- `.data/state.json`: the run's own history, kept hidden from Obsidian.
- `Research/` (except `Days/`) is also indexed into `kb/vault` by `tools/vault_index.py`, so the app can search it.

## Alerts
- A phone push is sent only for:
  - a newly confirmed pattern;
  - a bench or un-bench;
  - an adopted or reverted fade setting;
  - the first time crowd mood tests as predictive.
- The first run sets a baseline and does not alert.

## Limitations
- The lab only learns while the app is open, because forecasts are made in the browser.
- The hourly run reports "lab data stale" when the digest is more than 3 hours old.
