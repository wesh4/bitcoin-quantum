---
tags: [performance, 15m]
environment: 15m
horizon: 15 minutes
forecasts: 124
updated: 2026-12-08T22:03:49.999Z
---
# Performance: 15-Minute Market

[[Environments/15-Minute Market|15-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** No statistically significant skill yet (124 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.538 | 0.532 |
| Log loss | 0.828 | 0.821 |
| Brier skill vs climatology | -2% | 0% |
| Calibration error (ECE) | 0.038 | — |
| Direction right (UP/DOWN outcomes) | 47% of 120 (95% CI 38%–56%) | 50% |
| Skill z vs baseline | -1.364 | — |

## By market condition
- Random walk: skill -2% on 53 forecasts
- Normal volatility: skill 1% on 5 forecasts
- Low volatility: skill -1% on 117 forecasts
- Mean-reverting: skill -2% on 14 forecasts
- High volatility: skill -7% on 2 forecasts
- Trending: skill 0% on 57 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: -2% on 28
- [[Days/2026-12-06|2026-12-06]]: 0% on 36
- [[Days/2026-12-07|2026-12-07]]: -3% on 31
- [[Days/2026-12-08|2026-12-08]]: 0% on 29

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
