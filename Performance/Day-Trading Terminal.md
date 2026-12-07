---
tags: [performance, day]
environment: day
horizon: intraday
forecasts: 197
updated: 2026-12-07T22:02:14.020Z
---
# Performance: Day-Trading Terminal

[[Environments/Day-Trading Terminal|Day-Trading Terminal]] · [[Bitcoin Quantum]]

**Verdict:** Worse than the no-edge baseline (197 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.554 | 0.550 |
| Log loss | 0.871 | 0.867 |
| Brier skill vs climatology | -4% | 0% |
| Calibration error (ECE) | 0.006 | — |
| Direction right (UP/DOWN outcomes) | 45% of 186 (95% CI 38%–52%) | 50% |
| Skill z vs baseline | -2.176 | — |

## By market condition
- Trending: skill -1% on 153 forecasts
- Normal volatility: skill 0% on 59 forecasts
- High volatility: skill -3% on 19 forecasts
- Low volatility: skill 0% on 119 forecasts
- Random walk: skill 1% on 32 forecasts
- Mean-reverting: skill 1% on 12 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-04|2026-12-04]]: 1% on 6
- [[Days/2026-12-05|2026-12-05]]: -1% on 40
- [[Days/2026-12-06|2026-12-06]]: -1% on 75
- [[Days/2026-12-07|2026-12-07]]: 0% on 76

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
