---
tags: [agent, 15m]
scored: 111
---
# 15-minute forecast model

Ridge model on 5-minute bars; the environment’s own brain

Environment: [[Environments/15-Minute Market|15-Minute Market]]

Overall: right 47% of 111 scored forecasts.

| Condition | Forecasts | Right | Trust |
|---|---|---|---|
| [[Regimes/Trending, Low vol\|Trending, Low vol]] | 40 | 55% | ×1.00 |
| [[Regimes/Mean-reverting, High vol\|Mean-reverting, High vol]] | 1 | 0% | ×1.00 |
| [[Regimes/Mean-reverting, Low vol\|Mean-reverting, Low vol]] | 10 | 50% | ×1.00 |
| [[Regimes/Random-walk, Low vol\|Random-walk, Low vol]] | 47 | 40% | ×1.00 |
| [[Regimes/Random-walk, Normal vol\|Random-walk, Normal vol]] | 13 | 46% | ×1.00 |
| [[Sessions/Asia session\|Asia session]] | 53 | 53% | ×1.00 |
| [[Sessions/Europe session\|Europe session]] | 9 | 56% | ×1.00 |
| [[Sessions/US session\|US session]] | 32 | 31% | ×1.00 |
| [[Sessions/Late US session\|Late US session]] | 17 | 53% | ×1.00 |

## Lessons
_None yet: no condition is clearly better or worse than a coin flip._

## Recent days
- [[Days/2026-12-09|2026-12-09]]
- [[Days/2026-12-08|2026-12-08]]
- [[Days/2026-12-07|2026-12-07]]
- [[Days/2026-12-06|2026-12-06]]
- [[Days/2026-12-05|2026-12-05]]
- [[Days/2026-12-04|2026-12-04]]

## Findings
- [[Findings/15-minute forecast model in US session (15m)|15-minute forecast model in US session (15m)]] · hypothesis
