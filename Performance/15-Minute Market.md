---
tags: [performance, 15m]
environment: 15m
horizon: 15 minutes
forecasts: 91
updated: 2026-12-07T22:02:14.019Z
---
# Performance: 15-Minute Market

[[Environments/15-Minute Market|15-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** No statistically significant skill yet (91 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.531 | 0.523 |
| Log loss | 0.807 | 0.798 |
| Brier skill vs climatology | -2% | 0% |
| Calibration error (ECE) | 0.047 | — |
| Direction right (UP/DOWN outcomes) | 45% of 89 (95% CI 35%–55%) | 50% |
| Skill z vs baseline | -1.245 | — |

## By market condition
- Random walk: skill -3% on 36 forecasts
- Normal volatility: skill 2% on 3 forecasts
- Low volatility: skill -1% on 87 forecasts
- Mean-reverting: skill -2% on 13 forecasts
- High volatility: skill -15% on 1 forecasts
- Trending: skill 0% on 42 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: -2% on 28
- [[Days/2026-12-06|2026-12-06]]: 0% on 36
- [[Days/2026-12-07|2026-12-07]]: -3% on 27

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
