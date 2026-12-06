---
tags: [performance, 15m]
environment: 15m
horizon: 15 minutes
forecasts: 57
updated: 2026-12-06T22:01:31.224Z
---
# Performance: 15-Minute Market

[[Environments/15-Minute Market|15-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** Insufficient sample (57/60) (57 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.536 | 0.533 |
| Log loss | 0.821 | 0.817 |
| Brier skill vs climatology | -1% | 0% |
| Calibration error (ECE) | 0.044 | — |
| Direction right (UP/DOWN outcomes) | 47% of 55 (95% CI 35%–60%) | 50% |
| Skill z vs baseline | -0.453 | — |

## By market condition
- Random walk: skill 0% on 27 forecasts
- Normal volatility: skill 4% on 2 forecasts
- Low volatility: skill -1% on 54 forecasts
- Mean-reverting: skill -2% on 11 forecasts
- High volatility: skill -15% on 1 forecasts
- Trending: skill -1% on 19 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: -2% on 28
- [[Days/2026-12-06|2026-12-06]]: 0% on 29

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
