---
tags: [performance, day]
environment: day
horizon: intraday
forecasts: 40
updated: 2026-12-05T22:08:14.988Z
---
# Performance: Day-Trading Terminal

[[Environments/Day-Trading Terminal|Day-Trading Terminal]] · [[Bitcoin Quantum]]

**Verdict:** Insufficient sample (40/60) (40 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.602 | 0.593 |
| Log loss | 1.020 | 1.010 |
| Brier skill vs climatology | -4% | 0% |
| Calibration error (ECE) | 0.105 | — |
| Direction right (UP/DOWN outcomes) | 44% of 36 (95% CI 30%–60%) | 50% |
| Skill z vs baseline | -2.053 | — |

## By market condition
- Trending: skill -2% on 40 forecasts
- Normal volatility: skill -1% on 27 forecasts
- High volatility: skill -4% on 13 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-04|2026-12-04]]: 1% on 6
- [[Days/2026-12-05|2026-12-05]]: -2% on 34

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
