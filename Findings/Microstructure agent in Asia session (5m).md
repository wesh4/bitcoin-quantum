---
tags: [finding, confirmed, 5m, session]
status: confirmed
agent: "Microstructure agent"
environment: 5m
horizon: 5 minutes
condition: "Asia session"
formed: 2026-12-07
tested_out_of_sample: true
knowledge: verified
confidence_z: 2.09
updated: 2026-12-11T04:48:27.974Z
---
# Microstructure agent: better than a coin flip in Asia session

**Status:** confirmed. Confirmed on later forecasts that were not used to form it.

| Field | Value |
|---|---|
| Agent | [[Agents/Microstructure agent\|Microstructure agent]] |
| Environment | [[Environments/5-Minute Market\|5-Minute Market]] (horizon: 5 minutes) |
| Condition | [[Sessions/Asia session\|Asia session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-07) | right 60% of 101 (z = 2.09) |
| Evidence since (out of sample) | right 61% of 119 (z = 2.48) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-07|2026-12-07]]

## Related research
Closest notes by content (keyword similarity 0.16); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]

## Reuse
Used in 105 weighted forecasts; the agent was right in 60% of them.
