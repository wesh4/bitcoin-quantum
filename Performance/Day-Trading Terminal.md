---
tags: [performance, day]
environment: day
horizon: intraday
forecasts: 278
updated: 2026-12-08T22:03:50.000Z
---
# Performance: Day-Trading Terminal

[[Environments/Day-Trading Terminal|Day-Trading Terminal]] · [[Bitcoin Quantum]]

**Verdict:** Worse than the no-edge baseline (278 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.562 | 0.558 |
| Log loss | 0.890 | 0.886 |
| Brier skill vs climatology | -1% | 0% |
| Calibration error (ECE) | 0.008 | — |
| Direction right (UP/DOWN outcomes) | 40% of 260 (95% CI 35%–46%) | 50% |
| Skill z vs baseline | -3.054 | — |

## By market condition
- Trending: skill -1% on 159 forecasts
- Normal volatility: skill 0% on 59 forecasts
- High volatility: skill -3% on 19 forecasts
- Low volatility: skill -1% on 200 forecasts
- Random walk: skill 1% on 50 forecasts
- Mean-reverting: skill -1% on 69 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-04|2026-12-04]]: 1% on 6
- [[Days/2026-12-05|2026-12-05]]: -1% on 40
- [[Days/2026-12-06|2026-12-06]]: -1% on 75
- [[Days/2026-12-07|2026-12-07]]: 0% on 81
- [[Days/2026-12-08|2026-12-08]]: -1% on 76

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
