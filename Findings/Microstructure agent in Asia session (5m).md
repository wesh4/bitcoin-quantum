---
tags: [finding, hypothesis, 5m, session]
status: hypothesis
agent: "Microstructure agent"
environment: 5m
horizon: 5 minutes
condition: "Asia session"
formed: 2026-12-07
tested_out_of_sample: false
knowledge: unverified
confidence_z: 2.09
updated: 2026-12-07T22:02:14.007Z
---
# Microstructure agent: better than a coin flip in Asia session

**Status:** hypothesis. Waiting for evidence: 0 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Microstructure agent\|Microstructure agent]] |
| Environment | [[Environments/5-Minute Market\|5-Minute Market]] (horizon: 5 minutes) |
| Condition | [[Sessions/Asia session\|Asia session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-07) | right 60% of 101 (z = 2.09) |
| Evidence since (out of sample) | right — of 0 |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-07|2026-12-07]]

## Related research
Closest notes by content (keyword similarity 0.16); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]

## Reuse
Used in 1 weighted forecast; the agent was right in 0% of them (too few to judge).
