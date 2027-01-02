---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2027-01-02 07:48 UTC

- Fade · RSI 70m: tested setting right 53% of 1993 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0394) → 54% of 2939 on the last 15
- Fade · Range 240m: tested setting right 57% of 686 on the last 15 days; best on the first 30 days (look-back 360 min, cut-off 0.3827) → 56% of 666 on the last 15
- Fade · RSI 70m (15m): tested setting right 54% of 651 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0787) → 55% of 558 on the last 15
- Fade · Range 60m (15m): tested setting right 56% of 611 on the last 15 days; best on the first 30 days (look-back 45 min, cut-off 0.3286) → 57% of 433 on the last 15

### In effect
Tested defaults (no changes).

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

| Idea | Train | Validation | Holdout |
|---|---|---|---|
| SHORT when RSI 14 bars 0.223 and range position 240m 0.4911 and return 15m -0.004658 · hold 12h · stop 2% · target 0.5% | +10.0 bp/trade, t +1.1, 81 trades | +14.2 bp/trade, t +1.0, 34 trades | -38.5 bp/trade, t -1.6, 24 trades |
