---
tags: [research, agents]
---
# Agent clinic

Every directional agent's last 14 days (calls are readings of 0.10 or more on forecasts that resolved up or down). Benched agents keep running and being scored; they return once their 14-day record is above −1.5 standard errors.

## Lodestar itself
| Market | Calls | Right |
|---|---|---|
| 5-minute | 531 | 58% |
| 15-minute | 216 | 60% |
| day-trading | 343 | 39% |

## Agents
| Agent | Market | Calls | Right | vs coin flip | Status |
|---|---|---|---|---|---|
| Trend Persistence Agent | 15-minute | 160 | 62% | +3.0 SE |  |
| Agent E · Support & Resistance | day-trading | 245 | 60% | +3.0 SE |  |
| Fade · RSI 70m | 5-minute | 194 | 57% | +1.9 SE |  |
| Fade · Range 240m | 5-minute | 76 | 57% | +1.1 SE |  |
| Microstructure agent | 5-minute | 452 | 55% | +2.1 SE |  |
| Hurst agent | 5-minute | 202 | 54% | +1.3 SE |  |
| Directional forecasting agent | 5-minute | 357 | 54% | +1.6 SE |  |
| Momentum Analysis Agent | 15-minute | 196 | 54% | +1.0 SE |  |
| Agent C · Volume Profile | day-trading | 236 | 53% | +0.9 SE |  |
| Fade · RSI 70m (15m) | 15-minute | 71 | 52% | +0.4 SE |  |
| Volume Confirmation Agent | 15-minute | 151 | 52% | +0.4 SE |  |
| Liquidity Analysis Agent | 15-minute | 128 | 52% | +0.4 SE |  |
| Statistical Regime Agent | 15-minute | 10 | 50% | +0.0 SE |  |
| Liquidity agent | 5-minute | 258 | 50% | +0.0 SE |  |
| Agent H · Macro Intelligence | day-trading | 135 | 48% | -0.4 SE |  |
| 15-minute forecast model | 15-minute | 125 | 48% | -0.4 SE |  |
| Agent D · VWAP | day-trading | 305 | 48% | -0.7 SE |  |
| Price Distribution Agent | 15-minute | 157 | 44% | -1.5 SE |  |
| Agent B · Momentum | day-trading | 276 | 43% | -2.4 SE |  |
| Agent I · Multi-Timeframe Confirmation | day-trading | 296 | 39% | -3.7 SE |  |
| Fade · Range 60m (15m) | 15-minute | 73 | 38% | -2.0 SE |  |
| Agent A · Intraday Trend | day-trading | 306 | 38% | -4.2 SE |  |
| Anomaly detection agent | 5-minute | 3 | 0% | -1.7 SE |  |
| Agent G · Session Analysis | day-trading | 0 | — | +0.0 SE |  |
| Agent J · Day-Trading Forecast | day-trading | 0 | — | +0.0 SE |  |
