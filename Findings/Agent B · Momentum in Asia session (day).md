---
tags: [finding, failed, day, session]
status: failed
agent: "Agent B · Momentum"
environment: day
horizon: intraday
condition: "Asia session"
formed: 2026-12-06
tested_out_of_sample: true
knowledge: rejected
confidence_z: -3.31
updated: 2026-12-09T15:46:18.756Z
---
# Agent B · Momentum: worse than a coin flip in Asia session

**Status:** failed. Failed: later forecasts did not repeat it. Kept as a record of what did not hold.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent B · Momentum\|Agent B · Momentum]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Sessions/Asia session\|Asia session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-06) | right 21% of 33 (z = -3.31) |
| Evidence since (out of sample) | right 51% of 96 (z = 0.20) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-06|2026-12-06]]

## Related research
Closest notes by content (keyword similarity 0.15); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]

## Reuse
Used in 24 weighted forecasts; the agent was right in 75% of them (too few to judge).
