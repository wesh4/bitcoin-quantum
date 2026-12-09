---
tags: [agent, day]
scored: 275
---
# Agent A · Intraday Trend

EMA 9/21/50/100/200 and SMA 50/200 on stitched hourly data, MACD, ADX and swing structure

Environment: [[Environments/Day-Trading Terminal|Day-Trading Terminal]]

Overall: right 40% of 275 scored forecasts.

| Condition | Forecasts | Right | Trust |
|---|---|---|---|
| [[Regimes/Trending, High vol\|Trending, High vol]] | 18 | 33% | ×1.00 |
| [[Regimes/Trending, Low vol\|Trending, Low vol]] | 77 | 31% | ×0.50 |
| [[Regimes/Trending, Normal vol\|Trending, Normal vol]] | 56 | 50% | ×1.00 |
| [[Regimes/Mean-reverting, Low vol\|Mean-reverting, Low vol]] | 89 | 33% | ×0.50 |
| [[Regimes/Random-walk, Low vol\|Random-walk, Low vol]] | 35 | 63% | ×1.00 |
| [[Sessions/Asia session\|Asia session]] | 115 | 43% | ×1.00 |
| [[Sessions/Europe session\|Europe session]] | 10 | 60% | ×1.00 |
| [[Sessions/US session\|US session]] | 83 | 42% | ×1.00 |
| [[Sessions/Late US session\|Late US session]] | 67 | 28% | ×0.50 |

## Lessons
- Agent A · Intraday Trend was right 28% of 67 times in Late US session (Day-Trading Terminal) — trusted less there.
- Agent A · Intraday Trend was right 40% of 275 times overall (Day-Trading Terminal) — trusted less wherever no condition record says otherwise.
- Agent A · Intraday Trend was right 31% of 77 times in Trending · Low vol (Day-Trading Terminal) — trusted less there.
- Agent A · Intraday Trend was right 33% of 89 times in Mean-reverting · Low vol (Day-Trading Terminal) — trusted less there.

## Recent days
- [[Days/2026-12-09|2026-12-09]]
- [[Days/2026-12-08|2026-12-08]]
- [[Days/2026-12-07|2026-12-07]]
- [[Days/2026-12-06|2026-12-06]]
- [[Days/2026-12-05|2026-12-05]]
- [[Days/2026-12-04|2026-12-04]]

## Findings
- [[Findings/Agent A · Intraday Trend in Late US session (day)|Agent A · Intraday Trend in Late US session (day)]] · confirmed
- [[Findings/Agent A · Intraday Trend in Mean-reverting, Low vol (day)|Agent A · Intraday Trend in Mean-reverting, Low vol (day)]] · confirmed
- [[Findings/Agent A · Intraday Trend in Trending, Low vol (day)|Agent A · Intraday Trend in Trending, Low vol (day)]] · hypothesis
- [[Findings/Agent A · Intraday Trend in Random-walk, Low vol (day)|Agent A · Intraday Trend in Random-walk, Low vol (day)]] · hypothesis
- [[Findings/Agent A · Intraday Trend in Asia session (day)|Agent A · Intraday Trend in Asia session (day)]] · failed
