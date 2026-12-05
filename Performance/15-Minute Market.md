---
tags: [performance, 15m]
environment: 15m
horizon: 15 minutes
forecasts: 23
updated: 2026-12-05T22:08:14.988Z
---
# Performance: 15-Minute Market

[[Environments/15-Minute Market|15-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** Insufficient sample (23/60) (23 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.514 | 0.503 |
| Log loss | 0.749 | 0.738 |
| Brier skill vs climatology | -3% | 0% |
| Calibration error (ECE) | 0.115 | — |
| Direction right (UP/DOWN outcomes) | 39% of 23 (95% CI 22%–59%) | 50% |
| Skill z vs baseline | -1.001 | — |

## By market condition
- Random walk: skill -2% on 12 forecasts
- Normal volatility: skill 4% on 2 forecasts
- Low volatility: skill -2% on 20 forecasts
- Mean-reverting: skill -5% on 7 forecasts
- High volatility: skill -15% on 1 forecasts
- Trending: skill 2% on 4 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: -2% on 23

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
