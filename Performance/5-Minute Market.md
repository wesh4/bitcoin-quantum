---
tags: [performance, 5m]
environment: 5m
horizon: 5 minutes
forecasts: 504
updated: 2026-12-11T17:59:23.522Z
---
# Performance: 5-Minute Market

[[Environments/5-Minute Market|5-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** No statistically significant skill yet (504 resolved, 100 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.569 | 0.572 |
| Log loss | 0.913 | 0.916 |
| Brier skill vs climatology | 0% | 0% |
| Calibration error (ECE) | 0.017 | — |
| Direction right (UP/DOWN outcomes) | 54% of 462 (95% CI 49%–58%) | 50% |
| Skill z vs baseline | 0.961 | — |

## By market condition
- Random walk: skill 1% on 303 forecasts
- Low volatility: skill 0% on 249 forecasts
- Trending: skill 0% on 141 forecasts
- Normal volatility: skill 1% on 141 forecasts
- Mean-reverting: skill 0% on 60 forecasts
- High volatility: skill 1% on 114 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: 1% on 89
- [[Days/2026-12-06|2026-12-06]]: 2% on 107
- [[Days/2026-12-07|2026-12-07]]: 0% on 108
- [[Days/2026-12-08|2026-12-08]]: 0% on 101
- [[Days/2026-12-09|2026-12-09]]: 1% on 62
- [[Days/2026-12-10|2026-12-10]]: -1% on 34
- [[Days/2026-12-11|2026-12-11]]: -1% on 3

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
