---
tags: [performance, 5m]
environment: 5m
horizon: 5 minutes
forecasts: 20
updated: 2026-12-05T16:38:28.131Z
---
# Performance: 5-Minute Market

[[Environments/5-Minute Market|5-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** Insufficient sample (20/100) (20 resolved, 100 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.592 | 0.589 |
| Log loss | 0.977 | 0.974 |
| Brier skill vs climatology | -2% | 0% |
| Calibration error (ECE) | 0.028 | — |
| Direction right (UP/DOWN outcomes) | 50% of 18 (95% CI 29%–71%) | 50% |
| Skill z vs baseline | -0.780 | — |

## By market condition
- Random walk: skill 0% on 14 forecasts
- Low volatility: skill -1% on 19 forecasts
- Trending: skill -1% on 5 forecasts
- Normal volatility: skill 2% on 1 forecasts
- Mean-reverting: skill -1% on 1 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: 0% on 20

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
