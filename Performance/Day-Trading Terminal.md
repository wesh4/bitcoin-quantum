---
tags: [performance, day]
environment: day
horizon: intraday
forecasts: 14
updated: 2026-12-05T08:05:00.814Z
---
# Performance: Day-Trading Terminal

[[Environments/Day-Trading Terminal|Day-Trading Terminal]] · [[Bitcoin Quantum]]

**Verdict:** Insufficient sample (14/60) (14 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.520 | 0.501 |
| Log loss | 0.744 | 0.724 |
| Brier skill vs climatology | -5% | 0% |
| Calibration error (ECE) | 0.232 | — |
| Direction right (UP/DOWN outcomes) | 43% of 14 (95% CI 21%–67%) | 50% |
| Skill z vs baseline | -2.613 | — |

## By market condition
- Trending: skill -4% on 14 forecasts
- Normal volatility: skill -1% on 9 forecasts
- High volatility: skill -9% on 5 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-04|2026-12-04]]: 1% on 6
- [[Days/2026-12-05|2026-12-05]]: -7% on 8

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
