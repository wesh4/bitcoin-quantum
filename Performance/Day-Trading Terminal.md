---
tags: [performance, day]
environment: day
horizon: intraday
forecasts: 2
updated: 2026-12-05T06:53:34.679Z
---
# Performance: Day-Trading Terminal

[[Environments/Day-Trading Terminal|Day-Trading Terminal]] · [[Bitcoin Quantum]]

**Verdict:** Insufficient sample (2/60) (2 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.544 | 0.502 |
| Log loss | 0.770 | 0.726 |
| Brier skill vs climatology | -127% | 0% |
| Calibration error (ECE) | 0.521 | — |
| Direction right (UP/DOWN outcomes) | 0% of 2 (95% CI 0%–66%) | 50% |
| Skill z vs baseline | 0.000 | — |

## By market condition
- Trending: skill -8% on 2 forecasts
- High volatility: skill -8% on 2 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: -8% on 2

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
