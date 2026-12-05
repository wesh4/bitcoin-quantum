---
tags: [performance, 15m]
environment: 15m
horizon: 15 minutes
forecasts: 1
updated: 2026-12-05T06:18:47.204Z
---
# Performance: 15-Minute Market

[[Environments/15-Minute Market|15-Minute Market]] · [[Bitcoin Quantum]]

**Verdict:** Insufficient sample (1/60) (1 resolved, 60 needed).

| Measure | Model | No-edge baseline |
|---|---|---|
| Brier score (lower is better) | 0.477 | 0.502 |
| Log loss | 0.705 | 0.732 |
| Brier skill vs climatology | -27% | 0% |
| Calibration error (ECE) | 0.019 | — |
| Direction right (UP/DOWN outcomes) | 100% of 1 (95% CI 21%–100%) | 50% |
| Skill z vs baseline | 0.000 | — |

## By market condition
- Random walk: skill 5% on 1 forecasts
- Normal volatility: skill 5% on 1 forecasts

## Over time (skill vs baseline per day)
- [[Days/2026-12-05|2026-12-05]]: 5% on 1

Scored walk-forward: each forecast is fixed when issued and scored only after its window closes.
