---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-31 07:48 UTC

- Fade · RSI 70m: tested setting right 53% of 1994 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0394) → 54% of 2928 on the last 15
- Fade · Range 240m: tested setting right 57% of 699 on the last 15 days; best on the first 30 days (look-back 180 min, cut-off 0.3062) → 54% of 1426 on the last 15
- Fade · RSI 70m (15m): tested setting right 53% of 655 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0787) → 54% of 545 on the last 15
- Fade · Range 60m (15m): tested setting right 54% of 605 on the last 15 days; best on the first 30 days (look-back 45 min, cut-off 0.3286) → 56% of 411 on the last 15 → not a clear gain: back to the tested setting

### In effect
Tested defaults (no changes).

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

None of 90 ideas made money after fees on both train and validation in the last run.
