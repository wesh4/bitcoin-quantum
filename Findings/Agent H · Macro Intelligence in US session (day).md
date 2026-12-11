---
tags: [finding, hypothesis, day, session]
status: hypothesis
agent: "Agent H · Macro Intelligence"
environment: day
horizon: intraday
condition: "US session"
formed: 2026-12-07
tested_out_of_sample: true
knowledge: unverified
confidence_z: -2.19
updated: 2026-12-11T17:59:23.456Z
---
# Agent H · Macro Intelligence: worse than a coin flip in US session

**Status:** hypothesis. Waiting for evidence: 1 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent H · Macro Intelligence\|Agent H · Macro Intelligence]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Sessions/US session\|US session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-07) | right 30% of 30 (z = -2.19) |
| Evidence since (out of sample) | right 100% of 1 (z = 1.00) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-07|2026-12-07]]

## Related research
Closest notes by content (keyword similarity 0.17); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]
