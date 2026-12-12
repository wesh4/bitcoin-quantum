---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-12 07:49 UTC

- Fade · RSI 70m: tested setting right 53% of 2124 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0616) → 53% of 2320 on the last 15
- Fade · Range 240m: tested setting right 55% of 811 on the last 15 days; best on the first 30 days (look-back 240 min, cut-off 0.3062) → 53% of 1544 on the last 15
- Fade · RSI 70m (15m): tested setting right 52% of 691 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0615) → 52% of 749 on the last 15
- Fade · Range 60m (15m): tested setting right 52% of 629 on the last 15 days; best on the first 30 days (look-back 30 min, cut-off 0.3286) → 54% of 468 on the last 15 → not a clear gain: back to the tested setting

### In effect
Tested defaults (no changes).

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

None of 90 ideas made money after fees on both train and validation in the last run.

Closest misses:

| Idea | Train | Validation | Verdict |
|---|---|---|---|
| SHORT when volatility ratio 4h/1d 0.6554 · hold 4h · stop 1% · target 4% | +30.4 bp/trade, t +2.3, 42 trades | +11.6 bp/trade, t +0.6, 32 trades | profitable on validation but too weak to tell from luck (t under 1) |
| SHORT when return 15m -0.0008828 · hold 4h · stop 1% · target 4% | +10.8 bp/trade, t +1.1, 127 trades | +4.3 bp/trade, t +0.3, 79 trades | profitable on validation but too weak to tell from luck (t under 1) |
| SHORT when return 7d -0.1304 · hold 4h · stop 1% · target 4% | +19.6 bp/trade, t +1.8, 76 trades | +4.0 bp/trade, t +0.3, 78 trades | profitable on validation but too weak to tell from luck (t under 1) |
