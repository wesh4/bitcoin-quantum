---
tags: [agent, 5m]
scored: 356
---
# Directional forecasting agent

Ridge model trained on this environment’s own 1-minute history and resolved forecasts

Environment: [[Environments/5-Minute Market|5-Minute Market]]

Overall: right 54% of 356 scored forecasts.

| Condition | Forecasts | Right | Trust |
|---|---|---|---|
| [[Regimes/Trending, High vol\|Trending, High vol]] | 19 | 53% | ×1.00 |
| [[Regimes/Trending, Low vol\|Trending, Low vol]] | 55 | 53% | ×1.00 |
| [[Regimes/Trending, Normal vol\|Trending, Normal vol]] | 30 | 50% | ×1.00 |
| [[Regimes/Mean-reverting, High vol\|Mean-reverting, High vol]] | 11 | 45% | ×1.00 |
| [[Regimes/Mean-reverting, Low vol\|Mean-reverting, Low vol]] | 20 | 50% | ×1.00 |
| [[Regimes/Mean-reverting, Normal vol\|Mean-reverting, Normal vol]] | 11 | 55% | ×1.00 |
| [[Regimes/Random-walk, High vol\|Random-walk, High vol]] | 49 | 59% | ×1.00 |
| [[Regimes/Random-walk, Low vol\|Random-walk, Low vol]] | 97 | 55% | ×1.00 |
| [[Regimes/Random-walk, Normal vol\|Random-walk, Normal vol]] | 64 | 58% | ×1.00 |
| [[Sessions/Asia session\|Asia session]] | 183 | 60% | ×1.00 |
| [[Sessions/Europe session\|Europe session]] | 14 | 36% | ×1.00 |
| [[Sessions/US session\|US session]] | 78 | 49% | ×1.00 |
| [[Sessions/Late US session\|Late US session]] | 81 | 51% | ×1.00 |

## Lessons
_None yet: no condition is clearly better or worse than a coin flip._

## Recent days
- [[Days/2026-12-11|2026-12-11]]
- [[Days/2026-12-10|2026-12-10]]
- [[Days/2026-12-09|2026-12-09]]
- [[Days/2026-12-08|2026-12-08]]
- [[Days/2026-12-07|2026-12-07]]
- [[Days/2026-12-06|2026-12-06]]
- [[Days/2026-12-05|2026-12-05]]

## Findings
- [[Findings/Directional forecasting agent in Asia session (5m)|Directional forecasting agent in Asia session (5m)]] · hypothesis
