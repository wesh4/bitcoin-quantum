---
tags: [performance, day]
environment: day
horizon: intraday
forecasts: 23
updated: 2026-12-05T16:38:28.131Z
---
# Performance: Day-Trading Terminal

[[Environments/Day-Trading Terminal|Day-Trading Terminal]] · [[Bitcoin Quantum]]

**Verdict:** Insufficient sample (23/60) (23 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.511 | 0.501 |
| Log loss | 0.733 | 0.724 |
| Brier skill vs climatology | -2% | 0% |
| Calibration error (ECE) | 0.105 | — |
| Direction right (UP/DOWN outcomes) | 48% of 23 (95% CI 29%–67%) | 50% |
| Skill z vs baseline | -1.353 | — |

## By market condition
- Trending: skill -2% on 23 forecasts
- Normal volatility: skill 1% on 17 forecasts
- High volatility: skill -9% on 6 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-04|2026-12-04]]: 1% on 6
- [[Days/2026-12-05|2026-12-05]]: -3% on 17

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
