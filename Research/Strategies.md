---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-29 07:48 UTC

- Fade · RSI 70m: tested setting right 53% of 2009 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0493) → 54% of 2585 on the last 15
- Fade · Range 240m: tested setting right 55% of 720 on the last 15 days; best on the first 30 days (look-back 180 min, cut-off 0.3062) → 54% of 1434 on the last 15
- Fade · RSI 70m (15m): tested setting right 52% of 665 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0787) → 55% of 547 on the last 15 → ADOPTED
- Fade · Range 60m (15m): tested setting right 54% of 612 on the last 15 days; best on the first 30 days (look-back 45 min, cut-off 0.3286) → 56% of 398 on the last 15 → ADOPTED

### In effect
- Fade · Range 60m (15m): look-back 45 min, cut-off 0.3286 — Daily strategy test: right 56% of 398 out-of-sample vs 54% of 612 for the tested setting
- Fade · RSI 70m (15m): look-back 35 min, cut-off 0.0787 — Daily strategy test: right 55% of 547 out-of-sample vs 52% of 665 for the tested setting

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

None of 90 ideas made money after fees on both train and validation in the last run.

Closest misses:

| Idea | Train | Validation | Verdict |
|---|---|---|---|
| SHORT when RSI 14 bars 0.2833 · hold 4h · stop 1% | +20.2 bp/trade, t +1.0, 80 trades | +15.3 bp/trade, t +0.7, 36 trades | profitable on validation but too weak to tell from luck (t under 1) |
| SHORT when RSI 14 bars 0.3544 · hold 4h · stop 1% | +17.4 bp/trade, t +1.1, 105 trades | -0.6 bp/trade, t -0.0, 52 trades | loses money after fees on validation |
| SHORT when EMA 48/288 gap -0.009635 · hold 12h · stop 0.5% · target 4% | +17.7 bp/trade, t +1.1, 107 trades | -17.5 bp/trade, t -0.9, 35 trades | loses money after fees on validation |
