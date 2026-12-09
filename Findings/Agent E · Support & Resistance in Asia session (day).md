---
tags: [finding, failed, day, session]
status: failed
agent: "Agent E · Support & Resistance"
environment: day
horizon: intraday
condition: "Asia session"
formed: 2026-12-07
tested_out_of_sample: true
knowledge: rejected
confidence_z: 2.41
updated: 2026-12-09T15:46:18.756Z
---
# Agent E · Support & Resistance: better than a coin flip in Asia session

**Status:** failed. Failed: later forecasts did not repeat it. Kept as a record of what did not hold.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent E · Support & Resistance\|Agent E · Support & Resistance]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Sessions/Asia session\|Asia session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-07) | right 66% of 56 (z = 2.41) |
| Evidence since (out of sample) | right 49% of 53 (z = -0.14) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-07|2026-12-07]]

## Related research
Closest notes by content (keyword similarity 0.13); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]

## Reuse
Used in 27 weighted forecasts; the agent was right in 52% of them (too few to judge).
