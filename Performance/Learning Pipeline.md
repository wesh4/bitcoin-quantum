---
tags: [performance, learning]
updated: 2026-12-07T22:02:14.021Z
findings: 27
---
# Learning pipeline

[[Bitcoin Quantum]] · [[Learning Loop]]

**Where it stands:** 27 findings: 0 confirmed, 27 still being tested, 0 rejected.

## Funnel
| Stage | Count |
|---|---|
| Forecasts scored | 615 |
| Agent calls scored | 29507 |
| Records (agent × condition) | 218 |
| Records with 30+ calls | 85 |
| … of those 2+ SE from a coin flip | 23 |
| Findings (hypotheses formed) | 27 |
| Tested on later data | 19 |
| Verified (confirmed) | 0 |
| Rejected (failed) | 0 |
| Duplicate findings | 0 (one finding per agent, condition and environment) |

## Closest to a finding (knowledge gaps)
- Agent H · Macro Intelligence in [[Sessions/US session|US session]] (Day-Trading Terminal): 29 of 30 calls, right 31%
- Liquidity Analysis Agent in [[Sessions/Asia session|Asia session]] (15-Minute Market): 29 of 30 calls, right 59%
- Volume Confirmation Agent in [[Sessions/US session|US session]] (15-Minute Market): 29 of 30 calls, right 48%
- Price Distribution Agent in [[Regimes/Trending, Low vol|Trending, Low vol]] (15-Minute Market): 29 of 30 calls, right 45%
- Agent E · Support & Resistance in [[Sessions/Late US session|Late US session]] (Day-Trading Terminal): 29 of 30 calls, right 48%
- Agent H · Macro Intelligence in [[Regimes/Trending, Low vol|Trending, Low vol]] (Day-Trading Terminal): 29 of 30 calls, right 55%

71 records have between 10 and 29 calls.

## Retrieval
| Measure | Count |
|---|---|
| Knowledge searches (agent briefings) | 5810 |
| Items retrieved | 12913 |
| Notes given as context | 12272 |
| Findings used in weighting | 641 |
| Past mistakes recalled | 0 |
| Semantic (Smart Connections) neighbours | 780 |
| Findings reused on scored forecasts | 170 (agent right 60%) |

Counted since 2026-12-05. Prose notes are context; only findings change an agent's weight.

## Proposed improvements (need the owner's approval)
- **Review the Day-Trading Terminal model.** Evidence: its probabilities are worse than the no-edge baseline over 197 forecasts (z -2.2). Test before adopting: walk-forward backtest of a recalibrated model on the same forecasts.

Nothing here is applied automatically.
