---
tags: [agent, 5m]
scored: 198
---
# Directional forecasting agent

Ridge model trained on this environment’s own 1-minute history and resolved forecasts

Environment: [[Environments/5-Minute Market|5-Minute Market]]

Overall: right 57% of 198 scored forecasts.

| Condition | Forecasts | Right | Trust |
|---|---|---|---|
| [[Regimes/Trending, High vol\|Trending, High vol]] | 4 | 100% | ×1.00 |
| [[Regimes/Trending, Low vol\|Trending, Low vol]] | 25 | 56% | ×1.00 |
| [[Regimes/Trending, Normal vol\|Trending, Normal vol]] | 5 | 60% | ×1.00 |
| [[Regimes/Mean-reverting, High vol\|Mean-reverting, High vol]] | 10 | 50% | ×1.00 |
| [[Regimes/Mean-reverting, Low vol\|Mean-reverting, Low vol]] | 18 | 50% | ×1.00 |
| [[Regimes/Mean-reverting, Normal vol\|Mean-reverting, Normal vol]] | 8 | 63% | ×1.00 |
| [[Regimes/Random-walk, High vol\|Random-walk, High vol]] | 24 | 58% | ×1.00 |
| [[Regimes/Random-walk, Low vol\|Random-walk, Low vol]] | 67 | 54% | ×1.00 |
| [[Regimes/Random-walk, Normal vol\|Random-walk, Normal vol]] | 37 | 62% | ×1.00 |
| [[Sessions/Asia session\|Asia session]] | 84 | 63% | ×1.00 |
| [[Sessions/Europe session\|Europe session]] | 13 | 38% | ×1.00 |
| [[Sessions/US session\|US session]] | 55 | 62% | ×1.00 |
| [[Sessions/Late US session\|Late US session]] | 46 | 46% | ×1.00 |

## Lessons
_None yet: no condition is clearly better or worse than a coin flip._

## Recent days
- [[Days/2026-12-07|2026-12-07]]
- [[Days/2026-12-06|2026-12-06]]
- [[Days/2026-12-05|2026-12-05]]

## Findings
- [[Findings/Directional forecasting agent in Asia session (5m)|Directional forecasting agent in Asia session (5m)]] · hypothesis
