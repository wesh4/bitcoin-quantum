---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-26 07:49 UTC

- Fade · RSI 70m: tested setting right 52% of 2042 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0493) → 54% of 2604 on the last 15
- Fade · Range 240m: tested setting right 55% of 716 on the last 15 days; best on the first 30 days (look-back 180 min, cut-off 0.3062) → 53% of 1474 on the last 15
- Fade · RSI 70m (15m): tested setting right 51% of 666 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0787) → 54% of 546 on the last 15
- Fade · Range 60m (15m): tested setting right 53% of 605 on the last 15 days; best on the first 30 days (look-back 45 min, cut-off 0.3286) → 56% of 399 on the last 15 → ADOPTED

### In effect
- Fade · Range 60m (15m): look-back 45 min, cut-off 0.3286 — Daily strategy test: right 56% of 399 out-of-sample vs 53% of 605 for the tested setting

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

None of 90 ideas made money after fees on both train and validation in the last run.

Closest misses:

| Idea | Train | Validation | Verdict |
|---|---|---|---|
| SHORT when buy share 30m 0.5791 and range position 60m 0.2759 · hold 4h · stop 1% · target 1% | +11.0 bp/trade, t +1.0, 60 trades | +13.6 bp/trade, t +0.6, 17 trades | profitable on validation but too weak to tell from luck (t under 1) |
| SHORT when volatility ratio 4h/1d 0.6365 · hold 4h · stop 1% · target 0.5% | +8.3 bp/trade, t +1.3, 78 trades | -5.6 bp/trade, t -0.6, 57 trades | loses money after fees on validation |
