---
tags: [finding, hypothesis, day, session]
status: hypothesis
agent: "Agent E · Support & Resistance"
environment: day
horizon: intraday
condition: "Asia session"
formed: 2026-12-07
tested_out_of_sample: false
knowledge: unverified
confidence_z: 2.10
updated: 2026-12-07T22:02:14.007Z
---
# Agent E · Support & Resistance: better than a coin flip in Asia session

**Status:** hypothesis. Waiting for evidence: 0 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent E · Support & Resistance\|Agent E · Support & Resistance]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Sessions/Asia session\|Asia session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-07) | right 65% of 51 (z = 2.10) |
| Evidence since (out of sample) | right — of 0 |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-07|2026-12-07]]

## Related research
Closest notes by content (keyword similarity 0.13); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]
