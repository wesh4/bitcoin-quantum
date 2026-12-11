---
tags: [finding, hypothesis, 15m, session]
status: hypothesis
agent: "Trend Persistence Agent"
environment: 15m
horizon: 15 minutes
condition: "Asia session"
formed: 2026-12-10
tested_out_of_sample: false
knowledge: unverified
confidence_z: 2.29
updated: 2026-12-11T17:59:23.456Z
---
# Trend Persistence Agent: better than a coin flip in Asia session

**Status:** hypothesis. Waiting for evidence: 0 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Trend Persistence Agent\|Trend Persistence Agent]] |
| Environment | [[Environments/15-Minute Market\|15-Minute Market]] (horizon: 15 minutes) |
| Condition | [[Sessions/Asia session\|Asia session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-10) | right 64% of 69 (z = 2.29) |
| Evidence since (out of sample) | right — of 0 |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-10|2026-12-10]]

## Related research
Closest notes by content (keyword similarity 0.14); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]

## Reuse
Used in 8 weighted forecasts; the agent was right in 63% of them (too few to judge).
