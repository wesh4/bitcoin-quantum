---
tags: [agent, 15m]
scored: 4
---
# Statistical Regime Agent

2-state Hidden Markov Model on 5-minute returns plus Wasserstein regime drift

Environment: [[Environments/15-Minute Market|15-Minute Market]]

Overall: right 50% of 4 scored forecasts.

| Condition | Forecasts | Right | Trust |
|---|---|---|---|
| [[Regimes/Trending, Low vol\|Trending, Low vol]] | 1 | 100% | ×1.00 |
| [[Regimes/Mean-reverting, High vol\|Mean-reverting, High vol]] | 1 | 0% | ×1.00 |
| [[Regimes/Random-walk, Low vol\|Random-walk, Low vol]] | 2 | 50% | ×1.00 |
| [[Sessions/US session\|US session]] | 4 | 50% | ×1.00 |

## Lessons
_None yet: no condition is clearly better or worse than a coin flip._

## Recent days
- [[Days/2026-12-06|2026-12-06]]
- [[Days/2026-12-05|2026-12-05]]

## Findings
_None yet._
