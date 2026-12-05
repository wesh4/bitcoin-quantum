---
tags: [performance, 5m]
environment: 5m
horizon: 5 minutes
forecasts: 7
updated: 2026-12-05T08:05:00.814Z
---
# Performance: 5-Minute Market

[[Environments/5-Minute Market|5-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** Insufficient sample (7/100) (7 resolved, 100 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.633 | 0.623 |
| Log loss | 1.061 | 1.051 |
| Brier skill vs climatology | -3% | 0% |
| Calibration error (ECE) | 0.044 | — |
| Direction right (UP/DOWN outcomes) | 33% of 6 (95% CI 10%–70%) | 50% |
| Skill z vs baseline | -1.243 | — |

## By market condition
- Random walk: skill 0% on 5 forecasts
- Low volatility: skill -2% on 7 forecasts
- Trending: skill -7% on 2 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: -2% on 7

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
