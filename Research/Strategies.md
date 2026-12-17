---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-17 07:48 UTC

- Fade · RSI 70m: tested setting right 53% of 2077 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0789) → 54% of 1779 on the last 15
- Fade · Range 240m: tested setting right 54% of 795 on the last 15 days; best on the first 30 days (look-back 240 min, cut-off 0.3062) → 53% of 1556 on the last 15
- Fade · RSI 70m (15m): tested setting right 52% of 685 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0615) → 53% of 738 on the last 15
- Fade · Range 60m (15m): tested setting right 52% of 619 on the last 15 days; best on the first 30 days (look-back 30 min, cut-off 0.3286) → 55% of 449 on the last 15 → ADOPTED

### In effect
- Fade · Range 60m (15m): look-back 30 min, cut-off 0.3286 — Daily strategy test: right 55% of 449 out-of-sample vs 52% of 619 for the tested setting

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

None of 90 ideas made money after fees on both train and validation in the last run.
