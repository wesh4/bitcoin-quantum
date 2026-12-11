---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-11 07:48 UTC

- Fade · RSI 70m: tested setting right 53% of 2123 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0616) → 53% of 2315 on the last 15
- Fade · Range 240m: tested setting right 55% of 803 on the last 15 days; best on the first 30 days (look-back 240 min, cut-off 0.3062) → 53% of 1528 on the last 15
- Fade · RSI 70m (15m): tested setting right 52% of 690 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0615) → 53% of 754 on the last 15
- Fade · Range 60m (15m): tested setting right 53% of 633 on the last 15 days; best on the first 30 days (look-back 30 min, cut-off 0.3286) → 55% of 470 on the last 15 → ADOPTED

### In effect
- Fade · Range 60m (15m): look-back 30 min, cut-off 0.3286 — Daily strategy test: right 55% of 470 out-of-sample vs 53% of 633 for the tested setting

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

None of 90 ideas made money after fees on both train and validation in the last run.

Closest misses:

| Idea | Train | Validation | Verdict |
|---|---|---|---|
| SHORT when return 240m 0.004182 · hold 12h · target 0.5% | +13.1 bp/trade, t +1.1, 48 trades | +9.3 bp/trade, t +0.6, 44 trades | profitable on validation but too weak to tell from luck (t under 1) |
| SHORT when buy share 120m 0.5106 · hold 12h · stop 1% · target 1% | +15.8 bp/trade, t +1.5, 71 trades | +5.0 bp/trade, t +0.4, 54 trades | profitable on validation but too weak to tell from luck (t under 1) |
| SHORT when return 240m 0.00214 · hold 12h · target 0.5% | +12.6 bp/trade, t +1.3, 58 trades | +4.6 bp/trade, t +0.3, 50 trades | profitable on validation but too weak to tell from luck (t under 1) |
