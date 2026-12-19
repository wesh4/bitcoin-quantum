---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-19 07:48 UTC

- Fade · RSI 70m: tested setting right 53% of 2041 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0789) → 54% of 1741 on the last 15
- Fade · Range 240m: tested setting right 55% of 766 on the last 15 days; best on the first 30 days (look-back 180 min, cut-off 0.3062) → 54% of 1499 on the last 15
- Fade · RSI 70m (15m): tested setting right 53% of 667 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0615) → 54% of 716 on the last 15
- Fade · Range 60m (15m): tested setting right 53% of 612 on the last 15 days; best on the first 30 days (look-back 30 min, cut-off 0.3286) → 57% of 434 on the last 15 → ADOPTED

### In effect
- Fade · Range 60m (15m): look-back 30 min, cut-off 0.3286 — Daily strategy test: right 57% of 434 out-of-sample vs 53% of 612 for the tested setting

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

| Idea | Train | Validation | Holdout |
|---|---|---|---|
| SHORT when volatility ratio 4h/1d 0.8413 · hold 4h · stop 1% | +19.4 bp/trade, t +1.6, 90 trades | +24.7 bp/trade, t +1.0, 55 trades | +10.6 bp/trade, t +0.5, 43 trades |
