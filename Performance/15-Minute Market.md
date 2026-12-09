---
tags: [performance, 15m]
environment: 15m
horizon: 15 minutes
forecasts: 144
updated: 2026-12-09T15:46:18.795Z
---
# Performance: 15-Minute Market

[[Environments/15-Minute Market|15-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** No statistically significant skill yet (144 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.560 | 0.554 |
| Log loss | 0.876 | 0.869 |
| Brier skill vs climatology | -1% | 0% |
| Calibration error (ECE) | 0.026 | — |
| Direction right (UP/DOWN outcomes) | 47% of 135 (95% CI 38%–55%) | 50% |
| Skill z vs baseline | -1.530 | — |

## By market condition
- Random walk: skill -2% on 63 forecasts
- Normal volatility: skill 1% on 5 forecasts
- Low volatility: skill -1% on 137 forecasts
- Mean-reverting: skill -1% on 21 forecasts
- High volatility: skill -7% on 2 forecasts
- Trending: skill -1% on 60 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: -2% on 28
- [[Days/2026-12-06|2026-12-06]]: 0% on 36
- [[Days/2026-12-07|2026-12-07]]: -3% on 31
- [[Days/2026-12-08|2026-12-08]]: 0% on 31
- [[Days/2026-12-09|2026-12-09]]: -1% on 18

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
