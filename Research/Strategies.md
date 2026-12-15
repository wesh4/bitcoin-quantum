---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-15 07:48 UTC

- Fade · RSI 70m: tested setting right 53% of 2106 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0789) → 53% of 1810 on the last 15
- Fade · Range 240m: tested setting right 55% of 800 on the last 15 days; best on the first 30 days (look-back 240 min, cut-off 0.3062) → 53% of 1563 on the last 15
- Fade · RSI 70m (15m): tested setting right 51% of 690 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0615) → 52% of 751 on the last 15
- Fade · Range 60m (15m): tested setting right 52% of 633 on the last 15 days; best on the first 30 days (look-back 45 min, cut-off 0.2629) → 53% of 647 on the last 15

### In effect
Tested defaults (no changes).

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

| Idea | Train | Validation | Holdout |
|---|---|---|---|
| SHORT when return 240m 0.004806 · hold 4h · stop 1% · target 2% | +13.8 bp/trade, t +1.3, 65 trades | +33.6 bp/trade, t +2.2, 45 trades | +6.0 bp/trade, t +0.4, 72 trades |
| SHORT when VWAP gap 240m -0.00211 · hold 4h · stop 1% · target 2% | +18.7 bp/trade, t +1.6, 96 trades | +14.4 bp/trade, t +1.1, 68 trades | +8.1 bp/trade, t +0.6, 89 trades |
