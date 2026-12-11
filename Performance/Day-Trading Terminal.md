---
tags: [performance, day]
environment: day
horizon: intraday
forecasts: 364
updated: 2026-12-11T17:59:23.551Z
---
# Performance: Day-Trading Terminal

[[Environments/Day-Trading Terminal|Day-Trading Terminal]] · [[Bitcoin Quantum]]

**Verdict:** Worse than the no-edge baseline (364 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.566 | 0.561 |
| Log loss | 0.899 | 0.894 |
| Brier skill vs climatology | -1% | 0% |
| Calibration error (ECE) | 0.008 | — |
| Direction right (UP/DOWN outcomes) | 40% of 339 (95% CI 34%–45%) | 50% |
| Skill z vs baseline | -4.279 | — |

## By market condition
- Trending: skill -1% on 176 forecasts
- Normal volatility: skill -1% on 68 forecasts
- High volatility: skill -2% on 32 forecasts
- Low volatility: skill -1% on 264 forecasts
- Random walk: skill 0% on 59 forecasts
- Mean-reverting: skill -1% on 129 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-04|2026-12-04]]: 1% on 6
- [[Days/2026-12-05|2026-12-05]]: -1% on 40
- [[Days/2026-12-06|2026-12-06]]: -1% on 75
- [[Days/2026-12-07|2026-12-07]]: 0% on 81
- [[Days/2026-12-08|2026-12-08]]: -1% on 79
- [[Days/2026-12-09|2026-12-09]]: -1% on 52
- [[Days/2026-12-10|2026-12-10]]: -1% on 25
- [[Days/2026-12-11|2026-12-11]]: -2% on 6

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
