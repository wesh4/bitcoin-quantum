---
tags: [performance, learning]
updated: 2026-12-06T22:01:31.225Z
findings: 16
---
# Learning pipeline

[[Bitcoin Quantum]] · [[Learning Loop]]

**Where it stands:** 16 findings: 0 confirmed, 16 still being tested, 0 rejected.

## Funnel
| Stage | Count |
|---|---|
| Forecasts scored | 369 |
| Agent calls scored | 28453 |
| Records (agent × condition) | 189 |
| Records with 30+ calls | 44 |
| … of those 2+ SE from a coin flip | 16 |
| Findings (hypotheses formed) | 16 |
| Tested on later data | 10 |
| Verified (confirmed) | 0 |
| Rejected (failed) | 0 |
| Duplicate findings | 0 (one finding per agent, condition and environment) |

## Closest to a finding (knowledge gaps)
- Agent B · Momentum in [[Sessions/Asia session|Asia session]] (Day-Trading Terminal): 29 of 30 calls, right 24%
- Agent C · Volume Profile in [[Sessions/US session|US session]] (Day-Trading Terminal): 28 of 30 calls, right 57%
- Momentum Analysis Agent in [[Sessions/Asia session|Asia session]] (15-Minute Market): 27 of 30 calls, right 59%
- Liquidity agent in [[Sessions/Asia session|Asia session]] (5-Minute Market): 27 of 30 calls, right 59%
- Momentum Analysis Agent in [[Sessions/US session|US session]] (15-Minute Market): 26 of 30 calls, right 54%
- Agent B · Momentum in [[Sessions/US session|US session]] (Day-Trading Terminal): 26 of 30 calls, right 42%

79 records have between 10 and 29 calls.

## Retrieval
| Measure | Count |
|---|---|
| Knowledge searches (agent briefings) | 3077 |
| Items retrieved | 5502 |
| Notes given as context | 5283 |
| Findings used in weighting | 219 |
| Past mistakes recalled | 0 |
| Semantic (Smart Connections) neighbours | 384 |
| Findings reused on scored forecasts | 39 (agent right 54%) |

Counted since 2026-12-05. Prose notes are context; only findings change an agent's weight.

## Proposed improvements (need the owner's approval)
- **Review the Day-Trading Terminal model.** Evidence: its probabilities are worse than the no-edge baseline over 115 forecasts (z -2.4). Test before adopting: walk-forward backtest of a recalibrated model on the same forecasts.

Nothing here is applied automatically.
