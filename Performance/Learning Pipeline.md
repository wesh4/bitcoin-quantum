---
tags: [performance, learning]
updated: 2026-12-05T16:38:28.131Z
findings: 0
---
# Learning pipeline

[[Bitcoin Quantum]] · [[Learning Loop]]

**Where it stands:** No record has reached 30 calls yet. The largest is Agent A · Intraday Trend in Trending · Normal vol (Day-Trading Terminal) with 17 of 30. 243 agent calls are spread over 87 records (agent × condition), so each fills slowly.

## Funnel
| Stage | Count |
|---|---|
| Forecasts scored | 63 |
| Agent calls scored | 243 |
| Records (agent × condition) | 87 |
| Records with 30+ calls | 0 |
| … of those 2+ SE from a coin flip | 0 |
| Findings (hypotheses formed) | 0 |
| Tested on later data | 0 |
| Verified (confirmed) | 0 |
| Rejected (failed) | 0 |
| Duplicate findings | 0 (one finding per agent, condition and environment) |

## Closest to a finding (knowledge gaps)
- Agent A · Intraday Trend in [[Regimes/Trending, Normal vol|Trending, Normal vol]] (Day-Trading Terminal): 17 of 30 calls, right 65%
- Agent I · Multi-Timeframe Confirmation in [[Regimes/Trending, Normal vol|Trending, Normal vol]] (Day-Trading Terminal): 17 of 30 calls, right 65%
- Agent D · VWAP in [[Regimes/Trending, Normal vol|Trending, Normal vol]] (Day-Trading Terminal): 16 of 30 calls, right 31%
- Agent E · Support & Resistance in [[Regimes/Trending, Normal vol|Trending, Normal vol]] (Day-Trading Terminal): 13 of 30 calls, right 46%
- Microstructure agent in [[Regimes/Random-walk, Low vol|Random-walk, Low vol]] (5-Minute Market): 12 of 30 calls, right 67%
- Agent B · Momentum in [[Regimes/Trending, Normal vol|Trending, Normal vol]] (Day-Trading Terminal): 11 of 30 calls, right 45%

11 records have between 10 and 29 calls.

## Retrieval
| Measure | Count |
|---|---|
| Knowledge searches (agent briefings) | 25 |
| Items retrieved | 49 |
| Notes given as context | 49 |
| Findings used in weighting | 0 |
| Past mistakes recalled | 0 |
| Semantic (Smart Connections) neighbours | 0 |
| Findings reused on scored forecasts | 0 (agent right —) |

Counted since 2026-12-05. Prose notes are context; only findings change an agent's weight.

## Proposed improvements (need the owner's approval)
_None: no weakness has enough evidence yet. Proposals appear only from confirmed findings or performance measured on enough forecasts._

Nothing here is applied automatically.
