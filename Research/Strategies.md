---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2027-01-01 07:48 UTC

- Fade · RSI 70m: tested setting right 53% of 1992 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0789) → 54% of 1753 on the last 15
- Fade · Range 240m: tested setting right 57% of 699 on the last 15 days; best on the first 30 days (look-back 360 min, cut-off 0.3827) → 55% of 677 on the last 15
- Fade · RSI 70m (15m): tested setting right 54% of 651 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0787) → 55% of 549 on the last 15
- Fade · Range 60m (15m): tested setting right 56% of 609 on the last 15 days; best on the first 30 days (look-back 45 min, cut-off 0.3286) → 57% of 423 on the last 15

### In effect
Tested defaults (no changes).

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

None of 90 ideas made money after fees on both train and validation in the last run.

Closest misses:

| Idea | Train | Validation | Verdict |
|---|---|---|---|
| SHORT when return 240m -0.01108 · hold 4h · stop 1% · target 2% | +13.0 bp/trade, t +1.0, 119 trades | +19.2 bp/trade, t +0.9, 31 trades | profitable on validation but too weak to tell from luck (t under 1) |
| SHORT when range position 240m 0.485 and buy share 30m 0.4358 · hold 4h · stop 1% · target 2% | +18.4 bp/trade, t +1.4, 84 trades | +13.3 bp/trade, t +0.8, 46 trades | profitable on validation but too weak to tell from luck (t under 1) |
| SHORT when range position 240m 0.485 · hold 4h · stop 1% · target 2% | +10.9 bp/trade, t +1.1, 170 trades | -0.7 bp/trade, t -0.1, 63 trades | loses money after fees on validation |
