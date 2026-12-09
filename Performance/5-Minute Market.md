---
tags: [performance, 5m]
environment: 5m
horizon: 5 minutes
forecasts: 460
updated: 2026-12-09T15:46:18.793Z
---
# Performance: 5-Minute Market

[[Environments/5-Minute Market|5-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** No statistically significant skill yet (460 resolved, 100 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.566 | 0.569 |
| Log loss | 0.907 | 0.910 |
| Brier skill vs climatology | 1% | 0% |
| Calibration error (ECE) | 0.017 | — |
| Direction right (UP/DOWN outcomes) | 54% of 423 (95% CI 49%–59%) | 50% |
| Skill z vs baseline | 1.032 | — |

## By market condition
- Random walk: skill 1% on 265 forecasts
- Low volatility: skill 0% on 228 forecasts
- Trending: skill 0% on 138 forecasts
- Normal volatility: skill 1% on 130 forecasts
- Mean-reverting: skill 0% on 57 forecasts
- High volatility: skill 1% on 102 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: 1% on 89
- [[Days/2026-12-06|2026-12-06]]: 2% on 107
- [[Days/2026-12-07|2026-12-07]]: 0% on 108
- [[Days/2026-12-08|2026-12-08]]: 0% on 101
- [[Days/2026-12-09|2026-12-09]]: 1% on 55

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
