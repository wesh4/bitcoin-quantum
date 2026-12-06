---
tags: [performance, 5m]
environment: 5m
horizon: 5 minutes
forecasts: 175
updated: 2026-12-06T22:01:31.224Z
---
# Performance: 5-Minute Market

[[Environments/5-Minute Market|5-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** No statistically significant skill yet (175 resolved, 100 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.557 | 0.565 |
| Log loss | 0.895 | 0.904 |
| Brier skill vs climatology | 1% | 0% |
| Calibration error (ECE) | 0.037 | — |
| Direction right (UP/DOWN outcomes) | 54% of 162 (95% CI 47%–62%) | 50% |
| Skill z vs baseline | 1.145 | — |

## By market condition
- Random walk: skill 2% on 119 forecasts
- Low volatility: skill 1% on 118 forecasts
- Trending: skill 1% on 24 forecasts
- Normal volatility: skill 1% on 37 forecasts
- Mean-reverting: skill 1% on 32 forecasts
- High volatility: skill 7% on 20 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: 1% on 89
- [[Days/2026-12-06|2026-12-06]]: 2% on 86

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
