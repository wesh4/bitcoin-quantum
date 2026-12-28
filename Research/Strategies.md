---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-28 07:49 UTC

- Fade · RSI 70m: tested setting right 52% of 2025 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0493) → 53% of 2593 on the last 15
- Fade · Range 240m: tested setting right 55% of 698 on the last 15 days; best on the first 30 days (look-back 120 min, cut-off 0.3062) → 52% of 1421 on the last 15
- Fade · RSI 70m (15m): tested setting right 51% of 668 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0787) → 54% of 554 on the last 15
- Fade · Range 60m (15m): tested setting right 53% of 611 on the last 15 days; best on the first 30 days (look-back 45 min, cut-off 0.3286) → 56% of 403 on the last 15 → ADOPTED

### In effect
- Fade · Range 60m (15m): look-back 45 min, cut-off 0.3286 — Daily strategy test: right 56% of 403 out-of-sample vs 53% of 611 for the tested setting

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

None of 90 ideas made money after fees on both train and validation in the last run.

Closest misses:

| Idea | Train | Validation | Verdict |
|---|---|---|---|
| SHORT when range position 60m 0.92 · hold 12h · target 1% | +23.9 bp/trade, t +1.2, 65 trades | +15.1 bp/trade, t +0.5, 34 trades | profitable on validation but too weak to tell from luck (t under 1) |
| SHORT when RSI 48 bars 0.4856 · hold 12h · stop 1% | +31.1 bp/trade, t +1.3, 60 trades | -4.6 bp/trade, t -0.2, 47 trades | loses money after fees on validation |
