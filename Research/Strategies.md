---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-25 07:49 UTC

- Fade · RSI 70m: tested setting right 52% of 2051 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0296) → 53% of 3246 on the last 15
- Fade · Range 240m: tested setting right 55% of 739 on the last 15 days; best on the first 30 days (look-back 180 min, cut-off 0.3062) → 53% of 1499 on the last 15
- Fade · RSI 70m (15m): tested setting right 51% of 672 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0787) → 53% of 546 on the last 15
- Fade · Range 60m (15m): tested setting right 52% of 608 on the last 15 days; best on the first 30 days (look-back 45 min, cut-off 0.3286) → 54% of 405 on the last 15

### In effect
Tested defaults (no changes).

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

None of 90 ideas made money after fees on both train and validation in the last run.

Closest misses:

| Idea | Train | Validation | Verdict |
|---|---|---|---|
| SHORT when VWAP gap 240m 0.002023 · hold 12h · target 1% | +26.6 bp/trade, t +1.4, 61 trades | +15.4 bp/trade, t +0.5, 37 trades | profitable on validation but too weak to tell from luck (t under 1) |
| SHORT when volume ratio 1h/1d 1.911 · hold 12h · stop 1% · target 2% | +28.0 bp/trade, t +1.4, 57 trades | -2.1 bp/trade, t -0.1, 47 trades | loses money after fees on validation |
| SHORT when return 1440m -0.03144 and buy share 120m 0.4567 and range position 1440m 0.2284 · hold 30m · target 1% | +8.4 bp/trade, t +1.0, 76 trades | -15.3 bp/trade, t -0.5, 30 trades | loses money after fees on validation |
