---
tags: [agent, day]
scored: 238
---
# Agent A · Intraday Trend

EMA 9/21/50/100/200 and SMA 50/200 on stitched hourly data, MACD, ADX and swing structure

Environment: [[Environments/Day-Trading Terminal|Day-Trading Terminal]]

Overall: right 41% of 238 scored forecasts.

| Condition | Forecasts | Right | Trust |
|---|---|---|---|
| [[Regimes/Trending, High vol\|Trending, High vol]] | 18 | 33% | ×1.00 |
| [[Regimes/Trending, Low vol\|Trending, Low vol]] | 76 | 32% | ×0.50 |
| [[Regimes/Trending, Normal vol\|Trending, Normal vol]] | 56 | 50% | ×1.00 |
| [[Regimes/Mean-reverting, Low vol\|Mean-reverting, Low vol]] | 54 | 31% | ×1.00 |
| [[Regimes/Random-walk, Low vol\|Random-walk, Low vol]] | 34 | 65% | ×1.00 |
| [[Sessions/Asia session\|Asia session]] | 94 | 43% | ×1.00 |
| [[Sessions/Europe session\|Europe session]] | 10 | 60% | ×1.00 |
| [[Sessions/US session\|US session]] | 76 | 45% | ×1.00 |
| [[Sessions/Late US session\|Late US session]] | 58 | 29% | ×0.50 |

## Lessons
- Agent A · Intraday Trend was right 32% of 76 times in Trending · Low vol (Day-Trading Terminal) — trusted less there.
- Agent A · Intraday Trend was right 29% of 58 times in Late US session (Day-Trading Terminal) — trusted less there.
- Agent A · Intraday Trend was right 41% of 238 times overall (Day-Trading Terminal) — trusted less wherever no condition record says otherwise.

## Recent days
- [[Days/2026-12-08|2026-12-08]]
- [[Days/2026-12-07|2026-12-07]]
- [[Days/2026-12-06|2026-12-06]]
- [[Days/2026-12-05|2026-12-05]]
- [[Days/2026-12-04|2026-12-04]]

## Findings
- [[Findings/Agent A · Intraday Trend in Trending, Low vol (day)|Agent A · Intraday Trend in Trending, Low vol (day)]] · hypothesis
- [[Findings/Agent A · Intraday Trend in Late US session (day)|Agent A · Intraday Trend in Late US session (day)]] · hypothesis
- [[Findings/Agent A · Intraday Trend in Mean-reverting, Low vol (day)|Agent A · Intraday Trend in Mean-reverting, Low vol (day)]] · hypothesis
- [[Findings/Agent A · Intraday Trend in Random-walk, Low vol (day)|Agent A · Intraday Trend in Random-walk, Low vol (day)]] · hypothesis
- [[Findings/Agent A · Intraday Trend in Asia session (day)|Agent A · Intraday Trend in Asia session (day)]] · failed
