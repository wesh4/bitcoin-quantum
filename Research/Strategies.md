---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-27 07:49 UTC

- Fade · RSI 70m: tested setting right 52% of 2020 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0493) → 53% of 2588 on the last 15
- Fade · Range 240m: tested setting right 55% of 708 on the last 15 days; best on the first 30 days (look-back 120 min, cut-off 0.3062) → 52% of 1432 on the last 15
- Fade · RSI 70m (15m): tested setting right 51% of 660 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0787) → 54% of 546 on the last 15
- Fade · Range 60m (15m): tested setting right 53% of 604 on the last 15 days; best on the first 30 days (look-back 45 min, cut-off 0.3286) → 56% of 397 on the last 15 → ADOPTED

### In effect
- Fade · Range 60m (15m): look-back 45 min, cut-off 0.3286 — Daily strategy test: right 56% of 397 out-of-sample vs 53% of 604 for the tested setting

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

| Idea | Train | Validation | Holdout |
|---|---|---|---|
| SHORT when return 60m -0.008145 · hold 12h · stop 2% · target 2% | +42.0 bp/trade, t +1.8, 56 trades | +38.8 bp/trade, t +1.4, 47 trades | +8.1 bp/trade, t +0.2, 21 trades |
