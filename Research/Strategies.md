---
tags: [research, strategies]
---
# Strategies

Once a day the research run downloads the last 45 days of Binance BTCUSDT 1-minute data.

## Fade agents' settings
Picked on the first 30 days, adopted only if they also win clearly on the last 15 (2+ points better, 150+ calls, 2+ SE from a coin flip), always within ×0.5–×2 of the tested default.

Last test: 2026-12-18 07:48 UTC

- Fade · RSI 70m: tested setting right 52% of 2080 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0789) → 53% of 1775 on the last 15
- Fade · Range 240m: tested setting right 54% of 816 on the last 15 days; best on the first 30 days (look-back 240 min, cut-off 0.3062) → 53% of 1578 on the last 15
- Fade · RSI 70m (15m): tested setting right 52% of 682 on the last 15 days; best on the first 30 days (look-back 35 min, cut-off 0.0615) → 53% of 726 on the last 15
- Fade · Range 60m (15m): tested setting right 53% of 614 on the last 15 days; best on the first 30 days (look-back 30 min, cut-off 0.3286) → 56% of 443 on the last 15 → ADOPTED

### In effect
- Fade · Range 60m (15m): look-back 30 min, cut-off 0.3286 — Daily strategy test: right 56% of 443 out-of-sample vs 53% of 614 for the tested setting

## New strategy ideas (Strategy Lab)
Invented and backtested after fees: train, then validation; the holdout is graded once. Research only: nothing here trades or changes the bot.

| Idea | Train | Validation | Holdout |
|---|---|---|---|
| SHORT when EMA 48/288 gap -0.009382 · hold 4h · stop 2% · target 1% | +11.9 bp/trade, t +1.0, 70 trades | +13.9 bp/trade, t +1.1, 102 trades | -6.3 bp/trade, t -0.3, 32 trades |
