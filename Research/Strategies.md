---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-14 07:48 UTC

- Fade · RSI 70m: tested setting right 52% of 2152 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0789) → 53% of 1832 on the last 15
- Fade · Range 240m: tested setting right 55% of 817 on the last 15 days; best on the first 30 days (look-back 240 min, cut-off 0.3062) → 53% of 1586 on the last 15
- Fade · RSI 70m (15m): tested setting right 51% of 706 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0615) → 52% of 759 on the last 15
- Fade · Range 60m (15m): tested setting right 52% of 626 on the last 15 days; best on the first 30 days (look-back 30 min, cut-off 0.3286) → 54% of 465 on the last 15

### In effect
Tested defaults (no changes).

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

| Idea | Train | Validation | Holdout |
|---|---|---|---|
| SHORT when VWAP gap 240m -0.003595 and return 60m -0.0002603 · hold 1h · target 1% | +11.2 bp/trade, t +1.3, 47 trades | +13.3 bp/trade, t +1.2, 23 trades | -0.6 bp/trade, t -0.0, 45 trades |
