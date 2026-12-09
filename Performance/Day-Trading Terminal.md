---
tags: [performance, day]
environment: day
horizon: intraday
forecasts: 332
updated: 2026-12-09T15:46:18.798Z
---
# Performance: Day-Trading Terminal

[[Environments/Day-Trading Terminal|Day-Trading Terminal]] · [[Bitcoin Quantum]]

**Verdict:** Worse than the no-edge baseline (332 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.566 | 0.562 |
| Log loss | 0.900 | 0.895 |
| Brier skill vs climatology | -1% | 0% |
| Calibration error (ECE) | 0.009 | — |
| Direction right (UP/DOWN outcomes) | 39% of 309 (95% CI 34%–44%) | 50% |
| Skill z vs baseline | -3.946 | — |

## By market condition
- Trending: skill -1% on 161 forecasts
- Normal volatility: skill 0% on 59 forecasts
- High volatility: skill -3% on 19 forecasts
- Low volatility: skill -1% on 254 forecasts
- Random walk: skill 0% on 52 forecasts
- Mean-reverting: skill -1% on 119 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-04|2026-12-04]]: 1% on 6
- [[Days/2026-12-05|2026-12-05]]: -1% on 40
- [[Days/2026-12-06|2026-12-06]]: -1% on 75
- [[Days/2026-12-07|2026-12-07]]: 0% on 81
- [[Days/2026-12-08|2026-12-08]]: -1% on 79
- [[Days/2026-12-09|2026-12-09]]: -1% on 51

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
