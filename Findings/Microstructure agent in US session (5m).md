---
tags: [finding, failed, 5m, session]
status: failed
agent: "Microstructure agent"
environment: 5m
horizon: 5 minutes
condition: "US session"
formed: 2026-12-07
tested_out_of_sample: true
knowledge: rejected
confidence_z: 2.06
updated: 2026-12-11T17:59:23.456Z
---
# Microstructure agent: better than a coin flip in US session

**Status:** failed. Failed: later forecasts did not repeat it. Kept as a record of what did not hold.

| Field | Value |
|---|---|
| Agent | [[Agents/Microstructure agent\|Microstructure agent]] |
| Environment | [[Environments/5-Minute Market\|5-Minute Market]] (horizon: 5 minutes) |
| Condition | [[Sessions/US session\|US session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-07) | right 62% of 76 (z = 2.06) |
| Evidence since (out of sample) | right 23% of 30 (z = -2.92) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-07|2026-12-07]]

## Related research
Closest notes by content (keyword similarity 0.20); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]

## Reuse
Used in 38 weighted forecasts; the agent was right in 32% of them.
