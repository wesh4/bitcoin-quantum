---
tags: [finding, hypothesis, day, regime]
status: hypothesis
agent: "Agent I · Multi-Timeframe Confirmation"
environment: day
horizon: intraday
condition: "Mean-reverting · Low vol"
formed: 2026-12-08
tested_out_of_sample: true
knowledge: unverified
confidence_z: -3.20
updated: 2026-12-11T17:59:23.456Z
---
# Agent I · Multi-Timeframe Confirmation: worse than a coin flip in Mean-reverting · Low vol

**Status:** hypothesis. Needs more evidence: later forecasts lean the same way, but not clearly enough yet.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent I · Multi-Timeframe Confirmation\|Agent I · Multi-Timeframe Confirmation]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Regimes/Mean-reverting, Low vol\|Mean-reverting, Low vol]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-08) | right 30% of 61 (z = -3.20) |
| Evidence since (out of sample) | right 33% of 30 (z = -1.83) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-08|2026-12-08]]

## Related research
Closest notes by content (keyword similarity 0.14); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]

## Reuse
Used in 23 weighted forecasts; the agent was right in 39% of them (too few to judge).
