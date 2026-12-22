---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-22 07:48 UTC

- Fade · RSI 70m: tested setting right 53% of 2043 on the last 15 days; best on the first 30 days (look-back 70 min, cut-off 0.0616) → 54% of 1586 on the last 15
- Fade · Range 240m: tested setting right 56% of 729 on the last 15 days; best on the first 30 days (look-back 180 min, cut-off 0.3062) → 54% of 1479 on the last 15
- Fade · RSI 70m (15m): tested setting right 53% of 659 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0787) → 54% of 556 on the last 15
- Fade · Range 60m (15m): tested setting right 54% of 598 on the last 15 days; best on the first 30 days (look-back 30 min, cut-off 0.3286) → 54% of 429 on the last 15

### In effect
Tested defaults (no changes).

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

None of 90 ideas made money after fees on both train and validation in the last run.

Closest misses:

| Idea | Train | Validation | Verdict |
|---|---|---|---|
| SHORT when buy share 120m 0.454 · hold 12h · target 1% | +20.9 bp/trade, t +1.2, 59 trades | +31.4 bp/trade, t +1.0, 32 trades | profitable on validation but too weak to tell from luck (t under 1) |
| SHORT when buy share 120m 0.4318 and VWAP gap 240m -0.0003442 and RSI 48 bars 0.4199 · hold 1h · target 4% | +20.9 bp/trade, t +1.7, 41 trades | +28.8 bp/trade, t +0.8, 20 trades | profitable on validation but too weak to tell from luck (t under 1) |
| SHORT when buy share 120m 0.4992 and return 15m -0.00113 · hold 12h · stop 0.5% · target 4% | +22.2 bp/trade, t +1.3, 79 trades | +13.7 bp/trade, t +0.8, 79 trades | profitable on validation but too weak to tell from luck (t under 1) |
