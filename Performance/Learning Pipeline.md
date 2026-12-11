---
tags: [performance, learning]
updated: 2026-12-11T04:48:27.992Z
findings: 43
---
# Learning pipeline

[[Bitcoin Quantum]] · [[Learning Loop]]

**Where it stands:** 43 findings: 3 confirmed, 39 still being tested, 1 rejected.

## Funnel
| Stage | Count |
|---|---|
| Forecasts scored | 1065 |
| Agent calls scored | 31344 |
| Records (agent × condition) | 240 |
| Records with 30+ calls | 124 |
| … of those 2+ SE from a coin flip | 37 |
| Findings (hypotheses formed) | 43 |
| Tested on later data | 36 |
| Verified (confirmed) | 3 |
| Rejected (failed) | 1 |
| Duplicate findings | 0 (one finding per agent, condition and environment) |

## Closest to a finding (knowledge gaps)
- Volume Confirmation Agent in [[Regimes/Random-walk, Normal vol|Random-walk, Normal vol]] (15-Minute Market): 29 of 30 calls, right 55%
- Agent A · Intraday Trend in [[Regimes/Trending, High vol|Trending, High vol]] (Day-Trading Terminal): 29 of 30 calls, right 21%
- Agent C · Volume Profile in [[Regimes/Trending, High vol|Trending, High vol]] (Day-Trading Terminal): 29 of 30 calls, right 45%
- Agent H · Macro Intelligence in [[Regimes/Trending, Low vol|Trending, Low vol]] (Day-Trading Terminal): 29 of 30 calls, right 55%
- Agent D · VWAP in [[Regimes/Trending, High vol|Trending, High vol]] (Day-Trading Terminal): 28 of 30 calls, right 61%
- Microstructure agent in [[Regimes/Trending, High vol|Trending, High vol]] (5-Minute Market): 27 of 30 calls, right 59%

57 records have between 10 and 29 calls.

## Retrieval
| Measure | Count |
|---|---|
| Knowledge searches (agent briefings) | 12369 |
| Items retrieved | 32624 |
| Notes given as context | 29538 |
| Findings used in weighting | 2053 |
| Past mistakes recalled | 101 |
| Semantic (Smart Connections) neighbours | 1712 |
| Findings reused on scored forecasts | 524 (agent right 55%) |

Counted since 2026-12-05. Prose notes are context; only findings change an agent's weight.

## Proposed improvements (need the owner's approval)
- **Review Agent A · Intraday Trend in Late US session (Day-Trading Terminal).** Evidence: confirmed worse than a coin flip: right 29% of 31 later forecasts (z -2.3). Test before adopting: paper re-scoring of past forecasts with this agent left out in this condition, compared on Brier score.
- **Review the Day-Trading Terminal model.** Evidence: its probabilities are worse than the no-edge baseline over 362 forecasts (z -4.3). Test before adopting: walk-forward backtest of a recalibrated model on the same forecasts.

Nothing here is applied automatically.
