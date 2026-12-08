---
tags: [agent, 5m]
scored: 280
---
# Directional forecasting agent

Ridge model trained on this environment’s own 1-minute history and resolved forecasts

Environment: [[Environments/5-Minute Market|5-Minute Market]]

Overall: right 53% of 280 scored forecasts.

| Condition | Forecasts | Right | Trust |
|---|---|---|---|
| [[Regimes/Trending, High vol\|Trending, High vol]] | 11 | 64% | ×1.00 |
| [[Regimes/Trending, Low vol\|Trending, Low vol]] | 42 | 48% | ×1.00 |
| [[Regimes/Trending, Normal vol\|Trending, Normal vol]] | 22 | 50% | ×1.00 |
| [[Regimes/Mean-reverting, High vol\|Mean-reverting, High vol]] | 11 | 45% | ×1.00 |
| [[Regimes/Mean-reverting, Low vol\|Mean-reverting, Low vol]] | 20 | 50% | ×1.00 |
| [[Regimes/Mean-reverting, Normal vol\|Mean-reverting, Normal vol]] | 9 | 67% | ×1.00 |
| [[Regimes/Random-walk, High vol\|Random-walk, High vol]] | 37 | 54% | ×1.00 |
| [[Regimes/Random-walk, Low vol\|Random-walk, Low vol]] | 80 | 55% | ×1.00 |
| [[Regimes/Random-walk, Normal vol\|Random-walk, Normal vol]] | 48 | 54% | ×1.00 |
| [[Sessions/Asia session\|Asia session]] | 125 | 61% | ×1.00 |
| [[Sessions/Europe session\|Europe session]] | 14 | 36% | ×1.00 |
| [[Sessions/US session\|US session]] | 75 | 51% | ×1.00 |
| [[Sessions/Late US session\|Late US session]] | 66 | 45% | ×1.00 |

## Lessons
_None yet: no condition is clearly better or worse than a coin flip._

## Recent days
- [[Days/2026-12-08|2026-12-08]]
- [[Days/2026-12-07|2026-12-07]]
- [[Days/2026-12-06|2026-12-06]]
- [[Days/2026-12-05|2026-12-05]]

## Findings
- [[Findings/Directional forecasting agent in Asia session (5m)|Directional forecasting agent in Asia session (5m)]] · hypothesis
