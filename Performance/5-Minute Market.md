---
tags: [performance, 5m]
environment: 5m
horizon: 5 minutes
forecasts: 394
updated: 2026-12-08T22:03:49.999Z
---
# Performance: 5-Minute Market

[[Environments/5-Minute Market|5-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** No statistically significant skill yet (394 resolved, 100 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.558 | 0.560 |
| Log loss | 0.888 | 0.890 |
| Brier skill vs climatology | 0% | 0% |
| Calibration error (ECE) | 0.016 | — |
| Direction right (UP/DOWN outcomes) | 53% of 367 (95% CI 48%–58%) | 50% |
| Skill z vs baseline | 0.683 | — |

## By market condition
- Random walk: skill 1% on 238 forecasts
- Low volatility: skill 0% on 205 forecasts
- Trending: skill 0% on 99 forecasts
- Normal volatility: skill 0% on 106 forecasts
- Mean-reverting: skill 0% on 57 forecasts
- High volatility: skill 1% on 83 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: 1% on 89
- [[Days/2026-12-06|2026-12-06]]: 2% on 107
- [[Days/2026-12-07|2026-12-07]]: 0% on 108
- [[Days/2026-12-08|2026-12-08]]: -1% on 90

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
