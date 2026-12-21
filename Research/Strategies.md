---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-21 07:48 UTC

- Fade · RSI 70m: tested setting right 53% of 2042 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0789) → 54% of 1732 on the last 15
- Fade · Range 240m: tested setting right 56% of 707 on the last 15 days; best on the first 30 days (look-back 180 min, cut-off 0.3062) → 54% of 1459 on the last 15
- Fade · RSI 70m (15m): tested setting right 52% of 656 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0787) → 53% of 549 on the last 15
- Fade · Range 60m (15m): tested setting right 53% of 596 on the last 15 days; best on the first 30 days (look-back 30 min, cut-off 0.3286) → 54% of 422 on the last 15

### In effect
Tested defaults (no changes).

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

| Idea | Train | Validation | Holdout |
|---|---|---|---|
| SHORT when volume ratio 1h/1d 0.5843 · hold 4h · stop 2% · target 4% | +13.8 bp/trade, t +1.1, 76 trades | +38.0 bp/trade, t +1.2, 34 trades | +33.3 bp/trade, t +1.7, 38 trades |
| SHORT when volume ratio 1h/1d 0.493 · hold 4h · stop 2% · target 4% | +15.5 bp/trade, t +1.1, 55 trades | +35.1 bp/trade, t +1.0, 22 trades | +18.7 bp/trade, t +0.9, 28 trades |
