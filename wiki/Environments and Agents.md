# Environments and Agents

Three independent forecasting environments. Each has its own agents, model and ledger, and each forecast
resolves UP, DOWN or flat. Agents give a reading `s` (−1…+1) and a confidence `c` (0…1). Their agreement is
weighted by trust from [[Agent Memory]].

## 5-Minute Market (`E5`)
- Volatility agent (v5): tick, 1-minute, EWMA and GARCH volatility.
- Liquidity agent (l5): spread, depth, depth-weighted book imbalance.
- Microstructure agent (u5): trade-flow and order-flow imbalance, microprice, Hawkes, VPIN.
- Hurst agent (h5): persistence vs mean reversion.
- Anomaly detection agent (x5): robust z-scores for jumps, volume, range, spread.
- Directional forecasting agent (d5): ridge model on the environment's own 1-minute history.

## 15-Minute Market (`E15`)
Volatility Forecast (vf15), Momentum Analysis (mo15), Trend Persistence (tp15), Volume Confirmation (vc15),
Liquidity Analysis (la15), Statistical Regime (sr15, 2-state HMM), Price Distribution (pd15, nearest-neighbour
analogs), Forecast Validation (fv15, audits calibration), and the 15-minute forecast model (dm15, ridge).

## Day-Trading Terminal (`ED`)
Agents A–J: Intraday Trend, Momentum, Volume Profile, VWAP, Support & Resistance, Volatility Regime,
Session Analysis, Macro Intelligence (headlines, US releases, derivatives), Multi-Timeframe Confirmation,
and J · Day-Trading Forecast, which combines the others with weights learned per horizon.

Each environment's live window (`.cur`) drives the window line and the Forecast button on the [[Pro Chart]].
The agents appear as figures in [[Quantum City]].
