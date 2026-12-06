---
tags: [performance, day]
environment: day
horizon: intraday
forecasts: 115
updated: 2026-12-06T22:01:31.224Z
---
# Performance: Day-Trading Terminal

[[Environments/Day-Trading Terminal|Day-Trading Terminal]] · [[Bitcoin Quantum]]

**Verdict:** Worse than the no-edge baseline (115 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.555 | 0.548 |
| Log loss | 0.874 | 0.867 |
| Brier skill vs climatology | -2% | 0% |
| Calibration error (ECE) | 0.016 | — |
| Direction right (UP/DOWN outcomes) | 45% of 109 (95% CI 36%–54%) | 50% |
| Skill z vs baseline | -2.384 | — |

## By market condition
- Trending: skill -1% on 115 forecasts
- Normal volatility: skill 0% on 57 forecasts
- High volatility: skill -3% on 19 forecasts
- Low volatility: skill -1% on 39 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-04|2026-12-04]]: 1% on 6
- [[Days/2026-12-05|2026-12-05]]: -1% on 40
- [[Days/2026-12-06|2026-12-06]]: -1% on 69

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
