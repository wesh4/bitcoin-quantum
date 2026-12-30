---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-30 07:49 UTC

- Fade · RSI 70m: tested setting right 53% of 2001 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0394) → 54% of 2925 on the last 15
- Fade · Range 240m: tested setting right 54% of 730 on the last 15 days; best on the first 30 days (look-back 180 min, cut-off 0.3062) → 53% of 1453 on the last 15
- Fade · RSI 70m (15m): tested setting right 51% of 665 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0787) → 54% of 550 on the last 15 → not a clear gain: back to the tested setting
- Fade · Range 60m (15m): tested setting right 53% of 608 on the last 15 days; best on the first 30 days (look-back 45 min, cut-off 0.3286) → 56% of 407 on the last 15 → ADOPTED

### In effect
- Fade · Range 60m (15m): look-back 45 min, cut-off 0.3286 — Daily strategy test: right 56% of 407 out-of-sample vs 53% of 608 for the tested setting

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

| Idea | Train | Validation | Holdout |
|---|---|---|---|
| SHORT when return 7d -0.0519 · hold 4h · target 4% | +20.6 bp/trade, t +1.2, 52 trades | +21.2 bp/trade, t +1.2, 33 trades | -16.3 bp/trade, t -1.1, 66 trades |
