---
tags: [performance, 15m]
environment: 15m
horizon: 15 minutes
forecasts: 156
updated: 2026-12-11T17:59:23.547Z
---
# Performance: 15-Minute Market

[[Environments/15-Minute Market|15-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** No statistically significant skill yet (156 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.560 | 0.555 |
| Log loss | 0.877 | 0.872 |
| Brier skill vs climatology | -1% | 0% |
| Calibration error (ECE) | 0.025 | — |
| Direction right (UP/DOWN outcomes) | 47% of 146 (95% CI 39%–55%) | 50% |
| Skill z vs baseline | -1.222 | — |

## By market condition
- Random walk: skill -1% on 74 forecasts
- Normal volatility: skill 6% on 12 forecasts
- Low volatility: skill -1% on 141 forecasts
- Mean-reverting: skill -1% on 21 forecasts
- High volatility: skill -8% on 3 forecasts
- Trending: skill -1% on 61 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: -2% on 28
- [[Days/2026-12-06|2026-12-06]]: 0% on 36
- [[Days/2026-12-07|2026-12-07]]: -3% on 31
- [[Days/2026-12-08|2026-12-08]]: 0% on 31
- [[Days/2026-12-09|2026-12-09]]: -1% on 19
- [[Days/2026-12-10|2026-12-10]]: 3% on 10
- [[Days/2026-12-11|2026-12-11]]: -12% on 1

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
