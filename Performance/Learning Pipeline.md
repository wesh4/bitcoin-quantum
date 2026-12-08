---
tags: [performance, learning]
updated: 2026-12-08T22:03:50.002Z
findings: 38
---
# Learning pipeline

[[Bitcoin Quantum]] · [[Learning Loop]]

**Where it stands:** 38 findings: 0 confirmed, 35 still being tested, 3 rejected.

## Funnel
| Stage | Count |
|---|---|
| Forecasts scored | 840 |
| Agent calls scored | 30447 |
| Records (agent × condition) | 228 |
| Records with 30+ calls | 113 |
| … of those 2+ SE from a coin flip | 33 |
| Findings (hypotheses formed) | 38 |
| Tested on later data | 30 |
| Verified (confirmed) | 0 |
| Rejected (failed) | 3 |
| Duplicate findings | 0 (one finding per agent, condition and environment) |

## Closest to a finding (knowledge gaps)
- Fade · RSI 70m in [[Regimes/Random-walk, High vol|Random-walk, High vol]] (5-Minute Market): 29 of 30 calls, right 62%
- Agent E · Support & Resistance in [[Regimes/Trending, Low vol|Trending, Low vol]] (Day-Trading Terminal): 29 of 30 calls, right 48%
- Agent H · Macro Intelligence in [[Regimes/Trending, Low vol|Trending, Low vol]] (Day-Trading Terminal): 29 of 30 calls, right 55%
- Liquidity agent in [[Regimes/Random-walk, High vol|Random-walk, High vol]] (5-Minute Market): 28 of 30 calls, right 54%
- Liquidity Analysis Agent in [[Regimes/Trending, Low vol|Trending, Low vol]] (15-Minute Market): 28 of 30 calls, right 54%
- Volume Confirmation Agent in [[Sessions/Late US session|Late US session]] (15-Minute Market): 28 of 30 calls, right 50%

63 records have between 10 and 29 calls.

## Retrieval
| Measure | Count |
|---|---|
| Knowledge searches (agent briefings) | 8731 |
| Items retrieved | 21310 |
| Notes given as context | 19973 |
| Findings used in weighting | 1285 |
| Past mistakes recalled | 52 |
| Semantic (Smart Connections) neighbours | 1204 |
| Findings reused on scored forecasts | 342 (agent right 56%) |

Counted since 2026-12-05. Prose notes are context; only findings change an agent's weight.

## Proposed improvements (need the owner's approval)
- **Review the Day-Trading Terminal model.** Evidence: its probabilities are worse than the no-edge baseline over 278 forecasts (z -3.1). Test before adopting: walk-forward backtest of a recalibrated model on the same forecasts.

Nothing here is applied automatically.
