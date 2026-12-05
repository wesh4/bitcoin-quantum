---
tags: [agent, 5m]
scored: 26
---
# Liquidity agent

Reads the live order book: spread, depth and depth-weighted bid/ask imbalance

Environment: [[Environments/5-Minute Market|5-Minute Market]]

Overall: right 50% of 26 scored forecasts.

| Condition | Forecasts | Right | Trust |
|---|---|---|---|
| [[Regimes/Trending, High vol\|Trending, High vol]] | 1 | 100% | ×1.00 |
| [[Regimes/Trending, Low vol\|Trending, Low vol]] | 3 | 33% | ×1.00 |
| [[Regimes/Trending, Normal vol\|Trending, Normal vol]] | 2 | 50% | ×1.00 |
| [[Regimes/Mean-reverting, High vol\|Mean-reverting, High vol]] | 1 | 0% | ×1.00 |
| [[Regimes/Mean-reverting, Low vol\|Mean-reverting, Low vol]] | 4 | 75% | ×1.00 |
| [[Regimes/Mean-reverting, Normal vol\|Mean-reverting, Normal vol]] | 1 | 0% | ×1.00 |
| [[Regimes/Random-walk, High vol\|Random-walk, High vol]] | 1 | 100% | ×1.00 |
| [[Regimes/Random-walk, Low vol\|Random-walk, Low vol]] | 10 | 50% | ×1.00 |
| [[Regimes/Random-walk, Normal vol\|Random-walk, Normal vol]] | 3 | 33% | ×1.00 |
| [[Sessions/Europe session\|Europe session]] | 3 | 33% | ×1.00 |
| [[Sessions/US session\|US session]] | 18 | 50% | ×1.00 |
| [[Sessions/Late US session\|Late US session]] | 5 | 60% | ×1.00 |

## Lessons
_None yet: no condition is clearly better or worse than a coin flip._

## Recent days
- [[Days/2026-12-05|2026-12-05]]

## Findings
_None yet._
