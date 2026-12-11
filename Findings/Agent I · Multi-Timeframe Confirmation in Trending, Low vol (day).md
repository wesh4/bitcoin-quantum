---
tags: [finding, hypothesis, day, regime]
status: hypothesis
agent: "Agent I · Multi-Timeframe Confirmation"
environment: day
horizon: intraday
condition: "Trending · Low vol"
formed: 2026-12-06
tested_out_of_sample: true
knowledge: unverified
confidence_z: -3.52
updated: 2026-12-11T04:48:27.974Z
---
# Agent I · Multi-Timeframe Confirmation: worse than a coin flip in Trending · Low vol

**Status:** hypothesis. Waiting for evidence: 11 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent I · Multi-Timeframe Confirmation\|Agent I · Multi-Timeframe Confirmation]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Regimes/Trending, Low vol\|Trending, Low vol]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-06) | right 27% of 59 (z = -3.52) |
| Evidence since (out of sample) | right 55% of 11 (z = 0.30) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-06|2026-12-06]]

## Related research
Closest notes by content (keyword similarity 0.13); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]

## Reuse
Used in 4 weighted forecasts; the agent was right in 25% of them (too few to judge).
