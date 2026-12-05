---
tags: [performance, 15m]
environment: 15m
horizon: 15 minutes
forecasts: 8
updated: 2026-12-05T16:38:28.131Z
---
# Performance: 15-Minute Market

[[Environments/15-Minute Market|15-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** Insufficient sample (8/60) (8 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.504 | 0.503 |
| Log loss | 0.740 | 0.739 |
| Brier skill vs climatology | 2% | 0% |
| Calibration error (ECE) | 0.022 | — |
| Direction right (UP/DOWN outcomes) | 50% of 8 (95% CI 22%–78%) | 50% |
| Skill z vs baseline | -0.084 | — |

## By market condition
- Random walk: skill 1% on 5 forecasts
- Normal volatility: skill 4% on 2 forecasts
- Low volatility: skill -2% on 6 forecasts
- Mean-reverting: skill -2% on 3 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: 0% on 8

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
