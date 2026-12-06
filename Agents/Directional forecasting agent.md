---
tags: [agent, 5m]
scored: 134
---
# Directional forecasting agent

Ridge model trained on this environment’s own 1-minute history and resolved forecasts

Environment: [[Environments/5-Minute Market|5-Minute Market]]

Overall: right 57% of 134 scored forecasts.

| Condition | Forecasts | Right | Trust |
|---|---|---|---|
| [[Regimes/Trending, High vol\|Trending, High vol]] | 2 | 100% | ×1.00 |
| [[Regimes/Trending, Low vol\|Trending, Low vol]] | 15 | 60% | ×1.00 |
| [[Regimes/Trending, Normal vol\|Trending, Normal vol]] | 4 | 50% | ×1.00 |
| [[Regimes/Mean-reverting, High vol\|Mean-reverting, High vol]] | 1 | 0% | ×1.00 |
| [[Regimes/Mean-reverting, Low vol\|Mean-reverting, Low vol]] | 17 | 53% | ×1.00 |
| [[Regimes/Mean-reverting, Normal vol\|Mean-reverting, Normal vol]] | 7 | 57% | ×1.00 |
| [[Regimes/Random-walk, High vol\|Random-walk, High vol]] | 15 | 60% | ×1.00 |
| [[Regimes/Random-walk, Low vol\|Random-walk, Low vol]] | 53 | 55% | ×1.00 |
| [[Regimes/Random-walk, Normal vol\|Random-walk, Normal vol]] | 20 | 60% | ×1.00 |
| [[Sessions/Asia session\|Asia session]] | 55 | 62% | ×1.00 |
| [[Sessions/Europe session\|Europe session]] | 11 | 45% | ×1.00 |
| [[Sessions/US session\|US session]] | 37 | 57% | ×1.00 |
| [[Sessions/Late US session\|Late US session]] | 31 | 52% | ×1.00 |

## Lessons
_None yet: no condition is clearly better or worse than a coin flip._

## Recent days
- [[Days/2026-12-06|2026-12-06]]
- [[Days/2026-12-05|2026-12-05]]

## Findings
_None yet._
