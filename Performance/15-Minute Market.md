---
tags: [performance, 15m]
environment: 15m
horizon: 15 minutes
forecasts: 4
updated: 2026-12-05T08:05:00.814Z
---
# Performance: 15-Minute Market

[[Environments/15-Minute Market|15-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** Insufficient sample (4/60) (4 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.494 | 0.503 |
| Log loss | 0.729 | 0.738 |
| Brier skill vs climatology | -15% | 0% |
| Calibration error (ECE) | 0.022 | — |
| Direction right (UP/DOWN outcomes) | 75% of 4 (95% CI 30%–95%) | 50% |
| Skill z vs baseline | 0.410 | — |

## By market condition
- Random walk: skill 6% on 3 forecasts
- Normal volatility: skill 4% on 2 forecasts
- Low volatility: skill 0% on 2 forecasts
- Mean-reverting: skill -10% on 1 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: 2% on 4

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
