---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-13 07:49 UTC

- Fade · RSI 70m: tested setting right 53% of 2149 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0616) → 53% of 2309 on the last 15
- Fade · Range 240m: tested setting right 55% of 829 on the last 15 days; best on the first 30 days (look-back 240 min, cut-off 0.3062) → 53% of 1600 on the last 15
- Fade · RSI 70m (15m): tested setting right 52% of 704 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0615) → 52% of 755 on the last 15
- Fade · Range 60m (15m): tested setting right 52% of 630 on the last 15 days; best on the first 30 days (look-back 30 min, cut-off 0.3286) → 54% of 463 on the last 15

### In effect
Tested defaults (no changes).

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

None of 90 ideas made money after fees on both train and validation in the last run.

Closest misses:

| Idea | Train | Validation | Verdict |
|---|---|---|---|
| SHORT when RSI 14 bars 0.679 and return 15m 0.0006897 · hold 4h · stop 1% | +12.7 bp/trade, t +1.5, 87 trades | -5.1 bp/trade, t -0.4, 56 trades | loses money after fees on validation |
| SHORT when RSI 14 bars 0.679 and range position 60m 0.7835 · hold 4h · stop 1% | +12.7 bp/trade, t +1.5, 85 trades | -7.1 bp/trade, t -0.5, 54 trades | loses money after fees on validation |
| SHORT when RSI 48 bars 0.343 · hold 12h · stop 1% · target 0.5% | +10.2 bp/trade, t +1.4, 78 trades | -7.0 bp/trade, t -0.6, 39 trades | loses money after fees on validation |
