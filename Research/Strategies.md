---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-20 07:48 UTC

- Fade · RSI 70m: tested setting right 53% of 2025 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0789) → 54% of 1731 on the last 15
- Fade · Range 240m: tested setting right 56% of 714 on the last 15 days; best on the first 30 days (look-back 240 min, cut-off 0.3062) → 55% of 1461 on the last 15
- Fade · RSI 70m (15m): tested setting right 53% of 648 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0615) → 54% of 700 on the last 15
- Fade · Range 60m (15m): tested setting right 54% of 603 on the last 15 days; best on the first 30 days (look-back 30 min, cut-off 0.3286) → 56% of 426 on the last 15 → not a clear gain: back to the tested setting

### In effect
Tested defaults (no changes).

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

None of 90 ideas made money after fees on both train and validation in the last run.

Closest misses:

| Idea | Train | Validation | Verdict |
|---|---|---|---|
| SHORT when EMA 12/48 gap 0.001625 and buy share 120m 0.5025 and RSI 48 bars 0.6088 · hold 12h · stop 0.5% · target 1% | +13.9 bp/trade, t +1.2, 47 trades | +12.2 bp/trade, t +1.0, 38 trades | profitable on validation but too weak to tell from luck (t under 1) |
| SHORT when range position 240m 0.2164 and return 1440m -0.02185 and return 15m -0.001069 · hold 4h · stop 2% · target 1% | +18.5 bp/trade, t +1.4, 51 trades | +17.7 bp/trade, t +1.0, 49 trades | profitable on validation but too weak to tell from luck (t under 1) |
| SHORT when range position 240m 0.2164 and return 1440m -0.02185 · hold 4h · stop 2% · target 1% | +17.2 bp/trade, t +1.3, 54 trades | +16.3 bp/trade, t +0.9, 52 trades | profitable on validation but too weak to tell from luck (t under 1) |
