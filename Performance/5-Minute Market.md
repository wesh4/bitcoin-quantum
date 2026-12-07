---
tags: [performance, 5m]
environment: 5m
horizon: 5 minutes
forecasts: 284
updated: 2026-12-07T22:02:14.018Z
---
# Performance: 5-Minute Market

[[Environments/5-Minute Market|5-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** No statistically significant skill yet (284 resolved, 100 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.549 | 0.554 |
| Log loss | 0.871 | 0.877 |
| Brier skill vs climatology | 1% | 0% |
| Calibration error (ECE) | 0.018 | — |
| Direction right (UP/DOWN outcomes) | 55% of 267 (95% CI 49%–61%) | 50% |
| Skill z vs baseline | 1.227 | — |

## By market condition
- Random walk: skill 1% on 186 forecasts
- Low volatility: skill 0% on 157 forecasts
- Trending: skill 1% on 48 forecasts
- Normal volatility: skill 1% on 71 forecasts
- Mean-reverting: skill 0% on 50 forecasts
- High volatility: skill 2% on 56 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: 1% on 89
- [[Days/2026-12-06|2026-12-06]]: 2% on 107
- [[Days/2026-12-07|2026-12-07]]: 0% on 88

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
