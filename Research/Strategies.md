---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-23 07:48 UTC

- Fade · RSI 70m: tested setting right 52% of 2076 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0789) → 53% of 1759 on the last 15
- Fade · Range 240m: tested setting right 55% of 746 on the last 15 days; best on the first 30 days (look-back 180 min, cut-off 0.3062) → 53% of 1507 on the last 15
- Fade · RSI 70m (15m): tested setting right 53% of 669 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0787) → 53% of 559 on the last 15
- Fade · Range 60m (15m): tested setting right 53% of 602 on the last 15 days; best on the first 30 days (look-back 30 min, cut-off 0.3286) → 53% of 434 on the last 15

### In effect
Tested defaults (no changes).

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

None of 90 ideas made money after fees on both train and validation in the last run.
