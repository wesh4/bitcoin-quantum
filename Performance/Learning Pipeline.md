---
tags: [performance, learning]
updated: 2026-12-09T15:46:18.802Z
findings: 41
---
# Learning pipeline

[[Bitcoin Quantum]] · [[Learning Loop]]

**Where it stands:** 41 findings: 4 confirmed, 34 still being tested, 3 rejected.

## Funnel
| Stage | Count |
|---|---|
| Forecasts scored | 979 |
| Agent calls scored | 31008 |
| Records (agent × condition) | 228 |
| Records with 30+ calls | 121 |
| … of those 2+ SE from a coin flip | 34 |
| Findings (hypotheses formed) | 41 |
| Tested on later data | 35 |
| Verified (confirmed) | 4 |
| Rejected (failed) | 3 |
| Duplicate findings | 0 (one finding per agent, condition and environment) |

## Closest to a finding (knowledge gaps)
- Liquidity agent in [[Regimes/Random-walk, High vol|Random-walk, High vol]] (5-Minute Market): 29 of 30 calls, right 52%
- Agent H · Macro Intelligence in [[Regimes/Trending, Low vol|Trending, Low vol]] (Day-Trading Terminal): 29 of 30 calls, right 55%
- Liquidity agent in [[Regimes/Trending, Low vol|Trending, Low vol]] (5-Minute Market): 27 of 30 calls, right 44%
- Microstructure agent in [[Regimes/Trending, High vol|Trending, High vol]] (5-Minute Market): 27 of 30 calls, right 59%
- Fade · Range 60m (15m) in [[Regimes/Random-walk, Low vol|Random-walk, Low vol]] (15-Minute Market): 27 of 30 calls, right 41%
- Fade · Range 60m (15m) in [[Regimes/Trending, Low vol|Trending, Low vol]] (15-Minute Market): 26 of 30 calls, right 46%

58 records have between 10 and 29 calls.

## Retrieval
| Measure | Count |
|---|---|
| Knowledge searches (agent briefings) | 10330 |
| Items retrieved | 26194 |
| Notes given as context | 24353 |
| Findings used in weighting | 1581 |
| Past mistakes recalled | 76 |
| Semantic (Smart Connections) neighbours | 1432 |
| Findings reused on scored forecasts | 480 (agent right 53%) |

Counted since 2026-12-05. Prose notes are context; only findings change an agent's weight.

## Proposed improvements (need the owner's approval)
- **Review Agent A · Intraday Trend in Late US session (Day-Trading Terminal).** Evidence: confirmed worse than a coin flip: right 27% of 30 later forecasts (z -2.6). Test before adopting: paper re-scoring of past forecasts with this agent left out in this condition, compared on Brier score.
- **Review Agent A · Intraday Trend in Mean-reverting · Low vol (Day-Trading Terminal).** Evidence: confirmed worse than a coin flip: right 34% of 56 later forecasts (z -2.4). Test before adopting: paper re-scoring of past forecasts with this agent left out in this condition, compared on Brier score.
- **Review the Day-Trading Terminal model.** Evidence: its probabilities are worse than the no-edge baseline over 332 forecasts (z -3.9). Test before adopting: walk-forward backtest of a recalibrated model on the same forecasts.

Nothing here is applied automatically.
