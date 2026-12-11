---
tags: [research, agents]
---
# Agent clinic

Every directional agent's last 14 days (calls are readings of 0.10 or more on forecasts that resolved up or down). Benched agents keep running and being scored; they return once their 14-day record is above −1.5 standard errors.

## Lodestar itself
| Market | Calls | Right |
|---|---|---|
| 5-minute | 526 | 58% |
| 15-minute | 212 | 59% |
| day-trading | 338 | 40% |

## Agents
| Agent | Market | Calls | Right | vs coin flip | Status |
|---|---|---|---|---|---|
| Trend Persistence Agent | 15-minute | 156 | 62% | +2.9 SE |  |
| Agent E · Support & Resistance | day-trading | 240 | 59% | +2.8 SE |  |
| Fade · RSI 70m | 5-minute | 192 | 57% | +1.9 SE |  |
| Fade · Range 240m | 5-minute | 74 | 57% | +1.2 SE |  |
| Microstructure agent | 5-minute | 448 | 55% | +2.1 SE |  |
| Directional forecasting agent | 5-minute | 355 | 55% | +1.8 SE |  |
| Hurst agent | 5-minute | 202 | 54% | +1.3 SE |  |
| Momentum Analysis Agent | 15-minute | 192 | 53% | +0.9 SE |  |
| Liquidity Analysis Agent | 15-minute | 124 | 52% | +0.5 SE |  |
| Agent C · Volume Profile | day-trading | 232 | 52% | +0.7 SE |  |
| Fade · RSI 70m (15m) | 15-minute | 70 | 51% | +0.2 SE |  |
| Volume Confirmation Agent | 15-minute | 150 | 51% | +0.3 SE |  |
| Statistical Regime Agent | 15-minute | 10 | 50% | +0.0 SE |  |
| Liquidity agent | 5-minute | 256 | 50% | -0.1 SE |  |
| Agent H · Macro Intelligence | day-trading | 135 | 48% | -0.4 SE |  |
| 15-minute forecast model | 15-minute | 122 | 48% | -0.5 SE |  |
| Agent D · VWAP | day-trading | 300 | 47% | -1.0 SE |  |
| Price Distribution Agent | 15-minute | 156 | 44% | -1.6 SE |  |
| Agent B · Momentum | day-trading | 271 | 43% | -2.2 SE |  |
| Agent I · Multi-Timeframe Confirmation | day-trading | 291 | 40% | -3.5 SE |  |
| Fade · Range 60m (15m) | 15-minute | 72 | 39% | -1.9 SE |  |
| Agent A · Intraday Trend | day-trading | 301 | 39% | -4.0 SE |  |
| Anomaly detection agent | 5-minute | 3 | 0% | -1.7 SE |  |
| Agent G · Session Analysis | day-trading | 0 | — | +0.0 SE |  |
| Agent J · Day-Trading Forecast | day-trading | 0 | — | +0.0 SE |  |
