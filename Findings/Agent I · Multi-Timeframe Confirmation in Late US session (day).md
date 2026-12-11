---
tags: [finding, hypothesis, day, session]
status: hypothesis
agent: "Agent I · Multi-Timeframe Confirmation"
environment: day
horizon: intraday
condition: "Late US session"
formed: 2026-12-07
tested_out_of_sample: true
knowledge: unverified
confidence_z: -2.65
updated: 2026-12-11T17:59:23.456Z
---
# Agent I · Multi-Timeframe Confirmation: worse than a coin flip in Late US session

**Status:** hypothesis. Waiting for evidence: 7 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent I · Multi-Timeframe Confirmation\|Agent I · Multi-Timeframe Confirmation]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Sessions/Late US session\|Late US session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-07) | right 29% of 41 (z = -2.65) |
| Evidence since (out of sample) | right 29% of 7 (z = -1.13) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-07|2026-12-07]]

## Related research
Closest notes by content (keyword similarity 0.18); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]

## Reuse
Used in 1 weighted forecast; the agent was right in 100% of them (too few to judge).
