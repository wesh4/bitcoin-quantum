# AI Chart Trader: 5-year backtest (2026-12-06)

Fixed checklist on each closed 4h BTC candle (`trader.js`): trend 25, structure (SMC BOS/CHoCH) 25, momentum (RSI) 20,
location (near a same-side order block or gap) 15, 30-day backdrop 15. Plan at score 70+: entry at the close, stop 1.5 ATR,
T1 = 1R (half off, stop to entry), T2 = 2R, close after 48h. 6 bp round-trip fees. Nothing was fitted.
Data: 10,794 four-hour candles, Jan 2022 to Dec 2026. Script: `tools/chart_trader_bt.js`.

## Result
- 887 non-overlapping trades at 70+: +0.010R per trade, 50.1% win, t = 0.29. **No proven edge.**
- By year: 2022 −0.042R, 2023 −0.028R, 2024 +0.068R, 2025 −0.029R, 2026 +0.070R. None significant.
- Long +0.003R (446), short +0.017R (441).
- Higher scores are not better: 70–85 −0.041R, 85–100 +0.008R. The 55–70 band was +0.103R over 2,423 overlapping
  candles. That band was found by looking at this same data, so it is a hypothesis to test on new candles, not a result.

## Next
The live paper desk grades every new plan. Proposal for the owner: track the 55–70 band on live data before any change.
