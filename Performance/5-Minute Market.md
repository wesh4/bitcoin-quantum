---
tags: [performance, 5m]
environment: 5m
horizon: 5 minutes
forecasts: 71
updated: 2026-12-05T22:08:14.988Z
---
# Performance: 5-Minute Market

[[Environments/5-Minute Market|5-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** Insufficient sample (71/100) (71 resolved, 100 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.551 | 0.551 |
| Log loss | 0.868 | 0.868 |
| Brier skill vs climatology | 0% | 0% |
| Calibration error (ECE) | 0.008 | — |
| Direction right (UP/DOWN outcomes) | 51% of 67 (95% CI 39%–62%) | 50% |
| Skill z vs baseline | 0.033 | — |

## By market condition
- Random walk: skill 0% on 41 forecasts
- Low volatility: skill 0% on 55 forecasts
- Trending: skill 0% on 19 forecasts
- Normal volatility: skill -4% on 10 forecasts
- Mean-reverting: skill -1% on 11 forecasts
- High volatility: skill 6% on 6 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: 0% on 71

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
